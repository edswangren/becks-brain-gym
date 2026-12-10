import { useState } from 'react'
import { Link } from 'react-router-dom'
import { strands, getStandardByCode } from '../data/teks-catalog'
import { hasTemplates, hasLevel } from '../templates/registry'
import { getAllProgress } from '../store/progress'
import { getSessions, type Session } from '../store/sessions'
import { brand, pick } from '../config/brand'
import { getStrandStyle } from '../config/strand-styles'
import Mascot from './Mascot'
import Plate from './Plate'
import ClassNowCard from './ClassNowCard'
import CoreStationCard from './CoreStationCard'
import { earnedTrophyIds } from '../data/trophies'

/** Consecutive days (ending today or yesterday) with at least one finished set. */
function dayStreak(sessions: Session[]): number {
  const days = new Set(sessions.map((s) => new Date(s.date).toDateString()))
  const d = new Date()
  if (!days.has(d.toDateString())) d.setDate(d.getDate() - 1)
  let n = 0
  while (days.has(d.toDateString())) {
    n++
    d.setDate(d.getDate() - 1)
  }
  return n
}

export default function Landing() {
  const progress = getAllProgress()
  const sessions = getSessions()
  const [greeting] = useState(() => pick(brand.greetings))
  const [today] = useState(() => new Date())
  const streak = dayStreak(sessions)
  const last = sessions.at(-1)
  const trophies = earnedTrophyIds(sessions, hasLevel).size

  return (
    <div>
      <section className="on-primary relative bg-brand-primary text-brand-on-primary rounded-3xl px-5 pt-6 pb-5 sm:px-8 sm:pt-8 mb-5 overflow-hidden">
        {/* gold floor stripe the mascot stands on */}
        <div className="absolute inset-x-0 bottom-0 h-3 bg-brand-accent" aria-hidden="true" />
        {/* comic-book halftone dots behind the hero */}
        <div className="halftone absolute inset-y-0 right-0 w-3/4" aria-hidden="true" />
        <div className="relative grid grid-cols-[1fr_auto] gap-x-3 sm:items-end">
          <h1 className="col-start-1 row-start-1 self-center text-[2rem] leading-[1.05] sm:text-5xl text-balance">{greeting}</h1>
          <Mascot
            motion="lift"
            className="col-start-2 row-start-1 w-28 -mr-2 self-end sm:row-span-2 sm:w-48 sm:-mb-2"
          />
          <div className="col-span-2 sm:col-span-1 sm:row-start-2 pb-4">
            <p className="mt-3 text-base sm:text-lg text-brand-on-primary/90 max-w-[34ch]">{brand.tagline}</p>
            {sessions.length > 0 && (
              <ul className="mt-4 flex flex-wrap gap-2 text-sm font-bold">
                <li className="rounded-full bg-ink/30 px-3 py-1">{brand.ui.heroWorkouts(sessions.length)}</li>
                {streak > 0 && <li className="rounded-full bg-ink/30 px-3 py-1">{brand.ui.heroStreak(streak)}</li>}
                {trophies > 0 && (
                  <li>
                    <Link
                      to="/trophies"
                      className="inline-flex items-center min-h-11 -my-2 rounded-full bg-ink/30 px-3 underline-offset-4 hover:underline"
                    >
                      {brand.trophies.heroChip(trophies)}
                    </Link>
                  </li>
                )}
              </ul>
            )}
            {last && hasTemplates(last.teksCode) && (
              <Link
                to={`/practice/${last.teksCode}?d=${last.difficulty}`}
                className="btn-chunky mt-5 flex sm:inline-flex items-center justify-center gap-2 min-h-12 px-5 rounded-xl bg-brand-accent text-brand-on-accent font-bold text-lg hover:bg-brand-accent-hover"
              >
                {brand.ui.heroContinue} {getStandardByCode(last.teksCode)?.title ?? last.teksCode}
              </Link>
            )}
          </div>
        </div>
      </section>

      <ClassNowCard today={today} />

      <h2 className="text-2xl mb-3">{brand.ui.stationsTitle}</h2>
      <CoreStationCard />
      <ul className="grid gap-3 sm:grid-cols-2">
        {strands.map((s) => {
          const style = getStrandStyle(s.id)
          const ready = s.standards.filter((st) => hasTemplates(st.code))
          const practiced = s.standards.filter((st) => progress[st.code]?.attempted > 0)
          const total = s.standards.length
          const pct = total > 0 ? (practiced.length / total) * 100 : 0
          const station = brand.stations[s.id] ?? s.name

          return (
            <li key={s.id} className={s.id === 5 ? 'sm:col-span-2' : undefined}>
              <Link
                to={`/strand/${s.id}`}
                className="group flex items-center gap-4 h-full rounded-2xl border-2 border-surface-muted bg-surface-card p-4 transition-[border-color,transform] duration-150 hover:border-ink/25 active:scale-[0.98]"
              >
                <Plate strandId={s.id} className="w-14 h-14 sm:w-16 sm:h-16" />
                <div className="flex-1 min-w-0">
                  <h3 className="text-xl leading-tight">{station}</h3>
                  <p className="text-sm text-ink-muted">
                    {s.name}, {brand.ui.teksLabel} {s.teks[0]}{s.teks.length > 1 ? `–${s.teks.at(-1)}` : ''}
                  </p>
                  {total > 0 && ready.length > 0 ? (
                    <div className="mt-2">
                      <div className="h-2.5 rounded-full bg-surface-muted overflow-hidden" aria-hidden="true">
                        <div className={`h-full rounded-full ${style.bar}`} style={{ width: `${pct}%` }} />
                      </div>
                      <p className="mt-1 text-xs font-bold text-ink-muted">
                        {brand.ui.topicCount(practiced.length, total)}
                      </p>
                    </div>
                  ) : (
                    <p className="mt-1 text-xs text-ink-muted italic">{brand.ui.stationSoon}</p>
                  )}
                </div>
                <svg viewBox="0 0 24 24" className="w-6 h-6 text-ink-muted group-hover:text-ink shrink-0" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M9 5l7 7-7 7" />
                </svg>
              </Link>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
