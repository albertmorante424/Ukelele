import { useEffect, useState } from 'react';
import { GraduationCap, Gauge, Music } from 'lucide-react';
import { EngineProvider, useAudio } from './audio/EngineContext.jsx';
import MicTest from './components/MicTest.jsx';
import AudioBar from './components/AudioBar.jsx';
import LessonsHome from './lessons/LessonsHome.jsx';
import LessonPlayer from './lessons/LessonPlayer.jsx';
import { useProgress } from './lessons/progress.js';
import SongsHome from './songs/SongsHome.jsx';
import SongPlayer from './songs/SongPlayer.jsx';
import { findSong } from './songs/songs.js';

// Rutas por #hash: #clases · #afinador · #leccion-1-3 · #canciones · #cancion-riptide (tutorial) · #tocar-riptide (pista)
const readHash = () => location.hash.slice(1) || 'clases';

function Shell() {
  const [route, setRoute] = useState(readHash);
  const progress = useProgress();
  const { error } = useAudio();

  useEffect(() => {
    const on = () => { setRoute(readHash()); window.scrollTo(0, 0); };
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);

  const go = (r) => { location.hash = r; };
  const lessonId = route.startsWith('leccion-') ? route.slice(8) : null;
  const tutorialSong = route.startsWith('cancion-') ? findSong(route.slice(8)) : null;
  const playSong = route.startsWith('tocar-') ? findSong(route.slice(6)) : null;
  const fullScreen = lessonId || tutorialSong || playSong;
  const tab = lessonId ? 'clases' : tutorialSong || playSong ? 'canciones' : route;

  return (
    <div className="min-h-screen pb-24">
      {!fullScreen && (
        <header className="sticky top-0 z-20 border-b border-zinc-800 bg-zinc-950/95 px-5 py-3 backdrop-blur">
          <div className="mx-auto flex max-w-3xl items-center justify-between gap-3">
            <h1 className="text-xl font-bold tracking-tight">Ukelele</h1>
            <AudioBar />
          </div>
          {error && <p className="mx-auto mt-2 max-w-3xl rounded-lg bg-red-950/60 px-3 py-2 text-sm text-red-300">{error}</p>}
        </header>
      )}

      <main className="mx-auto max-w-3xl px-5 py-5">
        {lessonId ? (
          <LessonPlayer key={lessonId} id={lessonId} progress={progress} onExit={() => go('clases')} onOpen={(id) => go(`leccion-${id}`)} />
        ) : tab === 'afinador' ? (
          <MicTest />
        ) : tutorialSong ? (
          <LessonPlayer key={tutorialSong.id} lesson={tutorialSong.tutorial} progress={progress} exitLabel="Volver a canciones"
            onExit={() => go('canciones')} nextAction={{ label: 'Tocar con la pista', onClick: () => go(`tocar-${tutorialSong.id}`) }} />
        ) : playSong ? (
          <SongPlayer key={playSong.id} songId={playSong.id} onExit={() => go('canciones')} />
        ) : tab === 'canciones' ? (
          <SongsHome progress={progress} onTutorial={(id) => go(`cancion-${id}`)} onPlay={(id) => go(`tocar-${id}`)} />
        ) : (
          <LessonsHome progress={progress} onOpen={(id) => go(`leccion-${id}`)} />
        )}
      </main>

      {!fullScreen && (
        <nav className="fixed inset-x-0 bottom-0 z-20 border-t border-zinc-800 bg-zinc-950/95 backdrop-blur" style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}>
          <div className="mx-auto grid max-w-3xl grid-cols-3">
            {[['clases', 'Clases', GraduationCap], ['afinador', 'Afinador', Gauge], ['canciones', 'Canciones', Music]].map(([id, label, Icon]) => (
              <button key={id} onClick={() => go(id)}
                className={`flex min-h-16 flex-col items-center justify-center gap-1 text-xs font-medium ${tab === id ? 'text-emerald-400' : 'text-zinc-400'}`}>
                <Icon size={22} /> {label}
              </button>
            ))}
          </div>
        </nav>
      )}
    </div>
  );
}

export default function App() {
  return (
    <EngineProvider>
      <Shell />
    </EngineProvider>
  );
}
