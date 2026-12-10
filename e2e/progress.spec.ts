import {
  test,
  expect,
  go,
  answer,
  clearStorageOnLoad,
  expectNoHorizontalOverflow,
  nextButton,
  TOTAL_REPS,
} from './fixtures'
import type { Page } from '@playwright/test'

test.beforeEach(async ({ page }) => {
  await clearStorageOnLoad(page)
})

/** Play a set, getting the reps in `wrong` (1-based) wrong. */
async function playSet(page: Page, route: string, wrong: number[]) {
  await go(page, route)
  for (let rep = 1; rep <= TOTAL_REPS; rep++) {
    await answer(page, !wrong.includes(rep))
    await nextButton(page).click()
  }
  await expect(page.getByRole('heading', { name: 'Set complete!' })).toBeVisible()
}

test('workout log, spot me, landing, and station badges populate after a set and survive reload', async ({ page }) => {
  // A first Warm-Up set opens with 3 stretch reps on 4.4D's core skills (3.4F, 3.4G): reps 1-3 count toward
  // those, reps 4-10 toward 4.4D. Missing 1-4 is 3 core misses and 1 of 7 on 4.4D; the set score is still 6/10.
  await playSet(page, '/practice/4.4D?d=easy', [1, 2, 3, 4])
  await expect(page.getByText('6/10', { exact: true })).toBeVisible()
  await expectNoHorizontalOverflow(page, 'on session complete')

  const nav = page.getByRole('navigation', { name: 'Main' }).filter({ visible: true })
  await nav.getByRole('link', { name: /^(Workout )?Log$/ }).click()
  const row = page.getByRole('row').filter({ hasText: '4.4D' })
  await expect(row).toHaveCount(1)
  await expect(row).toContainText('Multiply')
  await expect(row).toContainText('6/10')
  await expect(row).toContainText('Warm-Up')
  await expectNoHorizontalOverflow(page, 'on workout log')

  await nav.getByRole('link', { name: 'Spot Me' }).click()
  const spot = page.getByRole('listitem').filter({ hasText: '4.4D' })
  await expect(spot).toContainText('Missed 1 of 7')
  await expect(spot.getByRole('link', { name: 'Practice' })).toHaveAttribute('href', '#/practice/4.4D')
  await expect(spot.getByRole('link', { name: /^Core move:/ })).toHaveAttribute('href', /#\/practice\/3\.4[FG]$/)
  // The missed stretch reps show up as core skills, which link straight to their practice.
  const coreSpots = page.getByRole('listitem').filter({ hasText: 'Core' }).filter({ hasNotText: '4.4D' })
  await expect(coreSpots.first()).toBeVisible()
  await expect(coreSpots.first().getByRole('link', { name: 'Practice' })).toHaveAttribute('href', /#\/practice\/3\.4[FG]$/)
  await expectNoHorizontalOverflow(page, 'on spot me')

  await page.reload()
  await expect(page.getByRole('listitem').filter({ hasText: '4.4D' })).toContainText('Missed 1 of 7')

  await nav.getByRole('link', { name: 'Gym' }).click()
  await expect(page.getByText('1 workout done')).toBeVisible()
  await expect(page.getByText(/1-day streak/)).toBeVisible()
  const keepGoing = page.getByRole('link', { name: /Keep going: Multiply/ })
  await expect(keepGoing).toHaveAttribute('href', '#/practice/4.4D?d=easy')
  await expect(page.getByText('1 of 23 moves practiced')).toBeVisible()

  await go(page, '/strand/1')
  await expect(page.locator('a[href="#/practice/4.4D"]')).toContainText('86%')

  // A second, better set: the log lists newest first and the PR updates.
  await playSet(page, '/practice/4.4D?d=easy', [])
  await expect(page.getByText('New PR!')).toBeVisible()
  await go(page, '/history')
  await expect(page.getByRole('row').filter({ hasText: '4.4D' }).first()).toContainText('10/10')
  await expect(page.getByRole('row').filter({ hasText: '4.4D' })).toHaveCount(2)
})

test('a set below the PR shows the PR instead of a new one', async ({ page }) => {
  await playSet(page, '/practice/4.4D?d=easy', [])
  await page.getByRole('button', { name: 'Another set' }).click()
  for (let rep = 1; rep <= TOTAL_REPS; rep++) {
    await answer(page, rep > 3)
    await nextButton(page).click()
  }
  await expect(page.getByText('7/10', { exact: true })).toBeVisible()
  await expect(page.getByText('New PR!')).toHaveCount(0)
  await expect(page.getByText('Your PR here: 10/10')).toBeVisible()
})

test('corrupt storage does not crash the app', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('bbg-sessions', '{not json')
    localStorage.setItem('bbg-progress', 'null')
  })
  await go(page, '/')
  await expect(page.getByRole('heading', { name: 'Pick a station' })).toBeVisible()
  await go(page, '/history')
  await expect(page.getByText('No workouts yet.')).toBeVisible()
  await go(page, '/weak-spots')
  await expect(page.getByText('Nothing to spot yet!')).toBeVisible()
  await go(page, '/strand/1')
  await expect(page.locator('main li')).toHaveCount(23)
})

test.describe('print worksheet', () => {
  test('multiple-choice worksheet lists choices and a lettered answer key', async ({ page }) => {
    await page.addInitScript(() => {
      window.print = () => document.body.setAttribute('data-printed', '1')
    })
    await go(page, '/print/4.2C?d=medium')
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('TEKS 4.2C: Compare big numbers')
    await expect(page.getByText("Beck's Brain Gym, Workout, 20 problems")).toBeVisible()
    const problems = page.locator('.space-y-6 > div')
    await expect(problems).toHaveCount(20)
    for (const p of await problems.all()) {
      expect(await p.locator('ol li').count()).toBeGreaterThanOrEqual(2)
    }
    await expect(page.getByRole('heading', { name: 'Answer Key' })).toBeVisible()
    await expectNoHorizontalOverflow(page, 'on print')
    const key = page.locator('h2:has-text("Answer Key") + div > div')
    await expect(key).toHaveCount(20)
    for (const k of await key.all()) await expect(k).toHaveText(/^\d+\.[A-E](\) .+)?$/)

    await page.getByRole('button', { name: 'Print' }).click()
    await expect(page.locator('body')).toHaveAttribute('data-printed', '1')
    await page.getByRole('link', { name: 'Back to practice' }).click()
    await expect(page).toHaveURL(/#\/practice\/4\.2C\?d=medium$/)
    await expect(page.getByRole('button', { name: 'Workout' })).toHaveAttribute('aria-pressed', 'true')
  })

  test('typed worksheet has answer space and a plain answer key', async ({ page }) => {
    await go(page, '/print/4.4D?d=hard&n=5')
    await expect(page.locator('.space-y-6 > div')).toHaveCount(5)
    await expect(page.getByText('5 problems')).toBeVisible()
    const key = page.locator('h2:has-text("Answer Key") + div > div')
    await expect(key).toHaveCount(5)
    for (const k of await key.all()) await expect(k).toHaveText(/^\d+\.[\d,]+$/)
  })

  test('bad ?n= and ?d= fall back to defaults', async ({ page }) => {
    await go(page, '/print/4.4D?d=nope&n=abc')
    await expect(page.getByText("Beck's Brain Gym, Warm-Up, 20 problems")).toBeVisible()
    await expect(page.locator('.space-y-6 > div')).toHaveCount(20)
    await go(page, '/print/4.4D?n=100000')
    await expect(page.getByText('50 problems')).toBeVisible()
  })

  test('figures on the worksheet fit the page', async ({ page }) => {
    await go(page, '/print/4.9A?d=easy')
    await expect(page.locator('.space-y-6 > div')).toHaveCount(20)
    const figs = page.locator('.problem-figure svg')
    const vw = page.viewportSize()!.width
    for (const f of await figs.all()) {
      const box = (await f.boundingBox())!
      expect(box.x + box.width).toBeLessThanOrEqual(vw + 0.5)
    }
    const sw = await page.evaluate(() => document.documentElement.scrollWidth)
    expect(sw).toBeLessThanOrEqual(vw)
  })

  test('unknown code shows a message', async ({ page }) => {
    await go(page, '/print/9.9Z')
    await expect(page.getByText('No problems for 9.9Z yet.')).toBeVisible()
  })
})
