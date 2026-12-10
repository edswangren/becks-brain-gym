/** Accessibility smoke: no serious or critical axe violations (WCAG 2.x A/AA) on the main pages. */
import AxeBuilder from '@axe-core/playwright'
import type { Page } from '@playwright/test'
import { test, expect, go, answer, clearStorageOnLoad, noStretch, nextButton, settle, TOTAL_REPS } from './fixtures'

async function expectNoSeriousViolations(page: Page, label: string) {
  // Mid-animation elements are semi-transparent, which reads as low contrast.
  await settle(page)
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze()
  const bad = results.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical')
  const summary = bad.map((v) => `${v.id} (${v.impact}): ${v.help}\n  ${v.nodes.map((n) => n.target.join(' ')).slice(0, 5).join('\n  ')}`)
  expect(summary, `axe violations on ${label}`).toEqual([])
}

test.beforeEach(async ({ page }) => {
  await clearStorageOnLoad(page)
  await noStretch(page)
  await page.clock.setFixedTime(new Date(2026, 11, 9, 10, 0, 0))
})

test('landing', async ({ page }) => {
  await go(page, '/')
  await expect(page.getByRole('heading', { name: 'Pick a station' })).toBeVisible()
  await expectNoSeriousViolations(page, 'landing')
})

for (const id of [1, 2, 3, 4, 5]) {
  test(`strand ${id}`, async ({ page }) => {
    await go(page, `/strand/${id}`)
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    await expectNoSeriousViolations(page, `strand ${id}`)
  })
}

test('practice: multiple choice, with hint, then feedback', async ({ page }) => {
  await go(page, '/practice/4.6C?d=easy')
  await expect(page.getByText('Rep 1 of 10')).toBeVisible()
  await expectNoSeriousViolations(page, 'practice MC')
  await page.getByRole('button', { name: 'Need a spot?' }).click()
  await page.getByRole('group', { name: 'Answer choices' }).getByRole('button').first().click()
  await expectNoSeriousViolations(page, 'practice MC selected + hint')
  await answer(page, false)
  await expectNoSeriousViolations(page, 'practice MC wrong feedback')
})

test('practice: tiny choices', async ({ page }) => {
  await go(page, '/practice/4.2C?d=easy')
  await expect(page.getByText('Rep 1 of 10')).toBeVisible()
  await expectNoSeriousViolations(page, 'practice tiny MC')
  await answer(page, true)
  await expectNoSeriousViolations(page, 'practice tiny MC right feedback')
})

test('practice: typed with figure, feedback, and session complete', async ({ page }) => {
  await go(page, '/practice/4.9B?d=easy')
  await expect(page.getByText('Rep 1 of 10')).toBeVisible()
  await expectNoSeriousViolations(page, 'practice typed')
  for (let rep = 1; rep <= TOTAL_REPS; rep++) {
    await answer(page, rep !== 2)
    if (rep === 2) await expectNoSeriousViolations(page, 'practice typed wrong feedback')
    await nextButton(page).click()
  }
  await expect(page.getByRole('heading', { name: 'Set complete!' })).toBeVisible()
  await expectNoSeriousViolations(page, 'session complete')

  await go(page, '/history')
  await expectNoSeriousViolations(page, 'workout log')
  await go(page, '/weak-spots')
  await expectNoSeriousViolations(page, 'spot me')
  await go(page, '/trophies')
  await expect(page.getByText('New!').first()).toBeVisible()
  await expectNoSeriousViolations(page, 'trophy case with new trophies')
})

test('print worksheet', async ({ page }) => {
  await go(page, '/print/4.3D?d=easy')
  await expect(page.getByRole('heading', { name: 'Answer Key' })).toBeVisible()
  await expectNoSeriousViolations(page, 'print')
})

test('empty states', async ({ page }) => {
  await go(page, '/history')
  await expectNoSeriousViolations(page, 'empty log')
  await go(page, '/weak-spots')
  await expectNoSeriousViolations(page, 'empty spot me')
  await go(page, '/trophies')
  await expectNoSeriousViolations(page, 'empty trophy case')
})
