import { useState, type FormEvent } from 'react'
import type { AnswerFormat } from '../templates/types'
import { brand } from '../config/brand'

interface Props {
  onSubmit: (answer: string) => void
  disabled?: boolean
  answerFormat?: AnswerFormat
}

export default function AnswerInput({ onSubmit, disabled, answerFormat }: Props) {
  const [value, setValue] = useState('')
  const formatHint = answerFormat ? brand.answerFormatHints[answerFormat] : undefined

  const isMoney = answerFormat === 'money'
  // Number pad for plain numbers; fractions, mixed numbers, and expressions need "/", spaces, and symbols.
  const numericPad = answerFormat === 'integer' || answerFormat === 'decimal' || isMoney

  function handleSubmit(e: FormEvent) {
    e.preventDefault()
    const trimmed = value.trim()
    if (trimmed && !disabled) {
      // The "$" is printed in the box, so add it to what we echo back ("You said $12.50").
      onSubmit(isMoney && !trimmed.includes('$') ? `$${trimmed}` : trimmed)
      setValue('')
    }
  }

  return (
    <div className="mt-4">
      {formatHint && (
        <p id="answer-hint" className="text-sm text-ink-muted mb-1.5 ml-1">{formatHint}</p>
      )}
      <form onSubmit={handleSubmit} className="flex gap-2 sm:gap-3 items-stretch">
        <div className="relative min-w-0 flex-1 flex">
          {isMoney && (
            <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-2xl font-bold text-ink-muted" aria-hidden="true">$</span>
          )}
          <input
            type="text"
            inputMode={numericPad ? 'decimal' : 'text'}
            enterKeyHint="go"
            autoComplete="off"
            autoCorrect="off"
            spellCheck={false}
            value={value}
            onChange={(e) => setValue(e.target.value)}
            disabled={disabled}
            placeholder={brand.ui.answerPlaceholder}
            aria-label={brand.ui.answerAriaLabel}
            aria-describedby={formatHint ? 'answer-hint' : undefined}
            autoFocus
            className={`min-w-0 flex-1 min-h-14 bg-surface-card border-2 border-surface-muted rounded-2xl pr-4 ${isMoney ? 'pl-9' : 'pl-4'} text-2xl font-bold text-ink placeholder:font-normal placeholder:text-ink-muted/70 focus:outline-none focus-visible:outline-none focus:border-brand-primary focus:ring-4 focus:ring-brand-primary/25 disabled:opacity-40`}
          />
        </div>
        <button
          type="submit"
          disabled={disabled || !value.trim()}
          className="btn-chunky min-h-14 px-6 rounded-2xl bg-brand-accent text-brand-on-accent font-display text-2xl hover:bg-brand-accent-hover disabled:opacity-50 disabled:shadow-none"
        >
          {brand.ui.submitLabel}
        </button>
      </form>
    </div>
  )
}
