/**
 * Shared Playwright fixtures and helpers for Beck's Brain Gym.
 *
 * Answer hook: the e2e build is made with `vite build --mode test`. In that mode only, the practice
 * page's root element carries `data-test-answer`, `data-test-format`, and `data-test-template`
 * (see PracticeSession.tsx). `import.meta.env.MODE` is replaced at build time, so the production
 * bundle contains none of it. Helpers here read those attributes to answer right or wrong on purpose.
 */
import { test as base, expect, type Page, type Locator } from '@playwright/test'

export { expect }

/** Fails the test on any console error/warning or uncaught page error. Opt out per test with `allowConsoleErrors`. */
export const test = base.extend<{ allowConsoleErrors: boolean; consoleErrors: string[] }>({
  allowConsoleErrors: [false, { option: true }],
  consoleErrors: [
    async ({ page, allowConsoleErrors }, use) => {
      const errors: string[] = []
      page.on('console', (msg) => {
        if (msg.type() !== 'error' && msg.type() !== 'warning') return
        // Web fonts are external (Google Fonts); a network hiccup there is not an app bug.
        if (/fonts\.(googleapis|gstatic)\.com/.test(msg.location().url)) return
        // WebKit's resource hint when a preloaded lazy chunk sits unused for a few seconds (slow machine).
        if (/was preloaded using link preload but not used/.test(msg.text())) return
        errors.push(`console.${msg.type()}: ${msg.text()}`)
      })
      page.on('pageerror', (err) => errors.push(`pageerror: ${err.message}`))
      await use(errors)
      if (!allowConsoleErrors) expect(errors, 'console/page errors').toEqual([])
    },
    { auto: true },
  ],
})

/** Navigate to a hash route, e.g. go(page, '/practice/4.2A?d=easy'), and wait for web fonts. */
export async function go(page: Page, route: string) {
  await page.goto(`./#${route}`)
  // Web fonts swap in after first paint and shift layout; a click mid-shift can miss its target.
  await page.evaluate(() => document.fonts.ready.then(() => undefined))
}

export const TOTAL_REPS = 10

export interface CurrentProblem {
  answer: string
  format: string
  templateId: string
}

/** The practice page root (carries the test hook attributes). */
export function practiceRoot(page: Page): Locator {
  return page.locator('[data-test-answer]')
}

export async function currentProblem(page: Page): Promise<CurrentProblem> {
  const root = practiceRoot(page)
  await expect(root).toHaveCount(1)
  const [answer, format, templateId] = await Promise.all([
    root.getAttribute('data-test-answer'),
    root.getAttribute('data-test-format'),
    root.getAttribute('data-test-template'),
  ])
  return { answer: answer ?? '', format: format ?? '', templateId: templateId ?? '' }
}

export function choiceGroup(page: Page): Locator {
  return page.getByRole('group', { name: 'Answer choices' })
}

export function choiceButtons(page: Page): Locator {
  return choiceGroup(page).getByRole('button')
}

export function answerBox(page: Page): Locator {
  return page.getByRole('textbox', { name: 'Your answer' })
}

export function checkButton(page: Page): Locator {
  return page.getByRole('button', { name: 'Check', exact: true })
}

export function nextButton(page: Page): Locator {
  return page.getByRole('button', { name: /^(Next rep|Finish set)$/ })
}

/** Choice texts in display order. */
export async function choiceTexts(page: Page): Promise<string[]> {
  // Button text is "<letter>:<choice>" (the colon is screen-reader-only), or just the letter for letter-only choices.
  const texts = await choiceButtons(page).evaluateAll((els) => els.map((e) => e.textContent ?? ''))
  return texts.map((t) => t.replace(/^[A-E]:/, ''))
}

export async function isMultipleChoice(page: Page): Promise<boolean> {
  await expect(choiceGroup(page).or(answerBox(page))).toBeVisible()
  return (await choiceGroup(page).count()) > 0
}

/** What to type for a typed answer; the money box shows its own "$", so a kid types just the number. */
function typedForm(p: CurrentProblem): string {
  return p.format === 'money' ? p.answer.replace(/^\$/, '') : p.answer
}

/** A typed answer that is never right. */
function wrongTyped(p: CurrentProblem): string {
  if (p.format === 'fraction') return p.answer === '97/98' ? '95/98' : '97/98'
  return p.answer === '987654' ? '987653' : '987654'
}

/** Answer the current rep (right or wrong) and wait for the feedback banner. Returns the problem answered. */
export async function answer(page: Page, correct: boolean): Promise<CurrentProblem> {
  const p = await currentProblem(page)
  if (await isMultipleChoice(page)) {
    const texts = await choiceTexts(page)
    const right = texts.indexOf(p.answer)
    expect(right, `correct answer "${p.answer}" is one of the choices ${JSON.stringify(texts)} (${p.templateId})`).toBeGreaterThanOrEqual(0)
    const pickIdx = correct ? right : (right + 1) % texts.length
    await choiceButtons(page).nth(pickIdx).click()
    await checkButton(page).click()
  } else {
    await answerBox(page).fill(correct ? typedForm(p) : wrongTyped(p))
    await checkButton(page).click()
  }
  await expect(feedbackStatus(page)).toBeVisible()
  return p
}

/** The feedback banner's status region. */
export function feedbackStatus(page: Page): Locator {
  return page.getByRole('status').filter({ has: page.locator('p.font-display') })
}

export function repLabel(page: Page): Locator {
  return page.getByText(/^Rep \d+ of 10$/)
}

/** Clear app storage (bbg- keys) before the app loads. Use in beforeEach for tests that need a clean slate. */
export async function clearStorageOnLoad(page: Page) {
  await page.addInitScript(() => {
    if (sessionStorage.getItem('e2e-cleared')) return
    for (const k of Object.keys(localStorage)) if (k.startsWith('bbg-')) localStorage.removeItem(k)
    sessionStorage.setItem('e2e-cleared', '1')
  })
}

/**
 * Turn off stretch reps (core warm-up reps at the start of a Warm-Up set) for specs that rely on a
 * standard's own formats, e.g. "4.4D Warm-Up is all typed". Test build only; see generateProblems.
 */
export async function noStretch(page: Page) {
  await page.addInitScript(() => localStorage.setItem('e2e-no-stretch', '1'))
}

/** Width checks: the page never scrolls sideways, and every figure fits inside the viewport. */
export async function expectNoHorizontalOverflow(page: Page, context = '') {
  const { scrollWidth, innerWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }))
  expect(scrollWidth, `page overflows horizontally ${context}`).toBeLessThanOrEqual(innerWidth)
}

export async function expectFiguresFit(page: Page, context = '') {
  const figures = page.locator('.problem-figure svg')
  const n = await figures.count()
  const vw = page.viewportSize()!.width
  for (let i = 0; i < n; i++) {
    const fig = figures.nth(i)
    await expect(fig, `figure visible ${context}`).toBeVisible()
    const box = (await fig.boundingBox())!
    expect(box.width, `figure has width ${context}`).toBeGreaterThan(20)
    expect(box.height, `figure has height ${context}`).toBeGreaterThan(10)
    expect(box.x, `figure left edge in viewport ${context}`).toBeGreaterThanOrEqual(0)
    expect(box.x + box.width, `figure right edge in viewport ${context}`).toBeLessThanOrEqual(vw + 0.5)
  }
}

/** Text that should never reach a kid: leaked placeholders or broken math. */
export const BROKEN_TEXT = /\bundefined\b|\bNaN\b|\[object |\bnull\b|Infinity/

/** Wait for one-shot CSS animations (pop-ins, sparks) to finish so layout and colors are final. */
export async function settle(page: Page) {
  await page.evaluate(() =>
    Promise.all(
      document
        .getAnimations()
        .filter((a) => a.effect?.getComputedTiming().iterations !== Infinity)
        .map((a) => a.finished.catch(() => undefined)),
    ),
  )
}
