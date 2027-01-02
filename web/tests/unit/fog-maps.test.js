// What is closed on the maps, and how it opens before the player's eyes (specs/towns-and-stalls.md TS-63, TS-64, TS-67). No picture is
// drawn here (../town-stand.js).
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { makeRiverValley } from '../../src/places/river-valley/river-valley.js'
import { makeStarChart } from '../../src/places/star-chart/star-chart.js'
import { run } from '../town-stand.js'

vi.mock('three', async (real) => (await import('../town-stand.js')).noGraphics(real))

const host = () => document.getElementById('host')
let place, said
beforeEach(() => {
  said = []
})
afterEach(() => place?.dispose())

describe('a closed road on a world’s map', () => {
  const way = (from, to, lit) => ({ from, to, takes: 3, lit })
  const open = async (roads, closed, more = {}) => {
    const env = { roads, closed, lit: {} }
    place = makeRiverValley(host(), {
      calm: false,
      spot: 'hearthbake',
      isOpen: (id) => !env.closed.includes(id),
      roads: () => env.roads,
      lit: (from, to) => env.lit[`${from}>${to}`] ?? 0,
      onPick: (town) => said.push(town?.id ?? null),
      onStep: (what, lit) => said.push(what === 'lantern' ? `lantern ${lit}` : what),
      ...more,
    })
    await run(0.3)
    return env
  }
  const signs = () => [...host().querySelectorAll('.sign')].map((b) => b.getAttribute('aria-label'))
  const pins = () => host().querySelectorAll('.pin').length
  const START = [way('hearthbake', 'cogsworth', 2), way('port-ledger', 'compass-point', 0)],
    SHUT = ['cogsworth', 'compass-point', 'fairgrounds']

  it('TS-63: has a board that says so, and is a button that picks the town beyond', async () => {
    await open(START, SHUT)
    expect(signs()).toEqual([
      'The road to Evenwheel: too foggy. Lanterns lit: 2 of 3',
      'The road to Eulerwick: too foggy. Lanterns lit: 0 of 3',
    ])
    expect(pins()).toBe(2)
    host().querySelector('.sign').click()
    await run(1)
    expect(said).toEqual(['cogsworth'])
  })

  it('TS-64: the lanterns are lit one by one, and with the last one the fog goes and the next road shows', async () => {
    const env = await open([way('hearthbake', 'cogsworth', 1), START[1]], SHUT)
    env.closed = ['compass-point', 'fairgrounds']
    env.roads = [START[1], way('cogsworth', 'fairgrounds', 0)]
    env.lit = { 'hearthbake>cogsworth': 3 }
    let done = false
    void place.refresh().then(() => (done = true))
    await run(1)
    place.pick('hearthbake') // not while it is going on
    expect(said).not.toContain('hearthbake')
    await run(9)
    expect([done, said]).toEqual([true, ['lantern 2', 'lantern 3', 'open']])
    expect(signs().map((s) => s.slice(0, 22))).toEqual([
      'The road to Eulerwick:',
      'The road to Fourfair: ',
    ])
    expect(pins()).toBe(3)
    place.pick('cogsworth')
    await run(1)
    expect(said.at(-1)).toBe('cogsworth')
  })

  it('TS-64: a town with two roads opens by the one whose lanterns are all lit, and the view is there to see it', async () => {
    const wheel = way('cogsworth', 'fairgrounds', 2),
      wick = way('compass-point', 'fairgrounds', 0)
    const env = await open([wheel, wick], ['fairgrounds'])
    env.closed = []
    env.roads = []
    env.lit = { 'cogsworth>fairgrounds': 2, 'compass-point>fairgrounds': 3 }
    const seen = []
    void place.refresh()
    await run(9, () => {
      if (said.length > seen.length) seen.push([said.at(-1), Math.round(place.V.x)])
    })
    expect(said).toEqual(['lantern 1', 'lantern 2', 'lantern 3', 'open'])
    for (const [, x] of seen) expect(x).toBeGreaterThan(10) // Eulerwick's road, in the east
  })

  it('TS-64: where one road gained a lantern and another opened, each is looked at in turn', async () => {
    const env = await open(START, SHUT)
    env.closed = ['compass-point', 'fairgrounds']
    env.roads = [way('port-ledger', 'compass-point', 1)]
    env.lit = { 'hearthbake>cogsworth': 3 }
    const seen = []
    void place.refresh()
    await run(12, () => {
      if (said.length > seen.length) seen.push([said.at(-1), place.V.x > 0 ? 'east' : 'west'])
    })
    expect(seen).toEqual([
      ['lantern 1', 'east'],
      ['lantern 3', 'west'],
      ['open', 'west'],
    ])
  })

  it('nothing happens where nothing was earned, and with motion reduced it is there at once', async () => {
    const env = await open(START, SHUT, { calm: true })
    await Promise.all([place.refresh(), run(0.1)])
    expect(said).toEqual([])
    env.closed = ['compass-point', 'fairgrounds']
    env.roads = [START[1]]
    await Promise.all([place.refresh(), run(1)])
    expect(pins()).toBe(3)
  })

  it('in Explore there is no fog', async () => {
    place = makeRiverValley(host(), { calm: false, onPick: () => undefined })
    await run(0.3)
    expect([signs(), pins()]).toEqual([[], 5])
  })
})

describe('the star chart', () => {
  const open = async (worlds, more = {}) => {
    const env = { worlds }
    place = makeStarChart(host(), {
      calm: false,
      start: 'stars',
      at: 4,
      isOpen: (n) => env.worlds.includes(n),
      onPick: (world) => said.push(world?.n ?? null),
      onTrip: (world) => said.push(`trip ${world.n}`),
      ...more,
    })
    await run(0.3)
    return env
  }
  const tags = () => [...host().querySelectorAll('.tag')]
  const named = () => tags().flatMap((b) => (b.textContent ? [b.textContent] : []))

  it('TS-67: only open worlds have a name, and the others tell a screen reader nothing but that they are lost', async () => {
    await open([4])
    expect(named()).toEqual(['Tessera'])
    expect(tags()[3].getAttribute('aria-label')).toBe('World 4, Tessera, grade 4')
    expect(tags()[8].getAttribute('aria-label')).toBe('A world lost in the fog, grade 9')
    tags()[8].click()
    await run(1)
    expect(said).toEqual([9]) // it is looked at from here
    place.unpick()
    await run(1)
    said = []
    place.pick(4)
    await run(1)
    expect(said).toEqual([4])
  })

  it('TS-67: an open world is as big as a closed one', async () => {
    await open([4, 9])
    const sizes = place.worlds.map((s) => s.w.size)
    expect(Math.max(...sizes) / Math.min(...sizes)).toBeLessThan(1.3)
    for (const i of [3, 8]) expect(sizes[i]).toBeLessThanOrEqual(Math.max(...sizes.toSpliced(i, 1)))
  })

  it('TS-64: a world that was earned comes forward out of the fog, and then it has its name', async () => {
    const env = await open([4])
    const nine = place.worlds[8],
      where = place.worlds.map((s) => s.g.position.toArray())
    expect(nine.out).toBe(0)
    expect(nine.spin.position.z).toBeLessThan(-4) // behind the fog
    env.worlds = [4, 9]
    let done = false
    void place.refresh(true).then(() => (done = true))
    let last = nine.spin.position.z
    await run(3, () => {
      expect(nine.spin.position.z).toBeGreaterThanOrEqual(last)
      last = nine.spin.position.z
    })
    expect([done, nine.out, nine.spin.position.z + 0]).toEqual([true, 1, 0])
    expect(named()).toEqual(['Tessera', 'Equilibria'])
    // and the galaxy stays as it is
    expect(place.worlds.map((s) => s.g.position.toArray())).toEqual(where)
  })

  it('with motion reduced it is out at once, and one that closes is back in it', async () => {
    const env = await open([4], { calm: true })
    env.worlds = [4, 9]
    await place.refresh(true)
    expect([place.worlds[8].out, named()]).toEqual([1, ['Tessera', 'Equilibria']])
    env.worlds = [4]
    await place.refresh()
    expect([place.worlds[8].out, named()]).toEqual([0, ['Tessera']])
  })
})
