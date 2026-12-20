import { defineConfig, devices } from '@playwright/test'
import { APP } from './src/app.ts'

// Browser tests run against the production build (npm run build first), served by vite preview
// under the real base path, on a phone-sized Chromium held upright and sideways
// (specs/harness.md H-30).
const port = 4174

export default defineConfig({
  testDir: 'tests/e2e',
  forbidOnly: !!process.env['CI'],
  retries: process.env['CI'] ? 1 : 0,
  reporter: 'list',
  use: {
    baseURL: `http://localhost:${String(port)}${APP.basePath}`,
    trace: 'off',
  },
  projects: [
    { name: 'phone-portrait', use: { ...devices['Pixel 7'] } },
    { name: 'phone-landscape', use: { ...devices['Pixel 7 landscape'] } },
  ],
  webServer: {
    command: 'npm run preview',
    url: `http://localhost:${String(port)}${APP.basePath}`,
    reuseExistingServer: !process.env['CI'],
  },
})
