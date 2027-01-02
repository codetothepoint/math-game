import { cpus } from 'node:os'
import { defineConfig, devices } from '@playwright/test'

// Browser tests run against the production builds (npm run e2e builds dist and dist-next first), served by tests/e2e/serve.mjs
// under the real base path with GitHub Pages' cache headers, on a phone-sized Chromium held upright and sideways
// (specs/harness.md H-30). Each worker has a server of its own (tests/e2e/phone.ts). A test that is the same however the phone is
// held (@once) runs upright only. Those that guard every change are marked @light (specs/platform/web/README.md "Checks").
//
// MG_CHROMIUM names a browser to use where Playwright can't download its own. MG_E2E_PORT: the first worker's port.
const chromium = process.env['MG_CHROMIUM']

const ARGS = [
  // WebGL without a graphics chip, as Playwright's own browser has it in a headless run.
  '--use-gl=angle',
  '--use-angle=swiftshader',
  '--enable-unsafe-swiftshader',
  // The page itself is put together without that made-up chip: it took four fifths of the computer.
  '--disable-gpu-compositing',
]

export default defineConfig({
  testDir: 'tests/e2e',
  forbidOnly: !!process.env['CI'],
  fullyParallel: true,
  workers: Number(process.env['MG_E2E_WORKERS'] ?? Math.max(1, cpus().length - 1)),
  retries: process.env['CI'] ? 1 : 0,
  reporter: 'list',
  use: {
    trace: 'off',
    launchOptions: chromium
      ? { executablePath: chromium, args: ['--no-sandbox', ...ARGS] }
      : { args: ARGS },
  },
  projects: [
    { name: 'phone-portrait', use: { ...devices['Pixel 7'] } },
    { name: 'phone-landscape', use: { ...devices['Pixel 7 landscape'] }, grepInvert: /@once/ },
  ],
})
