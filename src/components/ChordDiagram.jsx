import { CHORDS } from '../audio/dsp.js';

// Diagrama vertical del mástil: cuerdas G C E A de izquierda a derecha, cejuela arriba.
export default function ChordDiagram({ chordKey, size = 120 }) {
  const ch = CHORDS[chordKey];
  if (!ch) return null;
  const frets = 5, w = 100, h = 130, x0 = 18, y0 = 22, gx = (w - 2 * x0 + 4) / 3, gy = (h - y0 - 8) / frets;
  const sx = (i) => x0 + i * gx;
  return (
    <svg viewBox={`0 0 ${w} ${h}`} width={size} height={(size * h) / w} role="img" aria-label={`Digitación de ${ch.label}`}>
      <rect x={sx(0)} y={y0 - 4} width={sx(3) - sx(0)} height="4" rx="1" fill="#e4e4e7" />
      {Array.from({ length: frets + 1 }, (_, f) => (
        <line key={f} x1={sx(0)} x2={sx(3)} y1={y0 + f * gy} y2={y0 + f * gy} stroke="#52525b" strokeWidth="1" />
      ))}
      {[0, 1, 2, 3].map((i) => (
        <line key={i} x1={sx(i)} x2={sx(i)} y1={y0} y2={y0 + frets * gy} stroke="#a1a1aa" strokeWidth={1 + (3 - i) * 0.15} />
      ))}
      {ch.frets.map((fret, i) =>
        fret === 0 ? (
          <circle key={i} cx={sx(i)} cy={y0 - 12} r="4" fill="none" stroke="#a1a1aa" strokeWidth="1.5" />
        ) : (
          <g key={i}>
            <circle cx={sx(i)} cy={y0 + (fret - 0.5) * gy} r="7.5" fill="#34d399" />
            <text x={sx(i)} y={y0 + (fret - 0.5) * gy + 3.5} textAnchor="middle" fontSize="10" fontWeight="700" fill="#052e1c">
              {ch.fingers[i]}
            </text>
          </g>
        )
      )}
      {['G', 'C', 'E', 'A'].map((n, i) => (
        <text key={n} x={sx(i)} y={h - 0} textAnchor="middle" fontSize="9" fill="#71717a">{n}</text>
      ))}
    </svg>
  );
}
