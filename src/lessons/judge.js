import { useEffect, useRef } from 'react';
import { useAudio } from '../audio/EngineContext.jsx';

const JUDGE_FROM = 0.1;  // s tras el rasgueo: se ignora el ataque (ruido de púa/uña)
const JUDGE_TO = 0.38;   // s tras el rasgueo: momento de dar el veredicto del acorde

/**
 * Escucha rasgueos.
 *  - onOnset({ time }) se llama al instante (para ejercicios de ritmo).
 *  - onStrum({ time, chord, score, scores }) se llama ~0,4 s después con el acorde que sonó.
 */
export function useStrums({ onOnset, onStrum, enabled = true }) {
  const { engine } = useAudio();
  const cbs = useRef({});
  cbs.current = { onOnset, onStrum };

  useEffect(() => {
    if (!enabled) return undefined;
    let pending = [];
    return engine.on((f) => {
      if (!f) return;
      if (f.onset) {
        cbs.current.onOnset?.({ time: f.onsetTime });
        pending.push({ at: f.now, time: f.onsetTime, n: 0, acc: {} });
      }
      const done = [];
      pending = pending.filter((p) => {
        const age = f.now - p.at;
        if (age >= JUDGE_FROM) {
          f.ranking.forEach(({ key, score }) => (p.acc[key] = (p.acc[key] || 0) + score));
          p.n++;
        }
        if (age >= JUDGE_TO) { done.push(p); return false; }
        return true;
      });
      for (const p of done) {
        const scores = Object.fromEntries(Object.entries(p.acc).map(([k, v]) => [k, p.n ? v / p.n : 0]));
        const [chord, score] = Object.entries(scores).sort((a, b) => b[1] - a[1])[0] || [null, 0];
        cbs.current.onStrum?.({ time: p.time, chord, score, scores });
      }
    });
  }, [engine, enabled]);
}

/** ¿El rasgueo corresponde al acorde pedido? Algo más tolerante que el detector libre. */
export function isChord(strum, target, minScore = 0.75) {
  const s = strum.scores?.[target] ?? 0;
  return s >= minScore && (strum.chord === target || s >= strum.score - 0.02);
}

export const starsFromRatio = (r, [one, two, three]) => (r >= three ? 3 : r >= two ? 2 : r >= one ? 1 : 0);
