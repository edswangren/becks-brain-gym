/**
 * Small helpers shared by the TEKS 4.3 (fractions) and 4.9 (data) templates:
 * random picks, fraction formatting, and lettered multiple-choice builders.
 */
import { gcd, randInt } from './math'

export function pick<T>(arr: readonly T[]): T {
  if (arr.length === 0) throw new RangeError('pick: empty array')
  return arr[Math.floor(Math.random() * arr.length)]
}

export function shuffle<T>(arr: readonly T[]): T[] {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = randInt(0, i)
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

export function coin(): boolean {
  return Math.random() < 0.5
}

/** Fraction in simplest form as [num, den]. */
export function simplify(num: number, den: number): [number, number] {
  const g = gcd(num, den) || 1
  return [num / g, den / g]
}

/**
 * Format num/den. Default keeps the fraction as written ("7/4", "6/8").
 * `mixed: true` writes values above 1 as a mixed number ("1 3/4"), whole values as "2", zero as "0".
 */
export function fmtFrac(num: number, den: number, opts: { mixed?: boolean } = {}): string {
  if (!Number.isInteger(num) || !Number.isInteger(den) || den <= 0 || num < 0) {
    throw new RangeError(`fmtFrac: bad fraction ${num}/${den}`)
  }
  if (!opts.mixed) return `${num}/${den}`
  if (num === 0) return '0'
  const whole = Math.floor(num / den)
  const rest = num % den
  if (rest === 0) return String(whole)
  return whole === 0 ? `${rest}/${den}` : `${whole} ${rest}/${den}`
}

/** "7/4 (or 1 3/4)" when the value is above 1, otherwise just the fraction. */
export function fmtBoth(num: number, den: number): string {
  const f = fmtFrac(num, den)
  const m = fmtFrac(num, den, { mixed: true })
  return f === m ? f : `${f} (or ${m})`
}

/** "1/5 + 1/5 + 1/5" */
export function unitSum(count: number, den: number): string {
  return Array.from({ length: count }, () => `1/${den}`).join(' + ')
}

/** Labels for figure panels that are the answer choices (dot plots A-D, points A-D). */
export const LETTERS = ['A', 'B', 'C', 'D', 'E']

export interface Choices {
  /** Options in display order. */
  options: string[]
  /** Letter of the correct option (only meaningful when the figure labels panels A, B, C, ...). */
  letter: string
  /** Index of the correct option in `options`. */
  index: number
}

/**
 * Shuffle the correct option in with distractors. Throws if any two options are identical,
 * so a template bug that would put the right answer in twice surfaces in tests.
 */
export function makeChoices(correct: string, distractors: string[]): Choices {
  const all = [correct, ...distractors]
  if (new Set(all).size !== all.length) throw new RangeError(`makeChoices: duplicate options ${JSON.stringify(all)}`)
  if (all.length > LETTERS.length) throw new RangeError('makeChoices: too many options')
  const options = shuffle(all)
  const index = options.indexOf(correct)
  return { options, letter: LETTERS[index], index }
}

export const NAMES = [
  'Beck', 'Maya', 'Lucas', 'Ava', 'Diego', 'Zoe', 'Mateo', 'Harper', 'Jayden', 'Sofia',
  'Eli', 'Nora', 'Liam', 'Aisha', 'Carlos', 'Emma', 'Noah', 'Priya', 'Owen', 'Lily',
] as const

/** `n` different kid names (Beck shows up about as often as anyone else). */
export function pickNames(n: number): string[] {
  return shuffle(NAMES).slice(0, n)
}

/** Distinct random integers in [min, max]. */
export function distinctInts(count: number, min: number, max: number): number[] {
  if (max - min + 1 < count) throw new RangeError('distinctInts: range too small')
  const out = new Set<number>()
  while (out.size < count) out.add(randInt(min, max))
  return [...out]
}
