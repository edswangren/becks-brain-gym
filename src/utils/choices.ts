/** Helpers for showing multiple-choice answers (GeneratedProblem.choices) as lettered options. */

export const CHOICE_LETTERS = ['A', 'B', 'C', 'D', 'E'] as const

export function choiceLetter(index: number): string {
  return CHOICE_LETTERS[index] ?? String(index + 1)
}

/** True when the option text is just its own letter (e.g. "which point is it?" with points A-D). */
export function isLetterOnly(choice: string, index: number): boolean {
  return choice.trim().toUpperCase() === choiceLetter(index)
}

/**
 * How an answer reads next to its letter: "B) 3/4". Letter-only options read as just "B".
 * Falls back to the plain text when the answer is not one of the choices.
 */
export function choiceLabel(choices: readonly string[] | undefined, answer: string): string {
  if (!choices) return answer
  const i = choices.indexOf(answer)
  if (i < 0) return answer
  return isLetterOnly(answer, i) ? choiceLetter(i) : `${choiceLetter(i)}) ${answer}`
}

/** "A or B", "A, B, or C", "A, B, C, or D". */
export function lettersPhrase(count: number): string {
  const ls = Array.from({ length: count }, (_, i) => choiceLetter(i))
  if (ls.length <= 2) return ls.join(' or ')
  return `${ls.slice(0, -1).join(', ')}, or ${ls[ls.length - 1]}`
}
