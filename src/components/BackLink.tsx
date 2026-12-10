import { Link } from 'react-router-dom'
import type { ReactNode } from 'react'

/** "Back" link with a chevron and a 44px tap target. */
export default function BackLink({ to, children }: { to: string; children: ReactNode }) {
  return (
    <Link
      to={to}
      className="inline-flex items-center gap-1 min-h-11 -ml-2 px-2 rounded-lg font-bold text-brand-primary hover:bg-brand-primary/10"
    >
      <svg viewBox="0 0 24 24" className="w-5 h-5" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M15 5l-7 7 7 7" />
      </svg>
      {children}
    </Link>
  )
}
