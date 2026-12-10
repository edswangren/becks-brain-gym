/**
 * Helpers for the place-value, decimal, money, and financial-literacy templates (TEKS 4.2 and 4.10):
 * random picks, number formatting (commas, hundredths, money), number words, and multiple choice.
 *
 * Decimals and money are handled as whole numbers of hundredths (cents) to avoid floating-point drift.
 */

export function pick<T>(arr: readonly T[]): T {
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

/** n distinct random items from arr (throws if arr is too short). */
export function sample<T>(arr: readonly T[], n: number): T[] {
  if (arr.length < n) throw new RangeError(`sample: need ${n} items, have ${arr.length}`)
  return shuffle(arr).slice(0, n)
}

/** 1234567 -> "1,234,567" (whole numbers only). */
export function withCommas(n: number): string {
  if (!Number.isInteger(n)) throw new RangeError(`withCommas: ${n} is not an integer`)
  const s = String(Math.abs(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ',')
  return n < 0 ? `-${s}` : s
}

/**
 * Format a non-negative count of hundredths as a decimal: 4707 -> "47.07", 430 -> "4.3", 500 -> "5".
 * `places` forces 1 or 2 decimal places (430 with places 2 -> "4.30"); 1 place needs a multiple of 10.
 */
export function formatHundredths(h: number, places?: 0 | 1 | 2): string {
  if (!Number.isInteger(h) || h < 0) throw new RangeError(`formatHundredths: bad value ${h}`)
  const whole = withCommas(Math.floor(h / 100))
  const frac = h % 100
  const p = places ?? (frac === 0 ? 0 : frac % 10 === 0 ? 1 : 2)
  if (p === 0) {
    if (frac !== 0) throw new RangeError(`formatHundredths: ${h} needs decimal places`)
    return whole
  }
  if (p === 1) {
    if (frac % 10 !== 0) throw new RangeError(`formatHundredths: ${h} needs 2 places`)
    return `${whole}.${frac / 10}`
  }
  return `${whole}.${String(frac).padStart(2, '0')}`
}

/** Cents -> "$12.50". With `short`, whole-dollar amounts drop the cents ("$12"). */
export function formatMoney(cents: number, short = false): string {
  if (!Number.isInteger(cents) || cents < 0) throw new RangeError(`formatMoney: bad value ${cents}`)
  if (short && cents % 100 === 0) return `$${withCommas(cents / 100)}`
  return `$${formatHundredths(cents, 2)}`
}

// ---------------------------------------------------------------------------
// Number words
// ---------------------------------------------------------------------------

const ONES = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten',
  'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen']
const TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety']

function under100(n: number): string {
  if (n < 20) return ONES[n]
  return TENS[Math.floor(n / 10)] + (n % 10 ? `-${ONES[n % 10]}` : '')
}

function under1000(n: number): string {
  const h = Math.floor(n / 100)
  const rest = n % 100
  const parts: string[] = []
  if (h) parts.push(`${ONES[h]} hundred`)
  if (rest) parts.push(under100(rest))
  return parts.join(' ')
}

/** 2046508 -> "two million, forty-six thousand, five hundred eight" (0..999,999,999). */
export function wholeToWords(n: number): string {
  if (!Number.isInteger(n) || n < 0 || n > 999_999_999) throw new RangeError(`wholeToWords: bad value ${n}`)
  if (n === 0) return 'zero'
  const millions = Math.floor(n / 1_000_000)
  const thousands = Math.floor((n % 1_000_000) / 1000)
  const rest = n % 1000
  const parts: string[] = []
  if (millions) parts.push(`${under1000(millions)} million`)
  if (thousands) parts.push(`${under1000(thousands)} thousand`)
  if (rest) parts.push(under1000(rest))
  return parts.join(', ')
}

/**
 * Hundredths -> words, the way STAAR writes them:
 * 204600008 -> "two million, forty-six thousand, and eight hundredths"; 340 (places 1) -> "three and four tenths".
 */
export function hundredthsToWords(h: number, places: 1 | 2): string {
  if (!Number.isInteger(h) || h < 0) throw new RangeError(`hundredthsToWords: bad value ${h}`)
  const whole = Math.floor(h / 100)
  const frac = h % 100
  if (places === 1 && frac % 10 !== 0) throw new RangeError(`hundredthsToWords: ${h} has hundredths`)
  const count = places === 1 ? frac / 10 : frac
  const unit = places === 1 ? 'tenth' : 'hundredth'
  const fracWords = `${under100(count)} ${unit}${count === 1 ? '' : 's'}`
  if (frac === 0) return wholeToWords(whole)
  if (whole === 0) return fracWords
  const w = wholeToWords(whole)
  return w.includes(',') ? `${w}, and ${fracWords}` : `${w} and ${fracWords}`
}

// ---------------------------------------------------------------------------
// Place-value terms (expanded notation)
// ---------------------------------------------------------------------------

/** A nonzero digit in a place: p is the power of ten (2 = hundreds, -1 = tenths, -2 = hundredths). */
export interface Term {
  d: number
  p: number
}

const PLACE_NAMES = ['hundredths', 'tenths', 'ones', 'tens', 'hundreds', 'thousands', 'ten thousands',
  'hundred thousands', 'millions', 'ten millions', 'hundred millions']

export function placeName(p: number): string {
  const name = PLACE_NAMES[p + 2]
  if (!name) throw new RangeError(`placeName: no place ${p}`)
  return name
}

/** "1 hundred", "3 hundreds", "1 tenth": a count of units in place p, singular for 1. */
export function placeCount(d: number, p: number): string {
  return `${d} ${d === 1 ? placeName(p).replace(/s$/, '') : placeName(p)}`
}

/** Value of 1 in place p, written out: 3 -> "1,000", -1 -> "0.1". */
export function placeUnit(p: number): string {
  return p >= 0 ? withCommas(10 ** p) : p === -1 ? '0.1' : '0.01'
}

/** Value of a term in hundredths. */
export function termHundredths(t: Term): number {
  return t.d * 10 ** (t.p + 2)
}

export function termsHundredths(terms: readonly Term[]): number {
  return terms.reduce((s, t) => s + termHundredths(t), 0)
}

/** One term in expanded notation: {d:4, p:3} -> "4,000", {d:7, p:-2} -> "0.07". */
export function termValueText(t: Term): string {
  return t.p >= 0 ? withCommas(t.d * 10 ** t.p) : t.p === -1 ? `0.${t.d}` : `0.0${t.d}`
}

/** Terms sorted greatest place first, joined with " + ". */
export function expandedText(terms: readonly Term[], style: 'value' | 'product' = 'value'): string {
  return [...terms]
    .sort((a, b) => b.p - a.p)
    .map((t) => (style === 'value' ? termValueText(t) : `(${t.d} × ${placeUnit(t.p)})`))
    .join(' + ')
}

/**
 * Random number as nonzero-digit terms from place `high` down to `low`.
 * The leading digit is never 0; other places are 0 with probability `zeroChance`.
 */
export function randomTerms(high: number, low: number, zeroChance: number): Term[] {
  const terms: Term[] = []
  for (let p = high; p >= low; p--) {
    if (p !== high && Math.random() < zeroChance) continue
    terms.push({ d: 1 + Math.floor(Math.random() * 9), p })
  }
  return terms
}

/** Decimal places needed to write these terms: 2 if any hundredths, 1 if tenths, else 0. */
export function placesFor(terms: readonly Term[]): 0 | 1 | 2 {
  const low = Math.min(...terms.map((t) => t.p))
  return low <= -2 ? 2 : low === -1 ? 1 : 0
}

// ---------------------------------------------------------------------------
// Multiple choice (tap buttons) and comparisons
// ---------------------------------------------------------------------------

export const LETTERS = ['A', 'B', 'C', 'D', 'E'] as const

export interface MultipleChoice {
  questionText: string
  /** The correct option's text (what the answer buttons submit). */
  correctAnswer: string
  /** The options in display order (A, B, C, D). */
  choices: string[]
  /** Letter of the correct option, handy for checkWork. */
  letter: string
}

/**
 * Build a multiple-choice question for the tap-button UI: the stem stays in questionText, the shuffled
 * options go in `choices`, and correctAnswer is the correct option's text. Distractors that equal the
 * correct option or repeat are dropped; throws when fewer than `count - 1` distinct distractors remain
 * (so template bugs surface in tests).
 */
export function multipleChoice(stem: string, correct: string, distractors: readonly string[], count = 4): MultipleChoice {
  const norm = (s: string) => s.replace(/\s+/g, '').toLowerCase()
  const seen = new Set([norm(correct)])
  const wrong: string[] = []
  for (const d of distractors) {
    const k = norm(d)
    if (seen.has(k)) continue
    seen.add(k)
    wrong.push(d)
  }
  if (wrong.length < count - 1) throw new RangeError(`multipleChoice: need ${count - 1} distractors for "${stem}", got ${wrong.length}`)
  const choices = shuffle([correct, ...wrong.slice(0, count - 1)])
  return { questionText: stem, correctAnswer: correct, choices, letter: LETTERS[choices.indexOf(correct)] }
}

export type CompareSymbol = '>' | '<' | '='

export function compareSymbol(a: number, b: number): CompareSymbol {
  return a > b ? '>' : a < b ? '<' : '='
}

/** Answer buttons for a comparison, always in this order. */
export const COMPARE_CHOICES: readonly CompareSymbol[] = ['>', '<', '=']
