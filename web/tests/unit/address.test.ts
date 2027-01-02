// The game's address is the public repository's name (ADR 0006), and stands in files that can't ask the app for it.
import { readFileSync } from 'node:fs'
import { expect, it } from 'vitest'
import { APP } from '../../src/app.ts'

const read = (path: string) => readFileSync(path, 'utf8') // tests run in web/

it('the publish step, the README and the license all say where the game is', () => {
  const name = APP.basePath.replaceAll('/', '')
  expect(read('../.github/workflows/web.yml')).toContain(
    `PUBLIC_REPOSITORY: codetothepoint/${name}\n`,
  )
  const address = `https://codetothepoint.github.io${APP.basePath}`
  for (const file of ['published/README.md', 'published/LICENSE.md', '../docs/phone-check.md'])
    expect(read(file), file).toContain(address)
})
