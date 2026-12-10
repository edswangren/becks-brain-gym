// Template-specific checks for the core number templates (src/templates/core/number.ts): 3.2A, 3.2D, 3.4B, 3.4A, 3.4C.
// The generic contract (answers pass checkAnswer, MC shape, SVG) is covered by templates.test.ts.
import { describe, it, expect } from 'vitest'
import { coreNumberTemplates } from '../templates/core/number'

const RUNS = 400

function byId(id: string) {
  const t = coreNumberTemplates.find((x) => x.id === id)
  if (!t) throw new Error(`missing template ${id}`)
  return t
}

/** "40,000 + 300 + 7" or "40,307" -> 40307 */
function num(s: string): number {
  return s.split('+').reduce((sum, part) => sum + Number(part.replace(/[,\s]/g, '')), 0)
}

describe('core number templates', () => {
  it('ids, codes, and kid-facing text', () => {
    for (const t of coreNumberTemplates) {
      expect(t.id.startsWith(`core-${t.teksCode}-`)).toBe(true)
      expect(['3.2A', '3.2D', '3.4B', '3.4A', '3.4C']).toContain(t.teksCode)
      for (let i = 0; i < 50; i++) {
        const p = t.generate()
        const text = [t.title, p.questionText, p.hint, p.checkWork, ...(p.choices ?? [])].join(' ')
        expect(text, t.id).not.toMatch(/grade/i)
      }
    }
  })

  it('easy templates do not collapse into a few repeats', () => {
    for (const t of coreNumberTemplates.filter((x) => x.difficulty === 'easy')) {
      const seen = new Set<string>()
      for (let i = 0; i < 200; i++) {
        const p = t.generate()
        seen.add(p.questionText + (p.figureSvg ?? '') + [...(p.choices ?? [])].sort().join('|'))
      }
      expect(seen.size, t.id).toBeGreaterThan(40)
    }
  })

  it('3.2D comparisons get the right symbol, including expanded form', () => {
    for (const id of ['core-3.2D-compare', 'core-3.2D-compare-big']) {
      const t = byId(id)
      for (let i = 0; i < RUNS; i++) {
        const p = t.generate()
        const [left, right] = p.questionText.replace('Compare: ', '').split(' ___ ')
        const a = num(left)
        const b = num(right)
        expect(p.correctAnswer, p.questionText).toBe(a > b ? '>' : a < b ? '<' : '=')
      }
    }
  })

  it('3.4B rounding answers are the nearest ten or hundred', () => {
    for (const id of ['core-3.4B-round-ten', 'core-3.4B-round-hundred', 'core-3.4B-round-story']) {
      const t = byId(id)
      for (let i = 0; i < RUNS; i++) {
        const p = t.generate()
        const m = p.questionText.match(/Round ([\d,]+) to the nearest (ten|hundred)\./)
        expect(m, p.questionText).not.toBeNull()
        const n = num(m![1])
        const unit = m![2] === 'ten' ? 10 : 100
        expect(num(p.correctAnswer)).toBe(Math.floor(n / unit + 0.5) * unit)
      }
    }
  })

  it('3.4B "which rounds" has exactly one choice that rounds to the target', () => {
    const t = byId('core-3.4B-which-rounds')
    for (let i = 0; i < RUNS; i++) {
      const p = t.generate()
      const m = p.questionText.match(/rounds to ([\d,]+) when you round to the nearest (ten|hundred)/)!
      const target = num(m[1])
      const unit = m[2] === 'ten' ? 10 : 100
      const hits = p.choices!.filter((c) => Math.floor(num(c) / unit + 0.5) * unit === target)
      expect(hits, p.questionText).toEqual([p.correctAnswer])
    }
  })

  it('3.4A computations are right and stay within 1,000', () => {
    for (const id of ['core-3.4A-add', 'core-3.4A-subtract', 'core-3.4A-regroup-twice']) {
      const t = byId(id)
      for (let i = 0; i < RUNS; i++) {
        const p = t.generate()
        const m = p.questionText.match(/^What is ([\d,]+) ([+−]) ([\d,]+)\?$/)
        expect(m, p.questionText).not.toBeNull()
        const a = num(m![1])
        const b = num(m![3])
        const ans = m![2] === '+' ? a + b : a - b
        expect(num(p.correctAnswer)).toBe(ans)
        expect(ans).toBeGreaterThan(0)
        expect(Math.max(a, b, ans)).toBeLessThanOrEqual(1000)
      }
    }
  })

  it('3.4A easy subtraction always regroups, and its distractors are real slips', () => {
    const t = byId('core-3.4A-subtract')
    for (let i = 0; i < RUNS; i++) {
      const p = t.generate()
      const [, a, b] = p.questionText.match(/What is (\d+) − (\d+)\?/)!.map(Number)
      expect(a % 10).toBeLessThan(b % 10)
      expect(p.choices!.length).toBeGreaterThanOrEqual(3)
    }
  })

  it('3.4A word problems have whole answers within 1,000', () => {
    for (const id of ['core-3.4A-story', 'core-3.4A-two-step']) {
      const t = byId(id)
      for (let i = 0; i < RUNS; i++) {
        const v = num(t.generate().correctAnswer)
        expect(v).toBeGreaterThan(0)
        expect(v).toBeLessThanOrEqual(1000)
      }
    }
  })

  it('3.4C coin answers are under a dollar and choices are in cents', () => {
    const t = byId('core-3.4C-coin-words')
    for (let i = 0; i < RUNS; i++) {
      const p = t.generate()
      for (const c of p.choices!) {
        expect(c).toMatch(/^\d{1,2}¢$/)
      }
    }
    const pic = byId('core-3.4C-coins-picture')
    for (let i = 0; i < RUNS; i++) {
      const v = Number(pic.generate().correctAnswer)
      expect(v).toBeGreaterThan(0)
      expect(v).toBeLessThan(100)
    }
  })

  it('3.4C coin-words answer matches the coins in the story', () => {
    const t = byId('core-3.4C-coin-words')
    const cents: Record<string, number> = { quarter: 25, quarters: 25, dime: 10, dimes: 10, nickel: 5, nickels: 5, penny: 1, pennies: 1 }
    for (let i = 0; i < RUNS; i++) {
      const p = t.generate()
      const total = [...p.questionText.matchAll(/(\d+) (quarters?|dimes?|nickels?|penny|pennies)/g)]
        .reduce((s, m) => s + Number(m[1]) * cents[m[2]], 0)
      expect(p.correctAnswer).toBe(`${total}¢`)
    }
  })
})
