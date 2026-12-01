import { useEffect, useState } from 'react'
import { QRCodeSVG } from 'qrcode.react'
import HowToPlay from './HowToPlay'
import { SLIDES as HOW_TO_SLIDES } from './howToSlides'
import { gsGame, watchGame } from './api'
import { CHALLENGES, HUB_URL, MIN_POOL, ROUNDS, SITE_NAME } from './config'
import { saveSession } from './session'
import { Button, Label, Paper } from './ui'

const choice = (on) =>
  `rounded-lg border px-3 py-2 text-center font-display text-base font-bold uppercase tracking-wide transition ${on ? 'border-accent bg-accent-soft text-accent' : 'border-line bg-panel hover:bg-hover'}`
const field = 'w-full rounded-lg border border-line bg-panel px-3 py-2 text-ink outline-none focus:border-accent'

// Leader lobby: create the game -> students join (everyone plays for themselves) -> the chapters (from the shared
// question bank) and how many rounds -> open the gates.
export default function Lobby({ onStart, onOpenBoard, hasGame, resume, onCloseGame }) {
  const [session, setSession] = useState(resume?.session ?? null)
  const [catalog, setCatalog] = useState(null)
  const [catalogError, setCatalogError] = useState('')
  const [subject, setSubject] = useState('')
  const [courseName, setCourseName] = useState('')
  const [professorName, setProfessorName] = useState('')
  const [picked, setPicked] = useState([])
  const [rounds, setRounds] = useState(9)
  const [players, setPlayers] = useState([])
  const [busy, setBusy] = useState(false)
  const [guide, setGuide] = useState(false)
  const [error, setError] = useState('')

  // The chapter list, retried a few times on its own before showing the error (with a Try again button)
  const [catalogTry, setCatalogTry] = useState(0)
  useEffect(() => {
    let live = true
    async function load() {
      for (let attempt = 0; attempt < 4; attempt++) {
        try {
          const d = await gsGame({ action: 'catalog' })
          if (live) { setCatalog(d.courses); setCatalogError('') }
          return
        } catch (e) {
          if (attempt === 3) { if (live) setCatalogError(e.message); return }
          await new Promise((resolve) => setTimeout(resolve, 1000 * (attempt + 1)))
          if (!live) return
        }
      }
    }
    load()
    return () => { live = false }
  }, [catalogTry])
  useEffect(() => {
    if (!session) return undefined
    const load = () => gsGame({ action: 'list_players', game_id: session.gameId, host_token: session.hostToken }).then((d) => setPlayers(d.players)).catch(() => {})
    load()
    return watchGame(session.gameId, ['lobby'], load, 10000)
  }, [session])

  const call = (payload) => gsGame({ ...payload, game_id: session.gameId, host_token: session.hostToken })
  const run = async (fn) => {
    setBusy(true)
    setError('')
    try { await fn() } catch (e) { setError(e.message) } finally { setBusy(false) }
  }

  // Subject -> course -> professor (skipped for shared-curriculum courses) -> chapters
  const courses = catalog ?? []
  const subjects = [...new Set(courses.map((c) => c.subject_name || 'Other'))]
  const course = courses.find((c) => c.course_name === courseName)
  const professors = course?.professors ?? []
  const showProfessor = Boolean(course) && !course.shared_curriculum && professors.length > 1
  const professor = course ? (showProfessor ? professors.find((p) => p.professor_name === professorName) : professors[0]) : null
  const topics = professor?.topics ?? []
  const pool = topics.filter((t) => picked.includes(t.id)).reduce((n, t) => n + t.question_count, 0)
  const toggle = (id) => setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]))

  const create = () => run(async () => {
    const d = await gsGame({ action: 'create_game' })
    const s = { gameId: d.game.id, hostToken: d.host_token, joinCode: d.game.join_code }
    saveSession(s)
    setSession(s)
  })
  const remove = (id) => run(async () => { await call({ action: 'remove_player', player_id: id }); setPlayers((await call({ action: 'list_players' })).players) })
  const start = () => run(async () => {
    await call({ action: 'start_game', rounds, course_name: course.course_name, professor_name: course.shared_curriculum ? '' : professor.professor_name, topic_ids: picked })
    onStart(session)
  })

  const joinUrl = session ? `${window.location.origin}/join?code=${session.joinCode}` : ''
  const ready = session && course && professor && picked.length > 0 && pool >= MIN_POOL && players.length > 0

  return (
    <main className="lab-bg min-h-dvh p-4 text-ink sm:p-8">
      {guide && <HowToPlay site="gs" gameId={session?.gameId ?? 'lobby'} name={SITE_NAME} accent="#f4c95d" slides={HOW_TO_SLIDES} open onClose={() => { setGuide(false); start() }} />}
      {hasGame && <button onClick={onOpenBoard} className="fixed right-4 top-4 z-20 rounded-lg border border-line bg-card px-4 py-2 font-display font-bold uppercase hover:bg-hover">Back to the graveyard</button>}

      <header className="mx-auto mb-10 max-w-5xl text-center">
        <p className="tag text-sm">{SITE_NAME}</p>
        <h1 className="poster mt-3 text-6xl">The Gatehouse</h1>
        <p className="mt-2 text-muted">Let everyone in, pick the chapters, then open the gates.</p>
        <p className="mt-2 text-sm font-bold"><a href={HUB_URL} className="text-accent hover:underline">← All games</a><span className="mx-2 opacity-50">·</span><a href="/submit" className="text-accent hover:underline">Submit questions</a><span className="mx-2 opacity-50">·</span><a href="/review" className="text-accent hover:underline">Review queue</a></p>
        <div className="mt-6">
          {session ? (
            <div className="flex flex-col items-center gap-3">
              <p className="font-display text-xl font-bold uppercase text-info">Game ready!</p>
              <Button variant="outline" className="!px-4 !py-2 text-sm" disabled={busy} onClick={() => window.confirm('Close this game? Every student will be sent back to the join page.') && onCloseGame()}>Close game and start fresh</Button>
            </div>
          ) : <Button onClick={create} disabled={busy}>{busy ? 'Creating…' : 'Create new game'}</Button>}
          {error && <p className="mt-3 rounded-lg bg-bad-soft px-3 py-2 font-bold text-bad">{error}</p>}
        </div>
      </header>

      <section className="mx-auto grid max-w-5xl gap-8 md:grid-cols-2">
        <Paper>
          <h2 className="font-display text-3xl font-bold uppercase text-accent">Join</h2>
          <p className="mt-3">Join code: {session ? <span className="font-display text-4xl font-bold tracking-widest text-info">{session.joinCode}</span> : <span className="text-muted">Not created yet</span>}</p>
          {session && (
            <div className="mt-5 flex flex-col items-center">
              <div className="rounded-lg bg-white p-4 shadow"><QRCodeSVG value={joinUrl} size={200} title={`Join code ${session.joinCode}`} /></div>
              <p className="mt-3 text-center text-sm text-muted">Students scan this with their phone camera to join.</p>
            </div>
          )}
          <div className="mt-6 rounded-lg border border-dashed border-line p-4 text-sm">
            <p className="font-display text-lg font-bold uppercase">How it plays</p>
            <p className="mt-2 text-muted">
              Everyone plays for themselves. Each round is one question. Miss it and you go down to the <b className="text-ink">Crypt</b>:
              {' '}{CHALLENGES.graves.name} or {CHALLENGES.dig.name}. Lose and you&apos;re a <b className="text-ghost">ghost</b>, who keeps answering and comes back after
              three right answers. After the last round, everyone races to the <b className="text-ink">gate</b> (the living start ahead, and a ghost that passes someone living steals their life), and getting
              through it takes three 500-point questions in a row.
            </p>
          </div>
        </Paper>

        <Paper>
          <h2 className="font-display text-3xl font-bold uppercase text-accent">The questions</h2>
          <div className="mt-4 space-y-4">
            <div>
              <Label>From the question bank</Label>
              {catalogError && (
                <p className="mt-2 text-bad">
                  Couldn&apos;t load the chapters ({catalogError}).{' '}
                  <button type="button" onClick={() => { setCatalogError(''); setCatalogTry((n) => n + 1) }} className="font-bold text-accent underline">Try again</button>
                </p>
              )}
              {!catalog && !catalogError && <p className="mt-2 text-muted">Loading subjects…</p>}
              {catalog && (
                <div className="mt-2 space-y-2">
                  <select className={field} value={subject} onChange={(e) => { setSubject(e.target.value); setCourseName(''); setProfessorName(''); setPicked([]) }} aria-label="Subject">
                    <option value="" disabled>Choose a subject</option>
                    {subjects.map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                  {subject && (
                    <select className={field} value={courseName} onChange={(e) => { setCourseName(e.target.value); setProfessorName(''); setPicked([]) }} aria-label="Course">
                      <option value="" disabled>Choose a course</option>
                      {courses.filter((c) => (c.subject_name || 'Other') === subject).map((c) => <option key={c.course_name} value={c.course_name}>{c.course_name}</option>)}
                    </select>
                  )}
                  {showProfessor && (
                    <select className={field} value={professorName} onChange={(e) => { setProfessorName(e.target.value); setPicked([]) }} aria-label="Professor">
                      <option value="" disabled>Choose a professor</option>
                      {professors.map((p) => <option key={p.professor_name} value={p.professor_name}>{p.professor_name}</option>)}
                    </select>
                  )}
                </div>
              )}
            </div>
            {professor && (
              <div>
                <div className="flex items-center justify-between">
                  <Label>Chapters</Label>
                  <button type="button" className="text-xs font-bold text-accent" onClick={() => setPicked(picked.length === topics.length ? [] : topics.map((t) => t.id))}>{picked.length === topics.length ? 'Clear' : 'Select all'}</button>
                </div>
                <ul className="mt-2 max-h-64 space-y-1.5 overflow-y-auto pr-1">
                  {topics.map((t) => {
                    const on = picked.includes(t.id)
                    return (
                      <li key={t.id}>
                        <label className={`flex cursor-pointer items-center gap-3 rounded-lg border px-3 py-2 text-sm ${on ? 'border-accent bg-accent-soft' : 'border-line bg-panel hover:bg-hover'}`}>
                          <input type="checkbox" checked={on} onChange={() => toggle(t.id)} className="h-4 w-4 accent-amber-400" />
                          <span className="flex-1">{t.topic_name}</span>
                          <span className="text-xs text-muted">{t.question_count} q</span>
                        </label>
                      </li>
                    )
                  })}
                </ul>
                <p className="mt-1 text-xs text-muted">{pool} usable question{pool === 1 ? '' : 's'} picked{pool > 0 && pool < MIN_POOL ? `: pick at least ${MIN_POOL}` : ''}.</p>
              </div>
            )}
            <div>
              <Label>Rounds before the race to the gate</Label>
              <div className="mt-2 grid grid-cols-3 gap-2">
                {ROUNDS.map((r) => <button key={r.n} type="button" className={choice(rounds === r.n)} onClick={() => setRounds(r.n)} aria-pressed={rounds === r.n}>{r.n} rounds</button>)}
              </div>
              <p className="mt-1 text-xs text-muted">{ROUNDS.find((r) => r.n === rounds)?.what}, with the finale.</p>
            </div>
            <Button className="w-full" disabled={busy || !ready} onClick={() => (!howToSkipped() ? setGuide(true) : start())}>
              {busy ? 'Opening…' : !session ? 'Create the game first' : !picked.length ? 'Pick the chapters' : players.length === 0 ? 'Waiting for students' : '🪦 Open the gates'}
            </Button>
          </div>
        </Paper>

        <Paper className="md:col-span-2" pinned={false}>
          <h2 className="font-display text-3xl font-bold uppercase text-accent">At the gate ({players.length})</h2>
          {!session && <p className="mt-4 text-muted">Create the game first, then students can join with the code.</p>}
          {session && players.length === 0 && <p className="mt-4 text-muted">No students have joined yet.</p>}
          {players.length > 0 && (
            <ul className="mt-4 flex flex-wrap gap-2">
              {players.map((p) => (
                <li key={p.id} className="flex items-center gap-2 rounded-full border border-line bg-panel py-1 pl-3 pr-1 text-sm">
                  🏮 <span className="font-bold">{p.display_name}</span>
                  <button type="button" aria-label={`Remove ${p.display_name}`} disabled={busy} onClick={() => remove(p.id)} className="rounded-full px-2 text-xs font-bold text-bad hover:bg-hover">✕</button>
                </li>
              ))}
            </ul>
          )}
        </Paper>
      </section>
    </main>
  )
}

// The leader turned the how-to guide off on this computer ("Don't show this again")
function howToSkipped() {
  try {
    return Boolean(localStorage.getItem('pltlHowToSkip:gs'))
  } catch {
    return false
  }
}
