import { defineConfig, devices } from '@playwright/test'

// End-to-end tests drive the real app in a real browser.
// Local only (not CI): they need backend/.env, which is never committed.
//   - backend: http://localhost:5050 (macOS AirPlay holds 5000), mock OTP 111111
//   - web:     http://localhost:5174 by default (override with E2E_WEB_PORT)
// Payments and slot bookings are faked inside the tests (see e2e/support/),
// so no real money moves and no real astrologer slot is held.
const WEB_PORT = Number(process.env.E2E_WEB_PORT || 5174)
const API_PORT = Number(process.env.E2E_API_PORT || 5050)

export default defineConfig({
  testDir: './e2e',
  fullyParallel: false,
  workers: 1,
  retries: 0,
  timeout: 60_000,
  expect: { timeout: 15_000 },
  reporter: [['list']],
  use: {
    baseURL: `http://localhost:${WEB_PORT}`,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  // Uses the installed Google Chrome (channel: 'chrome'); no separate browser download.
  projects: [{ name: 'chrome', use: { ...devices['Desktop Chrome'], channel: 'chrome' } }],
  webServer: [
    {
      command: 'node server.js',
      cwd: '../../backend',
      url: `http://localhost:${API_PORT}/api/health`,
      reuseExistingServer: true,
      timeout: 60_000,
      env: { PORT: String(API_PORT), CORS_ALLOWED_ORIGINS: `http://localhost:${WEB_PORT}` },
    },
    {
      command: `npx vite --port ${WEB_PORT} --strictPort`,
      url: `http://localhost:${WEB_PORT}`,
      reuseExistingServer: true,
      timeout: 60_000,
      env: { VITE_API_BASE: `http://localhost:${API_PORT}/api` },
    },
  ],
})
