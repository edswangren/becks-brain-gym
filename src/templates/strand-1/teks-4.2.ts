import type { Difficulty, GeneratedProblem, ProblemTemplate } from '../types'
import { randInt } from '../../utils/math'
import { fractionBar, numberLine } from '../../utils/svg'
import { hundredthsGrids, moneyPicture } from '../../utils/svg-decimals'
import {
  COMPARE_CHOICES, compareSymbol, expandedText, formatHundredths, formatMoney, hundredthsToWords, LETTERS, multipleChoice, pick,
  placeCount, placeName, placesFor, placeUnit, randomTerms, shuffle, termsHundredths,
  termValueText, withCommas, wholeToWords, type Term,
} from '../../utils/place-value'

// 4.2A Place value ×10 and ÷10
// 4.2B Expanded notation (readiness)
// 4.2C Compare and order whole numbers to 1,000,000,000
// 4.2D Round through the hundred thousands
// 4.2E Tenths and hundredths with models and money
// 4.2F Compare and order decimals
// 4.2G Relate decimals to fractions (readiness)
// 4.2H Decimals on a number line

/** Standard form of a set of terms, e.g. "2,046,000.08". */
function standard(terms: readonly Term[]): string {
  return formatHundredths(termsHundredths(terms), placesFor(terms))
}

/** `count` random digits, none equal to `avoid` (index 0 is the greatest place). */
function digitsAvoiding(avoid: number, count: number, leadingNonZero: boolean): number[] {
  const out: number[] = []
  for (let i = 0; i < count; i++) {
    let d: number
    do d = randInt(i === 0 && leadingNonZero ? 1 : 0, 9)
    while (d === avoid)
    out.push(d)
  }
  return out
}

// ===========================================================================
// 4.2A  Place value: 10 times / one-tenth
// ===========================================================================

function a42TenTimes(): GeneratedProblem {
  const d = randInt(1, 9)
  const exp = randInt(1, 4)
  const base = d * 10 ** exp
  const kind = randInt(0, 2)
  if (kind === 0) {
    return {
      questionText: `What number is 10 times as much as ${withCommas(base)}?`,
      correctAnswer: withCommas(base * 10),
      answerFormat: 'integer',
      hint: 'Moving a digit one place to the left makes it worth 10 times as much.',
      checkWork: `${placeCount(d, exp)} × 10 = ${placeCount(d, exp + 1)}, so 10 × ${withCommas(base)} = ${withCommas(base * 10)}.`,
    }
  }
  if (kind === 1) {
    return {
      questionText: `What number is 1/10 of ${withCommas(base)}?`,
      correctAnswer: withCommas(base / 10),
      answerFormat: 'integer',
      hint: 'Moving a digit one place to the right makes it worth 1/10 as much.',
      checkWork: `1/10 of ${placeCount(d, exp)} is ${placeCount(d, exp - 1)}, so the answer is ${withCommas(base / 10)}.`,
    }
  }
  return {
    questionText: `${withCommas(base * 10)} is 10 times as much as what number?`,
    correctAnswer: withCommas(base),
    answerFormat: 'integer',
    hint: 'Which number, moved one place to the left, becomes this number?',
    checkWork: `${withCommas(base)} × 10 = ${withCommas(base * 10)}. The digit ${d} moves from the ${placeName(exp)} to the ${placeName(exp + 1)}.`,
  }
}

function a42SameDigit(): GeneratedProblem {
  const gap = randInt(1, 2)
  const high = randInt(gap, 6)
  const low = high - gap
  const len = randInt(high + 1, 7)
  const d = randInt(1, 9)
  const digits = digitsAvoiding(d, len, true) // index 0 is the greatest place (len - 1)
  digits[len - 1 - high] = d
  digits[len - 1 - low] = d
  const n = Number(digits.join(''))
  const times = 10 ** gap
  return {
    questionText: `In ${withCommas(n)}, the value of the ${d} in the ${placeName(high)} place is how many times the value of the ${d} in the ${placeName(low)} place?`,
    correctAnswer: withCommas(times),
    answerFormat: 'integer',
    hint: 'Each place is worth 10 times the place to its right. Count how many places apart the digits are.',
    checkWork: `${placeCount(d, high)} = ${withCommas(d * 10 ** high)} and ${placeCount(d, low)} = ${withCommas(d * 10 ** low)}. ` +
      `They are ${gap} place${gap > 1 ? 's' : ''} apart, so ${withCommas(d * 10 ** high)} is ${withCommas(times)} times ${withCommas(d * 10 ** low)}.`,
  }
}

function a42Relationship(): GeneratedProblem {
  // places: 2 hundreds .. -2 hundredths; the number always shows 3 whole digits and 2 decimal digits
  const places = [2, 1, 0, -1, -2]
  let pA: number
  let pB: number
  do {
    pA = pick(places)
    pB = pick(places)
  } while (pA === pB || Math.abs(pA - pB) > 2 || (pA >= 0 && pB >= 0))
  const d = randInt(1, 9)
  const digits = digitsAvoiding(d, 5, true)
  digits[2 - pA] = d
  digits[2 - pB] = d
  const num = `${digits.slice(0, 3).join('')}.${digits.slice(3).join('')}`
  const k = Math.abs(pA - pB)
  const correct = pA > pB ? `${10 ** k} times` : `1/${10 ** k} of`
  const all = ['10 times', '100 times', '1/10 of', '1/100 of']
  const mc = multipleChoice(
    `In ${num}, the value of the ${d} in the ${placeName(pA)} place is ___ the value of the ${d} in the ${placeName(pB)} place.`,
    correct, all.filter((o) => o !== correct),
  )
  return {
    ...mc,
    answerFormat: 'multiple-choice',
    hint: `Moving left makes a digit worth 10 times as much; moving right makes it 1/10 as much.`,
    checkWork: `${d} in the ${placeName(pA)} = ${termValueText({ d, p: pA })}. ${d} in the ${placeName(pB)} = ${termValueText({ d, p: pB })}. ` +
      `The first is ${k} place${k > 1 ? 's' : ''} to the ${pA > pB ? 'left' : 'right'}, so it is ${correct} the second (${mc.letter}).`,
  }
}

// ===========================================================================
// 4.2B  Expanded notation
// ===========================================================================

function b42ExpandedToStandard(): GeneratedProblem {
  let clean: Term[]
  do clean = randomTerms(randInt(4, 6), 0, 0.3)
  while (clean.length < 3 || clean.length === Math.max(...clean.map((t) => t.p)) + 1)
  const n = termsHundredths(clean) / 100
  const missing = [...Array(Math.max(...clean.map((t) => t.p)) + 1).keys()].filter((p) => !clean.some((t) => t.p === p))
  return {
    questionText: `Write ${expandedText(clean)} in standard form.`,
    correctAnswer: withCommas(n),
    answerFormat: 'integer',
    hint: 'Put each digit in its place. A place with nothing in it gets a 0.',
    checkWork: `${expandedText(clean)} = ${withCommas(n)}.` +
      (missing.length ? ` There are no ${missing.reverse().map(placeName).join(' or ')}, so ${missing.length > 1 ? 'those places get' : 'that place gets'} a 0.` : ''),
  }
}

function b42DigitValue(): GeneratedProblem {
  const len = randInt(5, 7)
  // digits all different so the asked digit appears once
  const digits = shuffle([0, 1, 2, 3, 4, 5, 6, 7, 8, 9]).slice(0, len)
  if (digits[0] === 0) [digits[0], digits[1]] = [digits[1], digits[0]]
  const n = Number(digits.join(''))
  let idx: number
  do idx = randInt(0, len - 1)
  while (digits[idx] === 0)
  const p = len - 1 - idx
  const d = digits[idx]
  return {
    questionText: `What is the value of the digit ${d} in ${withCommas(n)}?`,
    correctAnswer: withCommas(d * 10 ** p),
    answerFormat: 'integer',
    hint: 'Find the place the digit is in. Its value is the digit times that place.',
    checkWork: `The ${d} is in the ${placeName(p)} place: ${d} × ${placeUnit(p)} = ${withCommas(d * 10 ** p)}.`,
  }
}

function b42WordsToStandard(): GeneratedProblem {
  const terms = randomTerms(randInt(6, 8), 0, 0.45)
  const n = termsHundredths(terms) / 100
  return {
    questionText: `Write this number in standard form: ${wholeToWords(n)}.`,
    correctAnswer: withCommas(n),
    answerFormat: 'integer',
    hint: 'Each comma in the words marks a period: millions, then thousands, then ones. Every period has 3 digits.',
    checkWork: `${wholeToWords(n)} = ${withCommas(n)}. Expanded: ${expandedText(terms)}.`,
  }
}

function b42DecimalExpanded(): GeneratedProblem {
  const terms = randomTerms(randInt(1, 3), -2, 0.3)
  if (!terms.some((t) => t.p < 0)) terms.push({ d: randInt(1, 9), p: -2 })
  const style = Math.random() < 0.5 ? 'value' : 'product'
  const ordered = style === 'product' && Math.random() < 0.4 ? shuffle(terms) : terms
  const expr = style === 'value'
    ? expandedText(ordered)
    : ordered.map((t) => `(${t.d} × ${placeUnit(t.p)})`).join(' + ')
  const ans = standard(terms)
  return {
    questionText: `Write ${expr} as a decimal in standard form.`,
    correctAnswer: ans,
    answerFormat: 'decimal',
    hint: '0.1 is one tenth and 0.01 is one hundredth. Line up each part by place value.',
    checkWork: `${expandedText(terms)} = ${ans}.`,
  }
}

/** Wrong expanded forms that model place-value slips: a digit shifted one place, or a digit left out. */
function expandedDistractors(terms: Term[]): Term[][] {
  const occupied = new Set(terms.map((t) => t.p))
  const decimalShifts: Term[][] = []
  const shifts: Term[][] = []
  terms.forEach((t, i) => {
    for (const dp of [1, -1]) {
      const p = t.p + dp
      if (p < -2 || p > 8 || occupied.has(p)) continue
      const next = terms.map((u, j) => (j === i ? { d: u.d, p } : u))
      if (t.p < 0 || p < 0) decimalShifts.push(next)
      else shifts.push(next)
    }
  })
  const drops = terms.length > 2 ? terms.slice(1).map((_, i) => terms.filter((__, j) => j !== i + 1)) : []
  return [...shuffle(decimalShifts).slice(0, 1), ...shuffle([...shifts, ...drops]), ...shuffle(decimalShifts).slice(1)]
}

function b42StandardToExpandedMC(): GeneratedProblem {
  const withDecimal = Math.random() < 0.6
  let uniq: Term[]
  do uniq = randomTerms(randInt(3, 6), withDecimal ? -2 : 0, 0.4)
  while (uniq.length < 3)
  const correct = expandedText(uniq)
  const mc = multipleChoice(
    `Which shows ${standard(uniq)} in expanded notation?`,
    correct, expandedDistractors(uniq).map((ts) => expandedText(ts)),
  )
  return {
    ...mc,
    answerFormat: 'multiple-choice',
    hint: `Check each digit's place, and skip any place that has a 0.`,
    checkWork: `${standard(uniq)} = ${correct} (${mc.letter}). Zeros are just placeholders, so they don't get a term.`,
  }
}

function dedupeTerms(terms: Term[]): Term[] {
  const seen = new Set<number>()
  return terms.filter((t) => (seen.has(t.p) ? false : (seen.add(t.p), true))).sort((a, b) => b.p - a.p)
}

/** A STAAR-style big number with a decimal part, e.g. 2,046,000.08. */
function bigDecimalTerms(): Term[] {
  const whole = randomTerms(randInt(5, 7), 0, 0.55)
  const kind = randInt(0, 2)
  const dec: Term[] = kind === 0 ? [{ d: randInt(1, 9), p: -2 }]
    : kind === 1 ? [{ d: randInt(1, 9), p: -1 }]
    : [{ d: randInt(1, 9), p: -1 }, { d: randInt(1, 9), p: -2 }]
  return [...whole, ...dec]
}

function b42WordsToExpandedMC(): GeneratedProblem {
  const terms = bigDecimalTerms()
  const h = termsHundredths(terms)
  const words = hundredthsToWords(h, placesFor(terms) === 2 ? 2 : 1)
  const correct = expandedText(terms)
  const mc = multipleChoice(
    `Which shows ${words} in expanded notation?`,
    correct, expandedDistractors(terms).map((ts) => expandedText(ts)),
  )
  return {
    ...mc,
    answerFormat: 'multiple-choice',
    hint: `Write the number in standard form first. "And" marks the decimal point.`,
    checkWork: `${words} = ${standard(terms)} = ${correct} (${mc.letter}).`,
  }
}

function b42ProductsToStandardMC(): GeneratedProblem {
  const terms = randomTerms(randInt(3, 5), -2, 0.45)
  if (!terms.some((t) => t.p < 0)) terms.push({ d: randInt(1, 9), p: pick([-1, -2]) })
  const sorted = dedupeTerms(terms)
  const shown = shuffle(sorted)
  const expr = shown.map((t) => `(${t.d} × ${placeUnit(t.p)})`).join(' + ')
  const correct = standard(sorted)
  const wrongs = expandedDistractors(sorted).map((ts) => standard(ts))
  // "pushed together" mistake: write the digits in a row and ignore the empty places
  const whole = sorted.filter((t) => t.p >= 0)
  const decs = sorted.filter((t) => t.p < 0)
  if (whole.length) {
    const squished = `${whole.map((t) => t.d).join('')}${decs.length ? '.' + decs.map((t) => t.d).join('') : ''}`
    const pretty = formatHundredths(Math.round(Number(squished) * 100), decs.length ? (decs.length as 1 | 2) : 0)
    wrongs.unshift(pretty)
  }
  const mc = multipleChoice(`Which number is equal to ${expr}?`, correct, wrongs)
  return {
    ...mc,
    answerFormat: 'multiple-choice',
    hint: `The parts are not in order. Sort them by place value first.`,
    checkWork: `In order: ${expandedText(sorted)} = ${correct} (${mc.letter}). Empty places get a 0.`,
  }
}

function b42WordsDecimalToStandard(): GeneratedProblem {
  const terms = Math.random() < 0.5 ? bigDecimalTerms() : [...randomTerms(randInt(2, 4), 0, 0.4), ...randomTerms(-1, -2, 0.3)]
  const sorted = dedupeTerms(terms)
  const h = termsHundredths(sorted)
  const places = placesFor(sorted) === 2 ? 2 : 1
  const ans = formatHundredths(h, places)
  return {
    questionText: `Write this number in standard form: ${hundredthsToWords(h, places)}.`,
    correctAnswer: ans,
    answerFormat: 'decimal',
    hint: '"And" is the decimal point. Tenths use 1 decimal place; hundredths use 2.',
    checkWork: `${hundredthsToWords(h, places)} = ${ans}.`,
  }
}

// ===========================================================================
// 4.2C  Compare and order whole numbers
// ===========================================================================

/** A random n-digit number. */
function randDigits(len: number): number {
  return randInt(10 ** (len - 1), 10 ** len - 1)
}

/** Copy of n with the digit in place p changed (keeps the leading digit nonzero). */
function changeDigit(n: number, p: number): number {
  const s = String(n).split('').map(Number)
  const idx = s.length - 1 - p
  let d: number
  do d = randInt(idx === 0 ? 1 : 0, 9)
  while (d === s[idx])
  s[idx] = d
  return Number(s.join(''))
}

function c42CompareSymbol(): GeneratedProblem {
  const len = randInt(5, 7)
  let a = randDigits(len)
  const r = Math.random()
  let b = r < 0.12 ? a : r < 0.3 ? randDigits(len - 1) : changeDigit(a, randInt(0, len - 2))
  if (Math.random() < 0.5) [a, b] = [b, a]
  const sym = compareSymbol(a, b)
  return {
    questionText: `Compare: ${withCommas(a)} ___ ${withCommas(b)}`,
    correctAnswer: sym,
    choices: [...COMPARE_CHOICES],
    answerFormat: 'multiple-choice',
    hint: 'Count the digits first. If they match, compare place by place from the left.',
    checkWork: sym === '='
      ? `Every digit matches, so ${withCommas(a)} = ${withCommas(b)}.`
      : String(a).length !== String(b).length
        ? `${withCommas(Math.max(a, b))} has more digits, so it is greater: ${withCommas(a)} ${sym} ${withCommas(b)}.`
        : `The first place that differs decides it: ${withCommas(a)} ${sym} ${withCommas(b)}.`,
  }
}

function c42GreatestLeast(): GeneratedProblem {
  const len = randInt(7, 9)
  const base = randDigits(len)
  const set = new Set<number>([base])
  while (set.size < 4) set.add(changeDigit(base, randInt(0, len - 2)))
  const nums = [...set]
  const greatest = Math.random() < 0.5
  const target = greatest ? Math.max(...nums) : Math.min(...nums)
  const ctx = pick([
    'Four video games were downloaded these numbers of times.',
    'Four online videos have these numbers of views.',
    'Four teams scored these points in a video game tournament.',
  ])
  const mc = multipleChoice(`${ctx} Which number is the ${greatest ? 'greatest' : 'least'}?`, withCommas(target), nums.filter((n) => n !== target).map(withCommas))
  return {
    ...mc,
    answerFormat: 'multiple-choice',
    hint: `The numbers have the same number of digits. Compare them place by place, starting on the left.`,
    checkWork: `Least to greatest: ${[...nums].sort((x, y) => x - y).map(withCommas).join(' < ')}. The ${greatest ? 'greatest' : 'least'} is ${withCommas(target)} (${mc.letter}).`,
  }
}

function c42OrderMC(): GeneratedProblem {
  // a 6-digit number starting with 9 hides among 7-digit numbers that start with 1:
  // ordering by the first digit puts it last, but it is really the least.
  const lead = randInt(1, 3)
  const big1 = lead * 1_000_000 + randInt(100_000, 999_999)
  const nums = new Set<number>([randInt(900_000, 999_999), big1])
  while (nums.size < 4) nums.add(changeDigit(big1, randInt(0, 5)))
  const list = shuffle([...nums])
  const correct = [...list].sort((a, b) => a - b)
  const byFirstDigits = [...list].sort((a, b) => String(a).localeCompare(String(b)))
  const swapped = [...correct]
  ;[swapped[1], swapped[2]] = [swapped[2], swapped[1]]
  const reversed = [...correct].reverse()
  const swapped2 = [...correct]
  ;[swapped2[2], swapped2[3]] = [swapped2[3], swapped2[2]]
  // semicolons between numbers, since the numbers themselves contain commas
  const fmt = (arr: number[]) => arr.map(withCommas).join('; ')
  const ascending = Math.random() < 0.7
  const target = ascending ? correct : reversed
  const wrong = ascending ? [byFirstDigits, swapped, reversed, swapped2] : [[...byFirstDigits].reverse(), [...swapped].reverse(), correct, [...swapped2].reverse()]
  const mc = multipleChoice(
    `Which list shows ${fmt(list)} in order from ${ascending ? 'least to greatest' : 'greatest to least'}?`,
    fmt(target), wrong.map(fmt),
  )
  return {
    ...mc,
    answerFormat: 'multiple-choice',
    hint: `Watch out: count the digits before you compare the first digits.`,
    checkWork: `${withCommas(correct[0])} has only 6 digits, so it is the least. Then compare the 7-digit numbers place by place: ${correct.map(withCommas).join(' < ')} (${mc.letter}).`,
  }
}

// ===========================================================================
// 4.2D  Rounding
// ===========================================================================

function roundTo(n: number, unit: number): number {
  return Math.floor(n / unit + 0.5) * unit
}

function roundingCheck(n: number, p: number): string {
  const unit = 10 ** p
  const lo = Math.floor(n / unit) * unit
  const hi = lo + unit
  const next = Math.floor((n % unit) / (unit / 10))
  const ans = roundTo(n, unit)
  return `${withCommas(n)} is between ${withCommas(lo)} and ${withCommas(hi)}. The digit to the right of the ${placeName(p)} is ${next}, ` +
    `so round ${next >= 5 ? 'up' : 'down'} to ${withCommas(ans)}.`
}

function d42RoundBasic(): GeneratedProblem {
  const p = randInt(2, 4)
  let n: number
  do n = randInt(10 ** (p + 1), 10 ** (p + 2) - 1)
  while (n % 10 ** p === 0)
  return {
    questionText: `Round ${withCommas(n)} to the nearest ${placeName(p).replace(/s$/, '')}.`,
    correctAnswer: withCommas(roundTo(n, 10 ** p)),
    answerFormat: 'integer',
    hint: 'Look at the digit just to the right of the rounding place. 5 or more rounds up.',
    checkWork: roundingCheck(n, p),
  }
}

function d42RoundBig(): GeneratedProblem {
  const p = randInt(4, 5)
  const len = randInt(p + 2, 7)
  let n: number
  do {
    n = randDigits(len)
    if (Math.random() < 0.3) {
      // regrouping case: a 9 in the rounding place that rolls over (e.g. 2,962,400 -> 3,000,000)
      const digits = String(n).split('').map(Number)
      digits[len - 1 - p] = 9
      digits[len - p] = randInt(5, 9)
      n = Number(digits.join(''))
    }
  } while (n % 10 ** p === 0)
  const ctx = pick([
    (x: string) => `A video game has been downloaded ${x} times.`,
    (x: string) => `The Austin library has ${x} books and movies.`,
    (x: string) => `A music video has ${x} views.`,
    (x: string) => `Fans bought ${x} tickets to Texas football games this season.`,
  ])
  const unitWord = placeName(p).replace(/s$/, '')
  return {
    questionText: `${ctx(withCommas(n))} What is this number rounded to the nearest ${unitWord}?`,
    correctAnswer: withCommas(roundTo(n, 10 ** p)),
    answerFormat: 'integer',
    hint: `Underline the ${unitWord}s digit, then look one place to its right.`,
    checkWork: roundingCheck(n, p),
  }
}

function d42WhichCouldBe(): GeneratedProblem {
  const p = randInt(3, 5)
  const unit = 10 ** p
  // R is a 6- or 7-digit multiple of unit whose rounding digit is 1..8
  const len = randInt(6, 7)
  let m: number
  do m = randInt(10 ** (len - 1 - p), 10 ** (len - p) - 1)
  while (m % 10 === 0 || m % 10 === 9)
  const R = m * unit
  const correct = randInt(R - unit / 2 + 1, R + unit / 2 - 1)
  const truncation = randInt(R + unit / 2 + 1, R + unit - 1) // starts like R but rounds up
  const below = randInt(R - unit + 1, R - unit / 2 - 1) // rounds down to the multiple below
  const boundary = R + unit / 2 // exactly halfway rounds up
  const unitWord = placeName(p).replace(/s$/, '')
  const mc = multipleChoice(
    `A number rounded to the nearest ${unitWord} is ${withCommas(R)}. Which could be the number?`,
    withCommas(correct), [truncation, below, boundary].map(withCommas),
  )
  return {
    ...mc,
    answerFormat: 'multiple-choice',
    hint: `Find the smallest and largest numbers that round to ${withCommas(R)}.`,
    checkWork: `Numbers from ${withCommas(R - unit / 2)} to ${withCommas(R + unit / 2 - 1)} round to ${withCommas(R)}. ` +
      `${withCommas(correct)} is in that range (${mc.letter}). ${withCommas(boundary)} rounds up to ${withCommas(R + unit)}.`,
  }
}

// ===========================================================================
// 4.2E  Decimals with models and money
// ===========================================================================

function e42GridDecimal(): GeneratedProblem {
  if (Math.random() < 0.35) {
    const t = randInt(1, 9)
    return {
      questionText: 'The whole bar is 1. What decimal names the shaded part?',
      correctAnswer: `0.${t}`,
      answerFormat: 'decimal',
      figureSvg: fractionBar({ parts: 10, shaded: t, ariaLabel: 'A bar split into 10 equal parts, some shaded' }),
      hint: 'Each part is one tenth.',
      checkWork: `${t} of 10 equal parts are shaded: ${t} ${t === 1 ? 'tenth' : 'tenths'} = 0.${t}.`,
    }
  }
  let n: number
  do n = randInt(1, 99)
  while (n % 10 === 0)
  return {
    questionText: 'The whole grid is 1. What decimal names the shaded part?',
    correctAnswer: formatHundredths(n, 2),
    answerFormat: 'decimal',
    figureSvg: hundredthsGrids({ shaded: n }),
    hint: 'Each column is one tenth. Each small square is one hundredth.',
    checkWork: `${Math.floor(n / 10)} full column${Math.floor(n / 10) === 1 ? '' : 's'} (tenths) and ${n % 10} more square${n % 10 === 1 ? '' : 's'} (hundredths) = ${n} ${n === 1 ? 'hundredth' : 'hundredths'} = ${formatHundredths(n, 2)}.`,
  }
}

function e42GridsOverOne(): GeneratedProblem {
  const wholes = randInt(1, 2)
  const part = randInt(1, 99)
  const total = wholes * 100 + part
  return {
    questionText: 'Each grid is one whole. What decimal names the shaded part of the model?',
    correctAnswer: formatHundredths(total),
    answerFormat: 'decimal',
    figureSvg: hundredthsGrids({ shaded: total, grids: wholes + 1 }),
    hint: 'A fully shaded grid is 1 whole. Then count the tenths (columns) and hundredths (squares).',
    checkWork: `${wholes} full grid${wholes > 1 ? 's' : ''} = ${wholes}, plus ${part} ${part === 1 ? 'hundredth' : 'hundredths'} = ${formatHundredths(total)}.`,
  }
}

function e42MoneyPicture(): GeneratedProblem {
  const dollars = randInt(0, 4)
  const dimes = randInt(dollars === 0 ? 1 : 0, 9)
  const pennies = randInt(0, 9)
  const cents = dollars * 100 + dimes * 10 + pennies
  const who = pick(['Beck', 'Dillo', 'Sofia', 'Marcus', 'Priya', 'Diego'])
  return {
    questionText: `${who} has the money shown. How much money is it, in dollars?`,
    correctAnswer: formatMoney(cents),
    answerFormat: 'money',
    figureSvg: moneyPicture({ dollars, dimes, pennies, ariaLabel: 'Picture of one-dollar bills, dimes, and pennies' }),
    hint: 'A dime is one tenth of a dollar. A penny is one hundredth of a dollar.',
    checkWork: `${dollars} dollar${dollars === 1 ? '' : 's'} + ${dimes} dime${dimes === 1 ? '' : 's'} (${dimes} ${dimes === 1 ? 'tenth' : 'tenths'}) + ${pennies} penn${pennies === 1 ? 'y' : 'ies'} (${pennies} ${pennies === 1 ? 'hundredth' : 'hundredths'}) = ${formatMoney(cents)}.`,
  }
}

function moneyText(c: { dollars?: number; quarters?: number; dimes?: number; pennies?: number }): string {
  const parts: string[] = []
  const add = (n: number | undefined, one: string, many: string) => {
    if (n) parts.push(`${n} ${n === 1 ? one : many}`)
  }
  add(c.dollars, 'one-dollar bill', 'one-dollar bills')
  add(c.quarters, 'quarter', 'quarters')
  add(c.dimes, 'dime', 'dimes')
  add(c.pennies, 'penny', 'pennies')
  if (parts.length === 1) return parts[0]
  if (parts.length === 2) return `${parts[0]} and ${parts[1]}`
  return `${parts.slice(0, -1).join(', ')}, and ${parts[parts.length - 1]}`
}

function moneyValue(c: { dollars?: number; quarters?: number; dimes?: number; pennies?: number }): number {
  return (c.dollars ?? 0) * 100 + (c.quarters ?? 0) * 25 + (c.dimes ?? 0) * 10 + (c.pennies ?? 0)
}

function e42WhichMoneyMC(): GeneratedProblem {
  const D = randInt(1, 5)
  let T: number
  let H: number
  do {
    T = randInt(0, 9)
    H = randInt(0, 9)
  } while (T === H || T + H === 0)
  const target = D * 100 + T * 10 + H
  const correctCombo = T > 0 && Math.random() < 0.4
    ? { dollars: D, dimes: T - 1, pennies: H + 10 } // same value, less obvious
    : { dollars: D, dimes: T, pennies: H }
  const candidates = [
    { dollars: D, dimes: H, pennies: T }, // swapped tenths and hundredths
    { dollars: D, quarters: T, pennies: H }, // quarters treated like tenths
    { dollars: D, dimes: T * 10 + H }, // dimes as hundredths
    { dollars: D + 1, dimes: T, pennies: H },
    { dollars: D, dimes: T + 1, pennies: H },
  ].filter((c) => moneyValue(c) !== target)
  const mc = multipleChoice(`Which group of money is worth exactly ${formatMoney(target)}?`, moneyText(correctCombo), candidates.map(moneyText))
  return {
    ...mc,
    answerFormat: 'multiple-choice',
    hint: `Dimes are tenths of a dollar and pennies are hundredths. Add up each choice.`,
    checkWork: `${formatMoney(target)} = ${D} dollar${D > 1 ? 's' : ''}, ${T} ${T === 1 ? 'tenth' : 'tenths'}, ${H} ${H === 1 ? 'hundredth' : 'hundredths'}. ${moneyText(correctCombo)} = ${formatMoney(moneyValue(correctCombo))} (${mc.letter}).`,
  }
}

// ===========================================================================
// 4.2F  Compare and order decimals
// ===========================================================================

/** Display form for a value in hundredths, using 1 place when possible (or forced to 2). */
function dec(h: number, force2 = false): string {
  return formatHundredths(h, force2 || h % 10 !== 0 ? 2 : 1)
}

function f42CompareSymbol(): GeneratedProblem {
  const whole = randInt(0, 3) * 100
  const r = Math.random()
  let a: number
  let b: number
  let aStr: string
  let bStr: string
  if (r < 0.15) {
    a = b = whole + randInt(1, 9) * 10
    aStr = dec(a)
    bStr = dec(b, true)
  } else if (r < 0.6) {
    // longer is not always larger: 0.4 vs 0.38, or 0.07 vs 0.7
    const t = randInt(1, 9)
    a = whole + t * 10
    do b = whole + randInt(1, 99)
    while (b % 10 === 0 || b === a)
    aStr = dec(a)
    bStr = dec(b)
  } else {
    do {
      a = whole + randInt(1, 99)
      b = whole + randInt(1, 99)
    } while (a === b)
    aStr = dec(a)
    bStr = dec(b)
  }
  if (Math.random() < 0.5) {
    ;[a, b] = [b, a]
    ;[aStr, bStr] = [bStr, aStr]
  }
  const sym = compareSymbol(a, b)
  return {
    questionText: `Compare: ${aStr} ___ ${bStr}`,
    correctAnswer: sym,
    choices: [...COMPARE_CHOICES],
    answerFormat: 'multiple-choice',
    hint: 'Write both numbers with 2 decimal places, then compare.',
    checkWork: `With 2 decimal places: ${dec(a, true)} and ${dec(b, true)}. ` +
      `${a % 100} ${a % 100 === 1 ? 'hundredth' : 'hundredths'} ${sym === '=' ? 'is the same as' : sym === '>' ? 'is more than' : 'is less than'} ${b % 100} ${b % 100 === 1 ? 'hundredth' : 'hundredths'}, so ${aStr} ${sym} ${bStr}.`,
  }
}

/** Four distinct decimals with the same whole part, mixing tenths-only and hundredths. */
function fourDecimals(whole: number): number[] {
  const set = new Set<number>()
  const t = randInt(1, 8)
  set.add(whole + t * 10) // e.g. 0.6
  set.add(whole + t * 10 + randInt(1, 9)) // 0.6x
  set.add(whole + t) // 0.0t (same digit, wrong place)
  while (set.size < 4) set.add(whole + randInt(1, 99))
  return [...set]
}

function f42GreatestLeastMC(): GeneratedProblem {
  const whole = randInt(0, 2) * 100
  const nums = fourDecimals(whole)
  const greatest = Math.random() < 0.5
  const target = greatest ? Math.max(...nums) : Math.min(...nums)
  const ctx = pick([
    'Four frogs jumped these distances in meters.',
    'Four friends ran a race. Here are their times in minutes.',
    'Dillo weighed four bags of trail mix in pounds.',
  ])
  const mc = multipleChoice(`${ctx} Which number is the ${greatest ? 'greatest' : 'least'}?`, dec(target), nums.filter((n) => n !== target).map((n) => dec(n)))
  return {
    ...mc,
    answerFormat: 'multiple-choice',
    hint: `Line up the decimal points. Write each number with 2 decimal places.`,
    checkWork: `With 2 places: ${[...nums].sort((x, y) => x - y).map((n) => dec(n, true)).join(' < ')}. The ${greatest ? 'greatest' : 'least'} is ${dec(target)} (${mc.letter}).`,
  }
}

function f42OrderMC(): GeneratedProblem {
  const whole = randInt(1, 15) * 100
  const nums = shuffle(fourDecimals(whole))
  const correct = [...nums].sort((a, b) => a - b)
  // "longer is larger": order by number of decimal digits, then by value
  const longer = [...nums].sort((a, b) => (a % 10 === 0 ? 1 : 2) - (b % 10 === 0 ? 1 : 2) || a - b)
  // compare the digits after the point as whole numbers (6 < 59)
  const asWhole = [...nums].sort((a, b) => Number(dec(a).split('.')[1]) - Number(dec(b).split('.')[1]) || a - b)
  const swapped = [...correct]
  ;[swapped[1], swapped[2]] = [swapped[2], swapped[1]]
  const fmt = (arr: number[]) => arr.map((n) => dec(n)).join(', ')
  const ctx = pick(['Beck timed four sprints in seconds', 'The class measured four bluebonnet stems in inches', 'Four kids threw a ball. The distances in meters are'])
  const mc = multipleChoice(
    `${ctx}: ${fmt(nums)}. Which list shows them from least to greatest?`,
    fmt(correct), [longer, asWhole, swapped, [...correct].reverse()].map(fmt),
  )
  return {
    ...mc,
    answerFormat: 'multiple-choice',
    hint: `More digits does not mean bigger. Give every number 2 decimal places first.`,
    checkWork: `With 2 places: ${correct.map((n) => dec(n, true)).join(' < ')} (${mc.letter}).`,
  }
}

// ===========================================================================
// 4.2G  Decimals and fractions
// ===========================================================================

function g42FractionToDecimal(): GeneratedProblem {
  const tenths = Math.random() < 0.35
  const n = tenths ? randInt(1, 9) : randInt(1, 99)
  const den = tenths ? 10 : 100
  const h = tenths ? n * 10 : n
  const ans = formatHundredths(h, tenths ? 1 : 2)
  return {
    questionText: `Write ${n}/${den} as a decimal.`,
    correctAnswer: ans,
    answerFormat: 'decimal',
    hint: 'Tenths use 1 place after the decimal point. Hundredths use 2 places.',
    checkWork: `${n}/${den} = ${n} ${tenths ? 'tenth' : 'hundredth'}${n === 1 ? '' : 's'} = ${ans}.`,
  }
}

function fractionDistractors(n: number): string[] {
  // n hundredths (1..99)
  const t = Math.floor(n / 10)
  const o = n % 10
  const rev = o * 10 + t
  return [
    `${n}/10`,
    ...(o === 0 ? [`${t}/100`] : []),
    ...(t === 0 ? [`${o}/10`, `${o * 10}/100`] : []),
    ...(rev !== n && rev > 0 ? [`${rev}/100`] : []),
    `${100 - n}/100`,
    `1/${n}`,
  ]
}

function fracValue(s: string): number {
  const [a, b] = s.split('/').map(Number)
  return a / b
}

function g42DecimalToFractionMC(): GeneratedProblem {
  const n = Math.random() < 0.4 ? randInt(1, 9) : randInt(11, 99)
  const show = dec(n)
  const correct = n % 10 === 0 && Math.random() < 0.5 ? `${n / 10}/10` : `${n}/100`
  // Drop distractors equal to the answer, and keep only one per value (5/10 and 50/100 together give each other away).
  const seenValues = new Set([(n / 100).toFixed(6)])
  const wrong = fractionDistractors(n).filter((f) => {
    const v = fracValue(f).toFixed(6)
    if (seenValues.has(v)) return false
    seenValues.add(v)
    return true
  })
  const mc = multipleChoice(`Which fraction is equal to ${show}?`, correct, wrong)
  return {
    ...mc,
    answerFormat: 'multiple-choice',
    hint: `Read the decimal out loud. Does it end in tenths or hundredths?`,
    checkWork: `${show} is read as ${hundredthsToWords(n, n % 10 === 0 ? 1 : 2)}, so it equals ${correct} (${mc.letter}).`,
  }
}

function g42WordsOrMixedToDecimal(): GeneratedProblem {
  const useWords = Math.random() < 0.5
  // mixed numbers always have a whole part (plain fractions are the easy template)
  const whole = !useWords || Math.random() < 0.6 ? randInt(1, 25) : 0
  const tenths = Math.random() < 0.4
  const n = tenths ? randInt(1, 9) * 10 : randInt(1, 99)
  const h = whole * 100 + n
  const ans = formatHundredths(h, tenths ? 1 : 2)
  const frac = tenths ? `${n / 10}/10` : `${n}/100`
  const shown = useWords ? hundredthsToWords(h, tenths ? 1 : 2) : whole ? `${whole} ${frac}` : frac
  return {
    questionText: `Write ${useWords ? `"${shown}"` : shown} as a decimal.`,
    correctAnswer: ans,
    answerFormat: 'decimal',
    hint: 'The whole number goes before the decimal point. Tenths take 1 place; hundredths take 2.',
    checkWork: `${shown} = ${whole ? `${whole} and ` : ''}${tenths ? `${n / 10} tenth${n === 10 ? '' : 's'}` : `${n} hundredth${n === 1 ? '' : 's'}`} = ${ans}.`,
  }
}

function g42GridPairMC(): GeneratedProblem {
  let n: number
  do n = randInt(3, 97)
  while (n === 50)
  const tenthsOnly = n % 10 === 0
  const frac = tenthsOnly && Math.random() < 0.5 ? `${n / 10}/10` : `${n}/100`
  const correct = `${frac} and ${dec(n)}`
  const u = 100 - n
  const wrong = [
    `${frac} and ${formatHundredths(n * 10)}`, // 0.37 written as 3.7
    `${n}/10 and ${dec(n)}`,
    `${u}/100 and ${dec(u)}`, // the unshaded part
    `${n}/100 and ${formatHundredths(n * 100)}`,
  ]
  const mc = multipleChoice('The whole grid is 1. Which fraction and decimal both name the shaded part?', correct, wrong)
  return {
    ...mc,
    answerFormat: 'multiple-choice',
    figureSvg: hundredthsGrids({ shaded: n }),
    hint: `Count the shaded squares. The grid has 100 squares in all.`,
    checkWork: `${n} of 100 squares are shaded: ${n}/100 = ${dec(n)}${frac !== `${n}/100` ? ` = ${frac}` : ''} (${mc.letter}).`,
  }
}

function g42MixedHardToDecimal(): GeneratedProblem {
  const kind = randInt(0, 3)
  if (kind === 0) {
    // mixed number with a zero in the tenths: 4 7/100 -> 4.07
    const w = randInt(1, 40)
    const o = randInt(1, 9)
    return {
      questionText: `Write ${w} ${o}/100 as a decimal.`,
      correctAnswer: formatHundredths(w * 100 + o, 2),
      answerFormat: 'decimal',
      hint: 'How many tenths are there? Remember to hold that place with a digit.',
      checkWork: `${w} ${o}/100 = ${w} and ${o} hundredth${o === 1 ? '' : 's'}. There are 0 tenths, so it is ${formatHundredths(w * 100 + o, 2)}.`,
    }
  }
  if (kind === 1) {
    // fraction greater than 1: 135/100 -> 1.35
    const n = randInt(101, 399)
    return {
      questionText: `Write ${n}/100 as a decimal.`,
      correctAnswer: formatHundredths(n),
      answerFormat: 'decimal',
      hint: '100 hundredths make 1 whole.',
      checkWork: `${n}/100 = ${Math.floor(n / 100)} whole${n >= 200 ? 's' : ''} and ${n % 100} ${n % 100 === 1 ? 'hundredth' : 'hundredths'} = ${formatHundredths(n)}.`,
    }
  }
  if (kind === 2) {
    // tenths + hundredths: 3/10 + 4/100 -> 0.34
    const t = randInt(1, 9)
    const o = randInt(1, 9)
    return {
      questionText: `What is ${t}/10 + ${o}/100 written as a decimal?`,
      correctAnswer: formatHundredths(t * 10 + o, 2),
      answerFormat: 'decimal',
      hint: 'Tenths go in the first place after the decimal point, hundredths in the second.',
      checkWork: `${t}/10 = 0.${t} and ${o}/100 = 0.0${o}. Together: ${formatHundredths(t * 10 + o, 2)}.`,
    }
  }
  // tenths greater than 1 in a story: 27/10 -> 2.7
  let n: number
  do n = randInt(11, 59)
  while (n % 10 === 0)
  return {
    questionText: `Dillo ran ${n}/10 miles this week. Write the distance as a decimal.`,
    correctAnswer: formatHundredths(n * 10, 1),
    answerFormat: 'decimal',
    hint: '10 tenths make 1 whole.',
    checkWork: `${n}/10 = ${Math.floor(n / 10)} whole${n >= 20 ? 's' : ''} and ${n % 10} tenth${n % 10 === 1 ? '' : 's'} = ${formatHundredths(n * 10, 1)}.`,
  }
}

function g42EquivalentMC(): GeneratedProblem {
  if (Math.random() < 0.5) {
    // Which is NOT equal to 0.6?
    const t = randInt(1, 9)
    const v = t * 10
    const equal = [`${t}/10`, `${v}/100`, `0.${t}0`]
    const notEqual = pick([`${t}/100`, `0.0${t}`])
    const mc = multipleChoice(`Which is NOT equal to 0.${t}?`, notEqual, equal)
    return {
      ...mc,
      answerFormat: 'multiple-choice',
      hint: `Change each choice to hundredths and compare.`,
      checkWork: `0.${t} = ${t}/10 = ${v}/100 = 0.${t}0. But ${notEqual} is only ${t} hundredth${t === 1 ? '' : 's'}, so it is not equal (${mc.letter}).`,
    }
  }
  // Which decimal equals the mixed number?
  const w = randInt(1, 9)
  let o: number
  do o = randInt(1, 9)
  while (o === w)
  const correct = `${w}.0${o}`
  const mc = multipleChoice(`Which decimal is equal to ${w} ${o}/100?`, correct, [`${w}.${o}`, `${o}.0${w}`, `${w}${o}`])
  return {
    ...mc,
    answerFormat: 'multiple-choice',
    hint: `How many tenths does this number have?`,
    checkWork: `${w} ${o}/100 has ${w} ${w === 1 ? 'one' : 'ones'}, 0 tenths, and ${o} ${o === 1 ? 'hundredth' : 'hundredths'}: ${correct} (${mc.letter}).`,
  }
}

// ===========================================================================
// 4.2H  Number lines
// ===========================================================================

function h42Tenths(): GeneratedProblem {
  const w = Math.random() < 0.6 ? 0 : randInt(1, 9)
  const t = randInt(1, 9)
  return {
    questionText: 'What decimal is shown by point A on the number line?',
    correctAnswer: `${w}.${t}`,
    answerFormat: 'decimal',
    figureSvg: numberLine({ min: w, max: w + 1, intervals: 10, tickLabels: 'ends', points: [{ value: w + t / 10, label: 'A' }] }),
    hint: 'The space from one whole number to the next is split into 10 equal parts. What is each part worth?',
    checkWork: `Each tick is 0.1. Point A is ${t} tick${t > 1 ? 's' : ''} past ${w}, so it is at ${w}.${t}.`,
  }
}

function h42Hundredths(): GeneratedProblem {
  const w = randInt(0, 5)
  const t = randInt(0, 9)
  const k = randInt(1, 9)
  const minH = w * 100 + t * 10
  const value = minH + k
  return {
    questionText: 'What decimal is shown by point P on the number line?',
    correctAnswer: formatHundredths(value, 2),
    answerFormat: 'decimal',
    figureSvg: numberLine({
      min: minH / 100, max: (minH + 10) / 100, intervals: 10, tickLabels: 'ends',
      formatTick: (_v, i) => formatHundredths(i === 0 ? minH : minH + 10, 1),
      points: [{ value: value / 100, label: 'P' }],
    }),
    hint: 'How far apart are the two labeled numbers? That distance is split into 10 equal parts.',
    checkWork: `From ${formatHundredths(minH, 1)} to ${formatHundredths(minH + 10, 1)} is 0.1, split into 10 parts, so each tick is 0.01. P is ${k} ${k === 1 ? 'tick' : 'ticks'} past ${formatHundredths(minH, 1)}: ${formatHundredths(value, 2)}.`,
  }
}

function h42WhichPointMC(): GeneratedProblem {
  const w = randInt(0, 4)
  const t = randInt(0, 7)
  const minH = w * 100 + t * 10
  let k: number
  do k = randInt(2, 18)
  while (k === 10)
  const target = minH + k
  const offsets = new Set<number>([k])
  const near = Math.random() < 0.5 ? k + 1 : k - 1 // miscounted by one tick
  offsets.add(near)
  offsets.add(k < 10 ? k + 10 : k - 10) // off by a tenth
  while (offsets.size < 4) offsets.add(randInt(1, 19))
  const letters = shuffle([...LETTERS.slice(0, 4)])
  const pts = [...offsets].map((o, i) => ({ value: (minH + o) / 100, label: letters[i], o }))
  const correctLetter = pts[0].label
  const mid = minH + 10
  const figure = numberLine({
    min: minH / 100, max: (minH + 20) / 100, intervals: 20,
    formatTick: (_v, i) => (i % 10 === 0 ? formatHundredths(minH + i, 1) : ''),
    points: pts.map(({ value, label }) => ({ value, label })),
    ariaLabel: `Number line from ${formatHundredths(minH, 1)} to ${formatHundredths(minH + 20, 1)} with 20 equal intervals and points A, B, C, and D`,
  })
  const order = [...pts].sort((a, b) => a.o - b.o).map((p) => p.label).join(', ')
  return {
    questionText: `Which point is located at ${formatHundredths(target, 2)}?`,
    correctAnswer: correctLetter,
    choices: LETTERS.slice(0, 4),
    answerFormat: 'multiple-choice',
    figureSvg: figure,
    hint: `Each small tick is worth the same amount. Find what one tick is worth first.`,
    checkWork: `There are 10 ticks from ${formatHundredths(minH, 1)} to ${formatHundredths(mid, 1)}, so each tick is 0.01. ` +
      `${formatHundredths(target, 2)} is ${k} ${k === 1 ? 'tick' : 'ticks'} past ${formatHundredths(minH, 1)}: point ${correctLetter}. (Left to right the points are ${order}.)`,
  }
}

// ===========================================================================
// Registry
// ===========================================================================

function tpl(id: string, teksCode: string, title: string, difficulty: Difficulty, answerFormat: ProblemTemplate['answerFormat'], generate: () => GeneratedProblem): ProblemTemplate {
  return { id: `${teksCode}-${id}-${difficulty}`, teksCode, strand: 1, title, difficulty, answerFormat, generate }
}

export const teks42Templates: ProblemTemplate[] = [
  // 4.2A
  tpl('ten-times', '4.2A', '10 times as much, 1/10 as much', 'easy', 'integer', a42TenTimes),
  tpl('same-digit', '4.2A', 'Same digit, different places', 'medium', 'integer', a42SameDigit),
  tpl('relationship', '4.2A', 'Place value relationships with decimals', 'hard', 'multiple-choice', a42Relationship),

  // 4.2B (readiness)
  tpl('expanded-to-standard', '4.2B', 'Expanded form to standard form', 'easy', 'integer', b42ExpandedToStandard),
  tpl('digit-value', '4.2B', 'Value of a digit', 'easy', 'integer', b42DigitValue),
  tpl('words-to-standard', '4.2B', 'Word form to standard form', 'medium', 'integer', b42WordsToStandard),
  tpl('decimal-expanded', '4.2B', 'Decimal expanded notation', 'medium', 'decimal', b42DecimalExpanded),
  tpl('which-expanded', '4.2B', 'Which shows expanded notation?', 'medium', 'multiple-choice', b42StandardToExpandedMC),
  tpl('words-to-expanded', '4.2B', 'Word form to expanded notation', 'hard', 'multiple-choice', b42WordsToExpandedMC),
  tpl('products-to-standard', '4.2B', 'Scrambled expanded notation', 'hard', 'multiple-choice', b42ProductsToStandardMC),
  tpl('decimal-words-to-standard', '4.2B', 'Decimal word form to standard form', 'hard', 'decimal', b42WordsDecimalToStandard),

  // 4.2C
  tpl('compare', '4.2C', 'Compare with >, <, =', 'easy', 'multiple-choice', c42CompareSymbol),
  tpl('greatest-least', '4.2C', 'Greatest or least', 'medium', 'multiple-choice', c42GreatestLeast),
  tpl('order', '4.2C', 'Order big numbers', 'hard', 'multiple-choice', c42OrderMC),

  // 4.2D
  tpl('round', '4.2D', 'Round to hundreds, thousands, ten thousands', 'easy', 'integer', d42RoundBasic),
  tpl('round-big', '4.2D', 'Round to ten or hundred thousands', 'medium', 'integer', d42RoundBig),
  tpl('which-rounds', '4.2D', 'Which number rounds to it?', 'hard', 'multiple-choice', d42WhichCouldBe),

  // 4.2E
  tpl('grid', '4.2E', 'Decimal from a model', 'easy', 'decimal', e42GridDecimal),
  tpl('grids-over-one', '4.2E', 'Decimals greater than 1 from models', 'medium', 'decimal', e42GridsOverOne),
  tpl('money-picture', '4.2E', 'Money as a decimal', 'medium', 'money', e42MoneyPicture),
  tpl('which-money', '4.2E', 'Which coins match?', 'hard', 'multiple-choice', e42WhichMoneyMC),

  // 4.2F
  tpl('compare', '4.2F', 'Compare decimals', 'easy', 'multiple-choice', f42CompareSymbol),
  tpl('greatest-least', '4.2F', 'Greatest or least decimal', 'medium', 'multiple-choice', f42GreatestLeastMC),
  tpl('order', '4.2F', 'Order decimals', 'hard', 'multiple-choice', f42OrderMC),

  // 4.2G (readiness)
  tpl('fraction-to-decimal', '4.2G', 'Fraction to decimal', 'easy', 'decimal', g42FractionToDecimal),
  tpl('decimal-to-fraction', '4.2G', 'Decimal to fraction', 'easy', 'multiple-choice', g42DecimalToFractionMC),
  tpl('words-mixed', '4.2G', 'Words and mixed numbers to decimals', 'medium', 'decimal', g42WordsOrMixedToDecimal),
  tpl('grid-pair', '4.2G', 'Name a model as a fraction and decimal', 'medium', 'multiple-choice', g42GridPairMC),
  tpl('tricky-to-decimal', '4.2G', 'Tricky fractions to decimals', 'hard', 'decimal', g42MixedHardToDecimal),
  tpl('equivalent', '4.2G', 'Equal or not equal?', 'hard', 'multiple-choice', g42EquivalentMC),

  // 4.2H
  tpl('tenths', '4.2H', 'Tenths on a number line', 'easy', 'decimal', h42Tenths),
  tpl('hundredths', '4.2H', 'Hundredths on a number line', 'medium', 'decimal', h42Hundredths),
  tpl('which-point', '4.2H', 'Which point is it?', 'hard', 'multiple-choice', h42WhichPointMC),
]
