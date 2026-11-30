import { useState } from 'react'
import { buildChoice, isOpenResponse, isTrueFalse, parseChoice, TRUE_FALSE } from './choiceUtils'
import { imageUrl, uploadQuestionImage } from './images'
import MathText from '../MathText'

// Open response is switched off for these games (they use multiple choice and true/false), but the
// existing questions and code are kept for a future open-response game. Set to true to offer it again.
// The server has the matching switch, OPEN_RESPONSE_ENABLED in supabase/functions/_shared/questionBank.ts
// (in the supabase-backend repository, which holds the backend for every game).
export const OPEN_RESPONSE_ENABLED = false

// Shows a choice's picture (if any) with its text (if any)
export function ChoiceContent({ choice, imageClassName = 'max-h-32' }) {
  const { path, text } = parseChoice(choice)
  if (!path) return <MathText text={choice} />

  return (
    <span className="inline-flex max-w-full flex-col items-start gap-1 align-middle">
      <img
        src={imageUrl(path)}
        alt={text || 'Answer choice picture'}
        className={`w-auto max-w-full rounded-md bg-white object-contain ${imageClassName}`}
      />
      {text && <span><MathText text={text} /></span>}
    </span>
  )
}

// Editing one choice: a text box, plus an optional picture shown with the text
export function ChoiceInput({ value, onChange, letter, onError, textClassName = '', required = false }) {
  const [uploading, setUploading] = useState(false)
  const { path, text } = parseChoice(value)

  async function upload(file) {
    if (!file) return
    setUploading(true)
    onError?.('')

    try {
      onChange(buildChoice(await uploadQuestionImage(file), text))
    } catch (error) {
      onError?.(`Choice ${letter}: ${error.message}`)
    } finally {
      setUploading(false)
    }
  }

  return (
    <div className="flex min-w-0 flex-1 flex-col gap-1 py-1">
      {path && (
        <div className="flex items-center gap-2">
          <ChoiceContent choice={buildChoice(path, '')} imageClassName="max-h-24" />
          <button
            type="button"
            onClick={() => onChange(text)}
            className="text-xs font-bold text-bad hover:brightness-125"
          >
            Remove picture
          </button>
        </div>
      )}

      <div className="flex items-center gap-1">
        <input
          value={text}
          onChange={(event) => onChange(buildChoice(path, event.target.value))}
          placeholder={path ? 'Text with the picture (optional)' : `Choice ${letter}`}
          maxLength={150}
          required={required && !path}
          aria-label={`Choice ${letter} text`}
          className={`min-w-0 flex-1 bg-transparent py-1 text-ink placeholder-muted outline-none ${textClassName}`}
        />

        {!path && (
          <label
            title="Add a picture to this choice"
            className={`shrink-0 cursor-pointer rounded-md border border-dashed border-line px-2 py-1 text-xs text-muted hover:bg-hover ${
              uploading ? 'pointer-events-none opacity-60' : ''
            }`}
          >
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp,image/gif"
              aria-label={`Add a picture to choice ${letter}`}
              onChange={(event) => {
                upload(event.target.files?.[0])
                event.target.value = ''
              }}
              className="hidden"
            />
            {uploading ? 'Uploading...' : '🖼️ Picture'}
          </label>
        )}
      </div>
    </div>
  )
}

// Multiple choice | True/False | Open response. Switching resets the choices and the answer.
export function QuestionTypeToggle({ choices, onChange }) {
  const current = isOpenResponse(choices) ? 'open_response' : isTrueFalse(choices) ? 'true_false' : 'multiple_choice'
  const trueFalse = current === 'true_false'
  const open = current === 'open_response'

  function pick(type) {
    if (type === current) return
    const blank = { correctIndex: null, open_answer: '', accepted_answers: [] }
    onChange(
      type === 'true_false'
        ? { ...blank, choices: [...TRUE_FALSE] }
        : type === 'open_response'
        ? { ...blank, choices: [] }
        : { ...blank, choices: ['', '', '', ''] }
    )
  }

  const buttonClass = (active) =>
    `rounded-md px-3 py-1 text-xs font-bold transition ${
      active ? 'bg-accent text-on-accent' : 'text-ink hover:bg-hover'
    }`

  return (
    <div className="inline-flex gap-1 rounded-lg border border-line bg-panel p-1" role="group" aria-label="Question type">
      <button type="button" onClick={() => pick('multiple_choice')} aria-pressed={!trueFalse && !open} className={buttonClass(!trueFalse && !open)}>
        Multiple choice
      </button>
      <button type="button" onClick={() => pick('true_false')} aria-pressed={trueFalse} className={buttonClass(trueFalse)}>
        True / False
      </button>
      {OPEN_RESPONSE_ENABLED && (
        <button type="button" onClick={() => pick('open_response')} aria-pressed={open} className={buttonClass(open)}>
          Open response
        </button>
      )}
    </div>
  )
}

// The two answers of a true/false question; tap the correct one
export function TrueFalsePicker({ correctIndex, onPick, name }) {
  return (
    <div className="grid grid-cols-2 gap-2">
      {TRUE_FALSE.map((label, index) => (
        <label
          key={label}
          className={`flex cursor-pointer items-center justify-center gap-2 rounded-lg border-2 px-3 py-3 font-bold ${
            correctIndex === index ? 'border-ok bg-ok-soft text-ok' : 'border-line text-ink'
          }`}
        >
          <input
            type="radio"
            name={name}
            checked={correctIndex === index}
            onChange={() => onPick(index)}
            className="h-4 w-4 accent-[var(--color-ok)]"
          />
          {label}
        </label>
      ))}
    </div>
  )
}

// The answer key for an open-response question: the answer plus up to 5 alternatives.
// Students' typed answers are compared to all of them; the leader has the final say.
export function OpenAnswerField({ value, onChange, alternatives = [], onAlternativesChange, inputClassName = '' }) {
  const boxClass = `w-full rounded-lg border-2 bg-white px-3 py-2 text-ink placeholder-muted ${inputClassName}`

  return (
    <div className="space-y-2">
      <label className="block space-y-1">
        <span className="text-sm text-muted">Correct answer</span>
        <input
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder="e.g. simple squamous (epithelium)"
          maxLength={150}
          required
          className={`${boxClass} border-ok`}
        />
      </label>

      {alternatives.map((alternative, index) => (
        <div key={index} className="flex items-center gap-2">
          <input
            value={alternative}
            onChange={(event) =>
              onAlternativesChange(alternatives.map((a, i) => (i === index ? event.target.value : a)))
            }
            placeholder="Another answer that also counts"
            maxLength={150}
            aria-label={`Also accept, answer ${index + 2}`}
            className={`${boxClass} border-ok`}
          />
          <button
            type="button"
            onClick={() => onAlternativesChange(alternatives.filter((_, i) => i !== index))}
            className="shrink-0 text-xs font-bold text-bad hover:brightness-125"
          >
            Remove
          </button>
        </div>
      ))}

      {onAlternativesChange && alternatives.length < 5 && (
        <button
          type="button"
          onClick={() => onAlternativesChange([...alternatives, ''])}
          className="text-xs font-bold text-info hover:brightness-125"
        >
          + Also accept another answer
        </button>
      )}

      <p className="text-xs text-muted">
        Students type their answer; it&apos;s compared to these, and the leader makes the final call. Put
        optional words in parentheses: &ldquo;simple squamous (epithelium)&rdquo; also accepts &ldquo;simple
        squamous&rdquo;. Use &ldquo;Also accept&rdquo; for different wording, like ATP / adenosine triphosphate.
      </p>
    </div>
  )
}
