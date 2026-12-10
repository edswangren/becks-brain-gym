/**
 * Score color bands, shared by topic badges, the workout log and the end-of-set scoreboard.
 * Literal Tailwind class strings backed by tokens in src/index.css.
 */
export function accuracyBadgeClass(pct: number): string {
  return pct >= 80 ? 'bg-correct/15 text-correct'
    : pct >= 60 ? 'bg-brand-accent/40 text-brand-on-accent'
    : 'bg-wrong/15 text-wrong'
}

/** Text-only color for a score on a white/light surface (gold, never raw yellow). */
export function scoreTextClass(pct: number): string {
  return pct >= 80 ? 'text-correct' : pct >= 60 ? 'text-brand-accent-ink' : 'text-wrong'
}
