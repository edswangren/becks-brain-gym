import {
  test,
  expect,
  go,
  answer,
  answerBox,
  checkButton,
  choiceButtons,
  choiceTexts,
  clearStorageOnLoad,
  currentProblem,
  feedbackStatus,
  nextButton,
  repLabel,
  TOTAL_REPS,
} from './fixtures'

// 4.2C easy is all multiple choice (>, <, =); 4.4D easy is all typed whole numbers; 4.10B easy is all money.
const MC = '/practice/4.2C?d=easy'
const TYPED = '/practice/4.4D?d=easy'
const MONEY = '/practice/4.10B?d=easy'

test.beforeEach(async ({ page }) => {
  await clearStorageOnLoad(page)
})

test('multiple choice: wrong answer reveals the right choice, right answer celebrates', async ({ page }) => {
  await go(page, MC)
  await expect(repLabel(page)).toHaveText('Rep 1 of 10')
  await expect(checkButton(page)).toBeDisabled()

  const p = await answer(page, false)
  const texts = await choiceTexts(page)
  const right = texts.indexOf(p.answer)
  const fb = feedbackStatus(page)
  await expect(fb).toContainText('You said')
  await expect(fb).toContainText(`Answer: ${String.fromCharCode(65 + right)}) ${p.answer}`)
  // Buttons lock after Check; Check disappears.
  for (const b of await choiceButtons(page).all()) await expect(b).toBeDisabled()
  await expect(checkButton(page)).toHaveCount(0)

  await nextButton(page).click()
  await expect(repLabel(page)).toHaveText('Rep 2 of 10')
  await answer(page, true)
  await expect(feedbackStatus(page)).not.toContainText('You said')
  await expect(page.locator('ol li.bg-wrong')).toHaveCount(1)
  await expect(page.locator('ol li.bg-correct')).toHaveCount(1)
})

test('typed numeric: right and wrong answers', async ({ page }) => {
  await go(page, TYPED)
  const box = answerBox(page)
  await expect(box).toBeFocused()
  await expect(box).toHaveAttribute('inputmode', 'decimal')
  await expect(checkButton(page)).toBeDisabled()
  await box.fill('   ')
  await expect(checkButton(page)).toBeDisabled()

  await answer(page, true)
  await expect(feedbackStatus(page)).not.toContainText('You said')
  await nextButton(page).click()

  const p = await answer(page, false)
  await expect(feedbackStatus(page)).toContainText(`You said 987654. Answer: ${p.answer}`)
  // The input is gone once answered, so it cannot be resubmitted.
  await expect(answerBox(page)).toHaveCount(0)
})

test('typed answers ignore commas and spaces the way a kid writes them', async ({ page }) => {
  await go(page, TYPED)
  const p = await currentProblem(page)
  const withCommas = Number(p.answer.replace(/,/g, '')).toLocaleString('en-US')
  await answerBox(page).fill(` ${withCommas} `)
  await checkButton(page).click()
  await expect(feedbackStatus(page)).toBeVisible()
  await expect(feedbackStatus(page)).not.toContainText('You said')
})

test('money: typing the number without "$" is accepted, and wrong echoes "$"', async ({ page }) => {
  await go(page, MONEY)
  await expect(page.getByText('$', { exact: true })).toBeVisible()
  await answer(page, true)
  await expect(feedbackStatus(page)).not.toContainText('You said')
  await nextButton(page).click()
  await answer(page, false)
  await expect(feedbackStatus(page)).toContainText('You said $987654')
})

test('hint button reveals the spot and is recorded on the saved set', async ({ page }) => {
  await go(page, TYPED)
  const hintBtn = page.getByRole('button', { name: 'Need a spot?' })
  await expect(hintBtn).toBeVisible()
  await hintBtn.click()
  await expect(page.getByText('Dillo spots you:')).toBeVisible()
  await expect(hintBtn).toHaveCount(0)

  for (let rep = 1; rep <= TOTAL_REPS; rep++) {
    await answer(page, true)
    await nextButton(page).click()
    // The hint closes again on the next rep.
    if (rep < TOTAL_REPS) await expect(page.getByText('Dillo spots you:')).toHaveCount(0)
  }
  await expect(page.getByRole('heading', { name: 'Set complete!' })).toBeVisible()
  const hints = await page.evaluate(() => JSON.parse(localStorage.getItem('bbg-sessions')!).sessions[0].hintsUsed)
  expect(hints).toEqual([true, false, false, false, false, false, false, false, false, false])
})

test('keyboard: A-D picks a choice, Enter checks, Enter again goes to the next rep', async ({ page }) => {
  await go(page, MC)
  const p = await currentProblem(page)
  const texts = await choiceTexts(page)
  const right = texts.indexOf(p.answer)
  const letter = String.fromCharCode(65 + right)

  // A letter past the last choice does nothing.
  await page.keyboard.press(String.fromCharCode(65 + texts.length).toLowerCase())
  await expect(choiceButtons(page).and(page.locator('[aria-pressed="true"]'))).toHaveCount(0)
  await expect(checkButton(page)).toBeDisabled()

  await page.keyboard.press(letter.toLowerCase())
  await expect(choiceButtons(page).nth(right)).toHaveAttribute('aria-pressed', 'true')
  await page.keyboard.press('Enter')
  await expect(feedbackStatus(page)).toBeVisible()
  await expect(feedbackStatus(page)).not.toContainText('You said')
  await expect(nextButton(page)).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(repLabel(page)).toHaveText('Rep 2 of 10')
  // Exactly one rep was recorded (Enter did not double-submit).
  await expect(page.locator('ol li.bg-correct')).toHaveCount(1)
})

test('keyboard: Enter submits a typed answer', async ({ page }) => {
  await go(page, TYPED)
  const p = await currentProblem(page)
  await answerBox(page).pressSequentially(p.answer)
  await page.keyboard.press('Enter')
  await expect(feedbackStatus(page)).not.toContainText('You said')
  await page.keyboard.press('Enter')
  await expect(repLabel(page)).toHaveText('Rep 2 of 10')
  await expect(answerBox(page)).toBeFocused()
})

test('full 10-rep set to session complete, then another set', async ({ page }) => {
  await go(page, TYPED)
  for (let rep = 1; rep <= TOTAL_REPS; rep++) {
    await expect(repLabel(page)).toHaveText(`Rep ${rep} of 10`)
    await answer(page, rep % 2 === 0)
    await expect(nextButton(page)).toHaveText(rep === TOTAL_REPS ? 'Finish set' : 'Next rep')
    await nextButton(page).click()
  }
  await expect(page.getByRole('heading', { name: 'Set complete!' })).toBeVisible()
  await expect(page.getByText('5/10', { exact: true })).toBeVisible()
  await expect(page.getByText('New PR!')).toBeVisible()
  await expect(page.getByRole('link', { name: 'Print a worksheet' })).toHaveAttribute('href', '#/print/4.4D?d=easy')

  await page.getByRole('button', { name: 'Another set' }).click()
  await expect(repLabel(page)).toHaveText('Rep 1 of 10')
  await expect(page.locator('ol li.bg-correct, ol li.bg-wrong')).toHaveCount(0)
})

test('streak badge shows after 3 right in a row', async ({ page }) => {
  await go(page, TYPED)
  for (let i = 0; i < 3; i++) {
    await answer(page, true)
    await nextButton(page).click()
  }
  await expect(page.getByText('3 in a row. On fire!')).toBeVisible()
})

test('changing only the TEKS code in the URL starts a fresh set', async ({ page }) => {
  await go(page, TYPED)
  await answer(page, true)
  await nextButton(page).click()
  await answer(page, false)
  await nextButton(page).click()
  await expect(repLabel(page)).toHaveText('Rep 3 of 10')

  await page.evaluate(() => (location.hash = '#/practice/4.4F?d=easy'))
  await expect(page.getByRole('heading', { level: 1 })).toContainText('4.4F')
  await expect(repLabel(page)).toHaveText('Rep 1 of 10')
  await expect(page.locator('ol li.bg-correct, ol li.bg-wrong')).toHaveCount(0)

  // Finishing the new set records 4.4F only, with its own score.
  for (let rep = 1; rep <= TOTAL_REPS; rep++) {
    await answer(page, true)
    await nextButton(page).click()
  }
  await expect(page.getByText('10/10', { exact: true })).toBeVisible()
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('bbg-sessions')!).sessions)
  expect(saved).toHaveLength(1)
  expect(saved[0]).toMatchObject({ teksCode: '4.4F', difficulty: 'easy', correct: 10, mistakes: [] })
})

test('changing ?d= in the URL starts a fresh set at that level', async ({ page }) => {
  await go(page, TYPED)
  await answer(page, true)
  await nextButton(page).click()
  await page.evaluate(() => (location.hash = '#/practice/4.4D?d=hard'))
  await expect(page.getByRole('button', { name: 'Beast Mode' })).toHaveAttribute('aria-pressed', 'true')
  await expect(repLabel(page)).toHaveText('Rep 1 of 10')
})

test('difficulty buttons reset the set and survive a reload', async ({ page }) => {
  await go(page, TYPED)
  await answer(page, true)
  await nextButton(page).click()
  await page.getByRole('button', { name: 'Workout' }).click()
  await expect(page.getByRole('button', { name: 'Workout' })).toHaveAttribute('aria-pressed', 'true')
  await expect(repLabel(page)).toHaveText('Rep 1 of 10')
  await expect(page).toHaveURL(/#\/practice\/4\.4D\?d=medium$/)
  await page.reload()
  await expect(page.getByRole('button', { name: 'Workout' })).toHaveAttribute('aria-pressed', 'true')
  // Back goes to the station, not through each difficulty change.
  await page.getByRole('link', { name: 'Back to station' }).click()
  await expect(page).toHaveURL(/#\/strand\/1$/)
})

test('an unknown ?d= falls back to Warm-Up', async ({ page }) => {
  await go(page, '/practice/4.4D?d=extreme')
  await expect(page.getByRole('button', { name: 'Warm-Up' })).toHaveAttribute('aria-pressed', 'true')
  await expect(repLabel(page)).toHaveText('Rep 1 of 10')
})

test('after Next rep the new question starts in view (tall problems on a phone)', async ({ page }) => {
  // 4.9A medium has tall dot plots / stem-and-leaf figures and long choices.
  await go(page, '/practice/4.9A?d=medium')
  for (let rep = 1; rep <= 4; rep++) {
    await answer(page, false)
    await nextButton(page).click()
    await expect(repLabel(page)).toHaveText(`Rep ${rep + 1} of 10`)
    const top = await repLabel(page).evaluate((el) => el.getBoundingClientRect().top)
    expect(top, `rep ${rep + 1} label is on screen`).toBeGreaterThanOrEqual(0)
  }
})
