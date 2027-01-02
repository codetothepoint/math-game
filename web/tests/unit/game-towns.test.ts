// specs/game-flow.md GF-04, GF-05, GF-06, GF-11, GF-21, and specs/towns-and-stalls.md TS-24: the game round two towns. The
// drawn places are stand-ins here that only keep count; the browser tests play the real ones.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { findTown, findWorld, WORLDS } from '../../src/data/worlds.ts'
import { mountGame } from '../../src/game/game.ts'
import { createSaveStore, newSave, type Save, type SaveStore } from '../../src/game/save.ts'
import { createTownStore } from '../../src/game/town-store.ts'
import { TOWNS } from '../../src/game/worlds.ts'
import type { TownEnv, TownPlace } from '../../src/places/town.ts'
import type { Sound } from '../../src/sound/player.ts'
import { DEFAULTS } from '../../src/sound/settings.ts'
import { BUILT_STALLS } from '../../src/stalls/registry.ts'
import { BUILT_GAMES } from '../../src/town-games/registry.ts'

interface MapEnv {
  spot: string
  onReady(): void
  onPick(town: unknown, again?: boolean): void
}
interface ChartEnv {
  start: string
  at: number
  onReady(): void
  onPick(world: unknown, globe?: unknown, again?: boolean): void
}
const seen = vi.hoisted(() => ({
  chart: null as unknown,
  /** The worlds the ship waited beside as the chart opened from the menu. */
  waits: [] as number[],
  landed: [] as number[],
  maps: [] as number[],
  map: null as unknown,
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
    setTimeout(() => {
      env.onReady()
    }, 0)
    return {
      hero: { setMood: () => undefined },
      toStars: (n: number) => {
        seen.waits.push(n)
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
    data: WORLDS,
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
const go = (): HTMLElement => $('card').querySelector<HTMLElement>('.big')!
const pick = (id: string, again?: boolean, world = 4): void => {
  map().onPick(findTown(findWorld(WORLDS, world)!, id), again)
}
/** Picks a world on the star chart. */
const fly = (n: number): void => {
  const { name, about } = findWorld(WORLDS, n)!
  chart().onPick({ n, name, line: about })
}

beforeEach(() => {
  localStorage.clear()
  Object.assign(seen, {
    chart: null,
    waits: [],
    landed: [],
    maps: [],
    map: null,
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

const PORT: Save = {
  ...newSave(),
  where: { place: 'town', town: 'port-ledger', stall: null },
  stands: { hearthbake: { x: 1, z: 2, dir: 0.5 }, 'port-ledger': { x: 8, z: 9, dir: 1 } },
}

describe('the game with two towns', () => {
  it('GF-04: New stops at the star chart, then at the spaceport, and goes nowhere until a place is picked', async () => {
    start()
    await atMenu()
    $('new').click()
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
    await at('Back to the start menu')
    stop()
    start()
    await atMenu()
    expect($('resume').textContent).toContain('Star chart')
    $('resume').click()
    await at('Back to the start menu')
    expect([seen.waits, seen.landed, seen.maps]).toEqual([[4, 4], [], []])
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
      expect(go().hidden).toBe(true)
    }
    fly(9)
    expect($('card').textContent).toContain('Equilibria')
    expect([go().hidden, go().textContent]).toEqual([false, 'Land here'])
    go().click()
    await at('Back to the star chart')
    expect([seen.landed, seen.maps, map().spot]).toEqual([[9], [9], 'spaceport'])
    // its own towns, and only the one that is built
    pick('data', false, 9)
    expect(go().hidden).toBe(true)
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
    start(newSave())
    await atMenu()
    $('resume').click()
    await at('Back to the start menu')
    fly(9)
    go().click()
    await at('Back to the star chart')
    expect($('opening').classList.contains('gone')).toBe(false)
  })
})
