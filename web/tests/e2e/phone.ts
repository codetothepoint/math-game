// What every browser test starts from (specs/platform/web/README.md "Checks"): a server of its own for each of the runs that go
// side by side, and 3D places that do everything but paint.
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { test as plain, type Page } from '@playwright/test'
import { APP } from '../../src/app.ts'

const FIRST = Number(process.env['MG_E2E_PORT'] ?? 4180)

interface Options {
  /**
   * Whether the 3D places are painted. There is no graphics chip here, so that takes most of a test's time, and no test looks at
   * the picture itself. The models, their shaders, where everything is and what a tap finds are the same without it.
   */
  paints: boolean
}

export const test = plain.extend<Options, { home: string }>({
  paints: [false, { option: true }],
  /** One server for each worker: the update tests switch which build theirs publishes. */
  home: [
    // eslint-disable-next-line no-empty-pattern
    async ({}, use, { parallelIndex }) => {
      const port = String(FIRST + parallelIndex)
      const server = spawn('node', ['tests/e2e/serve.mjs'], {
        env: { ...process.env, MG_E2E_PORT: port },
        stdio: ['ignore', 'pipe', 'inherit'],
      })
      const gone = once(server, 'exit')
      // It says so once it listens.
      const said = await Promise.race([once(server.stdout, 'data'), gone.then(() => null)])
      if (!said) throw new Error(`no server on port ${port}: is another run on it?`)
      await use(`http://localhost:${port}${APP.basePath}`)
      server.kill()
      await gone
    },
    { scope: 'worker' },
  ],
  /** However the test before it left its server. */
  baseURL: async ({ home }, use) => {
    for (const how of ['serve?build=first', 'delay?ms=0'])
      await fetch(new URL(`/__e2e/${how}`, home), { method: 'POST' })
    await use(home)
  },
  context: async ({ context, paints }, use) => {
    if (!paints)
      await context.addInitScript(() => {
        const pen = WebGL2RenderingContext.prototype as unknown as Record<string, unknown>
        for (const name of ['clear', 'drawArrays', 'drawElements'])
          for (const all of [name, `${name}Instanced`]) if (all in pen) pen[all] = () => undefined
      })
    await use(context)
  },
})

/**
 * Opens the page straight in the town of the saved game, past the intro and the start menu, as when the phone brings back a page
 * that it had put away (GF-02), with the steps back behind it that there would be.
 */
export async function straightIn(page: Page): Promise<void> {
  await page.addInitScript(() => {
    if (location.protocol === 'about:' || history.state !== null) return
    history.replaceState({}, '')
    for (let mgIn = 1; mgIn <= 3; mgIn++) history.pushState({ mgIn, mgPlaying: true }, '')
  })
  await page.goto('./')
}
