// specs/game-flow.md GF-04, GF-05, GF-06, GF-11, GF-21, and specs/towns-and-stalls.md TS-24: the game round two towns. The
// drawn places are stand-ins here that only keep count; the browser tests play the real ones.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { findTown, findWorld, WORLDS } from '../../src/data/worlds.ts'
import { mountGame } from '../../src/game/game.ts'
import { createSaveStore, newSave, type Save, type SaveStore } from '../../src/game/save.ts'
import { createTownStore } from '../../src/game/town-store.ts'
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
const seen = vi.hoisted(() => ({
  map: null as unknown,
  rides: [] as string[],
  town: null as unknown,
  made: [] as string[],
  arrived: 0,
  boarding: false,
}))
const map = () => seen.map as MapEnv
const town = () => seen.town as TownEnv

vi.mock('../../src/places/star-chart/star-chart.js', () => ({
  makeStarChart: (_: unknown, env: { onReady(): void }) => {
    setTimeout(() => {
      env.onReady()
    }, 0)
    return {
      hero: { setMood: () => undefined },
      toStars: () => Promise.resolve(),
      toMenu: () => Promise.resolve(),
      land: () => Promise.resolve(),
      unpick: () => false,
      skip: () => undefined,
      pause: () => undefined,
      dispose: () => undefined,
    }
  },
}))
vi.mock('../../src/places/river-valley/river-valley.js', () => ({
  makeRiverValley: (_: unknown, env: MapEnv) => {
    seen.map = env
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
  },
}))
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
const start = (save?: Save): void => {
  store = createSaveStore(localStorage)
  if (save) store.save(save)
  document.body.innerHTML = '<div id="app"></div>'
  stop = mountGame(document.getElementById('app')!, {
    store,
    towns: createTownStore(localStorage),
    sound,
    registry: BUILT_STALLS,
    games: BUILT_GAMES,
    data: WORLDS,
    opening: 'menu',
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
const pick = (id: string, again?: boolean): void => {
  map().onPick(findTown(findWorld(WORLDS, 4)!, id), again)
}

beforeEach(() => {
  localStorage.clear()
  Object.assign(seen, { map: null, rides: [], town: null, made: [], arrived: 0, boarding: false })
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
  it('GF-04: New stops at the spaceport, says to tap a town, and goes nowhere until one is', async () => {
    start()
    await atMenu()
    $('new').click()
    expect(store.load()?.where).toEqual({ place: 'valley', spot: 'spaceport' })
    await at('Back to the star chart')
    expect(map().spot).toBe('spaceport')
    expect([seen.rides, seen.made]).toEqual([[], []])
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

  it('GF-04: closed before the first ride, a new game is still told where to go; on the way out it isn’t', async () => {
    start(newSave())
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
    // one that isn't built
    pick('cogsworth')
    expect(go().hidden).toBe(true)
    pick('cogsworth', true)
    expect(seen.made).toEqual(['hearthbake'])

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
    expect(town().games.list).toEqual([]) // none of its own yet, and none of Octus Valley's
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
