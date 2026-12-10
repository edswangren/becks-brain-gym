/**
 * Core Strength (Grade 3 foundations): the station, stretch reps at the start of Warm-Up sets, the
 * end-of-set "Next move" ladder, readiness badges, and the class-now "Build your base" pills.
 * Kept independent of specific pacing dates: it only checks that the pills match the card's own module.
 */
import { coreSkills } from '../src/data/core-skills'
import { test, expect, go, answer, clearStorageOnLoad, currentProblem, expectNoHorizontalOverflow, nextButton, TOTAL_REPS } from './fixtures'
import type { Page } from '@playwright/test'

test.beforeEach(async ({ page }) => {
  await clearStorageOnLoad(page)
})

async function playSet(page: Page, route: string, right: (rep: number) => boolean) {
  await go(page, route)
  for (let rep = 1; rep <= TOTAL_REPS; rep++) {
    await answer(page, right(rep))
    await nextButton(page).click()
  }
  await expect(page.getByRole('heading', { name: 'Set complete!' })).toBeVisible()
}

test('landing links to Core Strength, which lists every core skill', async ({ page }) => {
  await go(page, '/')
  await page.getByRole('link', { name: /Core Strength/ }).click()
  await expect(page).toHaveURL(/#\/core$/)
  await expect(page.getByRole('heading', { name: 'Core Strength' })).toBeVisible()
  const rows = page.locator('main li a[href^="#/practice/3."]')
  await expect(rows).toHaveCount(coreSkills.length)
  await expectNoHorizontalOverflow(page, 'on core station')

  await page.locator('a[href="#/practice/3.4F"]').click()
  // Core skills show a "Core" chip, not a Grade 3 code, and offer two levels.
  const heading = page.getByRole('heading', { level: 1 })
  await expect(heading).toContainText('Core')
  await expect(heading).not.toContainText('3.4F')
  await expect(page.getByRole('group', { name: 'How heavy?' }).getByRole('button')).toHaveCount(2)
  await expect(page.getByText('Stretch', { exact: true })).toHaveCount(0)
})

test('a first Warm-Up set opens with 3 stretch reps; Workout has none', async ({ page }) => {
  await go(page, '/practice/4.4H?d=easy')
  for (let rep = 1; rep <= 4; rep++) {
    await expect(page.getByText(`Rep ${rep} of ${TOTAL_REPS}`)).toBeVisible()
    const p = await currentProblem(page)
    if (rep <= 3) {
      expect(p.templateId, `rep ${rep}`).toMatch(/^core-3\./)
      await expect(page.getByText('Stretch', { exact: true })).toBeVisible()
    } else {
      expect(p.templateId, `rep ${rep}`).not.toMatch(/^core-/)
      await expect(page.getByText('Stretch', { exact: true })).toHaveCount(0)
    }
    await answer(page, true)
    await nextButton(page).click()
  }

  await go(page, '/practice/4.4H?d=medium')
  expect((await currentProblem(page)).templateId).not.toMatch(/^core-/)
  await expect(page.getByText('Stretch', { exact: true })).toHaveCount(0)
})

test('a strong Warm-Up set needs fewer stretch reps next time', async ({ page }) => {
  await playSet(page, '/practice/4.4D?d=easy', () => true)
  await page.getByRole('button', { name: 'Another set' }).click()
  expect((await currentProblem(page)).templateId).toMatch(/^core-/)
  await answer(page, true)
  await nextButton(page).click()
  // 7 of 7 on 4.4D's own reps: one stretch rep only.
  expect((await currentProblem(page)).templateId).not.toMatch(/^core-/)
})

test('next move: a strong Warm-Up set steps up, a weak one goes to a core skill', async ({ page }) => {
  await playSet(page, '/practice/4.4D?d=easy', () => true)
  const up = page.getByRole('link', { name: /Step up to Workout/ })
  await expect(up).toHaveAttribute('href', '#/practice/4.4D?d=medium')
  await expectNoHorizontalOverflow(page, 'on next move')

  // Same URL as the finished set: leave first so the practice page mounts a fresh set.
  await go(page, '/')
  await playSet(page, '/practice/4.4D?d=easy', () => false)
  const core = page.getByRole('link', { name: /Core move:/ })
  await expect(core).toHaveAttribute('href', /#\/practice\/3\.4[FG]$/)
  await core.click()
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Core')
})

test('next move: a strong core Workout set points to a Grade 4 move it powers', async ({ page }) => {
  await playSet(page, '/practice/3.4F?d=medium', () => true)
  const apply = page.getByRole('link', { name: /Use it:/ })
  const powers = coreSkills.find((s) => s.code === '3.4F')!.powers
  const href = await apply.getAttribute('href')
  expect(powers.map((c) => `#/practice/${c}`)).toContain(href)
})

test('readiness standards wear a Big lift badge', async ({ page }) => {
  await go(page, '/strand/1')
  await expect(page.locator('a[href="#/practice/4.2B"]')).toContainText('Big lift')
  await expect(page.locator('a[href="#/practice/4.2A"]')).not.toContainText('Big lift')
})

test('class-now card offers core moves that power its module', async ({ page }) => {
  await page.clock.setFixedTime(new Date(2026, 11, 9, 10, 0, 0))
  await go(page, '/')
  const pills = page.locator('section[aria-labelledby="class-now-title"] a[href^="#/practice/3."]')
  const n = await pills.count()
  expect(n).toBeGreaterThan(0)
  expect(n).toBeLessThanOrEqual(3)
  await expectNoHorizontalOverflow(page, 'class-now card with core pills')
})
