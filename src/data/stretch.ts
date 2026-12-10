/**
 * Stretch reps: a Warm-Up set on a Grade 4 standard opens with a few reps from the core skills
 * (src/data/core-skills.ts) that power it, then moves on to the standard itself. The weaker Beck's
 * Warm-Up record on that standard, the more stretch reps; core skills he misses most come up most.
 *
 * Pure functions: callers pass in the stats and lookups (the store and registry), which keeps them testable.
 */
import type { Difficulty } from '../templates/types'
import { getCoreSkillsFor, isCoreCode } from './core-skills'

export interface RepStats {
  attempted: number
  correct: number
}

export const MAX_STRETCH_REPS = 3

/** Stretch reps in a Warm-Up set, from Beck's Warm-Up record on the standard: 3 when new or under 60%, 2 under 80%, else 1. */
export function stretchCount(easy?: RepStats): number {
  if (!easy || easy.attempted === 0) return MAX_STRETCH_REPS
  const acc = easy.correct / easy.attempted
  return acc < 0.6 ? 3 : acc < 0.8 ? 2 : 1
}

export interface StretchDeps {
  /** Beck's Warm-Up stats on the Grade 4 standard. */
  easyStats?: RepStats
  /** Accuracy 0–100 on a core skill, or null if never practiced. */
  accuracyOf: (code: string) => number | null
  /** Whether a core skill has Warm-Up templates. */
  hasEasy: (code: string) => boolean
  random?: () => number
}

/** Weight for drawing a core skill: 3 at 0% accuracy down to 1 at 100%; never practiced counts as 2. */
export function stretchWeight(accuracy: number | null): number {
  return accuracy === null ? 2 : 1 + (100 - accuracy) / 50
}

/**
 * Core skill codes for this set's stretch reps, in rep order. Empty unless it's a Warm-Up set on a
 * Grade 4 standard that has core skills with templates. Skills are drawn by weight without replacement,
 * cycling if the set needs more reps than there are skills.
 */
export function planStretch(code: string, difficulty: Difficulty, deps: StretchDeps): string[] {
  if (difficulty !== 'easy' || isCoreCode(code)) return []
  const random = deps.random ?? Math.random
  const pool = getCoreSkillsFor(code).map((s) => s.code).filter(deps.hasEasy)
  if (pool.length === 0) return []

  const order: string[] = []
  const left = [...pool]
  while (left.length > 0) {
    const weights = left.map((c) => stretchWeight(deps.accuracyOf(c)))
    let r = random() * weights.reduce((a, b) => a + b, 0)
    let i = 0
    while (i < left.length - 1 && r >= weights[i]) r -= weights[i++]
    order.push(left.splice(i, 1)[0])
  }

  const n = stretchCount(deps.easyStats)
  return Array.from({ length: n }, (_, i) => order[i % order.length])
}
