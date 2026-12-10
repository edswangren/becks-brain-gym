import { describe, it, expect, beforeEach } from 'vitest'
import { coreSkills, getCoreSkill, getCoreSkillsFor, isCoreCode } from '../data/core-skills'
import { getStandardByCode, strands } from '../data/teks-catalog'
import { planStretch, stretchCount, stretchWeight, MAX_STRETCH_REPS } from '../data/stretch'
import { nextStep, type NextStepArgs } from '../data/next-step'
import { getPacingStatus } from '../data/pacing'
import { getTemplatesForTeks } from '../templates/registry'
import type { Difficulty } from '../templates/types'

/** Deterministic PRNG so weighted draws are repeatable. */
function seeded(seed: number) {
  let s = seed >>> 0
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0
    return s / 2 ** 32
  }
}

const allLevels = () => true
const today = new Date(2026, 11, 9, 12)

describe('core skills catalog lookups', () => {
  it('getStandardByCode finds Grade 4 standards and core skills', () => {
    expect(getStandardByCode('4.3D')?.title).toBeTruthy()
    expect(getStandardByCode('3.4F')?.title).toBe(getCoreSkill('3.4F')?.title)
    expect(getStandardByCode('9.9Z')).toBeUndefined()
  })

  it('isCoreCode is true only for core codes', () => {
    expect(isCoreCode('3.4F')).toBe(true)
    expect(isCoreCode('4.4F')).toBe(false)
  })

  it('getCoreSkillsFor inverts powers', () => {
    const forDivide = getCoreSkillsFor('4.4F').map((s) => s.code)
    expect(forDivide).toContain('3.4F')
    for (const s of coreSkills) {
      for (const c of s.powers) expect(getCoreSkillsFor(c)).toContain(s)
    }
  })

  it('every readiness standard is powered by at least one core skill', () => {
    const readiness = strands.flatMap((s) => s.standards).filter((st) => st.readiness)
    expect(readiness.length).toBe(13)
    for (const st of readiness) expect(getCoreSkillsFor(st.code).length, st.code).toBeGreaterThan(0)
  })

  it('core titles never collide with Grade 4 titles', () => {
    const grade4 = new Set(strands.flatMap((s) => s.standards.map((st) => st.title)))
    for (const s of coreSkills) expect(grade4.has(s.title), s.title).toBe(false)
  })
})

describe('stretchCount', () => {
  it('3 when new or weak, 2 when middling, 1 when strong', () => {
    expect(stretchCount(undefined)).toBe(3)
    expect(stretchCount({ attempted: 0, correct: 0 })).toBe(3)
    expect(stretchCount({ attempted: 10, correct: 5 })).toBe(3)
    expect(stretchCount({ attempted: 10, correct: 6 })).toBe(2)
    expect(stretchCount({ attempted: 10, correct: 7 })).toBe(2)
    expect(stretchCount({ attempted: 10, correct: 8 })).toBe(1)
    expect(stretchCount({ attempted: 10, correct: 10 })).toBe(1)
  })

  it('weights weaker skills higher', () => {
    expect(stretchWeight(0)).toBe(3)
    expect(stretchWeight(100)).toBe(1)
    expect(stretchWeight(null)).toBe(2)
    expect(stretchWeight(40)).toBeGreaterThan(stretchWeight(90))
  })
})

describe('planStretch', () => {
  const deps = { accuracyOf: () => null, hasEasy: () => true }

  it('only plans for Warm-Up sets on Grade 4 standards', () => {
    expect(planStretch('4.4F', 'medium', deps)).toEqual([])
    expect(planStretch('4.4F', 'hard', deps)).toEqual([])
    expect(planStretch('3.4F', 'easy', deps)).toEqual([])
  })

  it('is empty when no core skill powers the standard or none has templates', () => {
    const unpowered = strands.flatMap((s) => s.standards).find((st) => getCoreSkillsFor(st.code).length === 0)
    if (unpowered) expect(planStretch(unpowered.code, 'easy', deps)).toEqual([])
    expect(planStretch('4.4F', 'easy', { ...deps, hasEasy: () => false })).toEqual([])
  })

  it('draws only from the core skills that power the standard, sized by the Warm-Up record', () => {
    const powering = getCoreSkillsFor('4.4H').map((s) => s.code)
    const fresh = planStretch('4.4H', 'easy', { ...deps, random: seeded(1) })
    expect(fresh).toHaveLength(MAX_STRETCH_REPS)
    for (const c of fresh) expect(powering).toContain(c)
    // No repeats while there are enough distinct skills.
    expect(new Set(fresh).size).toBe(Math.min(fresh.length, powering.length))
    expect(planStretch('4.4H', 'easy', { ...deps, easyStats: { attempted: 20, correct: 19 } })).toHaveLength(1)
  })

  it('cycles when a standard has fewer core skills than stretch reps', () => {
    const plan = planStretch('4.3D', 'easy', { ...deps, hasEasy: (c) => c === '3.3H', random: seeded(2) })
    expect(plan).toEqual(['3.3H', '3.3H', '3.3H'])
  })

  it('favors the weaker core skill', () => {
    const accuracyOf = (c: string) => (c === '3.4F' ? 10 : 100)
    let firstIsWeak = 0
    const random = seeded(3)
    for (let i = 0; i < 400; i++) {
      if (planStretch('4.4H', 'easy', { accuracyOf, hasEasy: () => true, random })[0] === '3.4F') firstIsWeak++
    }
    // 3.4F weighs 2.8 against 1 for each other skill powering 4.4H.
    const others = getCoreSkillsFor('4.4H').length - 1
    const expected = 2.8 / (2.8 + others)
    expect(firstIsWeak / 400).toBeGreaterThan(expected - 0.1)
    expect(firstIsWeak / 400).toBeLessThan(expected + 0.1)
  })
})

describe('nextStep', () => {
  const base = (over: Partial<NextStepArgs>): NextStepArgs => ({
    code: '4.4H',
    difficulty: 'easy',
    score: 7,
    total: 10,
    today,
    hasLevel: allLevels,
    accuracyOf: () => null,
    ...over,
  })

  it('says nothing for a middling set', () => {
    expect(nextStep(base({ score: 6 }))).toBeNull()
    expect(nextStep(base({ score: 7, difficulty: 'medium' }))).toBeNull()
  })

  it('steps a strong Grade 4 set up a level, and stops at Beast Mode', () => {
    expect(nextStep(base({ score: 8 }))).toEqual({ kind: 'level', difficulty: 'medium', direction: 'up' })
    expect(nextStep(base({ score: 9, difficulty: 'medium' }))).toEqual({ kind: 'level', difficulty: 'hard', direction: 'up' })
    expect(nextStep(base({ score: 10, difficulty: 'hard' }))).toBeNull()
  })

  it('skips a level with no templates', () => {
    const hasLevel = (_c: string, d: Difficulty) => d !== 'hard'
    expect(nextStep(base({ score: 9, difficulty: 'medium', hasLevel }))).toBeNull()
  })

  it('steps a weak set down a level', () => {
    expect(nextStep(base({ score: 4, difficulty: 'hard' }))).toEqual({ kind: 'level', difficulty: 'medium', direction: 'down' })
    expect(nextStep(base({ score: 5, difficulty: 'medium' }))).toEqual({ kind: 'level', difficulty: 'easy', direction: 'down' })
  })

  it('sends a weak Warm-Up set to the weakest core skill under it, never-practiced first', () => {
    const skills = getCoreSkillsFor('4.4H').map((s) => s.code)
    expect(skills.length).toBeGreaterThan(1)
    const [a, b] = skills
    const acc = (c: string) => (c === b ? 20 : 90)
    expect(nextStep(base({ score: 3, accuracyOf: acc }))).toEqual({ kind: 'core', code: b })
    const accWithUntried = (c: string) => (c === a ? null : c === b ? 20 : 90)
    expect(nextStep(base({ score: 3, accuracyOf: accWithUntried }))).toEqual({ kind: 'core', code: a })
  })

  it('a weak Warm-Up set on a standard with no core skills gets no suggestion', () => {
    const unpowered = strands.flatMap((s) => s.standards).find((st) => getCoreSkillsFor(st.code).length === 0)
    if (unpowered) expect(nextStep(base({ code: unpowered.code, score: 2 }))).toBeNull()
  })

  it('moves a strong core Warm-Up set to the core Workout, then out to a Grade 4 standard', () => {
    expect(nextStep(base({ code: '3.4F', score: 9 }))).toEqual({ kind: 'level', difficulty: 'medium', direction: 'up' })
    const step = nextStep(base({ code: '3.4F', difficulty: 'medium', score: 9 }))
    expect(step?.kind).toBe('apply')
    expect(getCoreSkill('3.4F')!.powers).toContain(step && 'code' in step ? step.code : '')
  })

  it('applies a core skill to what the class is on now first, then a readiness standard', () => {
    for (const skill of coreSkills) {
      const step = nextStep(base({ code: skill.code, difficulty: 'medium', score: 10 }))
      expect(step?.kind, skill.code).toBe('apply')
      const target = step && 'code' in step ? step.code : ''
      const nowCodes = skill.powers.filter((c) => getPacingStatus(c, today) === 'now')
      if (nowCodes.length) expect(target, skill.code).toBe(nowCodes[0])
      else if (skill.powers.some((c) => getStandardByCode(c)?.readiness)) expect(getStandardByCode(target)?.readiness, skill.code).toBe(true)
    }
  })

  it('a weak core Workout set drops to core Warm-Up; a weak core Warm-Up set gets nothing', () => {
    expect(nextStep(base({ code: '3.4F', difficulty: 'medium', score: 3 }))).toEqual({ kind: 'level', difficulty: 'easy', direction: 'down' })
    expect(nextStep(base({ code: '3.4F', difficulty: 'easy', score: 3 }))).toBeNull()
  })
})

describe('core skills have templates', () => {
  it('every core skill has a Warm-Up level for stretch reps', () => {
    for (const s of coreSkills) expect(getTemplatesForTeks(s.code, 'easy').length, s.code).toBeGreaterThan(0)
  })
})

// ---------------------------------------------------------------------------
// Stores (localStorage shim: the unit tests run in Node)
// ---------------------------------------------------------------------------

class MemoryStorage {
  private m = new Map<string, string>()
  getItem(k: string) { return this.m.get(k) ?? null }
  setItem(k: string, v: string) { this.m.set(k, v) }
  removeItem(k: string) { this.m.delete(k) }
  clear() { this.m.clear() }
}

describe('stores: stretch reps are recorded on their core skills', () => {
  beforeEach(() => {
    ;(globalThis as { localStorage?: unknown }).localStorage = new MemoryStorage()
  })

  it('recordSession keeps the PR as the whole set score; recordReps leaves the PR alone', async () => {
    const { recordSession, recordReps, getProgress, getAccuracy } = await import('../store/progress')
    recordSession('4.4F', 'easy', 7, 5, 8)
    recordReps('3.4F', 'easy', 3, 3)
    expect(getProgress('4.4F')).toMatchObject({ attempted: 7, correct: 5, bestStreak: 8 })
    expect(getProgress('4.4F')?.byDifficulty.easy).toEqual({ attempted: 7, correct: 5 })
    expect(getProgress('3.4F')).toMatchObject({ attempted: 3, correct: 3, bestStreak: 0 })
    expect(getAccuracy('4.4F')).toBe(71)
    recordReps('3.4F', 'easy', 0, 0)
    expect(getProgress('3.4F')?.attempted).toBe(3)
    // Default set score is `correct`, as before.
    recordSession('4.2A', 'easy', 10, 6)
    expect(getProgress('4.2A')?.bestStreak).toBe(6)
  })

  it('weak spots count each rep under its own code; legacy sessions count under the set code', async () => {
    const { saveSession } = await import('../store/sessions')
    const { getWeakSpots } = await import('../store/weakspots')
    // Legacy: no reps, mistakes keyed by the set's code.
    saveSession({
      teksCode: '4.2A', difficulty: 'easy', totalProblems: 10, correct: 7,
      mistakes: [1, 2, 3].map(() => ({ templateId: '4.2A', userAnswer: '1', correctAnswer: '2' })),
    })
    // New: 3 stretch reps (2 missed on 3.4F), 7 reps on 4.4F (1 missed).
    const reps = [
      { code: '3.4F', correct: false }, { code: '3.4F', correct: false }, { code: '3.4A', correct: true },
      ...Array.from({ length: 7 }, (_, i) => ({ code: '4.4F', correct: i !== 0 })),
    ]
    saveSession({
      teksCode: '4.4F', difficulty: 'easy', totalProblems: 10, correct: 7, reps,
      mistakes: reps.filter((r) => !r.correct).map((r) => ({ templateId: r.code, userAnswer: '1', correctAnswer: '2' })),
    })
    const spots = getWeakSpots()
    const by = Object.fromEntries(spots.map((s) => [s.teksCode, s]))
    expect(by['3.4F']).toMatchObject({ errorCount: 2, totalSeen: 2, errorRate: 1 })
    expect(by['4.2A']).toMatchObject({ errorCount: 3, totalSeen: 10 })
    expect(by['4.4F']).toMatchObject({ errorCount: 1, totalSeen: 7 })
    expect(by['3.4A']).toBeUndefined()
    expect(spots[0].teksCode).toBe('3.4F')
  })
})
