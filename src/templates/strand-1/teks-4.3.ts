import type { AnswerFormat, Difficulty, GeneratedProblem, ProblemTemplate } from '../types'
import { randInt, randIntExcluding } from '../../utils/math'
import {
  coin, distinctInts, fmtBoth, fmtFrac, makeChoices, pick, pickNames, shuffle, unitSum,
  type Choices,
} from '../../utils/fraction-helpers'
import { areaModel, circleModels, fractionNumberLine, fractionStrips, stripsForFraction } from '../../utils/svg-fractions'
import { numberLine } from '../../utils/svg'

// TEKS 4.3 — Number and operations: fractions (strand 1)
// 4.3A unit fractions · 4.3B decompose · 4.3C equivalent · 4.3D compare (readiness)
// 4.3E add/subtract like denominators (readiness) · 4.3F benchmarks · 4.3G number lines

// ---------------------------------------------------------------------------
// Shared bits
// ---------------------------------------------------------------------------

type Frac = { n: number; d: number }

const val = (f: Frac) => f.n / f.d
/** Show a fraction; values above 1 as mixed numbers when `mixed` is set. */
const show = (f: Frac, mixed = false) => fmtFrac(f.n, f.d, { mixed })
/** -1, 0, 1 by exact cross-multiplication. */
const cmp = (a: Frac, b: Frac) => Math.sign(a.n * b.d - b.n * a.d)
const SYMBOL: Record<number, string> = { [-1]: '<', 0: '=', 1: '>' }

const UNIT_NAME: Record<number, [string, string]> = {
  2: ['half', 'halves'], 3: ['third', 'thirds'], 4: ['fourth', 'fourths'], 5: ['fifth', 'fifths'],
  6: ['sixth', 'sixths'], 8: ['eighth', 'eighths'], 10: ['tenth', 'tenths'], 12: ['twelfth', 'twelfths'],
  100: ['hundredth', 'hundredths'],
}
const unitPlural = (d: number) => UNIT_NAME[d][1]
/** "1 eighth", "3 eighths" */
const countUnits = (n: number, d: number) => `${n} ${UNIT_NAME[d][n === 1 ? 0 : 1]}`

/** Area-model grid shape for each denominator. */
const GRID: Record<number, [number, number]> = { 2: [1, 2], 3: [1, 3], 4: [2, 2], 5: [1, 5], 6: [2, 3], 8: [2, 4], 10: [2, 5], 12: [3, 4] }

/** A random visual model of n/d: fraction bars, circles, or an area model (each whole drawn separately). */
function modelFigure(n: number, d: number, kind?: 'bar' | 'circle' | 'area'): string {
  const wholes = Math.max(1, Math.ceil(n / d))
  const kinds: ('bar' | 'circle' | 'area')[] = ['bar']
  if (d >= 2 && d <= 12 && wholes <= 3) kinds.push('circle')
  if (GRID[d] && wholes <= 3) kinds.push('area')
  const k = kind && kinds.includes(kind) ? kind : pick(kinds)
  const label = `Fraction model: ${wholes} whole${wholes > 1 ? 's' : ''}, each cut into ${d} equal parts, some parts shaded` // no count: it is often the answer
  if (k === 'circle') return circleModels({ parts: d, shaded: n, count: wholes, ariaLabel: label })
  if (k === 'area') {
    const [rows, cols] = GRID[d]
    return areaModel({ rows, cols, shaded: n, wholes, ariaLabel: label })
  }
  return fractionStrips({ strips: stripsForFraction(n, d), ariaLabel: label })
}

/** Multiple choice: shuffled option texts go in `choices`; the answer is the correct option's text. */
function mc(question: string, choices: Choices, hint: string, checkWork: string, figure?: string): GeneratedProblem {
  return {
    questionText: question, choices: choices.options, correctAnswer: choices.options[choices.index],
    answerFormat: 'multiple-choice', hint, checkWork, figureSvg: figure,
  }
}

/** >, <, = comparison. The three symbols keep a fixed order so the buttons don't jump around. */
function symbolProblem(questionText: string, a: Frac, b: Frac, checkWork: string, hint: string, figureSvg?: string): GeneratedProblem {
  return {
    questionText, choices: ['<', '=', '>'], correctAnswer: SYMBOL[cmp(a, b)], answerFormat: 'multiple-choice',
    hint, checkWork, figureSvg,
  }
}

function fracAnswer(n: number, d: number) {
  return { correctAnswer: fmtFrac(n, d, { mixed: true }), answerFormat: 'fraction' as const }
}

/** Make a template object. */
function tpl(id: string, teksCode: string, title: string, difficulty: Difficulty, answerFormat: AnswerFormat, generate: () => GeneratedProblem): ProblemTemplate {
  return { id: `4.3-${id}`, teksCode, strand: 1, title, difficulty, answerFormat, generate }
}

// ---------------------------------------------------------------------------
// 4.3A Unit fractions: a/b as a sum of 1/b, including a > b
// ---------------------------------------------------------------------------

function unitSumEasy(): GeneratedProblem {
  const d = pick([3, 4, 5, 6, 8, 10])
  const n = randInt(2, Math.min(d - 1, 7))
  const figureSvg = modelFigure(n, d)
  const sum = unitSum(n, d)
  if (coin()) {
    return {
      questionText: `Each shaded part is 1/${d} of the whole. Write ${sum} as one fraction.`,
      ...fracAnswer(n, d), figureSvg,
      hint: `Count how many 1/${d} parts are being added.`,
      checkWork: `${n} parts that are each 1/${d} make ${n}/${d}.`,
    }
  }
  const [name] = pickNames(1)
  return {
    questionText: `${name} drinks 1/${d} of a water bottle after each set at the gym. ${name} does ${n} sets. What fraction of the bottle is that?`,
    ...fracAnswer(n, d), figureSvg,
    hint: `Add 1/${d} once for each set.`,
    checkWork: `${sum} = ${n}/${d}. The denominator stays ${d}; count the parts: ${n}.`,
  }
}

function unitCountMedium(): GeneratedProblem {
  const d = pick([2, 3, 4, 5, 6, 8])
  const w = randInt(1, d <= 4 ? 3 : 2)
  const r = randInt(1, d - 1)
  const n = w * d + r
  const mixed = fmtFrac(n, d, { mixed: true })
  if (coin()) {
    return {
      questionText: `The model shows ${mixed}. How many 1/${d} pieces are in ${mixed}?`,
      correctAnswer: String(n), answerFormat: 'integer',
      figureSvg: modelFigure(n, d),
      hint: `Each whole has ${d} pieces. Count the wholes, then the extra pieces.`,
      checkWork: `${w} whole${w > 1 ? 's' : ''} = ${w * d}/${d}, plus ${r}/${d} more: ${w * d} + ${r} = ${n}. So ${mixed} = ${n}/${d}.`,
    }
  }
  const [name] = pickNames(1)
  const story = pick([
    `${name} needs ${mixed} cups of flour for tortillas. ${name} only has a 1/${d}-cup scoop. How many scoops does ${name} need?`,
    `${name} is packing ${mixed} cups of trail mix. Each snack bag holds 1/${d} cup. How many bags can ${name} fill?`,
    `${name} hikes ${mixed} miles at Lake Travis. There is a trail marker every 1/${d} mile. How many 1/${d}-mile sections does ${name} hike?`,
  ])
  return {
    questionText: story,
    correctAnswer: String(n), answerFormat: 'integer',
    hint: `How many 1/${d}s make one whole? Start there.`,
    checkWork: `${w === 1 ? `1 = ${d}/${d}` : `1 = ${d}/${d}, so ${w} = ${w * d}/${d}`}. Add ${r}/${d}: ${n}/${d}. That is ${n} pieces of 1/${d}.`,
  }
}

function unitExpressionHard(): GeneratedProblem {
  const d = pick([3, 4, 5, 6])
  const n = randInt(d + 1, 7)
  const useWhole = coin()
  const correct = useWhole ? `1 + ${unitSum(n - d, d)}` : unitSum(n, d)
  const target = coin() ? `${n}/${d}` : fmtFrac(n, d, { mixed: true })
  const choices = makeChoices(correct, [
    unitSum(d, n), // swapped numerator and denominator
    unitSum(d, d), // stopped at one whole
    `1 + ${unitSum(n - d + 1, d)}`, // miscounted
  ])
  return mc(
    `Which expression is equal to ${target}?`, choices,
    `${target} is made of 1/${d} pieces. How many?`,
    `${target === `${n}/${d}` ? target : `${target} = ${n}/${d}`}, which is ${n} pieces of 1/${d}. One whole is ${d}/${d}, so 1 plus ${n - d} more of 1/${d} also works.`,
  )
}

function unitLapsHard(): GeneratedProblem {
  const d = pick([2, 3, 4, 8])
  const unitName = UNIT_NAME[d][0]
  const w1 = randInt(1, 3)
  const r1 = randInt(1, d - 1)
  const n1 = w1 * d + r1
  if (coin()) {
    const w2 = randInt(1, 2)
    const r2 = randInt(1, d - 1)
    const n2 = w2 * d + r2
    return {
      questionText: `Dillo the armadillo runs laps that are each 1/${d} mile. He runs ${fmtFrac(n1, d, { mixed: true })} miles on Monday and ${fmtFrac(n2, d, { mixed: true })} miles on Tuesday. How many laps does he run in all?`,
      correctAnswer: String(n1 + n2), answerFormat: 'integer',
      hint: `Find how many 1/${d}-mile laps are in each day's distance.`,
      checkWork: `Monday: ${w1} × ${d} + ${r1} = ${n1} laps. Tuesday: ${w2} × ${d} + ${r2} = ${n2} laps. Total: ${n1} + ${n2} = ${n1 + n2}.`,
    }
  }
  const goal = w1 + randInt(1, 2)
  const need = goal * d - n1
  const [name] = pickNames(1)
  return {
    questionText: `${name} fills a bucket using a 1/${d}-gallon cup. The bucket has ${fmtFrac(n1, d, { mixed: true })} gallons in it. How many more cups does ${name} need to fill it to ${goal} gallons?`,
    correctAnswer: String(need), answerFormat: 'integer',
    hint: `Change both amounts into ${unitPlural(d)}, then find the difference.`,
    checkWork: `${goal} gallons = ${goal * d}/${d}. The bucket has ${n1}/${d}. ${goal * d} − ${n1} = ${need} more ${need === 1 ? unitName : unitPlural(d)}, so ${need} ${need === 1 ? 'cup' : 'cups'}.`,
  }
}

// ---------------------------------------------------------------------------
// 4.3B Decompose fractions more than one way
// ---------------------------------------------------------------------------

function decomposeEasy(): GeneratedProblem {
  const d = pick([4, 5, 6, 8, 10, 12])
  const n = randInt(3, d - 1)
  const p = randInt(1, n - 1)
  const q = n - p
  const blankFirst = coin()
  const eq = blankFirst ? `${n}/${d} = ___ + ${q}/${d}` : `${n}/${d} = ${p}/${d} + ___`
  const ans = blankFirst ? p : q
  return {
    questionText: `Fill in the blank: ${eq}`,
    ...fracAnswer(ans, d), figureSvg: modelFigure(n, d),
    hint: `How many more 1/${d} parts do you need to make ${n}/${d}?`,
    checkWork: `${p}/${d} + ${q}/${d} = ${n}/${d} because ${p} + ${q} = ${n}. The blank is ${ans}/${d}.`,
  }
}

function decomposeMedium(): GeneratedProblem {
  const d = pick([3, 4, 5, 6, 8, 10])
  const kind = randInt(0, 2)
  if (kind === 0) {
    // three-part decomposition, total may be more than 1
    const n = randInt(4, d + 4)
    const a = randInt(1, n - 2)
    const bb = randInt(1, n - a - 1)
    const c = n - a - bb
    return {
      questionText: `Fill in the blank: ${n}/${d} = ${a}/${d} + ${bb}/${d} + ___`,
      ...fracAnswer(c, d), figureSvg: modelFigure(n, d, 'bar'),
      hint: 'The numerators on the right must add up to the numerator on the left.',
      checkWork: `${a} + ${bb} + ${c} = ${n}, so ${a}/${d} + ${bb}/${d} + ${c}/${d} = ${n}/${d}. The blank is ${c}/${d}.`,
    }
  }
  const r = randInt(2, d - 1)
  if (kind === 1) {
    // 1 r/d = d/d + a/d + ___
    const a = randInt(1, r - 1)
    return {
      questionText: `Fill in the blank: 1 ${r}/${d} = ${d}/${d} + ${a}/${d} + ___`,
      ...fracAnswer(r - a, d), figureSvg: modelFigure(d + r, d),
      hint: `${d}/${d} is one whole. What is left to add?`,
      checkWork: `1 ${r}/${d} = ${d}/${d} + ${r}/${d}. Split ${r}/${d} into ${a}/${d} + ${r - a}/${d}. The blank is ${r - a}/${d}.`,
    }
  }
  // w r/d = a/d + ___ (answer is a mixed number)
  const w = randInt(1, 2)
  const total = w * d + r
  const a = randInt(1, d - 1)
  const ans = total - a
  return {
    questionText: `Fill in the blank: ${w} ${r}/${d} = ${a}/${d} + ___`,
    ...fracAnswer(ans, d),
    hint: `Rename ${w} ${r}/${d} as a fraction with denominator ${d} first.`,
    checkWork: `${w} ${r}/${d} = ${total}/${d}. ${total} − ${a} = ${ans}, so the blank is ${ans}/${d} = ${fmtFrac(ans, d, { mixed: true })}.`,
  }
}

/** Random split of n into k positive parts, largest first. */
function split(n: number, k: number): number[] {
  const cuts = distinctInts(k - 1, 1, n - 1).sort((a, b) => a - b)
  const parts = [...cuts, n].map((c, i, arr) => c - (i ? arr[i - 1] : 0))
  return parts.sort((a, b) => b - a)
}

function decomposeHard(): GeneratedProblem {
  const d = pick([5, 6, 8, 10, 12])
  const n = randInt(5, d + 5)
  const target = coin() || n <= d ? `${n}/${d}` : fmtFrac(n, d, { mixed: true })
  const right = new Set<string>()
  if (n > d && coin()) right.add(`1 + ${n - d}/${d}`)
  let guard = 0
  while (right.size < 3 && guard++ < 100) {
    const k = n >= 6 && coin() ? 3 : 2
    right.add(split(n, k).map((p) => `${p}/${d}`).join(' + '))
  }
  // Wrong: add tops and bottoms, or a sum that misses by one piece.
  let wrong: string
  let why: string
  if (d % 2 === 0 && coin()) {
    // added tops and bottoms: 4/4 + 3/4 "= 7/8"
    const [p, q] = split(n, 2)
    wrong = `${p}/${d / 2} + ${q}/${d / 2}`
    why = `${wrong} = ${n}/${d / 2}, not ${n}/${d}. Adding the denominators (${d / 2} + ${d / 2}) is not how fractions add.`
  } else {
    const off = coin() ? n - 1 : n + 1
    wrong = split(off, 2).map((p) => `${p}/${d}`).join(' + ')
    why = `The numerators in ${wrong} add to ${off}, not ${n}. So it equals ${off}/${d}, not ${n}/${d}.`
  }
  const choices = makeChoices(wrong, [...right])
  return mc(
    `Which is NOT equal to ${target}?`, choices,
    'Check each one: are the denominators the same, and do the numerators add to the right total?',
    `${why} The other choices all equal ${n}/${d}.`,
  )
}

// ---------------------------------------------------------------------------
// 4.3C Equivalent fractions
// ---------------------------------------------------------------------------

const RELATED: [number, number][] = [[2, 4], [2, 6], [2, 8], [2, 10], [2, 12], [3, 6], [3, 12], [4, 8], [4, 12], [5, 10], [6, 12]]

function equivBarsEasy(): GeneratedProblem {
  const [d1, d2] = pick(RELATED)
  const k = d2 / d1
  const a = randInt(1, d1 - 1)
  return {
    questionText: `Both bars are the same size. The top bar shows ${a}/${d1}. The bottom bar has ${d2} equal parts. How many ${unitPlural(d2)} equal ${a}/${d1}?`,
    correctAnswer: String(a * k), answerFormat: 'integer',
    figureSvg: fractionStrips({ strips: [{ parts: d1, shaded: a }, { parts: d2, shaded: 0 }] }),
    hint: `Each 1/${d1} part of the top bar lines up with some ${unitPlural(d2)} below it.`,
    checkWork: `Each 1/${d1} is the same as ${k} ${unitPlural(d2)}. ${a} × ${k} = ${a * k}, so ${a}/${d1} = ${a * k}/${d2}.`,
  }
}

function equivSameEasy(): GeneratedProblem {
  const [d1, d2] = pick(RELATED)
  const k = d2 / d1
  const a = randInt(1, d1 - 1)
  // Bottom bar is equivalent half the time.
  const same = coin()
  const shaded = same ? a * k : pick([a * k - 1, a * k + 1].filter((x) => x > 0 && x < d2))
  const choices = makeChoices(same ? 'Yes' : 'No', [same ? 'No' : 'Yes'])
  return mc(
    `Look at the shaded parts of the two same-size bars. Is ${a}/${d1} equivalent to ${shaded}/${d2}?`, choices,
    'Equivalent fractions cover the same amount of the bar.',
    same
      ? `Yes. ${a}/${d1} = ${a * k}/${d2}, so the shaded parts are the same length.`
      : `No. ${a}/${d1} = ${a * k}/${d2}, not ${shaded}/${d2}. The shaded parts are different lengths.`,
    fractionStrips({ strips: [{ parts: d1, shaded: a, label: `${a}/${d1}` }, { parts: d2, shaded, label: `${shaded}/${d2}` }] }),
  )
}

/** Wrong "equivalent" fractions kids make, none equal to a/b. */
function equivDistractors(a: number, b: number, k: number): string[] {
  const out = new Set<string>()
  const m = b * k - b
  const tries: [number, number][] = [[a + m, b + m], [a, b * k], [a * k, b], [b * k, a * k], [a * k + 1, b * k], [a + k, b + k]]
  const values = new Set<string>()
  for (const [n, d] of tries) {
    // skip equal-valued pairs like 2/4 and 3/6: a kid can rule both out at once
    const v = (n / d).toFixed(6)
    if (n > 0 && d > 0 && n * b !== a * d && n !== d && !values.has(v)) {
      values.add(v)
      out.add(`${n}/${d}`)
    }
  }
  return shuffle([...out]).slice(0, 3)
}

function equivChoiceMedium(): GeneratedProblem {
  const [b, bd] = Math.random() < 0.7 ? pick(RELATED) : [10, 100]
  const k = bd / b
  const a = randInt(1, b - 1)
  const correct = `${a * k}/${bd}`
  const ds = equivDistractors(a, b, k)
  const choices = makeChoices(correct, ds)
  return mc(
    `Which fraction is equivalent to ${a}/${b}?`, choices,
    'Equivalent fractions multiply the top and bottom by the same number.',
    `${a}/${b} = (${a} × ${k})/(${b} × ${k}) = ${correct}. Adding the same number to top and bottom does not make an equivalent fraction.`,
  )
}

function equivMissingMedium(): GeneratedProblem {
  const useHundredths = coin()
  const [b, bd] = useHundredths ? [10, 100] : pick(RELATED)
  const k = bd / b
  const a = randInt(1, b - 1)
  const variant = randInt(0, 2)
  const big = a * k
  if (variant === 0) {
    return {
      questionText: `What number makes this true? ${a}/${b} = ?/${bd}`,
      correctAnswer: String(big), answerFormat: 'integer',
      hint: `What do you multiply ${b} by to get ${bd}? Do the same to the top.`,
      checkWork: `${b} × ${k} = ${bd}, so ${a} × ${k} = ${big}. ${a}/${b} = ${big}/${bd}.`,
    }
  }
  if (variant === 1) {
    return {
      questionText: `What number makes this true? ?/${b} = ${big}/${bd}`,
      correctAnswer: String(a), answerFormat: 'integer',
      hint: `What do you divide ${bd} by to get ${b}? Do the same to the top.`,
      checkWork: `${bd} ÷ ${k} = ${b} and ${big} ÷ ${k} = ${a}. So ${a}/${b} = ${big}/${bd}.`,
    }
  }
  return {
    questionText: `What number makes this true? ${a}/${b} = ${big}/?`,
    correctAnswer: String(bd), answerFormat: 'integer',
    hint: `What times ${a} is ${big}? Multiply the bottom by the same number.`,
    checkWork: `${a} × ${k} = ${big}, so ${b} × ${k} = ${bd}. ${a}/${b} = ${big}/${bd}.`,
  }
}

function equivHard(): GeneratedProblem {
  if (coin()) {
    // Number line: which fraction names the same point?
    const [b, bd] = pick(RELATED.filter(([x]) => x >= 3))
    const k = bd / b
    const a = randInt(1, b - 1)
    const correct = `${a * k}/${bd}`
    const distractors = new Set<string>()
    const values = new Set<string>()
    for (const [n, d] of [[a, bd], [a + 1, b + 1], [a * k, b], [a + k, bd], [a * k - 1, bd]] as [number, number][]) {
      const v = (n / d).toFixed(6)
      if (n > 0 && n * b !== a * d && n !== d && !values.has(v)) {
        values.add(v)
        distractors.add(`${n}/${d}`)
      }
    }
    const choices = makeChoices(correct, shuffle([...distractors]).slice(0, 3))
    return mc(
      `Point P is on the number line. Which fraction also names the location of point P?`, choices,
      `Imagine each 1/${b} cut into ${k} equal pieces.`,
      `P is at ${a}/${b}. Cut every ${unitName(b)} into ${k} parts to get ${unitPlural(bd)}: ${a}/${b} = ${a * k}/${bd}.`,
      fractionNumberLine({ min: 0, max: 1, den: b, labels: 'all', points: [{ at: a, label: 'P' }] }),
    )
  }
  // Which pair is equivalent?
  const pairs = new Set<string>()
  const [b, bd] = pick(RELATED)
  const k = bd / b
  const a = randInt(1, b - 1)
  const correct = `${a}/${b} and ${a * k}/${bd}`
  let guard = 0
  while (pairs.size < 3 && guard++ < 50) {
    const [x, xd] = pick(RELATED)
    const kk = xd / x
    const n = randInt(1, x - 1)
    const kind = randInt(0, 2)
    const [m, md] = kind === 0 ? [n + (xd - x), xd] : kind === 1 ? [n, xd] : [n * kk + pick([-1, 1]), xd]
    if (m > 0 && m < md && m * x !== n * md) pairs.add(`${n}/${x} and ${m}/${md}`)
  }
  const choices = makeChoices(correct, [...pairs].filter((p) => p !== correct).slice(0, 3))
  return mc(
    'Which pair of fractions is equivalent?', choices,
    'Multiply the top and bottom of the first fraction by the same number. Does it make the second?',
    `${a}/${b} = (${a} × ${k})/(${b} × ${k}) = ${a * k}/${bd}. The other pairs don't use the same multiplier on top and bottom.`,
  )
}

function unitName(d: number): string {
  return UNIT_NAME[d][0]
}

// ---------------------------------------------------------------------------
// 4.3D Compare fractions (readiness)
// ---------------------------------------------------------------------------

/** Two fractions comparable by 4th-grade strategies. */
function comparePair(level: Difficulty): [Frac, Frac, string] {
  const roll = Math.random()
  if (level === 'easy') {
    if (roll < 0.15) {
      const [d1, d2] = pick(RELATED)
      const a = randInt(1, d1 - 1)
      return [...shuffle([{ n: a, d: d1 }, { n: (a * d2) / d1, d: d2 }]), 'equivalent'] as [Frac, Frac, string]
    }
    if (roll < 0.6) {
      const d = pick([3, 4, 5, 6, 8, 10, 12])
      const [x, y] = distinctInts(2, 1, d - 1)
      return [{ n: x, d }, { n: y, d }, 'same denominator']
    }
    const n = randInt(1, 4)
    const [d1, d2] = shuffle([2, 3, 4, 5, 6, 8, 10, 12].filter((d) => d > n)).slice(0, 2)
    return [{ n, d: d1 }, { n, d: d2 }, 'same numerator']
  }
  if (roll < 0.15) {
    const [d1, d2] = pick(RELATED)
    const a = randInt(1, d1 - 1)
    return [...shuffle([{ n: a, d: d1 }, { n: (a * d2) / d1, d: d2 }]), 'equivalent'] as [Frac, Frac, string]
  }
  if (roll < 0.5 || (level === 'medium' && roll < 0.7)) {
    let p: [Frac, Frac]
    do {
      const [d1, d2] = pick(RELATED)
      p = [{ n: randInt(1, d1 - 1), d: d1 }, { n: randInt(1, d2 - 1), d: d2 }]
    } while (cmp(p[0], p[1]) === 0)
    return [...shuffle(p), 'related denominators'] as [Frac, Frac, string]
  }
  if (roll < 0.75) {
    // benchmark 1/2: one below, one above
    const d1 = pick([3, 4, 5, 6, 8, 10, 12])
    const d2 = pick([3, 4, 5, 6, 8, 10, 12].filter((d) => d !== d1))
    const lo = { n: randInt(1, Math.ceil(d1 / 2) - 1), d: d1 }
    const hi = { n: randInt(Math.floor(d2 / 2) + 1, d2 - 1), d: d2 }
    return [...shuffle([lo, hi]), 'benchmark'] as [Frac, Frac, string]
  }
  // more than 1: improper/mixed with related or unlike denominators
  let p: [Frac, Frac]
  do {
    const [d1, d2] = level === 'hard' && coin() ? pick([[3, 4], [4, 6], [2, 3], [2, 5]] as [number, number][]) : pick(RELATED)
    const w = randInt(1, 2)
    p = [{ n: w * d1 + randInt(1, d1 - 1), d: d1 }, { n: w * d2 + randInt(1, d2 - 1), d: d2 }]
  } while (cmp(p[0], p[1]) === 0)
  return [...shuffle(p), 'greater than 1'] as [Frac, Frac, string]
}

/** Short reason a kid can follow for a vs b. */
function compareReason(a: Frac, b: Frac): string {
  const s = SYMBOL[cmp(a, b)]
  const A = show(a, true)
  const B = show(b, true)
  if (a.d === b.d) return `Same size pieces (${unitPlural(a.d)}), so compare the tops: ${a.n} ${s} ${b.n}. So ${A} ${s} ${B}.`
  if (a.n === b.n) return `Same number of pieces, but ${unitPlural(Math.min(a.d, b.d))} are bigger than ${unitPlural(Math.max(a.d, b.d))}. So ${A} ${s} ${B}.`
  const half = (f: Frac) => Math.sign(2 * f.n - f.d)
  if (val(a) < 1 && val(b) < 1 && half(a) * half(b) === -1) {
    const [lo, hi] = val(a) < val(b) ? [A, B] : [B, A]
    return `${lo} is less than 1/2 and ${hi} is more than 1/2. So ${A} ${s} ${B}.`
  }
  const L = lcm(a.d, b.d)
  return `Use ${unitPluralSafe(L)}: ${A} = ${(a.n * L) / a.d}/${L} and ${B} = ${(b.n * L) / b.d}/${L}. So ${A} ${s} ${B}.`
}

function lcm(x: number, y: number): number {
  let m = Math.max(x, y)
  while (m % x || m % y) m++
  return m
}

const unitPluralSafe = (d: number) => UNIT_NAME[d]?.[1] ?? `${d}ths`

function compareModelEasy(): GeneratedProblem {
  const [a, b] = comparePair('easy')
  return symbolProblem(
    `The two bars are the same size. Compare: ${show(a)} ___ ${show(b)}`, a, b,
    compareReason(a, b), 'Which shaded part is longer?',
    fractionStrips({ strips: [{ parts: a.d, shaded: a.n, label: show(a) }, { parts: b.d, shaded: b.n, label: show(b) }] }),
  )
}

function compareWordEasy(): GeneratedProblem {
  const [x, y] = pickNames(2)
  const item = pick([
    { thing: 'pizza', verb: 'ate', more: 'ate more' },
    { thing: 'pan of brownies', verb: 'ate', more: 'ate more' },
    { thing: 'bottle of water', verb: 'drank', more: 'drank more' },
    { thing: 'bag of popcorn', verb: 'ate', more: 'ate more' },
  ])
  let a: Frac, b: Frac
  do {
    ;[a, b] = comparePair('easy')
  } while (cmp(a, b) === 0)
  const winner = cmp(a, b) > 0 ? x : y
  const choices = makeChoices(winner, [winner === x ? y : x])
  return mc(
    `${x} ${item.verb} ${show(a)} of a ${item.thing}. ${y} ${item.verb} ${show(b)} of a ${item.thing} the same size. Who ${item.more}?`,
    choices, 'Think about the size of each piece and how many pieces.',
    compareReason(a, b) + ` ${winner} ${item.more}.`,
  )
}

function compareSymbolMedium(): GeneratedProblem {
  const [a, b] = comparePair('medium')
  const mixed = a.n > a.d || b.n > b.d ? coin() : false
  return symbolProblem(
    `Compare: ${show(a, mixed)} ___ ${show(b, mixed)}`, a, b, compareReason(a, b),
    'Try making the denominators match, or compare each to 1/2.',
  )
}

const FAMILIES = [[2, 4, 8], [3, 6, 12], [2, 5, 10], [2, 3, 6], [3, 4, 12], [4, 6, 12], [2, 4, 12]]

function threeFractions(): Frac[] {
  for (;;) {
    const fam = pick(FAMILIES)
    const fs = fam.map((d) => ({ n: randInt(1, d - 1), d }))
    const vals = fs.map(val)
    if (new Set(vals).size === 3) return shuffle(fs)
  }
}

function orderMedium(): GeneratedProblem {
  for (;;) {
    const fs = threeFractions()
    const asc = [...fs].sort((p, q) => val(p) - val(q))
    const ascending = coin()
    const correctOrder = ascending ? asc : [...asc].reverse()
    const list = (arr: Frac[]) => arr.map((f) => show(f)).join(', ')
    const byDen = [...fs].sort((p, q) => (ascending ? p.d - q.d : q.d - p.d))
    const byNum = [...fs].sort((p, q) => (ascending ? p.n - q.n : q.n - p.n))
    const options = [list(correctOrder), list([...correctOrder].reverse()), list(byDen), list(byNum)]
    if (new Set(options).size !== 4) continue
    const L = lcm(lcm(fs[0].d, fs[1].d), fs[2].d)
    const choices = makeChoices(options[0], options.slice(1))
    return mc(
      `Which list shows ${fs.map((f) => show(f)).join(', ')} in order from ${ascending ? 'least to greatest' : 'greatest to least'}?`,
      choices, 'Rename the fractions so they have the same denominator.',
      `Use ${unitPluralSafe(L)}: ${correctOrder.map((f) => `${show(f)} = ${(f.n * L) / f.d}/${L}`).join(', ')}. So the order is ${list(correctOrder)}.`,
    )
  }
}

function trueComparisonHard(): GeneratedProblem {
  for (;;) {
    const [a, b] = comparePair('hard')
    const mixed = coin()
    const stmt = (p: Frac, s: string, q: Frac) => `${show(p, mixed)} ${s} ${show(q, mixed)}`
    const correct = stmt(a, SYMBOL[cmp(a, b)], b)
    const wrong = new Set<string>()
    let guard = 0
    while (wrong.size < 3 && guard++ < 60) {
      const [p, q] = comparePair('hard')
      const c = cmp(p, q)
      const kind = randInt(0, 2)
      let s: string
      if (kind === 0) {
        // "add the same to top and bottom" trap: 2/3 = 3/4
        const d = randInt(3, 10)
        const n = randInt(1, d - 1)
        const k = randInt(1, 2)
        wrong.add(`${n}/${d} = ${n + k}/${d + k}`)
        continue
      }
      if (c === 0) s = pick(['<', '>'])
      else s = SYMBOL[-c]
      if (kind === 2 && c !== 0) {
        // classic "bigger denominator means bigger fraction" trap with same numerators
        const n = randInt(1, 3)
        const [d1, d2] = shuffle([4, 5, 6, 8, 10, 12].filter((d) => d > n)).slice(0, 2).sort((u, v) => v - u)
        wrong.add(`${n}/${d1} > ${n}/${d2}`)
        continue
      }
      wrong.add(stmt(p, s, q))
    }
    wrong.delete(correct)
    if (wrong.size < 3) continue
    const choices = makeChoices(correct, [...wrong].slice(0, 3))
    return mc(
      'Which comparison is true?', choices,
      'Check each one. Rename to a common denominator or compare to 1/2 or 1.',
      `${correct} is true. ${compareReason(a, b)}`,
    )
  }
}

function farthestHard(): GeneratedProblem {
  for (let tries = 0; ; tries++) {
    const fam = pick(FAMILIES)
    const L = fam[fam.length - 1]
    const names = pickNames(4)
    const w = coin() ? 0 : randInt(1, 2)
    const ds = shuffle([...fam, pick(fam)])
    const fs = ds.map((d) => ({ n: w * d + randInt(1, d - 1), d }))
    if (new Set(fs.map(val)).size !== 4) continue
    const most = coin()
    const best = fs.reduce((bi, f, i) => ((most ? val(f) > val(fs[bi]) : val(f) < val(fs[bi])) ? i : bi), 0)
    const numPick = fs.reduce((bi, f, i) => ((most ? f.n % f.d > fs[bi].n % fs[bi].d : f.n % f.d < fs[bi].n % fs[bi].d) ? i : bi), 0)
    const denPick = fs.reduce((bi, f, i) => (f.d > fs[bi].d ? i : bi), 0)
    if (tries < 40 && (best === numPick || best === denPick)) continue
    const event = pick([
      { verb: 'ran', unit: 'mile', q: most ? 'Who ran the farthest?' : 'Who ran the shortest distance?' },
      { verb: 'swam', unit: 'mile', q: most ? 'Who swam the farthest?' : 'Who swam the shortest distance?' },
      { verb: 'biked', unit: 'mile', q: most ? 'Who biked the farthest?' : 'Who biked the shortest distance?' },
    ])
    const desc = fs.map((f, i) => `${names[i]} ${event.verb} ${show(f, true)} ${w ? `${event.unit}s` : event.unit}`).join('. ')
    const choices = makeChoices(names[best], names.filter((_, i) => i !== best))
    return mc(
      `At gym class: ${desc}. ${event.q}`, choices,
      w ? 'The whole numbers match, so compare the fraction parts.' : 'Rename the fractions with the same denominator.',
      `Use ${unitPluralSafe(L)}: ${fs.map((f, i) => `${names[i]} ${(f.n * L) / f.d}/${L}`).join(', ')}. ${names[best]} has the ${most ? 'most' : 'least'}.`,
    )
  }
}

// ---------------------------------------------------------------------------
// 4.3E Add and subtract fractions with like denominators (readiness)
// ---------------------------------------------------------------------------

function addSubModelEasy(): GeneratedProblem {
  const d = pick([4, 5, 6, 8, 10, 12])
  if (coin()) {
    const a = randInt(1, d - 2)
    const b = randInt(1, d - 1 - a)
    return {
      questionText: `Add: ${a}/${d} + ${b}/${d} = ?`,
      ...fracAnswer(a + b, d),
      figureSvg: fractionStrips({ strips: [{ parts: d, shaded: a }, { parts: d, shaded: b }] }),
      hint: 'Put the shaded parts together. The size of the parts does not change.',
      checkWork: `${countUnits(a, d)} + ${countUnits(b, d)} = ${countUnits(a + b, d)}. So ${a}/${d} + ${b}/${d} = ${a + b}/${d}.`,
    }
  }
  const a = randInt(3, d)
  const b = randInt(1, a - 1)
  return {
    questionText: `The bar shows ${a}/${d}. Take away ${b}/${d}. How much is left?`,
    ...fracAnswer(a - b, d),
    figureSvg: fractionStrips({ strips: [{ parts: d, shaded: a }] }),
    hint: `Cross out ${b} of the shaded parts.`,
    checkWork: `${countUnits(a, d)} − ${countUnits(b, d)} = ${countUnits(a - b, d)}. So ${a}/${d} − ${b}/${d} = ${a - b}/${d}.`,
  }
}

function addSubLineEasy(): GeneratedProblem {
  const d = pick([4, 5, 6, 8, 10])
  if (coin()) {
    const a = randInt(1, d - 2)
    const b = randInt(1, d - 1 - a)
    return {
      questionText: `Dillo starts at 0. He hops ${a}/${d}, then hops ${b}/${d} more. Where does he land?`,
      ...fracAnswer(a + b, d),
      figureSvg: fractionNumberLine({ min: 0, max: 1, den: d, labels: 'ends', jumps: [{ from: 0, to: a, label: `${a}/${d}` }, { from: a, to: a + b, label: `${b}/${d}` }] }),
      hint: `Each tick mark is 1/${d}. Count the ticks from 0.`,
      checkWork: `${a}/${d} + ${b}/${d} = ${a + b}/${d}. He lands ${a + b} ticks from 0.`,
    }
  }
  const a = randInt(3, d)
  const b = randInt(1, a - 1)
  return {
    questionText: `Dillo starts at ${fmtFrac(a, d, { mixed: true })}. He hops back ${b}/${d}. Where does he land?`,
    ...fracAnswer(a - b, d),
    figureSvg: fractionNumberLine({ min: 0, max: 1, den: d, labels: 'ends', jumps: [{ from: a, to: a - b, label: `${b}/${d}` }] }),
    hint: `Each tick mark is 1/${d}. Count back from where he starts.`,
    checkWork: `${a}/${d} − ${b}/${d} = ${a - b}/${d}.`,
  }
}

function addSubMixedMedium(): GeneratedProblem {
  const d = pick([3, 4, 5, 6, 8, 10, 12])
  const kind = randInt(0, 2)
  if (kind === 0) {
    // proper + proper crossing 1
    const a = randInt(2, d - 1)
    const b = randInt(d - a + 1, d - 1)
    const s = a + b
    return {
      questionText: `Add: ${a}/${d} + ${b}/${d} = ?`,
      ...fracAnswer(s, d),
      hint: `Add the numerators. If you get more than ${d}/${d}, you have more than 1 whole.`,
      checkWork: `${a}/${d} + ${b}/${d} = ${s}/${d} = ${fmtFrac(s, d, { mixed: true })}.`,
    }
  }
  if (kind === 1) {
    const w1 = randInt(1, 4)
    const w2 = randInt(1, 3)
    const r1 = randInt(1, d - 2)
    const r2 = randInt(1, d - 1 - r1)
    return {
      questionText: `Add: ${w1} ${r1}/${d} + ${w2} ${r2}/${d} = ?`,
      ...fracAnswer((w1 + w2) * d + r1 + r2, d),
      hint: 'Add the whole numbers. Then add the fractions.',
      checkWork: `${w1} + ${w2} = ${w1 + w2} and ${r1}/${d} + ${r2}/${d} = ${r1 + r2}/${d}. Total: ${w1 + w2} ${r1 + r2}/${d}.`,
    }
  }
  // mixed − mixed (or − fraction), no regrouping
  const w1 = randInt(2, 4)
  const w2 = randInt(0, w1 - 1)
  const r1 = randInt(2, d - 1)
  const r2 = randInt(1, r1 - 1)
  const top = (w1 - w2) * d + r1 - r2
  const second = w2 ? `${w2} ${r2}/${d}` : `${r2}/${d}`
  return {
    questionText: `Subtract: ${w1} ${r1}/${d} − ${second} = ?`,
    ...fracAnswer(top, d),
    figureSvg: w1 <= 3 ? fractionStrips({ strips: stripsForFraction(w1 * d + r1, d), ariaLabel: `Fraction bars showing ${w1} ${r1}/${d}` }) : undefined,
    hint: 'Subtract the whole numbers. Then subtract the fractions.',
    checkWork: `Wholes: ${w1} − ${w2} = ${w1 - w2}. Fractions: ${r1}/${d} − ${r2}/${d} = ${r1 - r2}/${d}. Answer: ${fmtFrac(top, d, { mixed: true })}.`,
  }
}

const AMOUNTS = [
  { unit: 'mile', units: 'miles', start: (n: string) => `jogged ${n} on Saturday`, add: (n: string) => `and ${n} on Sunday`, qAdd: 'How far did NAME jog in all?', qSub: 'How much farther did NAME jog on Saturday than on Sunday?' },
  { unit: 'cup', units: 'cups', start: (n: string) => `used ${n} of flour for tortillas`, add: (n: string) => `and ${n} of flour for cookies`, qAdd: 'How much flour did NAME use in all?', qSub: 'How much more flour went into the tortillas than the cookies?' },
  { unit: 'hour', units: 'hours', start: (n: string) => `practiced soccer for ${n} on Monday`, add: (n: string) => `and ${n} on Tuesday`, qAdd: 'How long did NAME practice in all?', qSub: 'How much longer did NAME practice on Monday than on Tuesday?' },
  { unit: 'yard', units: 'yards', start: (n: string) => `has a rope that is ${n} long`, add: (n: string) => `and another rope that is ${n} long`, qAdd: 'How long are the two ropes together?', qSub: 'How much longer is the first rope than the second rope?' },
]

/** "4/8", or "10/8 = 1 2/8" when there is a whole to pull out. */
function showEq(n: number, d: number): string {
  const m = fmtFrac(n, d, { mixed: true })
  return m === `${n}/${d}` ? m : `${n}/${d} = ${m}`
}

/** "3/4 mile", "1 1/4 miles" */
function qty(n: number, d: number, a: (typeof AMOUNTS)[number]): string {
  return `${fmtFrac(n, d, { mixed: true })} ${n > d ? a.units : a.unit}`
}

function addSubWordMedium(): GeneratedProblem {
  const d = pick([2, 3, 4, 5, 6, 8, 10, 12])
  const a = pick(AMOUNTS)
  const [name] = pickNames(1)
  if (Math.random() < 0.25) {
    const total = randInt(3, d)
    const part = randInt(1, total - 1)
    return {
      questionText: `Fill in the blank: ${part}/${d} + ___ = ${total}/${d}`,
      ...fracAnswer(total - part, d),
      hint: `What do you add to ${part} to get ${total}?`,
      checkWork: `${total}/${d} − ${part}/${d} = ${total - part}/${d}. Check: ${part}/${d} + ${total - part}/${d} = ${total}/${d}.`,
    }
  }
  // Medium: no regrouping across a whole in the fraction parts (except two proper fractions adding past 1).
  if (coin()) {
    const wx = randInt(0, 2)
    const wy = randInt(0, 1)
    const rx = randInt(1, d - 1)
    const ry = wx + wy === 0 ? randInt(1, d - 1) : randInt(1, Math.max(1, d - rx))
    if (rx + ry > d && wx + wy > 0) return addSubWordMedium()
    const x = wx * d + rx
    const y = wy * d + ry
    return {
      questionText: `${name} ${a.start(qty(x, d, a))} ${a.add(qty(y, d, a))}. ${a.qAdd.replace('NAME', name)}`,
      ...fracAnswer(x + y, d),
      hint: 'Both amounts use the same size pieces. Add them.',
      checkWork: `${x > d || y > d ? `${fmtFrac(x, d, { mixed: true })} + ${fmtFrac(y, d, { mixed: true })} = ` : ''}${x}/${d} + ${y}/${d} = ${showEq(x + y, d)} ${x + y > d ? a.units : a.unit}.`,
    }
  }
  const wx = randInt(1, 3)
  const wy = randInt(0, wx - 1)
  const rx = randInt(2, d - 1 < 2 ? 2 : d - 1)
  const ry = randInt(1, rx - 1)
  if (rx >= d) return addSubWordMedium()
  const x = wx * d + rx
  const y = wy * d + ry
  return {
    questionText: `${name} ${a.start(qty(x, d, a))} ${a.add(qty(y, d, a))}. ${a.qSub.replace('NAME', name)}`,
    ...fracAnswer(x - y, d),
    hint: 'How much more? That means subtract.',
    checkWork: `${x}/${d} − ${y}/${d} = ${showEq(x - y, d)} ${x - y > d ? a.units : a.unit}.`,
  }
}

function addSubTwoStepHard(): GeneratedProblem {
  const d = pick([3, 4, 5, 6, 8, 10, 12])
  const [name] = pickNames(1)
  const kind = randInt(0, 2)
  if (kind === 0) {
    const goal = randInt(2, 4)
    const a = randInt(1, goal * d - 3)
    const b = randInt(1, goal * d - a - 1)
    const left = goal * d - a - b
    return {
      questionText: `${name} wants to run ${goal} miles this week. ${name} ran ${fmtFrac(a, d, { mixed: true })} ${a > d ? 'miles' : 'mile'} on Monday and ${fmtFrac(b, d, { mixed: true })} ${b > d ? 'miles' : 'mile'} on Tuesday. How many more miles does ${name} need to run?`,
      ...fracAnswer(left, d),
      hint: `First find how far ${name} has run so far. Then find what is left.`,
      checkWork: `So far: ${a}/${d} + ${b}/${d} = ${a + b}/${d}. Goal: ${goal} = ${goal * d}/${d}. Left: ${goal * d}/${d} − ${a + b}/${d} = ${showEq(left, d)} ${left > d ? 'miles' : 'mile'}.`,
    }
  }
  if (kind === 1) {
    const p = randInt(1, d - 1)
    const q = randInt(d - p + 1, d + d - 1)
    const L = Math.max(randInt(2, 4), Math.ceil((p + q) / d) + 1) * d + randInt(1, d - 1)
    const left = L - p - q
    return {
      questionText: `A ribbon is ${fmtFrac(L, d, { mixed: true })} yards long. ${name} cuts off ${fmtFrac(p, d, { mixed: true })} yard for a bow and ${fmtFrac(q, d, { mixed: true })} ${q > d ? 'yards' : 'yard'} for a banner. How much ribbon is left?`,
      ...fracAnswer(left, d),
      hint: 'Add the two pieces that were cut off, then subtract from the whole ribbon.',
      checkWork: `Cut off: ${p}/${d} + ${q}/${d} = ${p + q}/${d}. Ribbon: ${fmtFrac(L, d, { mixed: true })} = ${L}/${d}. Left: ${L}/${d} − ${p + q}/${d} = ${showEq(left, d)} ${left > d ? 'yards' : 'yard'}.`,
    }
  }
  const parts = [randInt(1, 2 * d - 1), randInt(1, 2 * d - 1), randInt(1, d - 1)]
  const s = parts[0] + parts[1] + parts[2]
  return {
    questionText: `At the gym, ${name} did three workouts: ${parts.map((p) => `${fmtFrac(p, d, { mixed: true })} hour${p > d ? 's' : ''}`).join(', ')}. How many hours is that in all?`,
    ...fracAnswer(s, d),
    hint: 'Change any mixed numbers to fractions with the same denominator, then add the numerators.',
    checkWork: `${parts.map((p) => `${p}/${d}`).join(' + ')} = ${showEq(s, d)} ${s > d ? 'hours' : 'hour'}.`,
  }
}

function trueEquationHard(): GeneratedProblem {
  const d = pick([4, 5, 6, 8, 10, 12])
  const m = (n: number) => fmtFrac(n, d, { mixed: true })
  // Correct equation: mixed addition or subtraction, sometimes with regrouping
  let correct: string
  if (coin()) {
    const a = randInt(d + 1, 3 * d - 1)
    const b = randInt(1, 2 * d - 1)
    correct = `${m(a)} + ${m(b)} = ${m(a + b)}`
  } else {
    const a = randInt(d + 1, 3 * d - 1)
    const b = randInt(1, a - 1)
    correct = `${m(a)} − ${m(b)} = ${m(a - b)}`
  }
  const wrongs: string[] = []
  // added denominators
  const p = randInt(1, d - 2)
  const q = randInt(1, d - 1 - p)
  wrongs.push(`${p}/${d} + ${q}/${d} = ${p + q}/${d + d}`)
  // subtracted the smaller fraction from the bigger one
  const w = randInt(2, 4)
  const r1 = randInt(1, d - 2)
  const r2 = randInt(r1 + 1, d - 1)
  wrongs.push(`${w} ${r1}/${d} − ${r2}/${d} = ${w} ${r2 - r1}/${d}`)
  // forgot to carry the extra whole
  const w2 = randInt(1, 3)
  const s1 = randInt(2, d - 1)
  const s2 = randInt(d - s1 + 1, d - 1)
  wrongs.push(`${w2} ${s1}/${d} + ${s2}/${d} = ${w2} ${s1 + s2 - d}/${d}`)
  const choices = makeChoices(correct, wrongs)
  return mc(
    'Which equation is true?', choices,
    'Watch for added denominators and for fractions that make an extra whole.',
    `${correct} is true. Add or subtract only the numerators; the denominator stays ${d}. Regroup 1 whole = ${d}/${d} when you need to.`,
  )
}

// ---------------------------------------------------------------------------
// 4.3F Benchmark fractions: is a sum or difference reasonable?
// ---------------------------------------------------------------------------

const BENCH = ['0', '1/2', '1']

function closestEasy(): GeneratedProblem {
  for (;;) {
    const d = pick([5, 6, 8, 10, 12])
    const n = randInt(1, d - 1)
    const v = n / d
    const dist = [v, Math.abs(v - 0.5), 1 - v]
    const best = dist.indexOf(Math.min(...dist))
    if (dist.filter((x) => Math.abs(x - dist[best]) < 1e-9).length > 1 || dist[best] === 0) continue
    const labelAt = d % 2 === 0 ? [0, d / 2, d] : [0, d]
    const choices = makeChoices(BENCH[best], BENCH.filter((_, i) => i !== best))
    return mc(
      `Point P is at ${n}/${d}. Is ${n}/${d} closest to 0, 1/2, or 1?`, choices,
      `Where would 1/2 be on this number line? How far is P from 0, from 1/2, and from 1?`,
      `${d % 2 === 0 ? `1/2 = ${d / 2}/${d}` : `1/2 is halfway between ${(d - 1) / 2}/${d} and ${(d + 1) / 2}/${d}`}. ${n}/${d} is closest to ${BENCH[best]}.`,
      fractionNumberLine({ min: 0, max: 1, den: d, labels: 'custom', labelAt, tickLabel: (u) => (2 * u === d ? '1/2' : undefined), points: [{ at: n, label: 'P' }] }),
    )
  }
}

/** Fractions within 1/10 of a benchmark, by benchmark (value in halves: 0, 1, 2). */
const NEAR: Record<number, Frac[]> = {
  0: [{ n: 1, d: 12 }, { n: 1, d: 10 }, { n: 3, d: 100 }, { n: 1, d: 8 }],
  1: [{ n: 5, d: 12 }, { n: 7, d: 12 }, { n: 2, d: 5 }, { n: 3, d: 5 }, { n: 4, d: 10 }, { n: 6, d: 10 }, { n: 49, d: 100 }, { n: 52, d: 100 }],
  2: [{ n: 11, d: 12 }, { n: 9, d: 10 }, { n: 97, d: 100 }, { n: 7, d: 8 }],
}
const HALVES = ['0', '1/2', '1', '1 1/2', '2', '2 1/2']

function estimateMedium(): GeneratedProblem {
  for (;;) {
    const add = coin()
    const b1 = randInt(add ? 0 : 1, 2)
    const b2 = add ? randInt(b1 === 0 ? 1 : 0, 2) : randInt(0, b1)
    const f1 = pick(NEAR[b1])
    const f2 = pick(NEAR[b2])
    if (f1.d === f2.d) continue
    const est = add ? b1 + b2 : b1 - b2
    const exact = add ? val(f1) + val(f2) : val(f1) - val(f2)
    if (exact <= 0 || Math.abs(exact - est / 2) >= 0.24) continue
    const optsIdx = add ? [1, 2, 3, 4] : [0, 1, 2, 3]
    const choiceIdx = shuffle(optsIdx.filter((i) => i !== est)).slice(0, 3)
    const choices = makeChoices(HALVES[est], choiceIdx.map((i) => HALVES[i]))
    const near = (b: number) => (b === 0 ? '0' : b === 1 ? '1/2' : '1')
    return mc(
      `Which is the best estimate for ${show(f1)} ${add ? '+' : '−'} ${show(f2)}?`, choices,
      'Is each fraction close to 0, 1/2, or 1?',
      `${show(f1)} is close to ${near(b1)} and ${show(f2)} is close to ${near(b2)}. ${near(b1)} ${add ? '+' : '−'} ${near(b2)} = ${HALVES[est]}.`,
    )
  }
}

function reasonableHard(): GeneratedProblem {
  const [name] = pickNames(1)
  if (coin()) {
    const nearOne = coin()
    const pool = nearOne ? NEAR[2].filter((f) => f.d <= 12) : NEAR[1].filter((f) => f.d <= 12)
    let f1: Frac, f2: Frac
    do {
      ;[f1, f2] = [pick(pool), pick(pool)]
    } while (f1.d === f2.d)
    const wrong = `${f1.n + f2.n}/${f1.d + f2.d}`
    const correct = nearOne ? 'Both are close to 1, so the sum is close to 2.' : 'Both are close to 1/2, so the sum is close to 1.'
    const distract = nearOne
      ? ['Both are close to 1/2, so the sum is close to 1.', 'Both are close to 0, so the sum is close to 0.', `It is reasonable because ${wrong} is close to 1.`]
      : ['Both are close to 1, so the sum is close to 2.', 'Both are close to 0, so the sum is close to 0.', `It is reasonable because ${wrong} is close to 1/2.`]
    const choices = makeChoices(correct, distract)
    return mc(
      `${name} added ${show(f1)} + ${show(f2)} and got ${wrong}. Which statement best explains why ${wrong} is NOT a reasonable answer?`,
      choices, 'Estimate each fraction with 0, 1/2, or 1 first.',
      `${correct.replace('Both are', `${show(f1)} and ${show(f2)} are both`)} ${wrong} is less than 1, so it can't be right. (${name} added the denominators.)`,
    )
  }
  // Mixed-number difference estimate
  const w1 = randInt(3, 6)
  const w2 = randInt(1, w1 - 2)
  const f1 = pick(NEAR[2].filter((f) => f.d <= 12))
  const f2 = pick(NEAR[0].filter((f) => f.d <= 12))
  const est = w1 + 1 - w2
  const correct = `About ${w1 + 1} − ${w2}, which is ${est}.`
  const choices = makeChoices(correct, [
    `About ${w1} − ${w2}, which is ${w1 - w2}.`,
    `About ${w1 + 1} − ${w2 + 1}, which is ${w1 - w2}.`,
    `About ${show(f1)} − ${show(f2)}, which is 1.`,
  ])
  return mc(
    `Which is the most reasonable estimate for ${w1} ${show(f1)} − ${w2} ${show(f2)}?`, choices,
    'Round each mixed number to the closest whole number.',
    `${w1} ${show(f1)} is close to ${w1 + 1}, and ${w2} ${show(f2)} is close to ${w2}. ${w1 + 1} − ${w2} = ${est}.`,
  )
}

// ---------------------------------------------------------------------------
// 4.3G Fractions and decimals on a number line (distance from zero)
// ---------------------------------------------------------------------------

function lineFractionEasy(): GeneratedProblem {
  const d = pick([2, 3, 4, 5, 6, 8, 10])
  const n = randInt(1, d - 1)
  return {
    questionText: 'What fraction names the distance from 0 to point P?',
    ...fracAnswer(n, d),
    figureSvg: fractionNumberLine({ min: 0, max: 1, den: d, labels: 'ends', points: [{ at: n, label: 'P' }] }),
    hint: 'How many equal parts is the space from 0 to 1 cut into? How many parts from 0 to P?',
    checkWork: `0 to 1 is cut into ${d} equal parts, so each part is 1/${d}. P is ${n} part${n === 1 ? '' : 's'} from 0: ${n}/${d}.`,
  }
}

function lineDecimalEasy(): GeneratedProblem {
  const k = randInt(1, 9)
  return {
    questionText: 'What decimal names the location of point P?',
    correctAnswer: `0.${k}`, acceptableAnswers: [`${k}/10`, `.${k}`], answerFormat: 'decimal',
    figureSvg: numberLine({ min: 0, max: 1, intervals: 10, tickLabels: 'ends', points: [{ value: k / 10, label: 'P' }] }),
    hint: 'The space from 0 to 1 is cut into 10 equal parts. Each part is one tenth.',
    checkWork: `P is ${k} ${k === 1 ? 'tenth' : 'tenths'} from 0. ${k}/10 = 0.${k}.`,
  }
}

function lineFractionMedium(): GeneratedProblem {
  const d = pick([2, 3, 4, 6, 8])
  const max = d >= 6 ? 2 : pick([2, 3])
  let n: number
  do {
    n = randInt(d + 1, max * d - 1)
  } while (n % d === 0)
  return {
    questionText: `Point P is how far from 0? Write your answer as a fraction or mixed number.`,
    ...fracAnswer(n, d),
    figureSvg: fractionNumberLine({ min: 0, max, den: d, labels: 'wholes', points: [{ at: n, label: 'P' }] }),
    hint: 'Count the parts in one whole first. Then count the parts from 0 to P.',
    checkWork: `Each whole has ${d} parts, so each part is 1/${d}. P is ${n} parts from 0: ${fmtBoth(n, d)}.`,
  }
}

function lineDecimalMedium(): GeneratedProblem {
  if (coin()) {
    const t = randInt(1, 8)
    const h = randInt(1, 9)
    const v = (t * 10 + h) / 100
    const ans = v.toFixed(2)
    return {
      questionText: `The number line goes from ${(t / 10).toFixed(1)} to ${((t + 1) / 10).toFixed(1)}. What decimal is at point P?`,
      correctAnswer: ans, acceptableAnswers: [`${t * 10 + h}/100`, ans.slice(1)], answerFormat: 'decimal',
      figureSvg: numberLine({ min: t / 10, max: (t + 1) / 10, intervals: 10, tickLabels: 'ends', points: [{ value: v, label: 'P' }], formatTick: (x) => x.toFixed(1) }),
      hint: 'There are 10 equal parts between the two tenths. Each part is one hundredth.',
      checkWork: `${(t / 10).toFixed(1)} = ${t * 10}/100. P is ${h} ${h === 1 ? 'hundredth' : 'hundredths'} more: ${t * 10 + h}/100 = ${ans}.`,
    }
  }
  const tenths = randInt(11, 19)
  const ans = (tenths / 10).toFixed(1)
  return {
    questionText: 'What decimal names the location of point P?',
    correctAnswer: ans, acceptableAnswers: [`${tenths}/10`, `1 ${tenths - 10}/10`], answerFormat: 'decimal',
    figureSvg: fractionNumberLine({ min: 0, max: 2, den: 10, labels: 'wholes', points: [{ at: tenths, label: 'P' }] }),
    hint: 'Each whole is cut into 10 equal parts. Start counting tenths at 1.',
    checkWork: `P is 1 whole and ${tenths - 10} ${tenths - 10 === 1 ? 'tenth' : 'tenths'} from 0: 1 + 0.${tenths - 10} = ${ans}.`,
  }
}

function linePointHard(): GeneratedProblem {
  const dec = coin()
  const d = dec ? 10 : pick([4, 6, 8])
  const n = randInt(d + 2, 2 * d - 2)
  const target = dec ? (n / 10).toFixed(1) : coin() ? `${n}/${d}` : fmtFrac(n, d, { mixed: true })
  // Distractor spots: forgot the whole, counted back from 2, one tick off
  const spots = new Set<number>([n])
  for (const s of shuffle([n - d, 3 * d - n, n + 1, n - 1])) {
    if (spots.size < 4 && s > 0 && s < 2 * d && s !== d) spots.add(s)
  }
  while (spots.size < 4) spots.add(randIntExcluding(1, 2 * d - 1, [d, ...spots]))
  const sorted = [...spots].sort((a, b) => a - b)
  // Letter the points in random order: left-to-right lettering made the answer C most of the time.
  const letters = shuffle(['A', 'B', 'C', 'D'])
  const idx = sorted.indexOf(n)
  const fig = fractionNumberLine({ min: 0, max: 2, den: d, labels: 'wholes', points: sorted.map((s, i) => ({ at: s, label: letters[i] })) })
  const mixed = fmtFrac(n, d, { mixed: true })
  return {
    questionText: `Which point is located at ${target}?`,
    choices: ['A', 'B', 'C', 'D'], correctAnswer: letters[idx], answerFormat: 'multiple-choice', figureSvg: fig,
    hint: `Each whole is cut into ${d} equal parts.`,
    checkWork: dec
      ? `${target} = 1 and ${n - 10} tenths. Start at 1 and count ${n - 10} ticks to the right: point ${letters[idx]}.`
      : `${target === mixed ? '' : `${target} = ${mixed}. `}Start at 1 and count ${n - d} parts of 1/${d} to the right: point ${letters[idx]}.`,
  }
}

function lineDistanceHard(): GeneratedProblem {
  const d = pick([3, 4, 5, 6, 8, 10])
  const max = d <= 5 ? 3 : 2
  const [p, q] = distinctInts(2, 1, max * d - 1).sort((a, b) => a - b)
  if (q - p < 2) return lineDistanceHard()
  return {
    questionText: 'How far apart are points A and B? Write your answer as a fraction or mixed number.',
    ...fracAnswer(q - p, d),
    figureSvg: fractionNumberLine({ min: 0, max, den: d, labels: 'wholes', points: [{ at: p, label: 'A' }, { at: q, label: 'B' }] }),
    hint: 'Find how far each point is from 0, then subtract. Or count the parts between them.',
    checkWork: `A is at ${fmtFrac(p, d, { mixed: true })} and B is at ${fmtFrac(q, d, { mixed: true })}. ${q}/${d} − ${p}/${d} = ${fmtBoth(q - p, d)}.`,
  }
}

// ---------------------------------------------------------------------------
// Templates
// ---------------------------------------------------------------------------

export const teks43Templates: ProblemTemplate[] = [
  // 4.3A
  tpl('A-unit-sum-easy', '4.3A', 'Add unit fractions', 'easy', 'fraction', unitSumEasy),
  tpl('A-unit-count-medium', '4.3A', 'Unit fractions in a mixed number', 'medium', 'integer', unitCountMedium),
  tpl('A-unit-expression-hard', '4.3A', 'Fraction as a sum of unit fractions', 'hard', 'multiple-choice', unitExpressionHard),
  tpl('A-unit-laps-hard', '4.3A', 'Unit fraction word problems', 'hard', 'integer', unitLapsHard),
  // 4.3B
  tpl('B-decompose-easy', '4.3B', 'Decompose a fraction', 'easy', 'fraction', decomposeEasy),
  tpl('B-decompose-medium', '4.3B', 'Decompose fractions and mixed numbers', 'medium', 'fraction', decomposeMedium),
  tpl('B-decompose-not-hard', '4.3B', 'Which decomposition is wrong?', 'hard', 'multiple-choice', decomposeHard),
  // 4.3C
  tpl('C-equiv-bars-easy', '4.3C', 'Equivalent fractions with bars', 'easy', 'integer', equivBarsEasy),
  tpl('C-equiv-same-easy', '4.3C', 'Are these fractions equivalent?', 'easy', 'multiple-choice', equivSameEasy),
  tpl('C-equiv-choice-medium', '4.3C', 'Pick the equivalent fraction', 'medium', 'multiple-choice', equivChoiceMedium),
  tpl('C-equiv-missing-medium', '4.3C', 'Missing number in equivalent fractions', 'medium', 'integer', equivMissingMedium),
  tpl('C-equiv-hard', '4.3C', 'Equivalent fractions on a number line', 'hard', 'multiple-choice', equivHard),
  // 4.3D (readiness)
  tpl('D-compare-model-easy', '4.3D', 'Compare fractions with bars', 'easy', 'multiple-choice', compareModelEasy),
  tpl('D-compare-word-easy', '4.3D', 'Who has more?', 'easy', 'multiple-choice', compareWordEasy),
  tpl('D-compare-symbol-medium', '4.3D', 'Compare with >, <, or =', 'medium', 'multiple-choice', compareSymbolMedium),
  tpl('D-order-medium', '4.3D', 'Order three fractions', 'medium', 'multiple-choice', orderMedium),
  tpl('D-true-comparison-hard', '4.3D', 'Which comparison is true?', 'hard', 'multiple-choice', trueComparisonHard),
  tpl('D-farthest-hard', '4.3D', 'Who went the farthest?', 'hard', 'multiple-choice', farthestHard),
  // 4.3E (readiness)
  tpl('E-model-easy', '4.3E', 'Add and subtract with fraction bars', 'easy', 'fraction', addSubModelEasy),
  tpl('E-number-line-easy', '4.3E', 'Hops on a number line', 'easy', 'fraction', addSubLineEasy),
  tpl('E-mixed-medium', '4.3E', 'Add and subtract mixed numbers', 'medium', 'fraction', addSubMixedMedium),
  tpl('E-word-medium', '4.3E', 'Fraction word problems', 'medium', 'fraction', addSubWordMedium),
  tpl('E-two-step-hard', '4.3E', 'Two-step fraction word problems', 'hard', 'fraction', addSubTwoStepHard),
  tpl('E-true-equation-hard', '4.3E', 'Which equation is true?', 'hard', 'multiple-choice', trueEquationHard),
  // 4.3F
  tpl('F-closest-easy', '4.3F', 'Closest to 0, 1/2, or 1?', 'easy', 'multiple-choice', closestEasy),
  tpl('F-estimate-medium', '4.3F', 'Estimate with benchmarks', 'medium', 'multiple-choice', estimateMedium),
  tpl('F-reasonable-hard', '4.3F', 'Is the answer reasonable?', 'hard', 'multiple-choice', reasonableHard),
  // 4.3G
  tpl('G-line-fraction-easy', '4.3G', 'Fractions on a number line', 'easy', 'fraction', lineFractionEasy),
  tpl('G-line-decimal-easy', '4.3G', 'Tenths on a number line', 'easy', 'decimal', lineDecimalEasy),
  tpl('G-line-fraction-medium', '4.3G', 'Fractions greater than 1 on a number line', 'medium', 'fraction', lineFractionMedium),
  tpl('G-line-decimal-medium', '4.3G', 'Decimals on a number line', 'medium', 'decimal', lineDecimalMedium),
  tpl('G-line-point-hard', '4.3G', 'Find the point', 'hard', 'multiple-choice', linePointHard),
  tpl('G-line-distance-hard', '4.3G', 'Distance between points', 'hard', 'fraction', lineDistanceHard),
]
