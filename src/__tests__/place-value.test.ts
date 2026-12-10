import { describe, it, expect } from 'vitest'
import {
  compareSymbol, expandedText, formatHundredths, formatMoney, hundredthsToWords, multipleChoice, placesFor,
  randomTerms, sample, shuffle, termsHundredths, COMPARE_CHOICES, wholeToWords, withCommas,
} from '../utils/place-value'
import { checkAnswer } from '../templates/validator'

describe('number formatting', () => {
  it('withCommas', () => {
    expect(withCommas(0)).toBe('0')
    expect(withCommas(999)).toBe('999')
    expect(withCommas(1000)).toBe('1,000')
    expect(withCommas(204600008)).toBe('204,600,008')
    expect(() => withCommas(1.5)).toThrow(RangeError)
  })

  it('formatHundredths', () => {
    expect(formatHundredths(4707)).toBe('47.07')
    expect(formatHundredths(430)).toBe('4.3')
    expect(formatHundredths(430, 2)).toBe('4.30')
    expect(formatHundredths(500)).toBe('5')
    expect(formatHundredths(5)).toBe('0.05')
    expect(formatHundredths(204600008)).toBe('2,046,000.08')
    expect(() => formatHundredths(431, 1)).toThrow(RangeError)
    expect(() => formatHundredths(431, 0)).toThrow(RangeError)
  })

  it('formatMoney', () => {
    expect(formatMoney(1250)).toBe('$12.50')
    expect(formatMoney(5)).toBe('$0.05')
    expect(formatMoney(1200, true)).toBe('$12')
    expect(formatMoney(125000)).toBe('$1,250.00')
  })
})

describe('number words', () => {
  it('wholeToWords', () => {
    expect(wholeToWords(0)).toBe('zero')
    expect(wholeToWords(15)).toBe('fifteen')
    expect(wholeToWords(40)).toBe('forty')
    expect(wholeToWords(508)).toBe('five hundred eight')
    expect(wholeToWords(2046508)).toBe('two million, forty-six thousand, five hundred eight')
    expect(wholeToWords(999999999)).toBe('nine hundred ninety-nine million, nine hundred ninety-nine thousand, nine hundred ninety-nine')
    expect(wholeToWords(1000000)).toBe('one million')
    expect(() => wholeToWords(1e9)).toThrow(RangeError)
  })

  it('hundredthsToWords matches STAAR style', () => {
    expect(hundredthsToWords(204600008, 2)).toBe('two million, forty-six thousand, and eight hundredths')
    expect(hundredthsToWords(340, 1)).toBe('three and four tenths')
    expect(hundredthsToWords(45, 2)).toBe('forty-five hundredths')
    expect(hundredthsToWords(1, 2)).toBe('one hundredth')
    expect(hundredthsToWords(10, 1)).toBe('one tenth')
    expect(hundredthsToWords(700, 2)).toBe('seven')
    expect(() => hundredthsToWords(345, 1)).toThrow(RangeError)
  })
})

describe('terms', () => {
  it('expanded text and values', () => {
    const t = [{ d: 2, p: 6 }, { d: 4, p: 4 }, { d: 6, p: 3 }, { d: 8, p: -2 }]
    expect(expandedText(t)).toBe('2,000,000 + 40,000 + 6,000 + 0.08')
    expect(expandedText(t, 'product')).toBe('(2 × 1,000,000) + (4 × 10,000) + (6 × 1,000) + (8 × 0.01)')
    expect(termsHundredths(t)).toBe(204600008)
    expect(placesFor(t)).toBe(2)
  })

  it('randomTerms keeps the leading digit and stays in range', () => {
    for (let i = 0; i < 200; i++) {
      const t = randomTerms(6, -2, 0.5)
      expect(t[0].p).toBe(6)
      expect(t.every((x) => x.d >= 1 && x.d <= 9 && x.p <= 6 && x.p >= -2)).toBe(true)
    }
  })
})

describe('random helpers', () => {
  it('shuffle and sample keep items', () => {
    expect(shuffle([1, 2, 3, 4]).sort()).toEqual([1, 2, 3, 4])
    expect(new Set(sample([1, 2, 3, 4, 5], 3)).size).toBe(3)
    expect(() => sample([1], 2)).toThrow(RangeError)
  })
})

describe('multipleChoice', () => {
  it('builds 4 unique choices with exactly one correct; the stem has no options; answers by option text', () => {
    for (let i = 0; i < 100; i++) {
      const mc = multipleChoice('Pick one:', '0.07', ['0.7', '0.7', '0.07', '7', '70'])
      expect(mc.questionText).toBe('Pick one:')
      expect(mc.correctAnswer).toBe('0.07')
      expect(mc.choices).toHaveLength(4)
      expect(new Set(mc.choices).size).toBe(4)
      expect(mc.choices.filter((o) => o === '0.07')).toHaveLength(1)
      expect(mc.choices[mc.letter.charCodeAt(0) - 65]).toBe('0.07')
      expect(checkAnswer('0.07', mc.correctAnswer, 'multiple-choice')).toBe(true)
      expect(checkAnswer(' 0.07 ', mc.correctAnswer, 'multiple-choice')).toBe(true)
      for (const wrong of mc.choices.filter((o) => o !== '0.07')) {
        expect(checkAnswer(wrong, mc.correctAnswer, 'multiple-choice')).toBe(false)
      }
    }
  })

  it('throws when there are not enough distinct distractors', () => {
    expect(() => multipleChoice('Pick:', 'a', ['a', 'b', 'b'])).toThrow(RangeError)
    expect(() => multipleChoice('Pick:', 'a b', ['ab', 'A B', 'c'])).toThrow(RangeError)
  })
})

describe('comparisons', () => {
  it('compareSymbol and COMPARE_CHOICES', () => {
    expect(compareSymbol(2, 1)).toBe('>')
    expect(compareSymbol(1, 2)).toBe('<')
    expect(compareSymbol(1, 1)).toBe('=')
    expect(COMPARE_CHOICES).toEqual(['>', '<', '='])
    expect(checkAnswer('<', '<', 'multiple-choice')).toBe(true)
    expect(checkAnswer('>', '<', 'multiple-choice')).toBe(false)
  })
})
