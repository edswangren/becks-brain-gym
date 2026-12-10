import { Link } from 'react-router-dom'
import { coreSkills, CORE_STRAND_ID } from '../data/core-skills'
import { getAllProgress } from '../store/progress'
import { brand } from '../config/brand'
import { getStrandStyle } from '../config/strand-styles'
import Plate from './Plate'

/** Landing card for the Core Strength station, shown above the Grade 4 stations. */
export default function CoreStationCard() {
  const progress = getAllProgress()
  const style = getStrandStyle(CORE_STRAND_ID)
  const total = coreSkills.length
  const practiced = coreSkills.filter((s) => progress[s.code]?.attempted > 0).length
  const pct = total > 0 ? (practiced / total) * 100 : 0

  return (
    <Link
      to="/core"
      className="group mb-3 flex items-center gap-4 rounded-2xl border-2 border-ink/30 bg-surface-card p-4 transition-[border-color,transform] duration-150 hover:border-ink/50 active:scale-[0.98]"
    >
      <Plate strandId={CORE_STRAND_ID} className="w-14 h-14 sm:w-16 sm:h-16" />
      <div className="flex-1 min-w-0">
        <h3 className="text-xl leading-tight">{brand.core.station}</h3>
        <p className="text-sm text-ink-muted">{brand.core.stationSub}</p>
        <div className="mt-2">
          <div className="h-2.5 rounded-full bg-surface-muted overflow-hidden" aria-hidden="true">
            <div className={`h-full rounded-full ${style.bar}`} style={{ width: `${pct}%` }} />
          </div>
          <p className="mt-1 text-xs font-bold text-ink-muted">{brand.ui.topicCount(practiced, total)}</p>
        </div>
      </div>
      <svg viewBox="0 0 24 24" className="w-6 h-6 text-ink-muted group-hover:text-ink shrink-0" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M9 5l7 7-7 7" />
      </svg>
    </Link>
  )
}
