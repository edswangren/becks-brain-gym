import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { useEffect } from 'react'
import { brand } from '../config/brand'
import { getSessions } from '../store/sessions'
import { getSeenTrophies } from '../store/trophies'
import { earnedTrophyIds } from '../data/trophies'
import { hasLevel } from '../templates/registry'
import Mascot from './Mascot'

function DumbbellIcon() {
  return (
    <svg viewBox="0 0 24 24" className="w-6 h-6" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
      <path d="M6.5 12h11" />
      <rect x="3.5" y="7" width="3" height="10" rx="1" fill="currentColor" />
      <rect x="17.5" y="7" width="3" height="10" rx="1" fill="currentColor" />
      <path d="M2 10v4M22 10v4" />
    </svg>
  )
}

function ClipboardIcon() {
  return (
    <svg viewBox="0 0 24 24" className="w-6 h-6" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="5" y="4.5" width="14" height="17" rx="2" />
      <path d="M9 3h6v3H9z" fill="currentColor" />
      <path d="M8.5 11.5l1.5 1.5 3-3M8.5 17h7" />
    </svg>
  )
}

function SpotIcon() {
  return (
    <svg viewBox="0 0 24 24" className="w-6 h-6" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
      <circle cx="12" cy="12" r="8.5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="12" cy="12" r="1" fill="currentColor" />
    </svg>
  )
}

function TrophyNavIcon() {
  return (
    <svg viewBox="0 0 24 24" className="w-6 h-6" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M7 4h10v5a5 5 0 0 1-10 0z" fill="currentColor" fillOpacity="0.25" />
      <path d="M7 6H4.5c0 3 1.2 4.5 3.2 5M17 6h2.5c0 3-1.2 4.5-3.2 5M12 14v4M8 20.5h8" />
    </svg>
  )
}

const navItems = [
  { to: '/', label: brand.ui.navHome, icon: <DumbbellIcon />, end: true },
  { to: '/history', label: brand.ui.navHistory, short: brand.ui.navHistoryShort, icon: <ClipboardIcon />, end: false },
  { to: '/weak-spots', label: brand.ui.navWeakSpots, icon: <SpotIcon />, end: false },
  { to: '/trophies', label: brand.trophies.nav, icon: <TrophyNavIcon />, end: false },
]

/** Earned trophies Beck hasn't opened the Trophy Case to see yet. */
function unseenTrophies(): number {
  const seen = getSeenTrophies()
  let n = 0
  for (const id of earnedTrophyIds(getSessions(), hasLevel)) if (!seen.has(id)) n++
  return n
}

/** Gold dot on the Trophies tab when there is something new. */
function NewDot({ n }: { n: number }) {
  if (n === 0) return null
  return <span className="absolute -top-1 -right-2 w-3 h-3 rounded-full bg-brand-accent ring-2 ring-ink" aria-hidden="true" data-testid="trophy-dot" />
}

/** The same news for screen readers, read after the tab's label. */
function NewCount({ n }: { n: number }) {
  return n > 0 ? <span className="sr-only">{brand.trophies.navNew(n)}</span> : null
}

export default function Layout() {
  const { pathname } = useLocation()
  // Recomputed on every page change (Layout re-renders with the location), so a set's new trophies light the dot.
  // The Trophy Case marks them seen once it opens, so hide the dot there.
  const unseen = pathname === '/trophies' ? 0 : unseenTrophies()

  // Hash routing keeps scroll position between pages; start each page at the top.
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])

  return (
    <div className="min-h-screen flex flex-col">
      <header className="no-print on-primary bg-brand-primary text-brand-on-primary">
        <div className="max-w-3xl mx-auto w-full px-4 sm:px-6 h-16 flex items-center gap-4">
          <Link to="/" aria-label={brand.ui.homeLinkLabel} className="flex items-center gap-2.5 rounded-lg min-h-11 -ml-1 pl-1 pr-2">
            <span className="w-11 h-11 rounded-full bg-surface-card grid place-items-center shrink-0 overflow-hidden">
              <Mascot variant="head" className="w-10 h-10 translate-x-0.5" />
            </span>
            <span className="font-display text-2xl leading-none tracking-wide whitespace-nowrap">{brand.siteName}</span>
          </Link>
          <nav aria-label={brand.ui.navLabel} className="hidden md:flex ml-auto gap-1">
            {navItems.map((n) => (
              <NavLink
                key={n.to}
                to={n.to}
                end={n.end}
                className={({ isActive }) =>
                  `min-h-11 px-3 rounded-lg inline-flex items-center gap-2 font-bold transition-colors ${
                    isActive ? 'bg-ink/30 shadow-[inset_0_-3px_0_var(--brand-accent)]' : 'hover:bg-ink/20'
                  }`
                }
              >
                {/* Labels only: with icons, four tabs and the logo overflow the content-width bar. */}
                <span className="relative whitespace-nowrap">
                  {n.label}
                  {n.to === '/trophies' && <NewDot n={unseen} />}
                </span>
                {n.to === '/trophies' && <NewCount n={unseen} />}
              </NavLink>
            ))}
          </nav>
        </div>
      </header>

      <main className="flex-1 px-4 sm:px-6 pt-5 pb-10 max-w-3xl mx-auto w-full">
        <Outlet />
      </main>

      <footer className="no-print text-center text-sm text-ink-muted px-4 pb-28 md:pb-8">
        {brand.ui.footer}
      </footer>

      {/* Thumb-friendly tab bar on phones and small tablets */}
      <nav
        aria-label={brand.ui.navLabel}
        className="no-print md:hidden fixed bottom-0 inset-x-0 z-20 bg-surface-card border-t-2 border-surface-muted pb-[env(safe-area-inset-bottom)]"
      >
        <ul className="grid grid-cols-4">
          {navItems.map((n) => (
            <li key={n.to}>
              <NavLink
                to={n.to}
                end={n.end}
                className={({ isActive }) =>
                  `relative flex flex-col items-center justify-center gap-0.5 min-h-16 text-sm font-bold transition-colors ${
                    isActive ? 'text-brand-primary' : 'text-ink-muted hover:text-ink'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    {isActive && <span className="absolute top-0 inset-x-6 h-1 rounded-b-full bg-brand-accent" aria-hidden="true" />}
                    <span className="relative">
                      {n.icon}
                      {n.to === '/trophies' && <NewDot n={unseen} />}
                    </span>
                    <span className="leading-tight text-center">{n.short ?? n.label}</span>
                    {n.to === '/trophies' && <NewCount n={unseen} />}
                  </>
                )}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  )
}
