import { strands } from '../src/data/teks-catalog'
import { test, expect, go, clearStorageOnLoad, expectNoHorizontalOverflow } from './fixtures'

test.beforeEach(async ({ page }) => {
  await clearStorageOnLoad(page)
})

test('landing renders with stations and no console errors', async ({ page }) => {
  await go(page, '/')
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Pick a station' })).toBeVisible()
  for (const name of ['Number Crunch', 'Pattern Press', 'Shape Up', 'Graph Gains', 'Money Muscles']) {
    await expect(page.getByRole('link', { name: new RegExp(name) })).toBeVisible()
  }
  await expectNoHorizontalOverflow(page, 'on landing')
})

test('class-now card on 2026-12-09 shows Angles & Shapes, up next Fractions', async ({ page }) => {
  await page.clock.setFixedTime(new Date(2026, 11, 9, 10, 0, 0))
  await go(page, '/')
  const card = page.getByRole('region', { name: 'Angles & Shapes' })
  await expect(card).toBeVisible()
  await expect(card.getByText('This week in class')).toBeVisible()
  await expect(card.getByText('Module 4')).toBeVisible()
  // Module 4 ends Dec 10: within the 4-day "wrapping up" window.
  await expect(card.getByText('Wrapping up')).toBeVisible()
  await expect(card.getByText(/Up next:\s*Fractions/)).toBeVisible()

  // Quick starts: 3 shown, the rest behind "Show N more" (Module 4 has 9 standards).
  const quick = card.getByRole('link')
  await expect(quick).toHaveCount(3)
  await card.getByRole('button', { name: 'Show 6 more' }).click()
  await expect(quick).toHaveCount(9)
  await expect(card.getByRole('button', { name: 'Show fewer' })).toHaveAttribute('aria-expanded', 'true')

  await quick.first().click()
  await expect(page).toHaveURL(/#\/practice\/4\.6A$/)
})

test('class-now card moves to Fractions on the shared day (2026-12-10)', async ({ page }) => {
  await page.clock.setFixedTime(new Date(2026, 11, 10, 10, 0, 0))
  await go(page, '/')
  await expect(page.getByRole('region', { name: 'Fractions' })).toBeVisible()
})

test('nav reaches Workout Log and Spot Me (empty states)', async ({ page }) => {
  await go(page, '/')
  const nav = page.getByRole('navigation', { name: 'Main' }).filter({ visible: true })
  await nav.getByRole('link', { name: 'Workout Log' }).click()
  await expect(page.getByRole('heading', { name: 'Workout Log' })).toBeVisible()
  await expect(page.getByText('No workouts yet.')).toBeVisible()
  await nav.getByRole('link', { name: 'Spot Me' }).click()
  await expect(page.getByRole('heading', { name: 'Spot Me' })).toBeVisible()
  await expect(page.getByText('Nothing to spot yet!')).toBeVisible()
  await nav.getByRole('link', { name: 'Gym' }).click()
  await expect(page.getByRole('heading', { name: 'Pick a station' })).toBeVisible()
})

test('unknown station shows a friendly not-found message', async ({ page }) => {
  await go(page, '/strand/99')
  await expect(page.getByText('that station isn’t in this gym')).toBeVisible()
})

test('unknown TEKS code shows coming soon', async ({ page }) => {
  await go(page, '/practice/4.99Z')
  await expect(page.getByText('Dillo is still building this one')).toBeVisible()
})

for (const strand of strands) {
  test(`strand ${strand.id} lists all ${strand.standards.length} standards`, async ({ page }) => {
    await page.clock.setFixedTime(new Date(2026, 11, 9, 10, 0, 0))
    await go(page, '/')
    await page.locator(`a[href="#/strand/${strand.id}"]`).click()
    await expect(page).toHaveURL(new RegExp(`#/strand/${strand.id}$`))
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    for (const std of strand.standards) {
      const row = page.locator(`a[href="#/practice/${std.code}"]`)
      await expect(row, std.code).toBeVisible()
      await expect(row).toContainText(std.title)
    }
    await expect(page.locator('main li')).toHaveCount(strand.standards.length)
    await expectNoHorizontalOverflow(page, `on strand ${strand.id}`)

    // Rows are fully clickable.
    const first = strand.standards[0]
    await page.locator(`a[href="#/practice/${first.code}"]`).click()
    await expect(page).toHaveURL(new RegExp(`#/practice/${first.code.replace('.', '\\.')}$`))
    await expect(page.getByText('Rep 1 of 10')).toBeVisible()
  })
}

test('strand 3 shows pacing badges on 2026-12-09', async ({ page }) => {
  await page.clock.setFixedTime(new Date(2026, 11, 9, 10, 0, 0))
  await go(page, '/strand/3')
  await expect(page.locator('a[href="#/practice/4.6A"]')).toContainText('In class now')
  await expect(page.locator('a[href="#/practice/4.8A"]')).not.toContainText('In class now')
})
