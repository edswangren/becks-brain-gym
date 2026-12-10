/**
 * Tailwind class names per strand "station", backed by the --strand-N tokens in src/index.css.
 * Stations are colored like bumper plates: `plate` is the solid fill with readable text on it,
 * `text` is the text-safe shade for use on white.
 * Class names must be literal strings so Tailwind can detect them; change colors in index.css, not here.
 */
export interface StrandStyle {
  /** Text color, AA on white. */
  text: string
  /** Soft border in the station color. */
  border: string
  /** Solid fill for progress bars. */
  bar: string
  /** Solid plate fill plus the matching text color on top of it. */
  plate: string
  /** Faint tint for backgrounds. */
  tint: string
  /** currentColor = plate fill, for SVG art (e.g. the Plate component). */
  fill: string
}

const styles: Record<number, StrandStyle> = {
  // Core Strength (CORE_STRAND_ID): navy plate with school-yellow text, from existing tokens.
  0: { text: 'text-ink', border: 'border-ink/30', bar: 'bg-ink', plate: 'bg-brand-accent text-brand-on-accent', fill: 'text-ink', tint: 'bg-ink/5' },
  1: { text: 'text-strand-1-ink', border: 'border-strand-1/40', bar: 'bg-strand-1', plate: 'bg-strand-1 text-strand-1-on', fill: 'text-strand-1', tint: 'bg-strand-1/10' },
  2: { text: 'text-strand-2-ink', border: 'border-strand-2/40', bar: 'bg-strand-2', plate: 'bg-strand-2 text-strand-2-on', fill: 'text-strand-2', tint: 'bg-strand-2/10' },
  3: { text: 'text-strand-3-ink', border: 'border-strand-3/40', bar: 'bg-strand-3', plate: 'bg-strand-3 text-strand-3-on', fill: 'text-strand-3', tint: 'bg-strand-3/10' },
  4: { text: 'text-strand-4-ink', border: 'border-strand-4/60', bar: 'bg-strand-4', plate: 'bg-strand-4 text-strand-4-on', fill: 'text-strand-4', tint: 'bg-strand-4/15' },
  5: { text: 'text-strand-5-ink', border: 'border-strand-5/40', bar: 'bg-strand-5', plate: 'bg-strand-5 text-strand-5-on', fill: 'text-strand-5', tint: 'bg-strand-5/10' },
}

export function getStrandStyle(strandId: number): StrandStyle {
  return styles[strandId] ?? styles[1]
}
