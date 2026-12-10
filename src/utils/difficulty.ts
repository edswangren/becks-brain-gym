import type { Difficulty } from '../templates/types'

export const DIFFICULTIES: readonly Difficulty[] = ['easy', 'medium', 'hard']

/** Read a `?d=` value; anything missing or unknown falls back to 'easy'. */
export function parseDifficulty(value: string | null | undefined): Difficulty {
  return DIFFICULTIES.includes(value as Difficulty) ? (value as Difficulty) : 'easy'
}
