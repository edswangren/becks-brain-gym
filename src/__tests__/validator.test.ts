import { describe, it, expect } from 'vitest'
import { checkAnswer, parseNumber, parseMoney, parseFractionValue } from '../templates/validator'

describe('parsers', () => {
  it('parseNumber accepts thousands commas only in valid positions', () => {
    expect(parseNumber('1,234,567')).toBe(1234567)
    expect(parseNumber('1,234.5')).toBe(1234.5)
    expect(parseNumber('.5')).toBe(0.5)
    expect(parseNumber('+4')).toBe(4)
    expect(parseNumber('12,34')).toBeNaN()
    expect(parseNumber('7abc')).toBeNaN()
    expect(parseNumber('')).toBeNaN()
  })

  it('parseMoney strips a leading $', () => {
    expect(parseMoney('$12.50')).toBe(12.5)
    expect(parseMoney('$ 1,200')).toBe(1200)
    expect(parseMoney('-$3.25')).toBe(-3.25)
  })

  it('parseFractionValue handles mixed, improper, whole, and zero denominators', () => {
    expect(parseFractionValue('1 3/4')).toBe(1.75)
    expect(parseFractionValue('-1 1/2')).toBe(-1.5)
    expect(parseFractionValue('7/4')).toBe(1.75)
    expect(parseFractionValue('2')).toBe(2)
    expect(parseFractionValue('3/0')).toBeNaN()
  })
})

describe('checkAnswer: whitespace', () => {
  it('ignores leading/trailing spaces in every format', () => {
    expect(checkAnswer('  7  ', '7', 'integer')).toBe(true)
    expect(checkAnswer(' 0.5 ', '0.5', 'decimal')).toBe(true)
    expect(checkAnswer(' 3/4 ', '3/4', 'fraction')).toBe(true)
    expect(checkAnswer(' $4.00 ', '4', 'money')).toBe(true)
    expect(checkAnswer('  yes  ', 'yes', 'multiple-choice')).toBe(true)
    expect(checkAnswer('  3x + 2  ', '3x+2', 'expression')).toBe(true)
  })
})

describe('checkAnswer: integer', () => {
  it('exact match and negatives', () => {
    expect(checkAnswer('7', '7', 'integer')).toBe(true)
    expect(checkAnswer('8', '7', 'integer')).toBe(false)
    expect(checkAnswer('-5', '-5', 'integer')).toBe(true)
    expect(checkAnswer('-0', '0', 'integer')).toBe(true)
  })

  it('accepts commas in whole numbers', () => {
    expect(checkAnswer('1,234,567', '1234567', 'integer')).toBe(true)
    expect(checkAnswer('1234567', '1,234,567', 'integer')).toBe(true)
    expect(checkAnswer('1,234,567', '1,234,567', 'integer')).toBe(true)
    expect(checkAnswer('12,34,567', '1234567', 'integer')).toBe(false)
  })

  it('rejects junk and non-integers', () => {
    expect(checkAnswer('7abc', '7', 'integer')).toBe(false)
    expect(checkAnswer('7.5', '7', 'integer')).toBe(false)
    expect(checkAnswer('', '0', 'integer')).toBe(false)
  })
})

describe('checkAnswer: decimal', () => {
  it('trailing zeros are equivalent', () => {
    expect(checkAnswer('0.50', '0.5', 'decimal')).toBe(true)
    expect(checkAnswer('0.5', '0.50', 'decimal')).toBe(true)
    expect(checkAnswer('2.0', '2', 'decimal')).toBe(true)
    expect(checkAnswer('.5', '0.5', 'decimal')).toBe(true)
  })

  it('is exact (no rounding slack)', () => {
    expect(checkAnswer('3.1', '3.14', 'decimal')).toBe(false)
    expect(checkAnswer('0.51', '0.5', 'decimal')).toBe(false)
  })

  it('tolerates float noise in generated answers', () => {
    expect(checkAnswer('0.3', String(0.1 + 0.2), 'decimal')).toBe(true)
  })

  it('accepts commas', () => {
    expect(checkAnswer('1,234.56', '1234.56', 'decimal')).toBe(true)
  })
})

describe('checkAnswer: fraction', () => {
  it('equivalent fractions', () => {
    expect(checkAnswer('1/2', '1/2', 'fraction')).toBe(true)
    expect(checkAnswer('2/4', '1/2', 'fraction')).toBe(true)
    expect(checkAnswer('1 / 2', '1/2', 'fraction')).toBe(true)
    expect(checkAnswer('0.5', '1/2', 'fraction')).toBe(true)
    expect(checkAnswer('1/3', '1/2', 'fraction')).toBe(false)
    expect(checkAnswer('-6/8', '-3/4', 'fraction')).toBe(true)
  })

  it('mixed numbers equal improper fractions (both directions)', () => {
    expect(checkAnswer('1 3/4', '7/4', 'fraction')).toBe(true)
    expect(checkAnswer('7/4', '1 3/4', 'fraction')).toBe(true)
    expect(checkAnswer('1 3/4', '1 3/4', 'fraction')).toBe(true)
    expect(checkAnswer('2 1/2', '5/2', 'fraction')).toBe(true)
    expect(checkAnswer('1 2/4', '3/2', 'fraction')).toBe(true)
    expect(checkAnswer('1 3/4', '5/4', 'fraction')).toBe(false)
  })

  it('whole numbers equal fractions', () => {
    expect(checkAnswer('2', '4/2', 'fraction')).toBe(true)
  })

  it('rejects junk and zero denominators', () => {
    expect(checkAnswer('abc', '1/2', 'fraction')).toBe(false)
    expect(checkAnswer('1/0', '1/2', 'fraction')).toBe(false)
  })
})

describe('checkAnswer: money', () => {
  it('accepts $ and trailing zeros', () => {
    expect(checkAnswer('$12.50', '12.50', 'money')).toBe(true)
    expect(checkAnswer('12.5', '$12.50', 'money')).toBe(true)
    expect(checkAnswer('$12', '12.00', 'money')).toBe(true)
    expect(checkAnswer('$1,250.00', '1250', 'money')).toBe(true)
    expect(checkAnswer('$12.51', '12.50', 'money')).toBe(false)
  })
})

describe('checkAnswer: other formats', () => {
  it('expression', () => {
    expect(checkAnswer('3X + 2', '3x+2', 'expression')).toBe(true)
  })

  it('multiple-choice is case insensitive', () => {
    expect(checkAnswer('Yes', 'yes', 'multiple-choice')).toBe(true)
    expect(checkAnswer('b', 'B', 'multiple-choice')).toBe(true)
  })

  it('multiple-choice compares option text, ignoring case and extra whitespace only', () => {
    expect(checkAnswer('The  credit union ', 'the credit union', 'multiple-choice')).toBe(true)
    expect(checkAnswer('Fixed', 'Fixed', 'multiple-choice')).toBe(true)
    expect(checkAnswer('Variable', 'Fixed', 'multiple-choice')).toBe(false)
    expect(checkAnswer('<', '>', 'multiple-choice')).toBe(false)
    expect(checkAnswer('1 3/4', '1 3/4', 'multiple-choice')).toBe(true)
    // spacing that changes meaning still matters: "13/4" is not "1 3/4"
    expect(checkAnswer('13/4', '1 3/4', 'multiple-choice')).toBe(false)
    expect(checkAnswer('0.7', '0.07', 'multiple-choice')).toBe(false)
  })

  it('inequality', () => {
    expect(checkAnswer('y > 5', 'y>5', 'inequality')).toBe(true)
  })

  it('coordinate', () => {
    expect(checkAnswer('(3, 4)', '3,4', 'coordinate')).toBe(true)
  })

  it('acceptableAnswers are checked first', () => {
    expect(checkAnswer('acute', 'A', 'multiple-choice', ['acute', 'a'])).toBe(true)
    expect(checkAnswer(' Acute ', 'A', 'multiple-choice', ['acute'])).toBe(true)
  })
})
