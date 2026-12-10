/**
 * Edge-case checks for the TEKS 4.4 / 4.5 templates beyond the generic harness:
 * multiple-choice integrity, coverage per difficulty, and answers that match the math.
 */
import { describe, it, expect } from 'vitest'
import { teks44Templates } from '../templates/strand-1/teks-4.4'
import { teks45Templates } from '../templates/strand-2/teks-4.5'
import { parseNumber } from '../templates/validator'

const all = [...teks44Templates, ...teks45Templates]
const RUNS = 150

describe('TEKS 4.4 / 4.5 coverage', () => {
  const codes = ['4.4A', '4.4B', '4.4C', '4.4D', '4.4E', '4.4F', '4.4G', '4.4H', '4.5A', '4.5B', '4.5C', '4.5D']
  const readiness = ['4.4A', '4.4H', '4.5A', '4.5B', '4.5D']
  for (const code of codes) {
    it(`${code} has templates at every difficulty`, () => {
      for (const d of ['easy', 'medium', 'hard'] as const) {
        const n = all.filter((t) => t.teksCode === code && t.difficulty === d).length
        expect(n, `${code} ${d}`).toBeGreaterThanOrEqual(readiness.includes(code) ? 2 : 1)
      }
    })
  }
})

describe('multiple-choice integrity', () => {
  for (const t of all.filter((x) => x.answerFormat === 'multiple-choice')) {
    it(t.id, () => {
      for (let i = 0; i < RUNS; i++) {
        const p = t.generate()
        expect(p.choices, t.id).toBeDefined()
        const choices = p.choices!
        expect(choices.length).toBeGreaterThanOrEqual(3)
        expect(new Set(choices.map((c) => c.replace(/\s+/g, '').toLowerCase())).size).toBe(choices.length)
        expect(choices.filter((c) => c === p.correctAnswer)).toHaveLength(1)
        for (const c of choices) expect(p.questionText).not.toContain(`) ${c}`)
      }
    })
  }
})

describe('answers are mathematically consistent', () => {
  const byId = (id: string) => all.find((t) => t.id === id)!

  it('4.4H remainder answers match the story numbers', () => {
    for (let i = 0; i < RUNS; i++) {
      const p = byId('4.4H-remainder-medium').generate()
      const [D, d] = (p.questionText.match(/\d[\d,]*/g) ?? []).map(parseNumber).filter((n) => n > 1)
      const big = Math.max(D, d)
      const small = Math.min(D, d)
      const ans = parseNumber(p.correctAnswer)
      expect([Math.floor(big / small), Math.ceil(big / small), big % small]).toContain(ans)
      expect(big % small).toBeGreaterThan(0)
    }
  })

  it('4.4G estimates are the choice closest to the exact value for compatible numbers', () => {
    for (let i = 0; i < RUNS; i++) {
      const p = byId('4.4G-compatible-hard').generate()
      const nums = (p.questionText.match(/\d[\d,]*/g) ?? []).map(parseNumber)
      const exact = nums[0] / nums[1]
      const dist = (s: string) => Math.abs(parseNumber(s) - exact)
      const best = [...p.choices!].sort((a, b) => dist(a) - dist(b))[0]
      expect(best).toBe(p.correctAnswer)
    }
  })

  it('4.5D same-area choice has exactly one option with the room area', () => {
    for (let i = 0; i < RUNS; i++) {
      const p = byId('4.5D-same-area-choice-hard').generate()
      const [P, w] = (p.questionText.match(/\d+/g) ?? []).map(Number)
      const area = (P / 2 - w) * w
      const matches = p.choices!.filter((c) => {
        const [x, y] = (c.match(/\d+/g) ?? []).map(Number)
        return x * y === area
      })
      expect(matches).toEqual([p.correctAnswer])
    }
  })
})
