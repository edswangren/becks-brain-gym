import { useState } from 'react'
import { Link } from 'react-router-dom'
import { coreSkills, CORE_STRAND_ID } from '../data/core-skills'
import { getStandardByCode } from '../data/teks-catalog'
import { getCurrentModule } from '../data/pacing'
import { hasTemplates } from '../templates/registry'
import { getAccuracy } from '../store/progress'
import { brand } from '../config/brand'
import { getStrandStyle } from '../config/strand-styles'
import { accuracyBadgeClass } from '../config/score-styles'
import Plate from './Plate'
import BackLink from './BackLink'

/** Grade 4 titles shown under a core skill ("Powers up: ..."). */
const POWERS_SHOWN = 3

/** The Core Strength station: Grade 3 foundation skills, with the ones that help the class's current module first. */
export default function CoreStation() {
  const [today] = useState(() => new Date())
  const style = getStrandStyle(CORE_STRAND_ID)
  const moduleTeks = new Set(getCurrentModule(today)?.teks ?? [])
  const helpsNow = (powers: string[]) => powers.some((c) => moduleTeks.has(c))
  // sort is stable: within each group, catalog order (the rebuild order) holds.
  const skills = [...coreSkills].sort((a, b) => Number(helpsNow(b.powers)) - Number(helpsNow(a.powers)))

  return (
    <div>
      <BackLink to="/">{brand.ui.allStrands}</BackLink>
      <div className="flex items-center gap-4 mt-2 mb-3">
        <Plate strandId={CORE_STRAND_ID} className="w-20 h-20" />
        <div className="min-w-0">
          <h1 className="text-4xl leading-none">{brand.core.station}</h1>
          <p className="text-ink-muted mt-1">{brand.core.stationSub}</p>
        </div>
      </div>
      <p className="mb-6 max-w-[50ch]">{brand.core.intro}</p>

      <ul className="grid gap-3">
        {skills.map((skill) => {
          const ready = hasTemplates(skill.code)
          const accuracy = getAccuracy(skill.code)
          const powers = skill.powers.slice(0, POWERS_SHOWN).map((c) => getStandardByCode(c)?.title ?? c)

          const inner = (
            <>
              <span className="flex-1 min-w-0">
                {helpsNow(skill.powers) && (
                  <span className="inline-block mb-1 rounded-full px-2 py-0.5 text-xs font-bold bg-brand-accent text-brand-on-accent">
                    {brand.core.badgeClassNow}
                  </span>
                )}
                <span className="block font-bold leading-snug">{skill.title}</span>
                <span className="block text-sm text-ink-muted mt-0.5">{skill.description}</span>
                <span className="block text-sm mt-1">
                  <span className={`font-bold ${style.text}`}>{brand.core.powers}</span>{' '}
                  <span className="text-ink-muted">{powers.join(', ')}</span>
                </span>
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
            <li key={skill.code}>
              {ready ? (
                <Link
                  to={`/practice/${skill.code}`}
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
