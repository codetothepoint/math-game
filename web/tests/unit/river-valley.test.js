// specs/design/world-04/places.md §1, "The ride", and specs/towns-and-stalls.md TS-24: World 4's map at work, with no picture
// drawn. AST-3R goes between any two landing stages, on its wheels all the way.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import * as land from '../../src/places/river-valley/land.js'
import { makeRiverValley } from '../../src/places/river-valley/river-valley.js'

vi.mock('three', async (real) => ({
  ...(await real()),
  WebGLRenderer: class {
    shadowMap = {}
    capabilities = { maxTextureSize: 1024 }
    info = {}
    setClearColor() {}
    setPixelRatio() {}
    setSize() {}
    render() {}
    dispose() {}
    forceContextLoss() {}
  },
}))

const SPOTS = Object.keys(land.STOPS)
let frames, clock, map, picked
/** Goes on for so many seconds, calling f after each picture. */
const run = async (seconds, f) => {
  for (let i = 0; i < seconds * 25; i++) {
    clock += 40
    const now = frames
    frames = []
    for (const g of now) g(clock)
    f?.()
    for (let k = 0; k < 6; k++) await Promise.resolve()
  }
}
const open = async (spot) => {
  picked = []
  map = makeRiverValley(document.getElementById('host'), {
    calm: false,
    spot,
    onPick: (town, again) => picked.push([town?.id ?? null, !!again]),
  })
  await run(0.2)
}

beforeEach(() => {
  document.body.innerHTML = '<div id="host"></div>'
  frames = []
  clock = 0
  vi.stubGlobal('requestAnimationFrame', (f) => frames.push(f))
  const pen = new Proxy({}, { get: () => () => undefined, set: () => true })
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(pen)
})
afterEach(() => {
  map?.dispose()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe('the ride between any two landing stages', () => {
  const rides = SPOTS.flatMap((a) => SPOTS.filter((b) => b !== a).map((b) => [a, b]))
  it.each(rides)('from %s to %s', async (from, to) => {
    await open(from)
    const { S } = map
    expect(map.where).toBe(from)
    expect([S.hx, S.hz]).toEqual(land.HOME[from])
    expect(S.boat).toBe(land.BERTHS[from]) // the steamer is there
    let done = false
    let last = [S.hx, S.hz, S.hy]
    let sailed = 0
    void map.ride(to).then(() => (done = true))
    await run(9, () => {
      const [x, z, y] = [S.hx, S.hz, S.hy]
      // never lifted, dropped or thrown from one place to another
      expect(Math.hypot(x - last[0], z - last[1])).toBeLessThan(0.25)
      expect(Math.abs(y - 0.06 - land.PIER)).toBeLessThan(0.03)
      last = [x, z, y]
      expect(S.boat).toBeGreaterThanOrEqual(land.REACH[0])
      expect(S.boat).toBeLessThanOrEqual(land.REACH[1])
      if (S.on === 'boat') {
        const seat = land.aboard(S.boat, 0, land.BOAT.seat)
        expect(Math.hypot(x - seat[0], z - seat[1])).toBeLessThan(1e-6)
        sailed++
      } else if (S.boat !== land.BERTHS[from]) {
        // rolling off
        expect(S.boat).toBeCloseTo(land.BERTHS[to], 6)
      }
    })
    expect(done).toBe(true)
    expect(sailed).toBeGreaterThan(25)
    expect(map.where).toBe(to)
    expect(map.busy).toBe(false)
    expect(Math.hypot(S.hx - land.HOME[to][0], S.hz - land.HOME[to][1])).toBeLessThan(1e-6)
  })

  it('turns the wheels the other way round going down the river', async () => {
    const turned = async (from, to) => {
      await open(from)
      const before = map.S.paddleA
      void map.ride(to)
      await run(9)
      const by = map.S.paddleA - before
      map.dispose()
      return Math.sign(by)
    }
    expect(await turned('port-ledger', 'hearthbake')).toBe(-1)
    expect(await turned('hearthbake', 'port-ledger')).toBe(1)
  })

  it('goes nowhere to where AST-3R is, or to a town with no stage, and there and back again', async () => {
    await open('port-ledger')
    await map.ride('port-ledger')
    await map.ride('cogsworth')
    expect([map.where, map.busy]).toEqual(['port-ledger', false])
    for (const to of ['hearthbake', 'port-ledger', 'spaceport']) {
      void map.ride(to)
      await run(9)
      expect(map.where).toBe(to)
    }
  })

  it('GF-25: a tap hurries it', async () => {
    await open('hearthbake')
    void map.ride('port-ledger')
    map.skip()
    await run(2)
    expect([map.where, map.busy]).toEqual(['port-ledger', false])
  })
})

describe('the names on the map', () => {
  const box = (tag) => {
    const [, x, y] = /translate\(([-\d.]+)px, ?([-\d.]+)px/.exec(tag.style.transform)
    const built = tag.className.includes('built')
    // about what the letters take (game.css): there is no layout here
    const [w, h] = [tag.textContent.length * (built ? 10 : 8.6) + 26, built ? 38 : 29]
    return [x - w / 2, +y, +x + w / 2, +y + h].map(Number)
  }
  const pinBox = (pin) => {
    const [, x, y] = /translate\(([-\d.]+)px, ?([-\d.]+)px/.exec(pin.style.transform)
    return [x - 16, y - 39, +x + 16, +y].map(Number)
  }

  it.each([
    [360, 780],
    [400, 860],
    [400, 927],
    [927, 400],
    [780, 360],
    [891, 924],
    [924, 891],
    [1366, 768],
  ])('and the pins over the open towns lie clear of each other at %i by %i', async (w, h) => {
    vi.stubGlobal('innerWidth', w)
    vi.stubGlobal('innerHeight', h)
    await open('spaceport')
    const tags = [...document.querySelectorAll('.tag')]
    const pins = [...document.querySelectorAll('.pin')]
    expect(tags.filter((t) => t.className.includes('built')).map((t) => t.textContent)).toEqual([
      'Octus Valley',
      'Port Myriad',
    ])
    expect(pins).toHaveLength(2)
    await run(1.5, () => {
      const all = [
        ...tags.map((t) => [t.textContent, box(t)]),
        ...pins.map((p, i) => [`pin ${i}`, pinBox(p)]),
      ]
      for (const [i, [name, a]] of all.entries()) {
        expect(a[0], name).toBeGreaterThanOrEqual(-30)
        expect(a[2], name).toBeLessThanOrEqual(w + 30)
        expect(a[3], name).toBeLessThanOrEqual(h)
        for (const [other, b] of all.slice(i + 1))
          expect(
            a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3],
            `${name} over ${other}`,
          ).toBe(false)
      }
    })
  })

  it('pick a town once, and tell the game which', async () => {
    await open('spaceport')
    const press = (name) =>
      [...document.querySelectorAll('.tag')].find((t) => t.textContent === name).click()
    press('Port Myriad')
    press('Port Myriad')
    expect(picked).toEqual([['port-ledger', false]])
    map.unpick()
    press('Octus Valley')
    expect(picked.slice(1)).toEqual([
      [null, false],
      ['hearthbake', false],
    ])
  })
})
