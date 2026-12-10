import { describe, it, expect } from 'vitest'
import { angle, barGraph, clockFace, dotPlot, escapeXml, fractionBar, frequencyTable, numberLine, stemAndLeaf } from '../utils/svg'
import { assertValidFigureSvg, assertWellFormedXml } from './helpers/xml'

const count = (s: string, re: RegExp) => (s.match(re) ?? []).length

describe('xml helper sanity', () => {
  it('rejects malformed markup', () => {
    expect(() => assertWellFormedXml('<svg><g></svg>')).toThrow()
    expect(() => assertWellFormedXml('<svg a="1" a="2"></svg>')).toThrow()
    expect(() => assertWellFormedXml('<svg>a & b</svg>')).toThrow()
    expect(() => assertWellFormedXml('<svg></svg><svg></svg>')).toThrow()
    expect(() => assertWellFormedXml('<svg><g/></svg>')).not.toThrow()
  })
})

describe('escapeXml', () => {
  it('escapes markup characters', () => {
    expect(escapeXml(`<a & "b" 'c'>`)).toBe('&lt;a &amp; &quot;b&quot; &apos;c&apos;&gt;')
  })
})

describe('fractionBar', () => {
  it('renders n parts with k shaded', () => {
    const s = fractionBar({ parts: 4, shaded: 3 })
    assertValidFigureSvg(s)
    expect(count(s, /<rect /g)).toBe(4)
    expect(count(s, /--figure-fill/g)).toBe(3)
    expect(s).toContain('aria-label="Fraction bar with 4 equal parts, 3 shaded"')
  })

  it('handles edge cases and validates input', () => {
    assertValidFigureSvg(fractionBar({ parts: 1, shaded: 0 }))
    assertValidFigureSvg(fractionBar({ parts: 12, shaded: 12 }))
    expect(() => fractionBar({ parts: 0, shaded: 0 })).toThrow(RangeError)
    expect(() => fractionBar({ parts: 4, shaded: 5 })).toThrow(RangeError)
    expect(() => fractionBar({ parts: 2.5, shaded: 1 })).toThrow(RangeError)
  })

  it('supports an ariaLabel override', () => {
    expect(fractionBar({ parts: 2, shaded: 1, ariaLabel: 'A shaded bar' })).toContain('aria-label="A shaded bar"')
  })
})

describe('numberLine', () => {
  it('renders ticks, tick labels, and labeled points', () => {
    const s = numberLine({ min: 0, max: 1, intervals: 4, points: [{ value: 0.75, label: 'A' }], formatTick: (_v, i) => `${i}/4` })
    assertValidFigureSvg(s)
    expect(count(s, /<circle /g)).toBe(1)
    expect(s).toContain('>3/4<')
    expect(s).toContain('>A<')
  })

  it('supports end-only and no tick labels', () => {
    const ends = numberLine({ min: 0, max: 100, intervals: 10, tickLabels: 'ends' })
    assertValidFigureSvg(ends)
    expect(count(ends, /<text /g)).toBe(2)
    expect(count(numberLine({ min: 0, max: 10, intervals: 5, tickLabels: 'none' }), /<text /g)).toBe(0)
  })

  it('escapes labels and validates input', () => {
    assertValidFigureSvg(numberLine({ min: 0, max: 2, intervals: 2, points: [{ value: 1, label: '<&>' }] }))
    expect(() => numberLine({ min: 1, max: 1, intervals: 2 })).toThrow(RangeError)
    expect(() => numberLine({ min: 0, max: 1, intervals: 0 })).toThrow(RangeError)
    expect(() => numberLine({ min: 0, max: 1, intervals: 2, points: [{ value: 2 }] })).toThrow(RangeError)
  })
})

describe('angle', () => {
  it.each([1, 30, 45, 90, 120, 180, 225, 270, 359, 360])('renders %i degrees', (deg) => {
    assertValidFigureSvg(angle({ degrees: deg, label: '?' }))
  })

  it('draws a right-angle mark at 90 and omits arc when asked', () => {
    expect(angle({ degrees: 90 })).toContain(' V')
    expect(count(angle({ degrees: 60, showArc: false }), /<path /g)).toBe(0)
  })

  it('validates input', () => {
    expect(() => angle({ degrees: 0 })).toThrow(RangeError)
    expect(() => angle({ degrees: 400 })).toThrow(RangeError)
  })
})

describe('barGraph', () => {
  it('renders one bar per label', () => {
    const s = barGraph({ labels: ['Dogs', 'Cats', 'Fish'], values: [12, 7, 3], title: 'Pets & Owners' })
    assertValidFigureSvg(s)
    expect(count(s, /<rect /g)).toBe(3)
    expect(s).toContain('Pets &amp; Owners')
  })

  it('handles all zeros, large values, and explicit step', () => {
    assertValidFigureSvg(barGraph({ labels: ['A'], values: [0] }))
    assertValidFigureSvg(barGraph({ labels: ['A', 'B'], values: [4500, 12000] }))
    assertValidFigureSvg(barGraph({ labels: ['A', 'B'], values: [3, 9], step: 3 }))
  })

  it('validates input', () => {
    expect(() => barGraph({ labels: ['A'], values: [1, 2] })).toThrow(RangeError)
    expect(() => barGraph({ labels: ['A'], values: [-1] })).toThrow(RangeError)
  })
})

describe('dotPlot', () => {
  it('renders one dot per count', () => {
    const s = dotPlot({ categories: ['1/4', '1/2', '3/4'], counts: [2, 0, 5], title: 'Ribbon lengths' })
    assertValidFigureSvg(s)
    expect(count(s, /<circle /g)).toBe(7)
  })

  it('validates input', () => {
    expect(() => dotPlot({ categories: ['a'], counts: [-1] })).toThrow(RangeError)
    expect(() => dotPlot({ categories: [], counts: [] })).toThrow(RangeError)
  })
})

describe('frequencyTable', () => {
  it('renders header + rows as an SVG table', () => {
    const s = frequencyTable({ headers: ['Sport', 'Votes'], rows: [['Soccer', 8], ['Baseball', 5]] })
    assertValidFigureSvg(s)
    expect(count(s, /<rect /g)).toBe(6)
    expect(s).toContain('>Soccer<')
  })
})

describe('stemAndLeaf', () => {
  it('groups by tens, sorts leaves, includes empty stems, and adds a key', () => {
    const s = stemAndLeaf({ values: [23, 21, 45, 47, 29] })
    assertValidFigureSvg(s)
    expect(s).toContain('>1 3 9<')
    expect(s).toContain('>5 7<')
    expect(count(s, />3</g)).toBe(1) // empty stem row 3
    expect(s).toContain('Key: 2 | 1 = 21')
  })

  it('handles single-digit values and no key', () => {
    const s = stemAndLeaf({ values: [5, 8], showKey: false })
    assertValidFigureSvg(s)
    expect(s).not.toContain('Key')
  })

  it('validates input', () => {
    expect(() => stemAndLeaf({ values: [] })).toThrow(RangeError)
    expect(() => stemAndLeaf({ values: [1.5] })).toThrow(RangeError)
    expect(() => stemAndLeaf({ values: [-3] })).toThrow(RangeError)
  })
})

describe('clockFace', () => {
  it('renders numbers 1-12 and two hands', () => {
    const s = clockFace({ hour: 3, minute: 45 })
    assertValidFigureSvg(s)
    expect(count(s, /<text /g)).toBe(12)
    expect(s).toContain('aria-label="Analog clock"')
  })

  it('accepts 0-23 hours and validates input', () => {
    assertValidFigureSvg(clockFace({ hour: 0, minute: 0, showNumbers: false }))
    assertValidFigureSvg(clockFace({ hour: 23, minute: 59 }))
    expect(() => clockFace({ hour: 24, minute: 0 })).toThrow(RangeError)
    expect(() => clockFace({ hour: 3, minute: 60 })).toThrow(RangeError)
  })
})
