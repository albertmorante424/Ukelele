// Ilustraciones de las lecciones teóricas.

const INK = '#e4e4e7', MUTED = '#a1a1aa', WOOD = '#d97706', WOOD_D = '#92400e', NECK = '#78350f';

function Label({ x, y, tx, ty, children, anchor = 'middle' }) {
  return (
    <g>
      <line x1={x} y1={y} x2={tx} y2={ty + (ty > y ? -12 : 4)} stroke={MUTED} strokeWidth="1" />
      <text x={tx} y={ty} textAnchor={anchor} fontSize="13" fill={INK}>{children}</text>
    </g>
  );
}

export function UkeParts() {
  return (
    <svg viewBox="0 0 600 230" className="w-full" role="img" aria-label="Partes del ukelele">
      {/* caja */}
      <ellipse cx="400" cy="115" rx="70" ry="58" fill={WOOD} />
      <ellipse cx="505" cy="115" rx="80" ry="72" fill={WOOD} />
      <circle cx="420" cy="115" r="24" fill="#1c1917" />
      <rect x="520" y="95" width="14" height="40" rx="3" fill={WOOD_D} />
      {/* mástil y pala */}
      <rect x="95" y="100" width="300" height="30" fill={NECK} />
      <rect x="30" y="92" width="64" height="46" rx="8" fill="#57534e" />
      <rect x="92" y="98" width="5" height="34" fill="#f5f5f4" />
      {[42, 62, 82].map((x) => (
        <g key={x}>
          <circle cx={x - 4} cy="86" r="6" fill="#d4d4d8" />
          <circle cx={x - 4} cy="144" r="6" fill="#d4d4d8" />
        </g>
      ))}
      {[130, 162, 192, 220, 246, 270, 292, 312, 330, 346].map((x) => (
        <rect key={x} x={x} y="100" width="2" height="30" fill="#d6d3d1" />
      ))}
      {[104, 111, 118, 125].map((y) => (
        <line key={y} x1="95" y1={y} x2="527" y2={y} stroke="#f5f5f4" strokeWidth="0.8" />
      ))}
      <Label x={62} y={92} tx={62} ty={30}>Pala</Label>
      <Label x={38} y={144} tx={30} ty={200}>Clavijas</Label>
      <Label x={95} y={130} tx={120} ty={200}>Cejuela</Label>
      <Label x={162} y={100} tx={175} ty={30}>Trastes</Label>
      <Label x={260} y={130} tx={270} ty={200}>Mástil</Label>
      <Label x={420} y={115} tx={400} ty={30}>Boca</Label>
      <Label x={470} y={170} tx={430} ty={215}>Caja</Label>
      <Label x={527} y={95} tx={540} ty={30}>Puente</Label>
    </svg>
  );
}

export function StringsFigure() {
  const strings = [
    { n: 4, name: 'G', es: 'Sol', note: 'aguda' },
    { n: 3, name: 'C', es: 'Do', note: 'la más grave' },
    { n: 2, name: 'E', es: 'Mi', note: '' },
    { n: 1, name: 'A', es: 'La', note: 'la más aguda' },
  ];
  return (
    <svg viewBox="0 0 600 200" className="w-full" role="img" aria-label="Cuerdas G, C, E, A">
      <text x="300" y="18" textAnchor="middle" fontSize="12" fill={MUTED}>Más cerca de tu cara ↑</text>
      {strings.map((s, i) => {
        const y = 45 + i * 40;
        return (
          <g key={s.n}>
            <circle cx="40" cy={y} r="15" fill="#27272a" stroke="#34d399" />
            <text x="40" y={y + 5} textAnchor="middle" fontSize="14" fontWeight="700" fill="#34d399">{s.n}</text>
            <line x1="70" y1={y} x2="560" y2={y} stroke={INK} strokeWidth={1.2 + (s.name === 'C' ? 1.4 : 0.4)} />
            <rect x="90" y={y - 13} width="90" height="26" rx="6" fill="#18181b" />
            <text x="135" y={y + 5} textAnchor="middle" fontSize="15" fontWeight="700" fill={INK}>{s.name} · {s.es}</text>
            {s.note && (
              <>
                <rect x="400" y={y - 12} width="140" height="24" rx="6" fill="#18181b" />
                <text x="470" y={y + 4} textAnchor="middle" fontSize="12" fill={MUTED}>{s.note}</text>
              </>
            )}
          </g>
        );
      })}
    </svg>
  );
}

export const FIGURES = { parts: UkeParts, strings: StringsFigure };
