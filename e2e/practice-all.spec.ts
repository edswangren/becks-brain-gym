/**
 * Every TEKS standard x every difficulty: play a full 10-rep set, checking each rep renders cleanly
 * (no console errors, figures visible and within the viewport, no sideways scroll, answer UI present,
 * no leaked "undefined"/"NaN" text, the right answer is a choice and is accepted when typed).
 * Problems are random, so each run samples different templates; run it a few times for more coverage.
 */
import { strands } from '../src/data/teks-catalog'
import {
  test,
  expect,
  go,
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

const codes = strands.flatMap((s) => s.standards.map((st) => st.code))

for (const code of codes) {
  for (const d of DIFFICULTIES) {
    test(`${code} ${d}: full set renders cleanly`, async ({ page }) => {
      await go(page, `/practice/${code}?d=${d}`)
      await expect(page.getByRole('group', { name: 'How heavy?' }).getByRole('button', { pressed: true })).toHaveCount(1)

      for (let rep = 1; rep <= TOTAL_REPS; rep++) {
        const where = `(${code} ${d}, rep ${rep})`
        await expect(page.getByText(`Rep ${rep} of ${TOTAL_REPS}`)).toBeVisible()
        const p = await currentProblem(page)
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
          const hint = page.getByText('Dillo spots you:').locator('..')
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

      await expect(page.getByRole('heading', { name: 'Set complete!' })).toBeVisible()
    })
  }
}
