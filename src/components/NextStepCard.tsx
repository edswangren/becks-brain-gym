import { Link } from 'react-router-dom'
import { brand } from '../config/brand'
import { getStandardByCode } from '../data/teks-catalog'
import type { NextStep } from '../data/next-step'

/** End-of-set suggestion: up or down a level, back to a core skill, or on to the move a core skill powers. */
export default function NextStepCard({ step, teksCode }: { step: NextStep; teksCode: string }) {
  const c = brand.core
  const title = (code: string) => getStandardByCode(code)?.title ?? code
  const { to, label, sub } =
    step.kind === 'level'
      ? {
          to: `/practice/${teksCode}?d=${step.difficulty}`,
          label: step.direction === 'up' ? c.nextUp(brand.difficultyLabels[step.difficulty]) : c.nextDown(brand.difficultyLabels[step.difficulty]),
          sub: step.direction === 'up' ? c.nextUpSub : c.nextDownSub,
        }
      : step.kind === 'core'
        ? { to: `/practice/${step.code}`, label: c.nextCore(title(step.code)), sub: c.nextCoreSub }
        : { to: `/practice/${step.code}`, label: c.nextApply(title(step.code)), sub: c.nextApplySub }

  return (
    <div className="mt-5 text-left">
      <p className="text-sm font-bold text-ink-muted mb-1.5">{c.nextTitle}</p>
      <Link
        to={to}
        className="group flex items-center gap-3 min-h-12 rounded-2xl border-2 border-brand-primary/40 bg-brand-primary/5 px-4 py-3 transition-[border-color,transform] duration-150 hover:border-brand-primary active:scale-[0.98]"
      >
        <span className="flex-1 min-w-0">
          <span className="block font-bold text-lg leading-snug text-brand-primary">{label}</span>
          <span className="block text-sm text-ink-muted">{sub}</span>
        </span>
        <svg viewBox="0 0 24 24" className="w-6 h-6 text-brand-primary shrink-0" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="M9 5l7 7-7 7" />
        </svg>
      </Link>
    </div>
  )
}
