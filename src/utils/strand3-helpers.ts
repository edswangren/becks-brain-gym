/**
 * Shared helpers for the Geometry & Measurement templates (TEKS 4.6, 4.7, 4.8):
 * random picks, multiple-choice formatting, polygon property math, and number formatting.
 */
import { randInt } from './math'
import type { AnswerFormat, Difficulty, GeneratedProblem, ProblemTemplate } from '../templates/types'

export type ProblemParts = Omit<GeneratedProblem, 'answerFormat'>

/** Strand 3 template; answerFormat is stamped onto every generated problem so the two always match. */
export function makeTemplate(id: string, teksCode: string, title: string, difficulty: Difficulty, answerFormat: AnswerFormat, gen: () => ProblemParts): ProblemTemplate {
  return { id, teksCode, strand: 3, title, difficulty, answerFormat, generate: () => ({ ...gen(), answerFormat }) }
}

export function pick<T>(arr: readonly T[]): T {
  if (arr.length === 0) throw new RangeError('pick: empty array')
  return arr[Math.floor(Math.random() * arr.length)]
}

export function shuffle<T>(arr: readonly T[]): T[] {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

/** n distinct random items from arr. */
export function sample<T>(arr: readonly T[], n: number): T[] {
  if (n > arr.length) throw new RangeError(`sample: need ${n} items, only ${arr.length}`)
  return shuffle(arr).slice(0, n)
}

/** Random multiple of `step` in [min, max] (min and max should be multiples of step). */
export function randStep(min: number, max: number, step: number): number {
  return randInt(Math.ceil(min / step), Math.floor(max / step)) * step
}

export const KID_NAMES = ['Beck', 'Ana', 'Mateo', 'Priya', 'Jayden', 'Sofia', 'Eli', 'Zoe', 'Diego', 'Kai', 'Lena', 'Marcus', 'Ivy', 'Omar'] as const

/** 1234567 -> "1,234,567" */
export function fmtNum(n: number): string {
  const [whole, frac] = String(n).split('.')
  const w = whole.replace(/\B(?=(\d{3})+(?!\d))/g, ',')
  return frac ? `${w}.${frac}` : w
}

/** Cents -> "$12.05" */
export function fmtMoney(cents: number): string {
  if (!Number.isInteger(cents)) throw new RangeError(`fmtMoney: cents must be an integer (got ${cents})`)
  const sign = cents < 0 ? '-' : ''
  const abs = Math.abs(cents)
  return `${sign}$${fmtNum(Math.floor(abs / 100))}.${String(abs % 100).padStart(2, '0')}`
}

export function plural(n: number, one: string, many = `${one}s`): string {
  return `${n} ${n === 1 ? one : many}`
}

// ---------------------------------------------------------------------------
// Multiple choice (rendered as tap buttons from `choices`)
// ---------------------------------------------------------------------------

const LETTERS = ['A', 'B', 'C', 'D', 'E']

const squash = (s: string) => s.trim().replace(/[−–]/g, '-').replace(/\s+/g, '').toLowerCase()

export interface ChoiceProblemParts {
  questionText: string
  correctAnswer: string
  choices: string[]
}

/**
 * Multiple choice for the tap-button UI: the stem stays in questionText, shuffled options go in
 * `choices`, correctAnswer is the correct option's exact text. Throws if any two options match
 * (ignoring case and spaces), so the correct answer can never appear twice.
 */
export function multipleChoice(stem: string, correct: string, distractors: readonly string[]): ChoiceProblemParts {
  const options = shuffle([correct, ...distractors])
  if (options.length < 2 || options.length > LETTERS.length) throw new RangeError(`multipleChoice: need 2..${LETTERS.length} options`)
  const keys = options.map(squash)
  if (new Set(keys).size !== keys.length) throw new RangeError(`multipleChoice: duplicate options ${JSON.stringify(options)}`)
  return { questionText: stem, correctAnswer: correct, choices: options }
}

/** For figures with lettered panels (A–D): the choices are the panel letters. */
export function panelChoice(stem: string, correctLetter: string, panelCount = 4): ChoiceProblemParts {
  const letters = LETTERS.slice(0, panelCount)
  if (!letters.includes(correctLetter)) throw new RangeError(`panelChoice: bad letter ${correctLetter}`)
  return { questionText: stem, correctAnswer: correctLetter, choices: letters }
}

/**
 * Wrong numeric answers: takes candidates in order, dropping duplicates, the correct value, and
 * anything failing `valid`. Throws if fewer than n remain (template bug).
 */
export function pickDistractors(correct: number, candidates: readonly number[], n: number, valid: (x: number) => boolean = () => true): number[] {
  const out: number[] = []
  for (const c of candidates) {
    if (c === correct || out.includes(c) || !valid(c)) continue
    out.push(c)
    if (out.length === n) return out
  }
  throw new RangeError(`pickDistractors: only ${out.length} of ${n} distractors for ${correct}`)
}

// ---------------------------------------------------------------------------
// Polygon properties (exact integer math on grid coordinates)
// ---------------------------------------------------------------------------

export type Pt = readonly [number, number]

export interface PolygonProps {
  sides: number
  /** Pairs of sides that are parallel. */
  parallelPairs: number
  rightAngles: number
  acuteAngles: number
  obtuseAngles: number
  /** Index pairs [i, j] of sides (side i goes from vertex i to i+1). */
  parallelSidePairs: [number, number][]
  perpendicularSidePairs: [number, number][]
}

function sideVec(pts: readonly Pt[], i: number): [number, number] {
  const a = pts[i]
  const b = pts[(i + 1) % pts.length]
  return [b[0] - a[0], b[1] - a[1]]
}

/** Properties of a convex polygon. Uses exact dot/cross products, so pass integer coordinates. */
export function polygonProps(pts: readonly Pt[]): PolygonProps {
  const n = pts.length
  if (n < 3) throw new RangeError('polygonProps: need at least 3 points')
  let rightAngles = 0
  let acuteAngles = 0
  let obtuseAngles = 0
  for (let i = 0; i < n; i++) {
    const p = pts[i]
    const prev = pts[(i - 1 + n) % n]
    const next = pts[(i + 1) % n]
    const dot = (prev[0] - p[0]) * (next[0] - p[0]) + (prev[1] - p[1]) * (next[1] - p[1])
    if (dot === 0) rightAngles++
    else if (dot > 0) acuteAngles++
    else obtuseAngles++
  }
  const parallelSidePairs: [number, number][] = []
  const perpendicularSidePairs: [number, number][] = []
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      const [ax, ay] = sideVec(pts, i)
      const [bx, by] = sideVec(pts, j)
      if (ax * by - ay * bx === 0) parallelSidePairs.push([i, j])
      if (ax * bx + ay * by === 0) perpendicularSidePairs.push([i, j])
    }
  }
  return { sides: n, parallelPairs: parallelSidePairs.length, rightAngles, acuteAngles, obtuseAngles, parallelSidePairs, perpendicularSidePairs }
}

/** Interior angles in degrees (convex polygon). */
export function polygonAngles(pts: readonly Pt[]): number[] {
  const n = pts.length
  return pts.map((p, i) => {
    const prev = pts[(i - 1 + n) % n]
    const next = pts[(i + 1) % n]
    const a1 = Math.atan2(prev[1] - p[1], prev[0] - p[0])
    const a2 = Math.atan2(next[1] - p[1], next[0] - p[0])
    let d = Math.abs(a1 - a2) * (180 / Math.PI)
    if (d > 180) d = 360 - d
    return d
  })
}
