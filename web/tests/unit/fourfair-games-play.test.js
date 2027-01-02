// specs/town-games.md TG-11, TG-14, TG-15 and TG-22, and specs/games/w04-fairgrounds.md FF-501 to FF-503: Fourfair's games with AST-3R there.
import { Vector3 } from 'three'
import { describe, expect, it, vi } from 'vitest'
import { WORLDS } from '../../src/data/worlds.ts'
import { makeFairgrounds } from '../../src/places/fairgrounds/fairgrounds.js'
import { PLACES } from '../../src/places/fairgrounds/games/funhouse-mirrors.js'
import { make as makePens } from '../../src/places/fairgrounds/games/pig-pens.js'
import { SPOTS } from '../../src/places/fairgrounds/land.js'
import { pigsOf, waiting, write } from '../../src/town-games/pig-pens/pens.ts'
import { BUILT_GAMES, gamesOf } from '../../src/town-games/registry.ts'
import { open, opened, probe, run } from '../town-stand.js'

vi.mock('three', async (real) => (await import('../town-stand.js')).noGraphics(real))
const list = gamesOf(BUILT_GAMES, WORLDS, 4, 'fairgrounds')
const withGames = (host, env) => {
  const kept = {}
  return makeFairgrounds(host, {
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
    await run(45)
    expect(opened().where().game).toBe(id)
    void opened().leaveStall()
    await run(4)
    expect(opened().where().game).toBe(null)
    expect(town.blocked(me.x, me.z, 0)).toBe(false)
    const { at, stand } = { 'four-colors': { at: SPOTS.colors, stand: SPOTS.colors.from }, 'three-sticks': { at: SPOTS.vegetables }, 'pig-pens': { at: SPOTS.ring }, 'goat-garden': { at: SPOTS.lawn } }[id] // prettier-ignore
    expect(Math.hypot(me.x - at.x, me.z - at.z)).toBeLessThan(stand ? 2.6 : 5.2)
  },
  30_000,
)

describe('its surprises, at play', () => {
  it('TG-14, TG-15: each goes off by name wherever AST-3R is, and says what happened', async () => {
    const root = await open(withGames)
    await run(1)
    for (const [id, what] of [
      ['ribbon-goose', /takes the ribbon of the pumpkin/],
      ['inchworm', /measures the pumpkin/],
      ['high-striker', /mouse takes the mallet/],
      ['funhouse-mirrors', /twice as tall/],
    ]) {
      say(root, list.find((g) => g.id === id).name)
      for (let i = 0; i < 40 && !what.test(heard(root)); i++) await run(1)
      expect(heard(root), id).toMatch(what)
    }
  }, 40_000)

  it('FF-602: at its turn AST-3R rolls onto the pad, and the bell rings', async () => {
    const root = await open(withGames, { at: [SPOTS.striker.x + 2.2, SPOTS.striker.z + 1.5, 0] })
    await run(0.5)
    const [x, z] = [SPOTS.striker.x, SPOTS.striker.z].map((v) => v + 0.62 * Math.SQRT1_2)
    for (const what of [/A mouse/, /A child/, /A goat/, /AST-3R only rolls/]) {
      const p = probe().onScreen(SPOTS.striker.x - 0.32, 2, SPOTS.striker.z - 0.32)
      probe().tap(p.x, p.y)
      await run(5)
      expect(heard(root)).toMatch(what)
    }
    expect(Math.hypot(probe().me.x - x, probe().me.z - z)).toBeLessThan(0.35)
  }, 20_000)

  it('FF-501: AST-3R doesn’t go out of a mirror as it rolls away from it: it is behind the glass, and before the back, as far as it is seen', async () => {
    await open(withGames, { at: [PLACES[0][0], PLACES[0][1], 0] })
    await run(0.5)
    const { scene, me } = probe()
    const S = SPOTS.mirrors
    const [n, u] = [[Math.sin(S.a), Math.cos(S.a)], [Math.cos(S.a), -Math.sin(S.a)]] // prettier-ignore
    const twin = scene.children.find((o) => !o.pose && o.children.some((c) => c.children?.some((d) => d.pose))) // prettier-ignore
    for (const [i, side] of [-2.15, 0, 2.15].entries())
      for (const v of [1.4, 2, 2.6, 3.3, 4.1]) {
        Object.assign(me, { path: [], x: S.x + u[0] * side + n[0] * v, z: S.z + u[1] * side + n[1] * v }) // prettier-ignore
        await run(0.2)
        expect(twin.visible, `${i}, ${v}`).toBe(true)
        let [near, far] = [-Infinity, Infinity]
        twin.updateWorldMatrix(true, true)
        twin.children
          .flatMap((c) => c.children)
          .find((c) => c.pose)
          .traverse((o) => {
            // prettier-ignore
            const p = new Vector3().setFromMatrixPosition(o.matrixWorld)
            const d = (p.x - S.x) * n[0] + (p.z - S.z) * n[1] - 0.62
            ;[near, far] = [Math.max(near, d), Math.min(far, d)]
          })
        expect(near, `${i}, ${v}`).toBeLessThan(-0.05)
        expect(far, `${i}, ${v}`).toBeGreaterThan(-0.3)
      }
  }, 20_000)

  it('FF-501 to FF-503: AST-3R is in each mirror as it is, twice as tall, half as tall and head over heels, and turned round', async () => {
    const root = await open(withGames, { at: [PLACES[0][0] + 0.3, PLACES[0][1] + 0.6, 0] })
    await run(0.5)
    const { scene } = probe()
    const made = scene.children.filter((o) => o.pose || o.children.some((c) => c.children?.some((d) => d.pose))) // prettier-ignore
    const hero = made.find((o) => o.pose)
    const twin = made.find((o) => o !== hero).children.flatMap((c) => c.children).find((d) => d.pose) // prettier-ignore
    const heights = (o) => {
      const all = []
      o.updateWorldMatrix(true, true)
      // its joints, without the shapes that hang on them
      o.traverse((n) => {
        if (!n.geometry?.getAttribute('col'))
          all.push(new Vector3().setFromMatrixPosition(n.matrixWorld))
      })
      return all
    }
    for (const [i, tall] of [2, 0.5, -1].entries()) {
      say(root, 'Funhouse mirrors')
      await run(6)
      expect(Math.hypot(probe().me.x - PLACES[i][0], probe().me.z - PLACES[i][1])).toBeLessThan(0.4)
      const [own, its] = [heights(hero), heights(twin)]
      expect(own).toHaveLength(its.length)
      const high = (all) => Math.max(...all.map((p) => p.y)) - Math.min(...all.map((p) => p.y))
      expect(high(its) / high(own), String(i)).toBeCloseTo(Math.abs(tall), 1)
      // what is highest of it is highest there, or lowest
      const top = own.reduce((m, p, j) => (p.y > own[m].y ? j : m), 0)
      const ends = tall > 0 ? Math.max(...its.map((p) => p.y)) : Math.min(...its.map((p) => p.y))
      expect(its[top].y).toBeCloseTo(ends, 3)
    }
  }, 30_000)
})

describe('FF-305: the ring seen from the town', () => {
  /** Sets the town's ring out, and tells where its pigs and its posts are when that is kept. */
  function setOut() {
    const sets = []
    const many = (_, n) => {
      const at = Array.from({ length: n }, () => null)
      sets.push(at)
      return { put: (i, m) => void (at[i] = m && JSON.stringify(m)) }
    }
    const ring = makePens({ many, calm: true, play: () => undefined })
    return (kept) => {
      ring.show(kept)
      ring.step(0, 0)
      return sets.map((s) => [...s])
    }
  }
  it('is the one that opens, for whoever has kept none, and another one each time the town is set out', () => {
    let before = null
    for (let i = 0; i < 5; i++) {
      const seen = setOut()
      const none = seen(null)
      expect(none[0].filter(Boolean)).toHaveLength(pigsOf(waiting()).length)
      expect(none).toEqual(seen(write(waiting())))
      expect(none).not.toEqual(before)
      before = none
      // and one that is kept is that one
      expect(seen('5:41,120;198,80;100,153')[0].filter(Boolean)).toHaveLength(7)
      expect(seen(null)).toEqual(none)
    }
  })
})
