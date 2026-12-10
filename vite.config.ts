/// <reference types="vitest/config" />
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  base: '/becks-brain-gym/',
  plugins: [react(), tailwindcss()],
  test: {
    // Unit tests only; Playwright specs live in e2e/ and run with `npm run e2e`.
    include: ['src/**/*.test.{ts,tsx}'],
  },
})
