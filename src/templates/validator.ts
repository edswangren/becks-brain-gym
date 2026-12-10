import type { AnswerFormat } from './types'

const EPSILON = 1e-9

/** Trim, collapse inner whitespace, and normalize unicode minus/fraction slash to ASCII. */
function clean(s: string): string {
  return s
    .trim()
    .replace(/[−–]/g, '-') // minus sign, en dash
    .replace(/⁄/g, '/') // fraction slash
    .replace(/\s+/g, ' ')
}

/**
 * Parse a plain number written the way a kid might: "1,234,567", "0.50", ".5", "-3", "+4".
 * Commas are only accepted as thousands separators. Returns NaN for anything else.
 */
export function parseNumber(raw: string): number {
  const s = clean(raw).replace(/^\+/, '')
  if (/^-?\d{1,3}(,\d{3})+(\.\d+)?$/.test(s)) return Number(s.replace(/,/g, ''))
  if (/^-?(\d+\.?\d*|\.\d+)$/.test(s)) return Number(s)
  return NaN
}

/** Money: like parseNumber but allows a leading "$" (before or after the minus sign). */
export function parseMoney(raw: string): number {
  const s = clean(raw).replace(/^(-?)\s*\$\s*/, '$1')
  return parseNumber(s)
}

/**
 * Fraction-ish value: "3/4", "7/4", "1 3/4" (mixed), "-1 3/4", "2" (whole), or a decimal like "0.75".
 * Returns NaN when unparseable or the denominator is zero.
 */
export function parseFractionValue(raw: string): number {
  const s = clean(raw)
  const mixed = s.match(/^(-?)(\d+) (\d+) ?\/ ?(\d+)$/)
  if (mixed) {
    const [, sign, whole, num, den] = mixed
    if (Number(den) === 0) return NaN
    const v = Number(whole) + Number(num) / Number(den)
    return sign ? -v : v
  }
  const frac = s.match(/^(-?\d+) ?\/ ?(-?\d+)$/)
  if (frac) {
    const den = Number(frac[2])
    if (den === 0) return NaN
    return Number(frac[1]) / den
  }
  return parseNumber(s)
}

function numbersEqual(a: number, b: number): boolean {
  return Number.isFinite(a) && Number.isFinite(b) && Math.abs(a - b) < EPSILON
}

function normalizeExpression(s: string): string {
  return clean(s).replace(/\s+/g, '').replace(/\+-/g, '-').replace(/-\+/g, '-').toLowerCase()
}

export function checkAnswer(userInput: string, expected: string, format: AnswerFormat, acceptableAnswers?: string[]): boolean {
  // acceptable answers first (case- and whitespace-insensitive exact match)
  if (acceptableAnswers) {
    const squash = (s: string) => clean(s).replace(/\s+/g, '').toLowerCase()
    const u = squash(userInput)
    if (acceptableAnswers.some((a) => squash(a) === u)) return true
  }
  const cleaned = clean(userInput)

  switch (format) {
    case 'integer': {
      const u = parseNumber(cleaned)
      return Number.isInteger(u) && numbersEqual(u, parseNumber(expected))
    }

    case 'decimal':
      return numbersEqual(parseNumber(cleaned), parseNumber(expected))

    case 'fraction':
      return numbersEqual(parseFractionValue(cleaned), parseFractionValue(expected))

    case 'money':
      return numbersEqual(parseMoney(cleaned), parseMoney(expected))

    case 'expression':
    case 'inequality':
      return normalizeExpression(cleaned) === normalizeExpression(expected)

    case 'coordinate': {
      const normalize = (s: string) => clean(s).replace(/\s+/g, '').replace(/[()]/g, '')
      return normalize(cleaned) === normalize(expected)
    }

    case 'multiple-choice':
      return cleaned.toLowerCase() === clean(expected).toLowerCase()

    default:
      return cleaned === clean(expected)
  }
}
