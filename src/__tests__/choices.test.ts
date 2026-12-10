import { describe, it, expect } from 'vitest'
import { choiceLabel, isLetterOnly, lettersPhrase } from '../utils/choices'

describe('choice labels', () => {
  it('labels an answer with its letter', () => {
    expect(choiceLabel(['1/4', '3/4', '2/4'], '3/4')).toBe('B) 3/4')
    expect(choiceLabel(['>', '<', '='], '=')).toBe('C) =')
  })

  it('letter-only options read as just the letter', () => {
    expect(isLetterOnly('C', 2)).toBe(true)
    expect(isLetterOnly('C', 0)).toBe(false)
    expect(choiceLabel(['A', 'B', 'C', 'D'], 'C')).toBe('C')
  })

  it('falls back to plain text without choices or for unknown answers', () => {
    expect(choiceLabel(undefined, '42')).toBe('42')
    expect(choiceLabel(['x', 'y'], 'z')).toBe('z')
  })

  it('lettersPhrase', () => {
    expect(lettersPhrase(2)).toBe('A or B')
    expect(lettersPhrase(3)).toBe('A, B, or C')
    expect(lettersPhrase(4)).toBe('A, B, C, or D')
  })
})
