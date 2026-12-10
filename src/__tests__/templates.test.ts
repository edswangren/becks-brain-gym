/**
 * Generic template harness. Runs automatically over every template registered in src/templates/registry.ts;
 * content agents never need to edit this file. Add template-specific edge-case tests in separate files.
 */
import { describe, it, expect } from 'vitest'
import { getAllTemplates, getAllTeksCodes, getTemplatesForTeks } from '../templates/registry'
import { checkAnswer, parseFractionValue, parseMoney } from '../templates/validator'
import { strands, getStrandForCode } from '../data/teks-catalog'
import { coreSkills, getCoreSkill, CORE_STRAND_ID } from '../data/core-skills'
import type { AnswerFormat, Difficulty } from '../templates/types'
import { assertValidFigureSvg } from './helpers/xml'

const GENERATIONS_PER_TEMPLATE = 50
const DIFFICULTIES: Difficulty[] = ['easy', 'medium', 'hard']
const FORMATS: AnswerFormat[] = ['integer', 'decimal', 'fraction', 'expression', 'coordinate', 'inequality', 'multiple-choice', 'money']
const BAD_TEXT = /\b(NaN|undefined|Infinity|null)\b|\[object Object\]/

/** Numeric value of a choice like "3/4", "1 1/2", "0.50", "$3.50", "45°", or "12 inches"; NaN when it isn't a plain number. */
function choiceValue(choice: string): number {
  const unit = / (?:(?:square|sq\.?) )?(?:in|inch(?:es)?|ft|feet|foot|yd|yards?|mi|miles?|mm|cm|m|km|meters?|centimeters?|millimeters?|kilometers?|mg|g|kg|grams?|kilograms?|milligrams?|mL|L|liters?|milliliters?|lb|pounds?|oz|ounces?|cups?|pints?|quarts?|gallons?|minutes?|hours?|seconds?|days?|weeks?|years?|units?)\.?$/i
  const s = choice.trim().replace(/°$/, '').replace(unit, '')
  return s.startsWith('$') ? parseMoney(s) : parseFractionValue(s)
}

describe('Catalog', () => {
  it('has the five Grade 4 strands', () => {
    expect(strands.map((s) => s.id)).toEqual([1, 2, 3, 4, 5])
    expect(strands.flatMap((s) => s.teks)).toEqual(['4.2', '4.3', '4.4', '4.5', '4.6', '4.7', '4.8', '4.9', '4.10'])
  })

  it('standard codes are unique and belong to their strand TEKS (e.g. 4.2A in the strand with 4.2)', () => {
    const seen = new Set<string>()
    for (const s of strands) {
      for (const st of s.standards) {
        expect(seen.has(st.code), `duplicate code ${st.code}`).toBe(false)
        seen.add(st.code)
        const base = st.code.match(/^(\d+\.\d+)[A-Z]?$/)?.[1]
        expect(!!base && s.teks.includes(base), `${st.code} not in strand ${s.id} (${s.teks.join(', ')})`).toBe(true)
        expect(st.title.trim()).not.toBe('')
      }
    }
  })
})

describe('Core skills catalog', () => {
  const grade4 = new Set(strands.flatMap((s) => s.standards.map((st) => st.code)))

  it('codes are unique Grade 3 codes and every skill powers real Grade 4 codes', () => {
    const codes = coreSkills.map((s) => s.code)
    expect(new Set(codes).size).toBe(codes.length)
    for (const s of coreSkills) {
      expect(s.code).toMatch(/^3\.\d+[A-Z]$/)
      expect(s.title.trim()).not.toBe('')
      expect(s.powers.length, `${s.code} powers nothing`).toBeGreaterThan(0)
      for (const c of s.powers) expect(grade4.has(c), `${s.code} powers unknown code ${c}`).toBe(true)
    }
  })

  for (const s of coreSkills) {
    it(`${s.code}: has easy and medium templates`, () => {
      expect(getTemplatesForTeks(s.code, 'easy').length).toBeGreaterThanOrEqual(2)
      expect(getTemplatesForTeks(s.code, 'medium').length).toBeGreaterThanOrEqual(1)
    })
  }
})

describe('Template registry', () => {
  const all = getAllTemplates()

  it('template ids are unique', () => {
    const ids = all.map((t) => t.id)
    expect(new Set(ids).size).toBe(ids.length)
  })

  it('reports coverage', () => {
    const codes = getAllTeksCodes()
    const catalogCodes = strands.flatMap((s) => s.standards.map((st) => st.code))
    const missing = catalogCodes.filter((c) => !codes.includes(c))
    console.log(`Templates: ${all.length}; TEKS codes with templates: ${codes.length}/${catalogCodes.length}` +
      (missing.length ? `; missing: ${missing.join(', ')}` : ''))
    expect(all.length).toBeGreaterThanOrEqual(0)
  })

  for (const t of all) {
    it(`${t.id}: metadata matches catalog`, () => {
      expect(t.id.trim()).not.toBe('')
      expect(t.title.trim()).not.toBe('')
      expect(DIFFICULTIES).toContain(t.difficulty)
      expect(FORMATS).toContain(t.answerFormat)
      if (getCoreSkill(t.teksCode)) {
        expect(t.strand, `core skill ${t.teksCode} uses CORE_STRAND_ID`).toBe(CORE_STRAND_ID)
        expect(t.difficulty, 'core skills have easy and medium levels only').not.toBe('hard')
        return
      }
      const strand = getStrandForCode(t.teksCode)
      expect(strand, `teksCode ${t.teksCode} is not in src/data/teks-catalog.ts or src/data/core-skills.ts`).toBeDefined()
      expect(t.strand).toBe(strand!.id)
    })
  }

  for (const code of getAllTeksCodes()) {
    it(`${code}: has at least one easy template (default practice level)`, () => {
      expect(getTemplatesForTeks(code, 'easy').length).toBeGreaterThan(0)
    })
  }
})

describe(`Template smoke test: every template generates ${GENERATIONS_PER_TEMPLATE} valid problems`, () => {
  it('harness runs (no-op until templates exist)', () => {
    expect(Array.isArray(getAllTemplates())).toBe(true)
  })

  for (const template of getAllTemplates()) {
    it(template.id, () => {
      for (let i = 0; i < GENERATIONS_PER_TEMPLATE; i++) {
        const p = template.generate()
        const ctx = `${template.id} #${i}: ${JSON.stringify({ q: p.questionText, a: p.correctAnswer })}`

        expect(typeof p.questionText, ctx).toBe('string')
        expect(p.questionText.trim(), ctx).not.toBe('')
        expect(typeof p.correctAnswer, ctx).toBe('string')
        expect(p.correctAnswer.trim(), ctx).not.toBe('')
        expect(p.answerFormat, ctx).toBe(template.answerFormat)

        const texts = [p.questionText, p.questionLatex, p.correctAnswer, p.hint, p.checkWork, p.checkWorkLatex, ...(p.acceptableAnswers ?? [])]
        for (const s of texts) {
          if (s !== undefined) expect(s, ctx).not.toMatch(BAD_TEXT)
        }

        expect(checkAnswer(p.correctAnswer, p.correctAnswer, p.answerFormat, p.acceptableAnswers), `self-check ${ctx}`).toBe(true)
        expect(checkAnswer(`  ${p.correctAnswer}  `, p.correctAnswer, p.answerFormat, p.acceptableAnswers), `padded ${ctx}`).toBe(true)
        for (const alt of p.acceptableAnswers ?? []) {
          expect(checkAnswer(alt, p.correctAnswer, p.answerFormat, p.acceptableAnswers), `alt "${alt}" ${ctx}`).toBe(true)
        }

        // Multiple choice renders as tap buttons: 2-5 unique options, exactly one of them the answer.
        if (p.answerFormat === 'multiple-choice') {
          expect(Array.isArray(p.choices), `multiple-choice needs choices ${ctx}`).toBe(true)
          const choices = p.choices!
          expect(choices.length, `2-5 choices ${ctx}`).toBeGreaterThanOrEqual(2)
          expect(choices.length, `2-5 choices ${ctx}`).toBeLessThanOrEqual(5)
          for (const c of choices) {
            expect(typeof c, ctx).toBe('string')
            expect(c.trim(), `empty choice ${ctx}`).not.toBe('')
            expect(c, ctx).not.toMatch(BAD_TEXT)
          }
          expect(new Set(choices).size, `duplicate choices ${JSON.stringify(choices)} ${ctx}`).toBe(choices.length)
          const squashed = choices.map((c) => c.replace(/\s+/g, '').toLowerCase())
          expect(new Set(squashed).size, `choices differ only by case/spaces ${JSON.stringify(choices)} ${ctx}`).toBe(choices.length)
          // A distractor worth the same as the answer ("0.5" vs "5/10", "$3.50" vs "$3.5") would be a second right answer.
          const answerValue = choiceValue(p.correctAnswer)
          if (Number.isFinite(answerValue)) {
            for (const c of choices) {
              if (c !== p.correctAnswer) expect(choiceValue(c), `"${c}" has the same value as the answer ${ctx}`).not.toBeCloseTo(answerValue, 9)
            }
          }
          expect(choices.filter((c) => c === p.correctAnswer).length, `correctAnswer in choices exactly once ${JSON.stringify(choices)} ${ctx}`).toBe(1)
          for (const c of choices) {
            if (c !== p.correctAnswer) {
              expect(checkAnswer(c, p.correctAnswer, p.answerFormat, p.acceptableAnswers), `wrong choice "${c}" accepted ${ctx}`).toBe(false)
            }
          }
        }

        expect(p.hint?.trim(), `hint ${ctx}`).toBeTruthy()
        expect(p.checkWork?.trim(), `checkWork ${ctx}`).toBeTruthy()

        if (p.figureSvg !== undefined) {
          expect(() => assertValidFigureSvg(p.figureSvg!), ctx).not.toThrow()
          expect(p.figureSvg, `figure text ${ctx}`).not.toMatch(/\b(NaN|undefined|Infinity)\b|\[object/)
          expect(p.figureSvg, `figures must not use <title> (browsers show it as a tooltip) ${ctx}`).not.toMatch(/<title[\s>]/)
        }
      }
    })
  }
})
