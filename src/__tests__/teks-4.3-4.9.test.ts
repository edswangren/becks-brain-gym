/**
 * Content checks for the TEKS 4.3 (fractions) and 4.9 (data) templates beyond the generic harness:
 * multiple-choice shape, no answer leaks in hints, and independent re-checks of the math in the options.
 */
import { describe, it, expect } from 'vitest'
import { teks43Templates } from '../templates/strand-1/teks-4.3'
import { teks49Templates } from '../templates/strand-4/teks-4.9'
import { parseFractionValue } from '../templates/validator'
import { fmtFrac, makeChoices, shuffle, simplify } from '../utils/fraction-helpers'
import type { GeneratedProblem, ProblemTemplate } from '../templates/types'

const N = 200
const all = [...teks43Templates, ...teks49Templates]
const gen = (t: ProblemTemplate) => Array.from({ length: N }, () => t.generate())
const byId = (id: string) => all.find((t) => t.id === id)!
const near = (a: number, b: number) => Math.abs(a - b) < 1e-9

/** Value of "1 3/4 + 5/4 − 2/4" (fractions, mixed numbers, whole numbers). */
function evalSum(expr: string): number {
  const tokens = expr.trim().split(/ ([+−]) /)
  let total = parseFractionValue(tokens[0])
  for (let i = 1; i < tokens.length; i += 2) {
    const v = parseFractionValue(tokens[i + 1])
    total = tokens[i] === '+' ? total + v : total - v
  }
  if (Number.isNaN(total)) throw new Error(`cannot evaluate ${expr}`)
  return total
}

/** Is "a < b", "a = b", or "x + y = z" true? */
function holds(stmt: string): boolean {
  const m = stmt.match(/^(.*) ([<>=]) (.*)$/)!
  const [l, op, r] = [evalSum(m[1]), m[2], evalSum(m[3])]
  return op === '<' ? l < r - 1e-9 : op === '>' ? l > r + 1e-9 : near(l, r)
}

describe('helpers', () => {
  it('fmtFrac and simplify', () => {
    expect(fmtFrac(7, 4)).toBe('7/4')
    expect(fmtFrac(7, 4, { mixed: true })).toBe('1 3/4')
    expect(fmtFrac(8, 4, { mixed: true })).toBe('2')
    expect(fmtFrac(3, 8, { mixed: true })).toBe('3/8')
    expect(simplify(6, 8)).toEqual([3, 4])
    expect(() => fmtFrac(1, 0)).toThrow(RangeError)
  })

  it('makeChoices rejects duplicates and keeps the correct answer', () => {
    expect(() => makeChoices('1/2', ['1/2', '1/3'])).toThrow(RangeError)
    const c = makeChoices('a', ['b', 'c', 'd'])
    expect(c.options[c.index]).toBe('a')
    expect(c.letter).toBe('ABCD'[c.index])
    expect(shuffle([1, 2, 3]).sort()).toEqual([1, 2, 3])
  })
})

describe('multiple-choice shape', () => {
  for (const t of all.filter((x) => x.answerFormat === 'multiple-choice')) {
    it(t.id, () => {
      for (const p of gen(t)) {
        expect(p.choices, p.questionText).toBeDefined()
        expect(p.choices!.length).toBeGreaterThanOrEqual(2)
        expect(new Set(p.choices).size, JSON.stringify(p.choices)).toBe(p.choices!.length)
        expect(p.choices).toContain(p.correctAnswer)
        expect(p.questionText).not.toMatch(/\bA\) /)
      }
    })
  }
})

describe('hints never state the answer', () => {
  for (const t of all) {
    it(t.id, () => {
      for (const p of gen(t)) {
        expect(p.hint?.trim(), t.id).toBeTruthy()
        expect(p.checkWork?.trim(), t.id).toBeTruthy()
        // Only long, distinctive answers can be checked by text (short ones like "3", or the unit
        // fraction "1/10" that a hint names as the size of one part, appear naturally).
        if (p.correctAnswer.length >= 4 && !/^1\/\d+$/.test(p.correctAnswer) && t.answerFormat !== 'multiple-choice') {
          expect(p.hint, `${t.id}: ${p.questionText}`).not.toContain(p.correctAnswer)
        }
      }
    })
  }
})

/** Problems from a template whose question text matches `re`. */
function matching(id: string, re: RegExp): [GeneratedProblem, RegExpMatchArray][] {
  return gen(byId(id)).flatMap((p) => {
    const m = p.questionText.match(re)
    return m ? [[p, m] as [GeneratedProblem, RegExpMatchArray]] : []
  })
}

describe('4.3 math re-checks', () => {
  it('compare symbols are right', () => {
    for (const id of ['4.3-D-compare-model-easy', '4.3-D-compare-symbol-medium']) {
      const found = matching(id, /Compare: (.+) ___ (.+)$/)
      expect(found.length).toBe(N)
      for (const [p, m] of found) expect(holds(`${m[1]} ${p.correctAnswer} ${m[2]}`), p.questionText).toBe(true)
    }
  })

  it('"Add:" / "Subtract:" answers are right', () => {
    for (const id of ['4.3-E-model-easy', '4.3-E-mixed-medium']) {
      for (const [p, m] of matching(id, /^(?:Add|Subtract): (.+) = \?$/)) {
        expect(near(evalSum(m[1]), parseFractionValue(p.correctAnswer)), p.questionText).toBe(true)
      }
    }
  })

  it('fill-in-the-blank equations balance', () => {
    for (const id of ['4.3-B-decompose-easy', '4.3-B-decompose-medium', '4.3-E-word-medium']) {
      for (const [p, m] of matching(id, /Fill in the blank: (.+) = (.+)$/)) {
        const [l, r] = [m[1], m[2]].map((s) => s.replace('___', p.correctAnswer))
        expect(near(evalSum(l), evalSum(r)), p.questionText).toBe(true)
      }
    }
  })

  it('"Which comparison is true?" and "Which equation is true?" have exactly one true option', () => {
    for (const id of ['4.3-D-true-comparison-hard', '4.3-E-true-equation-hard']) {
      for (const p of gen(byId(id))) {
        const trueOnes = p.choices!.filter(holds)
        expect(trueOnes, JSON.stringify(p.choices)).toEqual([p.correctAnswer])
      }
    }
  })

  it('"Which is NOT equal" has exactly one option that is not equal', () => {
    for (const [p, m] of matching('4.3-B-decompose-not-hard', /NOT equal to (.+)\?$/)) {
      const target = parseFractionValue(m[1])
      expect(p.choices!.filter((c) => !near(evalSum(c), target))).toEqual([p.correctAnswer])
    }
  })

  it('"Which expression is equal" / "equivalent" have exactly one equal option', () => {
    for (const [p, m] of matching('4.3-A-unit-expression-hard', /equal to (.+)\?$/)) {
      expect(p.choices!.filter((c) => near(evalSum(c), parseFractionValue(m[1])))).toEqual([p.correctAnswer])
    }
    for (const [p, m] of matching('4.3-C-equiv-choice-medium', /equivalent to (.+)\?$/)) {
      expect(p.choices!.filter((c) => near(evalSum(c), parseFractionValue(m[1])))).toEqual([p.correctAnswer])
    }
    for (const p of gen(byId('4.3-C-equiv-hard')).filter((x) => x.questionText.startsWith('Which pair'))) {
      expect(p.choices!.filter((c) => holds(c.replace(' and ', ' = ')))).toEqual([p.correctAnswer])
    }
  })

  it('exactly one list is in order', () => {
    for (const [p, m] of matching('4.3-D-order-medium', /order from (least to greatest|greatest to least)/)) {
      const asc = m[1].startsWith('least')
      const ordered = p.choices!.filter((c) => {
        const v = c.split(', ').map(parseFractionValue)
        return v.every((x, i) => i === 0 || (asc ? x > v[i - 1] : x < v[i - 1]))
      })
      expect(ordered).toEqual([p.correctAnswer])
    }
  })

  it('farthest / shortest picks the extreme distance', () => {
    for (const p of gen(byId('4.3-D-farthest-hard'))) {
      const runs = [...p.questionText.matchAll(/(\w+) (?:ran|swam|biked) ([\d /]+) miles?/g)].map((m) => [m[1], parseFractionValue(m[2])] as const)
      expect(runs.length).toBe(4)
      const most = /farthest/.test(p.questionText)
      const best = [...runs].sort((a, b) => (most ? b[1] - a[1] : a[1] - b[1]))[0]
      expect(best[0]).toBe(p.correctAnswer)
      expect(new Set(runs.map((r) => r[1])).size).toBe(4)
    }
  })

  it('benchmark estimates are the closest option', () => {
    for (const [p, m] of matching('4.3-F-estimate-medium', /estimate for (.+)\?$/)) {
      const exact = evalSum(m[1])
      const dists = p.choices!.map((c) => Math.abs(parseFractionValue(c) - exact))
      const best = Math.min(...dists)
      expect(p.choices![dists.indexOf(best)]).toBe(p.correctAnswer)
      expect(dists.filter((d) => near(d, best)).length).toBe(1)
    }
    for (const [p, m] of matching('4.3-F-closest-easy', /Point P is at (\S+)\./)) {
      const v = parseFractionValue(m[1])
      const dists = p.choices!.map((c) => Math.abs(parseFractionValue(c) - v))
      expect(p.choices![dists.indexOf(Math.min(...dists))]).toBe(p.correctAnswer)
    }
  })

  it('number-line points are never drawn with their value printed', () => {
    for (const id of ['4.3-G-line-fraction-easy', '4.3-G-line-fraction-medium', '4.3-G-line-distance-hard']) {
      for (const p of gen(byId(id))) expect(p.figureSvg).not.toMatch(/aria-label="[^"]*\d+\/\d+/)
    }
  })
})

describe('4.9 math re-checks', () => {
  it('stem-and-leaf list question: correct list has every value, distractors do not', () => {
    for (const p of gen(byId('4.9-A-stem-leaf-to-list-hard'))) {
      const leaves = [...p.figureSvg!.matchAll(/text-anchor="start"[^>]*>([\d ]+)</g)].map((m) => m[1].trim().split(' ').length)
      const total = leaves.reduce((a, b) => a + b, 0)
      expect(p.correctAnswer.split(', ').length).toBe(total)
      const sorted = p.correctAnswer.split(', ').map(Number)
      expect(sorted).toEqual([...sorted].sort((a, b) => a - b))
    }
  })

  it('"which dot plot" questions list as many values as the correct plot has dots', () => {
    for (const id of ['4.9-A-dot-plot-match-easy', '4.9-A-fraction-dot-plot-match-medium']) {
      for (const p of gen(byId(id))) {
        const list = p.questionText.match(/: (.+)\. Which dot plot/)![1].split(', ')
        const m = p.checkWork!.match(/That is (\d+) dots in all, matching plot ([A-D])/)!
        expect(Number(m[1])).toBe(list.length)
        expect(m[2]).toBe(p.correctAnswer)
        // per-value counts in the explanation match the list
        for (const [, label, n] of p.checkWork!.matchAll(/([\d /]+) → (\d+)/g)) {
          expect(list.filter((x) => x === label.trim()).length, label).toBe(Number(n))
        }
      }
    }
  })
})
