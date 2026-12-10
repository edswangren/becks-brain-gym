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
  currentModuleIndex,
  type PacingModule,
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
      '4.2A', '4.2B', '4.2C', '4.2D', '4.4A', '4.4G', '4.5A', '4.5B', '4.8A', '4.8B', '4.8C', '4.9A', '4.9B',
    ])
    expect(pacingModules.find((m) => m.id === 5)!.teks).toEqual([
      '4.4C', '4.4D', '4.5A', '4.5C', '4.5D', '4.6A', '4.6B', '4.6C', '4.6D',
      '4.7A', '4.7B', '4.7C', '4.7D', '4.7E', '4.8C',
    ])
  })

  it('modules are ordered, well-formed, and inside the school year', () => {
    expect(pacingModules.map((m) => m.id)).toEqual([1, 2, 3, 4, 5, 6, 7, 8])
    for (const [i, m] of pacingModules.entries()) {
      expect(m.start <= m.end).toBe(true)
      expect(m.start >= schoolYear.firstDay && m.end <= schoolYear.lastDay).toBe(true)
      if (i > 0) expect(m.start > pacingModules[i - 1].end).toBe(true) // no overlaps in this calendar
      expect(m.kidTitle.length).toBeGreaterThan(0)
    }
    expect(schoolYear.firstDay).toBe('2026-08-12')
    expect(schoolYear.lastDay).toBe('2027-05-27')
  })

  it('every catalog standard is taught in a unit, except floating financial literacy', () => {
    // Not required by the app, but a gap here would usually mean a typo in the table.
    // LISD teaches 4.10 "in the 1st, 2nd or 3rd nine weeks", so it has no unit.
    const taught = new Set(pacingModules.flatMap((m) => m.teks))
    const catalog = strands.flatMap((s) => s.standards.map((st) => st.code))
    expect(catalog.filter((c) => !taught.has(c))).toEqual(['4.10A', '4.10B', '4.10C', '4.10D', '4.10E'])
  })
})

describe('toIsoDate', () => {
  it('uses the local calendar day, not UTC', () => {
    expect(toIsoDate(d(2026, 12, 9, 0))).toBe('2026-12-09')
    expect(toIsoDate(d(2026, 12, 9, 23))).toBe('2026-12-09')
  })
})

describe('getCurrentModule / getNextModule', () => {
  it('Dec 9, 2026: Unit 4, Unit 5 next', () => {
    const t = d(2026, 12, 9)
    expect(cur(t)).toBe(4)
    expect(getCurrentModule(t)!.kidTitle).toBe('Add, Subtract & Measure')
    expect(next(t)).toBe(5)
    expect(getNextModule(t)!.kidTitle).toBe('Angles & Shapes')
    expect(isModuleEndingSoon(t)).toBe(false) // ends Dec 18
  })

  it('unit boundaries, including the weekend gaps between units', () => {
    expect(cur(d(2026, 9, 10))).toBe(1)
    expect(cur(d(2026, 9, 11))).toBe(2)
    expect(cur(d(2026, 10, 14))).toBe(2)
    expect(cur(d(2026, 10, 15))).toBe(3)
    expect(cur(d(2026, 11, 13))).toBe(3)
    expect(cur(d(2026, 11, 14))).toBe(4) // Saturday: in a gap, the next unit
    expect(cur(d(2026, 11, 15))).toBe(4)
    expect(cur(d(2026, 11, 16))).toBe(4)
    expect(cur(d(2027, 2, 5))).toBe(5)
    expect(cur(d(2027, 2, 6))).toBe(6)
    expect(next(d(2027, 2, 6))).toBe(7)
    expect(cur(d(2027, 4, 23))).toBe(7)
    expect(cur(d(2027, 4, 24))).toBe(8)
  })

  it('shared boundary days go to the new module (made-up calendar)', () => {
    const mod = (id: number, start: string, end: string): PacingModule => ({ id, title: '', kidTitle: '', start, end, teks: [] })
    const mods = [mod(1, '2026-09-01', '2026-09-18'), mod(2, '2026-09-18', '2026-09-30'), mod(3, '2026-09-28', '2026-10-30')]
    expect(currentModuleIndex(d(2026, 9, 17), mods)).toBe(0)
    expect(currentModuleIndex(d(2026, 9, 18), mods)).toBe(1)
    expect(currentModuleIndex(d(2026, 9, 28), mods)).toBe(2) // overlaps M2, which started earlier
    expect(currentModuleIndex(d(2026, 9, 30), mods)).toBe(2)
  })

  it('first and last module days', () => {
    expect(cur(d(2026, 8, 12))).toBe(1)
    expect(next(d(2026, 8, 12))).toBe(2)
    expect(cur(d(2027, 4, 27))).toBe(8)
    expect(next(d(2027, 4, 27))).toBe(null)
    expect(cur(d(2027, 5, 27))).toBe(8)
    expect(isModuleEndingSoon(d(2027, 5, 24))).toBe(false) // nothing follows
  })

  it('fall break sits inside Unit 4', () => {
    for (const t of [d(2026, 11, 23), d(2026, 11, 27)]) {
      expect(cur(t)).toBe(4)
      expect(getBreak(t)?.id).toBe('fall')
    }
    expect(getBreak(d(2026, 11, 20))).toBe(null)
    expect(getBreak(d(2026, 11, 30))).toBe(null)
  })

  it('winter break (gap between units) returns Unit 5, which starts after break', () => {
    expect(cur(d(2026, 12, 18))).toBe(4)
    for (const t of [d(2026, 12, 21), d(2026, 12, 25), d(2027, 1, 1), d(2027, 1, 4)]) {
      expect(cur(t)).toBe(5)
      expect(next(t)).toBe(6)
      expect(getBreak(t)?.id).toBe('winter')
    }
    expect(getBreak(d(2026, 12, 18))).toBe(null)
    expect(getBreak(d(2027, 1, 5))).toBe(null)
  })

  it('spring break (gap between units) returns Unit 7, which resumes next', () => {
    expect(cur(d(2027, 3, 12))).toBe(6)
    for (const t of [d(2027, 3, 13), d(2027, 3, 15), d(2027, 3, 19), d(2027, 3, 21)]) {
      expect(cur(t)).toBe(7)
      expect(next(t)).toBe(8)
    }
    expect(getBreak(d(2027, 3, 17))?.id).toBe('spring')
  })

  it('before Aug 12, 2026: the first module', () => {
    for (const t of [d(2026, 8, 11), d(2026, 6, 1), d(2025, 12, 1)]) {
      expect(cur(t)).toBe(1)
      expect(next(t)).toBe(2)
      expect(isBeforeSchoolYear(t)).toBe(true)
      expect(isModuleEndingSoon(t)).toBe(false)
    }
    expect(isBeforeSchoolYear(d(2026, 8, 12))).toBe(false)
  })

  it('after the last module ends, it stays current (made-up calendar)', () => {
    const mod = (id: number, start: string, end: string): PacingModule => ({ id, title: '', kidTitle: '', start, end, teks: [] })
    const mods = [mod(1, '2026-09-01', '2026-09-18'), mod(2, '2026-09-21', '2027-04-16')]
    expect(currentModuleIndex(d(2027, 4, 30), mods)).toBe(1)
    expect(currentModuleIndex(d(2027, 5, 27), mods)).toBe(1)
  })

  it('after May 27, 2027: null', () => {
    for (const t of [d(2027, 5, 28), d(2027, 7, 4), d(2028, 1, 1)]) {
      expect(getCurrentModule(t)).toBe(null)
      expect(getNextModule(t)).toBe(null)
    }
  })

  it('ending-soon window', () => {
    expect(isModuleEndingSoon(d(2026, 12, 13))).toBe(false) // 5 days out
    expect(isModuleEndingSoon(d(2026, 12, 14))).toBe(true) // 4 days out
    expect(isModuleEndingSoon(d(2026, 12, 18))).toBe(true)
    expect(isModuleEndingSoon(d(2026, 12, 21))).toBe(false) // winter break: Unit 5 is current
  })
})

describe('getPacingStatus', () => {
  it('Dec 9, 2026', () => {
    const t = d(2026, 12, 9)
    expect(getPacingStatus('4.2C', t)).toBe('now')
    expect(getPacingStatus('4.9A', t)).toBe('now')
    expect(getPacingStatus('4.6A', t)).toBe('next')
    expect(getPacingStatus('4.7E', t)).toBe('next')
    expect(getPacingStatus('4.3A', t)).toBe('done') // Unit 3 (also Unit 6, but Unit 3 is past)
    expect(getPacingStatus('4.4F', t)).toBe('done')
    expect(getPacingStatus('4.10A', t)).toBe('later') // floats; in no unit
  })

  it('now beats next beats done for repeated standards', () => {
    // 4.8A is in Units 1, 2, 4, 6, 8; on Oct 1 Unit 2 is current.
    expect(getPacingStatus('4.8A', d(2026, 10, 1))).toBe('now')
    // 4.4D was done in Units 1–2 and is in Unit 5 (next) on Dec 9.
    expect(getPacingStatus('4.4D', d(2026, 12, 9))).toBe('next')
    // 4.3C is in Unit 6 (now) and Unit 7 (next) on Feb 10.
    expect(getPacingStatus('4.3C', d(2027, 2, 10))).toBe('now')
  })

  it('before the year: module 1 now, module 2 next, nothing done', () => {
    const t = d(2026, 8, 1)
    expect(getPacingStatus('4.4D', t)).toBe('now')
    expect(getPacingStatus('4.2A', t)).toBe('next')
    expect(getPacingStatus('4.6A', t)).toBe('later')
  })

  it('after the year: everything taught in a unit is done', () => {
    const t = d(2027, 6, 1)
    expect(getPacingStatus('4.6A', t)).toBe('done')
    expect(getPacingStatus('4.10E', t)).toBe('later')
    expect(getPacingStatus('9.9Z', t)).toBe('later')
  })

  it('a unit that just ended counts as done', () => {
    expect(getPacingStatus('4.3G', d(2026, 11, 16))).toBe('done')
    expect(getPacingStatus('4.2D', d(2026, 11, 16))).toBe('now')
  })
})
