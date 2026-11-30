import { useEffect, useState } from 'react'
import PictureZoom from './PictureZoom'
import QuestionImage from './QuestionImage'
import { ChoiceContent } from './choices'
import MathText from '../MathText'

// "Preview in game": the question as a player's phone shows it.
// `question` is { question_text, image_path, choices, answer_text }.
export default function GamePreviewButton({ question, className = '' }) {
  const [open, setOpen] = useState(false)

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={`rounded-lg border border-info px-3 py-1.5 text-xs font-bold text-info hover:bg-hover ${className}`}
      >
        👁 Preview in game
      </button>
      {open && <PreviewDialog question={question} onClose={() => setOpen(false)} />}
    </>
  )
}

function PreviewDialog({ question, onClose }) {
  const [revealed, setRevealed] = useState(false)
  const [zoomed, setZoomed] = useState(false)
  const choices = (question.choices ?? []).filter((c) => c !== undefined)

  useEffect(() => {
    if (zoomed) return undefined
    const onKey = (event) => event.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose, zoomed])

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/85 p-4" onClick={(event) => event.target === event.currentTarget && onClose()}>
      <div className="mx-auto flex max-w-md flex-col gap-4 py-4" onClick={(event) => event.stopPropagation()}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm font-bold uppercase tracking-widest text-white">Player&apos;s phone</p>
          <div className="flex items-center gap-3">
            <label className="flex cursor-pointer items-center gap-2 rounded-lg bg-panel px-3 py-1.5 text-sm font-bold text-ink">
              <input type="checkbox" checked={revealed} onChange={(event) => setRevealed(event.target.checked)} className="h-4 w-4 accent-[var(--color-ok)]" />
              Show answer
            </label>
            <button type="button" onClick={onClose} className="rounded-lg bg-accent px-4 py-1.5 text-sm font-bold text-on-accent hover:opacity-90">Close</button>
          </div>
        </div>

        <div className="rounded-[2rem] border-4 border-line bg-board p-3 shadow-2xl">
          <div className="rounded-2xl border border-line bg-card p-4">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-fire">🕯️ Answer before the candle burns out</p>
            <p className="mt-2 text-lg font-semibold text-ink"><MathText text={question.question_text || 'Your question appears here.'} /></p>
            {question.image_path && (
              <button type="button" onClick={() => setZoomed(true)} className="mt-3 block w-full" aria-label="Zoom in on the picture">
                <QuestionImage path={question.image_path} className="mx-auto max-h-48" />
              </button>
            )}
            <div className="mt-3 grid gap-2">
              {choices.map((c, i) => {
                const correct = revealed && c === question.answer_text
                return (
                  <div key={i} className={`rounded-lg border px-3 py-3 text-left font-semibold ${correct ? 'border-ok bg-ok-soft text-ok' : 'border-line bg-panel text-ink'}`}>
                    <b className="mr-2 font-display">{'ABCD'[i]}</b><ChoiceContent choice={c || '…'} imageClassName="max-h-24" />
                    {correct && <span className="ml-2">✓</span>}
                  </div>
                )
              })}
            </div>
            <div className="mt-4 rounded-lg bg-accent px-4 py-3 text-center font-bold text-on-accent opacity-60">🪦 Lock it in</div>
          </div>
        </div>

        {zoomed && question.image_path && (
          <PictureZoom path={question.image_path} title="Question picture" onClose={() => setZoomed(false)} />
        )}

        <p className="text-center text-xs text-neutral-300">Preview only. Nothing is saved or sent to a game.</p>
      </div>
    </div>
  )
}
