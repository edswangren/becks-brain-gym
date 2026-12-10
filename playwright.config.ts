import { defineConfig, devices } from '@playwright/test'

/**
 * E2E suite (e2e/). Runs against `vite preview` of a build made with `--mode test`, which is identical
 * to the production build except for the test-only answer hook in PracticeSession (see e2e/helpers.ts).
 * The base path matches production: /becks-brain-gym/.
 */
const PORT = 4317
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
    },
    {
      name: 'mobile-chromium',
      use: { ...devices['Pixel 7'] },
    },
    {
      name: 'mobile-webkit',
      use: { ...devices['iPhone 13'] },
    },
  ],
  webServer: {
    command: `npm run build:e2e && npx vite preview --mode test --outDir dist-e2e --port ${PORT} --strictPort`,
    url: BASE_URL,
    // Always rebuild so the suite never runs against a stale bundle.
    reuseExistingServer: false,
    timeout: 180_000,
  },
})
