import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { getSessions } from '../store/sessions'
import { getSeenTrophies, markTrophiesSeen } from '../store/trophies'
import { allTrophies, earnedTrophyIds, TIERS, TIER_LEVEL, type Trophy } from '../data/trophies'
import { strands, getStandardByCode } from '../data/teks-catalog'
import { CORE_STRAND_ID, coreSkills } from '../data/core-skills'
import { hasLevel } from '../templates/registry'
import { brand } from '../config/brand'
import { getStrandStyle } from '../config/strand-styles'
import TrophyIcon from './TrophyIcon'
import Plate from './Plate'
import { stationName, trophyClue, trophyName } from './trophy-text'

function NewTag() {
  return (
    <span className="anim-pop-in inline-block rounded-full bg-brand-accent text-brand-on-accent text-sm font-bold px-2 py-0.5">
      {brand.trophies.newTag}
    </span>
  )
}

/** One code's row in a station: its chip, title, and medal (or core badge) slots. Links to the next level to win. */
interface ShelfRow {
  code: string
  trophies: Trophy[]
}

export default function TrophyCase() {
  const all = useMemo(() => allTrophies(hasLevel), [])
  const [earned] = useState(() => earnedTrophyIds(getSessions(), hasLevel))
  // Read before marking: what shows "New!" this visit.
  const [fresh] = useState(() => {
    const seen = getSeenTrophies()
    return new Set([...earned].filter((id) => !seen.has(id)))
  })
  useEffect(() => markTrophiesSeen(earned), [earned])

  const T = brand.trophies
  const bigWins = all.filter((t) => t.kind === 'effort' || t.kind === 'champion')

  // Shelves: Core Strength first (as on the landing page), then the five stations.
  const shelves = [
    {
      strandId: CORE_STRAND_ID,
      rows: coreSkills
        .map((c): ShelfRow => ({ code: c.code, trophies: all.filter((t) => t.kind === 'core' && t.code === c.code) }))
        .filter((r) => r.trophies.length > 0),
    },
    ...strands.map((s) => ({
      strandId: s.id,
      rows: s.standards
        .map((st): ShelfRow => ({ code: st.code, trophies: all.filter((t) => t.kind === 'medal' && t.code === st.code) }))
        .filter((r) => r.trophies.length > 0),
    })),
  ].filter((s) => s.rows.length > 0)

  const pct = all.length > 0 ? (earned.size / all.length) * 100 : 0

  return (
    <div>
      <section className="on-primary relative bg-brand-primary text-brand-on-primary rounded-3xl px-5 pt-6 pb-7 sm:px-8 mb-6 overflow-hidden">
        <div className="absolute inset-x-0 bottom-0 h-3 bg-brand-accent" aria-hidden="true" />
        <div className="halftone absolute inset-y-0 right-0 w-3/4" aria-hidden="true" />
        <div className="relative flex items-center gap-4">
          <div className="flex-1 min-w-0">
            <h1 className="text-4xl sm:text-5xl">{T.title}</h1>
            <p className="mt-1 text-base text-brand-on-primary/90">{T.intro}</p>
            <p className="mt-3 font-bold text-lg">{T.count(earned.size, all.length)}</p>
            <div className="mt-1.5 h-3 rounded-full bg-ink/30 overflow-hidden max-w-80" aria-hidden="true">
              <div className="h-full rounded-full bg-brand-accent" style={{ width: `${pct}%` }} />
            </div>
          </div>
          <TrophyIcon trophy={{ id: '', kind: 'effort', effort: 'first-set' }} earned className="w-20 sm:w-28" />
        </div>
      </section>

      <h2 className="text-2xl mb-3">{T.bigWinsTitle}</h2>
      <ul className="grid grid-cols-2 sm:grid-cols-3 gap-3 mb-8">
        {bigWins.map((t) => {
          const got = earned.has(t.id)
          return (
            <li
              key={t.id}
              className={`relative rounded-2xl border-2 bg-surface-card p-3 flex flex-col items-center text-center ${got ? 'border-brand-accent' : 'border-surface-muted'}`}
            >
              {fresh.has(t.id) && <span className="absolute top-2 right-2"><NewTag /></span>}
              <TrophyIcon trophy={t} earned={got} className={`w-14 h-14 ${t.kind === 'champion' ? 'sm:w-16 sm:h-16' : ''}`} />
              <p className={`mt-1 font-bold leading-tight ${got ? '' : 'text-ink-muted'}`}>{trophyName(t)}</p>
              <p className="mt-1 text-sm text-ink-muted leading-snug">{trophyClue(t)}</p>
              <span className="sr-only">{got ? T.earned : T.notYet}</span>
            </li>
          )
        })}
      </ul>

      <h2 className="text-2xl">{T.medalsTitle}</h2>
      <p className="text-ink-muted mb-2">{T.medalsIntro}</p>
      <ul className="flex flex-wrap gap-x-4 gap-y-1 mb-4 text-sm font-bold">
        {TIERS.map((tier) => (
          <li key={tier} className="flex items-center gap-1.5">
            <TrophyIcon trophy={{ id: '', kind: 'medal', code: '', tier }} earned className="w-8 h-8" />
            {T.tierNames[tier]}: {T.tierRule(brand.difficultyLabels[TIER_LEVEL[tier]])}
          </li>
        ))}
        <li className="flex items-center gap-1.5">
          <TrophyIcon trophy={{ id: '', kind: 'core', code: '' }} earned className="w-8 h-8" />
          {T.coreBadge}: {T.coreBadgeRule}
        </li>
      </ul>

      <div className="grid gap-3">
        {shelves.map((shelf) => {
          const ids = shelf.rows.flatMap((r) => r.trophies.map((t) => t.id))
          const got = ids.filter((id) => earned.has(id)).length
          const hasFresh = ids.some((id) => fresh.has(id))
          const isCore = shelf.strandId === CORE_STRAND_ID
          const style = getStrandStyle(shelf.strandId)
          return (
            <details key={shelf.strandId} open={hasFresh} className="group rounded-2xl border-2 border-surface-muted bg-surface-card">
              <summary className="flex items-center gap-3 min-h-16 px-3 sm:px-4 cursor-pointer list-none [&::-webkit-details-marker]:hidden rounded-2xl">
                <Plate strandId={shelf.strandId} className="w-11 h-11" />
                <span className="flex-1 min-w-0">
                  <span className="block font-display text-xl leading-tight">{stationName(shelf.strandId)}</span>
                  <span className="block text-sm text-ink-muted font-bold">{T.stationCount(got, ids.length)}</span>
                </span>
                {hasFresh && <NewTag />}
                <svg viewBox="0 0 24 24" className="w-6 h-6 text-ink-muted transition-transform group-open:rotate-90 shrink-0" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M9 5l7 7-7 7" />
                </svg>
              </summary>
              <ul className="px-2 pb-2 sm:px-3 sm:pb-3 grid gap-1">
                {shelf.rows.map((row) => {
                  const std = getStandardByCode(row.code)
                  const next = row.trophies.find((t) => !earned.has(t.id)) ?? row.trophies.at(-1)!
                  const level = next.kind === 'medal' ? TIER_LEVEL[next.tier] : 'easy'
                  const rowFresh = row.trophies.some((t) => fresh.has(t.id))
                  return (
                    <li key={row.code}>
                      <Link
                        to={`/practice/${row.code}?d=${level}`}
                        className="flex items-center gap-2.5 min-h-14 rounded-xl px-2 py-1.5 hover:bg-surface"
                      >
                        <span className={`shrink-0 font-bold text-sm rounded-lg px-2 py-1 tabular-nums ${style.plate}`}>
                          {isCore ? brand.core.chip : row.code}
                        </span>
                        <span className="flex-1 min-w-0 font-bold leading-snug">
                          {std?.title}
                          {rowFresh && <span className="ml-2 align-middle"><NewTag /></span>}
                        </span>
                        <span className="flex shrink-0 -space-x-1">
                          {row.trophies.map((t) => {
                            const has = earned.has(t.id)
                            return (
                              <span key={t.id}>
                                <TrophyIcon trophy={t} earned={has} className="w-9 h-9" />
                                <span className="sr-only">
                                  {t.kind === 'medal' ? T.tierNames[t.tier] : T.coreBadge}: {has ? T.earned : T.notYet}
                                </span>
                              </span>
                            )
                          })}
                        </span>
                      </Link>
                    </li>
                  )
                })}
              </ul>
            </details>
          )
        })}
      </div>
    </div>
  )
}
