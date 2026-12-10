import { getSessions } from './sessions'

export interface WeakSpot {
  /** Same as teksCode; kept for older callers. */
  templateId: string
  /** A Grade 4 TEKS code or a core-skill code. */
  teksCode: string
  errorCount: number
  totalSeen: number
  errorRate: number
}

/**
 * Error rate per code across all sets. Sessions with `reps` count each rep under its own code, so a missed
 * stretch rep counts against its core skill, not the standard the set was on. Older sessions count every
 * rep under the set's code.
 */
export function getWeakSpots(limit = 10): WeakSpot[] {
  const tally = new Map<string, { errors: number; total: number }>()
  const add = (code: string, total: number, errors: number) => {
    const entry = tally.get(code) ?? { errors: 0, total: 0 }
    entry.total += total
    entry.errors += errors
    tally.set(code, entry)
  }

  for (const session of getSessions()) {
    if (session.reps?.length) {
      for (const rep of session.reps) add(rep.code, 1, rep.correct ? 0 : 1)
    } else {
      for (const mistake of session.mistakes) add(mistake.templateId || session.teksCode, 1, 1)
      add(session.teksCode, session.totalProblems - session.mistakes.length, 0)
    }
  }

  return [...tally.entries()]
    .map(([code, data]) => ({
      templateId: code,
      teksCode: code,
      errorCount: data.errors,
      totalSeen: data.total,
      errorRate: data.total > 0 ? data.errors / data.total : 0,
    }))
    .filter((w) => w.errorCount > 0)
    .sort((a, b) => b.errorRate - a.errorRate)
    .slice(0, limit)
}
