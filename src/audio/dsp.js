// Funciones DSP puras (sin Web Audio) para poder probarlas en Node.

export const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
export const NOTE_NAMES_ES = ['Do', 'Do#', 'Re', 'Re#', 'Mi', 'Fa', 'Fa#', 'Sol', 'Sol#', 'La', 'La#', 'Si'];

export const freqToMidi = (f) => 69 + 12 * Math.log2(f / 440);
export const midiToFreq = (m) => 440 * 2 ** ((m - 69) / 12);
export const pitchClass = (midi) => ((Math.round(midi) % 12) + 12) % 12;

export function noteInfo(freq) {
  const exact = freqToMidi(freq);
  const midi = Math.round(exact);
  const pc = pitchClass(midi);
  return {
    freq,
    midi,
    name: NOTE_NAMES[pc],
    nameEs: NOTE_NAMES_ES[pc],
    octave: Math.floor(midi / 12) - 1,
    cents: (exact - midi) * 100,
  };
}

// Afinación estándar re-entrante del ukelele (de la 4ª a la 1ª cuerda)
export const UKE_STRINGS = [
  { id: 4, name: 'G4', label: 'Sol', freq: 392.0 },
  { id: 3, name: 'C4', label: 'Do', freq: 261.63 },
  { id: 2, name: 'E4', label: 'Mi', freq: 329.63 },
  { id: 1, name: 'A4', label: 'La', freq: 440.0 },
];

export function nearestString(freq) {
  let best = null;
  for (const s of UKE_STRINGS) {
    const cents = 1200 * Math.log2(freq / s.freq);
    if (!best || Math.abs(cents) < Math.abs(best.cents)) best = { ...s, cents };
  }
  return best;
}

export function rms(buf) {
  let s = 0;
  for (let i = 0; i < buf.length; i++) s += buf[i] * buf[i];
  return Math.sqrt(s / buf.length);
}

/**
 * Detector de frecuencia fundamental YIN (de Cheveigné & Kawahara, 2002).
 * Devuelve { freq, clarity } o null si no hay tono claro.
 */
export function yin(buf, sampleRate, { threshold = 0.15, minFreq = 150, maxFreq = 1200 } = {}) {
  const maxTau = Math.min(Math.floor(sampleRate / minFreq), Math.floor(buf.length / 2));
  const minTau = Math.max(2, Math.floor(sampleRate / maxFreq));
  const W = buf.length - maxTau - 1;
  const d = new Float32Array(maxTau + 2);

  // 1-2. Función de diferencia
  for (let tau = 1; tau <= maxTau + 1; tau++) {
    let s = 0;
    for (let i = 0; i < W; i++) {
      const x = buf[i] - buf[i + tau];
      s += x * x;
    }
    d[tau] = s;
  }

  // 3. Diferencia media normalizada acumulada (CMND)
  const c = new Float32Array(maxTau + 2);
  c[0] = 1;
  let running = 0;
  for (let tau = 1; tau <= maxTau + 1; tau++) {
    running += d[tau];
    c[tau] = running > 0 ? (d[tau] * tau) / running : 1;
  }

  // 4. Umbral absoluto + primer mínimo local
  let tau = -1;
  for (let t = minTau; t <= maxTau; t++) {
    if (c[t] < threshold) {
      while (t + 1 <= maxTau && c[t + 1] < c[t]) t++;
      tau = t;
      break;
    }
  }
  if (tau < 0) return null;

  // 5. Interpolación parabólica
  const x0 = c[tau - 1], x1 = c[tau], x2 = c[tau + 1];
  const den = x0 + x2 - 2 * x1;
  const shift = den !== 0 ? (x0 - x2) / (2 * den) : 0;
  const freq = sampleRate / (tau + shift);
  if (freq < minFreq || freq > maxFreq) return null;
  return { freq, clarity: Math.max(0, Math.min(1, 1 - x1)) };
}

/**
 * Cromagrama (energía por clase de nota) a partir del espectro FFT en dB.
 * Solo se cuentan picos locales cercanos a una nota temperada.
 */
export function chromaFromSpectrum(db, sampleRate, fftSize, { minFreq = 180, maxFreq = 2000, floorDb = -80 } = {}) {
  const chroma = new Float32Array(12);
  const binHz = sampleRate / fftSize;
  const lo = Math.max(1, Math.ceil(minFreq / binHz));
  const hi = Math.min(db.length - 2, Math.floor(maxFreq / binHz));
  let peak = -Infinity;
  for (let k = lo; k <= hi; k++) if (db[k] > peak) peak = db[k];
  const floor = Math.max(floorDb, peak - 40); // ignora lo que esté 40 dB por debajo del pico

  for (let k = lo; k <= hi; k++) {
    const b = db[k];
    if (b < floor || !(b > db[k - 1] && b >= db[k + 1])) continue;
    const a = db[k - 1], g = db[k + 1];
    const den = a - 2 * b + g;
    const p = den !== 0 ? (0.5 * (a - g)) / den : 0;
    const f = (k + p) * binHz;
    const m = freqToMidi(f);
    if (Math.abs(m - Math.round(m)) > 0.35) continue; // demasiado desafinado / ruido
    const mag = 10 ** ((b - 0.25 * (a - g) * p - floor) / 20);
    const w = f < 1100 ? 1 : 0.5; // los armónicos altos cuentan menos
    chroma[pitchClass(m)] += Math.sqrt(mag) * w;
  }
  return chroma;
}

// Acordes básicos con su digitación de ukelele (cuerdas G C E A, trastes)
export const CHORDS = {
  C:  { label: 'Do',     notes: ['C', 'E', 'G'],       frets: [0, 0, 0, 3], fingers: [0, 0, 0, 3] },
  Am: { label: 'La m',   notes: ['A', 'C', 'E'],       frets: [2, 0, 0, 0], fingers: [2, 0, 0, 0] },
  F:  { label: 'Fa',     notes: ['F', 'A', 'C'],       frets: [2, 0, 1, 0], fingers: [2, 0, 1, 0] },
  G:  { label: 'Sol',    notes: ['G', 'B', 'D'],       frets: [0, 2, 3, 2], fingers: [0, 1, 3, 2] },
  D:  { label: 'Re',     notes: ['D', 'F#', 'A'],      frets: [2, 2, 2, 0], fingers: [1, 2, 3, 0] },
  Em: { label: 'Mi m',   notes: ['E', 'G', 'B'],       frets: [0, 4, 3, 2], fingers: [0, 3, 2, 1] },
  A:  { label: 'La',     notes: ['A', 'C#', 'E'],      frets: [2, 1, 0, 0], fingers: [2, 1, 0, 0] },
  E7: { label: 'Mi 7',   notes: ['E', 'G#', 'B', 'D'], frets: [1, 2, 0, 2], fingers: [1, 2, 0, 3] },
};

const TEMPLATES = Object.fromEntries(
  Object.entries(CHORDS).map(([key, ch]) => {
    const t = new Float32Array(12);
    ch.notes.forEach((n, i) => (t[NOTE_NAMES.indexOf(n)] = i === 3 ? 0.85 : 1));
    return [key, t];
  })
);

function norm(v) {
  let s = 0;
  for (let i = 0; i < v.length; i++) s += v[i] * v[i];
  return Math.sqrt(s);
}

/** Puntúa cada acorde por similitud coseno con el cromagrama. Devuelve lista ordenada. */
export function matchChords(chroma) {
  const n = norm(chroma);
  if (n === 0) return Object.keys(CHORDS).map((key) => ({ key, score: 0 }));
  const out = [];
  for (const [key, t] of Object.entries(TEMPLATES)) {
    let dot = 0;
    for (let i = 0; i < 12; i++) dot += chroma[i] * t[i];
    out.push({ key, score: dot / (n * norm(t)) });
  }
  return out.sort((a, b) => b.score - a.score);
}

/** Frecuencias que suena realmente un acorde en el ukelele (para la simulación). */
export function chordFrequencies(key) {
  return CHORDS[key].frets.map((fret, i) => UKE_STRINGS[i].freq * 2 ** (fret / 12));
}
