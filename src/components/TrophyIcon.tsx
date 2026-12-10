import type { Tier, Trophy } from '../data/trophies'
import { getStrandStyle } from '../config/strand-styles'

/** Literal classes so Tailwind sees them. */
const TIER_FILL: Record<Tier, string> = {
  bronze: 'text-medal-bronze',
  silver: 'text-medal-silver',
  gold: 'text-brand-accent',
}

interface Props {
  trophy: Trophy
  earned: boolean
  className?: string
}

const OUTLINE = { stroke: 'var(--ink)', strokeWidth: 2.5, strokeLinejoin: 'round' as const }
/** Not-yet trophies are gray silhouettes with a dashed edge, so they differ by shape as well as color. */
const LOCKED = { fill: 'var(--surface-muted)', stroke: 'var(--ink-muted)', strokeWidth: 2, strokeDasharray: '4 3', strokeLinejoin: 'round' as const }

function Medal({ earned }: { earned: boolean }) {
  const body = earned ? { fill: 'currentColor', ...OUTLINE } : LOCKED
  return (
    <>
      <path d="M20 4h10l6 18h-10zM44 4H34l-6 18h10z" {...(earned ? { fill: 'var(--brand-primary)', ...OUTLINE } : LOCKED)} />
      <circle cx="32" cy="40" r="19" {...body} />
      {earned && (
        <>
          <circle cx="32" cy="40" r="13" fill="none" stroke="var(--ink)" strokeOpacity="0.25" strokeWidth="2" />
          <path d="M32 30l3 6.2 6.8.9-5 4.7 1.3 6.7L32 45.3l-6.1 3.2 1.3-6.7-5-4.7 6.8-.9z" fill="var(--surface-card)" stroke="var(--ink)" strokeWidth="1.5" strokeLinejoin="round" />
        </>
      )}
    </>
  )
}

function CoreBadge({ earned }: { earned: boolean }) {
  return (
    <>
      <path d="M32 5l23 13v28L32 59 9 46V18z" {...(earned ? { fill: 'var(--brand-primary)', ...OUTLINE } : LOCKED)} />
      {earned && <path d="M35 14L22 35h9l-3 15 14-22h-9z" fill="var(--brand-accent)" stroke="var(--ink)" strokeWidth="1.5" strokeLinejoin="round" />}
    </>
  )
}

function Cup({ earned, band }: { earned: boolean; band?: boolean }) {
  const body = earned ? { fill: 'var(--brand-accent)', ...OUTLINE } : LOCKED
  return (
    <>
      <path d="M18 10c-8 0-11 4-11 9 0 7 6 11 13 12M46 10c8 0 11 4 11 9 0 7-6 11-13 12" fill="none" stroke={earned ? 'var(--ink)' : 'var(--ink-muted)'} strokeWidth="3" strokeLinecap="round" strokeDasharray={earned ? undefined : '4 3'} />
      <path d="M16 7h32v12c0 11-7 19-16 19S16 30 16 19z" {...body} />
      <path d="M28 38h8v8h-8z" {...body} />
      <path d="M19 46h26v10H19z" {...(earned ? { fill: 'var(--brand-primary)', ...OUTLINE } : LOCKED)} />
      {earned && band && <path d="M16.6 15h30.8v6H16.6z" fill="currentColor" stroke="var(--ink)" strokeWidth="1.5" />}
      {earned && !band && <path d="M32 13l2.4 4.9 5.4.8-3.9 3.8.9 5.3L32 25.3l-4.8 2.5.9-5.3-3.9-3.8 5.4-.8z" fill="var(--surface-card)" stroke="var(--ink)" strokeWidth="1.3" strokeLinejoin="round" />}
    </>
  )
}

/** Decorative art for a trophy; the name and state are given in text next to it. */
export default function TrophyIcon({ trophy, earned, className = '' }: Props) {
  const color = trophy.kind === 'medal' ? TIER_FILL[trophy.tier] : trophy.kind === 'champion' ? getStrandStyle(trophy.strandId).fill : ''
  return (
    <svg viewBox="0 0 64 64" className={`shrink-0 ${color} ${className}`} aria-hidden="true" focusable="false">
      {trophy.kind === 'medal' && <Medal earned={earned} />}
      {trophy.kind === 'core' && <CoreBadge earned={earned} />}
      {trophy.kind === 'effort' && <Cup earned={earned} />}
      {trophy.kind === 'champion' && <Cup earned={earned} band />}
    </svg>
  )
}
