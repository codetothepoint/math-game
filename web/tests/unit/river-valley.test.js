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

vi.setConfig({ testTimeout: 20_000 }) // each opens the whole map, some of them three times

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
    expect(S.boat).toBe(land.BERTHS[S.way][from]) // the steamer is there
    const boat = () => land.WAYS[S.way].boatAt(S.boat)
    let [bx, bz, turn] = boat()
    const way = land.wayOf(from, to)
    const [berths, reach] = [land.BERTHS[way], land.REACH[way]]
    let done = false
    let last = [S.hx, S.hz, S.hy]
    let sailed = 0
    void map.ride(to).then(() => (done = true))
    // the way by sea is twice as long, and goes evenly, so it is a little faster in the rivers' bends
    const turns = [from, to].includes('compass-point') ? 0.14 : 0.12
    await run(12, () => {
      const [x, z, y] = [S.hx, S.hz, S.hy]
      // never lifted, dropped or thrown from one place to another
      expect(Math.hypot(x - last[0], z - last[1])).toBeLessThan(0.32)
      expect(Math.abs(y - 0.06 - land.PIER)).toBeLessThan(0.03)
      last = [x, z, y]
      // and nor is the steamer, which bends round without a jerk. Both its ends are alike, so half a turn is none
      const [u, v, a] = boat()
      expect(Math.hypot(u - bx, v - bz)).toBeLessThan(0.32)
      expect(Math.abs(Math.sin(a - turn))).toBeLessThan(turns)
      ;[bx, bz, turn] = [u, v, a]
      if (S.on === 'boat') {
        expect(S.way).toBe(way)
        expect(S.boat).toBeGreaterThan(reach[0] - 1e-9)
        expect(S.boat).toBeLessThan(reach[1] + 1e-9)
        const seat = land.WAYS[way].aboard(S.boat, 0, land.BOAT.seat)
        expect(Math.hypot(x - seat[0], z - seat[1])).toBeLessThan(1e-6)
        sailed++
      } else if (Math.hypot(x - land.HOME[from][0], z - land.HOME[from][1]) > 1e-6) {
        // rolling on or off: it lies still, with its deck at the stage
        const at = sailed ? to : from
        expect(S.boat).toBeCloseTo(berths[at], 6)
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
      await run(12)
      const by = map.S.paddleA - before
      map.dispose()
      return Math.sign(by)
    }
    expect(await turned('port-ledger', 'hearthbake')).toBe(1)
    expect(await turned('hearthbake', 'port-ledger')).toBe(-1)
    expect(await turned('port-ledger', 'cogsworth')).toBe(1)
    expect(await turned('port-ledger', 'fairgrounds')).toBe(1)
    expect(await turned('port-ledger', 'compass-point')).toBe(-1)
    expect(await turned('compass-point', 'port-ledger')).toBe(1)
    // between Evenwheel and Fourfair its bow points upriver, so it backs down
    expect(await turned('cogsworth', 'fairgrounds')).toBe(1)
    expect(await turned('fairgrounds', 'cogsworth')).toBe(-1)
  })

  it.each([
    ['spaceport', 'hearthbake', 3.9, 8],
    ['port-ledger', 'cogsworth', 4, 8],
    ['spaceport', 'cogsworth', 4, 8],
    ['hearthbake', 'cogsworth', 4, 8.5],
    ['fairgrounds', 'cogsworth', 3.9, 8],
    ['port-ledger', 'fairgrounds', 3.9, 8],
    ['spaceport', 'fairgrounds', 4, 8],
    ['hearthbake', 'fairgrounds', 4, 8.5],
    // round by sea
    ['port-ledger', 'compass-point', 5, 10],
    ['compass-point', 'fairgrounds', 5, 10],
    ['cogsworth', 'compass-point', 5, 10],
    ['compass-point', 'spaceport', 5, 10],
    ['hearthbake', 'compass-point', 5, 10],
  ])('from %s to %s takes between %d and %d seconds', async (from, to, least, most) => {
    await open(from)
    const began = clock
    let took = null
    void map.ride(to).then(() => (took = (clock - began) / 1000))
    await run(12)
    expect(took).toBeGreaterThan(least)
    expect(took).toBeLessThan(most)
  })

  it('goes nowhere to where AST-3R is, or to a place with no stage, and there and back again', async () => {
    await open('port-ledger')
    await map.ride('port-ledger')
    await map.ride('functions')
    expect([map.where, map.busy]).toEqual(['port-ledger', false])
    for (const to of [
      'hearthbake',
      'port-ledger',
      'cogsworth',
      'spaceport',
      'cogsworth',
      'port-ledger',
      'fairgrounds',
      'cogsworth',
      'fairgrounds',
      'port-ledger',
      'fairgrounds',
      'hearthbake',
      'fairgrounds',
      'spaceport',
      'compass-point',
      'cogsworth',
      'compass-point',
      'port-ledger',
      'compass-point',
      'fairgrounds',
      'compass-point',
      'hearthbake',
      'compass-point',
      'spaceport',
    ]) {
      void map.ride(to)
      await run(12)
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
    // a name off the window's edge is kept in it by its size
    const size = (el) => {
      const built = el.className.includes('built')
      return [el.textContent.length * (built ? 10 : 8.6) + 26, built ? 38 : 29]
    }
    vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockImplementation(function () {
      return size(this)[0]
    })
    vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockImplementation(function () {
      return size(this)[1]
    })
    await open('spaceport')
    const tags = [...document.querySelectorAll('.tag')]
    const pins = [...document.querySelectorAll('.pin')]
    expect(tags.filter((t) => t.className.includes('built')).map((t) => t.textContent)).toEqual([
      'Octus Valley',
      'Port Myriad',
      'Evenwheel',
      'Fourfair',
      'Eulerwick',
    ])
    expect(pins).toHaveLength(5)
    await run(1.5, () => {
      const all = [
        ...tags.map((t) => [t.textContent, box(t)]),
        // a pin goes off the window with its town
        ...pins
          .map((p, i) => [`pin ${i}`, pinBox(p)])
          .filter(([, b]) => b[0] < w && b[2] > 0 && b[1] < h && b[3] > 0),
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

// places.md §1, "How much of it shows"
describe('the view of the map', () => {
  const canvas = () => document.querySelector('canvas.space')
  const finger = (type, x, y, id = 1) =>
    canvas().dispatchEvent(
      new PointerEvent(type, { clientX: x, clientY: y, pointerId: id, bubbles: true }),
    )
  const size = (w, h) => {
    vi.stubGlobal('innerWidth', w)
    vi.stubGlobal('innerHeight', h)
  }
  /** How far it shows from the middle, across and down. */
  const shows = () => [innerWidth / map.V.ppu / 2, innerHeight / map.V.ppu / Math.sin(0.8) / 2]

  it.each([
    [780, 360],
    [927, 400],
    [1366, 768],
    [924, 891],
    [891, 924],
  ])('has every town in it at %i by %i, wherever AST-3R is', async (w, h) => {
    size(w, h)
    for (const spot of SPOTS) {
      await open(spot)
      const [a, b] = shows()
      for (const t of [...land.TOWNS, land.PORT]) {
        expect(Math.abs(t.x - map.V.x)).toBeLessThan(a - 1.5)
        expect(Math.abs(t.z - map.V.z)).toBeLessThan(b - 1.5)
      }
      map.dispose()
    }
  })

  it('opens on AST-3R in an upright window, and goes back to it after a ride', async () => {
    size(400, 927)
    await open('spaceport')
    const on = () => {
      expect(Math.abs(map.S.hx - map.V.x)).toBeLessThan(shows()[0] - 1)
      expect(Math.abs(map.S.hz - map.V.z)).toBeLessThan(shows()[1] - 1)
    }
    on()
    finger('pointerdown', 300, 500)
    finger('pointermove', 100, 500)
    finger('pointerup', 100, 500)
    await run(0.1)
    expect(map.S.hx).toBeLessThan(map.V.x - 8) // moved off it
    void map.ride('port-ledger')
    await run(12)
    on()
  })

  it('moves with one finger, comes closer with two, and stops at the edges of the land', async () => {
    size(400, 927)
    await open('spaceport')
    const { x, ppu } = map.V
    finger('pointerdown', 300, 500)
    finger('pointermove', 200, 500)
    await run(0.1)
    expect(map.V.x).toBeCloseTo(x + 100 / ppu, 3)
    finger('pointerup', 200, 500)
    expect(picked).toEqual([]) // that was no tap
    for (let i = 0; i < 9; i++) {
      finger('pointerdown', 390, 500)
      finger('pointermove', 5, 500)
      finger('pointerup', 5, 500)
    }
    await run(0.1)
    expect(map.V.x).toBeLessThan(25)
    finger('pointerdown', 150, 400, 1)
    finger('pointerdown', 250, 400, 2)
    finger('pointermove', 350, 400, 2)
    await run(0.1)
    expect(map.V.ppu).toBeCloseTo(ppu * 2, 3)
    finger('pointerup', 150, 400, 1)
    finger('pointerup', 350, 400, 2)
    expect(picked).toEqual([])
  })

  it('says which way a town is that is off the window, and only then', async () => {
    size(500, 700)
    await open('spaceport')
    const check = async () => {
      await run(0.1)
      const [a, b] = shows()
      for (const t of land.TOWNS) {
        const tag = [...document.querySelectorAll('.tag')].find((e) => e.textContent === t.name)
        const said = ['east', 'west', 'north', 'south'].filter((w) => tag.classList.contains(w))
        const [dx, dz] = [t.x - map.V.x, t.z - map.V.z]
        const over = { east: dx - a, west: -dx - a, south: dz - b, north: -dz - b }
        // the way it is furthest off, measured as the screen shows it
        for (const w of ['south', 'north']) over[w] *= Math.sin(0.8)
        const most = Object.keys(over).sort((p, q) => over[q] - over[p])[0]
        expect(said, t.name).toEqual(over[most] > 0 ? [most] : [])
      }
    }
    await check()
    // closer, so that towns are off every side
    finger('pointerdown', 200, 300, 1)
    finger('pointerdown', 260, 300, 2)
    finger('pointermove', 330, 300, 2)
    finger('pointerup', 200, 300, 1)
    finger('pointerup', 330, 300, 2)
    for (const [dx, dy] of [
      [0, 0],
      [-400, 0],
      [-400, 0],
      [0, 300],
      [0, 300],
      [300, 0],
    ]) {
      finger('pointerdown', 250, 350)
      finger('pointermove', 250 + dx, 350 + dy)
      finger('pointerup', 250 + dx, 350 + dy)
      await check()
    }
  })

  it.each([
    [320, 640],
    [400, 927],
    [1400, 1400],
    [2200, 900],
  ])('never goes so far out at %i by %i that the land or the sea ends', async (w, h) => {
    size(w, h)
    await open('spaceport')
    const wheel = new WheelEvent('wheel', { deltaY: 9000 })
    Object.defineProperties(wheel, { clientX: { value: w / 2 }, clientY: { value: h / 2 } }) // it has none here
    canvas().dispatchEvent(wheel)
    await run(0.1)
    const [a, b] = shows()
    expect(a).toBeLessThan(34)
    expect(map.V.z - b).toBeGreaterThan(-34)
    expect(map.V.z + b).toBeLessThan(26)
  })

  it('moves by a finger that comes down on a name too, and a tap there still picks', async () => {
    size(400, 927)
    await open('spaceport')
    const tag = [...document.querySelectorAll('.tag')].find((e) => e.textContent === 'Octus Valley')
    const on = (type, x) =>
      tag.dispatchEvent(
        new PointerEvent(type, { clientX: x, clientY: 400, pointerId: 1, bubbles: true }),
      )
    const { x } = map.V
    on('pointerdown', 200)
    on('pointermove', 203)
    on('pointerup', 203)
    expect(map.V.x).toBe(x)
    expect(picked).toEqual([]) // that is the click's to do, so that it is done once
    tag.click()
    expect(picked).toEqual([['hearthbake', false]])
    map.unpick()
    await run(1)
    on('pointerdown', 200)
    on('pointermove', 100)
    on('pointerup', 100)
    await run(0.1)
    expect(map.V.x).toBeGreaterThan(x + 3)
  })

  it('still takes a tap on a town for what it is', async () => {
    size(927, 400)
    await open('spaceport')
    const at = land.TOWNS.find((t) => t.id === 'port-ledger')
    const x = 463.5 + (at.x - map.V.x) * map.V.ppu
    const y = 200 + (at.z - map.V.z) * map.V.ppu * Math.sin(0.8)
    finger('pointerdown', x, y)
    finger('pointermove', x + 4, y + 3) // a thumb is never quite still
    finger('pointerup', x + 4, y + 3)
    expect(picked).toEqual([['port-ledger', false]])
  })
})
