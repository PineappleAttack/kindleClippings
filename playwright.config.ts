import { defineConfig, devices } from '@playwright/test'

// Lokal kann PW_CHROMIUM_PATH auf ein vorhandenes Chromium zeigen. In CI wird der Browser
// über `npx playwright install chromium` installiert.
const executablePath = process.env.PW_CHROMIUM_PATH || undefined
const launchOptions = { executablePath }

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? 'github' : 'list',
  use: {
    baseURL: 'http://localhost:4173',
    // Die Oberfläche folgt der Browsersprache; die Tests prüfen die deutsche Fassung.
    locale: 'de-DE',
    trace: 'on-first-retry',
  },
  projects: [
    {
      name: 'desktop',
      testIgnore: /mobile\.spec\.ts/,
      use: { ...devices['Desktop Chrome'], launchOptions },
    },
    {
      name: 'mobile',
      testMatch: /mobile\.spec\.ts/,
      use: { ...devices['Pixel 7'], launchOptions },
    },
  ],
  webServer: {
    command: 'npm run build-only && npm run preview -- --port 4173 --strictPort',
    url: 'http://localhost:4173',
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
})
