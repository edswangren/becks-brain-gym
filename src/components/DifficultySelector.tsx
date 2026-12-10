import type { Difficulty } from '../templates/types'
import { brand } from '../config/brand'

interface Props {
  value: Difficulty
  onChange: (d: Difficulty) => void
  /** Levels to offer (default all three). Core skills have Warm-Up and Workout only. */
  levels?: readonly Difficulty[]
}

/** How many plates are on the bar for each level. */
const levels: { key: Difficulty; plates: number }[] = [
  { key: 'easy', plates: 1 },
  { key: 'medium', plates: 2 },
  { key: 'hard', plates: 3 },
]

function PlatesIcon({ count }: { count: number }) {
  return (
    <svg viewBox="0 0 20 16" className="w-5 h-4 shrink-0" aria-hidden="true">
      {[0, 1, 2].map((i) => (
        <rect
          key={i}
          x={2 + i * 6}
          y={4 - i * 2}
          width="4"
          height={8 + i * 4}
          rx="1.2"
          fill="currentColor"
          opacity={i < count ? 1 : 0.25}
        />
      ))}
    </svg>
  )
}

export default function DifficultySelector({ value, onChange, levels: only }: Props) {
  const shown = only ? levels.filter((l) => only.includes(l.key)) : levels
  return (
    <div
      role="group"
      aria-label={brand.ui.difficultyGroupLabel}
      className={`grid ${shown.length === 2 ? 'grid-cols-2' : 'grid-cols-3'} gap-1 p-1 rounded-2xl bg-surface-muted w-full sm:w-auto`}
    >
      {shown.map((l) => {
        const active = value === l.key
        return (
          <button
            key={l.key}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(l.key)}
            className={`min-h-11 px-3 rounded-xl inline-flex items-center justify-center gap-1.5 text-sm font-bold whitespace-nowrap transition-colors ${
              active
                ? 'bg-brand-primary text-brand-on-primary shadow-[0_2px_0_rgb(14_36_64/0.3)]'
                : 'text-ink-muted hover:text-ink hover:bg-surface-card/60'
            }`}
          >
            <PlatesIcon count={l.plates} />
            {brand.difficultyLabels[l.key]}
          </button>
        )
      })}
    </div>
  )
}
