import { Lock, Play, Mic, ChevronRight } from 'lucide-react';
import { LEVELS } from './lessons.js';
import { Stars } from './steps.jsx';

export default function LessonsHome({ progress, onOpen }) {
  const { progress: p, isUnlocked, nextLesson, done, total } = progress;
  return (
    <div className="space-y-6">
      <section className="rounded-2xl bg-emerald-400 p-5 text-emerald-950">
        <div className="text-sm font-medium opacity-80">Tu progreso</div>
        <div className="mt-1 text-3xl font-bold">{done} de {total} lecciones</div>
        <div className="mt-3 h-2 overflow-hidden rounded-full bg-emerald-950/20">
          <div className="h-full rounded-full bg-emerald-950" style={{ width: `${(done / total) * 100}%` }} />
        </div>
        {nextLesson && (
          <button onClick={() => onOpen(nextLesson.id)}
            className="mt-4 flex min-h-12 w-full items-center justify-between rounded-xl bg-emerald-950 px-4 font-semibold text-emerald-50">
            <span className="flex items-center gap-2"><Play size={18} /> {done ? 'Continuar' : 'Empezar'}: {nextLesson.title}</span>
            <ChevronRight size={18} />
          </button>
        )}
      </section>

      {LEVELS.map((lv) => {
        const lvDone = lv.lessons.filter((l) => p[l.id]).length;
        return (
          <section key={lv.id}>
            <div className="mb-2 flex items-baseline justify-between gap-3">
              <h2 className="text-lg font-bold">Nivel {lv.id} · {lv.title}</h2>
              <span className="flex-none text-sm tabular-nums text-zinc-400">{lvDone}/{lv.lessons.length}</span>
            </div>
            <p className="mb-3 text-sm text-zinc-400">{lv.subtitle}</p>
            <ul className="overflow-hidden rounded-2xl border border-zinc-800">
              {lv.lessons.map((l) => {
                const unlocked = isUnlocked(l.id);
                const rec = p[l.id];
                return (
                  <li key={l.id} className="border-b border-zinc-800 last:border-0">
                    <button disabled={!unlocked} onClick={() => onOpen(l.id)}
                      className="flex min-h-16 w-full items-center gap-3 bg-zinc-900/60 px-4 py-3 text-left hover:bg-zinc-900 disabled:opacity-45">
                      <span className={`flex h-9 w-9 flex-none items-center justify-center rounded-full text-sm font-bold ${rec ? 'bg-emerald-400 text-emerald-950' : unlocked ? 'bg-zinc-200 text-zinc-900' : 'bg-zinc-800 text-zinc-500'}`}>
                        {unlocked ? l.id.split('-')[1] : <Lock size={15} />}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block font-medium">{l.title}</span>
                        <span className="flex items-center gap-1.5 text-xs text-zinc-400">
                          {l.minutes} min {l.audio && <><span>·</span><Mic size={12} /> con micrófono</>}
                        </span>
                      </span>
                      {rec && <Stars n={rec.stars} size={14} />}
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}
    </div>
  );
}
