import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { useEffect } from 'react'
import { brand } from '../config/brand'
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

const navItems = [
  { to: '/', label: brand.ui.navHome, icon: <DumbbellIcon />, end: true },
  { to: '/history', label: brand.ui.navHistory, icon: <ClipboardIcon />, end: false },
  { to: '/weak-spots', label: brand.ui.navWeakSpots, icon: <SpotIcon />, end: false },
]

export default function Layout() {
  const { pathname } = useLocation()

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
            <span className="font-display text-2xl leading-none tracking-wide">{brand.siteName}</span>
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
                {n.icon}
                {n.label}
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
        <ul className="grid grid-cols-3">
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
                    {n.icon}
                    {n.label}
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
