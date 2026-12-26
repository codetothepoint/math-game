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

const load = (): Promise<never> => Promise.reject(new Error('not opened here'))

describe('stall registry', () => {
  it('H-22: the Bakery and Warehouse Floor are built, and only they', () => {
    expect(BUILT_STALLS.map((b) => [b.world, b.stall])).toEqual([
      [4, 'bakery'],
      [4, 'warehouse-floor'],
    ])
    for (const b of BUILT_STALLS)
      expect([typeof b.load, typeof b.builder]).toEqual(['function', 'function']) // H-25, BK-92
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
