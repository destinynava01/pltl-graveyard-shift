/* eslint-disable react-refresh/only-export-components -- art pieces and their small helpers */
// The art: the cemetery scene (landing, join, rules), a tombstone (a grave to pick), a ghost, a lantern (a living
// player), and the path to the gate for the finale.

// The whole scene: a moon, a hill of tombstones, an iron gate, a couple of ghosts and fog
export function Cemetery({ className = 'h-48 w-full', ghosts = 2 }) {
  return (
    <svg viewBox="0 0 400 180" className={className} role="img" aria-label="A cemetery at midnight">
      <defs>
        <radialGradient id="moon" cx="50%" cy="50%" r="50%"><stop offset="0%" stopColor="#fff8dc" /><stop offset="70%" stopColor="#f4e8be" /><stop offset="100%" stopColor="#f4e8be" stopOpacity="0" /></radialGradient>
        <linearGradient id="hill" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor="#25204a" /><stop offset="100%" stopColor="#120f24" /></linearGradient>
      </defs>
      <circle cx="320" cy="42" r="34" fill="url(#moon)" />
      <circle cx="320" cy="42" r="24" fill="#f7edc6" />
      {[[40, 20], [90, 40], [180, 16], [240, 34], [370, 90], [20, 70]].map(([x, y]) => <circle key={`${x}${y}`} cx={x} cy={y} r="1.3" fill="#e6e0ff" className="flicker" />)}
      {/* bats */}
      <path d="M250 60 q5 -6 10 0 q5 -6 10 0 q-5 -2 -10 3 q-5 -5 -10 -3 Z" fill="#0d0b1a" />
      <path d="M210 40 q4 -5 8 0 q4 -5 8 0 q-4 -2 -8 2 q-4 -4 -8 -2 Z" fill="#0d0b1a" />
      <path d="M0 140 Q90 100 200 124 T400 112 V180 H0 Z" fill="url(#hill)" />
      {/* a bare tree */}
      <path d="M44 136 C46 110 40 96 30 84 M44 112 C54 100 62 98 72 92 M40 98 C34 92 28 90 20 92" stroke="#0d0b1a" strokeWidth="5" fill="none" strokeLinecap="round" />
      {/* tombstones */}
      {[[100, 116, 1], [150, 122, 0.9], [215, 118, 1.1], [270, 112, 0.85], [320, 116, 1]].map(([x, y, s], i) => (
        <g key={i} transform={`translate(${x} ${y}) scale(${s})`}>
          {i % 2 ? (
            <><rect x="-7" y="-22" width="14" height="30" rx="2" fill="#6b6590" /><path d="M-2 -16 h4 M0 -19 v10" stroke="#2a2445" strokeWidth="2" /></>
          ) : (
            <><path d="M-11 8 V-10 a11 11 0 0 1 22 0 V8 Z" fill="#7a74a0" /><path d="M-5 -6 h10 M-5 -1 h10" stroke="#3a3460" strokeWidth="1.6" /></>
          )}
        </g>
      ))}
      {/* the gate */}
      <g transform="translate(360 102)">
        <rect x="-26" y="-4" width="5" height="46" fill="#0a0914" /><rect x="21" y="-4" width="5" height="46" fill="#0a0914" />
        {[-16, -8, 0, 8, 16].map((x) => <path key={x} d={`M${x} 42 V4 l-2 -4 m2 4 l2 -4`} stroke="#0a0914" strokeWidth="2" fill="none" />)}
        <path d="M-21 6 Q0 -10 21 6" stroke="#0a0914" strokeWidth="3" fill="none" />
      </g>
      {/* ghosts */}
      {ghosts > 0 && <Ghostly x={178} y={78} />}
      {ghosts > 1 && <Ghostly x={58} y={66} small />}
      {/* fog */}
      <g className="drift" opacity="0.35">
        <ellipse cx="120" cy="150" rx="110" ry="12" fill="#c9c2ee" />
        <ellipse cx="300" cy="156" rx="120" ry="10" fill="#c9c2ee" />
      </g>
    </svg>
  )
}

function Ghostly({ x, y, small = false }) {
  const s = small ? 0.7 : 1
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <g className="bob">
        <path d="M-14 22 V-2 a14 14 0 0 1 28 0 V22 l-5 -5 l-5 5 l-4 -5 l-4 5 l-5 -5 Z" fill="#e8fff6" opacity="0.9" />
        <circle cx="-5" cy="0" r="2.4" fill="#0d0b1a" /><circle cx="5" cy="0" r="2.4" fill="#0d0b1a" />
        <ellipse cx="0" cy="8" rx="3" ry="4" fill="#0d0b1a" />
      </g>
    </g>
  )
}

// A ghost (for a player who's out)
export function Ghost({ className = 'h-8 w-8', title = 'A ghost' }) {
  return (
    <svg viewBox="0 0 40 44" className={className} role="img" aria-label={title}>
      <path d="M4 40 V18 a16 16 0 0 1 32 0 V40 l-6 -5 l-5 5 l-5 -5 l-5 5 l-5 -5 Z" fill="#7cf2c0" opacity="0.9" />
      <circle cx="14" cy="18" r="3" fill="#0d0b1a" /><circle cx="26" cy="18" r="3" fill="#0d0b1a" />
      <ellipse cx="20" cy="27" rx="3" ry="4" fill="#0d0b1a" />
    </svg>
  )
}

// A lantern (for a living player)
export function Lantern({ className = 'h-8 w-8', title = 'Alive' }) {
  return (
    <svg viewBox="0 0 32 44" className={className} role="img" aria-label={title}>
      <path d="M10 6 Q16 0 22 6" stroke="#9a93b8" strokeWidth="2" fill="none" />
      <rect x="7" y="8" width="18" height="4" rx="1" fill="#4a4468" />
      <rect x="8" y="12" width="16" height="22" rx="3" fill="#f4c95d" opacity="0.25" stroke="#4a4468" strokeWidth="2" />
      <path className="flicker" d="M16 16 C20 21 20 26 16 30 C12 26 12 21 16 16 Z" fill="#ffcf5a" />
      <rect x="7" y="34" width="18" height="4" rx="1" fill="#4a4468" />
    </svg>
  )
}

// A tombstone to pick (Pick a Grave). state: '' | 'picked' | 'cursed' | 'safe'
export function Tombstone({ n, state = '', onClick, disabled, className = '' }) {
  const fill = state === 'cursed' ? '#7a1c20' : state === 'safe' ? '#2f6b52' : state === 'picked' ? '#8f86c4' : '#6b6590'
  const Tag = onClick ? 'button' : 'div'
  return (
    <Tag type={onClick ? 'button' : undefined} onClick={onClick} disabled={disabled} aria-label={`Grave ${n + 1}`} aria-pressed={onClick ? state === 'picked' : undefined}
      className={`flex flex-col items-center ${onClick ? 'transition hover:-translate-y-1 active:scale-95 disabled:opacity-50' : ''} ${className}`}>
      <svg viewBox="0 0 60 70" className="h-full w-full" aria-hidden="true">
        <path d="M8 68 V26 a22 22 0 0 1 44 0 V68 Z" fill={fill} stroke={state === 'picked' ? '#f4c95d' : '#0d0b1a'} strokeWidth="3" />
        <text x="30" y="40" textAnchor="middle" fontSize="20" fontFamily="Cinzel, serif" fontWeight="700" fill="#1a1633">{['I', 'II', 'III', 'IV', 'V'][n] ?? n + 1}</text>
        {state === 'cursed' && <text x="30" y="60" textAnchor="middle" fontSize="14">💀</text>}
        {state === 'safe' && <text x="30" y="60" textAnchor="middle" fontSize="14">🕊️</text>}
        <rect x="2" y="64" width="56" height="6" rx="2" fill="#2b5a46" />
      </svg>
    </Tag>
  )
}

// The finale's path: steps 0..gate, each player's marker on their step
export function GatePath({ players, gate, locks = 3, compact = false }) {
  const byStep = Array.from({ length: gate + 1 }, (_, i) => players.filter((p) => Math.min(p.position, gate) === i))
  return (
    <div className="grid gap-1" style={{ gridTemplateColumns: `repeat(${gate + 1}, minmax(0, 1fr))` }}>
      {byStep.map((here, i) => (
        <div key={i} className={`flex min-h-24 flex-col-reverse items-center gap-1 rounded-lg border p-1 ${i === gate ? 'border-accent bg-accent-soft' : 'border-line bg-panel/60'}`}>
          <span className="text-[10px] font-bold uppercase tracking-wider text-muted">{i === gate ? '🚪 Gate' : i === 0 ? 'Crypt' : i}</span>
          {here.map((p) => (
            <span key={p.id} className={`max-w-full truncate rounded px-1 text-center ${compact ? 'text-[10px]' : 'text-xs'} font-bold ${p.alive ? 'bg-accent/20 text-accent' : 'bg-ghost/20 text-ghost'}`} title={p.name}>
              {p.position > gate ? '🚪' : p.alive ? '🏮' : '👻'} {p.name}
              {i === gate && p.position === gate && <span className="block text-[10px] leading-none">{'🔓'.repeat(p.ghost_right ?? 0)}{'🔒'.repeat(Math.max(0, locks - (p.ghost_right ?? 0)))}</span>}
              {p.position > gate && <span className="block text-[10px] leading-none">escaped!</span>}
            </span>
          ))}
        </div>
      ))}
    </div>
  )
}
