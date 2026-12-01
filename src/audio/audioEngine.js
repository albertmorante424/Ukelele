// Motor de audio: micrófono (o simulación) → AnalyserNode → afinador YIN + detector de acordes FFT.
import { yin, rms, noteInfo, nearestString, chromaFromSpectrum, matchChords, chordFrequencies, UKE_STRINGS } from './dsp.js';

const FFT_SIZE = 8192;     // ~5,9 Hz por bin a 48 kHz: suficiente para separar semitonos desde Do4
const YIN_WINDOW = 3072;   // ~64 ms de señal para el afinador

export const DEFAULT_SETTINGS = {
  rmsThreshold: 0.012,     // umbral de volumen: por debajo se ignora (ruido ambiente)
  yinThreshold: 0.15,      // exigencia del afinador (más bajo = más estricto)
  chordMinScore: 0.8,      // similitud mínima para aceptar un acorde
  chordMargin: 0.06,       // ventaja mínima sobre el segundo candidato
  chordStableFrames: 5,    // fotogramas seguidos iguales antes de confirmar
  chromaSmoothing: 0.35,   // 0 = sin memoria, 1 = congelado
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

  async _ensureContext() {
    if (!this.ctx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      this.ctx = new Ctx({ latencyHint: 'interactive' });
      this.analyser = this.ctx.createAnalyser();
      this.analyser.fftSize = FFT_SIZE;
      this.analyser.smoothingTimeConstant = 0.2;
      this.analyser.minDecibels = -100;
      this.analyser.maxDecibels = -10;
      this.timeBuf = new Float32Array(FFT_SIZE);
      this.freqBuf = new Float32Array(FFT_SIZE / 2);
      // Bus de la simulación: va al analizador y a los altavoces
      this.synthBus = this.ctx.createGain();
      this.synthBus.gain.value = 0.6;
      this.synthBus.connect(this.analyser);
      this.synthBus.connect(this.ctx.destination);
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
    this.micSource.connect(this.analyser);
    this.mode = 'mic';
    this._loop();
  }

  /** Modo simulación: sin micrófono, el teclado/clics generan sonido sintético que pasa por el mismo detector. */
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

  /** Rasgueo hacia abajo de un acorde (de la 4ª a la 1ª cuerda). */
  strum(chordKey) {
    chordFrequencies(chordKey).forEach((f, i) => this.pluck(f, i * 0.02, 0.25));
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
    analyser.getFloatTimeDomainData(timeBuf);
    analyser.getFloatFrequencyData(freqBuf);

    const win = timeBuf.subarray(FFT_SIZE - YIN_WINDOW);
    const level = rms(win);
    const active = level >= S.rmsThreshold;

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
    return {
      mode: this.mode,
      level,
      active,
      pitch,
      chroma: Array.from(this._chroma, (v) => v / maxC),
      ranking,
      chord: this._stableChord,
    };
  }
}
