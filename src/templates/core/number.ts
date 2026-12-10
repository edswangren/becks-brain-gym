import type { AnswerFormat, GeneratedProblem, ProblemTemplate } from '../types'
import { CORE_STRAND_ID } from '../../data/core-skills'
import { randInt } from '../../utils/math'
import { numberLine } from '../../utils/svg'
import { dataTable, moneyPicture } from '../../utils/svg-decimals'
import { kid, retry } from '../../utils/computation-helpers'
import {
  COMPARE_CHOICES, compareSymbol, expandedText, formatMoney, multipleChoice, pick, placeCount, placeName,
  randomTerms, sample, shuffle, withCommas, type Term,
} from '../../utils/place-value'

// Core skills (Grade 3 foundations, see src/data/core-skills.ts): 3.2A, 3.2D, 3.4B, 3.4A, 3.4C
// strand is CORE_STRAND_ID (0). Easy and medium only.
// Easy reps also open 4th-grade Warm-Up sets as "stretch" reps, so they stay one step, friendly numbers, short stems.

type Problem = Omit<GeneratedProblem, 'answerFormat'>

const MINUS = '−'

function tpl(slug: string, code: string, title: string, difficulty: 'easy' | 'medium', answerFormat: AnswerFormat, gen: () => Problem): ProblemTemplate {
  return {
    id: `core-${code}-${slug}`,
    teksCode: code,
    strand: CORE_STRAND_ID,
    title,
    difficulty,
    answerFormat,
    generate: () => ({ ...gen(), answerFormat }),
  }
}

const norm = (s: string) => s.replace(/\s+/g, '').toLowerCase()

/** multipleChoice with 4 options when there are enough different mistakes, else 3 (throws below 3). */
function mc(stem: string, correct: string, wrong: string[]) {
  const distinct = new Set(wrong.map(norm).filter((w) => w !== norm(correct))).size
  return multipleChoice(stem, correct, wrong, Math.max(3, Math.min(4, distinct + 1)))
}

/** "a", "a and b", "a, b, and c" */
function listAnd(items: string[]): string {
  if (items.length <= 2) return items.join(' and ')
  return `${items.slice(0, -1).join(', ')}, and ${items[items.length - 1]}`
}

function valueOf(terms: readonly Term[]): number {
  return terms.reduce((s, t) => s + t.d * 10 ** t.p, 0)
}

/** Digits of n, greatest place first. */
function digitsOf(n: number): number[] {
  return String(n).split('').map(Number)
}

/** Nonzero digits of n as place-value terms, greatest place first. */
function termsOf(n: number): Term[] {
  const ds = digitsOf(n)
  return ds.map((d, i) => ({ d, p: ds.length - 1 - i })).filter((t) => t.d > 0)
}

/**
 * Note on empty places below the leading digit. 'write' (building a number): " There are no tens, so write a 0 in the tens place."
 * 'skip' (writing expanded form): " The 0 in the tens place does not get a part."
 */
function zeroNote(terms: readonly Term[], mode: 'write' | 'skip' = 'write'): string {
  const high = Math.max(...terms.map((t) => t.p))
  const missing: string[] = []
  for (let p = high - 1; p >= 0; p--) if (!terms.some((t) => t.p === p)) missing.push(placeName(p))
  if (!missing.length) return ''
  if (mode === 'skip') {
    return missing.length === 1
      ? ` The 0 in the ${missing[0]} place does not get a part.`
      : ` The 0s in the ${missing.join(' and ')} places do not get a part.`
  }
  return missing.length === 1
    ? ` There are no ${missing[0]}, so write a 0 in the ${missing[0]} place.`
    : ` There are no ${missing.join(' or ')}, so write a 0 in those places.`
}

const CHART_HEADERS = ['Ones', 'Tens', 'Hundreds', 'Thousands']

/** Place value chart (up to 4 digits), one row per number, digits lined up by place. */
function placeChart(nums: number[], ariaLabel: string): string {
  const len = Math.max(...nums.map((n) => String(n).length))
  const headers = CHART_HEADERS.slice(0, len).reverse()
  const w = len === 4 ? 85 : 100
  const rows = nums.map((n) => {
    const s = String(n).split('')
    return [...Array<string>(len - s.length).fill(''), ...s]
  })
  return dataTable({ headers, rows, colWidths: headers.map(() => w), ariaLabel })
}

/** A random number with exactly len digits. */
function randLen(len: number): number {
  return randInt(10 ** (len - 1), 10 ** len - 1)
}

/** Copy of n with the digit in place p changed (keeps the leading digit nonzero). */
function changeDigit(n: number, p: number): number {
  const s = digitsOf(n)
  const idx = s.length - 1 - p
  let d: number
  do d = randInt(idx === 0 ? 1 : 0, 9)
  while (d === s[idx])
  s[idx] = d
  return Number(s.join(''))
}

// ===========================================================================
// 3.2A  Place value
// ===========================================================================

function a32DigitValue(): Problem {
  const len = randInt(3, 4)
  // all different digits, no zeros, so the asked digit shows up once
  const ds = sample([1, 2, 3, 4, 5, 6, 7, 8, 9], len)
  const n = Number(ds.join(''))
  const p = randInt(1, len - 1)
  const d = ds[len - 1 - p]
  const val = (q: number) => withCommas(d * 10 ** q)
  // digit in the wrong place, or just the digit itself
  const m = multipleChoice(`What is the value of the ${d} in ${withCommas(n)}?`, val(p), [val(p - 1), val(p + 1), String(d), val(p + 2)])
  return {
    ...m,
    hint: 'Find the place the digit is in: ones, tens, hundreds, or thousands.',
    checkWork: `The ${d} is in the ${placeName(p)} place. ${placeCount(d, p)} = ${val(p)}.`,
  }
}

function a32Build(): Problem {
  const len = randInt(3, 4)
  // leading and ones digits are never 0; a middle place is sometimes empty
  const ds = [randInt(1, 9), ...Array.from({ length: len - 2 }, () => (Math.random() < 0.25 ? 0 : randInt(1, 9))), randInt(1, 9)]
  const n = Number(ds.join(''))
  const terms = termsOf(n)
  if (Math.random() < 0.5) {
    const all = ds.map((d, i) => placeCount(d, len - 1 - i))
    return {
      questionText: 'What number does the place value chart show?',
      correctAnswer: withCommas(n),
      figureSvg: placeChart([n], 'Place value chart with one digit in each place'),
      hint: 'Read the digits from left to right. Each digit stays in its place.',
      checkWork: `${listAnd(all)} make ${withCommas(n)}.`,
    }
  }
  return {
    questionText: `What number is ${expandedText(terms)}?`,
    correctAnswer: withCommas(n),
    hint: 'Each part gives you one digit. If a place has no part, it gets a 0.',
    checkWork: `${expandedText(terms)} = ${withCommas(n)}.${zeroNote(terms)}`,
  }
}

function a32ExpandedMC(): Problem {
  const high = randInt(3, 4)
  let terms: Term[]
  // usually keep at least one 0 inside the number
  do terms = randomTerms(high, 0, 0.3)
  while (terms.length < 3 || (terms.length === high + 1 && Math.random() < 0.7))
  const n = valueOf(terms)
  const correct = expandedText(terms)
  const occupied = new Set(terms.map((t) => t.p))
  // "squished": skipped the 0, so every digit slides into the next place (45,306 -> 4,000 + 500 + 30 + 6)
  const squished = terms.map((t, i) => ({ d: t.d, p: terms.length - 1 - i }))
  // one digit written one place off
  const shifts: Term[][] = []
  terms.forEach((t, i) => {
    for (const dp of [1, -1]) {
      const p = t.p + dp
      if (p < 0 || p > high || occupied.has(p)) continue
      shifts.push(terms.map((u, j) => (j === i ? { d: u.d, p } : u)))
    }
  })
  // left out a digit
  const drops = terms.slice(1).map((_, i) => terms.filter((__, j) => j !== i + 1))
  const m = multipleChoice(
    `Which shows ${withCommas(n)} in expanded form?`,
    correct,
    [squished, ...shuffle(shifts), ...shuffle(drops)].map((ts) => expandedText(ts)),
  )
  return {
    ...m,
    hint: 'Find the value of each digit. A 0 does not get its own part.',
    checkWork: `${withCommas(n)} = ${correct}.${zeroNote(terms, 'skip')}`,
  }
}

function a32BuildMixed(): Problem {
  const high = randInt(3, 4)
  let terms: Term[]
  // at least one empty place, and the parts come out of order
  do terms = randomTerms(high, 0, 0.35)
  while (terms.length < 3 || terms.length > high)
  const n = valueOf(terms)
  let shown: Term[]
  do shown = shuffle(terms)
  while (shown.every((t, i) => t === terms[i]))
  return {
    questionText: `What number is ${shown.map((t) => placeCount(t.d, t.p)).join(' + ')}?`,
    correctAnswer: withCommas(n),
    hint: 'Put the parts in order from the biggest place to the smallest. A place that is not listed gets a 0.',
    checkWork: `In order: ${terms.map((t) => placeCount(t.d, t.p)).join(' + ')} = ${expandedText(terms)} = ${withCommas(n)}.${zeroNote(terms)}`,
  }
}

// ===========================================================================
// 3.2D  Compare and order
// ===========================================================================

function compareWork(a: number, b: number): string {
  const sym = compareSymbol(a, b)
  const A = withCommas(a)
  const B = withCommas(b)
  if (sym === '=') return `Every digit is the same, so ${A} = ${B}.`
  const da = digitsOf(a)
  const db = digitsOf(b)
  if (da.length !== db.length) return `${withCommas(Math.max(a, b))} has more digits, so it is greater. ${A} ${sym} ${B}.`
  const i = da.findIndex((d, j) => d !== db[j])
  const p = da.length - 1 - i
  return `The first digits that are different are in the ${placeName(p)} place: ${da[i]} ${da[i] > db[i] ? '>' : '<'} ${db[i]}. So ${A} ${sym} ${B}.`
}

function d32Compare(): Problem {
  const len = randInt(3, 4)
  let a = randLen(len)
  const r = Math.random()
  let b = r < 0.1 ? a : r < 0.25 ? randLen(len - 1) : changeDigit(a, randInt(0, len - 1))
  if (Math.random() < 0.5) [a, b] = [b, a]
  return {
    questionText: `Compare: ${withCommas(a)} ___ ${withCommas(b)}`,
    correctAnswer: compareSymbol(a, b),
    choices: [...COMPARE_CHOICES],
    figureSvg: placeChart([a, b], 'Place value chart with both numbers lined up by place'),
    hint: 'Start at the left. Find the first place where the digits are different. The open side of > or < faces the bigger number.',
    checkWork: compareWork(a, b),
  }
}

function d32GreatestLeast(): Problem {
  let nums: number[]
  if (Math.random() < 0.5) {
    // the same three digits in different orders: 352, 325, 523, 532
    const [x, y, z] = sample([1, 2, 3, 4, 5, 6, 7, 8, 9], 3)
    const perms = [[x, y, z], [x, z, y], [y, x, z], [y, z, x], [z, x, y], [z, y, x]].map((ds) => Number(ds.join('')))
    nums = sample(perms, 4)
  } else {
    // same hundreds digit, so the tens decide
    const h = randInt(1, 9)
    const set = new Set<number>()
    while (set.size < 4) set.add(h * 100 + randInt(10, 99))
    nums = [...set]
  }
  const greatest = Math.random() < 0.5
  const target = greatest ? Math.max(...nums) : Math.min(...nums)
  const word = greatest ? 'greatest' : 'least'
  const m = multipleChoice(`Which number is the ${word}?`, String(target), nums.filter((n) => n !== target).map(String))
  return {
    ...m,
    hint: 'Compare the hundreds digits first. If they are the same, compare the tens.',
    checkWork: `From least to greatest: ${[...nums].sort((p, q) => p - q).join(' < ')}. The ${word} is ${target}.`,
  }
}

/** Swap a 0 with the digit next to it (40,307 -> 40,370): looks almost the same, but isn't. */
function zeroSwap(n: number): number | undefined {
  const ds = digitsOf(n)
  const spots: number[] = []
  for (let i = 1; i < ds.length - 1; i++) if ((ds[i] === 0) !== (ds[i + 1] === 0)) spots.push(i)
  if (!spots.length) return undefined
  const i = pick(spots)
  ;[ds[i], ds[i + 1]] = [ds[i + 1], ds[i]]
  return Number(ds.join(''))
}

function d32CompareBig(): Problem {
  if (Math.random() < 0.45) {
    // expanded form on one side, standard form on the other
    let terms: Term[]
    do terms = randomTerms(4, 0, 0.35)
    while (terms.length < 3 || terms.length > 4)
    const n = valueOf(terms)
    const r = Math.random()
    const other = r < 0.2 ? n : r < 0.65 ? (zeroSwap(n) ?? changeDigit(n, randInt(0, 3))) : changeDigit(n, randInt(0, 3))
    const expFirst = Math.random() < 0.5
    const left = expFirst ? expandedText(terms) : withCommas(other)
    const right = expFirst ? withCommas(other) : expandedText(terms)
    const [a, b] = expFirst ? [n, other] : [other, n]
    return {
      questionText: `Compare: ${left} ___ ${right}`,
      correctAnswer: compareSymbol(a, b),
      choices: [...COMPARE_CHOICES],
      hint: 'Write the expanded form as one number first. Then compare place by place from the left.',
      checkWork: `${expandedText(terms)} = ${withCommas(n)}. ${compareWork(a, b)}`,
    }
  }
  let a: number
  let b: number
  if (Math.random() < 0.25) {
    // a 4-digit number with a big first digit vs a 5-digit number with a small one
    a = randInt(10_000, 39_999)
    b = randInt(7000, 9999)
  } else {
    a = randLen(5)
    b = changeDigit(a, randInt(0, 3))
  }
  if (Math.random() < 0.5) [a, b] = [b, a]
  return {
    questionText: `Compare: ${withCommas(a)} ___ ${withCommas(b)}`,
    correctAnswer: compareSymbol(a, b),
    choices: [...COMPARE_CHOICES],
    hint: 'Count the digits first. If they match, compare place by place from the left.',
    checkWork: compareWork(a, b),
  }
}

function d32Order(): Problem {
  const base = randInt(10_000, 49_999)
  const set = new Set<number>([base])
  // sometimes a 4-digit number that starts with a big digit hides in the list
  if (Math.random() < 0.5) set.add(randInt(5000, 9999))
  while (set.size < 3) set.add(changeDigit(base, randInt(0, 3)))
  const asc = [...set].sort((x, y) => x - y)
  const ascending = Math.random() < 0.7
  const target = ascending ? asc : [...asc].reverse()
  let list: number[]
  do list = shuffle(asc)
  while (list.every((v, i) => v === target[i]))
  const byFirstDigit = [...asc].sort((x, y) => String(x).localeCompare(String(y)))
  const swap = (arr: number[], i: number) => {
    const c = [...arr]
    ;[c[i], c[i + 1]] = [c[i + 1], c[i]]
    return c
  }
  // semicolons between numbers, since the numbers themselves have commas
  const fmt = (arr: number[]) => arr.map(withCommas).join('; ')
  const dir = ascending ? 'least to greatest' : 'greatest to least'
  const m = multipleChoice(
    `Which list shows ${fmt(list)} from ${dir}?`,
    fmt(target),
    [ascending ? byFirstDigit : [...byFirstDigit].reverse(), swap(target, 0), swap(target, 1), [...target].reverse()].map(fmt),
  )
  return {
    ...m,
    hint: 'Count the digits first. Then compare place by place from the left.',
    checkWork: `${asc.map(withCommas).join(' < ')}. From ${dir}: ${fmt(target)}.`,
  }
}

// ===========================================================================
// 3.4B  Round to the nearest 10 or 100
// ===========================================================================

function roundTo(n: number, unit: number): number {
  return Math.floor(n / unit + 0.5) * unit
}

function unitWord(unit: number): string {
  return unit === 10 ? 'ten' : 'hundred'
}

/** The digit that decides: ones for tens, tens for hundreds. */
function decider(unit: number): string {
  return unit === 10 ? 'ones' : 'tens'
}

function roundWork(n: number, unit: number): string {
  const lo = Math.floor(n / unit) * unit
  const dg = Math.floor(n / (unit / 10)) % 10
  return `${withCommas(n)} is between ${withCommas(lo)} and ${withCommas(lo + unit)}. The ${decider(unit)} digit is ${dg}, ` +
    `so round ${dg >= 5 ? 'up' : 'down'} to ${withCommas(roundTo(n, unit))}.`
}

/** Number line from the multiple below n to the one above, with the halfway mark labeled. */
function roundLine(n: number, unit: number): string {
  const lo = Math.floor(n / unit) * unit
  const hi = lo + unit
  return numberLine({
    min: lo, max: hi, intervals: 10,
    formatTick: (v, i) => (i % 5 === 0 ? withCommas(Math.round(v)) : ''),
    points: [{ value: n, label: withCommas(n) }],
    ariaLabel: `Number line from ${withCommas(lo)} to ${withCommas(hi)} with ${withCommas(n)} marked`,
  })
}

function roundEasy(unit: number): Problem {
  const n = unit === 10
    ? (Math.random() < 0.5 ? randInt(1, 9) : randInt(10, 98)) * 10 + randInt(1, 9)
    : randInt(1, 9) * 100 + randInt(1, 99)
  const lo = Math.floor(n / unit) * unit
  return {
    questionText: `Round ${withCommas(n)} to the nearest ${unitWord(unit)}.`,
    correctAnswer: withCommas(roundTo(n, unit)),
    figureSvg: roundLine(n, unit),
    hint: `Is ${withCommas(n)} closer to ${withCommas(lo)} or ${withCommas(lo + unit)}? Look at the ${decider(unit)} digit. 5 or more rounds up.`,
    checkWork: roundWork(n, unit),
  }
}

function b34Estimate(): Problem {
  return retry(() => {
    const unit = pick([10, 100])
    const add = Math.random() < 0.5
    const upA = Math.random() < 0.5
    // m units plus a remainder that rounds up or down
    const num = (lo: number, hi: number, up: boolean) => {
      const below = unit === 10 ? (up ? randInt(5, 9) : randInt(1, 4)) : (up ? randInt(50, 99) : randInt(11, 49))
      return randInt(lo, hi) * unit + below
    }
    let a: number
    let b: number
    if (add) {
      a = unit === 10 ? num(12, 49, upA) : num(1, 4, upA)
      b = unit === 10 ? num(11, 39, !upA) : num(1, 3, !upA)
    } else {
      a = unit === 10 ? num(40, 98, upA) : num(5, 9, upA)
      b = unit === 10 ? num(11, 35, !upA) : num(1, 3, !upA)
    }
    const f = (x: number, y: number) => (add ? x + y : x - y)
    const flip = (n: number) => roundTo(n, unit) + (n % unit >= unit / 2 ? -unit : unit)
    const ra = roundTo(a, unit)
    const rb = roundTo(b, unit)
    const correct = f(ra, rb)
    const other = unit === 10 ? 100 : 10
    const wrong = [
      f(flip(a), rb), // rounded one number the wrong way
      f(ra, flip(b)),
      f(flip(a), flip(b)), // rounded both the wrong way
      f(roundTo(a, other), roundTo(b, other)), // rounded to the wrong place
      f(a, b), // didn't round at all
    ].filter((v) => v > 0 && v !== correct)
    if (new Set(wrong).size < 3) return undefined
    const k = kid()
    const op = add ? '+' : MINUS
    const round = `Round each number to the nearest ${unitWord(unit)}.`
    const stem = add
      ? pick([
        `${k} read ${a} pages in May and ${b} pages in June. ${round} About how many pages did ${k} read in all?`,
        `A school collected ${a} cans on Monday and ${b} cans on Tuesday. ${round} About how many cans is that in all?`,
        `${round} What is the best estimate of ${a} + ${b}?`,
      ])
      : pick([
        `A bakery made ${a} cookies and sold ${b} of them. ${round} About how many cookies are left?`,
        `${round} What is the best estimate of ${a} ${MINUS} ${b}?`,
      ])
    const m = multipleChoice(stem, withCommas(correct), wrong.map(withCommas))
    return {
      ...m,
      hint: `Round each number first. Look at the ${decider(unit)} digit. Then ${add ? 'add' : 'subtract'} the rounded numbers.`,
      checkWork: `${a} rounds to ${ra}. ${b} rounds to ${rb}. ${ra} ${op} ${rb} = ${withCommas(correct)}.`,
    }
  })
}

function b34WhichRounds(): Problem {
  const unit = pick([10, 100])
  const half = unit / 2
  const R = unit === 10 ? randInt(3, 98) * 10 : randInt(2, 9) * 100
  let correct: number
  do correct = randInt(R - half, R + half - 1)
  while (correct === R)
  const above = randInt(R + half + 1, R + unit - 1) // starts like R but rounds up past it
  const boundary = R + half // exactly halfway rounds up
  const below = randInt(R - unit + 1, R - half - 1) // rounds down to the one below
  const m = multipleChoice(
    `Which number rounds to ${withCommas(R)} when you round to the nearest ${unitWord(unit)}?`,
    withCommas(correct), [above, boundary, below].map(withCommas),
  )
  return {
    ...m,
    hint: `A number rounds to ${withCommas(R)} if it is closer to ${withCommas(R)} than to ${withCommas(R - unit)} or ${withCommas(R + unit)}.`,
    checkWork: `Numbers from ${withCommas(R - half)} to ${withCommas(R + half - 1)} round to ${withCommas(R)}. ${withCommas(correct)} is one of them. ` +
      `${withCommas(boundary)} is exactly halfway, so it rounds up to ${withCommas(R + unit)}.`,
  }
}

function b34RoundStory(): Problem {
  const unit = pick([10, 100])
  let n: number
  if (Math.random() < 0.35) {
    // rounding up rolls into the next place: 397 -> 400, 96 -> 100, 962 -> 1,000
    n = unit === 10 ? randInt(0, 9) * 100 + 90 + randInt(5, 9) : 900 + randInt(50, 99)
  } else {
    n = unit === 10 ? randInt(10, 98) * 10 + randInt(1, 9) : randInt(1, 9) * 100 + randInt(1, 99)
  }
  const k = kid()
  const x = withCommas(n)
  const ctx = pick([
    `A school has ${x} students.`,
    `A jar has ${x} jelly beans.`,
    `${k}'s book has ${x} pages.`,
    `${x} people came to the school play.`,
    `Beck walked ${x} steps before lunch.`,
  ])
  const lo = Math.floor(n / unit) * unit
  return {
    questionText: `${ctx} Round ${x} to the nearest ${unitWord(unit)}.`,
    correctAnswer: withCommas(roundTo(n, unit)),
    hint: `Look at the ${decider(unit)} digit. Is ${x} closer to ${withCommas(lo)} or ${withCommas(lo + unit)}?`,
    checkWork: roundWork(n, unit),
  }
}

// ===========================================================================
// 3.4A  Add and subtract within 1,000
// ===========================================================================

const COLUMN = ['Ones', 'Tens', 'Hundreds', 'Thousands']
const UNIT = ['one', 'ten', 'hundred', 'thousand']

/** Number of places that regroup when adding a + b. */
function carries(a: number, b: number): number {
  let c = 0
  let count = 0
  while (a > 0 || b > 0) {
    c = (a % 10) + (b % 10) + c >= 10 ? 1 : 0
    count += c
    a = Math.floor(a / 10)
    b = Math.floor(b / 10)
  }
  return count
}

/** Column-by-column addition: "Ones: 7 + 5 = 12. Write 2, regroup 1 ten. Tens: 1 + 4 + 3 = 8. ..." */
function addWork(a: number, b: number): string {
  const A = digitsOf(a).reverse()
  const B = digitsOf(b).reverse()
  const len = Math.max(A.length, B.length)
  const steps: string[] = []
  let carry = 0
  for (let i = 0; i < len; i++) {
    const parts = [...(carry ? [carry] : []), ...(i < A.length ? [A[i]] : []), ...(i < B.length ? [B[i]] : [])]
    const s = parts.reduce((x, y) => x + y, 0)
    if (parts.length === 1) steps.push(`${COLUMN[i]}: ${s}.`)
    else if (s >= 10) steps.push(`${COLUMN[i]}: ${parts.join(' + ')} = ${s}. Write ${s % 10}, regroup 1 ${UNIT[i + 1]}.`)
    else steps.push(`${COLUMN[i]}: ${parts.join(' + ')} = ${s}.`)
    carry = s >= 10 ? 1 : 0
  }
  if (carry) steps.push(`${COLUMN[len]}: 1.`)
  return `${steps.join(' ')} So ${withCommas(a)} + ${withCommas(b)} = ${withCommas(a + b)}.`
}

/** a, b with exactly one regroup and a sum under 1,000. */
function addPair(shape: 'small' | 'mid' | 'big'): [number, number] {
  return retry(() => {
    const a = shape === 'small' ? randInt(15, 89) : shape === 'mid' ? randInt(105, 889) : randInt(105, 699)
    const b = shape === 'big' ? randInt(105, 299) : randInt(15, 89)
    return carries(a, b) === 1 && a + b < 1000 && a % 10 !== 0 && b % 10 !== 0 ? [a, b] : undefined
  })
}

interface BorrowPair {
  a: number
  b: number
  digits: { ah: number; at: number; ao: number; bh: number; bt: number; bo: number }
  three: boolean
}

/** a − b that regroups once, in the ones place (52 − 27, 352 − 128, 463 − 37). */
function borrowPair(): BorrowPair {
  const three = Math.random() < 0.6
  const bo = randInt(2, 9)
  const ao = randInt(0, bo - 1)
  const bt = randInt(1, 7)
  const at = randInt(bt + 1, 9)
  const bh = three && Math.random() < 0.5 ? randInt(1, 7) : 0
  const ah = three ? randInt(bh + 1, 9) : 0
  return { a: ah * 100 + at * 10 + ao, b: bh * 100 + bt * 10 + bo, digits: { ah, at, ao, bh, bt, bo }, three }
}

function borrowWork({ a, b, digits: { ah, at, ao, bh, bt, bo }, three }: BorrowPair): string {
  const hundreds = three ? ` Hundreds: ${bh ? `${ah} ${MINUS} ${bh} = ${ah - bh}` : ah}.` : ''
  return `Ones: ${ao} is less than ${bo}, so regroup 1 ten as 10 ones. ${ao + 10} ${MINUS} ${bo} = ${ao + 10 - bo}. ` +
    `Tens: ${at - 1} ${MINUS} ${bt} = ${at - 1 - bt}.${hundreds} So ${a} ${MINUS} ${b} = ${a - b}.`
}

function a34Add(): Problem {
  const [a, b] = addPair(pick(['small', 'mid', 'big'] as const))
  return {
    questionText: `What is ${a} + ${b}?`,
    correctAnswer: withCommas(a + b),
    hint: 'Add one place at a time, starting with the ones. If a place makes 10 or more, regroup.',
    checkWork: addWork(a, b),
  }
}

function a34Subtract(): Problem {
  const pair = borrowPair()
  const { a, b, digits: { ah, at, ao, bh, bt, bo } } = pair
  const correct = a - b
  const smallerFromBigger = (ah - bh) * 100 + (at - bt) * 10 + (bo - ao) // 2 − 8 turned into 8 − 2
  const forgotToTrade = correct + 10 // regrouped the ones but didn't take 1 from the tens
  const m = mc(`What is ${a} ${MINUS} ${b}?`, String(correct), [smallerFromBigger, forgotToTrade, a + b].map(withCommas))
  return {
    ...m,
    hint: 'Start with the ones. If the top digit is smaller, regroup 1 ten as 10 ones.',
    checkWork: borrowWork(pair),
  }
}

function a34Story(): Problem {
  const k = kid()
  if (Math.random() < 0.5) {
    const [a, b] = addPair(pick(['mid', 'big'] as const))
    const stem = pick([
      `${k} has ${a} stickers and gets ${b} more. How many stickers does ${k} have now?`,
      `A class read ${a} pages on Monday and ${b} pages on Tuesday. How many pages did they read in all?`,
      `The bake sale sold ${a} cookies and ${b} brownies. How many treats did it sell?`,
    ])
    return {
      questionText: stem,
      correctAnswer: withCommas(a + b),
      hint: 'Are you putting groups together, or taking some away?',
      checkWork: `Put the groups together: ${a} + ${b} = ${withCommas(a + b)}.`,
    }
  }
  const { a, b } = borrowPair()
  const stem = pick([
    `A bakery made ${a} muffins. It sold ${b}. How many muffins are left?`,
    `There are ${a} seats in the gym. ${b} people are sitting down. How many seats are empty?`,
    `${k} has ${a} game tickets and trades in ${b} for a prize. How many tickets are left?`,
  ])
  return {
    questionText: stem,
    correctAnswer: withCommas(a - b),
    hint: 'Are you putting groups together, or taking some away?',
    checkWork: `Take away: ${a} ${MINUS} ${b} = ${a - b}. Check: ${a - b} + ${b} = ${a}.`,
  }
}

function a34RegroupTwice(): Problem {
  const r = Math.random()
  if (r < 0.45) {
    const [a, b] = retry(() => {
      const x = randInt(156, 689)
      const y = randInt(146, 399)
      return carries(x, y) === 2 && x + y < 1000 ? [x, y] : undefined
    })
    return {
      questionText: `What is ${a} + ${b}?`,
      correctAnswer: withCommas(a + b),
      hint: 'Add one place at a time, starting with the ones. Watch for more than one regroup.',
      checkWork: addWork(a, b),
    }
  }
  const bo = randInt(1, 9)
  const bt = randInt(1, 9)
  if (r < 0.55) {
    // 1,000 − a 3-digit number
    const bh = randInt(1, 8)
    const b = bh * 100 + bt * 10 + bo
    return {
      questionText: `What is 1,000 ${MINUS} ${b}?`,
      correctAnswer: withCommas(1000 - b),
      hint: 'There are 0 ones, 0 tens, and 0 hundreds. Regroup the 1 thousand first.',
      checkWork: `Regroup 1,000 as 9 hundreds, 9 tens, and 10 ones. Ones: 10 ${MINUS} ${bo} = ${10 - bo}. Tens: 9 ${MINUS} ${bt} = ${9 - bt}. ` +
        `Hundreds: 9 ${MINUS} ${bh} = ${9 - bh}. So 1,000 ${MINUS} ${b} = ${1000 - b}.`,
    }
  }
  // regroup across a 0 in the tens: 503 − 268
  const h = randInt(2, 9)
  const o = randInt(0, 8)
  const bOnes = randInt(o + 1, 9)
  const bh = randInt(1, h - 1)
  const a = h * 100 + o
  const b = bh * 100 + bt * 10 + bOnes
  return {
    questionText: `What is ${a} ${MINUS} ${b}?`,
    correctAnswer: withCommas(a - b),
    hint: 'There are no tens to regroup. Regroup 1 hundred as 10 tens first.',
    checkWork: `Regroup ${a} as ${placeCount(h - 1, 2)}, 9 tens, and ${o + 10} ones. Ones: ${o + 10} ${MINUS} ${bOnes} = ${o + 10 - bOnes}. ` +
      `Tens: 9 ${MINUS} ${bt} = ${9 - bt}. Hundreds: ${h - 1} ${MINUS} ${bh} = ${h - 1 - bh}. So ${a} ${MINUS} ${b} = ${a - b}.`,
  }
}

function a34TwoStep(): Problem {
  const k = kid()
  const v = randInt(0, 3)
  if (v === 0) {
    const a = randInt(300, 600)
    const b = randInt(100, 299)
    const c = randInt(100, 299)
    const ans = a + b - c
    return {
      questionText: `The school library has ${a} books. It gets ${b} new books. Then students check out ${c} books. How many books are still in the library?`,
      correctAnswer: withCommas(ans),
      hint: 'Do it in two steps. First find how many books there are after the new ones come in.',
      checkWork: `${a} + ${b} = ${a + b}. Then ${a + b} ${MINUS} ${c} = ${ans}.`,
    }
  }
  if (v === 1) {
    const a = randInt(200, 500)
    const b = randInt(100, 199)
    const c = randInt(100, 399)
    const ans = a - b + c
    return {
      questionText: `${k} had ${a} stickers and gave ${b} to friends. Then ${k} got ${c} more. How many stickers does ${k} have now?`,
      correctAnswer: withCommas(ans),
      hint: 'Do it in two steps. First find how many stickers are left after giving some away.',
      checkWork: `${a} ${MINUS} ${b} = ${a - b}. Then ${a - b} + ${c} = ${ans}.`,
    }
  }
  if (v === 2) {
    const a = randInt(150, 399)
    const b = randInt(150, 399)
    const goal = (Math.floor((a + b) / 100) + 1 + randInt(0, 1)) * 100
    const ans = goal - a - b
    return {
      questionText: `Two classes collected cans. One class got ${a} cans and the other got ${b} cans. Their goal is ${withCommas(goal)} cans. How many more cans do they need?`,
      correctAnswer: withCommas(ans),
      hint: 'Do it in two steps. First find how many cans they have so far.',
      checkWork: `${a} + ${b} = ${a + b} cans so far. ${withCommas(goal)} ${MINUS} ${a + b} = ${ans} more cans.`,
    }
  }
  const a = randInt(200, 499)
  const b = randInt(200, 450)
  const c = randInt(250, a + b - 50)
  const ans = a + b - c
  return {
    questionText: `${k} scored ${a} points in round 1 and ${b} points in round 2. The other team scored ${c} points in all. How many more points did ${k} score than the other team?`,
    correctAnswer: withCommas(ans),
    hint: `Do it in two steps. First find ${k}'s total points.`,
    checkWork: `${a} + ${b} = ${a + b}. Then ${a + b} ${MINUS} ${c} = ${ans}.`,
  }
}

// ===========================================================================
// 3.4C  Count money
// ===========================================================================

type CoinKey = 'quarters' | 'dimes' | 'nickels' | 'pennies'
type Coins = Partial<Record<CoinKey, number>>

const COIN_TYPES: readonly { key: CoinKey; one: string; many: string; cents: number }[] = [
  { key: 'quarters', one: 'quarter', many: 'quarters', cents: 25 },
  { key: 'dimes', one: 'dime', many: 'dimes', cents: 10 },
  { key: 'nickels', one: 'nickel', many: 'nickels', cents: 5 },
  { key: 'pennies', one: 'penny', many: 'pennies', cents: 1 },
]

function coinCents(c: Coins): number {
  return COIN_TYPES.reduce((s, t) => s + (c[t.key] ?? 0) * t.cents, 0)
}

function coinCount(c: Coins): number {
  return COIN_TYPES.reduce((s, t) => s + (c[t.key] ?? 0), 0)
}

function coinKinds(c: Coins): number {
  return COIN_TYPES.filter((t) => (c[t.key] ?? 0) > 0).length
}

/** "2 one-dollar bills, 3 quarters, and 1 dime" */
function moneyWords(c: Coins, dollars = 0): string {
  const parts: string[] = []
  if (dollars) parts.push(`${dollars} one-dollar bill${dollars === 1 ? '' : 's'}`)
  for (const t of COIN_TYPES) {
    const n = c[t.key] ?? 0
    if (n) parts.push(`${n} ${n === 1 ? t.one : t.many}`)
  }
  return listAnd(parts)
}

/** Running totals, biggest coins first: "25, 50, 60, 65, 66" */
function countOn(c: Coins): string {
  const out: number[] = []
  let total = 0
  for (const t of COIN_TYPES) {
    for (let i = 0; i < (c[t.key] ?? 0); i++) {
      total += t.cents
      out.push(total)
    }
  }
  return out.join(', ')
}

/** A handful of coins (at least 2 kinds) worth less than $1. */
function randomCoins(max: Record<CoinKey, number>, maxCount: number): Coins {
  return retry(() => {
    const c: Coins = {
      quarters: randInt(0, max.quarters), dimes: randInt(0, max.dimes), nickels: randInt(0, max.nickels), pennies: randInt(0, max.pennies),
    }
    return coinKinds(c) >= 2 && coinCents(c) < 100 && coinCount(c) <= maxCount ? c : undefined
  })
}

/** Two kinds of coins, as numbers someone might say out loud. */
function twoCoinKinds(): { c: Coins; x: (typeof COIN_TYPES)[number]; y: (typeof COIN_TYPES)[number] } {
  return retry(() => {
    const [x, y] = sample(COIN_TYPES, 2).sort((p, q) => q.cents - p.cents)
    const c: Coins = {
      [x.key]: randInt(1, x.key === 'quarters' ? 3 : 4),
      [y.key]: randInt(1, y.key === 'quarters' ? 3 : 4),
    }
    return coinCents(c) < 100 ? { c, x, y } : undefined
  })
}

function c34CoinsPicture(): Problem {
  const c = randomCoins({ quarters: 2, dimes: 4, nickels: 3, pennies: 4 }, 9)
  const v = coinCents(c)
  return {
    questionText: 'How much money is shown? Write the answer in cents.',
    correctAnswer: String(v),
    acceptableAnswers: [`${v}¢`, `${v} cents`],
    figureSvg: moneyPicture({ ...c, ariaLabel: 'Picture of coins' }),
    hint: 'Start with the coins worth the most. Then count on with the rest.',
    checkWork: `Count on: ${countOn(c)}. That is ${v}¢.`,
  }
}

function c34CoinWords(): Problem {
  const k = kid()
  const { c, x, y } = twoCoinKinds()
  const nx = c[x.key] ?? 0
  const ny = c[y.key] ?? 0
  const v = coinCents(c)
  const wrong = [
    ...(c.nickels ? [v + c.nickels * 5] : []), // a nickel counted as 10¢
    nx * y.cents + ny * x.cents, // mixed up which coin is worth what
    nx + ny, // counted the coins, not their value
    nx * x.cents, // forgot the second kind of coin
    ny * y.cents,
  ].filter((w) => w < 100)
  const m = mc(`${k} has ${moneyWords(c)}. How much money does ${k} have?`, `${v}¢`, wrong.map((w) => `${w}¢`))
  return {
    ...m,
    hint: `A ${x.one} is ${x.cents}¢. A ${y.one} is ${y.cents}¢. Count on, starting with the ${x.many}.`,
    checkWork: `Count on: ${countOn(c)}. That is ${v}¢.`,
  }
}

function c34BillsPicture(): Problem {
  const k = kid()
  const dollars = randInt(1, 5)
  const c = randomCoins({ quarters: 3, dimes: 4, nickels: 2, pennies: 4 }, 10)
  const cv = coinCents(c)
  const total = dollars * 100 + cv
  return {
    questionText: `${k} has the money shown. How much money does ${k} have?`,
    correctAnswer: formatMoney(total),
    figureSvg: moneyPicture({ dollars, ...c, ariaLabel: 'Picture of one-dollar bills and coins' }),
    hint: 'Count the dollar bills first. Then count on with the coins, starting with the ones worth the most.',
    checkWork: `${dollars} one-dollar bill${dollars === 1 ? '' : 's'} = $${dollars}. Coins: ${countOn(c)} = ${cv}¢. ` +
      `$${dollars} and ${cv}¢ = ${formatMoney(total)}.`,
  }
}

function c34BillsWords(): Problem {
  const k = kid()
  const dollars = randInt(1, 4)
  const { c, x, y } = twoCoinKinds()
  const nx = c[x.key] ?? 0
  const ny = c[y.key] ?? 0
  const cv = coinCents(c)
  const total = dollars * 100 + cv
  const wrong = [
    ...(c.nickels ? [total + c.nickels * 5] : []), // a nickel counted as 10¢
    dollars * 100 + nx * y.cents + ny * x.cents, // mixed up which coin is worth what
    dollars * 100 + nx + ny, // counted each coin as 1¢
    cv, // forgot the bills
    total - y.cents, // skipped one coin
  ]
  const m = mc(`${k} has ${moneyWords(c, dollars)}. How much money does ${k} have?`, formatMoney(total), wrong.map((w) => formatMoney(w)))
  return {
    ...m,
    hint: `Count the bills first. Then count on: a ${x.one} is ${x.cents}¢ and a ${y.one} is ${y.cents}¢.`,
    checkWork: `${dollars} one-dollar bill${dollars === 1 ? '' : 's'} = $${dollars}. Coins: ${countOn(c)} = ${cv}¢. ` +
      `$${dollars} and ${cv}¢ = ${formatMoney(total)}.`,
  }
}

// ===========================================================================
// Registry
// ===========================================================================

export const coreNumberTemplates: ProblemTemplate[] = [
  // 3.2A Place value
  tpl('digit-value', '3.2A', 'Value of a digit', 'easy', 'multiple-choice', a32DigitValue),
  tpl('build', '3.2A', 'Build a number', 'easy', 'integer', a32Build),
  tpl('expanded-form', '3.2A', 'Which is the expanded form?', 'medium', 'multiple-choice', a32ExpandedMC),
  tpl('build-mixed', '3.2A', 'Build a number from mixed-up parts', 'medium', 'integer', a32BuildMixed),

  // 3.2D Compare and order
  tpl('compare', '3.2D', 'Compare with >, <, =', 'easy', 'multiple-choice', d32Compare),
  tpl('greatest-least', '3.2D', 'Greatest or least', 'easy', 'multiple-choice', d32GreatestLeast),
  tpl('compare-big', '3.2D', 'Compare bigger numbers', 'medium', 'multiple-choice', d32CompareBig),
  tpl('order', '3.2D', 'Put numbers in order', 'medium', 'multiple-choice', d32Order),

  // 3.4B Round to 10 and 100
  tpl('round-ten', '3.4B', 'Round to the nearest ten', 'easy', 'integer', () => roundEasy(10)),
  tpl('round-hundred', '3.4B', 'Round to the nearest hundred', 'easy', 'integer', () => roundEasy(100)),
  tpl('estimate', '3.4B', 'Estimate a sum or difference', 'medium', 'multiple-choice', b34Estimate),
  tpl('which-rounds', '3.4B', 'Which number rounds to it?', 'medium', 'multiple-choice', b34WhichRounds),
  tpl('round-story', '3.4B', 'Rounding in a story', 'medium', 'integer', b34RoundStory),

  // 3.4A Add and subtract within 1,000
  tpl('add', '3.4A', 'Add with regrouping', 'easy', 'integer', a34Add),
  tpl('subtract', '3.4A', 'Subtract with regrouping', 'easy', 'multiple-choice', a34Subtract),
  tpl('story', '3.4A', 'Add or subtract story', 'easy', 'integer', a34Story),
  tpl('regroup-twice', '3.4A', 'Regroup more than once', 'medium', 'integer', a34RegroupTwice),
  tpl('two-step', '3.4A', 'Two-step story', 'medium', 'integer', a34TwoStep),

  // 3.4C Count money
  tpl('coins-picture', '3.4C', 'Count the coins', 'easy', 'integer', c34CoinsPicture),
  tpl('coin-words', '3.4C', 'How much money?', 'easy', 'multiple-choice', c34CoinWords),
  tpl('bills-picture', '3.4C', 'Count bills and coins', 'medium', 'money', c34BillsPicture),
  tpl('bills-words', '3.4C', 'Bills and coins in a story', 'medium', 'multiple-choice', c34BillsWords),
]
