import { describe, it, expect } from 'vitest'
import { dataTable, hundredthsGrids, moneyPicture } from '../utils/svg-decimals'
import { assertValidFigureSvg } from './helpers/xml'

const count = (s: string, re: RegExp) => (s.match(re) ?? []).length
const viewWidth = (s: string) => Number(s.match(/viewBox="0 0 ([\d.]+)/)![1])

describe('hundredthsGrids', () => {
  it('shades full columns plus a partial column', () => {
    const s = hundredthsGrids({ shaded: 37 })
    assertValidFigureSvg(s)
    // one rect for 3 full columns, one for the 7-square partial column, one outline
    expect(count(s, /--figure-fill/g)).toBe(2)
    expect(s).toMatch(/height="140"/) // 7 squares × 20px
    expect(count(s, /<line /g)).toBe(18)
  })

  it('draws several grids for values above 1 and fits 360px', () => {
    const s = hundredthsGrids({ shaded: 137 })
    assertValidFigureSvg(s)
    expect(count(s, /fill="none" stroke="currentColor" stroke-width="2"/g)).toBe(2)
    expect(viewWidth(s)).toBeLessThanOrEqual(360)
    const three = hundredthsGrids({ shaded: 250, grids: 3 })
    assertValidFigureSvg(three)
    expect(viewWidth(three)).toBeLessThanOrEqual(360)
  })

  it('handles 0, exact tenths, and full grids', () => {
    expect(count(hundredthsGrids({ shaded: 0 }), /--figure-fill/g)).toBe(0)
    expect(count(hundredthsGrids({ shaded: 40 }), /--figure-fill/g)).toBe(1)
    expect(count(hundredthsGrids({ shaded: 100 }), /--figure-fill/g)).toBe(1)
  })

  it('does not reveal the amount and validates input', () => {
    expect(hundredthsGrids({ shaded: 37 })).not.toMatch(/37/)
    expect(() => hundredthsGrids({ shaded: 101, grids: 1 })).toThrow(RangeError)
    expect(() => hundredthsGrids({ shaded: 1.5 })).toThrow(RangeError)
    expect(() => hundredthsGrids({ shaded: 50, grids: 4 })).toThrow(RangeError)
  })
})

describe('moneyPicture', () => {
  it('draws bills and coins with labels', () => {
    const s = moneyPicture({ dollars: 3, dimes: 4, pennies: 7 })
    assertValidFigureSvg(s)
    expect(count(s, />\$1</g)).toBe(3)
    expect(count(s, />10¢</g)).toBe(4)
    expect(count(s, />1¢</g)).toBe(7)
    expect(count(s, /<circle /g)).toBe(11)
  })

  it('wraps long rows within 360px and validates input', () => {
    const s = moneyPicture({ dollars: 9, quarters: 3, nickels: 2, pennies: 20 })
    assertValidFigureSvg(s)
    const xs = [...s.matchAll(/cx="([\d.]+)" cy="[\d.]+" r="(\d+)"/g)].map((m) => Number(m[1]) + Number(m[2]))
    expect(Math.max(...xs)).toBeLessThanOrEqual(360)
    expect(() => moneyPicture({})).toThrow(RangeError)
    expect(() => moneyPicture({ dimes: 21 })).toThrow(RangeError)
    expect(() => moneyPicture({ pennies: -1 })).toThrow(RangeError)
  })
})

describe('dataTable', () => {
  it('renders headers and cells', () => {
    const s = dataTable({ title: 'Family Expenses', headers: ['Expense', 'Jan', 'Feb', 'Mar'], rows: [['Rent', '$900', '$900', '$900'], ['Food', '$300', '$280', '$310']] })
    assertValidFigureSvg(s)
    expect(count(s, /<rect /g)).toBe(12)
    expect(s).toContain('>Family Expenses<')
    expect(viewWidth(s)).toBeLessThanOrEqual(360)
  })

  it('validates shape', () => {
    expect(() => dataTable({ headers: ['A'], rows: [['x']] })).toThrow(RangeError)
    expect(() => dataTable({ headers: ['A', 'B'], rows: [['x']] })).toThrow(RangeError)
    expect(() => dataTable({ headers: ['A', 'B'], rows: [] })).toThrow(RangeError)
  })
})
