import { useEffect, useRef, useState, useCallback } from 'react';
import { Mic, Keyboard, Square, Gauge, SlidersHorizontal, Wand2 } from 'lucide-react';
import { AudioEngine, DEFAULT_SETTINGS } from '../audio/audioEngine.js';
import { CHORDS, UKE_STRINGS, NOTE_NAMES, NOTE_NAMES_ES } from '../audio/dsp.js';
import ChordDiagram from './ChordDiagram.jsx';

const CHORD_KEYS = Object.keys(CHORDS);
const CHORD_HOTKEYS = ['q', 'w', 'e', 'r', 't', 'y', 'u', 'i'];

export default function MicTest() {
  const engineRef = useRef(null);
  const [frame, setFrame] = useState(null);
  const [error, setError] = useState('');
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [history, setHistory] = useState([]);
  const [calibrating, setCalibrating] = useState(false);
  const lastChord = useRef(null);
  const calib = useRef(null);

  if (!engineRef.current) engineRef.current = new AudioEngine();
  const engine = engineRef.current;

  useEffect(() => {
    const off = engine.on((f) => {
      setFrame(f);
      if (calib.current && f) calib.current.push(f.level);
      if (f?.chord && f.chord !== lastChord.current) {
        setHistory((h) => [f.chord, ...h].slice(0, 10));
      }
      lastChord.current = f?.chord ?? null;
    });
    return () => { off(); engine.stop(); };
  }, [engine]);

  // Teclado: 1-4 cuerdas, Q-I acordes (funciona en ambos modos)
  useEffect(() => {
    const onKey = (e) => {
      if (e.repeat || e.target.tagName === 'INPUT') return;
      if (engine.mode === 'off') return;
      const n = Number(e.key);
      if (n >= 1 && n <= 4) engine.pluckString(n - 1);
      const ci = CHORD_HOTKEYS.indexOf(e.key.toLowerCase());
      if (ci >= 0) engine.strum(CHORD_KEYS[ci]);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [engine]);

  const run = useCallback(async (fn) => {
    setError('');
    try { await fn(); } catch (e) { setError(e.message); }
  }, []);

  const update = (patch) => {
    engine.updateSettings(patch);
    setSettings((s) => ({ ...s, ...patch }));
  };

  // Calibración: escucha 2 s de silencio y pone el umbral un poco por encima del ruido
  const calibrate = () => {
    calib.current = [];
    setCalibrating(true);
    setTimeout(() => {
      const levels = calib.current.sort((a, b) => a - b);
      calib.current = null;
      setCalibrating(false);
      if (!levels.length) return;
      const p95 = levels[Math.floor(levels.length * 0.95)];
      update({ rmsThreshold: Math.min(0.08, Math.max(0.003, +(p95 * 1.8).toFixed(4))) });
    }, 2000);
  };

  const mode = frame?.mode ?? 'off';
  const on = mode !== 'off';

  return (
    <div className="space-y-5">
      <section className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-5">
        <h2 className="text-lg font-semibold">Prueba de micrófono</h2>
        <p className="mt-1 max-w-2xl text-sm text-zinc-400">
          Toca cuerdas sueltas para probar el afinador y rasguea acordes para ver si los reconoce.{' '}
          <span className="kbd-only">Sin micrófono usa el modo simulación: teclas <Kbd>1</Kbd>–<Kbd>4</Kbd> para las cuerdas y <Kbd>Q</Kbd>–<Kbd>I</Kbd> para los acordes.</span>
          <span className="touch-only">Sin micrófono usa el modo simulación y pulsa los botones de cuerdas y acordes para oírlos.</span>
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <Btn active={mode === 'mic'} onClick={() => run(() => engine.startMic())}><Mic size={18} /> Escuchar micrófono</Btn>
          <Btn active={mode === 'sim'} onClick={() => run(() => engine.startSim())}><Keyboard size={18} /> Modo simulación</Btn>
          {on && <Btn onClick={() => engine.stop()}><Square size={16} /> Parar</Btn>}
        </div>
        {error && <p className="mt-3 rounded-lg bg-red-950/60 px-3 py-2 text-sm text-red-300">{error}</p>}
        <LevelMeter level={frame?.level ?? 0} threshold={settings.rmsThreshold} active={frame?.active} />
      </section>

      <div className="grid gap-5 md:grid-cols-2">
        <Tuner pitch={frame?.pitch} engine={engine} on={on} />
        <ChordPanel frame={frame} engine={engine} on={on} history={history} />
      </div>

      <section className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-5">
        <h3 className="flex items-center gap-2 font-semibold"><SlidersHorizontal size={18} /> Sensibilidad</h3>
        <div className="mt-4 grid gap-5 sm:grid-cols-3">
          <Slider label="Umbral de volumen" value={settings.rmsThreshold} min={0.002} max={0.08} step={0.001}
            fmt={(v) => v.toFixed(3)} onChange={(v) => update({ rmsThreshold: v })} />
          <Slider label="Confianza mínima de acorde" value={settings.chordMinScore} min={0.6} max={0.97} step={0.01}
            fmt={(v) => `${Math.round(v * 100)} %`} onChange={(v) => update({ chordMinScore: v })} />
          <Slider label="Estabilidad (fotogramas)" value={settings.chordStableFrames} min={2} max={15} step={1}
            fmt={(v) => v} onChange={(v) => update({ chordStableFrames: v })} />
        </div>
        <button onClick={calibrate} disabled={mode !== 'mic' || calibrating}
          className="mt-4 inline-flex min-h-11 items-center gap-2 rounded-xl bg-zinc-800 px-4 text-sm font-medium hover:bg-zinc-700 disabled:opacity-40">
          <Wand2 size={16} /> {calibrating ? 'Escuchando silencio…' : 'Calibrar ruido ambiente (2 s en silencio)'}
        </button>
      </section>
    </div>
  );
}

function Tuner({ pitch, engine, on }) {
  const s = pitch?.string;
  const cents = s ? Math.max(-50, Math.min(50, s.cents)) : 0;
  const inTune = s && Math.abs(s.cents) < 5;
  const angle = (cents / 50) * 60;
  return (
    <section className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-5">
      <h3 className="flex items-center gap-2 font-semibold"><Gauge size={18} /> Afinador</h3>
      <div className="mt-2 flex flex-col items-center">
        <svg viewBox="0 0 200 120" className="w-full max-w-xs">
          <path d="M 39.4 70 A 70 70 0 0 1 160.6 70" fill="none" stroke="#3f3f46" strokeWidth="10" strokeLinecap="round" />
          <path d="M 92.7 35.4 A 70 70 0 0 1 107.3 35.4" fill="none" stroke="#34d399" strokeWidth="10" />
          <g style={{ transform: `rotate(${angle}deg)`, transformOrigin: '100px 105px', transition: 'transform 90ms linear' }}>
            <line x1="100" y1="105" x2="100" y2="42" stroke={s ? (inTune ? '#34d399' : '#fbbf24') : '#52525b'} strokeWidth="3" strokeLinecap="round" />
          </g>
          <circle cx="100" cy="105" r="6" fill="#e4e4e7" />
          <text x="40" y="90" textAnchor="middle" fontSize="10" fill="#71717a">−50</text>
          <text x="160" y="90" textAnchor="middle" fontSize="10" fill="#71717a">+50</text>
        </svg>
        <div className="text-center">
          <div className={`text-5xl font-bold tabular-nums ${inTune ? 'text-emerald-400' : ''}`}>
            {pitch ? `${pitch.name}${pitch.octave}` : '—'}
          </div>
          <div className="mt-1 h-5 text-sm text-zinc-400">
            {pitch && `${pitch.nameEs} · ${pitch.freq.toFixed(1)} Hz · ${s.cents > 0 ? '+' : ''}${s.cents.toFixed(0)} ¢ respecto a ${s.name}`}
          </div>
          <div className="h-5 text-sm font-medium">
            {s && (inTune ? <span className="text-emerald-400">Afinada</span>
              : <span className="text-amber-400">{s.cents < 0 ? 'Grave: tensa la cuerda' : 'Aguda: destensa la cuerda'}</span>)}
          </div>
        </div>
      </div>
      <div className="mt-4 grid grid-cols-4 gap-2">
        {UKE_STRINGS.map((str, i) => {
          const hit = s?.name === str.name;
          return (
            <button key={str.name} disabled={!on} onClick={() => engine.pluckString(i)}
              className={`min-h-14 rounded-xl border text-center transition-colors disabled:opacity-50 ${hit ? (inTune ? 'border-emerald-400 bg-emerald-400/15' : 'border-amber-400 bg-amber-400/10') : 'border-zinc-700 bg-zinc-800/60 hover:bg-zinc-800'}`}>
              <div className="font-semibold">{str.name}</div>
              <div className="text-xs text-zinc-400">{str.label}<span className="kbd-only"> · tecla {i + 1}</span></div>
            </button>
          );
        })}
      </div>
    </section>
  );
}

function ChordPanel({ frame, engine, on, history }) {
  const chord = frame?.chord;
  const scores = Object.fromEntries((frame?.ranking ?? []).map((r) => [r.key, r.score]));
  return (
    <section className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-5">
      <h3 className="font-semibold">Detector de acordes</h3>
      <div className="mt-3 flex items-center gap-5">
        <div className="flex h-40 w-28 items-center justify-center">
          {chord ? <ChordDiagram chordKey={chord} size={104} /> : <span className="text-sm text-zinc-500">Rasguea…</span>}
        </div>
        <div>
          <div className="text-5xl font-bold text-emerald-400">{chord ?? '—'}</div>
          <div className="text-sm text-zinc-400">{chord ? CHORDS[chord].label : 'Sin acorde estable'}</div>
          <div className="mt-2 flex flex-wrap gap-1 text-xs text-zinc-400">
            {history.map((c, i) => <span key={i} className="rounded bg-zinc-800 px-1.5 py-0.5">{c}</span>)}
          </div>
        </div>
      </div>
      <div className="mt-4 grid grid-cols-4 gap-2">
        {Object.keys(CHORDS).map((k, i) => {
          const sc = scores[k] ?? 0;
          return (
            <button key={k} disabled={!on} onClick={() => engine.strum(k)}
              className={`relative min-h-12 overflow-hidden rounded-xl border text-sm font-semibold disabled:opacity-50 ${chord === k ? 'border-emerald-400' : 'border-zinc-700'}`}>
              <span className="absolute inset-y-0 left-0 bg-emerald-500/20" style={{ width: `${Math.max(0, sc) * 100}%` }} />
              <span className="relative">{k}</span>
              <span className="relative block text-[11px] font-normal text-zinc-400"><span className="kbd-only">{CHORD_HOTKEYS[i].toUpperCase()} · </span>{Math.round(sc * 100)}%</span>
            </button>
          );
        })}
      </div>
      <div className="mt-4">
        <div className="text-xs text-zinc-500">Notas que oye (cromagrama)</div>
        <div className="mt-1 flex h-16 items-end gap-1">
          {(frame?.chroma ?? Array(12).fill(0)).map((v, i) => (
            <div key={i} className="flex flex-1 flex-col items-center gap-1">
              <div className="w-full rounded-t bg-sky-400/70" style={{ height: `${v * 44}px` }} />
              <span className="text-[10px] text-zinc-500" title={NOTE_NAMES_ES[i]}>{NOTE_NAMES[i]}</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function LevelMeter({ level, threshold, active }) {
  const scale = (v) => Math.min(100, (Math.sqrt(v) / Math.sqrt(0.3)) * 100);
  return (
    <div className="mt-4">
      <div className="flex justify-between text-xs text-zinc-400">
        <span>Volumen de entrada</span>
        <span>{active ? 'Escuchando sonido' : 'Silencio / ruido'}</span>
      </div>
      <div className="relative mt-1 h-3 overflow-hidden rounded-full bg-zinc-800">
        <div className={`h-full ${active ? 'bg-emerald-400' : 'bg-zinc-500'}`} style={{ width: `${scale(level)}%` }} />
        <div className="absolute inset-y-0 w-0.5 bg-amber-400" style={{ left: `${scale(threshold)}%` }} title="Umbral" />
      </div>
    </div>
  );
}

function Slider({ label, value, min, max, step, fmt, onChange }) {
  return (
    <label className="block text-sm">
      <span className="flex justify-between text-zinc-300"><span>{label}</span><span className="tabular-nums text-zinc-400">{fmt(value)}</span></span>
      <input type="range" className="mt-2 w-full" min={min} max={max} step={step} value={value}
        onChange={(e) => onChange(Number(e.target.value))} />
    </label>
  );
}

function Btn({ active, children, ...p }) {
  return (
    <button {...p} className={`inline-flex min-h-11 items-center gap-2 rounded-xl px-4 font-medium transition-colors ${active ? 'bg-emerald-400 text-emerald-950' : 'bg-zinc-800 hover:bg-zinc-700'}`}>
      {children}
    </button>
  );
}

function Kbd({ children }) {
  return <kbd className="rounded border border-zinc-700 bg-zinc-800 px-1.5 py-0.5 text-xs">{children}</kbd>;
}
