import { useId } from 'react'
import { brand } from '../config/brand'

interface Props {
  /** 'full' is the whole armadillo; 'head' crops to the face for small spots like the header. */
  variant?: 'full' | 'head'
  /** 'lift' curls the dumbbell once on mount; 'cheer' does a happy bob; 'still' never moves. */
  motion?: 'lift' | 'cheer' | 'still'
  className?: string
  /** Decorative by default (hidden from screen readers). Pass a label to make it meaningful. */
  title?: string
}

const LINE = 'var(--dillo-line)'
const SHELL = 'var(--dillo-shell)'
const BAND = 'var(--dillo-band)'
const SKIN = 'var(--dillo-skin)'
const BELLY = 'var(--dillo-belly)'
const CHEEK = 'var(--dillo-cheek)'

/**
 * Dillo: Beck's original cartoon armadillo gym buddy. Colors come from the --dillo-* tokens in index.css.
 * public/favicon.svg is a hand-copied head-only version; keep them roughly in sync.
 */
export default function Dillo({ variant = 'full', motion = 'still', className = '', title }: Props) {
  const clipId = useId()
  const viewBox = variant === 'head' ? '48 16 98 62' : '0 14 160 144'
  const a11y = title
    ? { role: 'img' as const, 'aria-label': title }
    : { 'aria-hidden': true as const }

  return (
    <svg viewBox={viewBox} className={className} {...a11y} focusable="false">
      <title>{title ?? brand.mascot.alt}</title>
      <defs>
        <clipPath id={clipId}>
          <ellipse cx="68" cy="104" rx="38" ry="42" />
        </clipPath>
      </defs>
      <g
        className={motion === 'cheer' ? 'dillo-cheer' : undefined}
        stroke={LINE}
        strokeWidth="3"
        strokeLinejoin="round"
        strokeLinecap="round"
      >
        {/* tail */}
        <path d="M40 124 Q18 130 8 148 Q24 140 44 138 Z" fill={SHELL} />
        <path d="M22 134 L27 140 M30 129 L34 136" fill="none" stroke={BAND} strokeWidth="2.5" />
        {/* banded shell */}
        <ellipse cx="68" cy="104" rx="38" ry="42" fill={SHELL} />
        <g clipPath={`url(#${clipId})`} fill="none" stroke={BAND} strokeWidth="5">
          <path d="M26 84 Q60 96 100 82" />
          <path d="M26 98 Q60 110 100 96" />
          <path d="M26 112 Q60 124 100 110" />
          <path d="M26 126 Q60 138 100 124" />
        </g>
        <ellipse cx="68" cy="104" rx="38" ry="42" fill="none" />
        {/* belly */}
        <path d="M90 70 Q110 86 108 112 Q106 136 88 144 Q80 120 82 96 Q84 80 90 70 Z" fill={BELLY} />
        {/* feet */}
        <ellipse cx="56" cy="147" rx="14" ry="7" fill={SKIN} />
        <ellipse cx="90" cy="147" rx="14" ry="7" fill={SKIN} />
        {/* ear */}
        <ellipse cx="76" cy="30" rx="7" ry="14" transform="rotate(-18 76 30)" fill={SKIN} />
        <ellipse cx="77" cy="31" rx="3" ry="8" transform="rotate(-18 77 31)" fill={CHEEK} stroke="none" />
        {/* head + snout */}
        <path
          d="M70 56 Q68 34 88 32 Q104 32 110 44 L136 52 Q142 56 136 62 L108 70 Q96 76 84 72 Q72 68 70 56 Z"
          fill={SKIN}
        />
        <path d="M72 46 Q76 32 90 32 Q104 33 108 44 Q92 40 72 46 Z" fill={SHELL} />
        {/* headband (school yellow) */}
        <path d="M71 50 Q90 40 110 46" fill="none" stroke={LINE} strokeWidth="11" />
        <path d="M71 50 Q90 40 110 46" fill="none" stroke="var(--brand-accent)" strokeWidth="7" />
        <path d="M71 50 Q60 46 54 38 Q62 50 52 54 Q64 56 72 53" fill="var(--brand-accent)" />
        {/* face */}
        <ellipse cx="138" cy="57" rx="4.5" ry="5" fill={LINE} />
        <ellipse cx="98" cy="55" rx="5.5" ry="6.5" fill="#fff" />
        <circle cx="100" cy="56" r="3.4" fill={LINE} stroke="none" />
        <circle cx="101.3" cy="54.4" r="1.2" fill="#fff" stroke="none" />
        <path d="M110 65 Q118 71 126 64" fill="none" strokeWidth="2.5" />
        <circle cx="106" cy="65" r="4" fill={CHEEK} stroke="none" opacity="0.8" />
        {/* arm + dumbbell (school yellow plates) */}
        {variant === 'full' && (
          <g className={motion === 'lift' ? 'dillo-lift' : undefined}>
            <path d="M90 102 Q106 116 122 106" fill="none" stroke={LINE} strokeWidth="12" />
            <path d="M90 102 Q106 116 122 106" fill="none" stroke={SKIN} strokeWidth="6" />
            <rect x="100" y="101" width="48" height="6" rx="3" fill="var(--dillo-bar)" />
            <rect x="97" y="88" width="10" height="32" rx="3" fill="var(--brand-accent)" />
            <rect x="140" y="88" width="10" height="32" rx="3" fill="var(--brand-accent)" />
            <circle cx="123" cy="104" r="7" fill={SKIN} />
          </g>
        )}
      </g>
    </svg>
  )
}
