import { describe, it, expect } from 'vitest'
import {
  pacingModules,
  schoolYear,
  expandTeks,
  getCurrentModule,
  getNextModule,
  getPacingStatus,
  getBreak,
  isBeforeSchoolYear,
  isModuleEndingSoon,
  toIsoDate,
} from '../data/pacing'
import { getStandardByCode, strands } from '../data/teks-catalog'

/** Local date (month is 1-based), mid-day by default to prove time of day doesn't matter. */
const d = (y: number, m: number, day: number, h = 12) => new Date(y, m - 1, day, h)
const cur = (date: Date) => getCurrentModule(date)?.id ?? null
const next = (date: Date) => getNextModule(date)?.id ?? null

describe('expandTeks', () => {
  it('expands ranges with en dash or hyphen', () => {
    expect(expandTeks('4.6A–D')).toEqual(['4.6A', '4.6B', '4.6C', '4.6D'])
    expect(expandTeks('4.10A-E')).toEqual(['4.10A', '4.10B', '4.10C', '4.10D', '4.10E'])
  })
  it('passes single codes through', () => {
    expect(expandTeks('4.4H')).toEqual(['4.4H'])
  })
  it('rejects junk and backwards ranges', () => {
    expect(() => expandTeks('4.6')).toThrow()
    expect(() => expandTeks('4.6D–A')).toThrow()
  })
})

describe('pacing data', () => {
  it('every module TEKS code exists in the catalog', () => {
    const missing = pacingModules.flatMap((m) => m.teks.filter((c) => !getStandardByCode(c)))
    expect(missing).toEqual([])
  })

  it('modules have no duplicate codes and match docs/curriculum.md', () => {
    for (const m of pacingModules) expect(new Set(m.teks).size).toBe(m.teks.length)
    expect(pacingModules.find((m) => m.id === 4)!.teks).toEqual([
      '4.6A', '4.6B', '4.6C', '4.6D', '4.7A', '4.7B', '4.7C', '4.7D', '4.7E',
    ])
    expect(pacingModules.find((m) => m.id === 6)!.teks).toEqual([
      '4.2A', '4.2B', '4.2E', '4.2F', '4.2G', '4.2H', '4.3C', '4.3G', '4.4A', '4.8C',
      '4.10A', '4.10B', '4.10C', '4.10D', '4.10E',
    ])
  })

  it('modules are ordered, well-formed, and inside the school year', () => {
    expect(pacingModules.map((m) => m.id)).toEqual([1, 2, 3, 4, 5, 6, 7])
    for (const [i, m] of pacingModules.entries()) {
      expect(m.start <= m.end).toBe(true)
      expect(m.start >= schoolYear.firstDay && m.end <= schoolYear.lastDay).toBe(true)
      if (i > 0) expect(m.start >= pacingModules[i - 1].start).toBe(true)
      expect(m.kidTitle.length).toBeGreaterThan(0)
    }
    expect(schoolYear.firstDay).toBe('2026-08-19')
    expect(schoolYear.lastDay).toBe('2027-05-27')
  })

  it('every catalog standard is taught in at least one module', () => {
    // Not required by the app, but a gap here would usually mean a typo in the table.
    const taught = new Set(pacingModules.flatMap((m) => m.teks))
    const catalog = strands.flatMap((s) => s.standards.map((st) => st.code))
    expect(catalog.filter((c) => !taught.has(c))).toEqual([])
  })
})

describe('toIsoDate', () => {
  it('uses the local calendar day, not UTC', () => {
    expect(toIsoDate(d(2026, 12, 9, 0))).toBe('2026-12-09')
    expect(toIsoDate(d(2026, 12, 9, 23))).toBe('2026-12-09')
  })
})

describe('getCurrentModule / getNextModule', () => {
  it('Dec 9, 2026: Module 4 wrapping up, Module 5 next', () => {
    const t = d(2026, 12, 9)
    expect(cur(t)).toBe(4)
    expect(getCurrentModule(t)!.kidTitle).toBe('Angles & Shapes')
    expect(next(t)).toBe(5)
    expect(getNextModule(t)!.kidTitle).toBe('Fractions')
    expect(isModuleEndingSoon(t)).toBe(true)
  })

  it('shared boundary days go to the new module', () => {
    expect(cur(d(2026, 9, 17))).toBe(1)
    expect(cur(d(2026, 9, 18))).toBe(2) // M1 ends + M2 starts
    expect(cur(d(2026, 9, 27))).toBe(2)
    expect(cur(d(2026, 9, 28))).toBe(3) // M2 runs to Sep 30, M3 starts Sep 28
    expect(cur(d(2026, 9, 30))).toBe(3)
    expect(cur(d(2026, 11, 12))).toBe(3)
    expect(cur(d(2026, 11, 13))).toBe(4)
    expect(cur(d(2026, 12, 10))).toBe(5) // M4 ends + M5 starts
    expect(next(d(2026, 12, 10))).toBe(6)
    expect(cur(d(2027, 2, 19))).toBe(6)
  })

  it('first and last module days', () => {
    expect(cur(d(2026, 8, 19))).toBe(1)
    expect(next(d(2026, 8, 19))).toBe(2)
    expect(cur(d(2027, 3, 22))).toBe(7)
    expect(next(d(2027, 3, 22))).toBe(null)
  })

  it('winter break keeps Module 5 (it resumes after break)', () => {
    for (const t of [d(2026, 12, 21), d(2026, 12, 25), d(2027, 1, 1), d(2027, 1, 4)]) {
      expect(cur(t)).toBe(5)
      expect(next(t)).toBe(6)
      expect(getBreak(t)?.id).toBe('winter')
    }
    expect(getBreak(d(2026, 12, 18))).toBe(null)
    expect(getBreak(d(2027, 1, 5))).toBe(null)
  })

  it('spring break (gap between modules) returns Module 7, which resumes next', () => {
    expect(cur(d(2027, 3, 12))).toBe(6)
    for (const t of [d(2027, 3, 13), d(2027, 3, 15), d(2027, 3, 19), d(2027, 3, 21)]) {
      expect(cur(t)).toBe(7)
      expect(next(t)).toBe(null)
    }
    expect(getBreak(d(2027, 3, 17))?.id).toBe('spring')
  })

  it('before Aug 19, 2026: the first module', () => {
    for (const t of [d(2026, 8, 18), d(2026, 6, 1), d(2025, 12, 1)]) {
      expect(cur(t)).toBe(1)
      expect(next(t)).toBe(2)
      expect(isBeforeSchoolYear(t)).toBe(true)
      expect(isModuleEndingSoon(t)).toBe(false)
    }
    expect(isBeforeSchoolYear(d(2026, 8, 19))).toBe(false)
  })

  it('after Module 7 ends, it stays current through the last day (STAAR review)', () => {
    expect(cur(d(2027, 4, 16))).toBe(7)
    expect(cur(d(2027, 4, 30))).toBe(7)
    expect(cur(d(2027, 5, 27))).toBe(7)
    expect(isModuleEndingSoon(d(2027, 4, 14))).toBe(false) // nothing follows
  })

  it('after May 27, 2027: null', () => {
    for (const t of [d(2027, 5, 28), d(2027, 7, 4), d(2028, 1, 1)]) {
      expect(getCurrentModule(t)).toBe(null)
      expect(getNextModule(t)).toBe(null)
    }
  })

  it('ending-soon window', () => {
    expect(isModuleEndingSoon(d(2026, 12, 5))).toBe(false) // 5 days out
    expect(isModuleEndingSoon(d(2026, 12, 6))).toBe(true) // 4 days out
    expect(isModuleEndingSoon(d(2026, 11, 20))).toBe(false)
  })
})

describe('getPacingStatus', () => {
  it('Dec 9, 2026', () => {
    const t = d(2026, 12, 9)
    expect(getPacingStatus('4.6A', t)).toBe('now')
    expect(getPacingStatus('4.7E', t)).toBe('now')
    expect(getPacingStatus('4.3A', t)).toBe('next')
    expect(getPacingStatus('4.9B', t)).toBe('next')
    expect(getPacingStatus('4.2A', t)).toBe('done') // M1 (also M6, but M1 is past)
    expect(getPacingStatus('4.4D', t)).toBe('done')
    expect(getPacingStatus('4.8B', t)).toBe('done')
    expect(getPacingStatus('4.10A', t)).toBe('later') // M6 only
    expect(getPacingStatus('4.2E', t)).toBe('later')
  })

  it('now beats next beats done for repeated standards', () => {
    // 4.4H is in M3 and M7; 4.5A is in M1, M3, M7.
    expect(getPacingStatus('4.4H', d(2026, 10, 15))).toBe('now')
    // 4.3C is in M5 (now) and M6 (next) on Jan 10.
    expect(getPacingStatus('4.3C', d(2027, 1, 10))).toBe('now')
    // 4.4A is in M1 (done) and M6 (next) on Jan 10.
    expect(getPacingStatus('4.4A', d(2027, 1, 10))).toBe('next')
  })

  it('before the year: module 1 now, module 2 next, nothing done', () => {
    const t = d(2026, 8, 1)
    expect(getPacingStatus('4.2A', t)).toBe('now')
    expect(getPacingStatus('4.8A', t)).toBe('next')
    expect(getPacingStatus('4.6A', t)).toBe('later')
  })

  it('after the year: everything taught is done', () => {
    const t = d(2027, 6, 1)
    expect(getPacingStatus('4.6A', t)).toBe('done')
    expect(getPacingStatus('4.10E', t)).toBe('done')
    expect(getPacingStatus('9.9Z', t)).toBe('later')
  })

  it('on a shared boundary day, the old module counts as done', () => {
    expect(getPacingStatus('4.6A', d(2026, 12, 10))).toBe('done')
    expect(getPacingStatus('4.3A', d(2026, 12, 10))).toBe('now')
  })
})
