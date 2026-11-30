// Change these to rebrand the game.
export const SITE_NAME = 'Graveyard Shift'
export const SITE_TAGLINE = 'Miss a question and you might not make it out.'
export const HUB_URL = 'https://pltl-game-hub.vercel.app'
// Questions come from the shared bank; leaders add them on this site's /submit page and review them on /review

// Question rounds before the finale (the server's ROUND_CHOICES)
export const ROUNDS = [
  { n: 6, what: 'About 15 minutes' },
  { n: 9, what: 'About 20 minutes' },
  { n: 12, what: 'About 30 minutes' },
]
export const MIN_POOL = 12

export const CHALLENGES = {
  graves: { name: 'Pick a Grave', what: 'Choose a tombstone. One is cursed (two when the Crypt is crowded).' },
  dig: { name: 'Speed Dig', what: 'Three quick questions in 30 seconds. Get two right to climb out.' },
}

export const LETTERS = ['A', 'B', 'C', 'D']

// Mm:ss
export const clock = (seconds) => {
  const s = Math.max(0, Math.ceil(seconds))
  return s >= 60 ? `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` : String(s)
}
