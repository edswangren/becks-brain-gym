import { useState } from 'react'
import katex from 'katex'
import 'katex/dist/katex.min.css'
import ProblemFigure from './ProblemFigure'
import { brand } from '../config/brand'

interface Props {
  questionText: string
  questionLatex?: string
  figureSvg?: string
  hint?: string
  /** Called the first time the hint is opened. Remount (key) per problem to hide the hint again. */
  onHintShown?: () => void
}

export default function ProblemDisplay({ questionText, questionLatex, figureSvg, hint, onHintShown }: Props) {
  const [showHint, setShowHint] = useState(false)
  const html = questionLatex
    ? katex.renderToString(questionLatex, { throwOnError: false, displayMode: true })
    : null

  function revealHint() {
    setShowHint(true)
    onHintShown?.()
  }

  return (
    <div className="bg-surface-card rounded-3xl border-2 border-surface-muted px-5 py-6 sm:p-8">
      {html ? (
        <div className="text-2xl text-ink overflow-x-auto" dangerouslySetInnerHTML={{ __html: html }} />
      ) : (
        <p className="text-2xl sm:text-[1.75rem] leading-snug font-bold text-ink text-pretty">{questionText}</p>
      )}
      <ProblemFigure svg={figureSvg} className="text-ink" />
      {hint && (
        <div className="mt-4" aria-live="polite">
          {showHint ? (
            <div className="anim-pop-in rounded-2xl border-2 border-brand-secondary/30 bg-brand-secondary/5 px-4 py-3">
              <p className="text-sm font-bold text-brand-secondary">{brand.ui.hintTitle}</p>
              <p className="text-ink mt-0.5 text-pretty">{hint}</p>
            </div>
          ) : (
            <button
              type="button"
              onClick={revealHint}
              className="min-h-11 pl-3 pr-4 rounded-full border-2 border-brand-secondary/40 text-brand-secondary font-bold inline-flex items-center gap-2 hover:bg-brand-secondary/5 hover:border-brand-secondary"
            >
              <svg viewBox="0 0 24 24" className="w-5 h-5 shrink-0" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.6 10.8c.7.5 1.1 1.3 1.1 2.2h5c0-.9.4-1.7 1.1-2.2A6 6 0 0 0 12 3z" />
              </svg>
              {brand.ui.hintButton}
            </button>
          )}
        </div>
      )}
    </div>
  )
}
