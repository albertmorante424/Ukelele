import { Mic, Keyboard, Square } from 'lucide-react';
import { useAudio } from '../audio/EngineContext.jsx';

/** Estado del audio en la cabecera: escuchando, simulando o apagado. */
export default function AudioBar() {
  const { mode, start, stop } = useAudio();
  if (mode === 'off') {
    return (
      <div className="flex gap-1.5">
        <button onClick={() => start('mic')} aria-label="Activar micrófono"
          className="flex h-10 items-center gap-1.5 rounded-full bg-emerald-400 px-3 text-sm font-semibold text-emerald-950">
          <Mic size={16} /> Micro
        </button>
        <button onClick={() => start('sim')} aria-label="Modo simulación"
          className="flex h-10 w-10 items-center justify-center rounded-full bg-zinc-800"><Keyboard size={16} /></button>
      </div>
    );
  }
  return (
    <button onClick={stop} aria-label="Dejar de escuchar"
      className="flex h-10 items-center gap-2 rounded-full bg-zinc-800 px-3 text-sm font-medium">
      <span className="relative flex h-2.5 w-2.5">
        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-60" />
        <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-emerald-400" />
      </span>
      {mode === 'mic' ? 'Escuchando' : 'Simulación'}
      <Square size={13} className="text-zinc-400" />
    </button>
  );
}
