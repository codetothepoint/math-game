import { describe, expect, it, vi } from 'vitest'
import { makePortLedger } from '../../src/places/port-ledger/port-ledger.js'
import { atPlay, open, opened, probe, run } from '../town-stand.js'

vi.mock('three', async (real) => (await import('../town-stand.js')).noGraphics(real))
atPlay('Port Myriad at play', {
  make: makePortLedger,
  behindADoor: ['warehouse', 'warehouse-floor'],
  inTheOpen: ['dock', 'loading-dock'],
  others: [
    ['counting', 'counting-house'],
    ['harbor', 'harbor-board'],
    ['weigh', 'weigh-station'],
    ['ledger', 'ledger-office'],
  ],
})

describe('Napier’s rooster, at play', () => {
  const NAME = 'Napier’s rooster'
  /** The port with the rooster in it, and what sounds were heard. */
  async function port(more = {}) {
    const heard = []
    const root = await open(makePortLedger, {
      games: {
        list: [{ id: 'napiers-rooster', name: NAME, kind: 'touch' }],
        state: () => null,
        keep() {},
        setAside() {},
        play: (sound) => heard.push(sound),
      },
      ...more,
    })
    const pet = () => {
      const all = [...root.getElementById('doors').children]
      all.find((b) => b.textContent === NAME).click()
    }
    return { root, heard, pet, away: (p) => Math.hypot(probe().me.x - p[0], probe().me.z - p[1]) }
  }
  const crows = (heard) => heard.filter((s) => s === 'crow').length

  it('PG-601: AST-3R goes to it first, and pets it once', async () => {
    const { heard, pet, away } = await port()
    expect(away([-2.3, 3.5])).toBeGreaterThan(3)
    pet()
    await run(0.2)
    expect(crows(heard)).toBe(0)
    await run(25)
    expect(crows(heard)).toBe(1)
    expect(away([-2.3, 3.5])).toBeLessThan(1.7)
  }, 20_000)

  it('PG-601: with somebody standing in its spot, AST-3R pets it from as near as it can', async () => {
    const { heard, pet } = await port()
    const [one] = probe().folk
    pet()
    await run(25, () => Object.assign(one, { x: -2.3, z: 2.5, path: [], rest: 9 }))
    expect(crows(heard)).toBe(1)
  }, 20_000)

  it('PG-601: asked for while AST-3R is coming off the boat, it is what comes next, and the town goes on', async () => {
    const { heard, pet } = await port()
    opened().arrive()
    await run(0.3)
    pet()
    expect(opened().busy()).toBe(true)
    await run(20)
    expect(crows(heard)).toBe(1)
    expect(opened().busy()).toBe(false)
  }, 20_000)

  it('PG-601: asked for on the way out of a shop, too', async () => {
    const { root, heard, pet } = await port({ built: ['warehouse-floor'] })
    probe().visit('warehouse')
    await run(25)
    expect(opened().where().stall).toBe('warehouse-floor')
    void opened().leaveStall()
    for (let i = 0; root.getElementById('doors').hidden && i < 40; i++) await run(0.1)
    expect(opened().busy()).toBe(true)
    pet()
    await run(40)
    expect(crows(heard)).toBe(1)
    expect(opened().busy()).toBe(false)
  }, 20_000)

  it('PG-602: AST-3R has soot on it for a while, and then none', async () => {
    const { pet } = await port()
    pet()
    const sooty = () => probe().hero.sooty()
    await run(15)
    expect(sooty()).toBe(true)
    await run(40)
    expect(sooty()).toBe(false)
  }, 20_000)
})
