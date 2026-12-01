import { useCallback, useEffect, useRef, useState } from 'react'
import { gsPlay, watchGame } from './api'
import MathText from './MathText'
import { CHALLENGES, LETTERS, SITE_NAME } from './config'
import { ChoiceContent } from './questions/choices'
import PictureZoom from './questions/PictureZoom'
import QuestionImage from './questions/QuestionImage'
import { Cemetery, Ghost, Lantern, Tombstone } from './Art'
import { playCurse, playDig, playEscape, playLock, playRevive, playRight, playToll } from './sounds'
import { Button, CenterCard, Label, Paper, Stamp } from './ui'

const STORAGE_KEY = 'gsStudent'
const DEVICE_KEY = 'gsDevice'
const field = 'w-full rounded-lg border border-line bg-panel px-4 py-3 text-center text-xl font-bold text-ink outline-none focus:border-accent'

function deviceId() {
  try {
    let id = localStorage.getItem(DEVICE_KEY)
    if (!id) { id = crypto.randomUUID(); localStorage.setItem(DEVICE_KEY, id) }
    return id
  } catch {
    return crypto.randomUUID()
  }
}
const readSaved = () => { try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null') } catch { return null } }
const writeSaved = (v) => { try { v ? localStorage.setItem(STORAGE_KEY, JSON.stringify(v)) : localStorage.removeItem(STORAGE_KEY) } catch { /* blocked */ } }

// The phone: join, then answer every question (living or ghost), face the Crypt when sent down, and race to the gate
export default function StudentJoin() {
  const [saved, setSaved] = useState(readSaved)
  const [notice, setNotice] = useState('')
  const leave = useCallback((message = '') => { writeSaved(null); setSaved(null); setNotice(message) }, [])
  return saved ? <Room saved={saved} onLeave={leave} /> : <JoinForm notice={notice} onJoined={(v) => { writeSaved(v); setSaved(v); setNotice('') }} />
}

function JoinForm({ onJoined, notice }) {
  const [code, setCode] = useState(() => (new URLSearchParams(window.location.search).get('code') ?? '').toUpperCase())
  const [name, setName] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  async function join(e) {
    e.preventDefault()
    setBusy(true)
    setError('')
    try {
      const d = await gsPlay({ action: 'join', join_code: code, display_name: name, device_id: deviceId() })
      onJoined({ playerId: d.player.id, gameId: d.game.id })
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }
  return (
    <CenterCard title={SITE_NAME}>
      <Cemetery className="mt-2 h-auto w-full" ghosts={1} />
      <p className="mt-2 text-muted">It&apos;s after midnight. Will you make it out?</p>
      <form onSubmit={join} className="mt-4 space-y-4">
        {notice && <p className="font-bold text-muted">{notice}</p>}
        <div>
          <Label>Game code</Label>
          <input className={`${field} mt-2 uppercase tracking-[0.4em]`} maxLength={6} placeholder="ABC123" value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} required autoCapitalize="characters" autoComplete="off" />
        </div>
        <div>
          <Label>Your name</Label>
          <input className={`${field} mt-2`} maxLength={40} placeholder="Your name" value={name} onChange={(e) => setName(e.target.value)} required />
        </div>
        <Button className="w-full" disabled={busy || code.length < 6 || !name.trim()}>{busy ? 'Joining…' : 'Enter the cemetery'}</Button>
        {error && <p className="font-bold text-bad">{error}</p>}
      </form>
    </CenterCard>
  )
}

function Room({ saved, onLeave }) {
  const [view, setView] = useState(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [now, setNow] = useState(() => Date.now())
  const [offset, setOffset] = useState(0)
  const lastPhase = useRef(null)

  const check = useCallback(() => gsPlay({ action: 'status', player_id: saved.playerId, device_id: deviceId() })
    .then((d) => {
      if (d.ended) return onLeave('That game has ended. Join another with a new code.')
      setOffset(d.now - Date.now())
      const key = `${d.game.phase}-${d.game.round_no}-${d.game.finale_no}`
      if (lastPhase.current && lastPhase.current !== key) {
        const p = d.game.phase
        if (p === 'question' || p === 'finale_question') playToll()
        if ((p === 'reveal' || p === 'finale_reveal') && d.reveal) {
          const me = d.me.name
          if (d.reveal.revived?.includes(me) || d.reveal.swaps?.some((x) => x.ghost === me)) playRevive()
          else if (d.reveal.swaps?.some((x) => x.living === me)) playCurse()
          else if (d.reveal.escaped?.includes(me)) playEscape()
          else if (d.reveal.right?.includes(me)) playRight()
          else if (d.reveal.crypt?.includes(me)) playCurse()
        }
        if (p === 'crypt_result' && d.reveal?.lost?.includes(d.me.name)) playCurse()
      }
      lastPhase.current = key
      setView(d)
      setError('')
    })
    .catch((err) => {
      if (/not found|another phone/i.test(err.message)) return onLeave('You were removed from that game.')
      setError(err.message)
    }), [saved, onLeave])

  useEffect(() => {
    check()
    return watchGame(saved.gameId, ['state', 'lobby'], check, 3000)
  }, [saved, check])

  const deadline = view?.game.deadline
  useEffect(() => {
    if (!deadline) return undefined
    const id = setInterval(() => setNow(Date.now()), 250)
    return () => clearInterval(id)
  }, [deadline])
  const left = deadline ? Math.max(0, (deadline - (now + offset)) / 1000) : null

  async function send(payload, after) {
    setBusy(true)
    setError('')
    try {
      const r = await gsPlay({ ...payload, player_id: saved.playerId, device_id: deviceId() })
      after?.(r)
      await check()
    } catch (e) {
      setError(e.message)
      check()
    } finally {
      setBusy(false)
    }
  }

  if (!view) return <CenterCard title={SITE_NAME}><p className="mt-4 text-muted">{error || 'Connecting…'}</p></CenterCard>
  const { game, me, reveal } = view
  const phase = game.phase
  let body

  if (game.status === 'setup') body = <Note title="You're in!" text="Watch the projector. The gates open soon." />
  else if (game.status === 'finished' || phase === 'over') body = <Finished me={me} />
  else if (phase === 'ready') body = <Note title="The gates are open" text="Every question counts. Miss one and you'll face the Crypt." />
  else if (phase === 'finale_question' && me.position > game.gate) body = <Fate title="You escaped!" text="You're through the gate. Watch the others try to make it out." escape />
  else if ((phase === 'question' || phase === 'finale_question') && view.question) {
    body = <Question key={view.question.key} q={view.question} mine={view.my_answer} left={left} busy={busy} finale={phase === 'finale_question'} lock={view.question.gate ? me.ghost_right + 1 : 0} locks={game.gate_locks}
      onAnswer={(choice) => send({ action: 'answer', key: view.question.key, choice }, () => playLock())} />
  } else if (phase === 'reveal' && reveal) body = <MyReveal me={me} reveal={reveal} reviveAfter={game.revive_after} />
  else if (phase === 'finale_reveal' && reveal) body = <MyFinale me={me} reveal={reveal} gate={game.gate} locks={game.gate_locks} />
  else if (phase === 'crypt') {
    body = me.in_crypt && view.challenge
      ? (view.challenge.kind === 'graves'
          ? <Graves key={`g${game.round_no}`} ch={view.challenge} left={left} busy={busy} onPick={(grave) => send({ action: 'pick_grave', grave }, () => playDig())} />
          : <Dig key={`d${game.round_no}`} ch={view.challenge} left={left} busy={busy} onDig={(index, choice) => send({ action: 'dig', index, choice }, (r) => (r.correct ? playDig() : playCurse()))} />)
      : <Note title="Someone's in the Crypt…" text="Watch the projector. You're safe this round." />
  } else if (phase === 'crypt_result' && reveal) {
    const lost = reveal.lost?.includes(me.name)
    const survived = reveal.survived?.includes(me.name)
    body = lost ? <Fate ghost title="You're a ghost now" text={`Keep answering! ${game.revive_after} right answers bring you back to life.`} />
      : survived ? <Fate title="You climbed out!" text="Still alive. Don't miss the next one." />
        : <Note title={reveal.lost?.length ? 'The Crypt claimed someone…' : 'Everyone climbed out'} text="Watch the projector." />
  } else if (phase === 'finale_intro') {
    body = <Note title="The race to the gate" text={`Every right answer is a step. You start on step ${me.position}; the gate is step ${game.gate}. ${me.alive ? 'Watch out: a ghost that passes you steals your life force.' : 'Pass a living player and you steal their life force!'} At the gate you get 500-point questions: ${game.gate_locks} right in a row opens it, and a miss knocks you back a step.`} />
  } else body = <Note title="Hold on…" text="" />

  return (
    <main className="lab-bg min-h-dvh text-ink">
      <div className="mx-auto max-w-md space-y-4 p-4">
        <header className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 shadow ${me.alive ? 'border-line bg-card/90' : 'border-ghost/40 bg-ghost/10'}`}>
          <div className="flex min-w-0 items-center gap-2">
            {me.alive ? <Lantern className="h-8 w-7 shrink-0" /> : <Ghost className="bob h-8 w-8 shrink-0" />}
            <div className="min-w-0">
              <p className="truncate text-lg font-bold">{me.name}</p>
              <p className={`text-xs font-bold ${me.alive ? 'text-accent' : 'text-ghost'}`}>{me.alive ? `Alive · ${me.score} pts` : phase.startsWith('finale') || phase === 'over' ? 'Ghost' : `Ghost · ${me.ghost_right} of ${game.revive_after} to come back`}</p>
            </div>
          </div>
          <p className="text-right text-xs text-muted">{phase.startsWith('finale') ? (me.position > game.gate ? 'Escaped!' : me.position === game.gate ? `At the gate · ${me.ghost_right} of ${game.gate_locks} locks` : `Step ${me.position} of ${game.gate}`) : game.round_no ? `Round ${game.round_no} of ${game.rounds_total}` : ''}</p>
        </header>
        {body}
        {error && <p className="rounded-lg bg-bad-soft px-3 py-2 text-center font-bold text-bad">{error}</p>}
        <p className="text-center"><button onClick={() => onLeave()} className="text-sm text-muted hover:text-ink">Leave game</button></p>
      </div>
    </main>
  )
}

function Timer({ left }) {
  if (left === null) return null
  return <span className={`font-display text-3xl font-bold tabular-nums ${left <= 5 ? 'blink text-fire' : 'text-accent'}`}>{Math.ceil(left)}</span>
}

// A question: tap an answer to lock it in (the first tap counts)
function Question({ q, mine, left, busy, onAnswer, finale, lock = 0, locks = 3 }) {
  const [zoom, setZoom] = useState(false)
  const over = left !== null && left <= 0
  return (
    <Paper>
      <div className="flex items-center justify-between gap-2">
        <Label className={lock ? '!text-accent' : ''}>{lock ? `🔒 The gate · lock ${lock} of ${locks} · 500 points` : finale ? '🚪 Run! A right answer is a step' : 'Answer before the bell'}</Label>
        <Timer left={left} />
      </div>
      <p className="mt-2 text-lg font-semibold"><MathText text={q.text} /></p>
      {q.image_path && (
        <button type="button" onClick={() => setZoom(true)} className="mt-3 block w-full" aria-label="Zoom the picture">
          <QuestionImage path={q.image_path} className="max-h-56" />
          <span className="mt-1 block text-center text-xs text-muted">Tap to zoom</span>
        </button>
      )}
      <div className="mt-4 grid gap-2">
        {q.choices.map((c, i) => (
          <button key={i} type="button" disabled={busy || Boolean(mine) || over} onClick={() => onAnswer(c)}
            className={`rounded-lg border px-3 py-3 text-left font-semibold transition ${mine === c ? 'border-accent bg-accent-soft text-accent' : 'border-line bg-panel'} ${!mine && !over ? 'hover:bg-hover active:scale-[0.99]' : ''} disabled:cursor-default ${mine && mine !== c ? 'opacity-50' : ''}`}>
            <b className="mr-2 font-display">{LETTERS[i]}</b><ChoiceContent choice={c} imageClassName="max-h-24" />
          </button>
        ))}
      </div>
      <p className="mt-3 text-center text-sm font-bold text-muted">{mine ? '🔒 Locked in. Wait for the reveal…' : over ? 'Time\'s up!' : 'Tap your answer. Your first tap counts.'}</p>
      {zoom && q.image_path && <PictureZoom path={q.image_path} onClose={() => setZoom(false)} title="Question picture" />}
    </Paper>
  )
}

function MyReveal({ me, reveal, reviveAfter }) {
  const right = reveal.right?.includes(me.name)
  if (reveal.revived?.includes(me.name)) return <Fate title="You're alive again!" text="Three right answers as a ghost brought you back. Stay alive this time." />
  if (reveal.crypt?.includes(me.name)) return <Fate ghost={false} cursed title="Down to the Crypt!" text={`The answer was: ${reveal.answer}. Get ready for a challenge…`} />
  return (
    <Paper className="text-center">
      <p className={`font-display text-3xl font-bold uppercase ${right ? 'text-ok' : 'text-muted'}`}>{right ? 'Right!' : 'Not this time'}</p>
      <p className="mt-2">The answer: <b><ChoiceContent choice={reveal.answer} imageClassName="max-h-20" /></b></p>
      {!me.alive && <p className="mt-2 text-ghost">{right ? `One step closer: ${me.ghost_right} of ${reviveAfter} to come back.` : `Keep trying: ${me.ghost_right} of ${reviveAfter} to come back.`}</p>}
    </Paper>
  )
}

function MyFinale({ me, reveal, gate, locks = 3 }) {
  const right = reveal.right?.includes(me.name)
  const stole = reveal.swaps?.find((x) => x.ghost === me.name)
  const lostTo = reveal.swaps?.find((x) => x.living === me.name)
  if (reveal.escaped?.includes(me.name)) return <Fate title="You escaped!" text={`All ${locks} locks open: through the gate before the night was over.`} escape />
  if (stole) return <Fate title="Life stolen!" text={`You passed ${stole.living} and took their life force. You're alive again: keep running!`} />
  if (lostTo) return <Fate ghost title="Your life was stolen!" text={`${lostTo.ghost} passed you and took your life force. Pass someone living to take a life back!`} />
  if (me.position > gate) return <Fate title="You escaped!" text="Watch the others try to make it out." escape />
  if (reveal.opened?.includes(me.name)) return <Fate title={`Lock ${me.ghost_right} of ${locks} open!`} text={`${locks - me.ghost_right} more 500-point question${locks - me.ghost_right === 1 ? '' : 's'} in a row and you're out.`} />
  if (reveal.knocked?.includes(me.name)) return <Fate cursed title="Knocked back!" text={`The gate's answer was: ${reveal.gate?.answer ?? '…'}. One step back; reach the gate again and the locks start over.`} />
  if (reveal.arrived?.includes(me.name)) return <Fate title="You reached the gate!" text={`Now the locks: ${locks} 500-point questions in a row to get out.`} />
  return (
    <Paper className="text-center">
      <p className={`font-display text-3xl font-bold uppercase ${right ? 'text-ok' : 'text-muted'}`}>{right ? 'One step closer!' : 'Stuck in place'}</p>
      <p className="mt-2">The answer: <b><ChoiceContent choice={reveal.answer} imageClassName="max-h-20" /></b></p>
      <p className="mt-2 text-accent">You&apos;re on step {me.position} of {gate}.</p>
    </Paper>
  )
}

// Pick a Grave: tap a tombstone, then confirm
function Graves({ ch, left, busy, onPick }) {
  const [pick, setPick] = useState(null)
  const done = ch.my_pick !== null && ch.my_pick !== undefined
  return (
    <Paper className="text-center">
      <div className="flex items-center justify-between"><Label className="!text-fire">⬇️ The Crypt</Label><Timer left={left} /></div>
      <h2 className="poster mt-1 text-4xl">{CHALLENGES.graves.name}</h2>
      <p className="mt-1 text-sm">{ch.cursed === 1 ? 'One grave is cursed.' : `${ch.cursed} graves are cursed.`} Pick one to stand by.</p>
      <div className="mt-4 grid grid-cols-3 gap-3">
        {Array.from({ length: ch.count }, (_, i) => (
          <Tombstone key={i} n={i} state={(done ? ch.my_pick : pick) === i ? 'picked' : ''} className="h-28" disabled={done || busy || left === 0} onClick={done ? undefined : () => setPick(i)} />
        ))}
      </div>
      {done
        ? <p className="mt-4 font-bold text-accent">You stand by grave {['I', 'II', 'III', 'IV', 'V'][ch.my_pick]}… watch the projector.</p>
        : <Button variant="fire" className="mt-4 w-full" disabled={pick === null || busy} onClick={() => onPick(pick)}>{pick === null ? 'Pick a grave' : `Stand by grave ${['I', 'II', 'III', 'IV', 'V'][pick]}`}</Button>}
    </Paper>
  )
}

// Speed Dig: three quick questions, one at a time, with instant feedback
function Dig({ ch, left, busy, onDig }) {
  const at = ch.questions.findIndex((q) => q.picked === null)
  const right = ch.questions.filter((q) => q.correct).length
  const q = at >= 0 ? ch.questions[at] : null
  return (
    <Paper>
      <div className="flex items-center justify-between"><Label className="!text-fire">⬇️ The Crypt · {CHALLENGES.dig.name}</Label><Timer left={left} /></div>
      <p className="mt-1 text-sm">Get {ch.to_pass} of {ch.questions.length} right to climb out.</p>
      <div className="mt-2 flex gap-2">
        {ch.questions.map((x, i) => <span key={i} className={`flex-1 rounded-full py-1 text-center text-sm font-bold ${x.correct === true ? 'bg-ok-soft text-ok' : x.correct === false ? 'bg-bad-soft text-bad' : i === at ? 'bg-accent-soft text-accent' : 'bg-panel text-muted'}`}>{x.correct === true ? '⛏️' : x.correct === false ? '✕' : i + 1}</span>)}
      </div>
      {q ? (
        <>
          <p className="mt-3 text-lg font-semibold"><MathText text={q.text} /></p>
          {q.image_path && <QuestionImage path={q.image_path} className="mt-2 max-h-40" />}
          <div className="mt-3 grid gap-2">
            {q.choices.map((c, i) => (
              <button key={i} type="button" disabled={busy || left === 0} onClick={() => onDig(at, c)} className="rounded-lg border border-line bg-panel px-3 py-3 text-left font-semibold hover:bg-hover disabled:opacity-50">
                <b className="mr-2 font-display">{LETTERS[i]}</b><ChoiceContent choice={c} imageClassName="max-h-20" />
              </button>
            ))}
          </div>
        </>
      ) : (
        <p className={`mt-4 text-center font-display text-2xl font-bold uppercase ${right >= ch.to_pass ? 'text-ok' : 'text-fire'}`}>{right >= ch.to_pass ? `${right} right: you're climbing out!` : `${right} right… watch the projector.`}</p>
      )}
    </Paper>
  )
}

function Fate({ title, text, ghost = false, cursed = false, escape = false }) {
  return (
    <Paper className="rise text-center">
      <div className="flex justify-center">{ghost ? <Ghost className="bob h-24 w-24" /> : <Lantern className="h-24 w-20" />}</div>
      <Stamp tone={ghost ? 'ghost' : cursed ? 'bad' : ''} className="mt-2 text-3xl">{escape ? 'Escaped!' : title}</Stamp>
      {escape && <p className="mt-2 font-display text-xl font-bold">{title}</p>}
      <p className="mt-3">{text}</p>
    </Paper>
  )
}

function Finished({ me }) {
  return (
    <Paper className="text-center">
      <p className="poster text-4xl">Dawn breaks</p>
      <p className="mt-3 text-lg">{me.alive ? `You made it through the night with ${me.score} points.` : 'You finished the night as a ghost. Spooky!'}</p>
      <p className="mt-1 text-muted">You reached step {me.position}. Watch the projector for who escaped.</p>
    </Paper>
  )
}

function Note({ title, text }) {
  return (
    <Paper className="text-center">
      <h2 className="font-display text-3xl font-bold uppercase text-accent">{title}</h2>
      {text && <p className="mt-2 text-muted">{text}</p>}
    </Paper>
  )
}
