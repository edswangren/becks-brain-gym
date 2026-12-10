import type { AnswerFormat, Difficulty, GeneratedProblem, ProblemTemplate } from '../types'
import { randInt } from '../../utils/math'
import {
  allDistinct,
  fmt,
  fmtExact,
  fmtHundredths,
  fmtMoney,
  kid,
  kids,
  mcProblem,
  pick,
  placesNeeded,
  retry,
} from '../../utils/computation-helpers'
import { areaModel, dotArray } from '../../utils/svg-computation'

// TEKS 4.4 templates (strand 1): computation with whole numbers and decimals.
// No calculator on STAAR, so numbers stay in a range a 4th grader can do by hand.

type Gen = (d: Difficulty) => GeneratedProblem

const MINUS = '−'

function family(code: string, key: string, title: string, answerFormat: AnswerFormat, gen: Gen, difficulties: Difficulty[]): ProblemTemplate[] {
  return difficulties.map((difficulty) => ({
    id: `${code}-${key}-${difficulty}`,
    teksCode: code,
    strand: 1,
    title,
    difficulty,
    answerFormat,
    generate: () => gen(difficulty),
  }))
}

const ALL: Difficulty[] = ['easy', 'medium', 'hard']

function intAnswer(questionText: string, answer: number, hint: string, checkWork: string, figureSvg?: string): GeneratedProblem {
  return { questionText, correctAnswer: fmt(answer), answerFormat: 'integer', hint, checkWork, figureSvg }
}

/** Digits of n from the ones place up. */
function digits(n: number): number[] {
  return String(n).split('').reverse().map(Number)
}

/** "300 × 6 = 1,800; 40 × 6 = 240; 7 × 6 = 42" for a × (1-digit) b. */
function partialProducts(a: number, b: number): { parts: string; sum: string } {
  const pieces = digits(a)
    .map((dgt, i) => dgt * 10 ** i)
    .filter((v) => v > 0)
    .reverse()
  const parts = pieces.map((p) => `${fmt(p)} × ${b} = ${fmt(p * b)}`).join('; ')
  const sum = pieces.map((p) => fmt(p * b)).join(' + ')
  return { parts, sum }
}

/** Place-value pieces of n, biggest first, zeros dropped: 4,036 -> [4000, 30, 6]. */
function placePieces(n: number): number[] {
  return digits(n)
    .map((dgt, i) => dgt * 10 ** i)
    .filter((v) => v > 0)
    .reverse()
}

// ---------------------------------------------------------------------------
// 4.4A Add and subtract whole numbers and decimals
// ---------------------------------------------------------------------------

const wholeCompute: Gen = (d) => {
  const add = Math.random() < 0.5
  let a: number
  let b: number
  if (d === 'easy') {
    a = add ? randInt(1200, 5999) : randInt(4000, 9999)
    b = add ? randInt(1200, 3999) : randInt(1100, a - 900)
  } else if (d === 'medium') {
    // subtraction regroups across zeros, e.g. 60,005 − 27,368
    a = add ? randInt(10000, 59999) : randInt(3, 9) * 10000 + pick([0, randInt(1, 9) * 100]) + randInt(1, 9)
    b = add ? randInt(10000, 39999) : randInt(10000, a - 3000)
  } else {
    a = add ? randInt(100000, 499999) : randInt(2, 9) * 100000 + randInt(1, 9) * 100 + pick([0, randInt(1, 9)])
    b = add ? randInt(100000, 499999) : randInt(100000, a - 20000)
  }
  if (add) {
    const s = a + b
    return intAnswer(
      `Find the sum: ${fmt(a)} + ${fmt(b)}`,
      s,
      'Line up the place values. Regroup when a column adds up to 10 or more.',
      `${fmt(a)} + ${fmt(b)} = ${fmt(s)}. Check by subtracting: ${fmt(s)} ${MINUS} ${fmt(b)} = ${fmt(a)}.`,
    )
  }
  const diff = a - b
  return intAnswer(
    `Find the difference: ${fmt(a)} ${MINUS} ${fmt(b)}`,
    diff,
    d === 'easy'
      ? 'Line up the place values. If a top digit is too small, regroup from the next place.'
      : 'Regroup across the zeros: borrow from the first place to the left that is not 0.',
    `${fmt(a)} ${MINUS} ${fmt(b)} = ${fmt(diff)}. Check by adding: ${fmt(diff)} + ${fmt(b)} = ${fmt(a)}.`,
  )
}

/** Random hundredths value with exactly `places` decimal places and whole part in [lo, hi]. */
function decimalValue(places: 0 | 1 | 2, lo: number, hi: number): number {
  if (places === 0) return randInt(lo, hi) * 100
  if (places === 1) return randInt(lo, hi) * 100 + randInt(1, 9) * 10
  return randInt(lo, hi) * 100 + randInt(1, 9) * 10 + randInt(1, 9)
}

const decimalCompute: Gen = (d) => {
  let add = Math.random() < 0.5
  let a: number
  let b: number
  let pa: 0 | 1 | 2
  let pb: 0 | 1 | 2
  if (d === 'easy') {
    pa = pb = pick([1, 2] as const)
    a = decimalValue(pa, 1, 9)
    b = decimalValue(pb, 1, 9)
  } else if (d === 'medium') {
    // different numbers of decimal places: 7.3 − 2.46
    ;[pa, pb] = pick([[1, 2], [2, 1]] as const)
    a = decimalValue(pa, 2, 19)
    b = decimalValue(pb, 1, 9)
  } else {
    // a whole number minus a decimal (15 − 6.38), or bigger mixed-place sums
    if (Math.random() < 0.5) {
      add = false
      pa = 0
      pb = 2
      a = decimalValue(0, 6, 30)
      b = decimalValue(2, 1, a / 100 - 1)
    } else {
      ;[pa, pb] = pick([[1, 2], [2, 1], [2, 2]] as const)
      a = decimalValue(pa, 10, 89)
      b = decimalValue(pb, 10, 89)
    }
  }
  if (!add && b > a) {
    ;[a, b] = [b, a]
    ;[pa, pb] = [pb, pa]
  }
  if (!add && a === b) b -= 1 // keep the difference positive; b keeps 2 places
  const result = add ? a + b : a - b
  const op = add ? '+' : MINUS
  const shownA = fmtHundredths(a, pa)
  const shownB = fmtHundredths(b, placesNeeded(b) > pb ? placesNeeded(b) : pb)
  return {
    questionText: `Find the ${add ? 'sum' : 'difference'}: ${shownA} ${op} ${shownB}`,
    correctAnswer: fmtExact(result),
    answerFormat: 'decimal',
    hint: pa !== pb ? 'Line up the decimal points. Write a 0 so both numbers have the same number of places.' : 'Line up the decimal points, then add or subtract like whole numbers.',
    checkWork: `Line up the decimal points: ${fmtHundredths(a, 2)} ${op} ${fmtHundredths(b, 2)} = ${fmtHundredths(result, 2)}` +
      (fmtHundredths(result, 2) === fmtExact(result) ? '.' : `, which is ${fmtExact(result)}.`),
  }
}

const wholeWord: Gen = () => {
  const k = kid()
  const add = Math.random() < 0.5
  if (add) {
    const a = randInt(12000, 48999)
    const b = randInt(11000, 39999)
    const ctx = pick([
      `${k} scored ${fmt(a)} points on level 1 of a video game and ${fmt(b)} points on level 2. How many points did ${k} score in all?`,
      `The Austin library lent out ${fmt(a)} books in March and ${fmt(b)} books in April. How many books did it lend in both months?`,
      `A Texas farm planted ${fmt(a)} bluebonnet seeds last year and ${fmt(b)} this year. How many seeds is that altogether?`,
    ])
    return intAnswer(ctx, a + b, 'Both amounts are being put together. Add them, lining up the place values.', `${fmt(a)} + ${fmt(b)} = ${fmt(a + b)}.`)
  }
  const a = randInt(3, 9) * 10000 + pick([0, randInt(1, 9) * 1000]) + pick([0, randInt(1, 9) * 10])
  const b = randInt(10000, a - 2000)
  const ctx = pick([
    `A football stadium has ${fmt(a)} seats. ${fmt(b)} fans came to the game. How many seats were empty?`,
    `${k} needs ${fmt(a)} points to beat a video game level. ${k} has ${fmt(b)} points so far. How many more points does ${k} need?`,
    `Lake Travis had ${fmt(a)} visitors in July and ${fmt(b)} visitors in May. How many more visitors came in July?`,
  ])
  return intAnswer(ctx, a - b, 'Find how many more or how many are left. That means subtract.', `${fmt(a)} ${MINUS} ${fmt(b)} = ${fmt(a - b)}. Check: ${fmt(a - b)} + ${fmt(b)} = ${fmt(a)}.`)
}

const wholeTwoStep: Gen = () => {
  const k = kid()
  const v = randInt(0, 2)
  if (v === 0) {
    const a = randInt(8000, 15999)
    const b = randInt(6000, 12999)
    const goal = (Math.ceil((a + b) / 5000) + randInt(0, 1)) * 5000
    const ans = goal - a - b
    if (ans === 0) return wholeTwoStep('hard')
    return intAnswer(
      `A school wants to collect ${fmt(goal)} cans for the food bank. Students collected ${fmt(a)} cans in the fall and ${fmt(b)} cans in the spring. How many more cans do they need to reach the goal?`,
      ans,
      'Step 1: find how many cans they have. Step 2: compare that to the goal.',
      `${fmt(a)} + ${fmt(b)} = ${fmt(a + b)} cans so far. ${fmt(goal)} ${MINUS} ${fmt(a + b)} = ${fmt(ans)} more cans.`,
    )
  }
  if (v === 1) {
    const seats = randInt(40, 99) * 1000 + randInt(0, 9) * 100
    const adults = randInt(15000, 25000)
    const kidsCount = randInt(8000, seats - adults - 2000)
    const ans = seats - adults - kidsCount
    return intAnswer(
      `A stadium has ${fmt(seats)} seats. At a game, ${fmt(adults)} adults and ${fmt(kidsCount)} kids sat in the seats. How many seats were empty?`,
      ans,
      'First find how many people came. Then subtract from the number of seats.',
      `${fmt(adults)} + ${fmt(kidsCount)} = ${fmt(adults + kidsCount)} people. ${fmt(seats)} ${MINUS} ${fmt(adults + kidsCount)} = ${fmt(ans)} empty seats.`,
    )
  }
  const start = randInt(20000, 60000)
  const lost = randInt(5000, 15000)
  const earned = randInt(10000, 30000)
  const ans = start - lost + earned
  return intAnswer(
    `${k} had ${fmt(start)} points in a video game. ${k} lost ${fmt(lost)} points, then earned ${fmt(earned)} points. How many points does ${k} have now?`,
    ans,
    'Do it in order: subtract the points lost, then add the points earned.',
    `${fmt(start)} ${MINUS} ${fmt(lost)} = ${fmt(start - lost)}. Then ${fmt(start - lost)} + ${fmt(earned)} = ${fmt(ans)}.`,
  )
}

const decimalWord: Gen = () => {
  const [k1, k2] = kids(2)
  const v = randInt(0, 3)
  // mixed places so the decimal points must be lined up
  const [pa, pb] = pick([[1, 2], [2, 1], [2, 2]] as const)
  if (v === 0) {
    const a = decimalValue(pa, 1, 4)
    const b = decimalValue(pb, 1, 4)
    return {
      questionText: `${k1} ran ${fmtHundredths(a, pa)} kilometers on Monday and ${fmtHundredths(b, pb)} kilometers on Tuesday. How many kilometers did ${k1} run in all?`,
      correctAnswer: fmtExact(a + b),
      answerFormat: 'decimal',
      hint: '"In all" means add. Line up the decimal points.',
      checkWork: `${fmtHundredths(a, 2)} + ${fmtHundredths(b, 2)} = ${fmtHundredths(a + b, 2)} km.`,
    }
  }
  if (v === 1) {
    const before = decimalValue(pa, 2, 6)
    const gain = decimalValue(pb, 1, 3)
    const after = before + gain
    return {
      questionText: `Dillo the armadillo weighed ${fmtHundredths(before, pa)} kilograms in the spring. Now Dillo weighs ${fmtExact(after)} kilograms. How many kilograms did Dillo gain?`,
      correctAnswer: fmtExact(gain),
      answerFormat: 'decimal',
      hint: 'Find the difference between the two weights. Line up the decimal points.',
      checkWork: `${fmtHundredths(after, 2)} ${MINUS} ${fmtHundredths(before, 2)} = ${fmtHundredths(gain, 2)} kg.`,
    }
  }
  if (v === 2) {
    const fast = decimalValue(pa, 28, 35)
    const slow = fast + decimalValue(pb, 1, 4)
    return {
      questionText: `${k1} swam a lap in ${fmtHundredths(fast, pa)} seconds. ${k2} swam it in ${fmtExact(slow)} seconds. How many seconds faster was ${k1}?`,
      correctAnswer: fmtExact(slow - fast),
      answerFormat: 'decimal',
      hint: 'Subtract the smaller time from the larger time.',
      checkWork: `${fmtHundredths(slow, 2)} ${MINUS} ${fmtHundredths(fast, 2)} = ${fmtHundredths(slow - fast, 2)} seconds.`,
    }
  }
  const height = decimalValue(pa, 10, 25)
  const growth = decimalValue(pb, 2, 9)
  return {
    questionText: `A bluebonnet was ${fmtHundredths(height, pa)} centimeters tall. It grew ${fmtHundredths(growth, pb)} centimeters more. How tall is it now?`,
    correctAnswer: fmtExact(height + growth),
    answerFormat: 'decimal',
    hint: 'It got taller, so add. Line up the decimal points.',
    checkWork: `${fmtHundredths(height, 2)} + ${fmtHundredths(growth, 2)} = ${fmtHundredths(height + growth, 2)} cm.`,
  }
}

const moneyTwoStep: Gen = () => {
  const k = kid()
  const v = randInt(0, 2)
  if (v === 0) {
    const paid = pick([1000, 2000])
    const taco = randInt(250, 499)
    const drink = randInt(125, 299)
    const left = paid - taco - drink
    return {
      questionText: `${k} pays for lunch with ${fmtMoney(paid)}. A taco plate costs ${fmtMoney(taco)} and a drink costs ${fmtMoney(drink)}. How much change should ${k} get?`,
      correctAnswer: fmtMoney(left),
      answerFormat: 'money',
      hint: 'Step 1: add the two prices. Step 2: subtract from the money paid.',
      checkWork: `${fmtMoney(taco)} + ${fmtMoney(drink)} = ${fmtMoney(taco + drink)}. ${fmtMoney(paid)} ${MINUS} ${fmtMoney(taco + drink)} = ${fmtMoney(left)}.`,
    }
  }
  if (v === 1) {
    const may = randInt(1050, 2499)
    const june = randInt(1050, 2499)
    const game = (Math.ceil((may + june) / 1000) + randInt(1, 2)) * 1000 - pick([1, 5, 25])
    const need = game - may - june
    return {
      questionText: `${k} saved ${fmtMoney(may)} in May and ${fmtMoney(june)} in June. A new video game costs ${fmtMoney(game)}. How much more money does ${k} need?`,
      correctAnswer: fmtMoney(need),
      answerFormat: 'money',
      hint: 'First find how much was saved in all. Then find how far that is from the price.',
      checkWork: `${fmtMoney(may)} + ${fmtMoney(june)} = ${fmtMoney(may + june)}. ${fmtMoney(game)} ${MINUS} ${fmtMoney(may + june)} = ${fmtMoney(need)}.`,
    }
  }
  const start = randInt(25, 50) * 100
  const shirt = randInt(899, 1499)
  const cap = randInt(450, 899)
  const left = start - shirt - cap
  return {
    questionText: `${k} had ${fmtMoney(start)}. At a Round Rock Express game, ${k} bought a T-shirt for ${fmtMoney(shirt)} and a cap for ${fmtMoney(cap)}. How much money does ${k} have left?`,
    correctAnswer: fmtMoney(left),
    answerFormat: 'money',
    hint: 'Subtract both prices from the starting amount (or add the prices first).',
    checkWork: `${fmtMoney(shirt)} + ${fmtMoney(cap)} = ${fmtMoney(shirt + cap)}. ${fmtMoney(start)} ${MINUS} ${fmtMoney(shirt + cap)} = ${fmtMoney(left)}.`,
  }
}

/** Digit-by-digit sum that forgets to regroup. */
function addNoCarry(a: number, b: number): number {
  const da = digits(a)
  const db = digits(b)
  let out = 0
  for (let i = 0; i < Math.max(da.length, db.length); i++) out += (((da[i] ?? 0) + (db[i] ?? 0)) % 10) * 10 ** i
  return out
}

/** Digit-by-digit difference that subtracts the smaller digit from the larger. */
function subSmallFromLarge(a: number, b: number): number {
  const da = digits(a)
  const db = digits(b)
  let out = 0
  for (let i = 0; i < da.length; i++) out += Math.abs(da[i] - (db[i] ?? 0)) * 10 ** i
  return out
}

const errorAnalysis: Gen = () =>
  retry(() => {
    // three buggy number sentences, each showing a real mistake, plus one correct sentence
    const a1 = randInt(1500, 6999)
    const b1 = randInt(1500, 2999)
    const noCarry = `${fmt(a1)} + ${fmt(b1)} = ${fmt(addNoCarry(a1, b1))}`
    const a2 = randInt(5000, 9999)
    const b2 = randInt(1000, a2 - 1000)
    const smallFromLarge = `${fmt(a2)} ${MINUS} ${fmt(b2)} = ${fmt(subSmallFromLarge(a2, b2))}`
    const x = randInt(1, 9) * 100 + randInt(1, 9) * 10 // tenths, e.g. 4.5
    const y = decimalValue(2, 1, 9)
    const misaligned = `${fmtHundredths(x, 1)} + ${fmtHundredths(y, 2)} = ${fmtExact(x / 10 + y)}`
    if (addNoCarry(a1, b1) === a1 + b1 || subSmallFromLarge(a2, b2) === a2 - b2) return undefined
    const kind = randInt(0, 2)
    let correct: string
    if (kind === 0) {
      const a = randInt(1500, 6999)
      const b = randInt(1500, 2999)
      correct = `${fmt(a)} + ${fmt(b)} = ${fmt(a + b)}`
    } else if (kind === 1) {
      const a = randInt(5000, 9999)
      const b = randInt(1000, a - 1000)
      correct = `${fmt(a)} ${MINUS} ${fmt(b)} = ${fmt(a - b)}`
    } else {
      const p = randInt(1, 9) * 100 + randInt(1, 9) * 10
      const q = decimalValue(2, 1, 9)
      correct = `${fmtHundredths(p, 1)} + ${fmtHundredths(q, 2)} = ${fmtExact(p + q)}`
    }
    const options = [correct, noCarry, smallFromLarge, misaligned]
    if (!allDistinct(options)) return undefined
    return mcProblem('Which number sentence is correct?', correct, [noCarry, smallFromLarge, misaligned], {
      hint: 'Estimate first. Then check each one for regrouping and for lined-up decimal points.',
      checkWork: `${correct} is correct. The others have mistakes: forgetting to regroup, subtracting the smaller digit from the bigger one, or not lining up the decimal points.`,
    })
  })

// ---------------------------------------------------------------------------
// 4.4B Multiply by 10 and 100
// ---------------------------------------------------------------------------

const times10Basic: Gen = () => {
  const m = pick([10, 100])
  const n = m === 10 ? randInt(12, 999) : randInt(12, 199)
  const flip = Math.random() < 0.3
  const shift = m === 10 ? 'one place' : 'two places'
  return intAnswer(
    `Find the product: ${flip ? `${m} × ${fmt(n)}` : `${fmt(n)} × ${m}`}`,
    n * m,
    `Multiplying by ${m} moves each digit ${shift} to the left.`,
    `${fmt(n)} × ${m} = ${fmt(n * m)}. Each digit moved ${shift} to the left, so ${m === 10 ? 'ones became tens' : 'ones became hundreds'}.`,
  )
}

const times10Missing: Gen = () => {
  const m = pick([10, 100])
  const n = randInt(13, 99)
  const k = kid()
  const v = randInt(0, 2)
  if (v === 0) {
    return intAnswer(
      `What number goes in the blank? ___ × ${m} = ${fmt(n * m)}`,
      n,
      `Think: what number, moved ${m === 10 ? 'one place' : 'two places'} to the left, makes ${fmt(n * m)}?`,
      `${n} × ${m} = ${fmt(n * m)}, so the missing number is ${n}.`,
    )
  }
  if (v === 1) {
    return intAnswer(
      `What number goes in the blank? ${n} × ___ = ${fmt(n * m)}`,
      m,
      'Compare the product to the first factor. How many zeros were added?',
      `${n} × ${m} = ${fmt(n * m)}, so the missing factor is ${m}.`,
    )
  }
  const ctx = m === 100
    ? `Each box holds 100 crayons. How many crayons are in ${n} boxes?`
    : `${k} does 10 jumping jacks in each set. How many jumping jacks does ${k} do in ${n} sets?`
  return intAnswer(ctx, n * m, `Multiply ${n} by ${m}.`, `${n} × ${m} = ${fmt(n * m)}.`)
}

const times10SameValue: Gen = () => {
  const n = randInt(13, 99)
  if (n % 10 === 0) return times10SameValue('hard')
  if (Math.random() < 0.5) {
    return mcProblem(
      `Which expression has the same value as ${n} × 100?`,
      `${fmt(n * 10)} × 10`,
      [`${n} × 10`, `${fmt(n * 10)} × 100`, `${n} × 1,000`],
      {
        hint: `First find ${n} × 100. Then find the value of each choice.`,
        checkWork: `${n} × 100 = ${fmt(n * 100)}, and ${fmt(n * 10)} × 10 = ${fmt(n * 100)} too.`,
        alsoAccept: [`${n * 10} × 10`],
      },
    )
  }
  return mcProblem(
    `Which has the same value as ${n} × 100?`,
    `${fmt(n * 10)} tens`,
    [`${n} tens`, `${fmt(n * 10)} hundreds`, `${n} thousands`],
    {
      hint: `${n} × 100 means ${n} hundreds. How many tens are in one hundred?`,
      checkWork: `${n} × 100 = ${fmt(n * 100)}. One hundred is 10 tens, so ${n} hundreds = ${fmt(n * 10)} tens.`,
    },
  )
}

const times10TwoStep: Gen = () => {
  const boxes = randInt(12, 48)
  const packs = randInt(12, 39)
  const total = boxes * 100 + packs * 10
  return intAnswer(
    `The art room has ${boxes} boxes with 100 pencils in each box and ${packs} packs with 10 pencils in each pack. How many pencils are there in all?`,
    total,
    'Find the pencils in the boxes and in the packs, then add.',
    `${boxes} × 100 = ${fmt(boxes * 100)}. ${packs} × 10 = ${packs * 10}. ${fmt(boxes * 100)} + ${packs * 10} = ${fmt(total)}.`,
  )
}

// ---------------------------------------------------------------------------
// 4.4C Area models and arrays (2-digit × 2-digit, perfect squares to 15 × 15)
// ---------------------------------------------------------------------------

function twoDigit(tensMax: number): [number, number] {
  return [randInt(1, tensMax) * 10, randInt(1, 9)]
}

function partialsModel(top: [number, number], side: [number, number], cells: string[][]): string {
  return areaModel({
    colLabels: top.map(String),
    rowLabels: side.map(String),
    cells,
    colWeights: top,
    rowWeights: side,
  })
}

const areaModelFilled: Gen = () => {
  const top = twoDigit(3)
  const side = twoDigit(3)
  const a = top[0] + top[1]
  const b = side[0] + side[1]
  const prods = side.map((s) => top.map((t) => s * t))
  const flat = prods.flat()
  return intAnswer(
    `The area model shows ${a} × ${b}. What is the product?`,
    a * b,
    'Add the numbers in all four sections.',
    `${flat.map(fmt).join(' + ')} = ${fmt(a * b)}, so ${a} × ${b} = ${fmt(a * b)}.`,
    partialsModel(top, side, prods.map((row) => row.map(fmt))),
  )
}

const arrayCount: Gen = () => {
  const square = Math.random() < 0.4
  const rows = square ? randInt(11, 15) : randInt(10, 13)
  const cols = square ? rows : randInt(11, 15)
  const ones = rows - 10
  const q = square
    ? `Beck set up cones in a square array: ${rows} rows with ${cols} cones in each row. How many cones are there?`
    : `The array has ${rows} rows with ${cols} dots in each row. How many dots are there?`
  return intAnswer(
    q,
    rows * cols,
    ones > 0 ? `Break the rows apart: 10 rows plus ${ones} more ${ones === 1 ? 'row' : 'rows'}.` : `${rows} rows of ${cols} is ${rows} × ${cols}.`,
    `${ones > 0 ? `${rows} × ${cols}: ` : ''}10 × ${cols} = ${10 * cols}${ones > 0 ? ` and ${ones} × ${cols} = ${ones * cols}. ${10 * cols} + ${ones * cols} = ${fmt(rows * cols)}` : ''}.`,
    dotArray({ rows, cols, groupBy: 10, ariaLabel: square ? 'A square array of dots' : 'An array of dots' }),
  )
}

const areaModelBlank: Gen = () => {
  const top = twoDigit(9)
  const side = twoDigit(9)
  const a = top[0] + top[1]
  const b = side[0] + side[1]
  const prods = side.flatMap((s) => top.map((t) => s * t))
  return intAnswer(
    `Use the area model to find ${a} × ${b}.`,
    a * b,
    'Multiply the side numbers to fill each section. Then add the four parts.',
    `${top[0]} × ${side[0]} = ${fmt(prods[0])}, ${top[1]} × ${side[0]} = ${prods[1]}, ${top[0]} × ${side[1]} = ${prods[2]}, ${top[1]} × ${side[1]} = ${prods[3]}. Total: ${fmt(a * b)}.`,
    partialsModel(top, side, [['', ''], ['', '']]),
  )
}

const areaModelMissingPart: Gen = () => {
  const top = twoDigit(9)
  const side = twoDigit(9)
  const prods = side.map((s) => top.map((t) => s * t))
  // Hide a section that uses a tens part; ones × ones (like 1 × 2) is too easy for medium.
  const [ri, ci] = [[0, 0], [0, 1], [1, 0]][randInt(0, 2)]
  const cells = prods.map((row, r) => row.map((v, c) => (r === ri && c === ci ? '?' : fmt(v))))
  return intAnswer(
    `This area model shows ${top[0] + top[1]} × ${side[0] + side[1]}. What number belongs in the section marked "?"`,
    prods[ri][ci],
    'Each section is the number above it times the number beside it.',
    `${top[ci]} × ${side[ri]} = ${fmt(prods[ri][ci])}.`,
    partialsModel(top, side, cells),
  )
}

const areaModelExpression: Gen = () => {
  const top = twoDigit(9)
  const side = twoDigit(9)
  const [T, t] = top
  const [S, s] = side
  return mcProblem(
    'Which expression matches the area model?',
    `(${T} × ${S}) + (${t} × ${S}) + (${T} × ${s}) + (${t} × ${s})`,
    [`(${T} × ${S}) + (${t} × ${s})`, `(${T} + ${t}) + (${S} + ${s})`, `(${T} × ${t}) + (${S} × ${s})`],
    {
      hint: 'Each section of the model is one partial product. How many sections are there?',
      checkWork: `The model has four sections, so it needs four partial products. Each is a top number times a side number. Together they make ${T + t} × ${S + s} = ${fmt((T + t) * (S + s))}.`,
      figureSvg: partialsModel(top, side, [['', ''], ['', '']]),
    },
  )
}

// ---------------------------------------------------------------------------
// 4.4D Multiply (up to 4-digit × 1-digit and 2-digit × 2-digit)
// ---------------------------------------------------------------------------

function twoByTwoCheck(a: number, b: number): string {
  const [T, t] = [Math.floor(a / 10) * 10, a % 10]
  const [S, s] = [Math.floor(b / 10) * 10, b % 10]
  const parts = [T * S, t * S, T * s, t * s].filter((v) => v > 0)
  return `${a} × ${b}: ${parts.map(fmt).join(' + ')} = ${fmt(a * b)}.`
}

function byOneCheck(a: number, b: number): string {
  const { parts, sum } = partialProducts(a, b)
  return `${parts}. ${sum} = ${fmt(a * b)}.`
}

const multiplyCompute: Gen = (d) => {
  if (d === 'easy') {
    const a = Math.random() < 0.4 ? randInt(1, 9) * 10 + randInt(1, 9) : randInt(102, 499)
    const b = randInt(3, 9)
    return intAnswer(`Find the product: ${fmt(a)} × ${b}`, a * b, 'Multiply each place (hundreds, tens, ones) by the 1-digit number, then add.', byOneCheck(a, b))
  }
  if (d === 'medium' || Math.random() < 0.5) {
    if (Math.random() < 0.5) {
      const a = randInt(1012, d === 'medium' ? 2499 : 3999)
      const b = randInt(3, 9)
      return intAnswer(`Find the product: ${fmt(a)} × ${b}`, a * b, 'Break the big number into thousands, hundreds, tens, and ones.', byOneCheck(a, b))
    }
    const a = randInt(12, d === 'medium' ? 49 : 98)
    const b = randInt(12, d === 'medium' ? 39 : 89)
    if (a % 10 === 0 || b % 10 === 0) return multiplyCompute(d)
    return intAnswer(`Find the product: ${a} × ${b}`, a * b, 'Use an area model or partial products: tens × tens, ones × tens, tens × ones, ones × ones.', twoByTwoCheck(a, b))
  }
  // hard: a zero inside the 4-digit factor
  const zeroInHundreds = Math.random() < 0.5
  const a = randInt(1, 4) * 1000 + (zeroInHundreds ? 0 : randInt(1, 9) * 100) + (zeroInHundreds ? randInt(1, 9) * 10 : 0) + randInt(1, 9)
  const b = randInt(4, 9)
  return intAnswer(`Find the product: ${fmt(a)} × ${b}`, a * b, 'Watch the zeros. A zero place still needs a spot in your answer.', byOneCheck(a, b))
}

const multiplyWord: Gen = () => {
  const k = kid()
  const a = randInt(12, 39)
  const b = randInt(12, 29)
  if (a % 10 === 0 || b % 10 === 0) return multiplyWord('medium')
  const ctx = pick([
    `A gym has ${a} rows of seats with ${b} seats in each row. How many seats are in the gym?`,
    `${k} does ${b} sit-ups every day. How many sit-ups does ${k} do in ${a} days?`,
    `Each pack has ${b} trading cards. ${k} buys ${a} packs. How many cards does ${k} get?`,
    `A taco truck sells ${b} tacos every hour. How many tacos does it sell in ${a} hours?`,
  ])
  return intAnswer(ctx, a * b, 'Equal groups: multiply the number of groups by the number in each group.', twoByTwoCheck(a, b))
}

const multiplyTwoStep: Gen = () => {
  const k = kid()
  const v = randInt(0, 2)
  if (v === 0) {
    const rows = randInt(14, 32)
    const per = randInt(15, 28)
    const empty = randInt(12, 60)
    const ans = rows * per - empty
    return intAnswer(
      `A school gym has ${rows} rows of bleachers with ${per} seats in each row. At a game, ${empty} seats were empty. How many people were sitting?`,
      ans,
      'Step 1: find all the seats. Step 2: take away the empty ones.',
      `${rows} × ${per} = ${fmt(rows * per)}. ${fmt(rows * per)} ${MINUS} ${empty} = ${fmt(ans)}.`,
    )
  }
  if (v === 1) {
    const packs = randInt(12, 25)
    const per = randInt(12, 24)
    const gave = randInt(15, 60)
    const ans = packs * per - gave
    return intAnswer(
      `${k} bought ${packs} packs of stickers with ${per} stickers in each pack. Then ${k} gave ${gave} stickers to friends. How many stickers does ${k} have now?`,
      ans,
      'First multiply to find all the stickers. Then subtract the ones given away.',
      `${packs} × ${per} = ${fmt(packs * per)}. ${fmt(packs * per)} ${MINUS} ${gave} = ${fmt(ans)}.`,
    )
  }
  const bats = randInt(1105, 2450)
  const nights = randInt(3, 6)
  const extra = randInt(150, 900)
  const ans = bats * nights + extra
  return intAnswer(
    `A guide counted ${fmt(bats)} bats flying out from the Congress Avenue Bridge each night for ${nights} nights. On the last night, ${extra} more bats flew out too. How many bats did the guide count in all?`,
    ans,
    'Multiply for the equal nights, then add the extra bats.',
    `${fmt(bats)} × ${nights} = ${fmt(bats * nights)}. ${fmt(bats * nights)} + ${extra} = ${fmt(ans)}.`,
  )
}

// ---------------------------------------------------------------------------
// 4.4E Model division with area models
// ---------------------------------------------------------------------------

function divisionModel(divisor: number, pieces: number[], opts: { tops?: boolean; missingCell?: number; hideDivisor?: boolean } = {}): string {
  return areaModel({
    colLabels: pieces.map((p) => (opts.tops ? fmt(p) : '?')),
    rowLabels: [opts.hideDivisor ? '?' : String(divisor)],
    cells: [pieces.map((p, i) => (i === opts.missingCell ? '?' : fmt(p * divisor)))],
    colWeights: pieces.map((p) => Math.sqrt(p)),
    ariaLabel: `Area model for division with ${pieces.length} sections`,
  })
}

function quotientWithPieces(min: number, max: number, divisor: number, needZero = false): number {
  return retry(() => {
    const q = randInt(min, max)
    const pieces = placePieces(q)
    if (pieces.length > 4 || pieces.length < 2) return undefined
    const hasZero = String(q).includes('0')
    if (needZero !== hasZero) return undefined
    if (q * divisor > 9999) return undefined
    return q
  })
}

const divideAreaModel: Gen = (d) => {
  const divisor = randInt(d === 'easy' ? 2 : 3, 9)
  const q = d === 'easy' ? quotientWithPieces(11, 49, divisor) : quotientWithPieces(111, Math.floor(9999 / divisor), divisor)
  const pieces = placePieces(q)
  const dividend = q * divisor
  const k = kid()
  return intAnswer(
    `${k} used an area model to find ${fmt(dividend)} ÷ ${divisor}. What is the quotient?`,
    q,
    'Find each missing side length: what times the side number makes each area? Then add the side lengths.',
    `${pieces.map((p) => `${fmt(p * divisor)} ÷ ${divisor} = ${fmt(p)}`).join('; ')}. ${pieces.map(fmt).join(' + ')} = ${fmt(q)}.`,
    divisionModel(divisor, pieces),
  )
}

const divideFindDivisor: Gen = () => {
  const divisor = randInt(3, 9)
  const q = quotientWithPieces(111, Math.floor(2999 / divisor), divisor)
  const pieces = placePieces(q)
  return intAnswer(
    `The area model shows a division. The top numbers are the parts of the quotient. What is the divisor (the missing side)?`,
    divisor,
    `Pick one section: what number times ${fmt(pieces[0])} makes ${fmt(pieces[0] * divisor)}?`,
    `${fmt(pieces[0])} × ${divisor} = ${fmt(pieces[0] * divisor)}, so the divisor is ${divisor}. The model shows ${fmt(q * divisor)} ÷ ${divisor} = ${fmt(q)}.`,
    divisionModel(divisor, pieces, { tops: true, hideDivisor: true }),
  )
}

const divideMissingSection: Gen = () => {
  const divisor = randInt(3, 9)
  const q = quotientWithPieces(Math.ceil(1000 / divisor), Math.floor(9999 / divisor), divisor, Math.random() < 0.5)
  const pieces = placePieces(q)
  const dividend = q * divisor
  const missing = randInt(1, pieces.length - 1)
  const known = pieces.filter((_, i) => i !== missing).map((p) => p * divisor)
  return intAnswer(
    `${kid()} used this area model to find ${fmt(dividend)} ÷ ${divisor}. One area is missing. What is the quotient?`,
    q,
    `The areas must add up to ${fmt(dividend)}. Find the missing area first, then each side length.`,
    `Missing area: ${fmt(dividend)} ${MINUS} ${known.map(fmt).join(' ' + MINUS + ' ')} = ${fmt(pieces[missing] * divisor)}. ` +
      `Side lengths: ${pieces.map(fmt).join(' + ')} = ${fmt(q)}.`,
    divisionModel(divisor, pieces, { missingCell: missing }),
  )
}

// ---------------------------------------------------------------------------
// 4.4F Divide (up to 4-digit ÷ 1-digit)
// ---------------------------------------------------------------------------

const divideCompute: Gen = (d) => {
  const divisor = randInt(d === 'easy' ? 2 : 3, 9)
  let q: number
  if (d === 'easy') q = randInt(11, Math.floor(999 / divisor))
  else if (d === 'medium') q = randInt(Math.ceil(1000 / divisor), Math.min(1999, Math.floor(9999 / divisor)))
  else q = quotientWithPieces(Math.ceil(1000 / divisor), Math.floor(9999 / divisor), divisor, true) // zero in the quotient
  const D = q * divisor
  return intAnswer(
    `Find the quotient: ${fmt(D)} ÷ ${divisor}`,
    q,
    d === 'hard' ? "Divide one place at a time. If a place is too small to divide, write 0 there." : `Think: ${divisor} times what number makes ${fmt(D)}?`,
    `${fmt(D)} ÷ ${divisor} = ${fmt(q)}. Check: ${fmt(q)} × ${divisor} = ${fmt(D)}.`,
  )
}

const divideWord: Gen = () => {
  const k = kid()
  const divisor = randInt(3, 9)
  const q = randInt(Math.ceil(120 / divisor), Math.floor(2400 / divisor))
  const D = q * divisor
  const ctx = pick([
    `${fmt(D)} tickets are shared equally among ${divisor} classes. How many tickets does each class get?`,
    `${k} puts ${fmt(D)} trading cards into ${divisor} equal piles. How many cards are in each pile?`,
    `A farm packs ${fmt(D)} peaches into ${divisor} trucks with the same number in each. How many peaches go in each truck?`,
  ])
  return intAnswer(ctx, q, 'Sharing equally means divide.', `${fmt(D)} ÷ ${divisor} = ${fmt(q)}. Check: ${fmt(q)} × ${divisor} = ${fmt(D)}.`)
}

const divideTwoStep: Gen = () => {
  const k = kid()
  const divisor = randInt(4, 9)
  if (Math.random() < 0.5) {
    const bags = randInt(120, 999)
    const sold = randInt(25, bags - 40)
    const D = bags * divisor
    return intAnswer(
      `A farm stand put ${fmt(D)} peaches into bags of ${divisor}. They sold ${sold} bags. How many bags are left?`,
      bags - sold,
      'First find how many bags they made. Then subtract the bags sold.',
      `${fmt(D)} ÷ ${divisor} = ${fmt(bags)} bags. ${fmt(bags)} ${MINUS} ${sold} = ${fmt(bags - sold)}.`,
    )
  }
  const q = randInt(150, 999)
  const total = q * divisor
  const box = randInt(Math.floor(total * 0.2), Math.floor(total * 0.4))
  const album = total - box
  return intAnswer(
    `${k} has ${fmt(album)} stickers in an album and ${fmt(box)} stickers in a box. ${k} splits all of them equally into ${divisor} piles. How many stickers are in each pile?`,
    q,
    'Step 1: add to find all the stickers. Step 2: divide them into equal piles.',
    `${fmt(album)} + ${fmt(box)} = ${fmt(total)}. ${fmt(total)} ÷ ${divisor} = ${fmt(q)}.`,
  )
}

// ---------------------------------------------------------------------------
// 4.4G Estimate (rounding and compatible numbers)
// ---------------------------------------------------------------------------

function roundTo(n: number, place: number): number {
  return Math.round(n / place) * place
}

/** A number whose digit in the `place` position (10 or 100 …) below the rounding place makes it round up or down. */
function numberRounding(lo: number, hi: number, place: number, up: boolean): number {
  return retry(() => {
    const n = randInt(lo, hi)
    const below = n % place
    const ok = up ? below >= place / 2 + place / 10 : below < place / 2 && below >= place / 10
    return ok ? n : undefined
  })
}

const estimateSumDiff: Gen = (d) => {
  const place = d === 'easy' ? 100 : 1000
  const smaller = place / 10
  const [lo, hi] = d === 'easy' ? [120, 899] : [1200, 8999]
  const add = Math.random() < 0.5
  return retry(() => {
    const upFirst = Math.random() < 0.5
    let a = numberRounding(lo, hi, place, upFirst)
    let b = numberRounding(lo, hi, place, !upFirst)
    if (!add && a < b) [a, b] = [b, a]
    if (!add && roundTo(a, place) === roundTo(b, place)) return undefined
    const ra = roundTo(a, place)
    const rb = roundTo(b, place)
    const correct = add ? ra + rb : ra - rb
    const wrongPlace = add ? roundTo(a, smaller) + roundTo(b, smaller) : roundTo(a, smaller) - roundTo(b, smaller)
    const down = Math.floor(a / place) * place + (add ? Math.floor(b / place) * place : -Math.floor(b / place) * place)
    const other = add ? Math.ceil(a / place) * place + Math.ceil(b / place) * place : ra + rb
    const vals = [correct, wrongPlace, down, other]
    if (!allDistinct(vals) || vals.some((v) => v <= 0)) return undefined
    const k = kid()
    const placeWord = place === 100 ? 'hundred' : 'thousand'
    const stem = d === 'easy'
      ? `Round each number to the nearest hundred. Which is the best estimate of ${fmt(a)} ${add ? '+' : MINUS} ${fmt(b)}?`
      : add
        ? `${k}'s school read ${fmt(a)} pages in October and ${fmt(b)} pages in November. Round each number to the nearest thousand. About how many pages did they read in all?`
        : `A bat colony had ${fmt(a)} bats in the summer and ${fmt(b)} bats in the winter. Round each number to the nearest thousand. About how many more bats were there in the summer?`
    return mcProblem(stem, fmt(correct), [fmt(wrongPlace), fmt(down), fmt(other)], {
      hint: `Look at the digit to the right of the ${placeWord}s place. 5 or more rounds up.`,
      checkWork: `${fmt(a)} rounds to ${fmt(ra)} and ${fmt(b)} rounds to ${fmt(rb)}. ${fmt(ra)} ${add ? '+' : MINUS} ${fmt(rb)} = ${fmt(correct)}.`,
      alsoAccept: [String(correct)],
    })
  })
}

const estimateProduct: Gen = () =>
  retry(() => {
    const b = randInt(3, 9)
    const a = numberRounding(110, 980, 100, Math.random() < 0.5)
    const ra = roundTo(a, 100)
    const correct = ra * b
    const wrongWay = (a % 100 >= 50 ? Math.floor(a / 100) * 100 : Math.ceil(a / 100) * 100) * b
    const tens = roundTo(a, 10) * b
    const added = ra + b
    const vals = [correct, wrongWay, tens, added]
    if (!allDistinct(vals) || wrongWay <= 0) return undefined
    return mcProblem(
      `Round the 3-digit number to the nearest hundred. Which is the best estimate of ${a} × ${b}?`,
      fmt(correct),
      [fmt(wrongWay), fmt(tens), fmt(added)],
      {
        hint: 'Round first, then multiply. Rounding to hundreds makes it a basic fact with zeros.',
        checkWork: `${a} rounds to ${ra}. ${ra} × ${b} = ${fmt(correct)}.`,
        alsoAccept: [String(correct)],
      },
    )
  })

const estimateTwoByTwo: Gen = () =>
  retry(() => {
    const a = randInt(21, 89)
    const b = randInt(21, 89)
    const oa = a % 10
    const ob = b % 10
    if (oa === 0 || ob === 0 || oa === 5 || ob === 5) return undefined
    if ((oa > 5) === (ob > 5)) return undefined // one rounds up, one rounds down
    const ra = roundTo(a, 10)
    const rb = roundTo(b, 10)
    const correct = ra * rb
    const flipA = (oa > 5 ? ra - 10 : ra + 10) * rb
    const flipB = ra * (ob > 5 ? rb - 10 : rb + 10)
    const added = ra + rb
    if (!allDistinct([correct, flipA, flipB, added])) return undefined
    const k = kid()
    const stem = pick([
      `A bakery made ${a} trays with ${b} kolaches on each tray. Round each number to the nearest ten. About how many kolaches did the bakery make?`,
      `${k}'s school has ${a} classes. Each class read ${b} books. Round each number to the nearest ten. About how many books did they read?`,
      `A theater has ${a} rows with ${b} seats in each row. Round each number to the nearest ten. About how many seats are there?`,
    ])
    return mcProblem(stem, fmt(correct), [fmt(flipA), fmt(flipB), fmt(added)], {
      hint: 'Round both numbers to the nearest ten, then multiply the rounded numbers.',
      checkWork: `${a} rounds to ${ra} and ${b} rounds to ${rb}. ${ra} × ${rb} = ${fmt(correct)}.`,
      alsoAccept: [String(correct)],
    })
  })

const estimateCompatible: Gen = () => {
  const divisor = randInt(3, 9)
  const m = randInt(Math.max(2, Math.ceil(10 / divisor)), Math.min(9, Math.floor(99 / divisor)))
  const lead = divisor * m
  // dividend near a compatible number, e.g. 2,400 ± 40 for ÷ 6
  const D = lead * 100 + pick([-1, 1]) * randInt(11, 40)
  const est = m * 100
  const higher = (m + 1) * 100
  const k = kid()
  const stem = pick([
    `${k}'s school collected ${fmt(D)} bottle caps. They share them equally among ${divisor} classes. Use compatible numbers. About how many caps does each class get?`,
    `A farm has ${fmt(D)} pecans to pack into ${divisor} equal boxes. Use compatible numbers. About how many pecans go in each box?`,
  ])
  return mcProblem(stem, fmt(est), [fmt(est / 10), fmt(est * 10), fmt(higher)], {
    hint: `Change ${fmt(D)} to a nearby number that ${divisor} divides easily, like a basic fact with zeros.`,
    checkWork: `${fmt(D)} is close to ${fmt(lead * 100)}, and ${fmt(lead * 100)} ÷ ${divisor} = ${fmt(est)}.`,
    alsoAccept: [String(est)],
  })
}

// ---------------------------------------------------------------------------
// 4.4H Multiplication and division word problems, including remainders
// ---------------------------------------------------------------------------

type RemainderKind = 'up' | 'left' | 'ignore'

function remainderStory(kind: RemainderKind, D: number, d: number): string {
  const k = kid()
  if (kind === 'up') {
    return pick([
      `${D} students are going on a field trip. Each van holds ${d} students. What is the least number of vans needed so every student can go?`,
      `${D} campers are sleeping in tents at Lake Travis. Each tent holds ${d} campers. How many tents are needed for all the campers?`,
      `Coach has ${D} soccer balls to store. Each bin holds ${d} balls. How many bins does Coach need to store all the balls?`,
    ])
  }
  if (kind === 'left') {
    return pick([
      `${k} has ${D} stickers and puts ${d} on each page, filling as many pages as possible. How many stickers are left over?`,
      `Dillo has ${D} beetle snacks. Dillo puts ${d} in each bowl, filling as many bowls as possible. How many snacks are left over?`,
      `A team has ${D} water bottles. They put ${d} in each cooler, filling as many coolers as possible. How many bottles are left over?`,
    ])
  }
  return pick([
    `${k} has ${D} tortillas. Each plate gets ${d} tortillas. How many plates can ${k} fill completely?`,
    `A ticket to the science museum costs $${d}. ${k} has $${D}. How many tickets can ${k} buy?`,
    `${D} cookies are packed in bags of ${d}. How many full bags can be made?`,
  ])
}

function remainderAnswer(kind: RemainderKind, q: number, rem: number): number {
  return kind === 'up' ? q + 1 : kind === 'left' ? rem : q
}

function remainderExplain(kind: RemainderKind, D: number, d: number, q: number, rem: number): string {
  const base = `${D} ÷ ${d} = ${q} R${rem}.`
  if (kind === 'up') return `${base} ${q} groups leave ${rem} without a spot, so you need 1 more: ${q + 1}.`
  if (kind === 'left') return `${base} The remainder, ${rem}, is what's left over.`
  return `${base} The extra ${rem} can't make a full group, so the answer is ${q}.`
}

const REMAINDER_HINT = 'Divide, then think about what the remainder means in the story.'

const remainderTyped: Gen = (d) => {
  const kind = pick<RemainderKind>(['up', 'left', 'ignore'])
  const divisor = randInt(3, 9)
  const q = d === 'easy' ? randInt(3, 12) : randInt(14, 60)
  const rem = randInt(1, divisor - 1)
  const D = divisor * q + rem
  return intAnswer(remainderStory(kind, D, divisor), remainderAnswer(kind, q, rem), REMAINDER_HINT, remainderExplain(kind, D, divisor, q, rem))
}

const remainderChoice: Gen = () => {
  const kind = pick<RemainderKind>(['up', 'left', 'ignore'])
  const divisor = randInt(4, 9)
  const q = randInt(14, 45)
  const rem = randInt(1, divisor - 1)
  const D = divisor * q + rem
  const values = [q, q + 1, rem, D * divisor]
  const correct = remainderAnswer(kind, q, rem)
  return mcProblem(
    remainderStory(kind, D, divisor),
    fmt(correct),
    values.filter((v) => v !== correct).map(fmt),
    { hint: REMAINDER_HINT, checkWork: remainderExplain(kind, D, divisor, q, rem), alsoAccept: [String(correct)] },
  )
}

const oneStepMultDiv: Gen = () => {
  const k = kid()
  if (Math.random() < 0.5) {
    const a = randInt(12, 45)
    const n = randInt(3, 9)
    const ctx = pick([
      `${k} does ${a} push-ups every day. How many push-ups does ${k} do in ${n} days?`,
      `Each plate has ${a} tortilla chips. How many chips are on ${n} plates?`,
      `A bluebonnet patch has ${n} rows with ${a} flowers in each row. How many flowers are there?`,
    ])
    return intAnswer(ctx, a * n, 'Equal groups: multiply.', `${a} × ${n} = ${a * n}.`)
  }
  const divisor = randInt(3, 9)
  const q = randInt(11, 25)
  const D = q * divisor
  const ctx = pick([
    `Coach sets out ${D} cones in ${divisor} equal rows. How many cones are in each row?`,
    `${k} reads a ${D}-page book. ${k} reads the same number of pages each day and finishes in ${divisor} days. How many pages a day is that?`,
    `${D} students split into ${divisor} equal teams for field day. How many students are on each team?`,
  ])
  return intAnswer(ctx, q, 'Splitting into equal groups: divide.', `${D} ÷ ${divisor} = ${q}. Check: ${q} × ${divisor} = ${D}.`)
}

const twoStepMultDiv: Gen = () => {
  const k = kid()
  const v = randInt(0, 1)
  if (v === 0) {
    return retry(() => {
      const teams = randInt(3, 9)
      const each = randInt(6, 24)
      const total = teams * each
      const packs = [3, 4, 6, 8, 12].filter((p) => total % p === 0 && total / p >= 6 && total / p <= 36 && p !== teams)
      if (packs.length === 0) return undefined
      const perPack = pick(packs)
      const numPacks = total / perPack
      return intAnswer(
        `Coach bought ${numPacks} packs of water bottles with ${perPack} bottles in each pack. Coach shares all the bottles equally among ${teams} teams. How many bottles does each team get?`,
        each,
        'Step 1: multiply to find all the bottles. Step 2: divide them among the teams.',
        `${numPacks} × ${perPack} = ${total} bottles. ${total} ÷ ${teams} = ${each}.`,
      )
    })
  }
  const perDay = randInt(12, 35)
  const days = randInt(4, 9)
  const left = randInt(20, 150)
  const book = perDay * days + left
  return intAnswer(
    `${k}'s book has ${book} pages. ${k} reads ${perDay} pages a day for ${days} days. How many pages does ${k} have left to read?`,
    left,
    'First find how many pages were read. Then subtract from the whole book.',
    `${perDay} × ${days} = ${perDay * days} pages read. ${book} ${MINUS} ${perDay * days} = ${left}.`,
  )
}

const twoStepRemainder: Gen = () =>
  retry(() => {
    if (Math.random() < 0.5) {
      const classes = randInt(3, 6)
      const size = randInt(18, 26)
      const van = randInt(7, 12)
      const total = classes * size
      const rem = total % van
      if (rem === 0) return undefined
      const vans = Math.ceil(total / van)
      return intAnswer(
        `${classes} classes are going to the zoo. Each class has ${size} students. Each van holds ${van} students. What is the least number of vans needed?`,
        vans,
        'Step 1: find the total number of students. Step 2: divide, and think about the remainder.',
        `${classes} × ${size} = ${total} students. ${total} ÷ ${van} = ${Math.floor(total / van)} R${rem}. The last ${rem} ${rem === 1 ? 'student needs' : 'students need'} a van too: ${vans} vans.`,
      )
    }
    const k = kid()
    const saved = randInt(20, 60)
    const earned = randInt(10, 40)
    const price = randInt(6, 9)
    const total = saved + earned
    if (total % price === 0) return undefined
    const q = Math.floor(total / price)
    return intAnswer(
      `${k} saved $${saved} and earned $${earned} more mowing lawns. Tickets to a Spurs game cost $${price} each. How many tickets can ${k} buy?`,
      q,
      'Find the total money first. Then divide by the ticket price. Can you buy part of a ticket?',
      `$${saved} + $${earned} = $${total}. ${total} ÷ ${price} = ${q} R${total % price}. The leftover $${total % price} is not enough for another ticket, so ${q}.`,
    )
  })

const multiStepEqualGroups: Gen = () => {
  if (Math.random() < 0.5) {
    const boxes = randInt(6, 15)
    const perBox = randInt(12, 24)
    const bags = randInt(4, 9)
    const perBag = randInt(6, 12)
    const total = boxes * perBox + bags * perBag
    return intAnswer(
      `Coach ordered ${boxes} boxes with ${perBox} tennis balls in each box and ${bags} bags with ${perBag} tennis balls in each bag. How many tennis balls did Coach order?`,
      total,
      'Find the balls in the boxes and the balls in the bags. Then add.',
      `${boxes} × ${perBox} = ${boxes * perBox}. ${bags} × ${perBag} = ${bags * perBag}. ${boxes * perBox} + ${bags * perBag} = ${total}.`,
    )
  }
  const rows = randInt(12, 25)
  const perRow = randInt(12, 20)
  const removed = randInt(2, 6)
  const ans = (rows - removed) * perRow
  return intAnswer(
    `The cafeteria has ${rows} rows of chairs with ${perRow} chairs in each row. The custodian takes away ${removed} whole rows. How many chairs are left?`,
    ans,
    'How many rows are left? Then multiply by the chairs in each row.',
    `${rows} ${MINUS} ${removed} = ${rows - removed} rows. ${rows - removed} × ${perRow} = ${fmt(ans)} chairs.`,
  )
}

export const teks44Templates: ProblemTemplate[] = [
  // 4.4A (readiness)
  ...family('4.4A', 'whole', 'Add & subtract whole numbers', 'integer', wholeCompute, ALL),
  ...family('4.4A', 'decimal', 'Add & subtract decimals', 'decimal', decimalCompute, ALL),
  ...family('4.4A', 'whole-word', 'Add & subtract word problem', 'integer', wholeWord, ['medium']),
  ...family('4.4A', 'decimal-word', 'Decimal word problem', 'decimal', decimalWord, ['medium']),
  ...family('4.4A', 'two-step', 'Two-step add & subtract', 'integer', wholeTwoStep, ['hard']),
  ...family('4.4A', 'money', 'Money two-step', 'money', moneyTwoStep, ['hard']),
  ...family('4.4A', 'error', 'Find the correct number sentence', 'multiple-choice', errorAnalysis, ['hard']),
  // 4.4B
  ...family('4.4B', 'basic', 'Multiply by 10 or 100', 'integer', times10Basic, ['easy']),
  ...family('4.4B', 'missing', 'Missing factor with 10 or 100', 'integer', times10Missing, ['medium']),
  ...family('4.4B', 'same-value', 'Same value as × 100', 'multiple-choice', times10SameValue, ['hard']),
  ...family('4.4B', 'two-step', 'Hundreds and tens word problem', 'integer', times10TwoStep, ['hard']),
  // 4.4C
  ...family('4.4C', 'area-filled', 'Area model product', 'integer', areaModelFilled, ['easy']),
  ...family('4.4C', 'array', 'Arrays and square arrays', 'integer', arrayCount, ['easy']),
  ...family('4.4C', 'area-blank', 'Use an area model', 'integer', areaModelBlank, ['medium']),
  ...family('4.4C', 'area-missing', 'Missing partial product', 'integer', areaModelMissingPart, ['medium']),
  ...family('4.4C', 'area-expression', 'Match the area model', 'multiple-choice', areaModelExpression, ['hard']),
  // 4.4D
  ...family('4.4D', 'compute', 'Multiply', 'integer', multiplyCompute, ALL),
  ...family('4.4D', 'word', 'Multiplication word problem', 'integer', multiplyWord, ['medium']),
  ...family('4.4D', 'two-step', 'Two-step multiplication', 'integer', multiplyTwoStep, ['hard']),
  // 4.4E
  ...family('4.4E', 'area', 'Division area model', 'integer', divideAreaModel, ['easy', 'medium']),
  ...family('4.4E', 'divisor', 'Find the divisor in the model', 'integer', divideFindDivisor, ['medium']),
  ...family('4.4E', 'missing', 'Area model with a missing area', 'integer', divideMissingSection, ['hard']),
  // 4.4F
  ...family('4.4F', 'compute', 'Divide', 'integer', divideCompute, ALL),
  ...family('4.4F', 'word', 'Division word problem', 'integer', divideWord, ['medium']),
  ...family('4.4F', 'two-step', 'Two-step division', 'integer', divideTwoStep, ['hard']),
  // 4.4G
  ...family('4.4G', 'round-sum', 'Estimate by rounding', 'multiple-choice', estimateSumDiff, ['easy', 'medium']),
  ...family('4.4G', 'round-product', 'Estimate a product', 'multiple-choice', estimateProduct, ['medium']),
  ...family('4.4G', 'two-by-two', 'Estimate 2-digit × 2-digit', 'multiple-choice', estimateTwoByTwo, ['hard']),
  ...family('4.4G', 'compatible', 'Compatible numbers', 'multiple-choice', estimateCompatible, ['hard']),
  // 4.4H (readiness)
  ...family('4.4H', 'one-step', 'Multiply or divide word problem', 'integer', oneStepMultDiv, ['easy']),
  ...family('4.4H', 'remainder', 'What does the remainder mean?', 'integer', remainderTyped, ['easy', 'medium']),
  ...family('4.4H', 'two-step', 'Two-step multiply & divide', 'integer', twoStepMultDiv, ['medium']),
  ...family('4.4H', 'two-step-remainder', 'Two-step with a remainder', 'integer', twoStepRemainder, ['hard']),
  ...family('4.4H', 'remainder-choice', 'Interpret the remainder', 'multiple-choice', remainderChoice, ['hard']),
  ...family('4.4H', 'multi-step', 'Multi-step equal groups', 'integer', multiStepEqualGroups, ['hard']),
]
