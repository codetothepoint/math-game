import { describe, expect, it, vi } from 'vitest'
import { WORLDS } from '../../src/data/worlds.ts'
import { TOWNS } from '../../src/game/worlds.ts'
import { makeCogsworth } from '../../src/places/cogsworth/cogsworth.js'
import { FACE, SPOTS } from '../../src/places/cogsworth/land.js'
import { BUILT_GAMES, gamesOf } from '../../src/town-games/registry.ts'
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
  const stands = list.filter((g) => g.kind !== 'touch')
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
      expect(Math.hypot(me.x - town.places[{ 'cog-bench': 'middle', 'ring-of-pots': 'pots', dovecote: 'dovecote' }[id]].x, me.z - town.places[{ 'cog-bench': 'middle', 'ring-of-pots': 'pots', dovecote: 'dovecote' }[id]].z)).toBeLessThan(2.6) // prettier-ignore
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
    await run(12)
    expect(heard).toEqual(expect.arrayContaining(['strike', 'bleat', 'baa', 'yawn', 'munch', 'stone', 'meow'])) // prettier-ignore
  }, 20_000)
})
