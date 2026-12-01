// Prueba offline del motor: sintetiza cuerdas de ukelele (Karplus-Strong),
// les añade ruido y comprueba el afinador (YIN) y el detector de acordes.
import { yin, noteInfo, nearestString, chromaFromSpectrum, matchChords, chordFrequencies, UKE_STRINGS, CHORDS } from '../src/audio/dsp.js';

const SR = 48000;
const FFT = 8192;

// Cuerda pulsada aditiva: 8 armónicos que decaen más rápido cuanto más agudos
function pluck(freq, dur = 1, seed = 1) {
  const out = new Float32Array(Math.round(SR * dur));
  for (let h = 1; h <= 8; h++) {
    const amp = 1 / h ** 1.2, decay = 2.5 + h * 1.5, ph = seed * h;
    for (let i = 0; i < out.length; i++) {
      const t = i / SR;
      out[i] += amp * Math.exp(-decay * t) * Math.sin(2 * Math.PI * freq * h * t + ph);
    }
  }
  return out;
}

function mix(signals, noise = 0.01) {
  const len = Math.max(...signals.map((s) => s.length));
  const out = new Float32Array(len);
  signals.forEach((sig) => sig.forEach((v, i) => (out[i] += v * 0.3)));
  for (let i = 0; i < len; i++) out[i] += (Math.random() * 2 - 1) * noise;
  return out;
}

// FFT radix-2 + ventana Blackman, igual que AnalyserNode → dB
function spectrumDb(buf) {
  const re = new Float64Array(FFT), im = new Float64Array(FFT);
  for (let i = 0; i < FFT; i++) {
    const w = 0.42 - 0.5 * Math.cos((2 * Math.PI * i) / FFT) + 0.08 * Math.cos((4 * Math.PI * i) / FFT);
    re[i] = (buf[i] || 0) * w;
  }
  for (let i = 1, j = 0; i < FFT; i++) {
    let bit = FFT >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) { [re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]]; }
  }
  for (let len = 2; len <= FFT; len <<= 1) {
    const ang = (-2 * Math.PI) / len;
    for (let i = 0; i < FFT; i += len)
      for (let k = 0; k < len / 2; k++) {
        const wr = Math.cos(ang * k), wi = Math.sin(ang * k);
        const a = i + k, b = a + len / 2;
        const tr = re[b] * wr - im[b] * wi, ti = re[b] * wi + im[b] * wr;
        re[b] = re[a] - tr; im[b] = im[a] - ti; re[a] += tr; im[a] += ti;
      }
  }
  const db = new Float32Array(FFT / 2);
  for (let k = 0; k < FFT / 2; k++) db[k] = 20 * Math.log10(Math.hypot(re[k], im[k]) / FFT + 1e-12);
  return db;
}

let fails = 0;
console.log('— Afinador (YIN) —');
for (const s of UKE_STRINGS) {
  for (const detune of [0, -15, 22]) {
    const f = s.freq * 2 ** (detune / 1200);
    const sig = mix([pluck(f, 0.5, 7)], 0.005);
    const r = yin(sig.subarray(4800, 4800 + 3072), SR);
    const n = r && nearestString(r.freq);
    const ok = r && n.name === s.name && Math.abs(n.cents - detune) < 3;
    if (!ok) fails++;
    console.log(`${ok ? '✓' : '✗'} ${s.name} ${detune >= 0 ? '+' : ''}${detune}¢ → ${r ? `${r.freq.toFixed(2)} Hz ${noteInfo(r.freq).name} ${n.cents.toFixed(1)}¢` : 'nada'}`);
  }
}

console.log('\n— Acordes (cromagrama) —');
for (const key of Object.keys(CHORDS)) {
  const sig = mix(chordFrequencies(key).map((f, i) => pluck(f, 0.6, i + 3)), 0.01);
  const ranked = matchChords(chromaFromSpectrum(spectrumDb(sig.subarray(2400)), SR, FFT));
  const ok = ranked[0].key === key;
  if (!ok) fails++;
  console.log(`${ok ? '✓' : '✗'} ${key.padEnd(3)} → ${ranked.slice(0, 3).map((r) => `${r.key} ${r.score.toFixed(2)}`).join(' · ')}`);
}
console.log(fails ? `\n${fails} fallos` : '\nTodo correcto');
process.exit(fails ? 1 : 0);
