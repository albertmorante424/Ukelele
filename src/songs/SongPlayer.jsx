import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, Play, Square, Flame, Repeat, Feather, Volume2, VolumeX, RotateCcw } from 'lucide-react';
import { useAudio } from '../audio/EngineContext.jsx';
import { useStrums, isChord, starsFromRatio } from '../lessons/judge.js';
import { NeedsAudio, PrimaryBtn, GhostBtn, Stars, Card } from '../lessons/steps.jsx';
import ChordDiagram from '../components/ChordDiagram.jsx';
import { findSong, SIMPLE } from './songs.js';

const TEMPOS = [0.5, 0.6, 0.7, 0.8, 0.9, 1];
const PERFECT = 0.05, GOOD = 0.13;
const COLORS = { Am: '#60a5fa', G: '#f472b6', C: '#34d399', F: '#fbbf24', D: '#a78bfa', Em: '#22d3ee', E7: '#fb923c', A: '#f87171' };
const GRADE = { perfect: ['¡Perfecto!', '#34d399'], good: ['Bien', '#7dd3fc'], miss: ['Fallo', '#f87171'], wrong: ['Otro acorde', '#fbbf24'] };
const RECORDS_KEY = 'uke-songs';

function loadRecords() {
  try { return JSON.parse(localStorage.getItem(RECORDS_KEY) || '{}'); } catch { return {}; }
}

export default function SongPlayer({ songId, onExit }) {
  const song = findSong(songId);
  const { engine, mode } = useAudio();
  const [tempo, setTempo] = useState(0.6);
  const [section, setSection] = useState('all');
  const [easy, setEasy] = useState(false);
  const [loop, setLoop] = useState(false);
  const [click, setClick] = useState(true);
  const [phase, setPhase] = useState('ready'); // ready | play | result
  const [, force] = useState(0);
  const [records, setRecords] = useState(loadRecords);
  const run = useRef(null);
  const canvas = useRef(null);

  const beat = 60 / (song.bpm * tempo);
  const pattern = easy ? SIMPLE : song.pattern;

  const start = async () => {
    await engine.ensure();
    const secs = section === 'all' ? song.sections : song.sections.filter((s) => s.id === section);
    const bars = [], marks = [];
    for (const s of secs) { marks.push({ name: s.name, bar: bars.length }); bars.push(...s.bars); }
    const t0 = engine.now + 0.3;
    const playAt = t0 + 4 * beat;
    const barDur = 4 * beat;
    const events = [];
    bars.forEach((chord, b) => pattern.forEach((p) => events.push({ time: playAt + b * barDur + (p.pos / 2) * beat, dir: p.dir, chord, bar: b, grade: null, chordOk: null })));
    run.current = { t0, playAt, barDur, bars, marks, events, end: playAt + bars.length * barDur, nextClick: 0, streak: 0, bestStreak: 0, flash: null };
    setPhase('play');
    force((n) => n + 1);
  };

  const stop = () => { run.current = null; setPhase('ready'); };

  // Metrónomo + dibujo
  useEffect(() => {
    if (phase !== 'play') return undefined;
    const r = run.current;
    const totalBeats = 4 + r.bars.length * 4;
    const sched = setInterval(() => {
      while (r.nextClick < totalBeats && r.t0 + r.nextClick * beat < engine.now + 0.12) {
        if (click) engine.click(r.t0 + r.nextClick * beat, r.nextClick % 4 === 0);
        r.nextClick++;
      }
    }, 25);
    const hud = setInterval(() => force((n) => n + 1), 120); // acorde actual, sección, puntuación
    let raf;
    const frame = () => {
      const now = engine.now;
      for (const e of r.events) {
        if (e.grade === null && now > e.time + GOOD + 0.05) {
          e.grade = 'miss'; r.streak = 0; r.flash = { g: 'miss', at: now }; force((n) => n + 1);
        }
      }
      draw(canvas.current, r, now, beat);
      if (now > r.end + 0.6) {
        if (loop) { start(); return; }
        finish(r);
        return;
      }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => { clearInterval(sched); clearInterval(hud); cancelAnimationFrame(raf); };
  }, [phase, run.current]); // eslint-disable-line react-hooks/exhaustive-deps

  const finish = (r) => {
    const s = summary(r);
    r.result = s;
    if (section === 'all') {
      const key = `${song.id}${easy ? '-facil' : ''}`;
      const prev = records[key];
      if (!prev || s.pct > prev.pct || (s.pct === prev.pct && tempo > prev.tempo)) {
        const next = { ...records, [key]: { pct: s.pct, stars: s.stars, tempo } };
        setRecords(next);
        try { localStorage.setItem(RECORDS_KEY, JSON.stringify(next)); } catch { /* sin almacenamiento */ }
        r.result.record = true;
      }
    }
    setPhase('result');
  };

  useStrums({
    enabled: phase === 'play',
    onOnset: ({ time }) => {
      const r = run.current;
      if (!r) return;
      let best = null;
      for (const e of r.events) {
        if (e.grade && e.grade !== 'miss') continue;
        const d = Math.abs(e.time - time);
        if (d <= GOOD && (!best || d < Math.abs(best.time - time))) best = e;
      }
      if (!best) return;
      best.grade = Math.abs(best.time - time) <= PERFECT ? 'perfect' : 'good';
      best.onset = time;
      r.streak++;
      r.bestStreak = Math.max(r.bestStreak, r.streak);
      r.flash = { g: best.grade, at: engine.now };
      force((n) => n + 1);
    },
    onStrum: (st) => {
      const r = run.current;
      const e = r?.events.find((ev) => ev.onset === st.time);
      if (!e) return;
      e.chordOk = isChord(st, e.chord, 0.7);
      if (!e.chordOk) { r.flash = { g: 'wrong', at: engine.now }; force((n) => n + 1); }
    },
  });

  // Tamaño real del canvas (nítido en pantallas retina)
  useEffect(() => {
    const c = canvas.current;
    if (!c) return undefined;
    const ro = new ResizeObserver(() => {
      const dpr = window.devicePixelRatio || 1;
      c.width = c.clientWidth * dpr;
      c.height = c.clientHeight * dpr;
      if (run.current) draw(c, run.current, engine.now, beat);
      else drawIdle(c, song, pattern);
    });
    ro.observe(c);
    return () => ro.disconnect();
  }, [phase, easy]); // eslint-disable-line react-hooks/exhaustive-deps

  const r = run.current;
  const now = engine.now;
  const live = r ? summary(r, now) : null;
  const curBar = r ? Math.max(0, Math.min(r.bars.length - 1, Math.floor((now - r.playAt) / r.barDur))) : 0;
  const curChord = r ? r.bars[curBar] : song.sections[0].bars[0];
  const nextChord = r ? r.bars[curBar + 1] : null;
  const curSection = r ? [...r.marks].reverse().find((m) => m.bar <= curBar)?.name : null;
  const record = records[`${song.id}${easy ? '-facil' : ''}`];

  const simStrum = () => {
    if (!r) return;
    const t = engine.now;
    const near = r.events.reduce((a, e) => (Math.abs(e.time - t) < Math.abs(a.time - t) ? e : a), r.events[0]);
    engine.strum(near.chord, near.dir === 'U');
  };

  if (phase === 'result' && r?.result) {
    const s = r.result;
    return (
      <div className="mx-auto max-w-xl space-y-5 text-center">
        <Header song={song} onExit={onExit} />
        <h2 className="text-3xl font-bold">{s.stars >= 2 ? '¡Genial!' : s.stars === 1 ? '¡Bien!' : 'Sigue practicando'}</h2>
        <Stars n={s.stars} size={38} />
        <div className="text-5xl font-bold tabular-nums text-emerald-400">{s.pct} %</div>
        {s.record && <p className="font-semibold text-amber-400">¡Nuevo récord!</p>}
        <Card className="grid grid-cols-2 gap-3 text-left text-sm">
          <Stat label="Perfectos" value={s.perfect} />
          <Stat label="Bien" value={s.good} />
          <Stat label="Fallos" value={s.miss} />
          <Stat label="Acorde equivocado" value={s.wrong} />
          <Stat label="Mejor racha" value={r.bestStreak} />
          <Stat label="Velocidad" value={`${Math.round(tempo * 100)} %`} />
        </Card>
        <p className="text-zinc-400">{tip(s, tempo)}</p>
        <div className="flex gap-2">
          <GhostBtn className="flex-1" onClick={stop}>Ajustes</GhostBtn>
          <PrimaryBtn className="flex-1" onClick={start}><RotateCcw size={18} /> Otra vez</PrimaryBtn>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <Header song={song} onExit={onExit} />

      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <ChordDiagram chordKey={curChord} size={58} />
          <div>
            <div className="text-xs text-zinc-400">{curSection ?? 'Acorde'}</div>
            <div className="text-4xl font-bold" style={{ color: COLORS[curChord] }}>{curChord}</div>
          </div>
          {nextChord && nextChord !== curChord && <div className="text-sm text-zinc-400">→ {nextChord}</div>}
        </div>
        <div className="text-right">
          <div className="text-2xl font-bold tabular-nums">{live ? `${live.pct} %` : record ? `${record.pct} %` : '—'}</div>
          <div className="flex items-center justify-end gap-1 text-sm text-zinc-400">
            {live ? <><Flame size={14} className={r.streak >= 8 ? 'text-orange-400' : ''} /> racha {r.streak}</> : record ? 'récord' : 'sin récord'}
          </div>
        </div>
      </div>

      <canvas ref={canvas} className="block h-56 w-full rounded-2xl border border-zinc-800 bg-zinc-900" aria-label="Pista de la canción" />

      {phase === 'play' ? (
        <NeedsAudio>
          <div className="space-y-3">
            {mode === 'sim' && (
              <button onPointerDown={simStrum}
                className="flex min-h-24 w-full items-center justify-center rounded-2xl border border-dashed border-zinc-600 bg-zinc-900 text-lg font-semibold active:bg-zinc-800">
                Simulación: toca aquí a tiempo
              </button>
            )}
            <GhostBtn className="w-full" onClick={stop}><Square size={16} /> Parar</GhostBtn>
          </div>
        </NeedsAudio>
      ) : (
        <div className="space-y-4">
          <Option label="Velocidad">
            {TEMPOS.map((t) => (
              <Chip key={t} on={tempo === t} onClick={() => setTempo(t)}>{Math.round(t * 100)} %</Chip>
            ))}
            <span className="self-center text-xs text-zinc-500">{Math.round(song.bpm * tempo)} BPM</span>
          </Option>
          <Option label="Parte">
            <Chip on={section === 'all'} onClick={() => setSection('all')}>Toda</Chip>
            {song.sections.map((s) => (
              <Chip key={s.id} on={section === s.id} onClick={() => setSection(s.id)}>{s.name}</Chip>
            ))}
          </Option>
          <div className="grid grid-cols-3 gap-2">
            <Toggle on={easy} onClick={() => setEasy(!easy)} icon={Feather} label="Modo fácil" />
            <Toggle on={loop} onClick={() => setLoop(!loop)} icon={Repeat} label="Bucle" />
            <Toggle on={click} onClick={() => setClick(!click)} icon={click ? Volume2 : VolumeX} label="Metrónomo" />
          </div>
          <p className="text-xs text-zinc-500">{easy ? 'Modo fácil: 4 rasgueos hacia abajo por compás.' : 'Island Strum: ↓ · ↓↑ · ↑↓↑ en cada compás.'} {song.note}</p>
          <NeedsAudio>
            <PrimaryBtn className="w-full" onClick={start}><Play size={18} /> Tocar (cuenta atrás de 4)</PrimaryBtn>
          </NeedsAudio>
        </div>
      )}
    </div>
  );
}

/* ---------- puntuación ---------- */

function summary(r, now = Infinity) {
  const done = r.events.filter((e) => e.grade && e.time <= now);
  const val = (e) => (e.grade === 'perfect' ? 1 : e.grade === 'good' ? 0.7 : 0) * (e.chordOk === false ? 0.5 : 1);
  const total = now === Infinity ? r.events.length : Math.max(1, done.length);
  const score = (now === Infinity ? r.events : done).reduce((s, e) => s + val(e), 0);
  const ratio = done.length || now === Infinity ? score / total : 0;
  const count = (g) => r.events.filter((e) => e.grade === g).length;
  return {
    pct: Math.round(ratio * 100),
    stars: starsFromRatio(ratio, [0.6, 0.75, 0.9]),
    perfect: count('perfect'),
    good: count('good'),
    miss: count('miss') + r.events.filter((e) => e.grade === null).length,
    wrong: r.events.filter((e) => e.chordOk === false).length,
  };
}

function tip(s, tempo) {
  if (s.wrong > s.miss && s.wrong > 3) return 'El ritmo va bien, pero algunos acordes no suenan. Repasa los cambios en el tutorial.';
  if (s.stars === 3 && tempo < 1) return 'Lo tienes dominado a esta velocidad: sube un 10 %.';
  if (s.stars === 3) return '¡A velocidad real y con 3 estrellas! Ya te la sabes.';
  if (s.pct < 60) return 'Baja la velocidad o activa el modo fácil, y repite en bucle la parte que más te cueste.';
  return 'Repite hasta llegar al 90 % y después sube la velocidad.';
}

/* ---------- dibujo de la pista ---------- */

function draw(c, r, now, beat) {
  if (!c) return;
  const dpr = window.devicePixelRatio || 1;
  const W = c.width / dpr, H = c.height / dpr;
  const g = c.getContext('2d');
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  g.clearRect(0, 0, W, H);

  const hitX = Math.max(56, W * 0.18);
  const pps = (W - hitX) / (r.barDur * 2.2); // ~2 compases a la vista
  const x = (t) => hitX + (t - now) * pps;
  const chordY = 34, chordH = 46, arrowY = 150;

  // carril de rasgueos
  g.fillStyle = '#18181b';
  g.fillRect(0, arrowY - 36, W, 72);

  // pulsos y compases
  const firstBeat = Math.floor((now - r.t0 - hitX / pps) / beat);
  for (let k = Math.max(0, firstBeat); ; k++) {
    const t = r.t0 + k * beat;
    const px = x(t);
    if (px > W) break;
    if (px < 0) continue;
    g.strokeStyle = k % 4 === 0 ? '#3f3f46' : '#27272a';
    g.lineWidth = k % 4 === 0 ? 2 : 1;
    g.beginPath(); g.moveTo(px, chordY + chordH + 6); g.lineTo(px, H - 6); g.stroke();
  }

  // bloques de acordes
  g.font = '700 20px Inter, system-ui, sans-serif';
  g.textBaseline = 'middle';
  r.bars.forEach((ch, b) => {
    const a = x(r.playAt + b * r.barDur), z = x(r.playAt + (b + 1) * r.barDur);
    if (z < 0 || a > W) return;
    const same = r.bars[b - 1] === ch;
    const col = COLORS[ch] || '#a1a1aa';
    g.globalAlpha = a <= hitX && z > hitX ? 0.95 : 0.55;
    g.fillStyle = col;
    roundRect(g, a + (same ? 0 : 2), chordY, z - a - (same ? 0 : 2) - 2, chordH, 10);
    g.fill();
    g.globalAlpha = 1;
    if (!same || (a <= hitX && z > hitX + 40)) {
      g.fillStyle = '#09090b';
      g.fillText(ch, Math.max(a + 10, Math.min(hitX + 8, z - 40)), chordY + chordH / 2);
    }
  });

  // nombres de sección
  g.font = '600 12px Inter, system-ui, sans-serif';
  g.textBaseline = 'alphabetic';
  for (const m of r.marks) {
    const px = x(r.playAt + m.bar * r.barDur);
    if (px > -80 && px < W) { g.fillStyle = '#a1a1aa'; g.fillText(m.name.toUpperCase(), px + 2, 22); }
  }

  // flechas de rasgueo
  for (const e of r.events) {
    const px = x(e.time);
    if (px < -20 || px > W + 20) continue;
    const col = e.grade === 'perfect' ? '#34d399' : e.grade === 'good' ? '#7dd3fc' : e.grade === 'miss' ? '#f87171' : '#e4e4e7';
    arrow(g, px, arrowY, e.dir, e.chordOk === false ? '#fbbf24' : col, e.grade && e.grade !== 'miss' ? 0.5 : 1);
  }

  // línea de impacto
  g.fillStyle = 'rgba(52,211,153,0.15)';
  g.fillRect(hitX - PERFECT * pps, chordY + chordH + 8, PERFECT * 2 * pps, H - chordY - chordH - 14);
  g.fillStyle = '#34d399';
  g.fillRect(hitX - 1.5, chordY - 6, 3, H - chordY);

  // cuenta atrás
  if (now < r.playAt) {
    const n = Math.max(1, Math.ceil((r.playAt - now) / beat));
    g.fillStyle = 'rgba(9,9,11,0.6)';
    g.fillRect(0, 0, W, H);
    g.fillStyle = '#34d399';
    g.font = '800 72px Inter, system-ui, sans-serif';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(String(n), W / 2, H / 2);
    g.textAlign = 'start';
  }

  // valoración del último rasgueo
  if (r.flash && now - r.flash.at < 0.6) {
    const [txt, col] = GRADE[r.flash.g];
    g.globalAlpha = 1 - (now - r.flash.at) / 0.6;
    g.fillStyle = col;
    g.font = '800 18px Inter, system-ui, sans-serif';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(txt, hitX, H - 14 - (now - r.flash.at) * 20);
    g.textAlign = 'start'; g.globalAlpha = 1;
  }

  // progreso
  const prog = Math.max(0, Math.min(1, (now - r.playAt) / (r.end - r.playAt)));
  g.fillStyle = '#27272a'; g.fillRect(0, H - 3, W, 3);
  g.fillStyle = '#34d399'; g.fillRect(0, H - 3, W * prog, 3);
}

function drawIdle(c, song, pattern) {
  const fake = { t0: 0, playAt: 0, barDur: 4, bars: song.sections[0].bars, marks: [{ name: song.sections[0].name, bar: 0 }], end: 999, flash: null, events: [] };
  fake.bars.forEach((chord, b) => pattern.forEach((p) => fake.events.push({ time: b * 4 + p.pos / 2, dir: p.dir, chord, grade: null })));
  draw(c, fake, 0.3, 1);
}

function arrow(g, x, y, dir, col, alpha) {
  const up = dir === 'U', s = up ? 0.8 : 1;
  g.globalAlpha = alpha;
  g.strokeStyle = col; g.fillStyle = col; g.lineWidth = 4 * s; g.lineCap = 'round';
  const len = 22 * s, head = 10 * s;
  const tip = up ? y - len : y + len, tail = up ? y + len : y - len;
  g.beginPath(); g.moveTo(x, tail); g.lineTo(x, tip - (up ? -head * 0.6 : head * 0.6)); g.stroke();
  g.beginPath(); g.moveTo(x, tip); g.lineTo(x - head, tip + (up ? head : -head)); g.lineTo(x + head, tip + (up ? head : -head)); g.closePath(); g.fill();
  g.globalAlpha = 1;
}

function roundRect(g, x, y, w, h, r) {
  g.beginPath();
  g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
}

/* ---------- piezas de interfaz ---------- */

function Header({ song, onExit }) {
  return (
    <div className="flex items-center gap-3 text-left">
      <button aria-label="Volver a canciones" onClick={onExit} className="flex h-11 w-11 flex-none items-center justify-center rounded-xl bg-zinc-800"><ArrowLeft size={20} /></button>
      <div className="min-w-0">
        <div className="truncate font-bold">{song.title}</div>
        <div className="text-sm text-zinc-400">{song.artist} · {song.bpm} BPM</div>
      </div>
    </div>
  );
}

function Option({ label, children }) {
  return (
    <div>
      <div className="mb-1.5 text-xs font-medium text-zinc-400">{label}</div>
      <div className="flex flex-wrap gap-1.5">{children}</div>
    </div>
  );
}

function Chip({ on, children, ...p }) {
  return (
    <button {...p} className={`min-h-10 rounded-full px-3.5 text-sm font-medium ${on ? 'bg-emerald-400 text-emerald-950' : 'bg-zinc-800 text-zinc-300'}`}>{children}</button>
  );
}

function Toggle({ on, icon: Icon, label, ...p }) {
  return (
    <button {...p} aria-pressed={on} className={`flex min-h-14 flex-col items-center justify-center gap-1 rounded-xl border text-xs font-medium ${on ? 'border-emerald-400 bg-emerald-400/10 text-emerald-300' : 'border-zinc-700 bg-zinc-900 text-zinc-400'}`}>
      <Icon size={18} /> {label}
    </button>
  );
}

function Stat({ label, value }) {
  return (
    <div>
      <div className="text-zinc-400">{label}</div>
      <div className="text-xl font-semibold tabular-nums">{value}</div>
    </div>
  );
}
