import { useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { getStrand } from '../data/teks-catalog'
import { hasTemplates } from '../templates/registry'
import { getAccuracy } from '../store/progress'
import { brand } from '../config/brand'
import { getStrandStyle } from '../config/strand-styles'
import Plate from './Plate'
import BackLink from './BackLink'
import { accuracyBadgeClass } from '../config/score-styles'
import { getPacingStatus, type PacingStatus } from '../data/pacing'

/** Only "now" and "next" get a badge; done/later stay quiet to keep the list uncluttered. */
const pacingBadges: Partial<Record<PacingStatus, { label: string; className: string }>> = {
  now: { label: brand.pacing.badgeNow, className: 'bg-brand-accent text-brand-on-accent' },
  next: { label: brand.pacing.badgeNext, className: 'bg-brand-primary/10 text-brand-primary' },
}

export default function TopicList() {
  const { strandId } = useParams()
  const strand = getStrand(Number(strandId))
  const [today] = useState(() => new Date())

  if (!strand) {
    return (
      <div className="text-center py-12">
        <p className="text-ink-muted mb-4">{brand.ui.strandNotFound}</p>
        <BackLink to="/">{brand.ui.allStrands}</BackLink>
      </div>
    )
  }

  const style = getStrandStyle(strand.id)
  const station = brand.stations[strand.id] ?? strand.name

  return (
    <div>
      <BackLink to="/">{brand.ui.allStrands}</BackLink>
      <div className="flex items-center gap-4 mt-2 mb-6">
        <Plate strandId={strand.id} className="w-20 h-20" />
        <div className="min-w-0">
          <h1 className="text-4xl leading-none">{station}</h1>
          <p className="text-ink-muted mt-1">
            {strand.name}, {brand.ui.teksLabel} {strand.teks.join(', ')}
          </p>
        </div>
      </div>

      {strand.standards.length === 0 && (
        <div className="rounded-2xl border-2 border-dashed border-surface-muted p-8 text-center text-ink-muted">
          {brand.ui.comingSoon}
        </div>
      )}

      <ul className="grid gap-3">
        {strand.standards.map((std) => {
          const ready = hasTemplates(std.code)
          const accuracy = getAccuracy(std.code)
          const badge = pacingBadges[getPacingStatus(std.code, today)]

          const inner = (
            <>
              <span className={`shrink-0 self-start mt-0.5 font-bold text-sm rounded-lg px-2 py-1 tabular-nums ${ready ? style.plate : 'bg-surface-muted text-ink-muted'}`}>
                {std.code}
              </span>
              <span className="flex-1 min-w-0">
                {(std.readiness || badge) && (
                  <span className="flex flex-wrap gap-1.5 mb-1">
                    {std.readiness && (
                      <span className="rounded-full px-2 py-0.5 text-xs font-bold bg-ink text-white">
                        <span aria-hidden="true">{brand.core.bigLift}</span>
                        <span className="sr-only">{brand.core.bigLiftLabel}</span>
                      </span>
                    )}
                    {badge && (
                      <span className={`rounded-full px-2 py-0.5 text-xs font-bold ${badge.className}`}>{badge.label}</span>
                    )}
                  </span>
                )}
                <span className="block font-bold leading-snug">{std.title}</span>
                <span className="block text-sm text-ink-muted mt-0.5 line-clamp-2">{std.description}</span>
              </span>
              <span className="flex flex-col items-end gap-1.5 shrink-0">
                {accuracy !== null && (
                  <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${accuracyBadgeClass(accuracy)}`}>
                    {accuracy}%
                  </span>
                )}
                {ready ? (
                  <span className="btn-chunky bg-brand-primary text-brand-on-primary font-bold px-4 min-h-11 inline-flex items-center rounded-xl group-hover:bg-brand-primary-hover">
                    {brand.ui.topicGo}
                  </span>
                ) : (
                  <span className="text-sm text-ink-muted italic px-1">{brand.ui.topicSoon}</span>
                )}
              </span>
            </>
          )

          const baseClass = 'flex items-center gap-3 rounded-2xl border-2 p-3.5 sm:p-4'

          return (
            <li key={std.code}>
              {ready ? (
                <Link
                  to={`/practice/${std.code}`}
                  className={`${baseClass} group border-surface-muted bg-surface-card transition-[border-color,transform] duration-150 hover:border-ink/25 active:scale-[0.98]`}
                >
                  {inner}
                </Link>
              ) : (
                <div className={`${baseClass} border-dashed border-surface-muted bg-surface`}>{inner}</div>
              )}
            </li>
          )
        })}
      </ul>
    </div>
  )
}
