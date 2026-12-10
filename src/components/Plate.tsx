import { getStrandStyle } from '../config/strand-styles'

interface Props {
  strandId: number
  className?: string
}

/** A bumper-plate disc in the station's color. Decorative. */
export default function Plate({ strandId, className = '' }: Props) {
  const style = getStrandStyle(strandId)
  return (
    <svg viewBox="0 0 64 64" className={`${style.fill} shrink-0 ${className}`} aria-hidden="true" focusable="false">
      <circle cx="32" cy="32" r="30" fill="currentColor" />
      <circle cx="32" cy="32" r="30" fill="none" stroke="var(--ink)" strokeOpacity="0.18" strokeWidth="3" />
      <circle cx="32" cy="32" r="21" fill="none" stroke="var(--surface-card)" strokeOpacity="0.35" strokeWidth="2" />
      <circle cx="32" cy="32" r="10" fill="var(--surface-muted)" stroke="var(--ink)" strokeOpacity="0.25" strokeWidth="2" />
      <circle cx="32" cy="32" r="4.5" fill="var(--surface)" stroke="var(--ink)" strokeOpacity="0.3" strokeWidth="1.5" />
      <path d="M14 22 A21 21 0 0 1 24 13" fill="none" stroke="var(--surface-card)" strokeOpacity="0.55" strokeWidth="3" strokeLinecap="round" />
    </svg>
  )
}
