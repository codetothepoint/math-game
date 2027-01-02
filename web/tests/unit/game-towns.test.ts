// specs/game-flow.md GF-04, GF-05, GF-06, GF-11, GF-21, and specs/towns-and-stalls.md TS-24: the game round two towns. The
// drawn places are stand-ins here that only keep count; the browser tests play the real ones.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { findStall, findTown, findWorld, WORLDS, type WorldsData } from '../../src/data/worlds.ts'
import { mountGame } from '../../src/game/game.ts'
import { createSaveStore, newSave, saveIn, type Save, type SaveStore } from '../../src/game/save.ts'
import { offerFrom } from '../../src/game/offer.ts'
import { createTownStore } from '../../src/game/town-store.ts'
import { TOWNS } from '../../src/game/worlds.ts'
import type { TownEnv, TownPlace } from '../../src/places/town.ts'
import type { ClosedRoad } from '../../src/places/world-map/world-map.js'
import type { Sound } from '../../src/sound/player.ts'
import { DEFAULTS } from '../../src/sound/settings.ts'
import { BUILT_STALLS, isBuilt } from '../../src/stalls/registry.ts'
import type { StallHost } from '../../src/stalls/types.ts'
import { BUILT_GAMES } from '../../src/town-games/registry.ts'

interface MapEnv {
  spot: string
  onReady(): void
  onPick(town: unknown, again?: boolean): void
  isOpen(town: string): boolean
  roads(): readonly ClosedRoad[]
}
interface ChartEnv {
  start: string
  at: number
  onReady(): void
  onPick(world: unknown, globe?: unknown): void
  onTrip(world: unknown): void
  onLost(): void
  isOpen(world: number): boolean
}
const seen = vi.hoisted(() => ({
  chart: null as unknown,
  /** The worlds the ship waited beside as the chart opened from the menu. */
  waits: [] as number[],
  /** Where the ship went along the route. */
  trips: [] as number[],
  landed: [] as number[],
  maps: [] as number[],
  map: null as unknown,
  /** What each map, and the chart, showed when it was opened, before anything new happened on it. */
  before: [] as unknown[],
  rides: [] as string[],
  town: null as unknown,
  made: [] as string[],
  arrived: 0,
  boarding: false,
}))
const chart = () => seen.chart as ChartEnv
const map = () => seen.map as MapEnv
const town = () => seen.town as TownEnv

vi.mock('../../src/places/star-chart/star-chart.js', () => ({
  makeStarChart: (_: unknown, env: ChartEnv) => {
    seen.chart = env
    seen.before.push([5, 9].filter((n) => env.isOpen(n)))
    setTimeout(() => {
      env.onReady()
    }, 0)
    return {
      hero: { setMood: () => undefined },
      toStars: (n: number) => {
        seen.waits.push(n)
        return Promise.resolve()
      },
      refresh: () => Promise.resolve(),
      travel: (n: number) => {
        seen.trips.push(n)
        fly(n)
        return Promise.resolve()
      },
      toMenu: () => Promise.resolve(),
      land: (n: number) => {
        seen.landed.push(n)
        return Promise.resolve()
      },
      unpick: () => false,
      skip: () => undefined,
      pause: () => undefined,
      dispose: () => undefined,
    }
  },
}))
const aMap = vi.hoisted(() => (world: number) => (_: unknown, env: MapEnv) => {
  seen.map = env
  seen.maps.push(world)
  seen.before.push(env.roads())
  let where = env.spot
  setTimeout(() => {
    env.onReady()
  }, 0)
  return {
    get where() {
      return where
    },
    land: () => Promise.resolve(),
    ride: (to: string) => {
      seen.rides.push(`${where} to ${to}`)
      where = to
      return Promise.resolve()
    },
    leave: () => Promise.resolve(),
    unpick: () => false,
    refresh: () => Promise.resolve(),
    skip: () => undefined,
    dispose: () => undefined,
  }
})
vi.mock('../../src/places/river-valley/river-valley.js', () => ({ makeRiverValley: aMap(4) }))
vi.mock('../../src/places/world-09/map.js', () => ({ makeWorld9Map: aMap(9) }))
const standIn = vi.hoisted(() => (id: string) => (_: unknown, env: TownEnv): TownPlace => {
  seen.town = env
  seen.made.push(id)
  const [, , dir] = env.at ?? [0, 0, 0]
  let [x, z] = env.at ?? [0, 0]
  setTimeout(() => {
    env.onReady()
  }, 0)
  return {
    where: () => ({ x, z, dir, stall: env.stall, game: null }),
    busy: () => seen.boarding,
    boarding: () => seen.boarding,
    stall: () => null,
    leaveStall: () => undefined,
    arrive: () => {
      seen.arrived++
      ;[x, z] = [x + 1.6, z + 1]
    },
    stop: () => undefined,
    probe: null as never,
  }
})
vi.mock('../../src/places/hearthbake/hearthbake.js', () => ({
  makeHearthbake: standIn('hearthbake'),
}))
vi.mock('../../src/places/port-ledger/port-ledger.js', () => ({
  makePortLedger: standIn('port-ledger'),
}))
vi.mock('../../src/places/cogsworth/cogsworth.js', () => ({
  makeCogsworth: standIn('cogsworth'),
}))
vi.mock('../../src/places/fairgrounds/fairgrounds.js', () => ({
  makeFairgrounds: standIn('fairgrounds'),
}))
vi.mock('../../src/places/compass-point/compass-point.js', () => ({
  makeCompassPoint: standIn('compass-point'),
}))
vi.mock('../../src/places/growth/growth.js', () => ({ makeGrowth: standIn('growth') }))

const sound: Sound = {
  play: () => undefined,
  get: () => DEFAULTS,
  change: () => undefined,
  music: () => 'playing',
  watch: () => () => undefined,
  begin: () => undefined,
  rest: () => undefined,
}
let store: SaveStore
let stop: () => void
const root = (): ShadowRoot => document.querySelector('.game')!.shadowRoot!
const $ = (id: string): HTMLElement => root().getElementById(id)!
const start = (
  save?: Save,
  registry = BUILT_STALLS,
  opening: 'menu' | 'playing' = 'menu',
  data: WorldsData = WORLDS,
): void => {
  store = createSaveStore(localStorage)
  if (save) store.save(save)
  document.body.innerHTML = '<div id="app"></div>'
  stop = mountGame(document.getElementById('app')!, {
    store,
    towns: createTownStore(localStorage),
    sound,
    registry,
    games: BUILT_GAMES,
    data,
    opening,
  })
}
/** The way out is there, so the move is over. */
const at = (label: string): Promise<void> =>
  vi.waitFor(
    () => {
      expect([$('up').hidden, $('up').getAttribute('aria-label')]).toEqual([false, label])
    },
    { timeout: 4000 },
  )
const atMenu = (): Promise<void> =>
  vi.waitFor(() => {
    expect($('title').hidden).toBe(false)
  })
const go = (): HTMLElement => $('card').querySelector<HTMLElement>('.big:not(.keep)')!
const pick = (id: string, again?: boolean, world = 4): void => {
  map().onPick(findTown(findWorld(WORLDS, world)!, id), again)
}
/** Picks a world on the star chart. */
const fly = (n: number): void => {
  const { name, about } = findWorld(WORLDS, n)!
  chart().onPick({ n, name, line: about })
}

/** New, and then a grade. */
const grade = (n: number): HTMLButtonElement =>
  $('twelve').querySelectorAll<HTMLButtonElement>('button')[n - 1]!

beforeEach(() => {
  localStorage.clear()
  Object.assign(seen, {
    chart: null,
    waits: [],
    trips: [],
    landed: [],
    maps: [],
    map: null,
    before: [],
    rides: [],
    town: null,
    made: [],
    arrived: 0,
    boarding: false,
  })
  vi.spyOn(window, 'matchMedia').mockReturnValue({ matches: true } as MediaQueryList)
})
afterEach(() => {
  stop()
  vi.restoreAllMocks()
})

/** From before the grades, so everything there was is open. */
const PORT: Save = {
  ...saveIn('port-ledger'),
  where: { place: 'town', town: 'port-ledger', stall: null },
  stands: { hearthbake: { x: 1, z: 2, dir: 0.5 }, 'port-ledger': { x: 8, z: 9, dir: 1 } },
}

describe('the game with two towns', () => {
  it('GF-04: New stops at the star chart, then at the spaceport, and goes nowhere until a place is picked', async () => {
    start()
    await atMenu()
    $('new').click()
    expect(store.load()).toBeNull() // not before a grade is picked
    grade(4).click()
    expect(store.load()?.where).toEqual({ place: 'stars' })
    await at('Back to the start menu')
    await new Promise((ok) => setTimeout(ok, 300))
    await at('Back to the start menu')
    expect([seen.waits, seen.landed, seen.maps]).toEqual([[4], [], []])
    expect($('card').hidden).toBe(true)
    expect(store.load()?.where).toEqual({ place: 'stars' })
    fly(4)
    go().click()
    await at('Back to the star chart')
    expect(store.load()?.where).toEqual({ place: 'valley', spot: 'spaceport' })
    expect(map().spot).toBe('spaceport')
    expect([seen.landed, seen.rides, seen.made]).toEqual([[4], [], []])
    const line = $('opening')
    expect([line.textContent, line.classList.contains('gone')]).toEqual([
      'Where to first? Tap a town',
      false,
    ])
    pick('hearthbake')
    expect(line.classList.contains('gone')).toBe(true)
    go().click()
    await at('Back to the map')
    expect(seen.rides).toEqual(['spaceport to hearthbake'])
    expect(town()).toMatchObject({ name: 'Octus Valley', newcomer: true, stall: null })
    expect([seen.arrived, seen.made]).toEqual([1, ['hearthbake']])
    expect(store.load()?.where).toEqual({ place: 'town', town: 'hearthbake', stall: null })
  })

  it('TS-55: going aboard in a town opens the map there, and Resume still goes back to the town', async () => {
    start(PORT)
    await atMenu()
    $('resume').click()
    await at('Back to the map')
    expect($('opening').classList.contains('gone')).toBe(true)
    town().onBoard()
    await at('Back to the star chart')
    expect(map().spot).toBe('port-ledger')
    expect($('opening').classList.contains('gone')).toBe(true) // only a new game's map says what to do
    expect(store.load()?.where).toEqual(PORT.where)
    pick('hearthbake')
    expect(go().textContent).toBe('Ride there')
  })

  it.each(['the chevron', 'Escape', 'the back gesture'])(
    'TS-55: %s while AST-3R goes aboard asks for nothing more than the map',
    async (how) => {
      start(PORT)
      await atMenu()
      $('resume').click()
      await at('Back to the map')
      seen.boarding = true
      if (how === 'the chevron') $('up').click()
      else if (how === 'Escape') dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
      else history.back()
      await new Promise((ok) => setTimeout(ok, 300))
      town().onBoard()
      seen.boarding = false
      await at('Back to the star chart')
      await new Promise((ok) => setTimeout(ok, 700))
      await at('Back to the star chart')
    },
  )

  it('GF-04, GF-05: closed before the first landing, a new game comes back at the star chart', async () => {
    start()
    await atMenu()
    $('new').click()
    grade(9).click()
    await at('Back to the start menu')
    stop()
    start()
    await atMenu()
    expect($('resume').textContent).toContain('Star chart')
    $('resume').click()
    await at('Back to the start menu')
    expect([seen.waits, seen.landed, seen.maps]).toEqual([[9, 9], [], []])
    // and what is done from there is saved
    fly(9)
    go().click()
    await at('Back to the star chart')
    expect(store.load()?.where).toEqual({ place: 'valley', spot: 'spaceport', world: 9 })
  })

  it('GF-02, GF-04: a page the phone put away at the star chart opens there again', async () => {
    start(newSave(), BUILT_STALLS, 'playing')
    await at('Back to the start menu')
    expect([chart().start, chart().at, seen.maps]).toEqual(['stars', 4, []])
  })

  it('GF-04: closed before the first ride, a new game is still told where to go; on the way out it isn’t', async () => {
    start({ ...newSave(), where: { place: 'valley', spot: 'spaceport' } })
    await atMenu()
    $('resume').click()
    await at('Back to the star chart')
    expect($('opening').classList.contains('gone')).toBe(false)
    $('up').click()
    expect($('opening').classList.contains('gone')).toBe(true)
  })

  it('TS-24: either town can be ridden to from the other, and each remembers where AST-3R stood', async () => {
    start({
      ...PORT,
      where: { place: 'town', town: 'hearthbake', stall: null },
      stands: { hearthbake: PORT.stands.hearthbake! },
    })
    await atMenu()
    expect($('resume').textContent).toContain('Octus Valley')
    $('resume').click()
    await at('Back to the map')
    expect(town()).toMatchObject({ at: [1, 2, 0.5], newcomer: false })
    $('up').click()
    await at('Back to the star chart')
    expect(map().spot).toBe('hearthbake')

    // the town it came from: only the door
    pick('hearthbake')
    expect([$('card').hidden, go().hidden, go().textContent]).toEqual([false, false, 'Go in'])
    pick('port-ledger')
    expect($('card').textContent).toContain('Port Myriad')
    expect([go().hidden, go().textContent]).toEqual([false, 'Ride there'])
    go().click()
    await at('Back to the map')
    expect(seen.rides).toEqual(['hearthbake to port-ledger'])
    expect(seen.made).toEqual(['hearthbake', 'port-ledger'])
    // off the boat at its own landing stage
    expect(town()).toMatchObject({ name: 'Port Myriad', at: [-3.5, 0, Math.PI / 2] })
    expect(town().newcomer).toBe(true)
    expect(seen.arrived).toBe(1)
    expect(town().games.list.map((g: { id: string }) => g.id)).toEqual([
      'dock-ropes',
      'cat-leftovers',
      'free-cat',
      'crate-octopus',
      'ringing-buoys',
      'napiers-rooster',
      'fussy-gulls',
      'lost-count',
      'pen-pals',
    ]) // its own, and none of Octus Valley's
    dispatchEvent(new Event('pagehide'))
    expect(store.load()).toMatchObject({
      where: { place: 'town', town: 'port-ledger', stall: null },
      stands: {
        hearthbake: { x: 1, z: 2, dir: 0.5 },
        'port-ledger': { x: -1.9, z: 1 },
      },
    })

    $('up').click()
    await at('Back to the star chart')
    expect(map().spot).toBe('port-ledger')
    pick('port-ledger')
    expect(go().textContent).toBe('Go in')
    // a second tap on it is the same as its button
    pick('port-ledger', true)
    await at('Back to the map')
    expect(seen.rides).toHaveLength(1)
    expect(seen.arrived).toBe(1)
    expect(town().at?.slice(0, 2)).toEqual([-1.9, 1])
  })

  it('TS-24: Evenwheel is ridden to and from like the others, and remembered', async () => {
    start(PORT)
    await atMenu()
    $('resume').click()
    await at('Back to the map')
    $('up').click()
    await at('Back to the star chart')
    pick('cogsworth')
    expect($('card').textContent).toContain('Evenwheel')
    expect([go().hidden, go().textContent]).toEqual([false, 'Ride there'])
    go().click()
    await at('Back to the map')
    expect(seen.rides).toEqual(['port-ledger to cogsworth'])
    expect(town()).toMatchObject({
      name: 'Evenwheel',
      newcomer: true,
      at: [33.55, 14, -Math.PI / 2],
    })
    expect(town().games.list.map((g: { id: string }) => g.id)).toEqual([
      'cog-bench',
      'busy-bee',
      'dove-rows',
      'mouse-and-clock',
      'counting-sheep',
      'cabbage-caterpillar',
      'musical-cats',
      'party-tables',
      'pump',
      'number-wall',
      'thirteen-oclock',
      'cuckoo-house',
    ])
    dispatchEvent(new Event('pagehide'))
    expect(store.load()).toMatchObject({
      where: { place: 'town', town: 'cogsworth', stall: null },
      stands: { ...PORT.stands, cogsworth: { x: 35.15, z: 15 } },
    })
    town().onBoard()
    await at('Back to the star chart')
    expect(map().spot).toBe('cogsworth')
    pick('hearthbake')
    go().click()
    await at('Back to the map')
    expect(seen.rides).toEqual(['port-ledger to cogsworth', 'cogsworth to hearthbake'])
    expect(town()).toMatchObject({ name: 'Octus Valley', at: [27.8, 21.7, -Math.PI / 2] })
  })

  it.each([
    ['fairgrounds', 'Fourfair'],
    ['compass-point', 'Eulerwick'],
  ] as const)(
    'TS-24, TS-55: %s, %s, is ridden to and from like the others, and Resume goes back there',
    async (id, name) => {
      start(PORT)
      await atMenu()
      $('resume').click()
      await at('Back to the map')
      $('up').click()
      await at('Back to the star chart')
      pick(id)
      expect($('card').textContent).toContain(name)
      expect([go().hidden, go().textContent]).toEqual([false, 'Ride there'])
      go().click()
      await at('Back to the map')
      const { quay } = TOWNS[id]
      expect(seen.rides).toEqual([`port-ledger to ${id}`])
      expect(seen.made).toEqual(['port-ledger', id])
      expect(town()).toMatchObject({
        name,
        newcomer: true,
        at: [quay.x, quay.z, quay.dir],
      })
      expect(seen.arrived).toBe(1)
      const stands = { ...PORT.stands, [id]: { x: quay.x + 1.6, z: quay.z + 1 } }
      dispatchEvent(new Event('pagehide'))
      expect(store.load()).toMatchObject({
        where: { place: 'town', town: id, stall: null },
        stands,
      })
      town().onBoard()
      await at('Back to the star chart')
      expect(map().spot).toBe(id)
      pick(id)
      expect(go().textContent).toBe('Go in')
      pick('cogsworth')
      go().click()
      await at('Back to the map')
      expect(seen.rides).toEqual([`port-ledger to ${id}`, `${id} to cogsworth`])
      expect(town()).toMatchObject({ name: 'Evenwheel' })
      $('up').click()
      await at('Back to the star chart')
      pick(id)
      go().click()
      await at('Back to the map')
      dispatchEvent(new Event('pagehide'))
      stop()

      start()
      await atMenu()
      expect($('resume').textContent).toContain(name)
      $('resume').click()
      await at('Back to the map')
      expect(town()).toMatchObject({ name, newcomer: false })
      expect(town().at?.slice(0, 2)).toEqual([stands[id]!.x, stands[id]!.z])
    },
  )

  it('GF-05, GF-11: Resume goes back to the town the game was left in, and on the way out nothing changes that', async () => {
    start(PORT)
    await atMenu()
    expect($('resume').textContent).toContain('Port Myriad')
    $('resume').click()
    await at('Back to the map')
    expect(seen.made).toEqual(['port-ledger'])
    expect(town().at).toEqual([8, 9, 1])
    $('up').click()
    await at('Back to the star chart')
    $('up').click()
    await at('Back to the start menu')
    $('up').click()
    await atMenu()
    expect($('resume').textContent).toContain('Port Myriad')
    expect(store.load()).toEqual(PORT)
  })

  it('a town not visited yet starts in its own square', async () => {
    start({ ...PORT, stands: {} })
    await atMenu()
    $('resume').click()
    await at('Back to the map')
    expect(town().at).toEqual([5.7, 2.6, -Math.PI / 2])
  })
})

describe('the game with two worlds', () => {
  const HOLLOW: Save = {
    ...PORT,
    where: { place: 'town', town: 'growth', stall: null },
    stands: { ...PORT.stands, growth: { x: 3, z: 4, dir: 2 } },
  }

  it('TS-21, GF-06: from the chart in Explore, both built worlds can be landed on and the others say so', async () => {
    start(PORT)
    await atMenu()
    $('explore').click()
    await at('Back to the start menu')
    for (const n of [1, 5, 12]) {
      fly(n)
      expect(go()).toBeNull()
    }
    fly(9)
    expect($('card').textContent).toContain('Equilibria')
    expect([go().hidden, go().textContent]).toEqual([false, 'Land here'])
    go().click()
    await at('Back to the star chart')
    expect([seen.landed, seen.maps, map().spot]).toEqual([[9], [9], 'spaceport'])
    // its own towns, and only the one that is built
    pick('data', false, 9)
    expect(go()).toBeNull()
    pick('data', true, 9)
    expect(seen.made).toEqual([])
    pick('growth', false, 9)
    expect([go().hidden, go().textContent]).toEqual([false, 'Ride there'])
    go().click()
    await at('Back to the map')
    expect(seen.rides).toEqual(['spaceport to growth'])
    expect(town()).toMatchObject({
      name: 'Halflife Hollow',
      newcomer: true,
      at: [-20.4, -34.3, -0.72],
    })
    expect([town().isBuilt('culture-room'), town().isBuilt('bakery')]).toEqual([true, false])
    expect(town().nameOf('culture-room')).toBe('Culture Room')
    expect(town().games.list.map((g) => g.id)).toEqual([
      'amoeba-dish',
      'ring-the-bell',
      'doubling-pond',
      'echo-mouse',
      'almost-frog',
      'folding-paper',
      'glowing-mushrooms',
      'fish-story',
      'share-water',
    ])
    // and out again: its own map, then the chart with the ship at World 9, and from there to World 4
    town().onBoard()
    await at('Back to the star chart')
    expect([seen.maps, map().spot]).toEqual([[9, 9], 'growth'])
    $('up').click()
    await at('Back to the start menu')
    expect(chart().at).toBe(9)
    fly(4)
    go().click()
    await at('Back to the star chart')
    expect([seen.landed, seen.maps.at(-1), map().spot]).toEqual([[9, 4], 4, 'spaceport'])
    expect(store.load()).toEqual(PORT)
  })

  it('GF-05: Resume goes back to a town of the second world, and out to that world’s map', async () => {
    start(HOLLOW)
    await atMenu()
    expect($('resume').textContent).toContain('Halflife Hollow')
    $('resume').click()
    await at('Back to the map')
    expect([seen.made, town().at]).toEqual([['growth'], [3, 4, 2]])
    $('up').click()
    await at('Back to the star chart')
    expect([seen.maps, map().spot]).toEqual([[9], 'growth'])
  })

  it('GF-11: landing on a world is saved, and Resume names it', async () => {
    start(HOLLOW)
    await atMenu()
    $('resume').click()
    await at('Back to the map')
    $('up').click()
    await at('Back to the star chart')
    $('up').click()
    await at('Back to the start menu')
    fly(9)
    go().click()
    await at('Back to the star chart')
    const where = { place: 'valley', spot: 'spaceport', world: 9 }
    expect(store.load()).toEqual({ ...HOLLOW, where })
    $('up').click()
    await at('Back to the start menu')
    $('up').click()
    await atMenu()
    expect($('resume').textContent).toContain('Equilibria')
  })

  it('GF-04, GF-06: a new game and Explore open with the ship beside Tessera, wherever it was', async () => {
    start({ ...HOLLOW, where: { place: 'valley', spot: 'growth', world: 9 } })
    await atMenu()
    $('resume').click()
    await at('Back to the star chart')
    expect(map().spot).toBe('growth')
    $('up').click()
    await at('Back to the start menu')
    $('up').click()
    await atMenu()
    $('explore').click()
    await at('Back to the start menu')
    $('up').click()
    await atMenu()
    expect(store.load()?.where).toEqual({ place: 'valley', spot: 'growth', world: 9 })
    $('new').click()
    $('start').click()
    grade(4).click()
    await at('Back to the start menu')
    expect([seen.waits, seen.landed, seen.maps]).toEqual([[4, 4], [], [9]])
    expect(store.load()).toEqual(newSave())
  })

  it('GF-26: what a saved game goes back into is loaded while the menu is open, and a town’s way out while it is played', async () => {
    const asked: string[] = []
    const watch = BUILT_STALLS.map((b) => ({
      ...b,
      load: () => {
        asked.push(b.stall)
        return b.load()
      },
    }))
    for (const [save, stall, other] of [
      [HOLLOW, 'culture-room', 'bakery'],
      [PORT, 'bakery', 'culture-room'],
    ] as const) {
      asked.length = 0
      start(save, watch)
      await atMenu()
      await vi.waitFor(() => {
        expect(asked).toContain(stall)
      }, 3000)
      expect(asked).not.toContain(other)
      asked.length = 0
      $('resume').click()
      await at('Back to the map')
      await vi.waitFor(() => {
        expect(asked).toContain(stall)
      }, 3000)
      stop()
    }
  })

  it('GF-04: someone who has been in no town yet is told where to go on the second world too', async () => {
    start(newSave(9))
    await atMenu()
    $('resume').click()
    await at('Back to the start menu')
    fly(9)
    go().click()
    await at('Back to the star chart')
    expect($('opening').classList.contains('gone')).toBe(false)
  })
})

describe('a game to earn your way through', () => {
  /** What the card says, a line for each thing on it. */
  const card = (): (string | null)[] =>
    $('card').hidden
      ? []
      : [...$('card').querySelectorAll('p, h2, h3, li, small, .not, button')].map(
          (node) => node.textContent,
        )
  const WELL =
    'To do well at a shop, keep getting rounds right, and the harder ones that come next too.'
  const FOGGY = 'Too foggy to go on! What you learn lights the way.'
  const news = (): string | null =>
    $('news').classList.contains('gone') ? null : $('news').textContent
  /** As a stall says it, from inside one. */
  const play = async (stall: string): Promise<StallHost> => {
    await town().openStall(stall, document.createElement('div'), () => undefined)
    return hosts.at(-1)!
  }
  const hosts: StallHost[] = []
  const registry = BUILT_STALLS.map((b) => ({
    ...b,
    load: () =>
      Promise.resolve({
        open: (_: HTMLElement, host: StallHost) => {
          hosts.push(host)
          return {
            back: () => false,
            rest: () => undefined,
            front: () => undefined,
            covered: () => false,
            stop: () => undefined,
          }
        },
      }),
  }))

  it('GF-33: New asks for the grade: all twelve, the built ones to pick, and back keeps what there was', async () => {
    start(PORT)
    await atMenu()
    $('new').click()
    $('start').click()
    expect([$('grades').hidden, $('title').hidden, $('menu').hidden]).toEqual([false, true, true])
    const all = [...$('twelve').querySelectorAll('button')]
    expect(all).toHaveLength(12)
    expect([all[3]?.textContent, all[8]?.textContent]).toEqual([
      'Grade 4 - Tessera',
      'Grade 9 - Equilibria',
    ])
    expect(all.flatMap((b, i) => (b.disabled ? [] : [i + 1]))).toEqual([4, 9])
    expect(root().activeElement).toBe(all[3])
    expect($('up').getAttribute('aria-label')).toBe('Back to the start menu')
    $('up').click()
    expect([$('grades').hidden, $('title').hidden]).toEqual([true, false])
    expect(store.load()).toEqual(PORT)
    $('new').click()
    $('start').click()
    grade(9).click()
    await at('Back to the start menu')
    expect(seen.waits).toEqual([9])
    expect(store.load()).toEqual(newSave(9))
  })

  it('TS-62, TS-63, TS-65: a new game says what opens the places that are closed', async () => {
    start(newSave(4))
    await atMenu()
    $('resume').click()
    await at('Back to the start menu')
    expect([4, 5, 9].map((n) => chart().isOpen(n))).toEqual([true, false, false])
    fly(9)
    const lost = ['Lost in the fog', 'Nobody has found a safe way here yet.']
    expect(card()).toEqual([...lost, 'You can visit it in Explore.'])
    fly(5)
    expect(card()).toEqual([...lost, 'Not built yet'])
    fly(4)
    expect(card()).toEqual([
      'Grade 4',
      'Tessera',
      findWorld(WORLDS, 4)!.about,
      'Port Myriad6 shops to try',
      'Octus Valley8 shops to try',
      'Evenwheelin the fog',
      'Fourfairin the fog',
      'Eulerwickin the fog',
      'Land here',
    ])
    go().click()
    await at('Back to the star chart')
    const ids = ['hearthbake', 'port-ledger', 'cogsworth', 'fairgrounds', 'compass-point']
    expect(ids.filter((id) => map().isOpen(id))).toEqual(['hearthbake', 'port-ledger'])
    pick('cogsworth')
    const dark = ' not lit yet'
    expect(card()).toEqual([
      'The road to Evenwheel',
      FOGGY,
      '0 of 3 lanterns lit',
      ...[dark, dark, dark],
      'Each shop you do well at in Octus Valley lights one. Light all 3, and the fog clears.',
      WELL,
      'Ride to Octus Valley',
    ])
    pick('cogsworth', true)
    expect(seen.rides).toEqual([])
    pick('fairgrounds')
    expect(card()).toEqual(['The road to Fourfair', FOGGY, 'Open Evenwheel or Eulerwick first.'])
    // the button goes to where the lanterns can be lit
    pick('cogsworth')
    go().click()
    await at('Back to the map')
    expect(seen.rides).toEqual(['spaceport to hearthbake'])
  })

  it('TS-14, TS-64: doing well is said once, after the result, and the third one opens the town', async () => {
    start({ ...newSave(4), where: { place: 'town', town: 'port-ledger', stall: null } }, registry)
    await atMenu()
    $('resume').click()
    await at('Back to the map')
    vi.useFakeTimers()
    try {
      const host = await play('loading-dock')
      host.shown?.()
      vi.advanceTimersByTime(3000)
      expect(news()).toBeNull()
      host.doneWell?.()
      host.doneWell?.()
      vi.advanceTimersByTime(3000)
      expect(news()).toBeNull() // not before the result is over
      host.shown?.()
      vi.advanceTimersByTime(1300)
      expect(news()).toBe('You do well at Loading Dock!Eulerwick is a step nearer.')
      vi.advanceTimersByTime(6000)
      expect(news()).toBeNull()
      expect(store.load()?.progress).toMatchObject({
        well: ['loading-dock'],
        news: ['loading-dock'],
      })
      for (const stall of ['warehouse-floor', 'ledger-office']) {
        const host = await play(stall)
        host.doneWell?.()
        host.shown?.()
        vi.advanceTimersByTime(1300)
        if (stall === 'warehouse-floor') vi.advanceTimersByTime(6000)
      }
      expect(news()).toBe('Eulerwick is open!Find it on the map.')
      vi.advanceTimersByTime(6000)
    } finally {
      vi.useRealTimers()
    }
    $('up').click()
    await at('Back to the star chart')
    expect(store.load()?.progress.news).toEqual([])
    expect(news()).toBeNull() // it has been said
    // the map opened as they last saw it, and then the lanterns were lit and the fog went
    const way = { from: 'port-ledger', to: 'compass-point', takes: 3 }
    expect(seen.before.at(-1)).toContainEqual({ ...way, lit: 0 })
    expect(
      map()
        .roads()
        .map((r) => r.to),
    ).not.toContain(way.to)
    expect(map().isOpen('compass-point')).toBe(true)
    pick('compass-point')
    expect(go().textContent).toBe('Ride there')
  })

  it('TS-64: whoever leaves before it is said hears it once they are out; the card says how far they are', async () => {
    start({ ...newSave(4), where: { place: 'town', town: 'port-ledger', stall: null } }, registry)
    await atMenu()
    $('resume').click()
    await at('Back to the map')
    ;(await play('loading-dock')).doneWell?.()
    town().onRoom(null)
    await vi.waitFor(() => {
      expect(news()).toContain('You do well at Loading Dock!')
    }, 3000)
    $('up').click()
    await at('Back to the star chart')
    pick('compass-point')
    expect(card()).toContain('1 of 3 lanterns lit')
    expect(card()).toContain('Loading Dock lit')
    expect(go().textContent).toBe('Go in to Port Myriad')
  })

  it('TS-68: whoever keeps missing is offered another shop once, and comes straight back from it', async () => {
    start({ ...newSave(4), where: { place: 'town', town: 'port-ledger', stall: null } }, registry)
    await atMenu()
    $('resume').click()
    await at('Back to the map')
    vi.spyOn(town(), 'stall', 'get').mockReturnValue('loading-dock')
    const host = await play('loading-dock')
    const miss = async (yes: boolean): Promise<boolean> => {
      host.struggles?.(yes)
      host.write('a round')
      host.shown?.()
      await new Promise((ok) => setTimeout(ok, 1500))
      return !$('offer').hidden
    }
    expect(await miss(false)).toBe(false)
    expect(await miss(true)).toBe(true)
    // a lesson over the stall covers it, and no more than that
    host.topBar({ menuRight: 0, menuBottom: 0, hidden: true })
    expect($('offer').hidden).toBe(true)
    host.topBar({ menuRight: 0, menuBottom: 0, hidden: false })
    expect($('offer').hidden).toBe(false)
    expect($('offer').querySelector('p')!.textContent).toBe(
      'Warehouse Floor is good practice for this. It’s in this town, and the arrow brings you straight back.',
    )
    host.write('the next round') // the player went on
    expect($('offer').hidden).toBe(true)
    expect(await miss(true)).toBe(false) // once in a visit

    const again = await play('loading-dock')
    again.struggles?.(true)
    again.shown?.()
    await vi.waitFor(() => {
      expect($('offer').hidden).toBe(false)
    }, 3000)
    const push = vi.spyOn(history, 'pushState')
    $('visit').click()
    await at('Back to Loading Dock')
    expect(push).toHaveBeenCalledTimes(1) // so the way back is a real step

    expect(town().stall).toBe('warehouse-floor')
    expect(store.load()?.where).toMatchObject({ town: 'port-ledger', stall: 'warehouse-floor' })
    const there = await play('warehouse-floor')
    there.struggles?.(true)
    there.shown?.()
    await new Promise((ok) => setTimeout(ok, 1500))
    expect($('offer').hidden).toBe(true) // not from where an offer led
    $('up').click()
    await at('Back to town')
    expect(town().stall).toBe('loading-dock')
  }, 15_000)

  it('TS-68: an offer into a younger world that is still in the fog opens the way there for good', async () => {
    const where = { place: 'town', town: 'growth', stall: null } as const
    const [stall, to] =
      registry
        .filter((b) => b.world === 9)
        .map(
          ({ stall }) =>
            [
              stall,
              offerFrom(
                WORLDS,
                { world: 9, town: 'growth', stall },
                (p) => isBuilt(registry, p.world, p.stall),
                [],
              ),
            ] as const,
        )
        .find(([, to]) => to?.world === 4) ?? []
    if (!stall || !to) throw new Error('no stall of World 9 sends anyone to World 4')
    start({ ...newSave(9), where }, registry)
    await atMenu()
    $('resume').click()
    await at('Back to the map')
    expect(store.load()?.progress.opened).toEqual([])
    vi.spyOn(town(), 'stall', 'get').mockReturnValue(stall)
    const host = await play(stall)
    host.struggles?.(true)
    host.shown?.()
    await vi.waitFor(() => {
      expect($('offer').hidden).toBe(false)
    }, 3000)
    expect($('offer').querySelector('p')!.textContent).toContain('on Tessera')
    $('visit').click()
    await vi.waitFor(() => {
      expect($('up').getAttribute('aria-label')).toMatch(/^Back to (?!town|the)/)
    }, 3000)
    expect(store.load()?.progress.opened).toEqual(['world-4', to.town])
    $('up').click()
    await at('Back to town')
    expect(town().stall).toBe(stall)
  }, 15_000)

  it('TS-63: a town with two ways to it that are open names them both', async () => {
    const opened = ['world-4', 'cogsworth', 'compass-point']
    const progress = { grade: 4, well: ['feed-barn'], opened, been: [], news: [] }
    start({ ...newSave(4), progress, where: { place: 'valley', spot: 'cogsworth' } })
    await atMenu()
    $('resume').click()
    await at('Back to the star chart')
    pick('fairgrounds')
    const dark = ' not lit yet'
    expect(card()).toEqual([
      'The road to Fourfair',
      FOGGY,
      'From Evenwheel',
      ...['Feed Barn lit', dark, dark],
      'From Eulerwick',
      ...[dark, dark, dark],
      'Each shop you do well at in Evenwheel or Eulerwick lights one on its road. Light all of them on either road, and the fog clears.',
      WELL,
      'Go in to Evenwheel',
    ])
  })

  it('TS-63: in a town, the sign at a closed road says the same of that road, and goes with a step back or a touch', async () => {
    start({ ...newSave(4), where: { place: 'town', town: 'hearthbake', stall: null } })
    await atMenu()
    $('resume').click()
    await at('Back to the map')
    const way = { from: 'hearthbake', to: 'cogsworth', takes: 3, lit: 0 }
    expect(town().roads!()).toEqual([way])
    expect(town().townName!('cogsworth')).toBe('Evenwheel')
    const open = (): void => {
      town().onSign!({ road: 'cogsworth' }, { x: 0.3, y: 0.3 })
      expect(card().slice(0, 3)).toEqual(['The road to Evenwheel', FOGGY, '0 of 3 lanterns lit'])
      expect(card().at(-1)).toBe('Got it')
    }
    open()
    $('card').querySelector<HTMLElement>('.keep')!.click()
    expect(card()).toEqual([])
    open()
    $('up').click()
    expect(card()).toEqual([])
    await at('Back to the map')
    open()
    $('layers').dispatchEvent(new Event('pointerdown'))
    expect(card()).toEqual([])
  })

  it('TS-53: a closed shop says which one to do well at first, and leads there; in Explore it is open', async () => {
    const data = structuredClone(WORLDS) as WorldsData
    const shop = findStall(findWorld(data, 4)!, 'pizza-counter')!.stall as { after?: string }
    shop.after = 'coin-counter'
    const where = { place: 'town', town: 'hearthbake', stall: null } as const
    start({ ...newSave(4), where }, registry, 'menu', data)
    await atMenu()
    $('resume').click()
    await at('Back to the map')
    expect(['pizza-counter', 'coin-counter'].map((id) => town().waitsOn!(id))).toEqual([
      'coin-counter',
      null,
    ])
    town().onSign!({ shop: 'pizza-counter' }, { x: 0.7, y: 0.3 })
    expect($('card').classList.contains('left')).toBe(true) // the sign is on the right
    expect(card()).toEqual([
      'Pizza Counter is closed',
      'Do well at Coin Counter first. What you learn there gets you ready for this shop.',
      WELL,
      'Go to Coin Counter',
      'Got it',
    ])
    go().click()
    await at('Back to town')
    expect(town().stall).toBe('coin-counter')
    ;(await play('coin-counter')).doneWell?.()
    expect(town().waitsOn!('pizza-counter')).toBeNull()
    stop()
    start(undefined, registry, 'menu', data)
    await atMenu()
    $('explore').click()
    await at('Back to the start menu')
    fly(4)
    go().click()
    await at('Back to the star chart')
    pick('hearthbake')
    go().click()
    await at('Back to the map')
    expect([town().waitsOn!('pizza-counter'), town().roads!()]).toEqual([null, []])
  })

  it('TS-64: what opened as the game was closed is said on the map, once', async () => {
    const opened = ['world-4', 'compass-point', 'fairgrounds']
    const progress = {
      grade: 4,
      well: [],
      opened,
      been: [],
      news: ['loading-dock', ...opened.slice(1)],
    }
    start({ ...newSave(4), progress, where: { place: 'valley', spot: 'port-ledger' } })
    await atMenu()
    $('resume').click()
    await at('Back to the star chart')
    expect(news()).toBe('Eulerwick and Fourfair are open!Find them on the map.')
    expect(store.load()?.progress.news).toEqual([])
  })

  it('GF-21: picking a grade adds and takes no step back that a touch isn’t behind', async () => {
    start(newSave(4))
    await atMenu()
    $('new').click()
    $('start').click()
    const [push, back] = [vi.spyOn(history, 'pushState'), vi.spyOn(history, 'go')]
    grade(4).click()
    await at('Back to the start menu')
    await new Promise((ok) => setTimeout(ok, 50))
    expect([push.mock.calls.length, back.mock.calls.length]).toEqual([0, 0])
    $('menu').click()
    push.mockClear()
    $('panel').querySelector<HTMLElement>('[aria-label=Grade] button')!.click()
    expect([$('grades').hidden, push.mock.calls.length, back.mock.calls.length]).toEqual([
      false,
      0,
      0,
    ])
    $('up').click()
    expect(root().activeElement).toBe($('menu'))
  })

  it('GF-06: in Explore everything built is open, and doing well opens nothing', async () => {
    start(undefined, registry)
    await atMenu()
    $('explore').click()
    await at('Back to the start menu')
    expect([4, 5, 9].map((n) => chart().isOpen(n))).toEqual([true, false, true])
    $('menu').click()
    expect($('panel').querySelector<HTMLElement>('[aria-label=Grade]')?.hidden).toBe(true)
    $('menu').click()
    fly(4)
    go().click()
    await at('Back to the star chart')
    expect(map().isOpen('compass-point')).toBe(true)
    pick('port-ledger')
    go().click()
    await at('Back to the map')
    const host = await play('loading-dock')
    host.doneWell?.()
    host.shown?.()
    await new Promise((ok) => setTimeout(ok, 1400))
    expect(news()).toBeNull()
    expect(store.load()).toBeNull()
  })

  it('TS-66, GF-09: the ship goes to a world that is tapped, which is saved, and its card comes', async () => {
    const save = newSave(9)
    start({ ...save, progress: { ...save.progress, opened: ['world-4'] } })
    await atMenu()
    $('resume').click()
    await at('Back to the start menu')
    const { name, about } = findWorld(WORLDS, 4)!
    chart().onTrip({ n: 4, name, line: about })
    await at('Back to the start menu')
    expect(seen.trips).toEqual([4])
    expect([$('card').hidden, go().textContent]).toEqual([false, 'Land here'])
    expect(store.load()?.where).toEqual({ place: 'stars' })
    fly(4)
    go().click()
    await at('Back to the star chart')
    expect([seen.landed, seen.maps]).toEqual([[4], [4]])
  })

  it('GF-34: the grade is changed in the star chart’s menu, and the ship goes to its world', async () => {
    start(newSave(4))
    await atMenu()
    $('resume').click()
    await at('Back to the start menu')
    const section = $('panel').querySelector<HTMLElement>('[aria-label=Grade]')!
    const change = (): void => {
      $('menu').click()
      section.querySelector('button')!.click()
    }
    $('menu').click()
    expect([section.hidden, section.textContent]).toEqual([false, 'GradeGrade 4 - TesseraChange'])
    $('menu').click()
    change()
    expect([grade(4), grade(9)].map((b) => b.getAttribute('aria-current'))).toEqual(['true', null])
    expect($('up').getAttribute('aria-label')).toBe('Back to the star chart')
    grade(4).click() // the same one changes nothing
    expect([$('grades').hidden, seen.trips]).toEqual([true, []])
    expect(root().activeElement).toBe($('menu'))
    change()
    history.back()
    await vi.waitFor(() => {
      expect($('grades').hidden).toBe(true)
    })
    expect(store.load()).toEqual(newSave(4))
    change()
    grade(9).click()
    await at('Back to the start menu')
    expect([seen.trips, chart().isOpen(9)]).toEqual([[9], true])
    expect(store.load()).toMatchObject({
      where: { place: 'stars', world: 9 },
      progress: { grade: 9 },
    })
    expect(section.textContent).toContain('Grade 9 - Equilibria')
  })

  it('GF-16, GF-34: the picture is lost while the grades are open: they go, and the menu works as ever', async () => {
    start(newSave(4))
    await atMenu()
    $('resume').click()
    await at('Back to the start menu')
    $('menu').click()
    $('panel').querySelector<HTMLElement>('[aria-label=Grade] button')!.click()
    chart().onLost()
    expect([$('grades').hidden, $('sorry').hidden]).toEqual([true, false])
    $('out').click()
    await vi.waitFor(() => {
      expect($('title').hidden).toBe(false)
    })
    expect([$('grades').hidden, $('title').inert]).toEqual([true, false])
    $('new').click()
    $('start').click()
    grade(9).click()
    await at('Back to the start menu')
    expect(store.load()?.progress.grade).toBe(9)
  })
})
