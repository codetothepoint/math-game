import { describe, expect, it, vi } from 'vitest'
import { WORLDS } from '../../src/data/worlds.ts'
import { TOWNS } from '../../src/game/worlds.ts'
import { makeCogsworth } from '../../src/places/cogsworth/cogsworth.js'
import { LEAP } from '../../src/places/cogsworth/days.js'
import { PUMP } from '../../src/places/cogsworth/games/pump.js'
import { FACE, SIEVE, SPOTS } from '../../src/places/cogsworth/land.js'
import { BUILT_GAMES, builtGame, gamesOf } from '../../src/town-games/registry.ts'
import { atPlay, open, opened, probe, run } from '../town-stand.js'

vi.mock('three', async (real) => (await import('../town-stand.js')).noGraphics(real))
const list = gamesOf(BUILT_GAMES, WORLDS, 4, 'cogsworth')
/** Evenwheel with its games in it, and what sounds were heard. */
const heard = []
const games = () => ({
  list,
  state: () => null,
  keep() {},
  setAside() {},
  play: (sound) => heard.push(sound),
})
const withGames = (host, env) => makeCogsworth(host, { ...env, games: games() })
atPlay('Evenwheel at play, with its games in it', {
  make: withGames,
  behindADoor: ['clock', 'clock-tower'],
  inTheOpen: ['barn', 'feed-barn'],
  others: [
    ['hall', 'town-hall-errands'],
    ['garden', 'garden-plots'],
  ],
})

it('all ten people are here, and nobody stands in anything', async () => {
  await open(makeCogsworth)
  const { folk, town, gap } = probe()
  expect(folk.map((w) => w.spec.name).sort()).toEqual(
    ['Abbas', 'Christiaan', 'Elsie', 'Evelyn', 'Fe', 'George', 'Janaki', 'Maryam', 'Norbert', 'Yuan'], // prettier-ignore
  )
  for (const w of folk) {
    for (const s of town.solids) expect(gap(s, w.x, w.z), w.id).toBeGreaterThan(0.25)
    for (const o of folk)
      if (o !== w) expect(Math.hypot(o.x - w.x, o.z - w.z), `${w.id}, ${o.id}`).toBeGreaterThan(1)
  }
})

it('AD-12: Evelyn jumps in one arc from each tooth to the next, her shadow stays on the ground, and under reduce motion she keeps to it', async () => {
  for (const calm of [false, true]) {
    await open(makeCogsworth, { calm })
    const evelyn = probe().folk.find((w) => w.id === 'evelyn')
    const tops = []
    let high = 0
    await run(40, () => {
      const { y } = evelyn.fig.position
      expect(y).toBeGreaterThanOrEqual(0)
      expect(y + evelyn.fig.children[0].position.y).toBeCloseTo(0.012, 6)
      // wherever she stands still, it is on the ground
      if (!evelyn.moving && evelyn.rest > 0.4 && evelyn.rest < 1) expect(y).toBeCloseTo(0, 6)
      if (y > 0) high = Math.max(high, y)
      else {
        if (high) tops.push(high)
        high = 0
      }
    })
    if (calm) expect(tops).toEqual([])
    else {
      expect(tops.length).toBeGreaterThan(12)
      expect(Math.max(...tops)).toBeLessThan(LEAP + 0.01)
      expect(tops.filter((y) => y > LEAP * 0.8).length).toBeGreaterThan(12)
    }
    opened().stop()
    document.body.innerHTML = '<div id="host"></div>'
  }
}, 20_000)

it.each([
  [923, 412],
  [860, 850],
  [1366, 900],
])(
  'TG-13: beside the tower’s door, in a window of %i by %i, the whole of the clock’s face is on the screen, and the mouse on top of it',
  async (w, h) => {
    vi.stubGlobal('innerWidth', w)
    vi.stubGlobal('innerHeight', h)
    await open(withGames, { at: [...SPOTS.mouse.from, 0] })
    await run(3)
    const { me, onScreen, town, V } = probe()
    expect([V.k, V.zoom]).toEqual([1, 1])
    expect([me.x, me.z]).toEqual(SPOTS.mouse.from)
    const { f } = town.clock
    // round the edge of its rim; and as high as the mouse is at the twelve
    const edge = Array.from({ length: 24 }, (_, i) => (i * Math.PI) / 12).map((t) => [Math.cos(t) * (FACE.r + 0.26), FACE.y + Math.sin(t) * (FACE.r + 0.26)]) // prettier-ignore
    for (const [u, y] of [...edge, [0, FACE.y + FACE.r + 0.75]]) {
      const [x, z] = f.w(u, 0)
      const p = onScreen(x, y, z)
      expect(p.x, `${u}, ${y}`).toBeGreaterThan(4)
      expect(p.x, `${u}, ${y}`).toBeLessThan(w - 4)
      expect(p.y, `${u}, ${y}`).toBeGreaterThan(4)
      expect(p.y, `${u}, ${y}`).toBeLessThan(h / 2)
    }
  },
)

describe('getting there', () => {
  it('TS-55, GF-13: AST-3R comes ashore where the town’s ride is, looking at the town, and a game begins at its start', async () => {
    await open(withGames)
    const { quay, square } = TOWNS.cogsworth
    const { ride, start } = probe().town
    expect([quay.x, quay.z]).toEqual(ride.stand.map((v) => expect.closeTo(v, 6)))
    expect(Math.sin(quay.dir)).toBeCloseTo(-1, 6) // west, where the town is
    expect([square.x, square.z]).toEqual(start)
    // the middle of the ring is before it
    expect(Math.atan2(-square.x, -square.z)).toBeCloseTo(square.dir, 1)
  })
})

describe('its games, at play', () => {
  // the puzzles, and the wall of numbers, which leans in as they do
  const stands = list.filter((g) => builtGame(BUILT_GAMES, 4, 'cogsworth', g.id).load)
  it.each(stands.map((g) => [g.name, g.id]))(
    'TG-11, TG-14, TG-22: from the boat AST-3R rolls to %s, it opens, and leaving has AST-3R beside it',
    async (name, id) => {
      const root = await open(withGames, {
        at: [33.55, 14, -Math.PI / 2],
        openGame: (game, box) => {
          box.textContent = game
          return Promise.resolve({ stop() {}, back: () => false, rest() {}, front() {}, covered: () => false }) // prettier-ignore
        },
      })
      await run(1)
      ;[...root.getElementById('doors').children].find((b) => b.textContent === name).click()
      await run(45)
      expect(opened().where().game).toBe(id)
      void opened().leaveStall()
      await run(4)
      const { me, town } = probe()
      const { game } = opened().where()
      expect(game).toBe(null)
      expect(town.blocked(me.x, me.z, 0)).toBe(false)
      const { x, z } = town.places[{ 'cog-bench': 'middle', 'busy-bee': 'bee', 'dove-rows': 'doves', 'party-tables': 'tables', 'number-wall': 'wall' }[id]] // prettier-ignore
      expect(Math.hypot(me.x - x, me.z - z)).toBeLessThan(2.6)
    },
    30_000,
  )

  it('CG-401: a tap on the clock’s face starts the mouse, and so does one on its hole', async () => {
    const { x, z, a, u, from } = SPOTS.mouse
    const [n, s] = [Math.cos(a), Math.sin(a)]
    for (const [right, y, front] of [
      [0, FACE.y + 0.9, 0.1],
      [u - 0.1, 0.18, 0.16], // the middle of the hole
      [u - 0.2, 0.05, 0.16],
      [u, 0.3, 0.16],
      // and a finger's breadth beside it or over it
      [u - 0.65, 0.2, 0.16],
      [u - 0.1, 0.75, 0.16],
    ]) {
      const root = await open(withGames, { at: [...from, 0] })
      await run(1)
      const p = probe().onScreen(x + right * n + front * s, y, z - right * s + front * n)
      probe().tap(p.x, p.y)
      expect(root.getElementById('heard').textContent, `${right}, ${y}`).toMatch(/strikes one/)
    }
  }, 20_000)

  it('CG-1001: a tap on any of its tiles, on the frame round them or on the flowers sends AST-3R to the wall, and it opens', async () => {
    const { x, z, a, tile, y } = SIEVE
    for (const [u, up, v] of [
      [-4.5 * tile, y + 9.5 * tile, 0.14],
      [4.5 * tile, y + 0.5 * tile, 0.14],
      [0.5 * tile, y + 5.5 * tile, 0.14],
      [5.4 * tile, y + 4 * tile, 0.24],
      [0.6, 0.4, 1],
    ]) {
      const sent = []
      await open(withGames, {
        at: [-3.4, -12.4, 0],
        openGame: (game, box) => {
          sent.push(game)
          box.textContent = game
          return Promise.resolve({ stop() {}, back: () => false, rest() {}, front() {}, covered: () => false }) // prettier-ignore
        },
      })
      await run(1)
      const p = probe().onScreen(x + u * Math.cos(a) + v * Math.sin(a), up, z - u * Math.sin(a) + v * Math.cos(a)) // prettier-ignore
      probe().tap(p.x, p.y)
      await run(9)
      expect(sent, `${u}, ${up}`).toEqual(['number-wall'])
      opened().stop()
      document.body.innerHTML = '<div id="host"></div>'
    }
  }, 30_000)

  it('CG-901: a tap on the pool, on the pump or on its handle brings somebody', async () => {
    const { x, z, from } = SPOTS.pump
    for (const [u, y, v] of [
      [0, 0.25, 0],
      [0.6, 0.25, 0.4],
      [PUMP.x - x, 0.7, PUMP.z - z],
      [PUMP.x - x + 0.4, 1.3, PUMP.z - z - 0.4],
    ]) {
      const root = await open(withGames, { at: [...from, 0] })
      await run(1)
      const p = probe().onScreen(x + u, y, z + v)
      probe().tap(p.x, p.y)
      expect(root.getElementById('heard').textContent, `${u}, ${y}, ${v}`).toMatch(
        /a duckling comes/,
      )
    }
  }, 20_000)

  it('TG-14, TG-15: each surprise goes off by name, and says what happened', async () => {
    const root = await open(withGames)
    await run(1)
    const say = (name) => {
      ;[...root.getElementById('doors').children].find((b) => b.textContent === name).click()
      return root.getElementById('heard').textContent
    }
    expect(say('Mouse and clock')).toMatch(/strikes one/)
    expect(say('Counting sheep')).toMatch(/hop over the stile/)
    expect(say('Cabbage caterpillar')).toMatch(/1 ring long/)
    expect(say('Musical cats')).toMatch(/lap of the biggest/)
    expect(say('Pump')).toMatch(/a duckling comes hopping/)
    await run(12)
    expect(heard).toEqual(expect.arrayContaining(['strike', 'bleat', 'baa', 'yawn', 'munch', 'stone', 'meow', 'pour', 'quack'])) // prettier-ignore
  }, 20_000)
})
