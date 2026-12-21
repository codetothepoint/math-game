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

const noop = (): (() => void) => () => undefined

describe('stall registry', () => {
  it('H-22: the Bakery is built, and only the Bakery', () => {
    expect(BUILT_STALLS.map((b) => [b.world, b.stall])).toEqual([[4, 'bakery']])
    expect(typeof BUILT_STALLS[0]?.mount).toBe('function')
    expect(typeof BUILT_STALLS[0]?.builder).toBe('function') // H-25, BK-92
  })

  it('H-21: the shipped registry names only real stalls', () => {
    expect(registryProblems(BUILT_STALLS, WORLDS)).toEqual([])
  })

  it('H-21: flags an unknown stall, an unknown world, and a duplicate', () => {
    const bad: BuiltStall[] = [
      { world: 4, stall: 'no-such-stall', mount: noop },
      { world: 3, stall: 'bakery', mount: noop },
      { world: 4, stall: 'bakery', mount: noop },
      { world: 4, stall: 'bakery', mount: noop },
    ]
    expect(registryProblems(bad, WORLDS)).toEqual([
      '4/no-such-stall: no such stall on any map',
      '3/bakery: no such stall on any map',
      '4/bakery: listed twice',
    ])
  })

  it('finds entries by world and stall', () => {
    const reg: BuiltStall[] = [{ world: 4, stall: 'bakery', mount: noop }]
    expect(isBuilt(reg, 4, 'bakery')).toBe(true)
    expect(isBuilt(reg, 4, 'pizza-counter')).toBe(false)
    expect(isBuilt(reg, 5, 'bakery')).toBe(false)
    expect(builtStall(reg, 4, 'bakery')).toBe(reg[0])
  })
})
