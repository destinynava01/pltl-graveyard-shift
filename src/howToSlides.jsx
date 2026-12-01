/* eslint-disable react-refresh/only-export-components -- static slide content with small local helpers */
// The "How to play" slides for Graveyard Shift (shown before the gates open). The art uses the same pieces as the real
// game (the cemetery, the tombstones, the ghosts and lanterns, the path to the gate).
import { Cemetery, GatePath, Ghost, Lantern, Tombstone } from './Art'

function Panel({ children, className = '' }) {
  return <div className={`paper w-full max-w-sm rounded-xl p-4 text-left text-sm text-ink ${className}`}>{children}</div>
}

export const SLIDES = [
  {
    title: 'It\'s after midnight',
    text: 'Everyone plays for themselves on their phone. Each round is one question from the chapters your leader picked. Tap your answer before the bell; your first tap counts, and faster right answers score more points.',
    art: <Panel className="!max-w-md !p-0 overflow-hidden"><Cemetery className="h-auto w-full" /></Panel>,
  },
  {
    title: 'Miss it, and down you go',
    text: 'If you\'re alive and you miss (or don\'t answer), you\'re dragged down to the Crypt for a challenge. Pick a Grave: choose a tombstone, and one is cursed. Speed Dig: three quick questions in 30 seconds; get two right to climb out.',
    art: (
      <Panel>
        <div className="flex justify-center gap-3">{[0, 1, 2].map((i) => <Tombstone key={i} n={i} state={i === 1 ? 'cursed' : 'safe'} className="h-24 w-20" />)}</div>
      </Panel>
    ),
  },
  {
    title: 'Ghosts keep playing',
    text: 'Lose the challenge and you become a ghost. Nobody sits out: ghosts keep answering every question, and three right answers bring a ghost back to life.',
    art: (
      <Panel className="flex items-center justify-center gap-6">
        <div className="text-center"><Ghost className="bob mx-auto h-16 w-16" /><p className="mt-1 font-bold text-ghost">2 of 3</p></div>
        <span className="text-3xl">➜</span>
        <div className="text-center"><Lantern className="mx-auto h-16 w-14" /><p className="mt-1 font-bold text-accent">Alive again!</p></div>
      </Panel>
    ),
  },
  {
    title: 'The race to the gate',
    text: 'After the last round, everyone races to the cemetery gate. The living start three steps ahead of the ghosts, and every right answer is a step. A ghost that passes a living player steals their life force: the ghost lives again, and the other becomes a ghost. The gate has three locks: at the gate you get a 500-point question, and it takes three right in a row to get out. A miss knocks you back a step. Afterward, your leader can go over every question with the answers.',
    art: (
      <Panel className="!max-w-lg">
        <GatePath gate={8} compact players={[{ id: 'a', name: 'Maya', alive: true, position: 6 }, { id: 'b', name: 'Leo', alive: true, position: 4 }, { id: 'c', name: 'Sam', alive: false, position: 3 }]} />
      </Panel>
    ),
  },
]

// The guide's own look: stone slabs at night
export const SKIN = {
  backdrop: 'bg-[#000]/85',
  panel: 'rounded-xl border border-line bg-card text-ink shadow-2xl',
  glow: false,
  label: 'font-display text-sm font-bold uppercase tracking-[0.2em]',
  skip: 'rounded-lg border border-line bg-panel px-3 py-1 text-sm font-bold text-muted hover:bg-hover',
  art: 'lab-bg rounded-xl',
  step: 'text-sm font-bold uppercase tracking-widest text-muted',
  title: 'font-display text-4xl font-bold uppercase leading-tight text-accent sm:text-5xl',
  text: 'text-lg leading-relaxed text-ink',
  footer: 'border-t border-line bg-panel',
  check: 'text-sm text-muted',
  back: 'rounded-lg border border-line bg-card px-4 py-2 font-display font-bold uppercase text-ink hover:bg-hover',
  next: 'rounded-lg bg-[linear-gradient(#ffe39a,#f4c95d)] px-5 py-2 font-display text-lg font-bold uppercase text-[#1c1404] hover:brightness-110',
  dotOff: '#383060',
  launcher: 'rounded-lg border border-line bg-card px-4 py-2 font-display text-sm font-bold uppercase text-accent shadow-lg hover:bg-hover',
}
