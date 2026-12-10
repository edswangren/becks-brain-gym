/**
 * The "next move" suggested after a set: up or down a level, back to a core skill, or on to the
 * Grade 4 standard a core skill powers. The ladder is core Warm-Up → core Workout → Grade 4 Warm-Up →
 * Workout → Beast Mode. Pure: callers pass the lookups.
 */
import type { Difficulty } from '../templates/types'
import { getCoreSkill, getCoreSkillsFor, isCoreCode } from './core-skills'
import { getStandardByCode } from './teks-catalog'
import { getPacingStatus } from './pacing'

export type NextStep =
  | { kind: 'level'; difficulty: Difficulty; direction: 'up' | 'down' }
  | { kind: 'core'; code: string }
  | { kind: 'apply'; code: string }

export interface NextStepArgs {
  code: string
  difficulty: Difficulty
  score: number
  total: number
  today: Date
  hasLevel: (code: string, difficulty: Difficulty) => boolean
  /** Accuracy 0–100, or null if never practiced. */
  accuracyOf: (code: string) => number | null
}

const UP: Partial<Record<Difficulty, Difficulty>> = { easy: 'medium', medium: 'hard' }
const DOWN: Partial<Record<Difficulty, Difficulty>> = { medium: 'easy', hard: 'medium' }

/** 8+ of 10 moves up; 5 or fewer moves down (or, from Warm-Up, back to the weakest core skill). */
export function nextStep({ code, difficulty, score, total, today, hasLevel, accuracyOf }: NextStepArgs): NextStep | null {
  const strong = score >= total * 0.8
  const weak = score <= total * 0.5
  const isCore = isCoreCode(code)

  if (strong) {
    const up = UP[difficulty]
    const canGoUp = !!up && hasLevel(code, up)
    // A core skill is strong enough once Beck owns its Workout level (or it has none): go use it.
    if (isCore && (difficulty !== 'easy' || !canGoUp)) {
      const target = bestPowered(code, today, hasLevel)
      return target ? { kind: 'apply', code: target } : null
    }
    return canGoUp ? { kind: 'level', difficulty: up!, direction: 'up' } : null
  }

  if (weak) {
    const down = DOWN[difficulty]
    if (down && hasLevel(code, down)) return { kind: 'level', difficulty: down, direction: 'down' }
    if (difficulty === 'easy' && !isCore) {
      const core = weakestCore(code, hasLevel, accuracyOf)
      return core ? { kind: 'core', code: core } : null
    }
  }
  return null
}

/** Sort rank: in class now, then readiness standards, then coming up next, then the rest. */
function rank(code: string, today: Date): number {
  const status = getPacingStatus(code, today)
  if (status === 'now') return 0
  if (getStandardByCode(code)?.readiness) return 1
  return status === 'next' ? 2 : 3
}

/** The Grade 4 standard a core skill powers that is most worth doing now. */
function bestPowered(coreCode: string, today: Date, hasLevel: NextStepArgs['hasLevel']): string | null {
  const powers = (getCoreSkill(coreCode)?.powers ?? []).filter((c) => hasLevel(c, 'easy'))
  // sort is stable, so ties keep the catalog order.
  return [...powers].sort((a, b) => rank(a, today) - rank(b, today))[0] ?? null
}

/** The core skill behind a Grade 4 standard with the lowest accuracy; never-practiced ones come first. */
export function weakestCore(code: string, hasLevel: NextStepArgs['hasLevel'], accuracyOf: NextStepArgs['accuracyOf']): string | null {
  const skills = getCoreSkillsFor(code).map((s) => s.code).filter((c) => hasLevel(c, 'easy'))
  const key = (c: string) => accuracyOf(c) ?? -1
  return [...skills].sort((a, b) => key(a) - key(b))[0] ?? null
}
