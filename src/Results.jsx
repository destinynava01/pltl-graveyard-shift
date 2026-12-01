import { useEffect, useState } from 'react'
import { gsGame } from './api'
import MathText from './MathText'
import { ChoiceContent } from './questions/choices'
import ReportProblem from './ReportProblem'
import { CHALLENGES } from './config'
import { Cemetery, Ghost, Lantern } from './Art'
import { Button, Label, Paper, Stamp } from './ui'

// Dawn: who escaped (furthest toward the gate, then the living, then points), everyone's night, and every question
// with how the class did (with a flag for a bad one), plus the results download.
export default function Results({ session, onNewGame, onLobby }) {
  const call = (payload) => gsGame({ ...payload, game_id: session.gameId, host_token: session.hostToken })
  const [report, setReport] = useState(null)
  const [error, setError] = useState('')
  const [showRounds, setShowRounds] = useState(false)
  const [downloading, setDownloading] = useState(false)

  useEffect(() => { gsGame({ action: 'report', game_id: session.gameId, host_token: session.hostToken }).then(setReport).catch((e) => setError(e.message)) }, [session])

  async function download() {
    setDownloading(true)
    try {
      const { downloadResults } = await import('./gameResults')
      await downloadResults(report)
    } catch (e) {
      setError(e.message || 'Could not download the results.')
    } finally {
      setDownloading(false)
    }
  }

  if (!report) return <main className="lab-bg flex min-h-dvh items-center justify-center"><p className="font-display text-xl font-bold tracking-widest text-muted">{error || 'The sun is coming up…'}</p></main>
  const { game, standings, rounds } = report
  const winner = standings[0]
  const escaped = standings.filter((p) => p.position > game.gate)

  return (
    <main className="lab-bg min-h-dvh p-4 text-ink sm:p-8">
      <Paper className="mx-auto max-w-4xl overflow-hidden !p-0 text-center">
        <Cemetery className="h-auto w-full" ghosts={0} />
        <div className="p-6">
          <Stamp className="text-3xl">Dawn breaks</Stamp>
          {winner && (
            <div className="mt-4">
              <Label>{escaped.length ? 'First through the gate' : 'Closest to the gate'}</Label>
              <p className="poster mt-1 text-6xl">{winner.name}</p>
              {escaped.length > 1 && <p className="mt-1 text-muted">Also escaped: {escaped.slice(1).map((p) => p.name).join(', ')}</p>}
            </div>
          )}
          <ol className="mx-auto mt-6 max-w-2xl space-y-1.5 text-left">
            {standings.map((p, i) => (
              <li key={p.id} className="flex items-center gap-3 rounded-lg border border-line bg-panel px-3 py-2">
                <b className="w-6 font-display text-lg text-muted">{i + 1}</b>
                {p.alive ? <Lantern className="h-7 w-6 shrink-0" /> : <Ghost className="h-7 w-7 shrink-0" />}
                <span className="min-w-0 flex-1 truncate font-bold">{p.name}</span>
                <span className="text-right text-sm">{p.position > game.gate ? '🚪 escaped' : p.position === game.gate ? `at the gate · ${p.locks ?? 0} of ${game.gate_locks ?? 3} locks` : `step ${p.position}`}<span className="block text-xs text-muted">{p.score} pts{!p.alive ? ' · ghost' : ''}</span></span>
              </li>
            ))}
          </ol>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Button onClick={download} disabled={downloading}>{downloading ? 'Preparing…' : '⬇️ Download results'}</Button>
            <Button variant="outline" onClick={() => setShowRounds(!showRounds)}>{showRounds ? 'Hide' : 'Review'} the questions ({rounds.length})</Button>
            <Button variant="outline" onClick={onLobby}>Lobby</Button>
            <Button variant="fire" onClick={() => window.confirm('Start a new game? This one will be closed.') && onNewGame()}>New game</Button>
          </div>
          {error && <p className="mt-3 font-bold text-bad">{error}</p>}
        </div>
      </Paper>

      {showRounds && (
        <section className="mx-auto mt-6 max-w-4xl space-y-3">
          {rounds.map((r, i) => (
            <Paper key={i} pinned={false}>
              <Label>{r.kind === 'gate' ? `The gate · question ${r.no}` : r.kind === 'finale' ? `The race · question ${r.no}` : `Round ${r.no}`} · {r.right} of {r.answered} right{r.challenge ? ` · ${CHALLENGES[r.challenge]?.name}: ${r.lost} became ghost${r.lost === 1 ? '' : 's'}` : ''}{r.revived ? ` · ${r.revived} came back` : ''}</Label>
              <p className="mt-1 text-lg"><MathText text={r.text} /></p>
              <p className="mt-2 text-ok"><b>Answer:</b> <ChoiceContent choice={r.answer} imageClassName="max-h-16" /></p>
              <ReportProblem call={call} location={r.kind === 'gate' ? `The gate, question ${r.no}` : r.kind === 'finale' ? `The race, question ${r.no}` : `Round ${r.no}`} question={r.text} questionId={r.question_id} className="mt-2 block" />
            </Paper>
          ))}
        </section>
      )}
    </main>
  )
}
