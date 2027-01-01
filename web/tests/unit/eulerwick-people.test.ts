// specs/design/world-04/compass-point/eulerwick.md §5 and specs/towns-and-stalls.md TS-42: who is in Eulerwick.
import { readFileSync } from 'node:fs'
import { expect, it } from 'vitest'
import { CAST } from '../../src/places/compass-point/cast.js'

it('Eulerwick’s people are the ones its plan names, each once', () => {
  const plan = readFileSync(
    new URL('../../../specs/design/world-04/compass-point/eulerwick.md', import.meta.url),
    'utf8',
  )
  const table = plan.slice(plan.indexOf('## 5'), plan.indexOf('\n## 6'))
  const planned = [...table.matchAll(/^\|[^|]*\| ([A-Z]\w+) \|/gm)]
    .map((m) => m[1])
    .filter((name) => name !== 'Name')
  expect(planned).toHaveLength(13)
  expect(
    Object.values(CAST)
      .map((p) => p.name)
      .sort(),
  ).toEqual([...planned].sort())
})
