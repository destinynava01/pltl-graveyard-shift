import { useCallback, useEffect, useRef, useState } from 'react'
import HowToPlay from './HowToPlay'
import { SLIDES as HOW_TO_SLIDES } from './howToSlides'
import { gsGame, watchGame } from './api'
import Results from './Results'
import MathText from './MathText'
import ReportProblem from './ReportProblem'
import { ChoiceContent } from './questions/choices'
import QuestionImage from './questions/QuestionImage'
import { CHALLENGES, clock, LETTERS, SITE_NAME } from './config'
import { Cemetery, GatePath, Ghost, Lantern, Tombstone } from './Art'
import { playCurse, playEscape, playOrgan, playRevive, playTick, playToll, setSoundOn, soundOn } from './sounds'
import { Button, Label } from './ui'

// The projector, phase by phase: the gates open -> a question (everyone answers on their phone) -> the reveal (who got
// it, who's going down) -> the Crypt (Pick a Grave or Speed Dig) -> what happened down there -> ... -> the race to the
// gate. Timed phases move on by themselves when the timer ends or everyone has answered; the reveals wait for the
// leader's Continue, so the class can talk the answer over.
export default function Board({ session, onLobby, onNewGame }) {
  const [board, setBoard] = useState(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [sound, setSound] = useState(soundOn)
  const [now, setNow] = useState(() => Date.now())
  const [offset, setOffset] = useState(0)
  const last = useRef(null)
  const asked = useRef(null) // the version we already asked the server to move on from

  const call = useCallback((payload) => gsGame({ ...payload, game_id: session.gameId, host_token: session.hostToken }), [session])

  // Sounds from what changed since the last look
  const react = (d) => {
    const prev = last.current
    last.current = d
    if (!prev || prev.game.phase === d.game.phase) return
    const p = d.game.phase
    if (p === 'question' || p === 'finale_question') playToll()
    else if (p === 'reveal' || p === 'finale_reveal') {
      playOrgan()
      if (d.reveal?.revived?.length) setTimeout(playRevive, 700)
      if (d.reveal?.escaped?.length) setTimeout(playEscape, 700)
      if (d.reveal?.swaps?.length) setTimeout(playCurse, 300)
    } else if (p === 'crypt_result' && d.reveal?.lost?.length) playCurse()
  }

  const load = useCallback(() => call({ action: 'board' }).then((d) => {
    setOffset(d.now - Date.now())
    react(d)
    setBoard(d)
    setError('')
  }).catch((e) => setError(e.message)), [call]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    load()
    return watchGame(session.gameId, ['state', 'lobby'], load, 4000)
  }, [session, load])

  const deadline = board?.game.deadline
  useEffect(() => {
    if (!deadline) return undefined
    const id = setInterval(() => setNow(Date.now()), 250)
    return () => clearInterval(id)
  }, [deadline])
  const left = deadline ? (deadline - (now + offset)) / 1000 : null
  const collecting = ['question', 'finale_question', 'crypt'].includes(board?.game.phase)
  const allIn = collecting && board.expected > 0 && board.waiting === 0
  const timeUp = collecting && left !== null && left <= 0
  const tickSecond = collecting && left !== null && left > 0 && left <= 5 ? Math.ceil(left) : null
  useEffect(() => { if (tickSecond) playTick() }, [tickSecond])

  const advance = useCallback(async (force = false) => {
    if (!board) return
    asked.current = board.game.version
    setBusy(true)
    try { await call({ action: 'advance', version: board.game.version, force }); await load() } catch (e) { setError(e.message) } finally { setBusy(false) }
  }, [board, call, load])
  // Timed phases move on by themselves
  useEffect(() => {
    if ((allIn || timeUp) && asked.current !== board.game.version) advance(false)
  }, [allIn, timeUp, board, advance])

  async function end() {
    if (!window.confirm('End the game now and see the results?')) return
    setBusy(true)
    try { await call({ action: 'end_game' }); await load() } catch (e) { setError(e.message) } finally { setBusy(false) }
  }

  if (!board) return <main className="lab-bg flex min-h-dvh items-center justify-center"><p className="font-display text-xl font-bold tracking-widest text-muted">{error || 'Lighting the lanterns…'}</p></main>
  if (board.game.status === 'finished') return <Results session={session} onNewGame={onNewGame} onLobby={onLobby} />

  const { game, players, reveal } = board
  const phase = game.phase
  const living = players.filter((p) => p.alive).length
  const finale = phase.startsWith('finale')
  const heading = phase === 'ready' ? 'The gates are open' : finale ? `The race to the gate${game.finale_no ? ` · ${game.finale_no}` : ''}` : `Round ${game.round_no} of ${game.rounds_total}`

  return (
    <main className="lab-bg min-h-dvh p-4 text-ink sm:p-6">
      <HowToPlay site="gs" gameId={session.gameId} name={SITE_NAME} accent="#f4c95d" slides={HOW_TO_SLIDES} autoOpen={phase === 'ready'} />
      <header className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3">
        <div>
          <p className="tag text-sm">join code {session.joinCode}</p>
          <h1 className="poster mt-1 text-5xl">{SITE_NAME}</h1>
          <p className="text-sm text-muted">{game.course_name}</p>
        </div>
        <div className="text-center">
          <p className="font-display text-3xl font-bold uppercase text-accent">{heading}</p>
          <p className="text-sm text-muted"><span className="text-accent">🏮 {living} alive</span> · <span className="text-ghost">👻 {players.length - living} ghost{players.length - living === 1 ? '' : 's'}</span></p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" className="!px-4 !py-2 text-sm" aria-label={sound ? 'Mute sounds' : 'Turn sounds on'} title={sound ? 'Mute sounds' : 'Turn sounds on'}
            onClick={() => { setSoundOn(!sound); setSound(!sound); if (!sound) playToll() }}>{sound ? '🔊' : '🔇'}</Button>
          <Button variant="outline" className="!px-4 !py-2 text-sm" onClick={onLobby}>Lobby</Button>
          <Button variant="fire" className="!px-4 !py-2 text-sm" disabled={busy} onClick={end}>End game</Button>
        </div>
      </header>
      {error && <p className="mx-auto mt-3 max-w-7xl rounded-lg bg-bad-soft px-3 py-2 font-bold text-bad">{error}</p>}

      <section className="mx-auto mt-5 max-w-7xl">
        {phase === 'ready' && (
          <Stage>
            <Cemetery className="mx-auto h-auto w-full max-w-3xl" />
            <p className="mt-4 text-center text-xl">Everyone is alive... for now. Miss a question and you&apos;ll face the Crypt.</p>
            <Continue busy={busy} onClick={() => advance(true)}>🔔 Toll the bell: first question</Continue>
          </Stage>
        )}

        {(phase === 'question' || phase === 'finale_question') && board.question && (
          <Stage>
            <div className={board.gate_question ? 'grid gap-5 lg:grid-cols-[3fr_2fr]' : ''}>
              <QuestionCard q={board.question} left={left} answered={board.expected - board.waiting} expected={board.expected} compact={Boolean(board.gate_question)} />
              {board.gate_question && <GateCard q={board.gate_question} players={players} locks={game.gate_locks} gate={game.gate} />}
            </div>
            <div className="mt-3 flex justify-end"><Button variant="outline" className="!px-4 !py-2 text-sm" disabled={busy} onClick={() => advance(true)}>Skip the timer</Button></div>
          </Stage>
        )}

        {(phase === 'reveal' || phase === 'finale_reveal') && reveal && (
          <Stage>
            <div className={phase === 'finale_reveal' && reveal.gate ? 'grid gap-5 lg:grid-cols-[3fr_2fr]' : ''}>
              <RevealCard reveal={reveal} compact={phase === 'finale_reveal'} />
              {phase === 'finale_reveal' && reveal.gate && <RevealCard reveal={reveal.gate} compact gate />}
            </div>
            {phase === 'finale_reveal' && <div className="mt-4"><GatePath players={players} gate={game.gate} locks={game.gate_locks} compact={players.length > 16} /></div>}
            {phase === 'finale_reveal' ? (
              <div className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-4">
                {reveal.swaps?.length > 0 && (
                  <div className="rise rounded-xl border-2 border-ghost bg-ghost/10 p-3 md:col-span-2 xl:col-span-4">
                    <p className="font-display font-bold uppercase text-ghost">👻 Life force stolen!</p>
                    <p className="mt-1 text-lg">{reveal.swaps.map((x) => <span key={x.ghost} className="mr-4 inline-block"><b className="text-accent">{x.ghost}</b> passed <b className="text-ghost">{x.living}</b> and took their life.</span>)}</p>
                  </div>
                )}
                <NameList title="🏃 Reached the gate" names={reveal.arrived} tone="text-accent" empty="Nobody this time." />
                <NameList title="🔓 Opened a lock" names={reveal.opened} tone="text-ok" empty="—" />
                <NameList title="⬅️ Knocked back" names={reveal.knocked} tone="text-fire" empty="—" />
                <NameList title="🚪 Through the gate" names={reveal.escaped} tone="text-accent" empty={`Nobody yet: the gate takes ${game.gate_locks} 500s in a row.`} />
              </div>
            ) : (
              <div className="mt-4 grid gap-3 md:grid-cols-3">
                <NameList title="✅ Got it" names={reveal.right} tone="text-ok" />
                <NameList title="⬇️ Down to the Crypt" names={reveal.crypt} tone="text-fire" empty="Nobody! Everyone alive got it." />
                <NameList title="✨ Back from the dead" names={reveal.revived} tone="text-ghost" empty={`Ghosts come back after ${game.revive_after} right answers.`} />
              </div>
            )}
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap gap-4">
                <ReportProblem call={call} location={`${heading} · the reveal`} question={reveal.text} questionId={reveal.question_id} />
                {reveal.gate && <ReportProblem call={call} location={`${heading} · the gate's question`} question={reveal.gate.text} questionId={reveal.gate.question_id} />}
              </div>
              <Continue busy={busy} onClick={() => advance(true)} inline>
                {phase === 'finale_reveal' ? (reveal.escaped?.length || game.finale_no >= game.max_finale ? 'See who escaped' : 'Next question →') : reveal.crypt?.length ? '⬇️ To the Crypt' : 'Next question →'}
              </Continue>
            </div>
          </Stage>
        )}

        {phase === 'crypt' && board.challenge && (
          <Stage>
            <div className="text-center">
              <Label className="!text-fire">⬇️ The Crypt</Label>
              <h2 className="poster mt-1 text-6xl">{CHALLENGES[board.challenge.kind].name}</h2>
              <p className="mt-2 text-xl">{CHALLENGES[board.challenge.kind].what}</p>
              <p className={`mt-3 font-display text-6xl font-bold tabular-nums ${left !== null && left <= 5 ? 'blink text-fire' : 'text-accent'}`}>{clock(left ?? 0)}</p>
            </div>
            {board.challenge.kind === 'graves' && (
              <div className="mx-auto mt-4 flex max-w-3xl justify-center gap-4">
                {Array.from({ length: board.challenge.count }, (_, i) => <Tombstone key={i} n={i} className="h-36 w-28" />)}
              </div>
            )}
            <p className="mt-4 text-center text-lg">
              {players.filter((p) => p.in_crypt).map((p) => <span key={p.id} className={`mx-1 inline-block rounded px-2 py-0.5 font-bold ${p.answered ? 'bg-ok-soft text-ok' : 'bg-panel'}`}>{p.name}{p.answered ? ' ✓' : ''}</span>)}
            </p>
            <div className="mt-3 flex justify-end"><Button variant="outline" className="!px-4 !py-2 text-sm" disabled={busy} onClick={() => advance(true)}>Skip the timer</Button></div>
          </Stage>
        )}

        {phase === 'crypt_result' && reveal && (
          <Stage>
            <div className="text-center">
              <Label>{CHALLENGES[reveal.challenge]?.name}</Label>
              <h2 className="poster mt-1 text-6xl">{reveal.lost.length ? 'The Crypt claims…' : 'Everyone climbs out!'}</h2>
            </div>
            {reveal.challenge === 'graves' && (
              <div className="mx-auto mt-4 flex max-w-4xl flex-wrap justify-center gap-5">
                {Array.from({ length: reveal.count }, (_, i) => (
                  <div key={i} className="flex w-32 flex-col items-center">
                    <Tombstone n={i} state={reveal.cursed.includes(i) ? 'cursed' : 'safe'} className="h-36 w-28" />
                    <p className="mt-1 text-center text-sm">{reveal.picks.filter((x) => x.grave === i).map((x) => x.name).join(', ') || <span className="text-muted">nobody</span>}</p>
                  </div>
                ))}
              </div>
            )}
            {reveal.challenge === 'dig' && (
              <ul className="mx-auto mt-4 grid max-w-3xl gap-2 sm:grid-cols-2">
                {reveal.digs.map((x) => <li key={x.name} className={`rounded-lg px-3 py-2 font-bold ${x.lost ? 'bg-bad-soft text-bad' : 'bg-ok-soft text-ok'}`}>{x.lost ? '💀' : '⛏️'} {x.name}: {x.right} of 3 right</li>)}
              </ul>
            )}
            {reveal.challenge === 'graves' && reveal.picks.some((x) => x.grave === null) && (
              <p className="mt-2 text-center text-sm text-muted">Didn&apos;t pick in time: {reveal.picks.filter((x) => x.grave === null).map((x) => x.name).join(', ')}</p>
            )}
            <div className="mt-5 grid gap-3 md:grid-cols-2">
              <NameList title="👻 Now ghosts" names={reveal.lost} tone="text-ghost" empty="Nobody this time." />
              <NameList title="🏮 Climbed out" names={reveal.survived} tone="text-accent" empty="Nobody." />
            </div>
            <Continue busy={busy} onClick={() => advance(true)}>{game.round_no >= game.rounds_total ? '🚪 The race to the gate' : 'Next question →'}</Continue>
          </Stage>
        )}

        {phase === 'finale_intro' && (
          <Stage>
            <div className="text-center">
              <h2 className="poster text-6xl">The race to the gate</h2>
              <p className="mt-2 text-xl">Every right answer is a step, and the living start 3 steps ahead. Ghosts: pass a living player and you steal their life force! The gate has {game.gate_locks} locks: at the gate you get a 500-point question, and it takes {game.gate_locks} right in a row to get out. A miss knocks you back a step.</p>
            </div>
            <div className="mt-5"><GatePath players={players} gate={game.gate} locks={game.gate_locks} compact={players.length > 16} /></div>
            <Continue busy={busy} onClick={() => advance(true)}>🔔 Run!</Continue>
          </Stage>
        )}

        {phase === 'finale_question' && <div className="mt-4"><GatePath players={players} gate={game.gate} locks={game.gate_locks} compact /></div>}

        {!finale && phase !== 'ready' && <Roster players={players} reviveAfter={game.revive_after} />}
      </section>
    </main>
  )
}

function Stage({ children }) {
  return <div className="paper pinned pop rounded-2xl p-5 sm:p-7">{children}</div>
}

function Continue({ children, busy, onClick, inline = false }) {
  return (
    <div className={inline ? '' : 'mt-5 flex justify-center'}>
      <Button disabled={busy} onClick={onClick} className="text-xl">{children}</Button>
    </div>
  )
}

// The gate's 500-point question (beside the race's), and who's at the gate with how many locks they've opened
function GateCard({ q, players, locks, gate }) {
  const here = players.filter((p) => p.position === gate)
  return (
    <div className="rounded-xl border-2 border-accent bg-accent-soft/40 p-4">
      <Label className="!text-accent">🔒 The gate · 500-point question</Label>
      <p className="mt-2 text-xl font-semibold leading-snug"><MathText text={q.text} /></p>
      {q.image_path && <QuestionImage path={q.image_path} className="mt-2 max-h-32" />}
      <ol className="mt-3 grid gap-2">
        {q.choices.map((c, i) => <li key={i} className="flex items-center gap-2 rounded-lg border border-line bg-panel px-3 py-2"><b className="font-display text-accent">{LETTERS[i]}</b><ChoiceContent choice={c} imageClassName="max-h-16" /></li>)}
      </ol>
      <p className="mt-3 text-sm">At the gate: {here.map((p) => <span key={p.id} className="mr-2 inline-block font-bold">{p.name} {'🔓'.repeat(p.ghost_right)}{'🔒'.repeat(Math.max(0, locks - p.ghost_right))}{p.answered ? ' ✓' : ''}</span>)}</p>
    </div>
  )
}

function QuestionCard({ q, left, answered, expected, compact = false }) {
  return (
    <div>
      <div className="flex items-start justify-between gap-4">
        <p className={`${compact ? 'text-2xl' : 'text-3xl'} font-semibold leading-snug`}><MathText text={q.text} /></p>
        <div className="shrink-0 text-center">
          <p className={`font-display text-6xl font-bold tabular-nums ${left !== null && left <= 5 ? 'blink text-fire' : 'text-accent'}`}>{left === null ? '' : Math.max(0, Math.ceil(left))}</p>
          <p className="text-sm text-muted">{answered} of {expected} in</p>
        </div>
      </div>
      {q.image_path && <QuestionImage path={q.image_path} className="mt-3 max-h-64" />}
      <ol className="mt-4 grid gap-3 md:grid-cols-2">
        {q.choices.map((c, i) => (
          <li key={i} className={`flex items-center gap-3 rounded-xl border border-line bg-panel px-4 py-3 ${compact ? 'text-xl' : 'text-2xl'}`}>
            <b className="font-display text-accent">{LETTERS[i]}</b><ChoiceContent choice={c} imageClassName="max-h-28" />
          </li>
        ))}
      </ol>
    </div>
  )
}

// compact (the race): a smaller picture and the answers in one row, so the path to the gate fits on the screen
function RevealCard({ reveal, compact = false, gate = false }) {
  const total = reveal.counts.reduce((a, b) => a + b, 0) || 1
  return (
    <div className={gate ? 'rounded-xl border-2 border-accent bg-accent-soft/40 p-3' : ''}>
      {gate && <Label className="!text-accent">🔒 The gate&apos;s 500-point question</Label>}
      <p className={`${compact ? 'text-xl' : 'text-2xl'} font-semibold leading-snug`}><MathText text={reveal.text} /></p>
      {reveal.image_path && <QuestionImage path={reveal.image_path} className={`mt-3 ${compact ? 'max-h-24' : 'max-h-48'}`} />}
      <ol className={`mt-4 grid gap-3 ${gate ? '' : compact ? 'md:grid-cols-4' : 'md:grid-cols-2'}`}>
        {reveal.choices.map((c, i) => {
          const right = c === reveal.answer
          return (
            <li key={i} className={`relative overflow-hidden rounded-xl border px-4 py-3 text-xl ${right ? 'border-ok bg-ok-soft' : 'border-line bg-panel opacity-70'}`}>
              <span className="absolute inset-y-0 left-0 bg-white/5" style={{ width: `${(reveal.counts[i] / total) * 100}%` }} aria-hidden="true" />
              <span className="relative flex items-center gap-3">
                <b className={`font-display ${right ? 'text-ok' : 'text-muted'}`}>{right ? '✓' : LETTERS[i]}</b>
                <ChoiceContent choice={c} imageClassName="max-h-24" />
                <span className="ml-auto text-base text-muted">{reveal.counts[i]}</span>
              </span>
            </li>
          )
        })}
      </ol>
    </div>
  )
}

function NameList({ title, names = [], tone, empty = '—' }) {
  return (
    <div className="rounded-xl border border-line bg-panel/70 p-3">
      <p className={`font-display font-bold uppercase ${tone}`}>{title} {names.length > 0 && `(${names.length})`}</p>
      <p className="mt-1 text-sm">{names.length ? names.join(', ') : <span className="text-muted">{empty}</span>}</p>
    </div>
  )
}

// Everyone, living and dead, with who has answered this phase
function Roster({ players, reviveAfter }) {
  const sorted = [...players].sort((a, b) => Number(b.alive) - Number(a.alive) || b.score - a.score)
  return (
    <div className="mt-5 flex flex-wrap gap-2">
      {sorted.map((p) => (
        <span key={p.id} className={`flex items-center gap-1.5 rounded-full border py-1 pl-1.5 pr-3 text-sm ${p.alive ? 'border-line bg-panel' : 'border-ghost/40 bg-ghost/10'} ${p.in_crypt ? 'ring-2 ring-fire' : ''}`}>
          {p.alive ? <Lantern className="h-6 w-5" /> : <Ghost className="bob h-6 w-6" />}
          <b className={p.alive ? '' : 'text-ghost'}>{p.name}</b>
          <span className="text-xs text-muted">{p.alive ? p.score : `${p.ghost_right}/${reviveAfter}`}</span>
          {p.answered && <span className="text-ok">✓</span>}
        </span>
      ))}
    </div>
  )
}
