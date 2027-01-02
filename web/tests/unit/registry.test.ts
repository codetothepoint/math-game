// specs/harness.md H-20 to H-22.
import { describe, expect, it } from 'vitest'
import { WORLDS } from '../../src/data/worlds.ts'
import {
  BUILT_STALLS,
  builtStall,
  isBuilt,
  registryProblems,
  type BuiltStall,
} from '../../src/stalls/registry.ts'
import { builtTowns } from '../names.ts'

const load = (): Promise<never> => Promise.reject(new Error('not opened here'))

describe('stall registry', () => {
  it('H-22: these stalls are built, each with its builder controls', () => {
    expect(BUILT_STALLS.map((b) => [b.world, b.stall])).toEqual([
      [4, 'bakery'],
      [4, 'warehouse-floor'],
      [4, 'loading-dock'],
      [4, 'pizza-counter'],
      [4, 'fabric-shop'],
      [4, 'juice-stand'],
      [4, 'coin-counter'],
      [4, 'price-tags'],
      [4, 'produce-scale'],
      [4, 'bulk-bins'],
      [4, 'counting-house'],
      [4, 'ledger-office'],
      [4, 'weigh-station'],
      [4, 'harbor-board'],
      [4, 'feed-barn'],
      [4, 'garden-plots'],
      [4, 'clock-tower'],
      [4, 'town-hall-errands'],
      [4, 'paddock-builder'],
      [4, 'rope-and-tailor'],
      [4, 'science-fair'],
      [4, 'festival-planner'],
      [4, 'lighthouse'],
      [4, 'surveyors-tent'],
      [4, 'slide-repair'],
      [4, 'skate-ramp'],
      [4, 'road-crew'],
      [4, 'kite-shop'],
      [4, 'stained-glass'],
      [9, 'culture-room'],
      [9, 'glass-studio'],
      [9, 'fine-print'],
      [9, 'savings-office'],
      [9, 'timber-lab'],
      [9, 'rumor-mill'],
      [9, 'seed-bank'],
      [9, 'luthier'],
    ])
    for (const b of BUILT_STALLS) {
      expect(typeof b.load).toBe('function')
    }
  })

  it('GF-09: no two towns and no two stalls of any worlds share an id, since the saved game keeps them by that alone', () => {
    const towns = WORLDS.worlds.flatMap((w) => w.map?.towns ?? [])
    for (const ids of [towns.map((t) => t.id), towns.flatMap((t) => t.stalls.map((s) => s.id))])
      expect(ids.filter((id, i) => ids.indexOf(id) !== i)).toEqual([])
  })

  it('H-21: the shipped registry names only real stalls', () => {
    expect(registryProblems(BUILT_STALLS, WORLDS)).toEqual([])
  })

  it('H-21: flags an unknown stall, an unknown world, and a duplicate', () => {
    const bad: BuiltStall[] = [
      { world: 4, stall: 'no-such-stall', load },
      { world: 3, stall: 'bakery', load },
      { world: 4, stall: 'bakery', load },
      { world: 4, stall: 'bakery', load },
    ]
    expect(registryProblems(bad, WORLDS)).toEqual([
      '4/no-such-stall: no such stall on any map',
      '3/bakery: no such stall on any map',
      '4/bakery: listed twice',
    ])
  })

  it('finds entries by world and stall', () => {
    const reg: BuiltStall[] = [{ world: 4, stall: 'bakery', load }]
    expect(isBuilt(reg, 4, 'bakery')).toBe(true)
    expect(isBuilt(reg, 4, 'pizza-counter')).toBe(false)
    expect(isBuilt(reg, 5, 'bakery')).toBe(false)
    expect(builtStall(reg, 4, 'bakery')).toBe(reg[0])
  })
})

it('every built stall is among those that the browser tests open', () => {
  expect(
    builtTowns.flatMap((t) => t.stalls.map((s) => `${String(s.world)} ${s.id}`)).sort(),
  ).toEqual(BUILT_STALLS.map((b) => `${String(b.world)} ${b.stall}`).sort())
})
