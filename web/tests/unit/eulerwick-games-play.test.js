// specs/town-games.md TG-11, TG-14, TG-15 and TG-22: Eulerwick's games with AST-3R there.
import { describe, expect, it, vi } from 'vitest'
import { WORLDS } from '../../src/data/worlds.ts'
import { makeCompassPoint } from '../../src/places/compass-point/compass-point.js'
import { SPOTS } from '../../src/places/compass-point/land.js'
import { BUILT_GAMES, gamesOf } from '../../src/town-games/registry.ts'
import { open, opened, probe, run } from '../town-stand.js'

vi.mock('three', async (real) => (await import('../town-stand.js')).noGraphics(real))
const list = gamesOf(BUILT_GAMES, WORLDS, 4, 'compass-point')
const withGames = (host, env) => {
  const kept = {}
  return makeCompassPoint(host, {
    ...env,
    games: {
      list,
      state: (id) => kept[id] ?? null,
      keep: (id, text) => {
        kept[id] = text
      },
      setAside() {},
      play() {},
    },
  })
}
const say = (root, name) => {
  ;[...root.getElementById('doors').children].find((b) => b.textContent === name).click()
}
const heard = (root) => root.getElementById('heard').textContent

it.each(list.filter((g) => g.kind === 'puzzle').map((g) => [g.name, g.id]))(
  'TG-11, TG-14, TG-22: from the boat AST-3R rolls to %s, it opens, and leaving has AST-3R beside it',
  async (name, id) => {
    const root = await open(withGames, {
      openGame: (game, box) => {
        box.textContent = game
        return Promise.resolve({ stop() {}, back: () => false, rest() {}, front() {}, covered: () => false }) // prettier-ignore
      },
    })
    const { me, town } = probe()
    Object.assign(me, { x: town.ride.stand[0], z: town.ride.stand[1] })
    await run(1)
    say(root, name)
    for (let i = 0; i < 45 && opened().where().game !== id; i++) await run(1)
    expect(opened().where().game).toBe(id)
    await run(2)
    void opened().leaveStall()
    await run(4)
    expect(opened().where().game).toBe(null)
    expect(town.blocked(me.x, me.z, 0)).toBe(false)
    const { from } = SPOTS[{ lamplighter: 'cart', 'bouncing-light': 'cave', 'fold-and-snip': 'paper', 'right-turns': 'ices' }[id]] // prettier-ignore
    expect(Math.hypot(me.x - from[0], me.z - from[1])).toBeLessThan(1.2)
  },
  30_000,
)

describe('its surprises, at play', () => {
  it('TG-14, TG-15: each goes off by name wherever AST-3R is, and says what happened', async () => {
    const root = await open(withGames)
    await run(1)
    for (const [id, what] of [
      ['lamp-cat', /sits down on it/],
      ['square-crab', /perfect square in the sand/],
      ['starfish', /cartwheels along the sand/],
      ['weathervane-gulls', /one looks the wrong way/],
    ]) {
      say(root, list.find((g) => g.id === id).name)
      await run(0.5)
      expect(heard(root), id).toMatch(what)
    }
  }, 40_000)

  it.each([
    [[927, 400]],
    [[830, 830]],
    [[400, 860]],
    [[360, 780]],
    [[1180, 820]],
    [[1000, 900]],
    [[900, 1000]],
  ])(
    // prettier-ignore

    'TG-11, CO-704: in a window of %s the gulls are in sight from beside the tent, and never stir unseen at its door',
    async ([w, h]) => {
      vi.stubGlobal('innerWidth', w)
      vi.stubGlobal('innerHeight', h)
      const { x, y, z, from } = SPOTS.vane
      const sounds = []
      const seen = () => {
        const all = [-0.9, 0.9].map((d) => probe().onScreen(x + d, y + 0.3, z + d))
        return all.every((p) => p.x > 0 && p.x < w && p.y > 58 && p.y < h)
      }
      const stand = async ([a, b], seconds) => {
        document.body.innerHTML = '<div id="host"></div>'
        await open((host, env) => makeCompassPoint(host, { ...env, games: { list: list.filter((g) => g.id === 'weathervane-gulls'), state: () => null, keep() {}, setAside() {}, play: (s) => sounds.push([s, seen()]) } }), { at: [a, b, 0] }) // prettier-ignore
        const { me } = probe()
        expect(Math.hypot(me.x - a, me.z - b)).toBeLessThan(0.3)
        await run(seconds)
      }
      await stand(from, 24)
      expect(seen()).toBe(true)
      expect(sounds).toContainEqual(['gull', true])
      const { stand: door } = probe().town.stalls.tent
      opened().stop()
      await stand(door, 24)
      expect(sounds.filter(([, seen]) => !seen)).toEqual([])
    },
    30_000,
  )

  it('TG-14: a tap on each of them in the town sets it off', async () => {
    for (const [id, [x, z], y, what] of [
      ['lamp-cat', SPOTS.cat.from, 0.35, /light goes round/],
      ['weathervane-gulls', SPOTS.vane.from, SPOTS.vane.y + 0.2, /weathervane/],
    ]) {
      const root = await open(withGames, { at: [x, z, 0] })
      await run(0.5)
      const at = id === 'lamp-cat' ? [SPOTS.cat.x - 0.5, SPOTS.cat.z + 0.35] : [SPOTS.vane.x, SPOTS.vane.z] // prettier-ignore
      const p = probe().onScreen(at[0], y, at[1])
      probe().tap(p.x, p.y)
      await run(0.5)
      expect(heard(root), id).toMatch(what)
    }
  }, 40_000)
})
