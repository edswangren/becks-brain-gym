/**
 * Small helpers shared by the TEKS 4.4 / 4.5 templates: random picks, number formatting,
 * kid names, and multiple-choice assembly.
 */
import { randInt } from './math'
import type { GeneratedProblem } from '../templates/types'

export function pick<T>(items: readonly T[]): T {
  return items[randInt(0, items.length - 1)]
}

export function shuffle<T>(items: readonly T[]): T[] {
  const a = [...items]
  for (let i = a.length - 1; i > 0; i--) {
    const j = randInt(0, i)
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

/** Whole number with thousands commas: 12345 -> "12,345". */
export function fmt(n: number): string {
  return n.toLocaleString('en-US')
}

/** Value stored in hundredths, shown with `places` decimal places: (347, 2) -> "3.47"; (1250, 1) -> "12.5". */
export function fmtHundredths(hundredths: number, places: 0 | 1 | 2 = 2): string {
  return (hundredths / 100).toLocaleString('en-US', { minimumFractionDigits: places, maximumFractionDigits: places })
}

/** Fewest decimal places (0..2) needed to show a value stored in hundredths exactly. */
export function placesNeeded(hundredths: number): 0 | 1 | 2 {
  if (hundredths % 100 === 0) return 0
  if (hundredths % 10 === 0) return 1
  return 2
}

/** Exact display of a hundredths value with no trailing zeros: 350 -> "3.5", 300 -> "3". */
export function fmtExact(hundredths: number): string {
  return fmtHundredths(hundredths, placesNeeded(hundredths))
}

export function fmtMoney(cents: number): string {
  return `$${fmtHundredths(cents, 2)}`
}

const KIDS = ['Beck', 'Mia', 'Leo', 'Ava', 'Diego', 'Zoe', 'Mateo', 'Lily', 'Jalen', 'Sofia', 'Eli', 'Priya', 'Noah', 'Camila', 'Owen', 'Maya']

/** `n` different kid names. Beck shows up often since the app is his. */
export function kids(n: number): string[] {
  const pool = shuffle(KIDS)
  if (Math.random() < 0.3) {
    pool.splice(pool.indexOf('Beck'), 1)
    pool.unshift('Beck')
  }
  return pool.slice(0, n)
}

export function kid(): string {
  return kids(1)[0]
}

const squash = (s: string) => s.replace(/\s+/g, '').toLowerCase()

/** True when all values are different (after squashing whitespace and case). */
export function allDistinct(values: (string | number)[]): boolean {
  const keys = values.map((v) => squash(String(v)))
  return new Set(keys).size === keys.length
}

/**
 * Build a multiple-choice GeneratedProblem: options go in `choices` (shuffled), and `correctAnswer`
 * is the correct option's text. Throws if any two options match, so the correct answer can never
 * appear twice. `alsoAccept` lists other typed forms of the correct option (e.g. "3000" for "3,000").
 */
export function mcProblem(
  questionText: string,
  correct: string,
  distractors: string[],
  extra: { hint: string; checkWork: string; figureSvg?: string; alsoAccept?: string[] },
): GeneratedProblem {
  const options = [correct, ...distractors]
  if (options.length < 2 || options.length > 5) throw new RangeError('mcProblem: need 2..5 options')
  if (!allDistinct(options)) throw new RangeError(`mcProblem: duplicate options ${JSON.stringify(options)}`)
  const wrongKeys = distractors.map(squash)
  const acceptable = (extra.alsoAccept ?? []).filter((a) => !wrongKeys.includes(squash(a)) && squash(a) !== squash(correct))
  return {
    questionText,
    correctAnswer: correct,
    acceptableAnswers: acceptable.length ? acceptable : undefined,
    answerFormat: 'multiple-choice',
    choices: shuffle(options),
    hint: extra.hint,
    checkWork: extra.checkWork,
    figureSvg: extra.figureSvg,
  }
}

/** Retry a generator until it returns a value (not undefined). Guards against rare bad random draws. */
export function retry<T>(gen: () => T | undefined, tries = 200): T {
  for (let i = 0; i < tries; i++) {
    const v = gen()
    if (v !== undefined) return v
  }
  throw new Error('retry: generator kept failing')
}
