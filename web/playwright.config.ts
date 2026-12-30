import { defineConfig, devices } from '@playwright/test'
import { APP } from './src/app.ts'

// Browser tests run against the production builds (npm run e2e builds dist and dist-next first),
// served by tests/e2e/serve.mjs under the real base path with GitHub Pages' cache headers, on a
// phone-sized Chromium held upright and sideways (specs/harness.md H-30). One worker: the update
// test switches which build the server publishes.
const port = 4174

export default defineConfig({
  testDir: 'tests/e2e',
  forbidOnly: !!process.env['CI'],
  fullyParallel: false,
  workers: 1,
  retries: 0,
  repeatEach: 1,
  grep: /TS-59/,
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
    command: 'node tests/e2e/serve.mjs',
    url: `http://localhost:${String(port)}${APP.basePath}`,
    reuseExistingServer: !process.env['CI'],
  },
})
