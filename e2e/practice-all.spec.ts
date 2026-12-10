/**
 * Every template, once, on a phone: each rep renders cleanly (no console errors, figures visible and
 * within the viewport, no sideways scroll, answer UI present, no leaked "undefined"/"NaN" text, the
 * right answer is a choice and is accepted). The e2e build deals templates round-robin (see
 * generateProblems), so the first N reps of a set are that level's N templates. Values stay random.
 * Content checks across many generations live in src/__tests__/templates.test.ts; this is the
 * rendering pass. Runs on one phone project only (playwright.config.ts).
 */
import { strands } from '../src/data/teks-catalog'
import { getTemplatesForTeks } from '../src/templates/registry'
import { coreSkills } from '../src/data/core-skills'
import {
  test,
  expect,
  go,
  noStretch,
  answer,
  answerBox,
  choiceGroup,
  choiceTexts,
  currentProblem,
  expectFiguresFit,
  expectNoHorizontalOverflow,
  feedbackStatus,
  isMultipleChoice,
  nextButton,
  BROKEN_TEXT,
  TOTAL_REPS,
} from './fixtures'

const DIFFICULTIES = ['easy', 'medium', 'hard'] as const

/**
 * Known template-content issues (owned by the content reviewer, not this suite): template id -> note.
 * A rep from a listed template is annotated instead of failing. Remove entries once fixed.
 */
const KNOWN_TEMPLATE_ISSUES: Record<string, string> = {}

/** Grade 4 standards plus core skills (Grade 3 foundations). */
// Stretch reps (core reps opening a Warm-Up set) are covered by core.spec; here rep N is template N.
test.beforeEach(async ({ page }) => {
  await noStretch(page)
})

const codes = [...strands.flatMap((s) => s.standards.map((st) => st.code)), ...coreSkills.map((s) => s.code)]

for (const code of codes) {
  for (const d of DIFFICULTIES) {
    const ids = getTemplatesForTeks(code, d).map((t) => t.id)
    if (ids.length === 0) continue // core skills have no Beast Mode
    test(`${code} ${d}: every template renders cleanly`, async ({ page }) => {
      await go(page, `/practice/${code}?d=${d}`)
      await expect(page.getByRole('group', { name: 'How heavy?' }).getByRole('button', { pressed: true })).toHaveCount(1)

      for (let rep = 1; rep <= ids.length; rep++) {
        const where = `(${code} ${d}, rep ${rep})`
        await expect(page.getByText(`Rep ${rep} of ${TOTAL_REPS}`)).toBeVisible()
        const p = await currentProblem(page)
        expect(p.templateId, `round-robin order ${where}`).toBe(ids[rep - 1])
        const known = KNOWN_TEMPLATE_ISSUES[p.templateId]
        const ctx = `${where} template ${p.templateId}`

        // Question
        const card = page.locator('main .rounded-3xl').first()
        const question = (await card.innerText()).trim()
        expect(question.length, `question text ${ctx}`).toBeGreaterThan(3)

        // Answer UI
        const mc = await isMultipleChoice(page)
        if (mc) {
          const texts = await choiceTexts(page)
          expect(texts.length, `at least 2 choices ${ctx}`).toBeGreaterThanOrEqual(2)
          expect(new Set(texts).size, `choices unique ${ctx}: ${JSON.stringify(texts)}`).toBe(texts.length)
          if (!known) {
            expect(texts, `correct answer among choices ${ctx}`).toContain(p.answer)
            for (const t of texts) expect(t, `choice text ${ctx}`).not.toMatch(BROKEN_TEXT)
          }
          await expect(choiceGroup(page).getByRole('button').first()).toBeVisible()
        } else {
          await expect(answerBox(page), ctx).toBeVisible()
          expect(p.format, ctx).not.toBe('multiple-choice')
        }
        if (!known) {
          expect(question, `question text ${ctx}`).not.toMatch(BROKEN_TEXT)
          expect(p.answer.trim(), `answer present ${ctx}`).not.toBe('')
        }

        // Open the hint (when the rep has one) so its text is checked too.
        const hintBtn = page.getByRole('button', { name: 'Need a spot?' })
        if (await hintBtn.count()) {
          await hintBtn.click()
          const hint = page.getByText('Volt spots you:').locator('..')
          await expect(hint).toBeVisible()
          if (!known) expect(await hint.innerText(), `hint text ${ctx}`).not.toMatch(BROKEN_TEXT)
        }

        await expectFiguresFit(page, ctx)
        await expectNoHorizontalOverflow(page, ctx)

        // Answer correctly via the test hook: the app must agree with its own answer key.
        if (known) {
          test.info().annotations.push({ type: 'known-template-issue', description: `${p.templateId}: ${known}` })
          await answer(page, false)
        } else {
          await answer(page, true)
          await expect(feedbackStatus(page), `own answer accepted ${ctx} answer=${JSON.stringify(p.answer)}`).not.toContainText(
            'You said',
          )
        }
        const banner = page.locator('main .anim-pop-in').filter({ has: nextButton(page) })
        if (!known) expect(await banner.innerText(), `feedback / how-it-works text ${ctx}`).not.toMatch(BROKEN_TEXT)
        await expectNoHorizontalOverflow(page, `${ctx} after feedback`)
        await nextButton(page).click()
      }
    })
  }
}
