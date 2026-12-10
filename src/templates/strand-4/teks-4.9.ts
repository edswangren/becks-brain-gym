import type { AnswerFormat, Difficulty, GeneratedProblem, ProblemTemplate } from '../types'
import { randInt } from '../../utils/math'
import { coin, fmtFrac, makeChoices, pick, shuffle, LETTERS } from '../../utils/fraction-helpers'
import { dataDotPlot, dotPlotChoices, stemLeafChoices, stemRows } from '../../utils/svg-data'
import { stackFigures } from '../../utils/svg-fractions'
import { frequencyTable, stemAndLeaf } from '../../utils/svg'

// TEKS 4.9 — Data analysis (strand 4)
// 4.9A make frequency tables, dot plots, stem-and-leaf plots (readiness)
// 4.9B solve one- and two-step problems with those displays
// Data sets use whole numbers and fractions (lengths in eighths or fourths of an inch, like the line plots in Bridges Units 4 and 6).

function tpl(id: string, teksCode: string, title: string, difficulty: Difficulty, answerFormat: AnswerFormat, generate: () => GeneratedProblem): ProblemTemplate {
  return { id: `4.9-${id}`, teksCode, strand: 4, title, difficulty, answerFormat, generate }
}

/** Multiple choice where the options are figure panels labeled A, B, C, ... in the figure. */
function letterProblem(questionText: string, count: number, letter: string, hint: string, checkWork: string, figureSvg: string): GeneratedProblem {
  return {
    questionText, choices: LETTERS.slice(0, count), correctAnswer: letter, answerFormat: 'multiple-choice', figureSvg,
    hint, checkWork,
  }
}

// ---------------------------------------------------------------------------
// Data sets for dot plots
// ---------------------------------------------------------------------------

interface DotContext {
  title: string
  axis: string
  /** Plural noun for one data point ("students", "beetles"). */
  things: string
  /** Sentence that introduces the list: "The list shows ..." */
  intro: string
  /** Denominator for fraction data, or 1 for whole numbers. */
  den: number
  /** Allowed first category (in units of 1/den) and number of categories. */
  start: [number, number]
  size: [number, number]
  /** Unit word after a value ("inch", "push-ups"). */
  unit?: [string, string]
  /** Whole-number data: "did 9 push-ups" for a value. Fraction data: unused. */
  did?: (v: number) => string
  /** Fraction data: what is measured ("length", "rainfall", "amount of trail mix"). */
  measure?: string
}

const pl = (v: number, one: string, many: string) => `${v} ${v === 1 ? one : many}`

const WHOLE_CONTEXTS: DotContext[] = [
  { title: 'Push-Ups in One Minute', axis: 'Number of push-ups', things: 'students', intro: 'how many push-ups each student did in one minute', den: 1, start: [5, 12], size: [5, 7], did: (v) => `did ${pl(v, 'push-up', 'push-ups')}` },
  { title: 'Goals Scored', axis: 'Goals per game', things: 'games', intro: 'how many goals the Titans soccer team scored in each game', den: 1, start: [0, 1], size: [5, 6], did: (v) => `had ${pl(v, 'goal', 'goals')}` },
  { title: 'Books Read in November', axis: 'Number of books', things: 'students', intro: 'how many books each student read in November', den: 1, start: [0, 2], size: [5, 7], did: (v) => `read ${pl(v, 'book', 'books')}` },
  { title: 'Tacos Eaten at the Party', axis: 'Number of tacos', things: 'friends', intro: 'how many tacos each friend ate at a party', den: 1, start: [1, 2], size: [4, 6], did: (v) => `ate ${pl(v, 'taco', 'tacos')}` },
  { title: 'Laps Around the Track', axis: 'Number of laps', things: 'runners', intro: 'how many laps each runner finished', den: 1, start: [3, 8], size: [5, 7], did: (v) => `ran ${pl(v, 'lap', 'laps')}` },
]

const FRACTION_CONTEXTS: DotContext[] = [
  { title: 'Beetle Lengths', axis: 'Length (inches)', things: 'beetles', intro: 'the lengths of beetles the class found, in inches', den: 8, start: [1, 3], size: [5, 7], unit: ['inch', 'inches'], measure: 'length' },
  { title: 'Leaf Lengths', axis: 'Length (inches)', things: 'leaves', intro: 'the lengths of leaves Beck collected, in inches', den: 8, start: [6, 10], size: [5, 6], unit: ['inch', 'inches'], measure: 'length' },
  { title: 'Rainfall Each Week', axis: 'Rain (inches)', things: 'weeks', intro: 'how much rain fell in Austin each week, in inches', den: 4, start: [0, 2], size: [5, 7], unit: ['inch', 'inches'], measure: 'rainfall' },
  { title: 'Trail Mix Servings', axis: 'Trail mix (cups)', things: 'bags', intro: 'how much trail mix is in each bag, in cups', den: 4, start: [1, 2], size: [4, 6], unit: ['cup', 'cups'], measure: 'amount' },
  { title: 'Caterpillar Lengths', axis: 'Length (inches)', things: 'caterpillars', intro: 'the lengths of caterpillars in the class garden, in inches', den: 8, start: [4, 8], size: [5, 7], unit: ['inch', 'inches'], measure: 'length' },
]

interface DotData {
  ctx: DotContext
  /** Value of each category, in units of 1/den. */
  units: number[]
  labels: string[]
  counts: number[]
}

/** Label for a value in units of 1/den: whole numbers stay whole, fractions keep the same denominator ("1 3/8"). */
function unitLabel(u: number, den: number): string {
  return den === 1 ? String(u) : fmtFrac(u, den, { mixed: true })
}

function makeDotData(ctx: DotContext, opts: { total: [number, number]; maxCount: number; endsFilled?: boolean; repeats?: boolean }): DotData {
  for (;;) {
    const n = randInt(ctx.size[0], ctx.size[1])
    const s = randInt(ctx.start[0], ctx.start[1])
    const units = Array.from({ length: n }, (_, i) => s + i)
    const counts = units.map(() => randInt(0, opts.maxCount))
    if (opts.endsFilled !== false) {
      counts[0] = Math.max(counts[0], 1)
      counts[n - 1] = Math.max(counts[n - 1], 1)
    }
    const total = counts.reduce((a, b) => a + b, 0)
    if (total < opts.total[0] || total > opts.total[1]) continue
    if (opts.repeats !== false && counts.filter((c) => c >= 2).length < 2) continue
    return { ctx, units, labels: units.map((u) => unitLabel(u, ctx.den)), counts }
  }
}

function dataList(d: DotData): string[] {
  return shuffle(d.units.flatMap((u, i) => Array.from({ length: d.counts[i] }, () => unitLabel(u, d.ctx.den))))
}

function plotOf(d: DotData): string {
  return dataDotPlot({ categories: d.labels, counts: d.counts, title: d.ctx.title, axisLabel: d.ctx.axis })
}

/** Wrong dot plots kids make from a list: dropped repeats, a missed value, a dot in the wrong column, an extra dot. */
function dotDistractors(counts: number[]): number[][] {
  const key = (c: number[]) => c.join(',')
  const seen = new Set([key(counts)])
  const out: number[][] = []
  const add = (c: number[]) => {
    if (!seen.has(key(c)) && c.every((x) => x >= 0 && x <= 8)) {
      seen.add(key(c))
      out.push(c)
    }
  }
  add(counts.map((c) => (c > 0 ? 1 : 0)))
  const tries: (() => number[])[] = [
    () => {
      const i = pick(counts.map((c, k) => (c >= 1 ? k : -1)).filter((k) => k >= 0))
      return counts.map((c, k) => (k === i ? c - 1 : c))
    },
    () => {
      const i = pick(counts.map((c, k) => (c >= 1 ? k : -1)).filter((k) => k >= 0))
      const j = i === 0 ? 1 : i === counts.length - 1 ? i - 1 : i + pick([-1, 1])
      return counts.map((c, k) => (k === i ? c - 1 : k === j ? c + 1 : c))
    },
    () => {
      const i = randInt(0, counts.length - 1)
      return counts.map((c, k) => (k === i ? c + 1 : c))
    },
  ]
  let guard = 0
  while (out.length < 3 && guard++ < 100) add(pick(tries)())
  return out.slice(0, 3)
}

function whichDotPlot(ctx: DotContext, total: [number, number]): GeneratedProblem {
  const d = makeDotData(ctx, { total, maxCount: 4 })
  const distractors = dotDistractors(d.counts)
  const order = shuffle([d.counts, ...distractors])
  const idx = order.indexOf(d.counts)
  const list = dataList(d)
  return letterProblem(
    `The list shows ${ctx.intro}: ${list.join(', ')}. Which dot plot shows this data?`,
    order.length, LETTERS[idx],
    'Count how many times each number is in the list. Repeated numbers get a dot every time.',
    `Count each value: ${d.labels.map((l, i) => `${l} → ${d.counts[i]}`).join(', ')}. That is ${list.length} dots in all, matching plot ${LETTERS[idx]}.`,
    dotPlotChoices({ categories: d.labels, options: order, axisLabel: ctx.axis }),
  )
}

// ---------------------------------------------------------------------------
// Stem-and-leaf data
// ---------------------------------------------------------------------------

interface StemContext {
  intro: string
  title: string
  things: string
  range: [number, number]
}

const STEM_CONTEXTS: StemContext[] = [
  { intro: 'the scores on a math quiz game', title: 'Quiz Game Scores', things: 'scores', range: [52, 99] },
  { intro: 'how many jumping jacks each student did in one minute', title: 'Jumping Jacks', things: 'students', range: [21, 69] },
  { intro: 'the heights of bluebonnets in the school garden, in centimeters', title: 'Bluebonnet Heights (cm)', things: 'bluebonnets', range: [18, 49] },
  { intro: 'the points the Titans basketball team scored in each game', title: 'Points per Game', things: 'games', range: [31, 68] },
  { intro: 'the minutes each student spent reading on Saturday', title: 'Minutes Spent Reading', things: 'students', range: [12, 58] },
]

function makeStemData(ctx: StemContext, count: [number, number], stems: [number, number]): number[] {
  for (;;) {
    const nStems = randInt(stems[0], stems[1])
    const lo = Math.floor(ctx.range[0] / 10)
    const hi = Math.floor(ctx.range[1] / 10)
    const s0 = randInt(lo, Math.max(lo, hi - nStems + 1))
    const n = randInt(count[0], count[1])
    const vals: number[] = []
    for (let i = 0; i < n; i++) {
      const stem = randInt(s0, s0 + nStems - 1)
      vals.push(stem * 10 + randInt(0, 9))
    }
    // a repeated value, every stem used, no stem with more than 7 leaves
    const v = vals.sort((a, b) => a - b)
    const hasRepeat = v.some((x, i) => i > 0 && x === v[i - 1])
    const rows = stemRows(v)
    if (!hasRepeat || rows.leaves.some((l) => l.length === 0 || l.length > 7)) continue
    if (v[0] < ctx.range[0] - 9 || v[v.length - 1] > ctx.range[1] + 9) continue
    return v
  }
}

const keyFor = (vals: number[]) => `Key: ${Math.floor(vals[0] / 10)} | ${vals[0] % 10} = ${vals[0]}`

// ---------------------------------------------------------------------------
// 4.9A Make data displays (readiness)
// ---------------------------------------------------------------------------

function dotPlotMatchEasy(): GeneratedProblem {
  return whichDotPlot(pick(WHOLE_CONTEXTS), [8, 11])
}

function dotPlotMatchFractionMedium(): GeneratedProblem {
  return whichDotPlot(pick(FRACTION_CONTEXTS), [9, 12])
}

const CATEGORY_SETS = [
  { q: 'favorite snack', items: ['Tacos', 'Pizza', 'Nachos', 'Kolaches'], who: 'students' },
  { q: 'favorite workout', items: ['Push-ups', 'Squats', 'Planks', 'Jumping jacks'], who: 'gym members' },
  { q: 'favorite sport', items: ['Soccer', 'Baseball', 'Football', 'Swimming'], who: 'students' },
  { q: 'favorite field trip', items: ['Zoo', 'Museum', 'Lake Travis', 'Capitol'], who: 'students' },
  { q: 'pet at home', items: ['Dog', 'Cat', 'Fish', 'Lizard'], who: 'students' },
]

function frequencyCountEasy(): GeneratedProblem {
  const set = pick(CATEGORY_SETS)
  const counts = set.items.map(() => randInt(1, 6))
  const list = shuffle(set.items.flatMap((it, i) => Array.from({ length: counts[i] }, () => it)))
  const ask = randInt(0, set.items.length - 1)
  return {
    questionText: `Some ${set.who} told their ${set.q}: ${list.join(', ')}. Complete the frequency table. What number goes in the ${set.items[ask]} row?`,
    correctAnswer: String(counts[ask]), answerFormat: 'integer',
    figureSvg: frequencyTable({
      headers: [set.q[0].toUpperCase() + set.q.slice(1), 'Number of ' + set.who],
      rows: set.items.map((it, i) => [it, i === ask ? '?' : counts[i]] as [string, number | string]),
    }),
    hint: `Go through the list and make a tally mark each time you see ${set.items[ask]}.`,
    checkWork: `${set.items[ask]} shows up ${counts[ask]} time${counts[ask] === 1 ? '' : 's'} in the list. Check: the table adds to ${list.length}, the number of answers in the list.`,
  }
}

function stemPlotMatchMedium(): GeneratedProblem {
  const ctx = pick(STEM_CONTEXTS)
  const vals = makeStemData(ctx, [9, 12], [3, 4])
  const lo = Math.floor(vals[0] / 10)
  const hi = Math.floor(vals[vals.length - 1] / 10)
  const rows = (v: number[]) => stemRows(v, lo, hi)
  const correct = rows(vals)
  const key = (r: ReturnType<typeof rows>) => r.leaves.map((l) => l.join('')).join('|')
  const options = [correct]
  const seen = new Set([key(correct)])
  const tryAdd = (v: number[]) => {
    const r = rows(v)
    if (!seen.has(key(r)) && r.leaves.every((l) => l.length <= 9)) {
      seen.add(key(r))
      options.push(r)
    }
  }
  tryAdd([...new Set(vals)]) // dropped repeats
  let guard = 0
  while (options.length < 4 && guard++ < 50) {
    const kind = randInt(0, 1)
    const i = randInt(0, vals.length - 1)
    if (kind === 0) {
      // a value left out (not the repeated one, so it differs from "dropped repeats")
      if (vals.filter((x) => x === vals[i]).length > 1) continue
      tryAdd(vals.filter((_, k) => k !== i))
    } else {
      // one leaf written on the wrong stem
      const moved = vals[i] + pick([-10, 10])
      if (Math.floor(moved / 10) < lo || Math.floor(moved / 10) > hi) continue
      tryAdd(vals.map((x, k) => (k === i ? moved : x)))
    }
  }
  const order = shuffle(options)
  const idx = order.indexOf(correct)
  return letterProblem(
    `The list shows ${ctx.intro}: ${shuffle(vals).join(', ')}. Which stem-and-leaf plot shows this data?`,
    order.length, LETTERS[idx],
    'The tens digit is the stem and the ones digit is the leaf. Every number gets a leaf, even repeats.',
    `Sort the data: ${vals.join(', ')}. ${correct.stems.map((s, i) => `Stem ${s}: ${correct.leaves[i].join(' ') || '(none)'}`).join('; ')}. That is plot ${LETTERS[idx]}.`,
    stemLeafChoices({ options: order, keyText: keyFor(vals) }),
  )
}

function tableToDotPlotHard(): GeneratedProblem {
  const ctx = pick(FRACTION_CONTEXTS)
  const d = makeDotData(ctx, { total: [10, 16], maxCount: 5, endsFilled: true })
  const n = d.counts.length
  const seen = new Set([d.counts.join(',')])
  const distractors: number[][] = []
  const add = (c: number[]) => {
    if (!seen.has(c.join(',')) && c.every((x) => x >= 0 && x <= 8)) {
      seen.add(c.join(','))
      distractors.push(c)
    }
  }
  add([...d.counts].reverse()) // read the table bottom to top
  let guard = 0
  while (distractors.length < 3 && guard++ < 100) {
    const i = randInt(0, n - 2)
    if (coin()) {
      // two neighboring rows swapped
      add(d.counts.map((c, k) => (k === i ? d.counts[i + 1] : k === i + 1 ? d.counts[i] : c)))
    } else {
      const j = randInt(0, n - 1)
      add(d.counts.map((c, k) => (k === j ? c + pick([-1, 1]) : c)))
    }
  }
  const order = shuffle([d.counts, ...distractors.slice(0, 3)])
  const idx = order.indexOf(d.counts)
  const table = frequencyTable({
    headers: [ctx.axis, `Number of ${ctx.things}`],
    rows: d.labels.map((l, i) => [l, d.counts[i]] as [string, number]),
    title: ctx.title,
  })
  return letterProblem(
    `The frequency table shows ${ctx.intro}. Which dot plot shows the same data?`,
    order.length, LETTERS[idx],
    'Match each row of the table to the dots above that number.',
    `Each row tells how many dots go above that value: ${d.labels.map((l, i) => `${l} → ${d.counts[i]}`).join(', ')}. Plot ${LETTERS[idx]} matches.`,
    stackFigures([table, dotPlotChoices({ categories: d.labels, options: order, axisLabel: ctx.axis })], 'Frequency table followed by dot plots labeled A, B, C, D'),
  )
}

function stemToListHard(): GeneratedProblem {
  const ctx = pick(STEM_CONTEXTS)
  for (;;) {
    const vals = makeStemData(ctx, [7, 8], [2, 3])
    if (vals.some((v) => v % 10 === 0)) continue
    const list = (v: number[]) => v.join(', ')
    const dropped = [...new Set(vals)]
    const singles = vals.filter((x) => vals.indexOf(x) === vals.lastIndexOf(x))
    if (singles.length === 0) continue
    const omit = pick(singles)
    const missing = vals.filter((x) => x !== omit)
    // read the leaf as the tens digit (stem and leaf mixed up)
    const swapped = vals.map((v) => (v % 10) * 10 + Math.floor(v / 10)).sort((a, b) => a - b)
    const options = [list(vals), list(dropped), list(missing), list(swapped)]
    if (new Set(options).size !== 4) continue
    const choices = makeChoices(options[0], options.slice(1))
    return {
      questionText: `The stem-and-leaf plot shows ${ctx.intro}. Which list shows all the data in the plot?`,
      choices: choices.options, correctAnswer: options[0], answerFormat: 'multiple-choice',
      figureSvg: stemAndLeaf({ values: vals, title: ctx.title }),
      hint: 'Use the key. Each leaf is one data value, so a leaf that shows up twice means two values.',
      checkWork: `Read each leaf with its stem: ${list(vals)}. There are ${vals.length} leaves, so the list needs ${vals.length} numbers.`,
    }
  }
}

// ---------------------------------------------------------------------------
// 4.9B Solve problems with data displays
// ---------------------------------------------------------------------------

function dotPlotQuestionEasy(): GeneratedProblem {
  const ctx = pick(WHOLE_CONTEXTS)
  const d = makeDotData(ctx, { total: [8, 14], maxCount: 5 })
  const total = d.counts.reduce((a, b) => a + b, 0)
  const kind = randInt(0, 2)
  const fig = plotOf(d)
  // Ask about values that have dots; an empty value (answer 0) only now and then.
  const withDots = d.counts.map((_, k) => k).filter((k) => d.counts[k] > 0)
  if (kind === 0) {
    const i = withDots.length && Math.random() < 0.9 ? pick(withDots) : randInt(0, d.counts.length - 1)
    return {
      questionText: `Look at the dot plot. How many ${ctx.things} ${ctx.did!(d.units[i])}?`,
      correctAnswer: String(d.counts[i]), answerFormat: 'integer', figureSvg: fig,
      hint: `Find ${d.labels[i]} on the line and count the dots above it.`,
      checkWork: `There ${d.counts[i] === 1 ? 'is' : 'are'} ${d.counts[i]} dot${d.counts[i] === 1 ? '' : 's'} above ${d.labels[i]}.`,
    }
  }
  if (kind === 1) {
    return {
      questionText: `Each dot stands for one of the ${ctx.things}. How many ${ctx.things} are shown in the dot plot?`,
      correctAnswer: String(total), answerFormat: 'integer', figureSvg: fig,
      hint: 'Count every dot.',
      checkWork: `${d.counts.join(' + ')} = ${total}.`,
    }
  }
  const [i, j] = shuffle(withDots.length >= 2 ? withDots : d.counts.map((_, k) => k)).slice(0, 2)
  if (d.counts[i] === d.counts[j]) return dotPlotQuestionEasy()
  const [hi, lo] = d.counts[i] > d.counts[j] ? [i, j] : [j, i]
  return {
    questionText: `How many more ${ctx.things} ${ctx.did!(d.units[hi])} than ${ctx.did!(d.units[lo]).replace(/^\w+ /, '')}?`,
    correctAnswer: String(d.counts[hi] - d.counts[lo]), answerFormat: 'integer', figureSvg: fig,
    hint: 'Count the dots above each number, then subtract.',
    checkWork: `${d.labels[hi]}: ${d.counts[hi]} ${d.counts[hi] === 1 ? 'dot' : 'dots'}. ${d.labels[lo]}: ${d.counts[lo]} ${d.counts[lo] === 1 ? 'dot' : 'dots'}. ${d.counts[hi]} − ${d.counts[lo]} = ${d.counts[hi] - d.counts[lo]}.`,
  }
}

function tableQuestionEasy(): GeneratedProblem {
  const set = pick(CATEGORY_SETS)
  let counts: number[]
  do counts = set.items.map(() => randInt(2, 12))
  while (new Set(counts).size < counts.length)
  const fig = frequencyTable({ headers: [set.q[0].toUpperCase() + set.q.slice(1), 'Number of ' + set.who], rows: set.items.map((it, i) => [it, counts[i]] as [string, number]) })
  const total = counts.reduce((a, b) => a + b, 0)
  if (coin()) {
    const [i, j] = shuffle([0, 1, 2, 3]).slice(0, 2)
    const [hi, lo] = counts[i] > counts[j] ? [i, j] : [j, i]
    return {
      questionText: `The table shows each ${set.who.replace(/s$/, '')}'s ${set.q}. How many more chose ${set.items[hi]} than ${set.items[lo]}?`,
      correctAnswer: String(counts[hi] - counts[lo]), answerFormat: 'integer', figureSvg: fig,
      hint: '"How many more" means subtract.',
      checkWork: `${counts[hi]} − ${counts[lo]} = ${counts[hi] - counts[lo]}.`,
    }
  }
  return {
    questionText: `The table shows each ${set.who.replace(/s$/, '')}'s ${set.q}. How many ${set.who} answered in all?`,
    correctAnswer: String(total), answerFormat: 'integer', figureSvg: fig,
    hint: 'Add up every number in the second column.',
    checkWork: `${counts.join(' + ')} = ${total}.`,
  }
}

/** "10/8 = 1 2/8", or just "4/8" when there is nothing to rename. */
function sameOrMixed(n: number, den: number): string {
  const m = unitLabel(n, den)
  return m === `${n}/${den}` ? m : `${n}/${den} = ${m}`
}

function fractionDotPlotMedium(): GeneratedProblem {
  const ctx = pick(FRACTION_CONTEXTS)
  const d = makeDotData(ctx, { total: [9, 14], maxCount: 5 })
  const den = ctx.den
  const fig = plotOf(d)
  const [one, many] = ctx.unit!
  const first = d.units[0]
  const last = d.units[d.units.length - 1]
  const max = Math.max(...d.counts)
  const modes = d.counts.filter((c) => c === max).length
  if (coin() || modes > 1) {
    const diff = last - first
    return {
      questionText: `The dot plot shows ${ctx.intro}. What is the difference between the greatest ${ctx.measure} and the least ${ctx.measure}?`,
      correctAnswer: fmtFrac(diff, den, { mixed: true }), answerFormat: 'fraction', figureSvg: fig,
      hint: 'Find the dot farthest right and the dot farthest left. Subtract.',
      checkWork: `Greatest: ${unitLabel(last, den)}. Least: ${unitLabel(first, den)}. ${last}/${den} − ${first}/${den} = ${sameOrMixed(diff, den)} ${diff > den ? many : one}.`,
    }
  }
  const m = d.counts.indexOf(max)
  if (m === 0) return fractionDotPlotMedium()
  const diff = d.units[m] - first
  return {
    questionText: `The dot plot shows ${ctx.intro}. How much greater is the most common ${ctx.measure} than the least ${ctx.measure}?`,
    correctAnswer: fmtFrac(diff, den, { mixed: true }), answerFormat: 'fraction', figureSvg: fig,
    hint: 'The most common value has the tallest stack of dots.',
    checkWork: `Most common: ${d.labels[m]} (${max} dots). Least: ${unitLabel(first, den)}. ${d.units[m]}/${den} − ${first}/${den} = ${unitLabel(diff, den)} ${diff > den ? many : one}.`,
  }
}

function stemQuestionMedium(): GeneratedProblem {
  const ctx = pick(STEM_CONTEXTS)
  const vals = makeStemData(ctx, [9, 13], [3, 4])
  const fig = stemAndLeaf({ values: vals, title: ctx.title })
  const kind = randInt(0, 2)
  if (kind === 0) {
    const r = vals[vals.length - 1] - vals[0]
    return {
      questionText: `What is the difference between the greatest and least values in the stem-and-leaf plot?`,
      correctAnswer: String(r), answerFormat: 'integer', figureSvg: fig,
      hint: 'The least value is the first leaf on the top stem. The greatest is the last leaf on the bottom stem.',
      checkWork: `Greatest: ${vals[vals.length - 1]}. Least: ${vals[0]}. ${vals[vals.length - 1]} − ${vals[0]} = ${r}.`,
    }
  }
  if (kind === 1) {
    const counts = new Map<number, number>()
    for (const v of vals) counts.set(v, (counts.get(v) ?? 0) + 1)
    const max = Math.max(...counts.values())
    const modes = [...counts].filter(([, c]) => c === max)
    if (modes.length !== 1) return stemQuestionMedium()
    return {
      questionText: `Which value appears most often in the stem-and-leaf plot?`,
      correctAnswer: String(modes[0][0]), answerFormat: 'integer', figureSvg: fig,
      hint: 'Look for a leaf that repeats on the same stem. Use the key to read it.',
      checkWork: `${modes[0][0]} appears ${max} times. No other value appears that many times.`,
    }
  }
  const cut = vals[randInt(2, vals.length - 3)]
  const above = vals.filter((v) => v > cut).length
  if (above === 0) return stemQuestionMedium() // the top values all equal the cut; ask something else
  return {
    questionText: `The stem-and-leaf plot shows ${ctx.intro}. How many values are greater than ${cut}?`,
    correctAnswer: String(above), answerFormat: 'integer', figureSvg: fig,
    hint: `Find ${cut} in the plot. Count the leaves that come after it.`,
    checkWork: `Values greater than ${cut}: ${vals.filter((v) => v > cut).join(', ')}. That is ${above}.`,
  }
}

const leafCount = (n: number) => `${n} ${n === 1 ? 'leaf' : 'leaves'}`

function fractionDotPlotHard(): GeneratedProblem {
  const ctx = pick(FRACTION_CONTEXTS)
  const den = ctx.den
  const [one, many] = ctx.unit!
  const kind = randInt(0, 2)
  if (kind === 0) {
    // total of one stack: repeated addition of a fraction
    const d = makeDotData(ctx, { total: [9, 14], maxCount: 5 })
    const choices = d.counts.map((c, i) => (c >= 2 ? i : -1)).filter((i) => i >= 0)
    const i = pick(choices)
    const tot = d.counts[i] * d.units[i]
    return {
      questionText: `The dot plot shows ${ctx.intro}. Add up the ${ctx.measure} of all the ${ctx.things} ${ctx.measure === 'length' ? 'that are' : 'with'} ${d.labels[i]} ${d.units[i] > den ? many : one}${ctx.measure === 'length' ? ' long' : ''}. What is the total?`,
      correctAnswer: fmtFrac(tot, den, { mixed: true }), answerFormat: 'fraction', figureSvg: plotOf(d),
      hint: `How many dots are above ${d.labels[i]}? Add ${d.labels[i]} that many times.`,
      checkWork: `${d.counts[i]} dots at ${d.labels[i]}: ${Array.from({ length: d.counts[i] }, () => `${d.units[i]}/${den}`).join(' + ')} = ${tot}/${den} = ${unitLabel(tot, den)} ${tot > den ? many : one}.`,
    }
  }
  if (kind === 1) {
    // range when the axis has empty spots at the ends (trap: using the axis ends)
    const d = makeDotData(ctx, { total: [8, 13], maxCount: 4, endsFilled: false })
    const used = d.counts.map((c, i) => (c > 0 ? i : -1)).filter((i) => i >= 0)
    if (used.length < 3 || (used[0] === 0 && used[used.length - 1] === d.counts.length - 1)) return fractionDotPlotHard()
    const lo = d.units[used[0]]
    const hi = d.units[used[used.length - 1]]
    return {
      questionText: `The dot plot shows ${ctx.intro}. What is the difference between the greatest and least ${ctx.measure} in the data?`,
      correctAnswer: fmtFrac(hi - lo, den, { mixed: true }), answerFormat: 'fraction', figureSvg: plotOf(d),
      hint: 'Only use numbers that have dots. Some numbers on the line have none.',
      checkWork: `Least with a dot: ${unitLabel(lo, den)}. Greatest with a dot: ${unitLabel(hi, den)}. ${hi}/${den} − ${lo}/${den} = ${unitLabel(hi - lo, den)} ${hi - lo > den ? many : one}.`,
    }
  }
  // combined: longest + shortest, end to end
  const d = makeDotData(ctx, { total: [9, 14], maxCount: 4 })
  const lo = d.units[0]
  const hi = d.units[d.units.length - 1]
  return {
    questionText: `The dot plot shows ${ctx.intro}. What is the greatest ${ctx.measure} plus the least ${ctx.measure}?`,
    correctAnswer: fmtFrac(hi + lo, den, { mixed: true }), answerFormat: 'fraction', figureSvg: plotOf(d),
    hint: 'Find the values at the far left and far right of the dot plot, then add.',
    checkWork: `Least: ${unitLabel(lo, den)}. Greatest: ${unitLabel(hi, den)}. ${lo}/${den} + ${hi}/${den} = ${sameOrMixed(hi + lo, den)} ${hi + lo > den ? many : one}.`,
  }
}

function twoStepHard(): GeneratedProblem {
  const kind = randInt(0, 2)
  if (kind === 0) {
    const ctx = pick(STEM_CONTEXTS)
    const vals = makeStemData(ctx, [11, 14], [3, 4])
    const rows = stemRows(vals)
    const [a, b] = shuffle(rows.stems.map((_, i) => i)).slice(0, 2)
    const ca = rows.leaves[a].length
    const cb = rows.leaves[b].length
    if (ca === cb) return twoStepHard()
    const [hi, lo] = ca > cb ? [a, b] : [b, a]
    const s = (i: number) => `${rows.stems[i]}0s`
    return {
      questionText: `The stem-and-leaf plot shows ${ctx.intro}. How many more values are in the ${s(hi)} than in the ${s(lo)}?`,
      correctAnswer: String(Math.abs(ca - cb)), answerFormat: 'integer', figureSvg: stemAndLeaf({ values: vals, title: ctx.title }),
      hint: `Count the leaves on stem ${rows.stems[hi]} and on stem ${rows.stems[lo]}. Then compare.`,
      checkWork: `Stem ${rows.stems[hi]} has ${leafCount(rows.leaves[hi].length)}. Stem ${rows.stems[lo]} has ${leafCount(rows.leaves[lo].length)}. ${rows.leaves[hi].length} − ${rows.leaves[lo].length} = ${Math.abs(ca - cb)}.`,
    }
  }
  if (kind === 1) {
    const ctx = pick(STEM_CONTEXTS)
    const vals = makeStemData(ctx, [10, 13], [3, 4])
    const i = randInt(1, vals.length - 4)
    const j = randInt(i + 2, vals.length - 2)
    const [lo, hi] = [vals[i], vals[j]]
    if (lo === hi) return twoStepHard()
    const n = vals.filter((v) => v >= lo && v <= hi).length
    return {
      questionText: `The stem-and-leaf plot shows ${ctx.intro}. How many values are from ${lo} to ${hi}, including ${lo} and ${hi}?`,
      correctAnswer: String(n), answerFormat: 'integer', figureSvg: stemAndLeaf({ values: vals, title: ctx.title }),
      hint: `Find ${lo} and ${hi} in the plot. Count every leaf from one to the other, including both.`,
      checkWork: `Values from ${lo} to ${hi}: ${vals.filter((v) => v >= lo && v <= hi).join(', ')}. That is ${n}.`,
    }
  }
  // dot plot with a reward: "at least" count, then multiply
  const ctx = pick(WHOLE_CONTEXTS.filter((c) => c.things === 'students'))
  const d = makeDotData(ctx, { total: [10, 16], maxCount: 5 })
  const cutIdx = randInt(1, d.units.length - 2)
  const cut = d.units[cutIdx]
  const qualify = d.counts.slice(cutIdx).reduce((a, b) => a + b, 0)
  if (qualify < 3) return twoStepHard()
  const each = randInt(2, 4)
  const prize = ctx.axis.includes('push-ups') ? 'gets a gym sticker' : 'gets a bookmark'
  const what = ctx.axis.includes('push-ups') ? 'stickers' : 'bookmarks'
  const did = ctx.axis.includes('push-ups') ? `did ${cut} or more push-ups` : `read ${cut} or more books`
  return {
    questionText: `Each student who ${did} ${prize.replace('gets a', `gets ${each}`).replace(/(sticker|bookmark)$/, '$1s')}. How many ${what} are needed?`,
    correctAnswer: String(qualify * each), answerFormat: 'integer', figureSvg: plotOf(d),
    hint: `First count the students at ${cut} and above. Then multiply.`,
    checkWork: `Students at ${cut} or more: ${d.counts.slice(cutIdx).join(' + ')} = ${qualify}. ${qualify} × ${each} = ${qualify * each} ${what}.`,
  }
}

// ---------------------------------------------------------------------------
// Templates
// ---------------------------------------------------------------------------

export const teks49Templates: ProblemTemplate[] = [
  // 4.9A (readiness)
  tpl('A-dot-plot-match-easy', '4.9A', 'Which dot plot matches?', 'easy', 'multiple-choice', dotPlotMatchEasy),
  tpl('A-frequency-table-easy', '4.9A', 'Complete a frequency table', 'easy', 'integer', frequencyCountEasy),
  tpl('A-fraction-dot-plot-match-medium', '4.9A', 'Dot plots with fractions', 'medium', 'multiple-choice', dotPlotMatchFractionMedium),
  tpl('A-stem-leaf-match-medium', '4.9A', 'Which stem-and-leaf plot matches?', 'medium', 'multiple-choice', stemPlotMatchMedium),
  tpl('A-table-to-dot-plot-hard', '4.9A', 'Frequency table to dot plot', 'hard', 'multiple-choice', tableToDotPlotHard),
  tpl('A-stem-leaf-to-list-hard', '4.9A', 'Read a stem-and-leaf plot', 'hard', 'multiple-choice', stemToListHard),
  // 4.9B
  tpl('B-dot-plot-easy', '4.9B', 'Read a dot plot', 'easy', 'integer', dotPlotQuestionEasy),
  tpl('B-frequency-table-easy', '4.9B', 'Read a frequency table', 'easy', 'integer', tableQuestionEasy),
  tpl('B-fraction-dot-plot-medium', '4.9B', 'Differences on a fraction dot plot', 'medium', 'fraction', fractionDotPlotMedium),
  tpl('B-stem-leaf-medium', '4.9B', 'Read a stem-and-leaf plot', 'medium', 'integer', stemQuestionMedium),
  tpl('B-fraction-dot-plot-hard', '4.9B', 'Two-step fraction dot plot problems', 'hard', 'fraction', fractionDotPlotHard),
  tpl('B-two-step-hard', '4.9B', 'Two-step data problems', 'hard', 'integer', twoStepHard),
]
