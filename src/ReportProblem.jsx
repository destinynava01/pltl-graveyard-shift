import { useEffect, useState } from 'react'

import { FLAG_REASONS } from './questions/flagReasons'

// "🚩 Flag this question": the leader sends a bank question that looks wrong to the reviewers (the review dashboard's
// flagged questions), like the other question-bank games.
//   call:     sends a leader action to this game's server (with the game's host token)
//   location: where it came up ("Semifinals · Red Dragons vs Blue Jays")
//   question: the question's text     questionId: which bank question

const REASONS = FLAG_REASONS.map((r) => ({ id: r.value, text: r.label }))
const NAME_KEY = 'pltlReporterName'
const savedName = () => { try { return localStorage.getItem(NAME_KEY) || '' } catch { return '' } }

export default function ReportProblem({ call, location, question = '', questionId, className = '' }) {
  const [open, setOpen] = useState(false)
  const [reason, setReason] = useState('')
  const [note, setNote] = useState('')
  const [name, setName] = useState(savedName)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [sent, setSent] = useState(false)

  useEffect(() => {
    if (!open) return undefined
    const onKey = (e) => { if (e.key === 'Escape') setOpen(false) }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])

  async function send() {
    setBusy(true)
    setError('')
    try {
      await call({ action: 'flag_question', question_id: questionId, reason, note: note.trim() || location, flagged_by: name })
      try { localStorage.setItem(NAME_KEY, name.trim()) } catch { /* storage blocked */ }
      setSent(true)
    } catch (e) {
      setError(e.message || 'Could not send the flag.')
    } finally {
      setBusy(false)
    }
  }
  const close = () => { setOpen(false); if (sent) { setSent(false); setReason(''); setNote('') } }

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className={`text-xs font-bold text-muted underline-offset-2 hover:text-bad hover:underline ${className}`}>
        🚩 Flag this question
      </button>
      {open && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center overflow-y-auto bg-black/70 p-4 text-left text-ink" role="dialog" aria-modal="true" aria-label="Flag this question">
          <section className="my-auto w-full max-w-md rounded-xl border border-line bg-card p-5 shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-lg font-bold">🚩 Flag this question</p>
                <p className="mt-0.5 text-sm text-muted">{location}</p>
              </div>
              <button type="button" onClick={close} className="rounded-md border border-line px-2.5 py-0.5 font-bold hover:bg-hover" aria-label="Close">✕</button>
            </div>
            {sent ? (
              <div className="mt-4">
                <p className="rounded-lg bg-ok-soft px-3 py-2 font-semibold text-ok">Sent to the reviewers. Thanks!</p>
                <button type="button" onClick={close} className="mt-3 w-full rounded-lg border border-line bg-panel px-4 py-2 font-bold hover:bg-hover">Close</button>
              </div>
            ) : (
              <>
                {question && <p className="mt-3 max-h-28 overflow-y-auto whitespace-pre-wrap rounded-lg bg-panel px-3 py-2 text-sm">{question}</p>}
                <p className="mt-3 text-sm font-bold">What&apos;s wrong?</p>
                <div className="mt-1 grid grid-cols-2 gap-1.5">
                  {REASONS.map((r) => (
                    <button key={r.id} type="button" onClick={() => setReason(r.id)}
                      className={`rounded-lg border px-2 py-1.5 text-left text-sm font-semibold ${reason === r.id ? 'border-ok bg-ok-soft text-ok' : 'border-line bg-panel hover:bg-hover'}`}>{r.text}</button>
                  ))}
                </div>
                <label className="mt-3 block text-sm font-bold" htmlFor="report-note">Details {reason === 'other' ? '' : <span className="font-normal text-muted">(optional)</span>}</label>
                <textarea id="report-note" value={note} onChange={(e) => setNote(e.target.value)} maxLength={1000} rows={3}
                  placeholder="What should a reviewer fix?" className="mt-1 w-full rounded-lg border border-line bg-panel px-3 py-2 text-sm outline-none focus:border-ok" />
                <label className="mt-2 block text-sm font-bold" htmlFor="report-name">Your name</label>
                <input id="report-name" value={name} onChange={(e) => setName(e.target.value)} maxLength={80}
                  className="mt-1 w-full rounded-lg border border-line bg-panel px-3 py-2 text-sm outline-none focus:border-ok" />
                {error && <p className="mt-2 text-sm font-bold text-bad">{error}</p>}
                <button type="button" onClick={send} disabled={busy || !reason || !name.trim() || (reason === 'other' && !note.trim())}
                  className="mt-4 w-full rounded-lg bg-ok px-4 py-2.5 font-bold text-board hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40">
                  {busy ? 'Sending…' : 'Send the report'}
                </button>
                <p className="mt-2 text-xs text-muted">It goes to the reviewers&apos; flagged questions in the question bank.</p>
              </>
            )}
          </section>
        </div>
      )}
    </>
  )
}
