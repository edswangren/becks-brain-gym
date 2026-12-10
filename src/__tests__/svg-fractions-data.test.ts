import { describe, it, expect } from 'vitest'
import { areaModel, circleModels, fractionNumberLine, fractionStrips, numberLabel, stackFigures, stripsForFraction } from '../utils/svg-fractions'
import { dataDotPlot, dotPlotChoices, stemLeafChoices, stemRows } from '../utils/svg-data'
import { assertValidFigureSvg } from './helpers/xml'

const count = (s: string, re: RegExp) => (s.match(re) ?? []).length

describe('numberLabel', () => {
  it('stacks fractions and mixed numbers, leaves whole numbers plain', () => {
    expect(count(numberLabel(0, 0, '3/4'), /<text /g)).toBe(2)
    expect(count(numberLabel(0, 0, '1 3/8'), /<text /g)).toBe(3)
    expect(count(numberLabel(0, 0, '2'), /<text /g)).toBe(1)
    expect(numberLabel(0, 0, '3/4')).toContain('<line ')
  })
})

describe('fractionStrips / stripsForFraction', () => {
  it('draws every part and shades the right number', () => {
    const s = fractionStrips({ strips: [{ parts: 4, shaded: 3, label: '3/4' }, { parts: 8, shaded: 6 }] })
    assertValidFigureSvg(s)
    expect(count(s, /<rect /g)).toBe(12)
    expect(count(s, /--figure-fill/g)).toBe(9)
  })

  it('splits a fraction greater than 1 into whole bars', () => {
    expect(stripsForFraction(7, 4)).toEqual([{ parts: 4, shaded: 4 }, { parts: 4, shaded: 3 }])
    expect(stripsForFraction(3, 4)).toEqual([{ parts: 4, shaded: 3 }])
    expect(stripsForFraction(0, 5)).toEqual([{ parts: 5, shaded: 0 }])
  })

  it('validates input', () => {
    expect(() => fractionStrips({ strips: [] })).toThrow(RangeError)
    expect(() => fractionStrips({ strips: [{ parts: 4, shaded: 5 }] })).toThrow(RangeError)
    expect(() => stripsForFraction(9, 4, 2)).toThrow(RangeError)
  })
})

describe('areaModel and circleModels', () => {
  it('area model shades across wholes', () => {
    const s = areaModel({ rows: 2, cols: 2, shaded: 6, wholes: 2 })
    assertValidFigureSvg(s)
    expect(count(s, /--figure-fill/g)).toBe(6)
    expect(() => areaModel({ rows: 2, cols: 2, shaded: 5 })).toThrow(RangeError)
  })

  it('circle models draw one wedge per part', () => {
    const s = circleModels({ parts: 3, shaded: 4 })
    assertValidFigureSvg(s)
    expect(count(s, /<path /g)).toBe(6)
    expect(count(s, /--figure-fill/g)).toBe(4)
    expect(() => circleModels({ parts: 1, shaded: 0 })).toThrow(RangeError)
  })
})

describe('fractionNumberLine', () => {
  it('draws den*(max-min)+1 ticks and labels wholes only when asked', () => {
    const s = fractionNumberLine({ min: 0, max: 2, den: 4, labels: 'wholes', points: [{ at: 7, label: 'P' }] })
    assertValidFigureSvg(s)
    expect(count(s, /<line /g)).toBe(1 + 9)
    expect(s).toContain('>P<')
    expect(s).not.toContain('>7<') // no answer leak
  })

  it('supports custom tick labels and jumps', () => {
    const s = fractionNumberLine({ min: 0, max: 1, den: 8, labels: 'custom', labelAt: [0, 4, 8], tickLabel: (u) => (u === 4 ? '1/2' : undefined), jumps: [{ from: 0, to: 3, label: '3/8' }] })
    assertValidFigureSvg(s)
    expect(s).toContain('>2<') // denominator of the stacked 1/2
    expect(s).not.toContain('>4<')
  })

  it('validates input', () => {
    expect(() => fractionNumberLine({ min: 0, max: 1, den: 4, points: [{ at: 5 }] })).toThrow(RangeError)
    expect(() => fractionNumberLine({ min: 0, max: 5, den: 12 })).toThrow(RangeError)
  })
})

describe('stackFigures', () => {
  it('nests children into one valid root and scales wide children down', () => {
    const a = fractionStrips({ strips: [{ parts: 2, shaded: 1 }] })
    const b = areaModel({ rows: 1, cols: 3, shaded: 1 })
    const s = stackFigures([a, b], 'Two figures')
    assertValidFigureSvg(s)
    expect(count(s, /<svg /g)).toBe(3)
    expect(count(s, /role="img"/g)).toBe(1)
  })
})

describe('data builders', () => {
  it('dataDotPlot draws one dot per data value', () => {
    const s = dataDotPlot({ categories: ['1/8', '2/8', '3/8'], counts: [2, 0, 3], title: 'Bugs', axisLabel: 'Length (inches)' })
    assertValidFigureSvg(s)
    expect(count(s, /<circle /g)).toBe(5)
    expect(() => dataDotPlot({ categories: ['a'], counts: [1, 2] })).toThrow(RangeError)
  })

  it('dotPlotChoices labels each option', () => {
    const s = dotPlotChoices({ categories: ['1', '2'], options: [[1, 2], [2, 1], [1, 1], [0, 2]] })
    assertValidFigureSvg(s)
    expect(count(s, /<circle /g)).toBe(10)
    for (const l of ['A', 'B', 'C', 'D']) expect(s).toContain(`>${l}<`)
  })

  it('stemRows covers every stem, including empty ones', () => {
    expect(stemRows([23, 41, 25, 23])).toEqual({ stems: [2, 3, 4], leaves: [[3, 3, 5], [], [1]] })
    expect(stemRows([35], 2, 4).stems).toEqual([2, 3, 4])
  })

  it('stemLeafChoices draws a shared key', () => {
    const s = stemLeafChoices({ options: [stemRows([12, 15]), stemRows([12])], keyText: 'Key: 1 | 2 = 12' })
    assertValidFigureSvg(s)
    expect(s).toContain('Key: 1 | 2 = 12')
  })
})
