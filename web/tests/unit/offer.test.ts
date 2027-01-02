// TS-68: where a keeper sends a player who keeps missing.
import { describe, expect, it } from 'vitest'
import { WORLDS } from '../../src/data/worlds.ts'
import { offerFrom, type Place } from '../../src/game/offer.ts'
import { BUILT_STALLS, isBuilt } from '../../src/stalls/registry.ts'

const at = (world: number, town: string, stall: string): Place => ({ world, town, stall })
const built = (p: Place): boolean => isBuilt(BUILT_STALLS, p.world, p.stall)
const from = (p: Place, well: string[] = [], can = built): string | null =>
  offerFrom(WORLDS, p, can, well)?.stall ?? null

describe('the keeper’s offer', () => {
  it('is the stall for what this one builds on, the nearest first', () => {
    expect(from(at(4, 'port-ledger', 'loading-dock'))).toBe('warehouse-floor')
    expect(from(at(4, 'hearthbake', 'produce-scale'))).toBe('price-tags')
  })
  it('is one not done well yet before one that is, however far back', () => {
    const dock = at(4, 'port-ledger', 'loading-dock')
    expect(from(dock, ['warehouse-floor'])).toBe('counting-house')
    expect(from(dock, ['warehouse-floor', 'counting-house'])).toBe('warehouse-floor')
  })
  it('is in the same town before another, and only ever one the player can go to', () => {
    const planner = at(4, 'fairgrounds', 'festival-planner')
    expect(from(planner)).toBe('rope-and-tailor')
    expect(from(planner, [], (p) => built(p) && p.town !== 'fairgrounds')).toBe('juice-stand')
  })
  it('is none where nothing before it can be gone to', () => {
    expect(from(at(4, 'hearthbake', 'bakery'))).toBeNull()
    expect(from(at(4, 'port-ledger', 'loading-dock'), [], () => false)).toBeNull()
  })
  it('never sends anyone to the stall they are in, nor to a later world', () => {
    for (const { world, stall } of BUILT_STALLS) {
      const to = offerFrom(WORLDS, at(world, '', stall), built, [])
      if (to) expect([to.stall === stall, to.world <= world]).toEqual([false, true])
    }
  })
})
