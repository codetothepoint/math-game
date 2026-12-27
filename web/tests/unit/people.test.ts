// specs/design/world-04/look.md §3.1 and specs/towns-and-stalls.md TS-42: who is in Octus Valley, and that World 4's map
// has everything where specs/design/world-04/places.md §1 puts it.
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { WORLDS } from '../../src/data/worlds.ts'
import { TOWNS } from '../../src/places/river-valley/river-valley.js'

const read = (path: string): string => readFileSync(new URL(path, import.meta.url), 'utf8')

describe('Octus Valley’s people', () => {
  it('are the ones the plan names, each once', () => {
    const plan = read('../../../specs/design/world-04/look.md')
    const table = plan.slice(plan.indexOf('### 3.1'), plan.indexOf('\n## 4'))
    const planned = [...table.matchAll(/^\|[^|]*\| (\w+) \| [A-Z]/gm)]
      .map((m) => m[1])
      .filter((name) => name !== 'Name')
    const drawn = [
      ...read('../../src/places/hearthbake/people.js').matchAll(/^ {6}name: '(.+)',$/gm),
    ].map((m) => m[1])
    expect(planned).toHaveLength(13)
    expect([...drawn].sort()).toEqual([...planned].sort())
  })
})

describe('World 4’s map', () => {
  it('has the five towns of the world, by name', () => {
    const map = WORLDS.worlds.find((w) => w.world === 4)?.map
    expect(TOWNS.map((t) => t.name).sort()).toEqual(map?.towns.map((t) => t.name).sort())
  })

  it('has each town on its side of the rivers: x runs east, z runs south', () => {
    const at = (id: string) => TOWNS.find((t) => t.id === id)!
    expect(at('hearthbake').x).toBeLessThan(-9)
    expect(Math.abs(at('cogsworth').x + 3)).toBeLessThan(6) // between the two
    for (const id of ['port-ledger', 'compass-point', 'fairgrounds'])
      expect(at(id).x, id).toBeGreaterThan(3)
    expect(at('cogsworth').z).toBeLessThan(at('hearthbake').z)
    expect(at('fairgrounds').z).toBeLessThan(at('compass-point').z)
    expect(at('compass-point').z).toBeLessThan(at('port-ledger').z)
  })
})
