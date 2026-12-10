import { useState } from 'react'
import { Link } from 'react-router-dom'
import { brand } from '../config/brand'
import { getStrandStyle } from '../config/strand-styles'
import { getStandardByCode, getStrandForCode } from '../data/teks-catalog'
import {
  fromIsoDate,
  getBreak,
  getCurrentModule,
  getNextModule,
  isBeforeSchoolYear,
  isModuleEndingSoon,
} from '../data/pacing'
import { hasTemplates } from '../templates/registry'
import { coreSkills, CORE_STRAND_ID } from '../data/core-skills'

/** Quick-start buttons shown before "Show N more". */
const QUICK_START_LIMIT = 3
/** Core skills shown under "Build your base". */
const CORE_LIMIT = 3

/** Core skills that power the most standards in this module, most first (stable: catalog order breaks ties). */
function coreForModule(teks: string[]) {
  const inModule = new Set(teks)
  const overlap = (powers: string[]) => powers.filter((c) => inModule.has(c)).length
  return coreSkills
    .filter((s) => overlap(s.powers) > 0 && hasTemplates(s.code))
    .sort((a, b) => overlap(b.powers) - overlap(a.powers))
    .slice(0, CORE_LIMIT)
}

function Chevron() {
  return (
    <svg viewBox="0 0 24 24" className="w-5 h-5 text-ink-muted group-hover:text-ink shrink-0" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M9 5l7 7-7 7" />
    </svg>
  )
}

/** Landing card: the module Beck's class is on now (per the district calendar), with quick starts. */
export default function ClassNowCard({ today }: { today: Date }) {
  const [expanded, setExpanded] = useState(false)
  const current = getCurrentModule(today)
  if (!current) return null

  const next = getNextModule(today)
  const brk = getBreak(today)
  const eyebrow = isBeforeSchoolYear(today)
    ? brand.pacing.eyebrowBeforeYear
    : brk
      ? brand.pacing.eyebrowBreak[brk.id]
      : brand.pacing.eyebrow
  const endingSoon = !brk && isModuleEndingSoon(today)

  const ready = current.teks.filter(hasTemplates)
  // Never hide just one button behind a "Show 1 more" toggle.
  const collapsible = ready.length > QUICK_START_LIMIT + 1
  const shown = expanded || !collapsible ? ready : ready.slice(0, QUICK_START_LIMIT)
  const hidden = ready.length - shown.length
  const core = coreForModule(current.teks)
  const coreStyle = getStrandStyle(CORE_STRAND_ID)

  return (
    <section aria-labelledby="class-now-title" className="mb-8 rounded-2xl border-2 border-surface-muted bg-surface-card p-4 sm:p-5">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <p className="rounded-full bg-brand-accent px-3 py-0.5 text-xs font-bold uppercase tracking-wide text-brand-on-accent">
          {eyebrow}
        </p>
        <p className="text-xs font-bold text-ink-muted">
          {current.review ? brand.pacing.reviewLabel : brand.pacing.moduleLabel(current.id)}
          {endingSoon && <span className="text-brand-accent-ink"> · {brand.pacing.wrappingUp}</span>}
        </p>
      </div>

      <h2 id="class-now-title" className="mt-2 text-3xl leading-tight">{current.kidTitle}</h2>
      <p className="mt-1 text-ink-muted">{brand.pacing.moduleBlurbs[current.id]}</p>

      {ready.length > 0 && (
        <>
          <p className="mt-4 mb-2 text-sm font-bold">{brand.pacing.quickStartLabel}</p>
          <ul id="class-now-list" className="grid gap-2 sm:grid-cols-2">
            {shown.map((code) => {
              const std = getStandardByCode(code)
              const style = getStrandStyle(getStrandForCode(code)?.id ?? 1)
              return (
                <li key={code}>
                  <Link
                    to={`/practice/${code}`}
                    className="group flex items-center gap-3 h-full min-h-12 rounded-xl border-2 border-surface-muted bg-surface px-3 py-2 transition-[border-color,transform] duration-150 hover:border-ink/25 active:scale-[0.98]"
                  >
                    <span className={`shrink-0 rounded-lg px-2 py-0.5 text-sm font-bold tabular-nums ${style.plate}`}>{code}</span>
                    <span className="flex-1 min-w-0 font-bold leading-snug">{std?.title ?? code}</span>
                    <Chevron />
                  </Link>
                </li>
              )
            })}
          </ul>
          {collapsible && (
            <button
              type="button"
              aria-expanded={expanded}
              aria-controls="class-now-list"
              onClick={() => setExpanded((e) => !e)}
              className="mt-1 -ml-2 inline-flex min-h-11 items-center rounded-lg px-2 font-bold text-brand-primary hover:bg-brand-primary/10"
            >
              {expanded ? brand.pacing.showFewer : brand.pacing.showMore(hidden)}
            </button>
          )}
        </>
      )}

      {core.length > 0 && (
        <>
          <p className="mt-3 mb-2 text-sm font-bold">{brand.core.classNowLabel}</p>
          <ul className="flex flex-wrap gap-2">
            {core.map((s) => (
              <li key={s.code}>
                <Link
                  to={`/practice/${s.code}`}
                  className="inline-flex items-center gap-2 min-h-11 rounded-full border-2 border-surface-muted bg-surface pl-1.5 pr-3.5 font-bold transition-[border-color,transform] duration-150 hover:border-ink/25 active:scale-[0.98]"
                >
                  <span className={`rounded-full px-2 py-0.5 text-xs ${coreStyle.plate}`}>{brand.core.chip}</span>
                  {s.title}
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}

      <div className="mt-3 flex flex-wrap items-end justify-between gap-x-4 gap-y-1 border-t-2 border-surface-muted pt-3">
        {next ? (
          <p className="text-sm">
            <span className="font-bold text-ink-muted">{brand.pacing.upNext}</span>{' '}
            <span className="font-bold">{next.kidTitle}</span>{' '}
            <span className="text-ink-muted">{brand.pacing.startsAround(fromIsoDate(next.start))}</span>
          </p>
        ) : (
          <span />
        )}
        <p className="text-xs text-ink-muted">{brand.pacing.footnote}</p>
      </div>
    </section>
  )
}
