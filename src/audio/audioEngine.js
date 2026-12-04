// Motor de audio: micrófono (o simulación) → analizadores → afinador YIN, detector de acordes FFT
// y detector de rasgueos (onsets) para los ejercicios de ritmo.
import { yin, rms, noteInfo, nearestString, chromaFromSpectrum, matchChords, chordFrequencies, UKE_STRINGS } from './dsp.js';

const FFT_SIZE = 8192;     // ~5,9 Hz por bin a 48 kHz: suficiente para separar semitonos desde Do4
const YIN_WINDOW = 3072;   // ~64 ms de señal para el afinador
const ONSET_WINDOW = 512;  // ~11 ms: ventana corta para detectar el ataque del rasgueo

export const DEFAULT_SETTINGS = {
  rmsThreshold: 0.012,     // umbral de volumen: por debajo se ignora (ruido ambiente)
  yinThreshold: 0.15,      // exigencia del afinador (más bajo = más estricto)
  chordMinScore: 0.8,      // similitud mínima para aceptar un acorde
  chordMargin: 0.06,       // ventaja mínima sobre el segundo candidato
  chordStableFrames: 5,    // fotogramas seguidos iguales antes de confirmar
  chromaSmoothing: 0.35,   // 0 = sin memoria, 1 = congelado
  onsetRatio: 1.6,         // cuánto tiene que subir el volumen de golpe para contar un rasgueo
  latencyMs: 40,           // compensación del retraso del micrófono en los ejercicios de ritmo
  metronomeVolume: 0.5,
};

export class AudioEngine {
  constructor(settings = {}) {
    this.settings = { ...DEFAULT_SETTINGS, ...settings };
    this.listeners = new Set();
    this.ctx = null;
    this.stream = null;
    this.mode = 'off'; // 'off' | 'mic' | 'sim'
    this._chroma = new Float32Array(12);
    this._candidate = null;
    this._candidateCount = 0;
    this._stableChord = null;
    this._shortHist = [0, 0, 0, 0];
    this._lastOnset = 0;
    this._raf = 0;
  }

  on(fn) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  _emit(frame) {
    for (const fn of this.listeners) fn(frame);
  }

  updateSettings(patch) {
    Object.assign(this.settings, patch);
  }

  get now() {
    return this.ctx ? this.ctx.currentTime : 0;
  }

  async _ensureContext() {
    if (!this.ctx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      const ctx = (this.ctx = new Ctx({ latencyHint: 'interactive' }));
      // Entrada común: micrófono y sintetizador entran aquí
      this.input = ctx.createGain();

      this.analyser = ctx.createAnalyser();
      this.analyser.fftSize = FFT_SIZE;
      this.analyser.smoothingTimeConstant = 0.2;
      this.analyser.minDecibels = -100;
      this.analyser.maxDecibels = -10;
      this.input.connect(this.analyser);

      // Ruta de detección de rasgueos: paso bajo de 4º orden a 1,2 kHz.
      // El clic del metrónomo (3–4 kHz) queda casi eliminado y no cuenta como rasgueo.
      const lp1 = ctx.createBiquadFilter();
      const lp2 = ctx.createBiquadFilter();
      lp1.type = lp2.type = 'lowpass';
      lp1.frequency.value = lp2.frequency.value = 1200;
      this.onsetAnalyser = ctx.createAnalyser();
      this.onsetAnalyser.fftSize = 1024;
      this.input.connect(lp1).connect(lp2).connect(this.onsetAnalyser);

      this.timeBuf = new Float32Array(FFT_SIZE);
      this.freqBuf = new Float32Array(FFT_SIZE / 2);
      this.onsetBuf = new Float32Array(1024);

      // Sintetizador de la simulación: va al detector y a los altavoces
      this.synthBus = ctx.createGain();
      this.synthBus.gain.value = 0.6;
      this.synthBus.connect(this.input);
      this.synthBus.connect(ctx.destination);
    }
    if (this.ctx.state === 'suspended') await this.ctx.resume();
  }

  /** Arranca la escucha por micrófono. Lanza un error legible si no hay permiso. */
  async startMic() {
    if (!navigator.mediaDevices?.getUserMedia) {
      throw new Error('Este navegador no permite usar el micrófono aquí. Abre la app desde su enlace https:// en Safari o Chrome.');
    }
    await this._ensureContext();
    this.stopMic();
    try {
      this.stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
      });
    } catch (e) {
      throw new Error(e.name === 'NotAllowedError'
        ? 'Permiso de micrófono denegado. En el móvil: Ajustes del navegador → Micrófono → Permitir para esta web, y recarga.'
        : `No se pudo abrir el micrófono (${e.name}).`);
    }
    this.micSource = this.ctx.createMediaStreamSource(this.stream);
    this.micSource.connect(this.input);
    this.mode = 'mic';
    this._loop();
  }

  /** Modo simulación: sin micrófono, los botones generan sonido sintético que pasa por el mismo detector. */
  async startSim() {
    await this._ensureContext();
    this.stopMic();
    this.mode = 'sim';
    this._loop();
  }

  stopMic() {
    this.micSource?.disconnect();
    this.micSource = null;
    this.stream?.getTracks().forEach((t) => t.stop());
    this.stream = null;
  }

  stop() {
    this.stopMic();
    cancelAnimationFrame(this._raf);
    this._raf = 0;
    this.mode = 'off';
    this._emit(null);
  }

  /** Pulsa una cuerda (síntesis aditiva con afinación exacta). */
  pluck(freq, when = 0, gain = 0.35) {
    if (!this.ctx) return;
    const t0 = this.ctx.currentTime + when;
    for (let h = 1; h <= 6; h++) {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.frequency.value = freq * h;
      g.gain.setValueAtTime(0, t0);
      g.gain.linearRampToValueAtTime(gain / h ** 1.2, t0 + 0.004);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + 1.6 / (0.6 + h * 0.4));
      osc.connect(g).connect(this.synthBus);
      osc.start(t0);
      osc.stop(t0 + 2);
    }
  }

  pluckString(index) {
    this.pluck(UKE_STRINGS[index].freq);
  }

  /** Rasgueo de un acorde. Hacia abajo: de la 4ª a la 1ª cuerda; hacia arriba: al revés. */
  strum(chordKey = 'C', up = false, delay = 0) {
    const freqs = chordFrequencies(chordKey);
    (up ? [...freqs].reverse() : freqs).forEach((f, i) => this.pluck(f, delay + i * 0.018, up ? 0.18 : 0.25));
  }

  /** Prepara el audio sin escuchar (para demos y metrónomo). Llamar desde un toque del usuario. */
  ensure() {
    return this._ensureContext();
  }

  /** Clic de metrónomo en el instante `time` (reloj de audio). Solo va a los altavoces. */
  click(time, accent = false, scale = 1) {
    if (!this.ctx || this.settings.metronomeVolume <= 0) return;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.value = accent ? 4200 : 3200;
    const v = this.settings.metronomeVolume * (accent ? 0.5 : 0.3) * scale;
    g.gain.setValueAtTime(0, time);
    g.gain.linearRampToValueAtTime(v, time + 0.001);
    g.gain.exponentialRampToValueAtTime(0.0001, time + 0.03);
    osc.connect(g).connect(this.ctx.destination);
    osc.start(time);
    osc.stop(time + 0.05);
  }

  _loop() {
    if (this._raf) return;
    const tick = () => {
      this._raf = requestAnimationFrame(tick);
      this._emit(this._analyse());
    };
    this._raf = requestAnimationFrame(tick);
  }

  _analyse() {
    const { analyser, timeBuf, freqBuf, settings: S } = this;
    const sr = this.ctx.sampleRate;
    const now = this.ctx.currentTime;
    analyser.getFloatTimeDomainData(timeBuf);
    analyser.getFloatFrequencyData(freqBuf);
    this.onsetAnalyser.getFloatTimeDomainData(this.onsetBuf);

    const win = timeBuf.subarray(FFT_SIZE - YIN_WINDOW);
    const level = rms(win);
    const active = level >= S.rmsThreshold;

    // Rasgueo: subida brusca del volumen (filtrado) respecto a los últimos fotogramas
    const short = rms(this.onsetBuf.subarray(1024 - ONSET_WINDOW));
    const floor = Math.min(...this._shortHist);
    let onset = false;
    if (short > S.rmsThreshold * 1.5 && short > floor * S.onsetRatio && now - this._lastOnset > 0.09) {
      onset = true;
      this._lastOnset = now;
    }
    this._shortHist.push(short);
    this._shortHist.shift();

    // Afinador / nota suelta
    let pitch = null;
    if (active) {
      const r = yin(win, sr, { threshold: S.yinThreshold });
      if (r) pitch = { ...noteInfo(r.freq), clarity: r.clarity, string: nearestString(r.freq) };
    }

    // Acordes: cromagrama suavizado + estabilidad temporal
    const a = S.chromaSmoothing;
    const fresh = active ? chromaFromSpectrum(freqBuf, sr, FFT_SIZE) : new Float32Array(12);
    for (let i = 0; i < 12; i++) this._chroma[i] = a * this._chroma[i] + (1 - a) * fresh[i];
    const ranking = matchChords(this._chroma);
    const [best, second] = ranking;
    const confident = active && best.score >= S.chordMinScore && best.score - second.score >= S.chordMargin;

    if (confident && best.key === this._candidate) this._candidateCount++;
    else { this._candidate = confident ? best.key : null; this._candidateCount = confident ? 1 : 0; }

    if (this._candidateCount >= S.chordStableFrames) this._stableChord = this._candidate;
    else if (!active) this._stableChord = null;

    const maxC = Math.max(...this._chroma) || 1;
    const latency = this.mode === 'mic' ? S.latencyMs / 1000 : 0.012;
    return {
      mode: this.mode,
      now,
      level,
      active,
      onset,
      onsetTime: onset ? now - latency : null,
      pitch,
      chroma: Array.from(this._chroma, (v) => v / maxC),
      ranking,
      chord: this._stableChord,
    };
  }
}
