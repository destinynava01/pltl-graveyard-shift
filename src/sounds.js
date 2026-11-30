// Cemetery sound, made with the browser's Web Audio API (no audio files): a bell tolls for each question, a soft click
// locks an answer in, a low organ chord for the reveal, a ghostly wail for the cursed, a rising chime when a ghost
// comes back, and a fanfare at the gate. Browsers allow sound only after a click, which the leader (and each student,
// by joining) has made by the time the game starts.

const SOUND_KEY = 'gsSound'
let audio = null

function context() {
  if (typeof window === 'undefined') return null
  const Ctx = window.AudioContext || window.webkitAudioContext
  if (!Ctx) return null
  if (!audio) audio = new Ctx()
  if (audio.state === 'suspended') audio.resume().catch(() => {})
  return audio
}

export function soundOn() {
  try { return localStorage.getItem(SOUND_KEY) !== 'off' } catch { return true }
}
export function setSoundOn(on) {
  try { localStorage.setItem(SOUND_KEY, on ? 'on' : 'off') } catch { /* storage blocked */ }
}

function tone(ctx, { from, to = from, start = 0, length = 0.2, type = 'sine', volume = 0.15 }) {
  const t = ctx.currentTime + start
  const osc = ctx.createOscillator()
  const gain = ctx.createGain()
  osc.type = type
  osc.frequency.setValueAtTime(from, t)
  osc.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + length)
  gain.gain.setValueAtTime(0.0001, t)
  gain.gain.exponentialRampToValueAtTime(volume, t + 0.01)
  gain.gain.exponentialRampToValueAtTime(0.0001, t + length)
  osc.connect(gain).connect(ctx.destination)
  osc.start(t)
  osc.stop(t + length + 0.05)
}

// A burst of filtered noise: a thud (low) or the crowd (a band of noise that swells and fades)
function noise(ctx, { start = 0, length = 0.15, low = 0, high = 800, volume = 0.4, swell = 0 }) {
  const t = ctx.currentTime + start
  const buffer = ctx.createBuffer(1, Math.floor(ctx.sampleRate * length), ctx.sampleRate)
  const data = buffer.getChannelData(0)
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
  const src = ctx.createBufferSource()
  src.buffer = buffer
  const hp = ctx.createBiquadFilter()
  hp.type = 'highpass'
  hp.frequency.value = low
  const lp = ctx.createBiquadFilter()
  lp.type = 'lowpass'
  lp.frequency.value = high
  const gain = ctx.createGain()
  gain.gain.setValueAtTime(0.0001, t)
  gain.gain.exponentialRampToValueAtTime(volume, t + (swell || 0.005))
  gain.gain.exponentialRampToValueAtTime(0.0001, t + length)
  src.connect(hp).connect(lp).connect(gain).connect(ctx.destination)
  src.start(t)
}

const play = (fn) => () => {
  if (!soundOn()) return
  const ctx = context()
  if (ctx) fn(ctx)
}

// 🔔 A church bell tolls: a question opens
export const playToll = play((ctx) => {
  for (const [ratio, vol] of [[1, 0.2], [2.4, 0.09], [3.9, 0.05], [5.2, 0.03]]) tone(ctx, { from: 196 * ratio, length: 2.4, volume: vol })
})
// ✔ An answer locked in
export const playLock = play((ctx) => tone(ctx, { from: 660, to: 520, length: 0.12, type: 'triangle', volume: 0.1 }))
// 🎹 The reveal: a low organ chord
export const playOrgan = play((ctx) => {
  for (const f of [110, 130.8, 164.8, 220]) tone(ctx, { from: f, length: 1.6, type: 'sawtooth', volume: 0.035 })
})
// ✅ A right answer
export const playRight = play((ctx) => {
  tone(ctx, { from: 784, length: 0.2, type: 'triangle', volume: 0.12 })
  tone(ctx, { from: 1175, start: 0.1, length: 0.35, type: 'triangle', volume: 0.1 })
})
// 👻 Cursed: a thud, then a falling wail
export const playCurse = play((ctx) => {
  noise(ctx, { length: 0.5, high: 220, volume: 0.5 })
  tone(ctx, { from: 520, to: 180, start: 0.15, length: 1.3, type: 'sine', volume: 0.12 })
  tone(ctx, { from: 535, to: 190, start: 0.2, length: 1.3, type: 'sine', volume: 0.08 })
})
// ⛏ A shovel bites the dirt (Speed Dig)
export const playDig = play((ctx) => noise(ctx, { length: 0.16, low: 200, high: 1400, volume: 0.35 }))
// ✨ A ghost comes back to life: a rising harp
export const playRevive = play((ctx) => {
  ;[392, 494, 587, 784, 988].forEach((f, i) => tone(ctx, { from: f, start: i * 0.08, length: 0.6, type: 'triangle', volume: 0.08 }))
})
// 🚪 Through the gate: a fanfare
export const playEscape = play((ctx) => {
  ;[523, 659, 784, 1047].forEach((f, i) => tone(ctx, { from: f, start: i * 0.14, length: 0.7, type: 'sawtooth', volume: 0.05 }))
  noise(ctx, { start: 0.3, length: 1.6, low: 800, high: 4000, volume: 0.06, swell: 0.4 })
})
// ⏳ The last seconds tick
export const playTick = play((ctx) => tone(ctx, { from: 1400, length: 0.04, type: 'square', volume: 0.04 }))
