import { useState } from 'react';
import { ArrowLeft, Check, Trophy } from 'lucide-react';
import { findLesson, ALL_LESSONS } from './lessons.js';
import { InfoStep, QuizStep, ChecklistStep, TuneStep, ChordStep, ChangesStep, PrimaryBtn, GhostBtn, Stars, Card } from './steps.jsx';
import RhythmStep from './RhythmStep.jsx';

const STEP = { info: InfoStep, quiz: QuizStep, checklist: ChecklistStep, tune: TuneStep, chord: ChordStep, changes: ChangesStep, rhythm: RhythmStep };
const AUTO = new Set(['info', 'quiz', 'checklist', 'changes', 'rhythm']); // sin pantalla extra de «¡Bien!» (o no puntúan o ya muestran su resultado)

// `lesson` permite reproducir lecciones que no están en la ruta (p. ej. el tutorial de una canción)
export default function LessonPlayer({ id: routeId, lesson: given, progress, onExit, onOpen, nextAction, exitLabel = 'Volver a las clases' }) {
  const lesson = given ?? findLesson(routeId);
  const id = lesson?.id;
  const [i, setI] = useState(0);
  const [results, setResults] = useState([]);
  const [justDone, setJustDone] = useState(null);
  const [attempt, setAttempt] = useState(0);

  if (!lesson) return <p className="p-6">Lección no encontrada.</p>;
  const steps = lesson.steps;
  const finished = i >= steps.length;
  const step = steps[i];
  const Comp = step && STEP[step.type];

  const scored = results.filter((r) => r.stars != null);
  const lessonStars = scored.length ? Math.min(...scored.map((r) => r.stars)) : 3;
  const idx = ALL_LESSONS.findIndex((l) => l.id === id);
  const next = given ? null : ALL_LESSONS[idx + 1];

  const handleDone = (res) => {
    const all = [...results, res];
    setResults(all);
    if (AUTO.has(step.type)) advance(all);
    else setJustDone(res);
  };

  const advance = (all = results) => {
    setJustDone(null);
    const ni = i + 1;
    if (ni >= steps.length) {
      const sc = all.filter((r) => r.stars != null);
      progress.complete(id, sc.length ? Math.min(...sc.map((r) => r.stars)) : 3, sc.at(-1)?.best);
    }
    setI(ni);
  };

  return (
    <div className="mx-auto max-w-xl">
      <div className="sticky top-0 z-10 -mx-5 mb-5 flex items-center gap-3 bg-zinc-950/95 px-5 py-3 backdrop-blur">
        <button aria-label={exitLabel} onClick={onExit} className="flex h-11 w-11 flex-none items-center justify-center rounded-xl bg-zinc-800">
          <ArrowLeft size={20} />
        </button>
        <div className="min-w-0 flex-1">
          <div className="truncate text-sm font-semibold">{lesson.title}</div>
          <div className="mt-1.5 flex gap-1">
            {steps.map((_, j) => (
              <span key={j} className={`h-1.5 flex-1 rounded-full ${j < i || finished ? 'bg-emerald-400' : j === i ? 'bg-zinc-300' : 'bg-zinc-800'}`} />
            ))}
          </div>
        </div>
      </div>

      {finished ? (
        <div className="space-y-5 text-center">
          <Trophy size={56} className="mx-auto text-amber-400" />
          <h2 className="text-3xl font-bold">¡Lección completada!</h2>
          <Stars n={lessonStars} size={36} />
          <p className="text-zinc-400">{lessonStars < 3 ? 'Puedes repetirla cuando quieras para conseguir las 3 estrellas.' : 'Perfecta. ¡A por la siguiente!'}</p>
          <div className="flex flex-col gap-2">
            {nextAction && <PrimaryBtn onClick={nextAction.onClick}>{nextAction.label}</PrimaryBtn>}
            {next && <PrimaryBtn onClick={() => onOpen(next.id)}>Siguiente: {next.title}</PrimaryBtn>}
            <GhostBtn onClick={onExit}>{exitLabel}</GhostBtn>
          </div>
        </div>
      ) : justDone ? (
        <Card className="space-y-4 text-center">
          <Check size={44} className="mx-auto rounded-full bg-emerald-400 p-2 text-emerald-950" />
          <h2 className="text-2xl font-bold">¡Bien hecho!</h2>
          {justDone.stars != null && <Stars n={justDone.stars} size={30} />}
          <div className="flex gap-2">
            <GhostBtn className="flex-1" onClick={() => { setResults((r) => r.slice(0, -1)); setJustDone(null); setAttempt((a) => a + 1); }}>Repetir</GhostBtn>
            <PrimaryBtn className="flex-1" onClick={() => advance()}>Continuar</PrimaryBtn>
          </div>
        </Card>
      ) : (
        <Comp key={`${i}-${attempt}`} step={step} onDone={handleDone} />
      )}
    </div>
  );
}
