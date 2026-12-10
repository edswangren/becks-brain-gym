import type { Page } from '@playwright/test'
import {
  test,
  expect,
  go,
  answer,
  clearStorageOnLoad,
  noStretch,
  nextButton,
  expectNoHorizontalOverflow,
  TOTAL_REPS,
} from './fixtures'

test.beforeEach(async ({ page }) => {
  await clearStorageOnLoad(page)
  await noStretch(page)
  await page.clock.setFixedTime(new Date(2026, 11, 9, 10, 0, 0))
})

function nav(page: Page) {
  return page.getByRole('navigation', { name: 'Main' }).filter({ visible: true })
}

const totalLine = (page: Page) => page.getByText(/^\d+ of \d+ trophies$/)

async function playSet(page: Page, route: string, wrong: number[] = []) {
  await go(page, route)
  for (let rep = 1; rep <= TOTAL_REPS; rep++) {
    await answer(page, !wrong.includes(rep))
    await nextButton(page).click()
  }
  await expect(page.getByRole('heading', { name: 'Set complete!' })).toBeVisible()
}

test('an empty case shows every trophy as not yet, and no new dot', async ({ page }) => {
  await go(page, '/trophies')
  await expect(page.getByRole('heading', { name: 'Trophy Case', level: 1 })).toBeVisible()
  await expect(totalLine(page)).toHaveText(/^0 of \d+ trophies$/)
  await expect(page.getByText('New!')).toHaveCount(0)
  await expect(page.getByTestId('trophy-dot')).toHaveCount(0)
  await expect(page.getByRole('listitem').filter({ hasText: 'Day One' })).toContainText('not yet')
  await expectNoHorizontalOverflow(page, 'on empty trophy case')
})

test('a set unlocks trophies, lights the tab, and the case marks them seen', async ({ page }) => {
  // 4.4D is in Number Crunch. A clean 10/10 with no spots: Day One, Flawless, No Spotter Needed, bronze.
  await playSet(page, '/practice/4.4D?d=easy')
  const unlocked = page.locator('section').filter({ hasText: 'trophies unlocked!' })
  await expect(page.getByRole('heading', { name: '4 trophies unlocked!' })).toBeVisible()
  for (const name of ['Day One', 'Flawless', 'No Spotter Needed', /Bronze medal: Multiply/]) {
    await expect(unlocked.getByText(name)).toBeVisible()
  }
  await expectNoHorizontalOverflow(page, 'on finish screen with trophies')

  // Leaving the set lights the Trophies tab.
  await nav(page).getByRole('link', { name: 'Gym' }).click()
  await expect(nav(page).getByTestId('trophy-dot')).toBeVisible()
  await expect(nav(page).getByRole('link', { name: 'Trophies 4 new'})).toBeVisible()
  await expect(page.getByRole('link', { name: '🏆 4 trophies' })).toBeVisible()

  await page.getByRole('link', { name: '🏆 4 trophies' }).click()
  await expect(totalLine(page)).toHaveText(/^4 of \d+ trophies$/)
  await expect(page.getByTestId('trophy-dot')).toHaveCount(0)
  const dayOne = page.getByRole('listitem').filter({ hasText: 'Day One' })
  await expect(dayOne).toContainText('New!')
  await expect(dayOne).toContainText('earned')
  // The station with a new medal opens; the row links to the next level to win.
  const crunch = page.locator('details').filter({ hasText: 'Number Crunch' })
  await expect(crunch).toHaveAttribute('open', '')
  const row = crunch.getByRole('link', { name: /4\.4D/ })
  await expect(row).toContainText('Bronze: earned')
  await expect(row).toContainText('Silver: not yet')
  await expect(row).toHaveAttribute('href', '#/practice/4.4D?d=medium')
  await expect(page.locator('details').filter({ hasText: 'Pattern Press' })).not.toHaveAttribute('open', '')
  await expectNoHorizontalOverflow(page, 'on trophy case')

  // Seen now: a reload shows no New! tags and the dot stays off elsewhere.
  await page.reload()
  await expect(totalLine(page)).toHaveText(/^4 of \d+ trophies$/)
  await expect(page.getByText('New!')).toHaveCount(0)
  await nav(page).getByRole('link', { name: 'Gym' }).click()
  await expect(page.getByTestId('trophy-dot')).toHaveCount(0)

  // Another clean set on the same move adds nothing new, so no unlock block.
  await playSet(page, '/practice/4.4D?d=easy')
  await expect(page.getByRole('heading', { name: /unlocked!/ })).toHaveCount(0)
})

test('a low score still earns effort trophies but no medal', async ({ page }) => {
  await playSet(page, '/practice/4.2A?d=easy', [1, 2, 3, 4, 5])
  await expect(page.getByRole('heading', { name: 'Trophy unlocked!' })).toBeVisible()
  await expect(page.getByText('Day One')).toBeVisible()
  await expect(page.getByText(/medal/)).toHaveCount(0)
})

test('history from before the Trophy Case counts', async ({ page }) => {
  await page.addInitScript(() => {
    if (localStorage.getItem('bbg-sessions')) return
    const at = (d: number) => new Date(2026, 11, d, 12).toISOString()
    const s = (teksCode: string, difficulty: string, correct: number, d: number) =>
      ({ id: `${teksCode}-${d}`, date: at(d), teksCode, difficulty, totalProblems: 10, correct, mistakes: [] })
    localStorage.setItem('bbg-sessions', JSON.stringify({
      version: 1,
      sessions: [s('4.3D', 'easy', 4, 1), s('4.3D', 'easy', 9, 2), s('4.3D', 'medium', 8, 3), s('3.4F', 'easy', 8, 3)],
    }))
  })
  await go(page, '/')
  // Day One, Comeback Kid, Three-Day Week, bronze + silver on 4.3D, a core badge.
  await expect(page.getByRole('link', { name: '🏆 6 trophies' })).toBeVisible()
  await expect(nav(page).getByTestId('trophy-dot')).toBeVisible()
  await nav(page).getByRole('link', { name: /Trophies/ }).click()
  await expect(totalLine(page)).toHaveText(/^6 of \d+ trophies$/)
  await expect(page.getByRole('listitem').filter({ hasText: 'Comeback Kid' })).toContainText('earned')
  await expect(page.getByRole('listitem').filter({ hasText: 'Three-Day Week' })).toContainText('earned')
  const core = page.locator('details').filter({ hasText: 'Core Strength' })
  await expect(core).toHaveAttribute('open', '')
  await expect(core.getByRole('link', { name: /Core badge: earned/ })).toHaveCount(1)
  // Core skills never show a Grade 3 code.
  await expect(core).not.toContainText(/\b3\.\d/)
})

test('station shelves open and close from the keyboard', async ({ page, isMobile }) => {
  test.skip(isMobile, 'keyboard test is desktop only')
  await go(page, '/trophies')
  const press = page.locator('details').filter({ hasText: 'Pattern Press' })
  await expect(press).not.toHaveAttribute('open', '')
  await press.locator('summary').focus()
  await page.keyboard.press('Enter')
  await expect(press).toHaveAttribute('open', '')
  await expect(press.getByRole('link').first()).toBeVisible()
  await page.keyboard.press('Enter')
  await expect(press).not.toHaveAttribute('open', '')
})
