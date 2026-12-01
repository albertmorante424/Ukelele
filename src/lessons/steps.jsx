import { useEffect, useRef, useState } from 'react';
import { Check, X, Mic, Keyboard, Play, Star, RotateCcw, Timer } from 'lucide-react';
import { useAudio, useFrame } from '../audio/EngineContext.jsx';
import { CHORDS, UKE_STRINGS } from '../audio/dsp.js';
import ChordDiagram from '../components/ChordDiagram.jsx';
import { FIGURES } from './Figures.jsx';
import { useStrums, isChord } from './judge.js';

/* ---------- piezas comunes ---------- */

export function Card({ children, className = '' }) {
  return <div className={`rounded-2xl border border-zinc-800 bg-zinc-900/60 p-5 ${className}`}>{children}</div>;
}

export function PrimaryBtn({ children, className = '', ...p }) {
  return (
    <button {...p} className={`inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-emerald-400 px-5 font-semibold text-emerald-950 transition-colors hover:bg-emerald-300 disabled:opacity-40 ${className}`}>
      {children}
    </button>
  );
}

export function GhostBtn({ children, className = '', ...p }) {
  return (
    <button {...p} className={`inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-zinc-800 px-5 font-medium hover:bg-zinc-700 disabled:opacity-40 ${className}`}>
      {children}
    </button>
  );
}

export function Stars({ n, size = 22 }) {
  return (
    <span className="inline-flex gap-1" aria-label={`${n} de 3 estrellas`}>
      {[1, 2, 3].map((i) => (
        <Star key={i} size={size} className={i <= n ? 'fill-amber-400 text-amber-400' : 'text-zinc-600'} />
      ))}
    </span>
  );
}

/** Los pasos con sonido necesitan el micrófono o la simulación encendidos. */
export function NeedsAudio({ children }) {
  const { mode, start, error } = useAudio();
  if (mode !== 'off') return children;
  return (
    <Card className="text-center">
      <p className="font-semibold">Este ejercicio necesita escucharte</p>
      <p className="mt-1 text-sm text-zinc-400">Activa el micrófono y ten el ukelele a mano. Si estás en un sitio donde no puedes tocar, usa la simulación.</p>
      <div className="mt-4 flex flex-wrap justify-center gap-2">
        <PrimaryBtn onClick={() => start('mic')}><Mic size={18} /> Activar micrófono</PrimaryBtn>
        <GhostBtn onClick={() => start('sim')}><Keyboard size={18} /> Simulación</GhostBtn>
      </div>
      {error && <p className="mt-3 rounded-lg bg-red-950/60 px-3 py-2 text-sm text-red-300">{error}</p>}
    </Card>
  );
}

/** En modo simulación: botones que «tocan» por ti. */
export function SimPad({ chords }) {
  const { engine, mode } = useAudio();
  if (mode !== 'sim') return null;
  return (
    <div className="mt-4 rounded-xl border border-dashed border-zinc-700 p-3">
      <div className="mb-2 text-xs text-zinc-400">Simulación: toca para que suene</div>
      <div className="flex flex-wrap gap-2">
        {chords.map((k) => (
          <button key={k} onPointerDown={() => engine.strum(k)}
            className="min-h-12 min-w-14 rounded-xl bg-zinc-800 px-3 font-semibold active:bg-zinc-700">{k}</button>
        ))}
      </div>
    </div>
  );
}

function Feedback({ fb }) {
  if (!fb) return <div className="h-6" />;
  return (
    <div className={`flex h-6 items-center justify-center gap-1.5 text-sm font-medium ${fb.ok ? 'text-emerald-400' : 'text-amber-400'}`}>
      {fb.ok ? <Check size={16} /> : <X size={16} />} {fb.text}
    </div>
  );
}

function missText(strum, target) {
  if (strum.score >= 0.7 && strum.chord !== target) return `Sonó como ${strum.chord}. Revisa la digitación de ${target}`;
  return 'No sonó claro: comprueba que cada cuerda suene';
}

/* ---------- pasos ---------- */

export function InfoStep({ step, onDone }) {
  const Fig = step.figure && FIGURES[step.figure];
  const { engine } = useAudio();
  const playDemo = async () => {
    await engine.ensure();
    const { bpm, pattern, chord } = step.demo;
    const beat = 60 / bpm, t0 = engine.now + 0.15;
    for (let bar = 0; bar < 2; bar++) {
      for (let b = 0; b < 4; b++) engine.click(t0 + (bar * 4 + b) * beat, b === 0);
      for (const p of pattern) engine.strum(chord, p.dir === 'U', t0 - engine.now + (bar * 4 + p.pos / 2) * beat);
    }
  };
  return (
    <div className="space-y-4">
      <h2 className="text-2xl font-bold leading-tight">{step.title}</h2>
      {Fig && <Card className="p-3"><Fig /></Card>}
      {step.chord && (
        <div className="flex items-center gap-5">
          <ChordDiagram chordKey={step.chord} size={130} />
          <div>
            <div className="text-5xl font-bold text-emerald-400">{step.chord}</div>
            <div className="text-zinc-400">{CHORDS[step.chord].label}</div>
          </div>
        </div>
      )}
      {step.text.map((t, i) => <p key={i} className="text-[17px] leading-relaxed text-zinc-200">{t}</p>)}
      {step.demo && <GhostBtn onClick={playDemo}><Play size={18} /> Escuchar el patrón</GhostBtn>}
      <PrimaryBtn className="w-full" onClick={() => onDone({})}>Entendido</PrimaryBtn>
    </div>
  );
}

export function QuizStep({ step, onDone }) {
  const [picked, setPicked] = useState(null);
  const right = picked === step.answer;
  return (
    <div className="space-y-4">
      <div className="text-sm font-medium text-emerald-400">Comprueba lo que has aprendido</div>
      <h2 className="text-2xl font-bold leading-tight">{step.question}</h2>
      <div className="space-y-2">
        {step.options.map((o, i) => {
          const state = picked === null ? '' : i === step.answer && right ? 'border-emerald-400 bg-emerald-400/10' : i === picked ? 'border-amber-400 bg-amber-400/10' : 'opacity-60';
          return (
            <button key={i} disabled={right} onClick={() => setPicked(i)}
              className={`block min-h-14 w-full rounded-xl border border-zinc-700 bg-zinc-900 px-4 text-left text-[17px] ${state}`}>
              {o}
            </button>
          );
        })}
      </div>
      {picked !== null && (
        <Card className={right ? 'border-emerald-700' : 'border-amber-700'}>
          <p className="font-semibold">{right ? '¡Correcto!' : 'Casi. Prueba otra opción.'}</p>
          {right && <p className="mt-1 text-zinc-300">{step.explain}</p>}
        </Card>
      )}
      {right && <PrimaryBtn className="w-full" onClick={() => onDone({})}>Continuar</PrimaryBtn>}
    </div>
  );
}

export function ChecklistStep({ step, onDone }) {
  const [checked, setChecked] = useState(() => step.items.map(() => false));
  const all = checked.every(Boolean);
  return (
    <div className="space-y-4">
      <h2 className="text-2xl font-bold leading-tight">{step.title}</h2>
      <div className="space-y-2">
        {step.items.map((it, i) => (
          <button key={i} onClick={() => setChecked((c) => c.map((v, j) => (j === i ? !v : v)))}
            className={`flex min-h-14 w-full items-center gap-3 rounded-xl border px-4 text-left ${checked[i] ? 'border-emerald-500 bg-emerald-400/10' : 'border-zinc-700 bg-zinc-900'}`}>
            <span className={`flex h-6 w-6 flex-none items-center justify-center rounded-md border ${checked[i] ? 'border-emerald-400 bg-emerald-400 text-emerald-950' : 'border-zinc-500'}`}>
              {checked[i] && <Check size={16} />}
            </span>
            <span className="text-[16px]">{it}</span>
          </button>
        ))}
      </div>
      <PrimaryBtn className="w-full" disabled={!all} onClick={() => onDone({})}>
        {all ? 'Todo listo' : `Marca los ${step.items.length} puntos`}
      </PrimaryBtn>
    </div>
  );
}

export function TuneStep({ onDone }) {
  const frame = useFrame();
  const { engine, mode } = useAudio();
  const [ok, setOk] = useState([false, false, false, false]);
  const hold = useRef({ name: null, n: 0 });
  const s = frame?.pitch?.string;

  useEffect(() => {
    if (!s || Math.abs(s.cents) > 40) { hold.current = { name: null, n: 0 }; return; }
    if (Math.abs(s.cents) <= 7) {
      hold.current = hold.current.name === s.name ? { name: s.name, n: hold.current.n + 1 } : { name: s.name, n: 1 };
      if (hold.current.n >= 10) {
        const i = UKE_STRINGS.findIndex((u) => u.name === s.name);
        setOk((o) => (o[i] ? o : o.map((v, j) => (j === i ? true : v))));
      }
    } else hold.current = { name: null, n: 0 };
  }, [frame, s]);

  const all = ok.every(Boolean);
  const cents = s ? Math.max(-50, Math.min(50, s.cents)) : 0;
  const inTune = s && Math.abs(s.cents) <= 7;
  return (
    <NeedsAudio>
      <div className="space-y-4">
        <h2 className="text-2xl font-bold">Afina las 4 cuerdas</h2>
        <p className="text-zinc-400">Toca cada cuerda suelta hasta que se ponga verde.</p>
        <Card className="text-center">
          <div className={`text-6xl font-bold tabular-nums ${inTune ? 'text-emerald-400' : ''}`}>{s ? s.name : '—'}</div>
          <div className="relative mx-auto mt-4 h-3 max-w-xs rounded-full bg-zinc-800">
            <div className="absolute inset-y-0 left-1/2 w-[14%] -translate-x-1/2 rounded-full bg-emerald-500/30" />
            {s && <div className={`absolute -top-1.5 h-6 w-1.5 -translate-x-1/2 rounded-full ${inTune ? 'bg-emerald-400' : 'bg-amber-400'}`} style={{ left: `${50 + cents}%` }} />}
          </div>
          <div className="mt-3 h-5 text-sm font-medium">
            {s && (inTune ? <span className="text-emerald-400">¡Afinada! Mantén…</span>
              : <span className="text-amber-400">{s.cents < 0 ? `Grave (${Math.round(s.cents)} ¢): tensa` : `Aguda (+${Math.round(s.cents)} ¢): destensa`}</span>)}
          </div>
        </Card>
        <div className="grid grid-cols-4 gap-2">
          {UKE_STRINGS.map((u, i) => (
            <button key={u.name} onPointerDown={() => mode === 'sim' && engine.pluckString(i)}
              className={`min-h-16 rounded-xl border ${ok[i] ? 'border-emerald-400 bg-emerald-400/15' : s?.name === u.name ? 'border-amber-400' : 'border-zinc-700 bg-zinc-900'}`}>
              <div className="flex items-center justify-center gap-1 font-bold">{ok[i] && <Check size={16} className="text-emerald-400" />}{u.name}</div>
              <div className="text-xs text-zinc-400">{u.label}</div>
            </button>
          ))}
        </div>
        {mode === 'sim' && <p className="text-center text-xs text-zinc-500">Simulación: pulsa cada cuerda.</p>}
        <PrimaryBtn className="w-full" disabled={!all} onClick={() => onDone({})}>{all ? 'Ukelele afinado' : `${ok.filter(Boolean).length} de 4 cuerdas afinadas`}</PrimaryBtn>
      </div>
    </NeedsAudio>
  );
}

export function ChordStep({ step, onDone }) {
  const { chord, reps } = step;
  const [hits, setHits] = useState(0);
  const [misses, setMisses] = useState(0);
  const [fb, setFb] = useState(null);
  const finished = hits >= reps;

  useStrums({
    enabled: !finished,
    onStrum: (st) => {
      if (isChord(st, chord)) { setHits((h) => h + 1); setFb({ ok: true, text: '¡Bien!' }); }
      else { setMisses((m) => m + 1); setFb({ ok: false, text: missText(st, chord) }); }
    },
  });

  useEffect(() => {
    if (finished) onDone({ stars: misses === 0 ? 3 : misses <= 2 ? 2 : 1 });
  }, [finished]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <NeedsAudio>
      <div className="space-y-4">
        <h2 className="text-2xl font-bold">Toca {CHORDS[chord].label} ({chord}) {reps} veces</h2>
        <p className="text-zinc-400">Rasguea una vez, deja que suene y vuelve a rasguear.</p>
        <Card className="flex items-center justify-center gap-6">
          <ChordDiagram chordKey={chord} size={120} />
          <div className="text-center">
            <div className="text-6xl font-bold text-emerald-400">{chord}</div>
            <div className="mt-3 flex justify-center gap-2">
              {Array.from({ length: reps }, (_, i) => (
                <span key={i} className={`h-4 w-4 rounded-full ${i < hits ? 'bg-emerald-400' : 'bg-zinc-700'}`} />
              ))}
            </div>
          </div>
        </Card>
        <Feedback fb={fb} />
        <SimPad chords={[chord, ...nearby(chord)]} />
      </div>
    </NeedsAudio>
  );
}

const nearby = (k) => ({ C: ['Am', 'Em'], Am: ['C', 'F'], F: ['Am', 'C'], G: ['Em', 'C'], D: ['A', 'G'], Em: ['G', 'C'], A: ['Am', 'D'], E7: ['Em', 'G'] })[k] || [];

export function ChangesStep({ step, onDone }) {
  const minute = step.mode === 'minute';
  const seq = minute ? null : step.sequence;
  const [i, setI] = useState(0);
  const [t0, setT0] = useState(null);
  const [now, setNow] = useState(0);
  const [fb, setFb] = useState(null);
  const [result, setResult] = useState(null);
  const target = minute ? step.chords[i % 2] : seq[i];
  const next = minute ? step.chords[(i + 1) % 2] : seq[i + 1];

  useEffect(() => {
    if (t0 === null || result) return undefined;
    const id = setInterval(() => setNow(performance.now()), 100);
    return () => clearInterval(id);
  }, [t0, result]);

  const elapsed = t0 === null ? 0 : ((result ? result.at : now) - t0) / 1000;

  // Modo minuto: fin de tiempo
  useEffect(() => {
    if (minute && t0 !== null && !result && elapsed >= step.seconds) {
      const [one, two, three] = step.stars;
      const stars = i >= three ? 3 : i >= two ? 2 : i >= one ? 1 : 0;
      setResult({ at: t0 + step.seconds * 1000, count: i, stars });
    }
  }, [elapsed]); // eslint-disable-line react-hooks/exhaustive-deps

  useStrums({
    enabled: !result,
    onStrum: (st) => {
      if (isChord(st, target)) {
        if (t0 === null) setT0(performance.now() - 400);
        setFb({ ok: true, text: target });
        const ni = i + 1;
        setI(ni);
        if (!minute && ni >= seq.length) {
          const secs = (performance.now() - (t0 ?? performance.now() - 400)) / 1000;
          const [s1, s2, s3] = step.stars;
          setResult({ at: performance.now(), secs, stars: secs <= s3 ? 3 : secs <= s2 ? 2 : 1 });
        }
      } else setFb({ ok: false, text: missText(st, target) });
    },
  });

  const retry = () => { setI(0); setT0(null); setResult(null); setFb(null); };

  if (result) {
    const passed = result.stars > 0;
    return (
      <div className="space-y-4 text-center">
        <h2 className="text-2xl font-bold">{passed ? '¡Conseguido!' : 'Casi'}</h2>
        <Stars n={result.stars} size={34} />
        <p className="text-lg">{minute ? `${result.count} cambios correctos en ${step.seconds} s` : `Secuencia completa en ${result.secs.toFixed(1)} s`}</p>
        {!passed && <p className="text-zinc-400">Necesitas al menos {step.stars[0]} cambios. Ve despacio y fíjate en qué dedo se mueve.</p>}
        <div className="flex gap-2">
          <GhostBtn className="flex-1" onClick={retry}><RotateCcw size={18} /> Repetir</GhostBtn>
          {passed && <PrimaryBtn className="flex-1" onClick={() => onDone({ stars: result.stars, best: minute ? result.count : result.secs })}>Continuar</PrimaryBtn>}
        </div>
      </div>
    );
  }

  return (
    <NeedsAudio>
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-2xl font-bold">{minute ? `${step.chords.join(' ↔ ')} en ${step.seconds} s` : 'Toca la secuencia'}</h2>
          <span className="flex items-center gap-1 tabular-nums text-zinc-300"><Timer size={18} />{minute ? Math.max(0, step.seconds - elapsed).toFixed(0) : elapsed.toFixed(1)} s</span>
        </div>
        {!minute && (
          <div className="flex flex-wrap gap-1.5">
            {seq.map((c, j) => (
              <span key={j} className={`rounded-lg px-2.5 py-1 text-sm font-semibold ${j < i ? 'bg-emerald-400/20 text-emerald-300' : j === i ? 'bg-emerald-400 text-emerald-950' : 'bg-zinc-800 text-zinc-400'}`}>{c}</span>
            ))}
          </div>
        )}
        <Card className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <ChordDiagram chordKey={target} size={110} />
            <div>
              <div className="text-xs text-zinc-400">Ahora</div>
              <div className="text-6xl font-bold text-emerald-400">{target}</div>
            </div>
          </div>
          {next && (
            <div className="text-center opacity-70">
              <div className="text-xs text-zinc-400">Después</div>
              <ChordDiagram chordKey={next} size={60} />
            </div>
          )}
        </Card>
        {minute && <div className="text-center text-lg">Cambios: <b className="text-emerald-400">{i}</b></div>}
        <p className="text-center text-sm text-zinc-500">{t0 === null ? 'El tiempo empieza con tu primer acorde correcto.' : ''}</p>
        <Feedback fb={fb} />
        <SimPad chords={minute ? step.chords : [...new Set(seq)]} />
      </div>
    </NeedsAudio>
  );
}
