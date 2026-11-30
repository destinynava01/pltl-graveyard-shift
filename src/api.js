import { supabase } from './supabase'

// Every backend call goes through here. The backend is the shared Supabase project's Edge Functions.
// Calls that file or review questions say this is the Graveyard Shift site, so the server shows Jeopardy's and
// Monopoly's courses and files new questions by chapter only
const GAME = 'graveyard_shift'
const GAME_AWARE = ['submit-questions', 'review']

export async function callFunction(name, payload, fallbackMessage) {
  if (!supabase) throw new Error('Supabase is not set up yet. See the README.')
  const body = GAME_AWARE.includes(name) ? { game: GAME, ...payload } : payload
  const { data, error } = await supabase.functions.invoke(name, { body })
  if (error) {
    let message = error.message || fallbackMessage
    try {
      const errorBody = await error.context?.json()
      if (errorBody?.error) message = errorBody.error
    } catch {
      // Not JSON (e.g. a network failure): keep the fallback
    }
    throw new Error(message)
  }
  if (data?.error) throw new Error(data.error)
  return data
}

// The leader (lobby, the projector, results)
export const gsGame = (payload) => callFunction('gs-game', payload, 'Unable to contact the game server.')
// Phones (join, status, answers, the Crypt)
export const gsPlay = (payload) => callFunction('gs-play', payload, 'Unable to reach the game.')

// Calls onChange whenever the server signals one of `events` ('lobby', 'state'), with a slow fallback check
export function watchGame(gameId, events, onChange, fallbackMs = 15000) {
  if (!supabase) return () => {}
  let channel = supabase.channel(`gs-${gameId}`)
  for (const event of events) channel = channel.on('broadcast', { event }, () => onChange())
  channel.subscribe()
  const intervalId = setInterval(onChange, fallbackMs)
  return () => {
    clearInterval(intervalId)
    supabase.removeChannel(channel)
  }
}
