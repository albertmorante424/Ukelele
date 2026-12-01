import { useEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowUp, Play, RotateCcw, Volume2, VolumeX } from 'lucide-react';
import { useAudio } from '../audio/EngineContext.jsx';
import ChordDiagram from '../components/ChordDiagram.jsx';
import { useStrums, isChord, starsFromRatio } from './judge.js';
import { Card, PrimaryBtn, GhostBtn, Stars, NeedsAudio } from './steps.jsx';

const COUNT_IN = 4; // pulsos de cuenta atrás

/**
 * Ejercicio de ritmo con metrónomo: cada rasgueo esperado tiene un instante.
 * Acierto = rasgueo dentro de la tolerancia (+ acorde correcto si el compás lo pide).
 */
export default function RhythmStep({ step, onDone }) {
  const { engine, mode, settings, updateSettings } = useAudio();
  const { bpm, bars, pattern, chords } = step;
  const beat = 60 / bpm;
  const tol = Math.min(0.14, beat * 0.22);

  const [phase, setPhase] = useState('ready'); // ready | count | play | result
  const [t, setT] = useState(0);
  const [, force] = useState(0);
  const run = useRef(null);

  const start = async () => {
    await engine.ensure();
    const t0 = engine.now + 0.3;
    const playAt = t0 + COUNT_IN * beat;
    const events = [];
    for (let b = 0; b < bars; b++)
      for (const p of pattern)
        events.push({ time: playAt + (b * 4 + p.pos / 2) * beat, dir: p.dir, bar: b, chord: chords?.[b] ?? null, hit: null, chordOk: null, onset: null });
    const end = playAt + bars * 4 * beat;
    run.current = { t0, playAt, end, events, nextClick: 0, extra: 0 };
    setPhase('count');
  };

  // Metrónomo (programado con antelación en el reloj de audio) + animación
  useEffect(() => {
    if (phase !== 'count' && phase !== 'play') return undefined;
    const r = run.current;
    const totalBeats = COUNT_IN + bars * 4;
    const sched = setInterval(() => {
      while (r.nextClick < totalBeats && r.t0 + r.nextClick * beat < engine.now + 0.12) {
        engine.click(r.t0 + r.nextClick * beat, r.nextClick % 4 === 0);
        r.nextClick++;
      }
    }, 25);
    let raf;
    const tick = () => {
      const now = engine.now;
      setT(now);
      if (now >= r.playAt && phase === 'count') setPhase('play');
      // marca como fallo lo que ya pasó sin rasgueo
      for (const e of r.events) if (e.hit === null && now > e.time + tol + 0.05) e.hit = false;
      if (now > r.end + 0.5) { setPhase('result'); return; }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => { clearInterval(sched); cancelAnimationFrame(raf); };
  }, [phase]); // eslint-disable-line react-hooks/exhaustive-deps

  useStrums({
    enabled: phase === 'play' || phase === 'count',
    onOnset: ({ time }) => {
      const r = run.current;
      if (!r) return;
      let best = null;
      for (const e of r.events) {
        if (e.hit) continue;
        const d = Math.abs(e.time - time);
        if (d <= tol && (!best || d < Math.abs(best.time - time))) best = e;
      }
      if (best) { best.hit = true; best.onset = time; best.delta = time - best.time; }
      else r.extra++;
      force((n) => n + 1);
    },
    onStrum: (st) => {
      const e = run.current?.events.find((ev) => ev.onset === st.time);
      if (e && e.chord) { e.chordOk = isChord(st, e.chord, 0.7); force((n) => n + 1); }
    },
  });

  const r = run.current;
  const curBar = r && t >= r.playAt ? Math.min(bars - 1, Math.floor((t - r.playAt) / (4 * beat))) : 0;
  const posInBar = r && t >= r.playAt ? ((t - r.playAt) / beat) % 4 : -1;
  const curChord = chords?.[curBar] ?? 'C';
  const nextChord = chords?.[curBar + 1];
  const countLeft = r && phase === 'count' ? Math.max(1, COUNT_IN - Math.floor((t - r.t0) / beat)) : null;

  const simStrum = () => {
    if (!r) return;
    const now = engine.now;
    const near = r.events.reduce((a, e) => (Math.abs(e.time - now) < Math.abs(a.time - now) ? e : a), r.events[0]);
    engine.strum(curChord, near.dir === 'U');
  };

  if (phase === 'result') {
    const evs = r.events;
    const score = evs.reduce((s, e) => s + (e.hit ? (e.chord ? (e.chordOk === false ? 0.5 : 1) : 1) : 0), 0);
    const ratio = score / evs.length;
    const hits = evs.filter((e) => e.hit);
    const avg = hits.length ? (hits.reduce((s, e) => s + e.delta, 0) / hits.length) * 1000 : 0;
    const stars = ratio >= step.pass ? Math.max(1, starsFromRatio(ratio, [step.pass, 0.8, 0.92])) : 0;
    const wrongChords = evs.filter((e) => e.chordOk === false).length;
    return (
      <div className="space-y-4 text-center">
        <h2 className="text-2xl font-bold">{stars ? '¡Buen ritmo!' : 'Sigue practicando'}</h2>
        <Stars n={stars} size={34} />
        <p className="text-lg">{Math.round(ratio * 100)} % de precisión</p>
        <Card className="space-y-1 text-left text-sm text-zinc-300">
          <p>A tiempo: {hits.length} de {evs.length} rasgueos</p>
          {chords && <p>Acorde equivocado: {wrongChords}</p>}
          {hits.length > 2 && Math.abs(avg) > 35 && <p>Tiendes a ir {avg > 0 ? 'un poco tarde' : 'un poco adelantada'} ({Math.round(Math.abs(avg))} ms).</p>}
          {r.extra > 3 && <p>Rasgueos de más: {r.extra}. Fíjate en los huecos del patrón.</p>}
        </Card>
        {!stars && <p className="text-zinc-400">Necesitas un {Math.round(step.pass * 100)} %. Prueba mirando las flechas y contando en voz alta.</p>}
        <div className="flex gap-2">
          <GhostBtn className="flex-1" onClick={() => { run.current = null; setPhase('ready'); }}><RotateCcw size={18} /> Repetir</GhostBtn>
          {stars > 0 && <PrimaryBtn className="flex-1" onClick={() => onDone({ stars, best: Math.round(ratio * 100) })}>Continuar</PrimaryBtn>}
        </div>
      </div>
    );
  }

  return (
    <NeedsAudio>
      <div className="space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-2xl font-bold leading-tight">{step.title}</h2>
            <p className="text-sm text-zinc-400">{bpm} BPM · {bars} compases</p>
          </div>
          <button aria-label="Sonido del metrónomo" onClick={() => updateSettings({ metronomeVolume: settings.metronomeVolume > 0 ? 0 : 0.5 })}
            className="flex h-12 w-12 flex-none items-center justify-center rounded-xl bg-zinc-800">
            {settings.metronomeVolume > 0 ? <Volume2 size={20} /> : <VolumeX size={20} />}
          </button>
        </div>

        <Card>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              {chords && <ChordDiagram chordKey={curChord} size={64} />}
              <div>
                <div className="text-xs text-zinc-400">{chords ? 'Acorde' : 'Cuerdas al aire'}</div>
                <div className="text-4xl font-bold text-emerald-400">{chords ? curChord : '—'}</div>
              </div>
            </div>
            <div className="text-right">
              <div className="text-xs text-zinc-400">Compás</div>
              <div className="text-2xl font-semibold tabular-nums">{phase === 'play' ? curBar + 1 : 0}/{bars}</div>
              {nextChord && nextChord !== curChord && <div className="text-xs text-zinc-400">Después: <b className="text-zinc-200">{nextChord}</b></div>}
            </div>
          </div>

          {/* Pulsos */}
          <div className="mt-5 grid grid-cols-4 gap-2">
            {[0, 1, 2, 3].map((b) => {
              const on = phase === 'count' ? (COUNT_IN - countLeft) === b : Math.floor(posInBar) === b;
              return (
                <div key={b} className={`flex h-10 items-center justify-center rounded-lg text-lg font-bold transition-colors duration-75 ${on ? (b === 0 ? 'bg-emerald-400 text-emerald-950' : 'bg-zinc-200 text-zinc-900') : 'bg-zinc-800 text-zinc-500'}`}>
                  {b + 1}
                </div>
              );
            })}
          </div>

          {/* Patrón del compás actual: 8 corcheas */}
          <div className="relative mt-3 grid grid-cols-8 gap-1">
            {Array.from({ length: 8 }, (_, pos) => {
              const p = pattern.find((x) => x.pos === pos);
              const e = r?.events.find((ev) => ev.bar === curBar && Math.round(((ev.time - r.playAt) / beat - curBar * 4) * 2) === pos);
              const color = !p ? 'text-zinc-700' : e?.hit ? (e.chordOk === false ? 'text-amber-400' : 'text-emerald-400') : e?.hit === false ? 'text-red-400' : 'text-zinc-200';
              return (
                <div key={pos} className="flex flex-col items-center">
                  <div className={`flex h-12 items-center ${color}`}>
                    {p ? (p.dir === 'D' ? <ArrowDown size={30} strokeWidth={3} /> : <ArrowUp size={24} strokeWidth={3} />) : <span className="text-xl">·</span>}
                  </div>
                  <span className="text-[11px] text-zinc-500">{pos % 2 ? 'y' : pos / 2 + 1}</span>
                </div>
              );
            })}
            {posInBar >= 0 && (
              <div className="pointer-events-none absolute -top-1 bottom-4 w-0.5 bg-emerald-400" style={{ left: `${(posInBar / 4) * 100 + 6.25}%` }} />
            )}
          </div>
        </Card>

        {phase === 'ready' && (
          <PrimaryBtn className="w-full" onClick={start}><Play size={18} /> Empezar (cuenta atrás de 4)</PrimaryBtn>
        )}
        {phase === 'count' && <div className="text-center text-5xl font-bold text-emerald-400">{countLeft}</div>}
        {phase === 'play' && mode === 'mic' && <p className="text-center text-sm text-zinc-400">Rasguea siguiendo las flechas</p>}
        {mode === 'sim' && phase !== 'ready' && (
          <button onPointerDown={simStrum}
            className="flex min-h-24 w-full items-center justify-center rounded-2xl border border-dashed border-zinc-600 bg-zinc-900 text-lg font-semibold active:bg-zinc-800">
            Simulación: toca aquí a tiempo
          </button>
        )}
      </div>
    </NeedsAudio>
  );
}
