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

test('class-now card on 2026-12-09 shows Patterns, Measuring & Money, up next Multiply & Divide', async ({ page }) => {
  await page.clock.setFixedTime(new Date(2026, 11, 9, 10, 0, 0))
  await go(page, '/')
  const card = page.getByRole('region', { name: 'Patterns, Measuring & Money' })
  await expect(card).toBeVisible()
  await expect(card.getByText('This week in class')).toBeVisible()
  await expect(card.getByText('Unit 4')).toBeVisible()
  await expect(card.getByText('Wrapping up')).toHaveCount(0) // Unit 4 ends Dec 18
  await expect(card.getByText(/Up next:\s*Multiply & Divide/)).toBeVisible()
  await expect(card.getByText('Estimated from the Leander ISD calendar')).toBeVisible()

  // Quick starts: 3 shown, the rest behind "Show N more" (Unit 4 has 16 standards).
  const quick = card.locator('#class-now-list').getByRole('link')
  await expect(quick).toHaveCount(3)
  await card.getByRole('button', { name: 'Show 13 more' }).click()
  await expect(quick).toHaveCount(16)
  await expect(card.getByRole('button', { name: 'Show fewer' })).toHaveAttribute('aria-expanded', 'true')

  await quick.first().click()
  await expect(page).toHaveURL(/#\/practice\/4\.2A$/)
})

test('class-now card is wrapping up on 2026-12-15', async ({ page }) => {
  await page.clock.setFixedTime(new Date(2026, 11, 15, 10, 0, 0))
  await go(page, '/')
  await expect(page.getByRole('region', { name: 'Patterns, Measuring & Money' }).getByText('Wrapping up')).toBeVisible()
})

test('class-now card shows Multiply & Divide after winter break (2026-12-22)', async ({ page }) => {
  await page.clock.setFixedTime(new Date(2026, 11, 22, 10, 0, 0))
  await go(page, '/')
  const card = page.getByRole('region', { name: 'Multiply & Divide' })
  await expect(card).toBeVisible()
  await expect(card.getByText('After winter break')).toBeVisible()
})

test('class-now card shows STAAR review after spring break (2027-03-23)', async ({ page }) => {
  await page.clock.setFixedTime(new Date(2027, 2, 23, 10, 0, 0))
  await go(page, '/')
  const card = page.getByRole('region', { name: 'STAAR Tune-Up' })
  await expect(card).toBeVisible()
  await expect(card.getByText('STAAR prep')).toBeVisible()
  await expect(card.getByText(/Unit \d/)).toHaveCount(0)
  await expect(card.getByText('Up next:')).toHaveCount(0) // last module
  await expectNoHorizontalOverflow(page, 'STAAR review card')
})

test('nav reaches Workout Log and Spot Me (empty states)', async ({ page }) => {
  await go(page, '/')
  const nav = page.getByRole('navigation', { name: 'Main' }).filter({ visible: true })
  await nav.getByRole('link', { name: /^(Workout )?Log$/ }).click()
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
  await expect(page.getByText('Volt is still building this one')).toBeVisible()
})

test('every station lists all its standards, and rows open practice', async ({ page }) => {
  await page.clock.setFixedTime(new Date(2026, 11, 9, 10, 0, 0))
  await go(page, '/')
  for (const strand of strands) {
    await page.getByRole('navigation', { name: 'Main' }).filter({ visible: true }).getByRole('link', { name: 'Gym' }).click()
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
  }

  // Rows are fully clickable (still on the last station).
  const row = strands[strands.length - 1].standards[0]
  await page.locator(`a[href="#/practice/${row.code}"]`).click()
  await expect(page).toHaveURL(new RegExp(`#/practice/${row.code.replace('.', '\\.')}$`))
  await expect(page.getByText('Rep 1 of 10')).toBeVisible()
})

test('pacing badges on 2026-12-09', async ({ page }) => {
  await page.clock.setFixedTime(new Date(2026, 11, 9, 10, 0, 0))
  await go(page, '/strand/1')
  await expect(page.locator('a[href="#/practice/4.4B"]')).toContainText('In class now')
  await expect(page.locator('a[href="#/practice/4.4C"]')).toContainText('Coming up')
  await expect(page.locator('a[href="#/practice/4.4C"]')).not.toContainText('In class now')
})
