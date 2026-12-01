import { useCallback, useState } from 'react';
import { ALL_LESSONS } from './lessons.js';

const KEY = 'uke-progress';

function load() {
  try {
    return JSON.parse(localStorage.getItem(KEY) || '{}');
  } catch {
    return {};
  }
}

/** Progreso guardado en el móvil: { [lessonId]: { stars, best, date } } */
export function useProgress() {
  const [progress, setProgress] = useState(load);

  const complete = useCallback((id, stars, best) => {
    setProgress((p) => {
      const prev = p[id];
      const next = {
        ...p,
        [id]: {
          stars: Math.max(stars, prev?.stars ?? 0),
          best: best ?? prev?.best,
          date: new Date().toISOString().slice(0, 10),
        },
      };
      try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* sin almacenamiento */ }
      return next;
    });
  }, []);

  const reset = useCallback(() => {
    try { localStorage.removeItem(KEY); } catch { /* nada */ }
    setProgress({});
  }, []);

  // Una lección está desbloqueada si ya la hiciste o si la anterior está completada
  const isUnlocked = useCallback((id) => {
    const i = ALL_LESSONS.findIndex((l) => l.id === id);
    return i <= 0 || !!progress[id] || !!progress[ALL_LESSONS[i - 1].id];
  }, [progress]);

  const nextLesson = ALL_LESSONS.find((l) => !progress[l.id]) ?? null;
  const done = ALL_LESSONS.filter((l) => progress[l.id]).length;

  return { progress, complete, reset, isUnlocked, nextLesson, done, total: ALL_LESSONS.length };
}
