/** Phone only (playwright.config.ts): primary controls are at least 44x44 CSS px (WCAG 2.5.5 / Apple HIG). */
import type { Locator, Page } from '@playwright/test'
import { test, expect, go, answer, clearStorageOnLoad, noStretch, nextButton, settle, TOTAL_REPS } from './fixtures'

const MIN = 44

test.beforeEach(async ({ page }) => {
  await clearStorageOnLoad(page)
  await noStretch(page)
})

async function expectTappable(targets: Locator, what: string) {
  // .all() does not wait, so wait for the page (practice/print load lazily) before collecting targets.
  await expect(targets.first(), `${what}: found some`).toBeVisible()
  await settle(targets.page()) // pop-in animations scale elements down while they run
  const all = await targets.all()
  for (const t of all) {
    if (!(await t.isVisible())) continue
    const box = (await t.boundingBox())!
    const name = (await t.getAttribute('aria-label')) ?? (await t.innerText()).replace(/\s+/g, ' ').slice(0, 40)
    expect(box.height, `${what} "${name}" height`).toBeGreaterThanOrEqual(MIN - 0.5)
    expect(box.width, `${what} "${name}" width`).toBeGreaterThanOrEqual(MIN - 0.5)
  }
}

function nav(page: Page) {
  return page.getByRole('navigation', { name: 'Main' }).filter({ visible: true }).getByRole('link')
}

test('landing', async ({ page }) => {
  await page.clock.setFixedTime(new Date(2026, 11, 9, 10, 0, 0))
  await go(page, '/')
  await expectTappable(page.locator('main a'), 'landing link')
  await expectTappable(page.locator('main button'), 'landing button')
  await expectTappable(nav(page), 'tab bar link')
  await expectTappable(page.getByRole('link', { name: "Beck's Brain Gym home" }), 'home link')
})

test('strand page', async ({ page }) => {
  await go(page, '/strand/1')
  await expectTappable(page.locator('main a'), 'strand link')
})

test('practice: multiple choice, hint, difficulty, feedback', async ({ page }) => {
  await go(page, '/practice/4.6A?d=easy')
  await expectTappable(page.getByRole('group', { name: 'Answer choices' }).getByRole('button'), 'choice')
  await expectTappable(page.getByRole('group', { name: 'How heavy?' }).getByRole('button'), 'difficulty')
  await expectTappable(page.getByRole('button', { name: 'Check' }), 'check')
  await expectTappable(page.getByRole('link', { name: 'Back to station' }), 'back')
  await expectTappable(page.getByRole('button', { name: 'Need a spot?' }), 'hint')
  await answer(page, true)
  await expectTappable(nextButton(page), 'next')
})

test('practice: tiny choices (>, <, =)', async ({ page }) => {
  await go(page, '/practice/4.2C?d=easy')
  await expectTappable(page.getByRole('group', { name: 'Answer choices' }).getByRole('button'), 'tiny choice')
})

test('practice: typed answer, session complete, workout log, and spot me', async ({ page }) => {
  await go(page, '/practice/4.4D?d=easy')
  await expectTappable(page.getByRole('textbox', { name: 'Your answer' }), 'answer box')
  await expectTappable(page.getByRole('button', { name: 'Check' }), 'check')
  // Miss a few so Spot Me has entries.
  for (let rep = 1; rep <= TOTAL_REPS; rep++) {
    await answer(page, rep > 5)
    await nextButton(page).click()
  }
  await expect(page.getByRole('heading', { name: 'Set complete!' })).toBeVisible()
  await expectTappable(page.locator('main a, main button'), 'complete control')
  await go(page, '/history')
  await expectTappable(page.locator('main a'), 'log link')
  await go(page, '/weak-spots')
  await expectTappable(page.locator('main a'), 'spot link')
  await go(page, '/trophies')
  await expectTappable(page.locator('main summary'), 'trophy shelf')
  // Open every shelf (clicking would fight the fixed tab bar at the bottom edge; this test only measures).
  await page.locator('main details').evaluateAll((els) => els.forEach((d) => d.setAttribute('open', '')))
  await expectTappable(page.locator('main a'), 'trophy row')
})
