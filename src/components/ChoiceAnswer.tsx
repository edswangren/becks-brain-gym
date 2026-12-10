import { useEffect, useRef, useState } from 'react'
import { brand } from '../config/brand'
import { CHOICE_LETTERS, choiceLetter, isLetterOnly, lettersPhrase } from '../utils/choices'

interface Props {
  /** GeneratedProblem.choices, in display order (A, B, C, ...). */
  choices: string[]
  onSubmit: (answer: string) => void
  /** Set after Check: locks the buttons and marks the correct choice (and the wrong pick, if any). */
  result?: { correctAnswer: string; userAnswer: string }
}

type State = 'idle' | 'selected' | 'correct' | 'wrong' | 'faded'

const BUTTON: Record<State, string> = {
  idle: 'btn-chunky bg-surface-card border-surface-muted text-ink hover:border-brand-primary/60',
  // pressed in: the chunky bottom edge squashes, like a plate locked onto the bar
  selected: 'bg-brand-primary border-brand-primary text-brand-on-primary translate-y-[3px] shadow-[0_1px_0_0_rgb(14_36_64/0.3)]',
  correct: 'bg-correct/15 border-correct text-ink',
  wrong: 'bg-wrong/10 border-wrong text-ink',
  faded: 'bg-surface-card border-surface-muted text-ink opacity-55',
}

const BADGE: Record<State, string> = {
  idle: 'bg-surface-muted text-ink',
  selected: 'bg-brand-on-primary text-brand-primary',
  correct: 'bg-correct text-brand-on-primary',
  wrong: 'bg-wrong text-brand-on-primary',
  faded: 'bg-surface-muted text-ink-muted',
}

/** Tiny options (>, <, =, or bare letters) sit in one row; short ones pair up on wide screens; long ones stack. */
function gridClass(choices: string[]): string {
  const longest = Math.max(...choices.map((c) => c.length))
  if (longest <= 3) return ['', '', 'grid-cols-2', 'grid-cols-3', 'grid-cols-4', 'grid-cols-5'][choices.length] ?? 'grid-cols-2'
  if (longest <= 24) return 'sm:grid-cols-2'
  return ''
}

function ResultIcon({ correct }: { correct: boolean }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={`w-7 h-7 shrink-0 ${correct ? 'text-correct' : 'text-wrong'}`}
      fill="none"
      stroke="currentColor"
      strokeWidth="3.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {correct ? <path d="M5 12.5l4.5 4.5L19 7.5" /> : <path d="M7 7l10 10M17 7L7 17" />}
    </svg>
  )
}

/**
 * Multiple-choice answers as big lettered tap buttons. Tap (or press A-D) to pick, then Check.
 * Each button's accessible name comes from its visible content ("A: 3/4", with a screen-reader-only
 * colon), so voice control can target exactly what is on screen.
 */
export default function ChoiceAnswer({ choices, onSubmit, result }: Props) {
  const [selected, setSelected] = useState<number | null>(null)
  const groupRef = useRef<HTMLDivElement>(null)
  const locked = !!result
  const tiny = Math.max(...choices.map((c) => c.length)) <= 3
  const formatHint = brand.answerFormatHints['multiple-choice']

  // Keyboard: A-D picks a choice; Enter checks it (unless focus is on some other control).
  useEffect(() => {
    if (locked) return
    function onKey(e: KeyboardEvent) {
      if (e.metaKey || e.ctrlKey || e.altKey) return
      const t = e.target as HTMLElement | null
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable)) return
      const i = (CHOICE_LETTERS as readonly string[]).indexOf(e.key.toUpperCase())
      if (i >= 0 && i < choices.length) {
        e.preventDefault()
        setSelected(i)
        return
      }
      const onOtherControl = t && t !== document.body && !groupRef.current?.contains(t)
      if (e.key === 'Enter' && selected !== null && !onOtherControl) {
        e.preventDefault()
        onSubmit(choices[selected])
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [locked, choices, selected, onSubmit])

  function stateOf(choice: string, i: number): State {
    if (!result) return selected === i ? 'selected' : 'idle'
    if (choice === result.correctAnswer) return 'correct'
    if (choice === result.userAnswer) return 'wrong'
    return 'faded'
  }

  return (
    <div className="mt-4" ref={groupRef}>
      {!locked && formatHint && (
        <p id="choices-hint" className="text-sm text-ink-muted mb-2 ml-1">
          {formatHint}{' '}
          <span className="hidden sm:pointer-fine:inline">{brand.ui.choiceKeysTip(lettersPhrase(choices.length))}</span>
        </p>
      )}
      <div
        role="group"
        aria-label={brand.ui.choicesGroupLabel}
        aria-describedby={!locked && formatHint ? 'choices-hint' : undefined}
        className={`grid gap-3 ${gridClass(choices)}`}
      >
        {choices.map((choice, i) => {
          const state = stateOf(choice, i)
          const letter = choiceLetter(i)
          const letterOnly = isLetterOnly(choice, i)
          const showIcon = state === 'correct' || state === 'wrong'
          return (
            <button
              key={`${i}-${choice}`}
              type="button"
              disabled={locked}
              aria-pressed={locked ? undefined : state === 'selected'}
              onClick={() => setSelected(i)}
              className={`relative w-full min-h-14 rounded-2xl border-2 flex items-center gap-3 text-left transition-[background-color,border-color,transform,box-shadow,opacity] duration-100 ${
                tiny ? 'justify-center min-h-16 px-2 py-2' : 'px-3 py-2.5'
              } ${BUTTON[state]}`}
            >
              {letterOnly ? (
                <span className={`grid place-items-center w-11 h-11 rounded-xl font-display text-3xl leading-none ${BADGE[state]}`}>{letter}</span>
              ) : tiny ? (
                <>
                  <span className={`absolute top-1.5 left-1.5 grid place-items-center w-6 h-6 rounded-md font-display text-sm leading-none ${BADGE[state]}`}>
                    {letter}<span className="sr-only">:</span>
                  </span>
                  <span className="font-display text-4xl leading-none">{choice}</span>
                </>
              ) : (
                <>
                  <span className={`grid place-items-center w-10 h-10 shrink-0 rounded-xl font-display text-xl leading-none ${BADGE[state]}`}>
                    {letter}<span className="sr-only">:</span>
                  </span>
                  <span className="flex-1 min-w-0 text-lg sm:text-xl font-bold leading-snug text-pretty break-words">{choice}</span>
                </>
              )}
              {showIcon && (tiny || letterOnly ? (
                <span className="absolute top-1 right-1.5"><ResultIcon correct={state === 'correct'} /></span>
              ) : (
                <ResultIcon correct={state === 'correct'} />
              ))}
            </button>
          )
        })}
      </div>
      {!locked && (
        <div className="mt-4 flex sm:justify-end">
          <button
            type="button"
            onClick={() => selected !== null && onSubmit(choices[selected])}
            disabled={selected === null}
            className="btn-chunky w-full sm:w-auto min-h-14 px-10 rounded-2xl bg-brand-accent text-brand-on-accent font-display text-2xl hover:bg-brand-accent-hover disabled:opacity-50 disabled:shadow-none"
          >
            {brand.ui.submitLabel}
          </button>
        </div>
      )}
    </div>
  )
}
