import { brand } from '../config/brand'

interface Props {
  /** 'full' is the whole hero; 'head' crops to the face for small spots like the header. */
  variant?: 'full' | 'head'
  /** 'lift' curls the dumbbell once on mount; 'cheer' does a happy bob; 'still' never moves. */
  motion?: 'lift' | 'cheer' | 'still'
  className?: string
  /** Decorative by default (hidden from screen readers). Pass a label to make it meaningful. */
  title?: string
}

const LINE = 'var(--mascot-line)'
const SKIN = 'var(--mascot-skin)'
const CHEEK = 'var(--mascot-cheek)'
const HAIR = 'var(--mascot-hair)'
const MASK = 'var(--mascot-mask)'
const SUIT = 'var(--mascot-suit)'
const SUIT_SHADE = 'var(--mascot-suit-shade)'
const CAPE = 'var(--mascot-cape)'
const CAPE_LINING = 'var(--mascot-cape-lining)'
const GEAR = 'var(--mascot-gear)'
const BOLT = 'var(--brand-accent)'

/**
 * Volt: Beck's original comic-book gym buddy, a kid hero for the River Place Titans.
 * Colors come from the --mascot-* tokens in index.css. public/favicon.svg is a hand-copied
 * head-only version with hardcoded colors; keep them roughly in sync.
 */
export default function Mascot({ variant = 'full', motion = 'still', className = '', title }: Props) {
  const viewBox = variant === 'head' ? '44 2 72 72' : '0 0 160 158'
  const a11y = title
    ? { role: 'img' as const, 'aria-label': title }
    : { 'aria-hidden': true as const }

  return (
    <svg viewBox={viewBox} className={className} {...a11y} focusable="false">
      <title>{title ?? brand.mascot.alt}</title>
      <g
        className={motion === 'cheer' ? 'mascot-cheer' : undefined}
        stroke={LINE}
        strokeWidth="3"
        strokeLinejoin="round"
        strokeLinecap="round"
      >
        {variant === 'full' && (
          <>
            {/* cape, flaring out behind */}
            <path d="M62 80 Q44 104 26 150 Q40 142 52 152 Q62 142 76 150 Q86 142 98 148 L98 80 Z" fill={CAPE} />
            <path d="M62 80 Q50 110 44 140 Q52 136 58 142" fill="none" stroke={CAPE_LINING} strokeWidth="3" />
            {/* legs + boots */}
            <rect x="63" y="124" width="14" height="22" rx="5" fill={SUIT} />
            <rect x="82" y="124" width="14" height="22" rx="5" fill={SUIT} />
            <path d="M60 138 H78 V148 Q78 154 72 154 H62 Q58 154 58 150 Z" fill={GEAR} />
            <path d="M81 138 H99 V150 Q99 154 95 154 H85 Q81 154 81 148 Z" fill={GEAR} />
            {/* torso */}
            <path d="M60 84 Q80 74 100 84 L101 120 Q101 132 80 132 Q59 132 59 120 Z" fill={SUIT} />
            <path d="M92 82 Q100 86 100 96 L100 120 Q100 130 88 131 Q95 110 92 82 Z" fill={SUIT_SHADE} stroke="none" />
            {/* belt */}
            <rect x="59" y="114" width="42" height="8" rx="2" fill={GEAR} />
            <rect x="75" y="113" width="10" height="10" rx="2" fill={BOLT} />
            {/* chest emblem: a shield with a bolt */}
            <path d="M70 90 H90 V98 Q90 106 80 110 Q70 106 70 98 Z" fill={GEAR} />
            <path d="M82 91 L75 101 H80 L77 108 L85 97 H80 Z" fill={BOLT} strokeWidth="1.5" />
            {/* arm on hip */}
            <path d="M62 88 Q46 98 54 112" fill="none" stroke={LINE} strokeWidth="12" />
            <path d="M62 88 Q46 98 54 112" fill="none" stroke={SUIT} strokeWidth="6" />
            <circle cx="56" cy="112" r="6.5" fill={GEAR} />
          </>
        )}
        {/* neck + head */}
        <rect x="74" y="68" width="12" height="10" rx="3" fill={SKIN} />
        <circle cx="80" cy="50" r="24" fill={SKIN} />
        {/* hair: dark spikes with a gold lightning-bolt cowlick */}
        <path d="M56 44 Q58 22 80 24 Q102 22 105 44 L100 37 L96 43 L90 34 L84 41 L77 33 L70 41 L64 35 L60 43 Z" fill={HAIR} />
        <path d="M76 28 L82 16 H77 L84 3 H92 L86 12 H91 L79 28 Z" fill={BOLT} />
        {/* domino mask, tails flying back */}
        <path d="M58 47 L46 41 L52 50 L44 54 L58 53" fill={MASK} />
        <path d="M57 46 Q80 39 103 46 Q105 58 94 59 Q85 59 80 53 Q75 59 66 59 Q55 58 57 46 Z" fill={MASK} />
        <ellipse cx="69" cy="51" rx="5" ry="4.6" fill="#fff" />
        <ellipse cx="91" cy="51" rx="5" ry="4.6" fill="#fff" />
        <circle cx="70.5" cy="51.5" r="2.6" fill={LINE} stroke="none" />
        <circle cx="92.5" cy="51.5" r="2.6" fill={LINE} stroke="none" />
        {/* grin + cheeks */}
        <path d="M71 64 Q80 71 89 64" fill="none" strokeWidth="2.5" />
        <circle cx="64" cy="63" r="3.5" fill={CHEEK} stroke="none" opacity="0.8" />
        <circle cx="96" cy="63" r="3.5" fill={CHEEK} stroke="none" opacity="0.8" />
        {/* arm + dumbbell (gold plates) */}
        {variant === 'full' && (
          <g className={motion === 'lift' ? 'mascot-lift' : undefined}>
            <path d="M98 88 Q114 104 124 92" fill="none" stroke={LINE} strokeWidth="12" />
            <path d="M98 88 Q114 104 124 92" fill="none" stroke={SUIT} strokeWidth="6" />
            <rect x="104" y="89" width="42" height="6" rx="3" fill="var(--mascot-bar)" />
            <rect x="101" y="76" width="10" height="32" rx="3" fill={BOLT} />
            <rect x="139" y="76" width="10" height="32" rx="3" fill={BOLT} />
            <circle cx="125" cy="92" r="7" fill={GEAR} />
          </g>
        )}
      </g>
    </svg>
  )
}
