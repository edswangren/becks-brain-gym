import { describe, it, expect, beforeEach } from 'vitest'
import {
  allTrophies,
  earnedTrophyIds,
  newTrophies,
  medalId,
  coreBadgeId,
  effortId,
  championId,
  medalTiers,
  EFFORT_IDS,
  type HasLevel,
  type Trophy,
} from '../data/trophies'
import type { Session } from '../store/sessions'
import type { Difficulty } from '../templates/types'
import { strands, getStrand } from '../data/teks-catalog'
import { coreSkills, CORE_STRAND_ID } from '../data/core-skills'
import { hasLevel, getAllTeksCodes } from '../templates/registry'
import { brand } from '../config/brand'
import { trophyName, trophyClue } from '../components/trophy-text'

/** A finished set. `day` is days after Dec 1, 2026 (local noon). */
function set(teksCode: string, difficulty: Difficulty, correct: number, opts: { day?: number; hints?: boolean[] | null } = {}): Session {
  const { day = 0, hints = Array(10).fill(false) } = opts
  return {
    id: `${teksCode}-${Math.random()}`,
    date: new Date(2026, 11, 1 + day, 12).toISOString(),
    teksCode,
    difficulty,
    totalProblems: 10,
    correct,
    mistakes: [],
    ...(hints ? { hintsUsed: hints } : {}),
  }
}

const earned = (sessions: Session[]) => earnedTrophyIds(sessions, hasLevel)
const strand5 = getStrand(5)!.standards.map((s) => s.code).filter((c) => hasLevel(c, 'easy'))

describe('allTrophies', () => {
  const all = allTrophies(hasLevel)

  it('has unique ids', () => {
    expect(new Set(all.map((t) => t.id)).size).toBe(all.length)
  })

  it('has every effort trophy and a champion for each station plus Core Strength', () => {
    for (const e of EFFORT_IDS) expect(all.some((t) => t.id === effortId(e))).toBe(true)
    for (const id of [CORE_STRAND_ID, ...strands.map((s) => s.id)]) {
      expect(all.some((t) => t.id === championId(id))).toBe(true)
    }
  })

  it('has a medal slot only for levels with templates', () => {
    for (const t of all.filter((t) => t.kind === 'medal')) {
      if (t.kind !== 'medal') continue
      expect(medalTiers(t.code, hasLevel)).toContain(t.tier)
    }
    // Every Grade 4 code with templates has a bronze (each has an easy template; templates.test.ts checks that).
    for (const code of getAllTeksCodes().filter((c) => c.startsWith('4.'))) {
      expect(all.some((t) => t.id === medalId(code, 'bronze'))).toBe(true)
    }
  })

  it('has one core badge per core skill and no medals for core skills', () => {
    const badges = all.filter((t) => t.kind === 'core')
    expect(badges.length).toBe(coreSkills.filter((c) => hasLevel(c.code, 'easy') || hasLevel(c.code, 'medium')).length)
    expect(all.some((t) => t.kind === 'medal' && t.code.startsWith('3.'))).toBe(false)
  })

  it('skips levels and codes a fake registry lacks', () => {
    const only: HasLevel = (c, d) => c === '4.10A' && d === 'easy'
    const ids = allTrophies(only).map((t) => t.id)
    expect(ids).toContain(medalId('4.10A', 'bronze'))
    expect(ids).not.toContain(medalId('4.10A', 'silver'))
    expect(ids).not.toContain(medalId('4.2A', 'bronze'))
    expect(ids).toContain(championId(5))
    expect(ids).not.toContain(championId(1))
    expect(ids).not.toContain(championId(CORE_STRAND_ID))
  })
})

describe('medals and core badges', () => {
  it('needs 8 or more on that level', () => {
    expect(earned([set('4.3D', 'easy', 7)]).has(medalId('4.3D', 'bronze'))).toBe(false)
    const e = earned([set('4.3D', 'easy', 8)])
    expect(e.has(medalId('4.3D', 'bronze'))).toBe(true)
    expect(e.has(medalId('4.3D', 'silver'))).toBe(false)
  })

  it('maps Workout to silver and Beast Mode to gold, each on its own', () => {
    const e = earned([set('4.3D', 'medium', 9), set('4.3D', 'hard', 10)])
    expect(e.has(medalId('4.3D', 'silver'))).toBe(true)
    expect(e.has(medalId('4.3D', 'gold'))).toBe(true)
    expect(e.has(medalId('4.3D', 'bronze'))).toBe(false)
  })

  it('earns a core badge with 8+ at any level', () => {
    const code = coreSkills[0].code
    expect(earned([set(code, 'easy', 6)]).has(coreBadgeId(code))).toBe(false)
    expect(earned([set(code, 'medium', 8)]).has(coreBadgeId(code))).toBe(true)
  })

  it('earns nothing for codes outside the catalog', () => {
    const e = earned([set('9.9Z', 'easy', 10)])
    expect([...e].filter((id) => id.includes('9.9Z'))).toEqual([])
  })
})

describe('effort trophies', () => {
  const has = (sessions: Session[], e: (typeof EFFORT_IDS)[number]) => earned(sessions).has(effortId(e))

  it('counts finished sets, whatever the score', () => {
    expect(has([], 'first-set')).toBe(false)
    expect(has([set('4.2A', 'easy', 0)], 'first-set')).toBe(true)
    const nine = Array.from({ length: 9 }, () => set('4.2A', 'easy', 2))
    expect(has(nine, 'sets-10')).toBe(false)
    expect(has([...nine, set('4.2A', 'easy', 2)], 'sets-10')).toBe(true)
    expect(has(Array.from({ length: 25 }, () => set('4.2A', 'easy', 2)), 'sets-25')).toBe(true)
    expect(has(Array.from({ length: 49 }, () => set('4.2A', 'easy', 2)), 'sets-50')).toBe(false)
    expect(has(Array.from({ length: 100 }, () => set('4.2A', 'easy', 2)), 'sets-100')).toBe(true)
  })

  it('perfect needs 10/10; no-spotter also needs every hint unopened and recorded', () => {
    expect(has([set('4.2A', 'easy', 9)], 'perfect')).toBe(false)
    expect(has([set('4.2A', 'easy', 10)], 'perfect')).toBe(true)
    expect(has([set('4.2A', 'easy', 10)], 'perfect-solo')).toBe(true)
    const oneSpot = Array(10).fill(false)
    oneSpot[4] = true
    expect(has([set('4.2A', 'easy', 10, { hints: oneSpot })], 'perfect-solo')).toBe(false)
    expect(has([set('4.2A', 'easy', 10, { hints: null })], 'perfect-solo')).toBe(false)
  })

  it('beast-try is any Beast Mode set', () => {
    expect(has([set('4.2A', 'medium', 0)], 'beast-try')).toBe(false)
    expect(has([set('4.2A', 'hard', 0)], 'beast-try')).toBe(true)
  })

  it('comeback needs a 5-or-less set before an 8-or-more set on the same move and level', () => {
    expect(has([set('4.2A', 'easy', 5), set('4.2A', 'easy', 8)], 'comeback')).toBe(true)
    expect(has([set('4.2A', 'easy', 8), set('4.2A', 'easy', 5)], 'comeback')).toBe(false)
    expect(has([set('4.2A', 'easy', 6), set('4.2A', 'easy', 9)], 'comeback')).toBe(false)
    expect(has([set('4.2A', 'easy', 3), set('4.2B', 'easy', 9)], 'comeback')).toBe(false)
    expect(has([set('4.2A', 'easy', 3), set('4.2A', 'medium', 9)], 'comeback')).toBe(false)
  })

  it('week trophies count different days inside any 7-day window', () => {
    const on = (...days: number[]) => days.map((day) => set('4.2A', 'easy', 5, { day }))
    expect(has(on(0, 0, 0), 'week-3')).toBe(false)
    expect(has(on(0, 3, 6), 'week-3')).toBe(true)
    expect(has(on(0, 3, 7), 'week-3')).toBe(false)
    expect(has(on(0, 10, 12, 16), 'week-3')).toBe(true)
    expect(has(on(0, 1, 2, 3), 'week-5')).toBe(false)
    expect(has(on(0, 1, 2, 3, 6), 'week-5')).toBe(true)
  })

  it('explorer needs a set at all five stations (core sets do not count as a station)', () => {
    const four = [set('4.2A', 'easy', 1), set('4.5A', 'easy', 1), set('4.6A', 'easy', 1), set('4.9A', 'easy', 1)]
    expect(has([...four, set(coreSkills[0].code, 'easy', 1)], 'explorer')).toBe(false)
    expect(has([...four, set('4.10A', 'easy', 1)], 'explorer')).toBe(true)
  })
})

describe('champions', () => {
  it('needs a bronze on every move in the station', () => {
    const sets = strand5.map((c) => set(c, 'easy', 8))
    expect(earned(sets.slice(1)).has(championId(5))).toBe(false)
    expect(earned(sets).has(championId(5))).toBe(true)
    // Silver or gold does not stand in for bronze.
    expect(earned([...sets.slice(1), set(strand5[0], 'hard', 10)]).has(championId(5))).toBe(false)
  })

  it('Core Strength champ needs every core badge', () => {
    const codes = allTrophies(hasLevel).flatMap((t) => (t.kind === 'core' ? [t.code] : []))
    const sets = codes.map((c) => set(c, 'easy', 9))
    expect(earned(sets.slice(0, -1)).has(championId(CORE_STRAND_ID))).toBe(false)
    expect(earned(sets).has(championId(CORE_STRAND_ID))).toBe(true)
  })
})

describe('newTrophies', () => {
  it('is empty with no sets', () => {
    expect(newTrophies([], hasLevel)).toEqual([])
  })

  it('lists only what the last set added', () => {
    const first = newTrophies([set('4.2A', 'easy', 8)], hasLevel).map((t) => t.id)
    expect(first).toEqual(expect.arrayContaining([effortId('first-set'), medalId('4.2A', 'bronze')]))
    const again = newTrophies([set('4.2A', 'easy', 8), set('4.2A', 'easy', 9)], hasLevel)
    expect(again).toEqual([])
  })

  it('awards the champion trophy with the last bronze', () => {
    const sets = strand5.map((c) => set(c, 'easy', 8))
    const ids = newTrophies(sets, hasLevel).map((t) => t.id)
    expect(ids).toContain(championId(5))
    expect(ids).toContain(medalId(strand5.at(-1)!, 'bronze'))
  })
})

describe('trophy copy', () => {
  const all = allTrophies(hasLevel)

  it('every trophy has a clean name and clue', () => {
    for (const t of all) {
      for (const text of [trophyName(t), trophyClue(t)]) {
        expect(text.trim().length, t.id).toBeGreaterThan(3)
        expect(text, t.id).not.toMatch(/undefined|NaN|null/)
      }
    }
  })

  it('never shows a core skill as Grade 3', () => {
    const core = all.filter((t): t is Extract<Trophy, { kind: 'core' }> => t.kind === 'core' || (t.kind === 'champion' && t.strandId === CORE_STRAND_ID))
    expect(core.length).toBeGreaterThan(0)
    for (const t of core) {
      expect(`${trophyName(t)} ${trophyClue(t)}`, t.id).not.toMatch(/\b3\.\d|grade 3|3rd grade|review/i)
    }
  })

  it('has copy for every effort trophy', () => {
    expect(Object.keys(brand.trophies.effort).sort()).toEqual([...EFFORT_IDS].sort())
  })
})

describe('trophy store', () => {
  class MemoryStorage {
    m = new Map<string, string>()
    getItem(k: string) { return this.m.get(k) ?? null }
    setItem(k: string, v: string) { this.m.set(k, v) }
    removeItem(k: string) { this.m.delete(k) }
  }
  let storage: MemoryStorage
  beforeEach(() => {
    storage = new MemoryStorage()
    ;(globalThis as { localStorage?: unknown }).localStorage = storage
  })

  it('remembers seen trophies under bbg-trophies, adding to what is there', async () => {
    const { getSeenTrophies, markTrophiesSeen } = await import('../store/trophies')
    expect(getSeenTrophies().size).toBe(0)
    markTrophiesSeen(['a', 'b'])
    markTrophiesSeen(['b', 'c'])
    expect([...getSeenTrophies()].sort()).toEqual(['a', 'b', 'c'])
    expect(JSON.parse(storage.getItem('bbg-trophies')!)).toEqual({ version: 1, seen: ['a', 'b', 'c'] })
  })

  it('treats corrupt storage as nothing seen', async () => {
    const { getSeenTrophies } = await import('../store/trophies')
    storage.setItem('bbg-trophies', '{not json')
    expect(getSeenTrophies().size).toBe(0)
    storage.setItem('bbg-trophies', '{"seen": 5}')
    expect(getSeenTrophies().size).toBe(0)
  })
})
