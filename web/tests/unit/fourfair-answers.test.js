// specs/design/world-04/fairgrounds/fourfair.md §3: nothing at Fourfair stands there only to be tried in vain. What is no game answers a
// tap in a small way of its own, and what is part of a tent is a way into it.
import { describe, expect, it, vi } from 'vitest'
import { WORLDS } from '../../src/data/worlds.ts'
import { makeFairgrounds } from '../../src/places/fairgrounds/fairgrounds.js'
import { MAP, SPOTS } from '../../src/places/fairgrounds/land.js'
import { FOUR, PIECES } from '../../src/places/fairgrounds/map.js'
import { RULER, SEEDLINGS } from '../../src/places/fairgrounds/science.js'
import { SPOOL } from '../../src/places/fairgrounds/tailor.js'
import { BUILT_GAMES, gamesOf } from '../../src/town-games/registry.ts'
import { open, opened, probe, run } from '../town-stand.js'

vi.mock('three', async (real) => (await import('../town-stand.js')).noGraphics(real))
const list = gamesOf(BUILT_GAMES, WORLDS, 4, 'fairgrounds')
const start = async (at, more = {}) => {
  const played = []
  const games = { list, state: () => null, keep() {}, setAside() {}, play: (s) => played.push(s) }
  const root = await open((host, env) => makeFairgrounds(host, { ...env, games }), {
    at: [...at, 0],
    ...more,
  })
  // whoever stands about might be before what is tapped, and would have the tap
  for (const w of probe().folk) w.fig.visible = false
  await run(4)
  return { root, played, heard: () => root.getElementById('heard').textContent }
}
/** A tap on a place in the town, so high up. */
const tap = (x, y, z) => {
  probe().cam.updateMatrixWorld()
  const p = probe().onScreen(x, y, z)
  probe().tap(p.x, p.y)
}
const answer = (id) => probe().town.answers.find((a) => a.id === id)
const tapOn = (id, n = 0) => {
  const b = answer(id).boxes()[n]
  tap(b.x, b.y + b.h * 0.6, b.z)
}

describe('Fourfair answers a tap', () => {
  it('the goats by turns: one gets up on the hay and down again, and all six look up and bleat', async () => {
    const { heard, played } = await start([-29.5, -1])
    const { goats, hay } = { goats: probe().town.kept, hay: answer('goats').at }
    const by = (g) => Math.hypot(g.x - hay.x, g.z - hay.z)
    let up = 0
    for (let n = 0; n < 3; n++) {
      tapOn('goats', 2)
      expect(heard()).toMatch(/jumps up on the hay|all six goats look up/i)
      const leaps = /jumps up/.test(heard())
      if (n === 0) expect(leaps).toBe(true)
      if (n === 1) expect(leaps).toBe(false)
      let near = 9
      await run(7, () => {
        near = Math.min(near, ...goats.map(by))
        // nobody stands in anybody
        goats.forEach((g, i) => goats.slice(i + 1).forEach((o) => expect(Math.hypot(g.x - o.x, g.z - o.z)).toBeGreaterThan(0.5))) // prettier-ignore
      })
      if (leaps) {
        up++
        expect(near).toBeLessThan(0.02)
      } else expect(near).toBeGreaterThan(0.8)
      expect(Math.min(...goats.map(by))).toBeGreaterThan(0.8)
    }
    expect(up).toBeGreaterThan(0)
    expect(played.filter((s) => s === 'bleat').length).toBeGreaterThanOrEqual(3)
  }, 20_000)

  it('the band plays a flourish, and somebody is at home in each caravan but the acrobats’ wagon', async () => {
    const { heard, played } = await start([1.9, 2.6])
    tapOn('band')
    expect(heard()).toMatch(/hare and the badger/)
    expect(played).toEqual(['dance'])
    await run(2)
    tapOn('band', 1)
    expect(played).toEqual(['dance', 'dance'])
    const homes = probe().town.answers.filter((a) => a.id.startsWith('caravan'))
    expect(homes).toHaveLength(3)
    for (const h of homes) {
      played.length = 0
      tapOn(h.id)
      expect(played, h.id).toEqual(['steam'])
      await run(0.5)
    }
  }, 20_000)

  it('four pieces of the tiled map light up that all touch each other, and no two of them have one color', async () => {
    expect(FOUR).toHaveLength(4)
    expect(new Set(FOUR.map((i) => PIECES[i].color)).size).toBe(4)
    // an edge of one is an edge of the other
    const edges = (i) => PIECES[i].outline.map((p, k, all) => [p, all[(k + 1) % all.length]].map((q) => q.map((v) => v.toFixed(5)).join()).sort().join(' ')) // prettier-ignore
    for (const i of FOUR)
      for (const j of FOUR) if (i !== j) expect(edges(i).some((e) => edges(j).includes(e))).toBe(true) // prettier-ignore
    const { heard, played } = await start([12, -8.5])
    tap(MAP.x + 0.8, MAP.y + 1.6, MAP.z)
    expect(heard()).toMatch(/four pieces light up/)
    await run(3)
    expect(played.filter((s) => s === 'stone')).toHaveLength(4)
  }, 20_000)

  it('under reduce motion they answer too (TG-50)', async () => {
    const { heard } = await start([-29.5, -1], { calm: true })
    for (const { id, touch } of probe().town.answers) {
      const played = []
      expect(touch({ calm: true, me: probe().me, play: (s) => played.push(s) }), id).toMatch(/\w/)
      await run(0.3)
      expect(played.length, id).toBeGreaterThan(0)
    }
    expect(heard()).toBe('')
    await run(5)
  }, 20_000)

  it('what stands before a tent and is part of it goes to its flap, as the tent does', async () => {
    const { stalls } = (await start([2, -20.5]), probe().town)
    const { science, rope } = stalls
    const way = async (name, s, u, y, v) => {
      const { me } = probe()
      const [px, pz] = s.f.w(0.6, 4)
      // it is sent back out first: on the way to a tent, that is where it goes on to
      Object.assign(me, { x: px, z: pz, path: [], then: null })
      await run(1)
      tap(...[px + 0.9, 0, pz + 0.3])
      await run(4)
      const [x, z] = s.f.w(u, v)
      tap(x, y, z)
      expect(me.path.length, name).toBeGreaterThan(0)
      expect(me.path.at(-1).map((c, i) => Math.abs(c - s.stand[i]) < 0.05), name).toEqual([true, true]) // prettier-ignore
    }
    for (const y of [0.6, 2.4, 4.8]) await way(`the ruler at ${y}`, science, RULER.u, y, RULER.v + 0.1) // prettier-ignore
    expect(SEEDLINGS).toHaveLength(7)
    await way('the seedlings', science, 4.4, 0.8, 0.2)
    for (const s of [-1, 1]) for (const y of [0.4, 1.5]) await way('a spool', rope, s * SPOOL.u, y, SPOOL.v + 0.4) // prettier-ignore
    expect(opened().where().stall).toBe(null)
  }, 30_000)

  it('the giant vegetables are the puzzle on their table', async () => {
    await start([12.4, -21.5])
    const { me } = probe()
    tap(SPOTS.vegetables.x + 1.8, 1, SPOTS.vegetables.z)
    const { stand } = await import('../../src/places/fairgrounds/games/three-sticks.js')
    expect(me.path.at(-1)?.map((v, i) => Math.abs(v - stand[i]) < 0.05)).toEqual([true, true])
  }, 20_000)
})
