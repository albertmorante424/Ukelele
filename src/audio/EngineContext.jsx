import { createContext, useContext, useEffect, useRef, useState, useCallback } from 'react';
import { AudioEngine, DEFAULT_SETTINGS } from './audioEngine.js';

const Ctx = createContext(null);
const SETTINGS_KEY = 'uke-settings';

function loadSettings() {
  try {
    return { ...DEFAULT_SETTINGS, ...JSON.parse(localStorage.getItem(SETTINGS_KEY) || '{}') };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

/** Un único motor de audio para toda la app (afinador, clases y, más adelante, canciones). */
export function EngineProvider({ children }) {
  const ref = useRef(null);
  if (!ref.current) ref.current = new AudioEngine(loadSettings());
  const engine = ref.current;
  const [mode, setMode] = useState('off');
  const [error, setError] = useState('');
  const [settings, setSettings] = useState(engine.settings);

  useEffect(() => engine.on((f) => setMode((m) => (f?.mode ?? 'off') === m ? m : f?.mode ?? 'off')), [engine]);
  useEffect(() => () => engine.stop(), [engine]);

  const start = useCallback(async (which) => {
    setError('');
    try {
      await (which === 'mic' ? engine.startMic() : engine.startSim());
      setMode(engine.mode);
    } catch (e) {
      setError(e.message);
    }
  }, [engine]);

  const stop = useCallback(() => { engine.stop(); setMode('off'); }, [engine]);

  const updateSettings = useCallback((patch) => {
    engine.updateSettings(patch);
    setSettings({ ...engine.settings });
    try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(engine.settings)); } catch { /* sin almacenamiento */ }
  }, [engine]);

  return (
    <Ctx.Provider value={{ engine, mode, error, start, stop, settings, updateSettings }}>
      {children}
    </Ctx.Provider>
  );
}

export const useAudio = () => useContext(Ctx);

/** Último fotograma de análisis (se actualiza ~60 veces por segundo mientras escucha). */
export function useFrame() {
  const { engine } = useAudio();
  const [frame, setFrame] = useState(null);
  useEffect(() => engine.on(setFrame), [engine]);
  return frame;
}
