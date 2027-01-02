import { defineConfig, devices } from '@playwright/test'
import { APP } from './src/app.ts'

// Browser tests run against the production builds (npm run e2e builds dist and dist-next first),
// served by tests/e2e/serve.mjs under the real base path with GitHub Pages' cache headers, on a
// phone-sized Chromium held upright and sideways (specs/harness.md H-30). One worker: the update
// test switches which build the server publishes.
//
// Two settings for a session's own computer (scripts/full-check.mjs): MG_CHROMIUM names a browser
// to use where Playwright can't download its own, and MG_E2E_PORT lets several runs, each with a
// server of its own, go side by side.
const port = Number(process.env['MG_E2E_PORT'] ?? 4174)
const chromium = process.env['MG_CHROMIUM']

// Draws WebGL without a graphics chip, as Playwright's own browser does in a headless run.
const SOFTWARE_3D = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']

export default defineConfig({
  testDir: 'tests/e2e',
  forbidOnly: !!process.env['CI'],
  fullyParallel: false,
  workers: 1,
  retries: process.env['CI'] ? 1 : 0,
  reporter: 'list',
  use: {
    baseURL: `http://localhost:${String(port)}${APP.basePath}`,
    trace: 'off',
    ...(chromium
      ? { launchOptions: { executablePath: chromium, args: ['--no-sandbox', ...SOFTWARE_3D] } }
      : {}),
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
