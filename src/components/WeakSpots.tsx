import { Link } from 'react-router-dom'
import { getWeakSpots } from '../store/weakspots'
import { getStandardByCode } from '../data/teks-catalog'
import { getCoreSkill, isCoreCode } from '../data/core-skills'
import { weakestCore } from '../data/next-step'
import { getTemplatesForTeks } from '../templates/registry'
import { getAccuracy } from '../store/progress'
import { brand } from '../config/brand'
import Mascot from './Mascot'

export default function WeakSpots() {
  const spots = getWeakSpots(10)

  return (
    <div>
      <h1 className="text-4xl mb-1">{brand.ui.weakSpotsTitle}</h1>
      <p className="text-ink-muted mb-5 max-w-[50ch]">{brand.ui.weakSpotsIntro}</p>

      {spots.length === 0 ? (
        <div className="text-center py-10">
          <Mascot className="w-32 mx-auto mb-4" />
          <p className="text-lg font-bold">{brand.ui.weakSpotsEmpty}</p>
          <p className="text-ink-muted mt-1">{brand.ui.weakSpotsEmptySub}</p>
        </div>
      ) : (
        <ul className="grid gap-3">
          {spots.map((s) => {
            const std = getStandardByCode(s.teksCode)
            const pct = Math.round(s.errorRate * 100)
            const core = isCoreCode(s.teksCode)
            // The weakest core skill under a Grade 4 move: the same pick as the finish screen's "Next move".
            const baseCode = core ? null : weakestCore(s.teksCode, (c, d) => getTemplatesForTeks(c, d).length > 0, getAccuracy)
            const base = baseCode ? getCoreSkill(baseCode) : undefined
            return (
              <li key={s.templateId} className="rounded-2xl border-2 border-brand-secondary/30 bg-surface-card p-3.5 sm:p-4 flex items-center gap-3">
                <span className="shrink-0 self-start mt-0.5 font-bold text-sm rounded-lg px-2 py-1 tabular-nums bg-brand-secondary text-brand-on-primary">
                  {core ? brand.core.chip : s.teksCode}
                </span>
                <div className="flex-1 min-w-0">
                  <p className="font-bold leading-snug">{std?.title}</p>
                  <div className="mt-1.5 flex items-center gap-2">
                    <div className="flex-1 max-w-40 h-2.5 rounded-full bg-surface-muted overflow-hidden" aria-hidden="true">
                      <div className="h-full rounded-full bg-brand-secondary" style={{ width: `${pct}%` }} />
                    </div>
                    <span className="text-sm text-ink-muted">{brand.ui.weakSpotsStats(s.errorCount, s.totalSeen)}</span>
                  </div>
                  {base && (
                    <Link
                      to={`/practice/${base.code}`}
                      className="mt-1 inline-flex items-center min-h-11 text-sm font-bold text-brand-primary underline underline-offset-4"
                    >
                      {brand.core.spotCore(base.title)}
                    </Link>
                  )}
                </div>
                <Link
                  to={`/practice/${s.teksCode}`}
                  className="btn-chunky shrink-0 min-h-11 px-4 inline-flex items-center rounded-xl bg-brand-secondary text-brand-on-primary font-bold hover:bg-brand-secondary-hover"
                >
                  {brand.ui.weakSpotsCta}
                </Link>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
