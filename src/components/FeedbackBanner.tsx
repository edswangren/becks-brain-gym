import { useState, type CSSProperties } from 'react'
import katex from 'katex'
import 'katex/dist/katex.min.css'
import { brand, pick } from '../config/brand'

interface Props {
  correct: boolean
  correctAnswer: string
  userAnswer: string
  onNext: () => void
  /** True on the last rep of the set: the button finishes the set. */
  isLast?: boolean
  checkWork?: string
  checkWorkLatex?: string
}

const SPARK_ANGLES = [0, 45, 90, 135, 180, 225, 270, 315]

export default function FeedbackBanner({ correct, correctAnswer, userAnswer, onNext, isLast, checkWork, checkWorkLatex }: Props) {
  const [message] = useState(() => pick(correct ? brand.correctMessages : brand.wrongMessages))
  const checkHtml = checkWorkLatex
    ? katex.renderToString(checkWorkLatex, { throwOnError: false, displayMode: false })
    : null

  return (
    <div
      className={`anim-pop-in mt-4 rounded-3xl border-2 overflow-hidden ${
        correct ? 'bg-surface-card border-correct' : 'bg-surface-card border-wrong/60'
      }`}
    >
      <div className="flex flex-col sm:flex-row sm:items-center gap-4 p-4 sm:p-5">
        <div className="flex items-center gap-3 flex-1 min-w-0" role="status">
          <span
            className={`relative grid place-items-center w-12 h-12 rounded-full shrink-0 text-brand-on-primary ${
              correct ? 'bg-correct' : 'bg-wrong'
            }`}
            aria-hidden="true"
          >
            {correct && (
              <span className="sparks">
                {SPARK_ANGLES.map((a) => (
                  <span key={a} style={{ '--a': `${a}deg` } as CSSProperties} />
                ))}
              </span>
            )}
            <svg viewBox="0 0 24 24" className="w-7 h-7" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round">
              {correct ? <path d="M5 12.5l4.5 4.5L19 7.5" /> : <path d="M18.5 9A7 7 0 1 0 19 14M19 4.5V9h-4.5" />}
            </svg>
          </span>
          <div className="min-w-0">
            <p className={`font-display text-2xl leading-tight ${correct ? 'text-correct' : 'text-wrong'}`}>{message}</p>
            {!correct && (
              <p className="mt-1 text-ink">
                <span className="text-ink-muted">{brand.ui.youSaid}</span> <strong>{userAnswer}</strong>.{' '}
                <span className="text-ink-muted">{brand.ui.answerWas}</span> <strong>{correctAnswer}</strong>
              </p>
            )}
          </div>
        </div>
        <button
          type="button"
          onClick={onNext}
          autoFocus
          className="btn-chunky shrink-0 min-h-12 px-6 rounded-2xl bg-brand-primary text-brand-on-primary font-bold text-lg hover:bg-brand-primary-hover"
        >
          {isLast ? brand.ui.finishLabel : brand.ui.nextLabel}
        </button>
      </div>
      {(checkWork || checkHtml) && (
        <div className="border-t-2 border-surface-muted px-4 sm:px-5 py-3 bg-surface">
          <p className="text-sm font-bold text-ink mb-1">{brand.ui.checkWorkTitle}</p>
          {checkHtml ? (
            <div className="text-ink-muted" dangerouslySetInnerHTML={{ __html: checkHtml }} />
          ) : (
            <p className="text-ink-muted">{checkWork}</p>
          )}
        </div>
      )}
    </div>
  )
}
