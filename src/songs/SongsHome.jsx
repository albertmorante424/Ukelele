import { GraduationCap, Play, Music } from 'lucide-react';
import { SONGS } from './songs.js';
import ChordDiagram from '../components/ChordDiagram.jsx';
import { Stars } from '../lessons/steps.jsx';

const COMING = [
  { title: 'Stand By Me', artist: 'Ben E. King', chords: 'C · Am · F · G' },
  { title: 'Somewhere Over the Rainbow', artist: 'Israel Kamakawiwoʻole', chords: 'C · Em · Am · F · G' },
  { title: 'La Bamba', artist: 'Ritchie Valens', chords: 'C · F · G' },
  { title: "Can't Help Falling in Love", artist: 'Elvis Presley', chords: 'C · Em · Am · F · G · E7' },
];

export default function SongsHome({ progress, onTutorial, onPlay }) {
  let records = {};
  try { records = JSON.parse(localStorage.getItem('uke-songs') || '{}'); } catch { /* nada */ }

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold">Canciones</h2>
      {SONGS.map((s) => {
        const tut = progress.progress[s.tutorial.id];
        const rec = records[s.id];
        return (
          <article key={s.id} className="overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-900/60">
            <div className="bg-gradient-to-br from-sky-500/25 via-emerald-500/10 to-transparent p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="text-2xl font-bold">{s.title}</h3>
                  <p className="text-zinc-300">{s.artist}</p>
                </div>
                <span className="rounded-full bg-zinc-800 px-2.5 py-1 text-xs font-medium text-zinc-300">{s.level}</span>
              </div>
              <p className="mt-3 text-sm text-zinc-300">{s.blurb}</p>
              <div className="mt-4 flex gap-3 overflow-x-auto pb-1">
                {s.chords.map((c) => (
                  <div key={c} className="flex flex-none flex-col items-center">
                    <ChordDiagram chordKey={c} size={52} />
                    <span className="text-sm font-semibold">{c}</span>
                  </div>
                ))}
              </div>
            </div>
            <div className="grid gap-2 p-4 sm:grid-cols-2">
              <button onClick={() => onTutorial(s.id)}
                className="flex min-h-14 items-center gap-3 rounded-xl bg-zinc-800 px-4 text-left hover:bg-zinc-700">
                <GraduationCap size={20} className="flex-none text-emerald-400" />
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold">Aprender paso a paso</span>
                  <span className="text-xs text-zinc-400">{tut ? 'Completado' : '5 pasos · unos 10 min'}</span>
                </span>
                {tut && <Stars n={tut.stars} size={14} />}
              </button>
              <button onClick={() => onPlay(s.id)}
                className="flex min-h-14 items-center gap-3 rounded-xl bg-emerald-400 px-4 text-left text-emerald-950 hover:bg-emerald-300">
                <Play size={20} className="flex-none" />
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold">Tocar con la pista</span>
                  <span className="text-xs opacity-75">{rec ? `Récord: ${rec.pct} % al ${Math.round(rec.tempo * 100)} %` : 'Velocidad ajustable y bucle'}</span>
                </span>
              </button>
            </div>
          </article>
        );
      })}

      <section>
        <h3 className="mb-2 flex items-center gap-2 font-semibold text-zinc-300"><Music size={18} /> Próximamente</h3>
        <ul className="overflow-hidden rounded-2xl border border-zinc-800">
          {COMING.map((c) => (
            <li key={c.title} className="flex items-center justify-between gap-3 border-b border-zinc-800 bg-zinc-900/40 px-4 py-3 last:border-0">
              <span className="min-w-0">
                <span className="block truncate font-medium text-zinc-300">{c.title}</span>
                <span className="text-xs text-zinc-500">{c.artist}</span>
              </span>
              <span className="flex-none text-xs text-zinc-500">{c.chords}</span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
