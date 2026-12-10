import { defineConfig, devices } from '@playwright/test'

/**
 * E2E suite (e2e/). Runs against `vite preview` of a build made with `--mode test`, which is identical
 * to the production build except for the test-only hooks in PracticeSession (see e2e/fixtures.ts).
 * The base path matches production: /becks-brain-gym/.
 *
 * Two projects: desktop Chromium, and an iPhone on WebKit (the narrowest viewport and the second
 * engine). practice-all (every template once) is a phone-layout check, so it runs on the phone only;
 * tap-targets is phone-only too. Everything else runs on both.
 *
 * Set E2E_PORT to run beside another session that already holds the default port.
 */
// E2E_PORT lets parallel worktrees run E2E at the same time.
const PORT = Number(process.env.E2E_PORT ?? 4317)
const BASE_URL = `http://localhost:${PORT}/becks-brain-gym/`

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL: BASE_URL,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [
    {
      name: 'desktop-chromium',
      use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 800 } },
      testIgnore: ['practice-all.spec.ts', 'tap-targets.spec.ts'],
    },
    {
      name: 'mobile-webkit',
      use: { ...devices['iPhone 13'] },
    },
  ],
  webServer: {
    // Vite only: `npm run build` and CI already typecheck (tsc -b), including e2e/.
    command: `npm run build:e2e && npx vite preview --mode test --outDir dist-e2e --port ${PORT} --strictPort`,
    url: BASE_URL,
    // Always rebuild so the suite never runs against a stale bundle.
    reuseExistingServer: false,
    timeout: 180_000,
  },
})
