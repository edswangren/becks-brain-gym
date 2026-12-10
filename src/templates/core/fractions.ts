import type { AnswerFormat, Difficulty, GeneratedProblem, ProblemTemplate } from '../types'
import { CORE_STRAND_ID } from '../../data/core-skills'
import { randInt } from '../../utils/math'
import { coin, distinctInts, fmtFrac, makeChoices, pick, pickNames, shuffle, unitSum } from '../../utils/fraction-helpers'
import { areaModel, circleModels, fractionNumberLine, fractionStrips, stackFigures } from '../../utils/svg-fractions'

// Core skills (Grade 3 foundations, see src/data/core-skills.ts): 3.3A, 3.3D, 3.3F, 3.3H
// strand is CORE_STRAND_ID (0). Easy and medium only. Denominators 2, 3, 4, 6, 8; fractions no bigger than 1.
// Easy = a picture and one step. Medium = what a typical test item at this level looks like.

// ---------------------------------------------------------------------------
// Shared bits
// ---------------------------------------------------------------------------

type Frac = { n: number; d: number }
type Body = Omit<GeneratedProblem, 'answerFormat'>

const show = (f: Frac) => fmtFrac(f.n, f.d)
/** -1, 0, 1 by exact cross-multiplication. */
const cmp = (a: Frac, b: Frac) => Math.sign(a.n * b.d - b.n * a.d)
const SYMBOL: Record<number, string> = { [-1]: '<', 0: '=', 1: '>' }

const UNIT_NAME: Record<number, [string, string]> = {
  2: ['half', 'halves'], 3: ['third', 'thirds'], 4: ['fourth', 'fourths'], 6: ['sixth', 'sixths'], 8: ['eighth', 'eighths'],
}
const plural = (d: number) => UNIT_NAME[d][1]
const cap = (s: string) => s[0].toUpperCase() + s.slice(1)
const parts = (n: number) => `${n} ${n === 1 ? 'part' : 'parts'}`

/** Area-model grid shape for each denominator. */
const GRID: Record<number, [number, number]> = { 2: [1, 2], 3: [1, 3], 4: [2, 2], 6: [2, 3], 8: [2, 4] }

/** Denominator pairs where the second cuts each piece of the first into equal smaller pieces. */
const RELATED: [number, number][] = [[2, 4], [2, 6], [2, 8], [3, 6], [4, 8]]
/** Same pairs, weighted so halves (which only allow 1/2) don't crowd out 2/3 and 3/4. */
const RELATED_MIX: [number, number][] = [...RELATED, [3, 6], [4, 8]]
/** Denominators for "count the pieces" items; thirds only allow 2/3, so they come up less. */
const COUNT_DENS = [3, 4, 4, 6, 6, 8, 8]

/** One whole cut into d parts with n shaded: a bar, a circle, or a rectangle grid. The aria-label never gives the counts. */
function modelFigure(n: number, d: number): string {
  const kind = pick(['bar', 'circle', 'area'] as const)
  const ariaLabel = 'A shape cut into equal parts, with some parts shaded'
  if (kind === 'circle') return circleModels({ parts: d, shaded: n, count: 1, ariaLabel })
  if (kind === 'area') {
    const [rows, cols] = GRID[d]
    return areaModel({ rows, cols, shaded: n, ariaLabel })
  }
  return fractionStrips({ strips: [{ parts: d, shaded: n }], ariaLabel })
}

/**
 * Wrong-answer fractions in the order given, skipping any that are not positive or that have the
 * same value as the answer or an earlier pick (2/4 and 1/2 would both be "right" or both be "wrong").
 */
function fracDistractors(correct: Frac, candidates: Frac[], max = 3): string[] {
  const seen = new Set([(correct.n / correct.d).toFixed(6)])
  const out: string[] = []
  for (const f of candidates) {
    if (out.length >= max) break
    if (!(f.n > 0 && f.d > 0)) continue
    const key = (f.n / f.d).toFixed(6)
    if (seen.has(key)) continue
    seen.add(key)
    out.push(show(f))
  }
  return out
}

function mc(questionText: string, correct: string, distractors: string[], hint: string, checkWork: string, figureSvg?: string): Body {
  const { options } = makeChoices(correct, distractors)
  return { questionText, choices: options, correctAnswer: correct, hint, checkWork, figureSvg }
}

/** >, <, = with the buttons in a fixed order so they don't jump around between reps. */
function symbolProblem(questionText: string, a: Frac, b: Frac, hint: string, figureSvg?: string): Body {
  return { questionText, choices: ['<', '=', '>'], correctAnswer: SYMBOL[cmp(a, b)], hint, checkWork: compareReason(a, b), figureSvg }
}

function tpl(code: string, slug: string, title: string, difficulty: Difficulty, answerFormat: AnswerFormat, generate: () => Body): ProblemTemplate {
  return {
    id: `core-${code}-${slug}`, teksCode: code, strand: CORE_STRAND_ID, title, difficulty, answerFormat,
    generate: () => ({ ...generate(), answerFormat }),
  }
}

// ---------------------------------------------------------------------------
// 3.3A Name the fraction (pictures, number lines, what 1/b means)
// ---------------------------------------------------------------------------

/** n of d, with a unit fraction about a third of the time. */
function shadedFrac(dens: number[]): Frac {
  const d = pick(dens)
  const n = Math.random() < 0.3 ? 1 : randInt(1, d - 1)
  return { n, d }
}

function shadedTyped(): Body {
  const { n, d } = shadedFrac([2, 3, 4, 6, 8])
  return {
    questionText: 'What fraction of the shape is shaded?',
    correctAnswer: fmtFrac(n, d), figureSvg: modelFigure(n, d),
    hint: 'Count all the equal parts for the bottom number. Count the shaded parts for the top number.',
    checkWork: `There are ${d} equal parts. ${n} ${n === 1 ? 'is' : 'are'} shaded. So ${n}/${d} is shaded.`,
  }
}

function shadedChoice(): Body {
  const { n, d } = shadedFrac([3, 4, 6, 8])
  const correct = { n, d }
  const distractors = fracDistractors(correct, [
    { n: d - n, d }, // counted the parts that are not shaded
    { n: d, d: n }, // top and bottom swapped
    ...(n > 1 ? [{ n: 1, d }] : []), // named one part
    ...(d - n > 1 && d - n !== n ? [{ n, d: d - n }] : []), // shaded over not shaded
  ])
  return mc(
    'What fraction of the shape is shaded?', show(correct), distractors,
    'The bottom number is how many equal parts in all. The top number is how many are shaded.',
    `There are ${d} equal parts in all, and ${n} ${n === 1 ? 'is' : 'are'} shaded. So the fraction is ${n}/${d}.`,
    modelFigure(n, d),
  )
}

function lineTyped(): Body {
  const d = pick([2, 3, 4, 6, 8])
  const n = randInt(1, d - 1)
  return {
    questionText: 'What fraction does point P show?',
    correctAnswer: fmtFrac(n, d),
    figureSvg: fractionNumberLine({ min: 0, max: 1, den: d, labels: 'ends', points: [{ at: n, label: 'P' }], ariaLabel: 'Number line from 0 to 1 with point P' }),
    hint: 'Count the spaces from 0 to 1, not the tick marks. Then count the spaces from 0 to P.',
    checkWork: `0 to 1 has ${d} equal spaces, so each space is 1/${d}. P is ${n} ${n === 1 ? 'space' : 'spaces'} from 0. P shows ${n}/${d}.`,
  }
}

function lineChoice(): Body {
  const d = pick([3, 4, 6, 8])
  const n = randInt(1, d - 1)
  const correct = { n, d }
  const distractors = fracDistractors(correct, [
    { n, d: d + 1 }, // counted tick marks instead of spaces
    { n: n + 1, d: d + 1 }, // counted tick marks, starting with the one at 0
    { n: d - n, d }, // counted back from 1
    { n: d, d: n }, // swapped
  ])
  return mc(
    'Point P is on the number line. What fraction does point P show?', show(correct), distractors,
    'Count the equal spaces between 0 and 1. Do not count the tick marks.',
    `There are ${d} equal spaces from 0 to 1, so each space is 1/${d}. P is ${n} ${n === 1 ? 'space' : 'spaces'} past 0, so P is at ${n}/${d}.`,
    fractionNumberLine({ min: 0, max: 1, den: d, labels: 'ends', points: [{ at: n, label: 'P' }], ariaLabel: 'Number line from 0 to 1 with point P' }),
  )
}

const NAME_STORIES: ((name: string, n: number, d: number) => { setup: string; has: string; hasNot: string })[] = [
  (name, n, d) => ({
    setup: `${name}'s garden has ${d} equal sections. ${name} plants tomatoes in ${n} ${n === 1 ? 'section' : 'sections'}.`,
    has: 'What fraction of the garden has tomatoes?', hasNot: 'What fraction of the garden does NOT have tomatoes?',
  }),
  (name, n, d) => ({
    setup: `A pan of cornbread is cut into ${d} equal pieces. ${name} eats ${n} ${n === 1 ? 'piece' : 'pieces'}.`,
    has: `What fraction of the pan does ${name} eat?`, hasNot: 'What fraction of the pan is left?',
  }),
  (name, n, d) => ({
    setup: `A pizza is cut into ${d} equal slices. ${name} eats ${n} ${n === 1 ? 'slice' : 'slices'}.`,
    has: `What fraction of the pizza does ${name} eat?`, hasNot: 'What fraction of the pizza is left?',
  }),
  (name, n, d) => ({
    setup: `A poster is split into ${d} equal parts. ${name} colors ${n} ${n === 1 ? 'part' : 'parts'} blue.`,
    has: 'What fraction of the poster is blue?', hasNot: 'What fraction of the poster is NOT blue?',
  }),
]

function nameWord(): Body {
  const d = pick([3, 4, 6, 8])
  const n = Math.random() < 0.3 ? 1 : randInt(1, d - 1)
  const [name] = pickNames(1)
  const s = pick(NAME_STORIES)(name, n, d)
  const left = coin()
  const ans = left ? d - n : n
  return {
    questionText: `${s.setup} ${left ? s.hasNot : s.has}`,
    correctAnswer: fmtFrac(ans, d),
    hint: left
      ? `How many equal parts in all? Take away the ${n}.`
      : 'How many equal parts in all? That is the bottom number.',
    checkWork: left
      ? `There are ${d} equal parts. Take away the ${n}: ${d} − ${n} = ${ans}. So the answer is ${ans}/${d}.`
      : `There are ${d} equal parts in all, so the bottom number is ${d}. The story is about ${parts(n)}, so the top number is ${n}. The answer is ${n}/${d}.`,
  }
}

// ---------------------------------------------------------------------------
// 3.3D Unit fractions: a/b is a copies of 1/b
// ---------------------------------------------------------------------------

function countUnits(): Body {
  const d = pick(COUNT_DENS)
  const n = randInt(2, d - 1)
  return {
    questionText: `How many 1/${d} parts make ${n}/${d}?`,
    correctAnswer: String(n), figureSvg: modelFigure(n, d),
    hint: `Each shaded part is 1/${d}. Count the shaded parts.`,
    checkWork: `${n}/${d} = ${unitSum(n, d)}. That is ${n} parts of 1/${d}.`,
  }
}

function sumToFraction(): Body {
  const d = pick(COUNT_DENS)
  const n = randInt(2, Math.min(d - 1, 5))
  return {
    questionText: `Write ${unitSum(n, d)} as one fraction.`,
    correctAnswer: fmtFrac(n, d), figureSvg: modelFigure(n, d),
    hint: `Count how many 1/${d} parts you are adding. The bottom number stays ${d}.`,
    checkWork: `There are ${n} parts of 1/${d}. ${unitSum(n, d)} = ${n}/${d}.`,
  }
}

function whichSum(): Body {
  const d = pick([3, 4, 6, 8])
  const n = randInt(2, Math.min(d - 1, 5))
  const candidates = [
    unitSum(n + 1, d), // one piece too many
    unitSum(n, n), // used the top number as the piece size
  ]
  if (d <= 6) candidates.push(unitSum(d, n)) // top and bottom swapped
  if (n >= 3) candidates.push(unitSum(n - 1, d)) // one piece too few
  return mc(
    `Which is the same as ${n}/${d}?`, unitSum(n, d), shuffle(candidates).slice(0, 3),
    `${n}/${d} means ${n} parts, and each part is 1/${d}.`,
    `${n}/${d} is ${n} parts of 1/${d}: ${unitSum(n, d)}.`,
  )
}

const POUR_STORIES: ((name: string, d: number, n: number) => { q: string; unit: string })[] = [
  (name, d, n) => ({ q: `${name} pours 1/${d} cup of water into a bowl ${n} times. How much water is in the bowl?`, unit: 'cup' }),
  (name, d, n) => ({ q: `${name} walks 1/${d} mile around the track ${n} times. How far does ${name} walk?`, unit: 'mile' }),
  (name, d, n) => ({ q: `${name} adds 1/${d} cup of oats to a bowl ${n} times. How many cups of oats are in the bowl?`, unit: 'cup' }),
]

function addUnitsStory(): Body {
  const d = pick([3, 4, 6, 8])
  const n = randInt(2, Math.min(d - 1, 5))
  const [name] = pickNames(1)
  const { q, unit } = pick(POUR_STORIES)(name, d, n)
  const u = (f: Frac) => `${show(f)} ${f.n / f.d > 1 ? `${unit}s` : unit}`
  const correct = { n, d }
  const wrong = [
    { n, d: n * d }, // added the bottom numbers too: 1/4 + 1/4 = 2/8
    { n: d, d: n }, // swapped
    { n: n + 1, d }, // counted one extra
  ].filter((f) => f.n * correct.d !== correct.n * f.d)
  return mc(
    q, u(correct), wrong.map(u),
    `Each time adds 1/${d}. Count the times. Does the bottom number change?`,
    `${unitSum(n, d)} = ${n}/${d}. Add the top numbers. The bottom number stays ${d} because the parts are still ${plural(d)}.`,
  )
}

const SCOOP_STORIES: ((name: string, d: number, n: number) => string)[] = [
  (name, d, n) => `${name} needs ${n}/${d} cup of rice. The only scoop holds 1/${d} cup. How many scoops does ${name} need?`,
  (name, d, n) => `${name} hikes a trail that is ${n}/${d} mile long. There is a sign every 1/${d} mile. How many 1/${d}-mile parts are on the trail?`,
  (name, d, n) => `${name} has ${n}/${d} of a pan of brownies. Each piece is 1/${d} of the pan. How many pieces does ${name} have?`,
]

function scoops(): Body {
  const d = pick([3, 4, 6, 8])
  const n = randInt(2, d - 1)
  const [name] = pickNames(1)
  return {
    questionText: pick(SCOOP_STORIES)(name, d, n),
    correctAnswer: String(n),
    hint: `How many 1/${d} parts are in ${n}/${d}? Look at the top number.`,
    checkWork: `${n}/${d} = ${unitSum(n, d)}. That is ${n} parts of 1/${d}.`,
  }
}

// ---------------------------------------------------------------------------
// 3.3F Equal fractions (models and number lines)
// ---------------------------------------------------------------------------

function equivBlank(): Body {
  const [d1, d2] = pick(RELATED)
  const k = d2 / d1
  const a = randInt(1, d1 - 1)
  return {
    questionText: `Use the bars. ${a}/${d1} = ___/${d2}. What number goes in the blank?`,
    correctAnswer: String(a * k),
    figureSvg: fractionStrips({ strips: [{ parts: d1, shaded: a }, { parts: d2, shaded: 0 }] }),
    hint: 'Find where the shading ends on the top bar. Count the bottom-bar parts up to that spot.',
    checkWork: `Each 1/${d1} lines up with ${k} ${plural(d2)}. ${a} × ${k} = ${a * k}, so ${a}/${d1} = ${a * k}/${d2}.`,
  }
}

function equivPickBar(): Body {
  const [d1, d2] = pick(RELATED)
  const k = d2 / d1
  const a = randInt(1, d1 - 1)
  const right = a * k
  // Wrong bars: shaded the same number of parts as the top bar, or one part off.
  const wrong = [...new Set([a, right - 1, right + 1])].filter((s) => s > 0 && s < d2 && s !== right)
  const shadings = shuffle([right, ...shuffle(wrong).slice(0, 2)])
  const letters = ['A', 'B', 'C'].slice(0, shadings.length)
  const answer = letters[shadings.indexOf(right)]
  return {
    questionText: `The top bar shows ${a}/${d1}. Which bar shows the same amount?`,
    choices: letters, correctAnswer: answer,
    figureSvg: fractionStrips({
      strips: [{ parts: d1, shaded: a, label: `${a}/${d1}` }, ...shadings.map((s, i) => ({ parts: d2, shaded: s, label: letters[i] }))],
    }),
    hint: 'Find the bar whose shading ends in the same place as the top bar.',
    checkWork: `Bar ${answer} has ${right} of ${d2} parts shaded. ${right}/${d2} = ${a}/${d1}, so the shading ends in the same place.`,
  }
}

function equivCandidates(a: number, d1: number, d2: number): Frac[] {
  const k = d2 / d1
  return shuffle([
    { n: a, d: d2 }, // kept the same top number
    { n: a + (d2 - d1), d: d2 }, // added the same number to top and bottom
    { n: a * k + 1, d: d2 }, // one tick off
    { n: a * k - 1, d: d2 },
  ]).filter((f) => f.n <= f.d)
}

function equivLines(): Body {
  const [d1, d2] = pick(RELATED_MIX)
  const k = d2 / d1
  const a = randInt(1, d1 - 1)
  const correct = { n: a * k, d: d2 }
  const figure = stackFigures([
    fractionNumberLine({ min: 0, max: 1, den: d1, labels: 'all', points: [{ at: a }] }),
    fractionNumberLine({ min: 0, max: 1, den: d2, labels: 'all' }),
  ], `Two number lines from 0 to 1 of the same length, one in ${plural(d1)} and one in ${plural(d2)}. A point is marked on the top line.`)
  return mc(
    `The two number lines are the same length. Which fraction is equal to ${a}/${d1}?`,
    show(correct), fracDistractors(correct, equivCandidates(a, d1, d2)),
    `Find ${a}/${d1} on the top line. Look straight down to the bottom line.`,
    `${a}/${d1} and ${a * k}/${d2} are at the same spot. Each 1/${d1} is ${k} ${plural(d2)}, so ${a}/${d1} = ${a * k}/${d2}.`,
    figure,
  )
}

function equivChoice(): Body {
  const [d1, d2] = pick(RELATED_MIX)
  const k = d2 / d1
  const a = randInt(1, d1 - 1)
  if (coin()) {
    // Small pieces to big: 6/8 = 3/4
    const correct = { n: a, d: d1 }
    const big = a * k
    const distractors = fracDistractors(correct, shuffle([
      { n: big, d: d1 }, // kept the same top number
      { n: a, d: d2 }, // changed the top number but kept the bottom
      { n: big - (d2 - d1), d: d1 }, // took the same number off top and bottom
      { n: a + 1, d: d1 },
    ]).filter((f) => f.n < f.d || f.n === big))
    return mc(
      `Which fraction is equal to ${big}/${d2}?`, show(correct), distractors,
      `Picture ${big}/${d2} on a bar. Now put every ${k} small parts together into one bigger part.`,
      `${k} ${plural(d2)} make 1/${d1}. ${big} ÷ ${k} = ${a}, so ${big}/${d2} = ${a}/${d1}.`,
    )
  }
  const correct = { n: a * k, d: d2 }
  return mc(
    `Which fraction is equal to ${a}/${d1}?`, show(correct), fracDistractors(correct, equivCandidates(a, d1, d2)),
    `Picture ${a}/${d1} on a bar. Now cut every part into ${k} equal pieces.`,
    `Cut each 1/${d1} into ${k} pieces, so each 1/${d1} is ${k} ${plural(d2)}. ${a} × ${k} = ${a * k}. So ${a}/${d1} = ${a * k}/${d2}.`,
  )
}

// ---------------------------------------------------------------------------
// 3.3H Compare fractions with the same top or the same bottom number
// ---------------------------------------------------------------------------

/** Two different fractions sharing a denominator or a numerator, in random order. */
function comparePair(): [Frac, Frac] {
  if (coin()) {
    const d = pick([3, 4, 6, 8])
    const [x, y] = distinctInts(2, 1, d - 1)
    return [{ n: x, d }, { n: y, d }]
  }
  const n = pick([1, 1, 2, 2, 3])
  const [d1, d2] = shuffle([2, 3, 4, 6, 8].filter((d) => d > n)).slice(0, 2)
  return [{ n, d: d1 }, { n, d: d2 }]
}

function compareReason(a: Frac, b: Frac): string {
  const s = SYMBOL[cmp(a, b)]
  const both = `So ${show(a)} ${s} ${show(b)}.`
  if (a.d === b.d) return `Both are ${plural(a.d)}, so the parts are the same size. ${a.n} ${s} ${b.n}. ${both}`
  const [big, small] = a.d < b.d ? [a.d, b.d] : [b.d, a.d]
  return `Both have ${parts(a.n)}. ${cap(plural(big))} are bigger than ${plural(small)}. ${both}`
}

function compareBars(): Body {
  const [a, b] = comparePair()
  return symbolProblem(
    `The bars are the same size. Compare: ${show(a)} ___ ${show(b)}`, a, b,
    'Which shaded part is longer?',
    fractionStrips({ strips: [{ parts: a.d, shaded: a.n, label: show(a) }, { parts: b.d, shaded: b.n, label: show(b) }] }),
  )
}

const SNACKS = ['granola bar', 'fruit strip', 'sub sandwich', 'pan of cornbread', 'chocolate bar']

function whoAteMore(): Body {
  const [a, b] = comparePair()
  const [x, y] = pickNames(2)
  const snack = pick(SNACKS)
  const winner = cmp(a, b) > 0 ? x : y
  const same = 'They ate the same amount'
  return mc(
    `${x} ate ${show(a)} of a ${snack}. ${y} ate ${show(b)} of a same-size ${snack}. Who ate more?`,
    winner, [winner === x ? y : x, same],
    'Look at the bars. Whose shaded part is longer?',
    `${compareReason(a, b)} ${winner} ate more.`,
    fractionStrips({ strips: [{ parts: a.d, shaded: a.n, label: x }, { parts: b.d, shaded: b.n, label: y }] }),
  )
}

function compareSymbol(): Body {
  const [a, b] = comparePair()
  return symbolProblem(
    `Compare: ${show(a)} ___ ${show(b)}`, a, b,
    'Same bottom number? Compare the top numbers. Same top number? Think about which pieces are bigger.',
  )
}

/** A false statement kids often believe. */
function falseStatement(kind: number): string {
  if (kind === 0) {
    // bigger bottom number means bigger fraction
    const n = pick([1, 1, 2, 3])
    const [lo, hi] = shuffle([2, 3, 4, 6, 8].filter((d) => d > n)).slice(0, 2).sort((p, q) => p - q)
    return coin() ? `${n}/${hi} > ${n}/${lo}` : `${n}/${lo} < ${n}/${hi}`
  }
  if (kind === 1) {
    // same bottom number, sign flipped
    const d = pick([3, 4, 6, 8])
    const [x, y] = distinctInts(2, 1, d - 1).sort((p, q) => p - q)
    return coin() ? `${x}/${d} > ${y}/${d}` : `${y}/${d} < ${x}/${d}`
  }
  // same top number, so "the same"
  const n = pick([1, 2])
  const [d1, d2] = shuffle([3, 4, 6, 8]).slice(0, 2)
  return `${n}/${d1} = ${n}/${d2}`
}

function trueComparison(): Body {
  const [a, b] = comparePair()
  const correct = `${show(a)} ${SYMBOL[cmp(a, b)]} ${show(b)}`
  const wrong = new Set<string>()
  for (let kind = 0; wrong.size < 3; kind = (kind + 1) % 3) wrong.add(falseStatement(kind))
  return mc(
    'Which comparison is true?', correct, [...wrong],
    'Same bottom number: more parts is more. Same top number: bigger parts is more. Halves are bigger than eighths.',
    `${correct} is true. ${compareReason(a, b)}`,
  )
}

// ---------------------------------------------------------------------------
// Registry
// ---------------------------------------------------------------------------

export const coreFractionTemplates: ProblemTemplate[] = [
  // 3.3A
  tpl('3.3A', 'shaded', 'What fraction is shaded?', 'easy', 'fraction', shadedTyped),
  tpl('3.3A', 'shaded-choice', 'Pick the shaded fraction', 'easy', 'multiple-choice', shadedChoice),
  tpl('3.3A', 'line', 'Fractions on a number line', 'easy', 'fraction', lineTyped),
  tpl('3.3A', 'line-choice', 'Find the point', 'medium', 'multiple-choice', lineChoice),
  tpl('3.3A', 'word', 'Fraction stories', 'medium', 'fraction', nameWord),
  // 3.3D
  tpl('3.3D', 'count-units', 'Count the pieces', 'easy', 'integer', countUnits),
  tpl('3.3D', 'sum-to-fraction', 'Add up the pieces', 'easy', 'fraction', sumToFraction),
  tpl('3.3D', 'which-sum', 'Break apart a fraction', 'medium', 'multiple-choice', whichSum),
  tpl('3.3D', 'add-story', 'Pieces add up', 'medium', 'multiple-choice', addUnitsStory),
  tpl('3.3D', 'scoops', 'How many pieces?', 'medium', 'integer', scoops),
  // 3.3F
  tpl('3.3F', 'bars-blank', 'Match the bars', 'easy', 'integer', equivBlank),
  tpl('3.3F', 'pick-bar', 'Same amount', 'easy', 'multiple-choice', equivPickBar),
  tpl('3.3F', 'number-lines', 'Equal fractions on number lines', 'medium', 'multiple-choice', equivLines),
  tpl('3.3F', 'choice', 'Find the equal fraction', 'medium', 'multiple-choice', equivChoice),
  // 3.3H
  tpl('3.3H', 'bars', 'Compare with bars', 'easy', 'multiple-choice', compareBars),
  tpl('3.3H', 'who-more', 'Who ate more?', 'easy', 'multiple-choice', whoAteMore),
  tpl('3.3H', 'symbol', 'Compare: <, =, >', 'medium', 'multiple-choice', compareSymbol),
  tpl('3.3H', 'true-statement', 'Which is true?', 'medium', 'multiple-choice', trueComparison),
]
