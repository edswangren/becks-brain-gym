/** Extra checks for the 4.2 and 4.10 templates beyond the generic harness: coverage, option integrity, and answer math. */
import { describe, it, expect } from 'vitest'
import { teks42Templates } from '../templates/strand-1/teks-4.2'
import { teks410Templates } from '../templates/strand-5/teks-4.10'
import type { GeneratedProblem, ProblemTemplate } from '../templates/types'
import { wholeToWords } from '../utils/place-value'

const N = 400
const all = [...teks42Templates, ...teks410Templates]
const byId = (prefix: string) => all.filter((t) => t.id.startsWith(prefix))
const num = (s: string) => Number(s.replace(/[$,]/g, ''))

function options(p: GeneratedProblem): string[] {
  return p.choices ?? []
}

function correctOption(p: GeneratedProblem): string {
  return p.correctAnswer
}

function each(templates: ProblemTemplate[], fn: (p: GeneratedProblem, t: ProblemTemplate) => void) {
  for (const t of templates) for (let i = 0; i < N; i++) fn(t.generate(), t)
}

describe('4.2 / 4.10 coverage', () => {
  const codes = ['4.2A', '4.2B', '4.2C', '4.2D', '4.2E', '4.2F', '4.2G', '4.2H', '4.10A', '4.10B', '4.10C', '4.10D', '4.10E']
  for (const code of codes) {
    it(`${code} has every difficulty (readiness: 2+ each)`, () => {
      const min = code === '4.2B' || code === '4.2G' ? 2 : 1
      for (const d of ['easy', 'medium', 'hard']) {
        expect(all.filter((t) => t.teksCode === code && t.difficulty === d).length, `${code} ${d}`).toBeGreaterThanOrEqual(min)
      }
    })
  }
})

describe('multiple choice (tap buttons)', () => {
  const mcTemplates = all.filter((t) => t.answerFormat === 'multiple-choice')

  it('every 4.2 / 4.10 multiple-choice problem uses choices, with no options or typing instructions in the text', () => {
    each(mcTemplates, (p, t) => {
      const opts = options(p)
      expect(opts.length, t.id).toBeGreaterThanOrEqual(2)
      expect(new Set(opts).size, `${t.id}: ${opts.join(' | ')}`).toBe(opts.length)
      expect(opts.filter((o) => o === p.correctAnswer), t.id).toHaveLength(1)
      expect(p.questionText, t.id).not.toMatch(/\u2003|\bA\) |\bType\b/)
      expect(p.hint ?? '', t.id).not.toMatch(/Type the letter/)
      expect(p.acceptableAnswers, t.id).toBeUndefined()
    })
  })

  it('4-option questions use the correct position roughly evenly', () => {
    const counts = [0, 0, 0, 0]
    each(mcTemplates, (p) => {
      if (p.choices?.length === 4) counts[p.choices.indexOf(p.correctAnswer)]++
    })
    for (const c of counts) expect(c).toBeGreaterThan(500)
  })

  it('comparisons offer >, <, = and fixed/variable offers two buttons', () => {
    each([...byId('4.2C-compare'), ...byId('4.2F-compare')], (p) => {
      expect(p.choices).toEqual(['>', '<', '='])
    })
    each(byId('4.10A-fixed-or-variable'), (p) => {
      expect(p.choices).toEqual(['Fixed', 'Variable'])
      expect(p.questionText).not.toMatch(/Type/)
    })
  })
})

describe('answer math', () => {
  it('4.2B word form matches the standard-form answer', () => {
    each(byId('4.2B-words-to-standard'), (p) => {
      const words = p.questionText.replace(/^.*standard form: /, '').replace(/\.$/, '')
      expect(wholeToWords(num(p.correctAnswer))).toBe(words)
    })
  })

  it('4.2D only the correct option rounds to the given number', () => {
    each(byId('4.2D-which-rounds'), (p) => {
      const m = p.questionText.match(/nearest (\w+(?: \w+)?) is ([\d,]+)/)!
      const unit = { thousand: 1e3, 'ten thousand': 1e4, 'hundred thousand': 1e5 }[m[1]]!
      const R = num(m[2])
      const rounds = (n: number) => Math.floor(n / unit + 0.5) * unit === R
      const opts = options(p).map(num)
      expect(opts.filter(rounds), p.questionText).toEqual([num(correctOption(p))])
    })
  })

  it('4.2C / 4.2F greatest-least picks the extreme value', () => {
    each([...byId('4.2C-greatest-least'), ...byId('4.2F-greatest-least')], (p) => {
      const opts = options(p).map(num)
      const want = p.questionText.includes('greatest') ? Math.max(...opts) : Math.min(...opts)
      expect(num(correctOption(p))).toBe(want)
    })
  })

  it('4.2C / 4.2F order: exactly one option is sorted the asked way', () => {
    each([...byId('4.2C-order'), ...byId('4.2F-order')], (p) => {
      const desc = p.questionText.includes('greatest to least')
      const sorted = options(p).filter((o) => {
        const v = o.split(/; |, (?=\d)/).map(num)
        return v.every((x, i) => i === 0 || (desc ? v[i - 1] > x : v[i - 1] < x))
      })
      expect(sorted, p.questionText).toEqual([correctOption(p)])
    })
  })

  it('4.2E exactly one money option equals the target', () => {
    const value = (s: string) => {
      let c = 0
      for (const [, n, kind] of s.matchAll(/(\d+) (one-dollar bills?|quarters?|dimes?|pennies|penny)/g)) {
        c += Number(n) * (kind.startsWith('one-dollar') ? 100 : kind.startsWith('quarter') ? 25 : kind.startsWith('dime') ? 10 : 1)
      }
      return c
    }
    each(byId('4.2E-which-money'), (p) => {
      const target = Math.round(num(p.questionText.match(/\$([\d.]+)\?/)![1]) * 100)
      expect(options(p).filter((o) => value(o) === target)).toEqual([correctOption(p)])
    })
  })

  it('4.2G NOT-equal / equal options are consistent', () => {
    const val = (s: string) => (s.includes('/') ? Number(s.split('/')[0]) / Number(s.split('/')[1]) : Number(s))
    each(byId('4.2G-equivalent'), (p) => {
      const notQ = p.questionText.match(/NOT equal to ([\d.]+)/)
      if (notQ) {
        const v = Number(notQ[1])
        expect(options(p).filter((o) => Math.abs(val(o) - v) > 1e-9)).toEqual([correctOption(p)])
      } else {
        const [, w, n] = p.questionText.match(/equal to (\d+) (\d+)\/100/)!
        const v = Number(w) + Number(n) / 100
        expect(options(p).filter((o) => Math.abs(val(o) - v) < 1e-9)).toEqual([correctOption(p)])
      }
    })
  })

  it('4.10D exactly one budget plan follows every rule', () => {
    each(byId('4.10D-budget-plan'), (p) => {
      const total = num(p.questionText.match(/gets \$(\d+)/)![1])
      const minShare = num(p.questionText.match(/share at least \$(\d+)/)![1])
      const ok = options(p).filter((o) => {
        const [spend, save, share] = [...o.matchAll(/\$(\d+)/g)].map((m) => Number(m[1]))
        return spend >= 0 && spend + save + share === total && save * 2 >= total && share >= minShare
      })
      expect(ok, p.questionText).toEqual([correctOption(p)])
    })
  })

  it('4.10B profit is positive', () => {
    each(byId('4.10B'), (p) => expect(num(p.correctAnswer)).toBeGreaterThan(0))
  })

  it('4.10D allowance spend is positive', () => {
    each(byId('4.10D-allowance'), (p) => expect(num(p.correctAnswer)).toBeGreaterThan(0))
  })
})
