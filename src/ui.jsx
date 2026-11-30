// Shared building blocks with the cemetery look: stone slabs with iron rivets, lantern-gold buttons, the iron fence,
// and the ESCAPED / CURSED stamp

// A wrought-iron fence across the top of the question pages
export function FenceTop({ className = 'h-3' }) {
  return <div aria-hidden="true" className={`fence ${className}`} />
}

export function CenterCard({ title, children }) {
  return (
    <main className="lab-bg flex min-h-dvh items-center justify-center p-4 text-ink">
      <div className="paper pinned w-full max-w-md overflow-hidden rounded-2xl text-center">
        <FenceTop />
        <div className="p-8">
          <h1 className="poster text-5xl">{title}</h1>
          {children}
        </div>
      </div>
    </main>
  )
}

export function Label({ children, className = '' }) {
  return <p className={`text-xs font-bold uppercase tracking-[0.2em] text-muted ${className}`}>{children}</p>
}

const BUTTONS = {
  primary: 'bg-[linear-gradient(#ffe39a,#f4c95d)] text-[#1c1404] shadow-[0_4px_0_#8a6a1e] hover:brightness-110',
  fire: 'bg-fire text-white shadow-[0_4px_0_#7a1c20] hover:brightness-110',
  ghost: 'bg-ghost text-[#04140b] shadow-[0_4px_0_#2f8a68] hover:brightness-110',
  outline: 'border border-line bg-panel text-ink hover:bg-hover',
}

export function Button({ variant = 'primary', className = '', ...props }) {
  return (
    <button
      className={`rounded-lg px-6 py-3 font-display text-lg font-bold uppercase tracking-wide transition active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40 ${BUTTONS[variant]} ${className}`}
      {...props}
    />
  )
}

// A stone slab
export function Paper({ children, className = '', pinned = true }) {
  return <section className={`paper rounded-2xl p-5 ${pinned ? 'pinned' : ''} ${className}`}>{children}</section>
}

// The stamp; tone: '' (green), 'bad' (red), 'ghost'
export function Stamp({ children, tone = '', className = '' }) {
  return <span className={`stamp stamp-in ${tone} ${className}`}>{children}</span>
}
