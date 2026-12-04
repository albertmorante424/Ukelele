import { useEffect, useRef, useState } from 'react';
import { Minus, Plus, Play, Square, Hand, Timer, Volume2, VolumeX } from 'lucide-react';
import { useAudio } from '../audio/EngineContext.jsx';

const MIN_BPM = 30;
const MAX_BPM = 220;
const METERS = [2, 3, 4, 6];
const PREFS_KEY = 'uke-metronome';
const LOOKAHEAD = 0.12; // segundos programados por adelantado en el reloj de audio

function loadPrefs() {
  try {
    return { bpm: 80, meter: 4, eighths: false, ...JSON.parse(localStorage.getItem(PREFS_KEY) || '{}') };
  } catch {
    return { bpm: 80, meter: 4, eighths: false };
  }
}

const clampBpm = (v) => Math.max(MIN_BPM, Math.min(MAX_BPM, Math.round(v)));

/**
 * Metrónomo independiente del micrófono: suena por los altavoces con el mismo clic
 * que los ejercicios de ritmo. Pulso fuerte al empezar cada compás y corcheas opcionales.
 */
export default function Metronome() {
  const { engine, settings, updateSettings } = useAudio();
  const [prefs, setPrefs] = useState(loadPrefs);
  const [running, setRunning] = useState(false);
  const [beat, setBeat] = useState(-1);
  const live = useRef(prefs);
  const taps = useRef([]);

  const { bpm, meter, eighths } = prefs;
  live.current = prefs;

  const set = (patch) => setPrefs((p) => {
    const next = { ...p, ...patch };
    try { localStorage.setItem(PREFS_KEY, JSON.stringify(next)); } catch { /* sin almacenamiento */ }
    return next;
  });

  // Programador: lee tempo y compás en cada vuelta, así los cambios se oyen al momento
  useEffect(() => {
    if (!running) return undefined;
    let nextTime = engine.now + 0.08;
    let tick = 0; // contador de subdivisiones dentro del compás
    const queue = [];
    const sched = setInterval(() => {
      const { bpm: b, meter: m, eighths: e } = live.current;
      const sub = e ? 2 : 1;
      if (tick >= m * sub) tick = 0;
      while (nextTime < engine.now + LOOKAHEAD) {
        const isBeat = tick % sub === 0;
        const beatIdx = Math.floor(tick / sub);
        if (isBeat) engine.click(nextTime, beatIdx === 0);
        else engine.click(nextTime, false, 0.45);
        if (isBeat) queue.push({ time: nextTime, beatIdx });
        nextTime += 60 / b / sub;
        tick = (tick + 1) % (m * sub);
      }
    }, 25);
    let raf;
    const draw = () => {
      while (queue.length && queue[0].time <= engine.now) setBeat(queue.shift().beatIdx);
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => { clearInterval(sched); cancelAnimationFrame(raf); setBeat(-1); };
  }, [running, engine]);

  const toggle = async () => {
    if (running) { setRunning(false); return; }
    await engine.ensure();
    if (settings.metronomeVolume <= 0) updateSettings({ metronomeVolume: 0.5 });
    setRunning(true);
  };

  // Marcar el tempo con toques: media de los últimos intervalos
  const tap = () => {
    const now = performance.now();
    const t = taps.current.filter((x) => now - x < 2500);
    t.push(now);
    taps.current = t.slice(-6);
    if (taps.current.length >= 2) {
      const iv = [];
      for (let i = 1; i < taps.current.length; i++) iv.push(taps.current[i] - taps.current[i - 1]);
      set({ bpm: clampBpm(60000 / (iv.reduce((a, b) => a + b, 0) / iv.length)) });
    }
  };

  const vol = settings.metronomeVolume;

  return (
    <section className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-5">
      <div className="flex items-center justify-between gap-3">
        <h3 className="flex items-center gap-2 font-semibold"><Timer size={18} /> Metrónomo</h3>
        <span className="text-xs text-zinc-500">No necesita micrófono</span>
      </div>

      {/* Pulsos del compás */}
      <div className="mt-4 grid gap-2" style={{ gridTemplateColumns: `repeat(${meter}, minmax(0, 1fr))` }}>
        {Array.from({ length: meter }, (_, i) => (
          <div key={i}
            className={`flex h-12 items-center justify-center rounded-xl text-lg font-bold transition-colors duration-75 ${beat === i ? (i === 0 ? 'bg-emerald-400 text-emerald-950' : 'bg-zinc-200 text-zinc-900') : 'bg-zinc-800 text-zinc-500'}`}>
            {i + 1}
          </div>
        ))}
      </div>

      {/* Tempo */}
      <div className="mt-5 flex items-center justify-between gap-3">
        <button aria-label="Bajar 5 BPM" onClick={() => set({ bpm: clampBpm(bpm - 5) })}
          className="flex h-14 w-14 flex-none items-center justify-center rounded-xl bg-zinc-800 active:bg-zinc-700"><Minus size={22} /></button>
        <div className="text-center">
          <div className="text-5xl font-bold tabular-nums">{bpm}</div>
          <div className="text-xs text-zinc-400">BPM · {tempoName(bpm)}</div>
        </div>
        <button aria-label="Subir 5 BPM" onClick={() => set({ bpm: clampBpm(bpm + 5) })}
          className="flex h-14 w-14 flex-none items-center justify-center rounded-xl bg-zinc-800 active:bg-zinc-700"><Plus size={22} /></button>
      </div>
      <input type="range" aria-label="Tempo" className="mt-4 w-full" min={MIN_BPM} max={MAX_BPM} step={1} value={bpm}
        onChange={(e) => set({ bpm: Number(e.target.value) })} />

      <div className="mt-4 grid grid-cols-2 gap-2">
        <button onClick={toggle}
          className={`inline-flex min-h-14 items-center justify-center gap-2 rounded-xl text-lg font-semibold ${running ? 'bg-zinc-200 text-zinc-900' : 'bg-emerald-400 text-emerald-950'}`}>
          {running ? <><Square size={18} /> Parar</> : <><Play size={18} /> Empezar</>}
        </button>
        <button onClick={tap}
          className="inline-flex min-h-14 items-center justify-center gap-2 rounded-xl bg-zinc-800 font-semibold active:bg-zinc-700">
          <Hand size={18} /> Marcar tempo
        </button>
      </div>

      {/* Compás y subdivisión */}
      <div className="mt-4 space-y-3 text-sm">
        <div>
          <div className="mb-1.5 text-zinc-400">Pulsos por compás</div>
          <div className="grid grid-cols-4 gap-2">
            {METERS.map((m) => (
              <button key={m} onClick={() => set({ meter: m })}
                className={`min-h-11 rounded-xl border font-semibold ${meter === m ? 'border-emerald-400 bg-emerald-400/15 text-emerald-300' : 'border-zinc-700 bg-zinc-800/60'}`}>
                {m}
              </button>
            ))}
          </div>
        </div>
        <div className="grid grid-cols-2 gap-2">
          {[[false, 'Solo pulsos', '1 2 3 4'], [true, 'Con corcheas', '1 y 2 y']].map(([v, label, hint]) => (
            <button key={label} onClick={() => set({ eighths: v })}
              className={`min-h-12 rounded-xl border px-2 ${eighths === v ? 'border-emerald-400 bg-emerald-400/15 text-emerald-300' : 'border-zinc-700 bg-zinc-800/60'}`}>
              <div className="font-semibold">{label}</div>
              <div className="text-[11px] text-zinc-400">{hint}</div>
            </button>
          ))}
        </div>
        <label className="flex items-center gap-3">
          <button aria-label={vol > 0 ? 'Silenciar' : 'Activar sonido'} onClick={() => updateSettings({ metronomeVolume: vol > 0 ? 0 : 0.5 })}
            className="flex h-11 w-11 flex-none items-center justify-center rounded-xl bg-zinc-800">
            {vol > 0 ? <Volume2 size={18} /> : <VolumeX size={18} />}
          </button>
          <input type="range" aria-label="Volumen del metrónomo" className="w-full" min={0} max={1} step={0.05} value={vol}
            onChange={(e) => updateSettings({ metronomeVolume: Number(e.target.value) })} />
        </label>
      </div>
      <p className="mt-3 text-xs text-zinc-500">
        Consejo: empieza lento (60–70 BPM) rasgueando abajo en cada pulso. Cuando te salga limpio 4 veces seguidas, sube 5 BPM.
      </p>
    </section>
  );
}

function tempoName(bpm) {
  if (bpm < 60) return 'Lento';
  if (bpm < 76) return 'Adagio';
  if (bpm < 108) return 'Andante';
  if (bpm < 120) return 'Moderato';
  if (bpm < 156) return 'Allegro';
  return 'Presto';
}
