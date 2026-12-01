import MicTest from './components/MicTest.jsx';

export default function App() {
  return (
    <div className="min-h-screen">
      <header className="border-b border-zinc-800 px-5 py-4">
        <div className="mx-auto flex max-w-5xl items-baseline justify-between gap-4">
          <h1 className="text-xl font-semibold tracking-tight">Ukelele Trainer</h1>
          <span className="text-sm text-zinc-400">Fase 1 · Motor de audio</span>
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-5 py-6">
        <MicTest />
      </main>
    </div>
  );
}
