// specs/town-games.md TG-11 to TG-16, TG-61: every built game has its place in its town, out of the way and within reach.
import * as THREE from 'three'
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { WORLDS } from '../../src/data/worlds.ts'
import { makeRender } from '../../src/drawing/kit.js'
import { makeFloors, SIZE } from '../../src/places/hearthbake/floors.js'
import { PROPS, setOut } from '../../src/places/hearthbake/games/index.js'
import { buildTown, gap, height } from '../../src/places/hearthbake/town.js'
import { BUILT_GAMES, gameProblems, gamesOf } from '../../src/town-games/registry.ts'

const WHEELS = SIZE.wheels.room // the clear floor AST-3R needs round its middle
const built = gamesOf(BUILT_GAMES, WORLDS, 4, 'hearthbake')
const count = (root) => {
  let [triangles, calls] = [0, 0]
  root.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return
    calls++
    triangles += (o.geometry.index?.count ?? o.geometry.getAttribute('position').count) / 3
  })
  return { triangles, calls }
}

let town, alone, before, games, open
beforeAll(() => {
  // the lettering is painted on canvases, which this browser stand-in doesn't have
  const pen = new Proxy(
    {},
    {
      get: (_, key) => (key === 'measureText' ? () => ({ width: 1 }) : () => undefined),
      set: () => true,
    },
  )
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(pen)
  const render = makeRender()
  town = buildTown(render)
  alone = [...town.solids]
  before = count(town.root)
  open = makeFloors(town)
  games = setOut({
    scene: new THREE.Scene(),
    render,
    town,
    calm: false,
    play: () => undefined,
    list: built,
    state: () => null,
  })
})

describe('the town game registry', () => {
  it('TG-61: names only games on their town’s list, once, each with a part to load if the view leans in', () => {
    expect(gameProblems(BUILT_GAMES, WORLDS)).toEqual([])
    const load = () => Promise.reject(new Error('not opened here'))
    const at = { world: 4, town: 'hearthbake' }
    expect(
      gameProblems(
        [
          { ...at, game: 'no-such-game', load },
          { ...at, game: 'ringing-stones', load },
          { ...at, game: 'cake-tower' },
          { ...at, game: 'pigeon-pizza', load },
          { ...at, game: 'pigeon-pizza', load },
          { world: 4, town: 'cogsworth', game: 'cake-tower', load },
        ],
        WORLDS,
      ),
    ).toHaveLength(5)
  })

  it('has a place in the town for every built game, and no place without one', () => {
    expect(Object.keys(PROPS).sort()).toEqual(BUILT_GAMES.map((b) => b.game).sort())
  })
})

describe('the games in the town', () => {
  it('TG-11, TG-12: each has a spot beside it with room for wheels, on its own level', () => {
    for (const { id, stand, at, kind } of games.list) {
      expect(!!stand, id).toBe(kind !== 'touch')
      if (!stand) continue
      for (const solid of town.solids) expect(gap(solid, ...stand), id).toBeGreaterThan(WHEELS)
      expect(town.blocked(...stand, WHEELS), id).toBe(false)
      expect(height(...stand), id).toBeCloseTo(height(at.x, at.z), 1)
      expect(Math.hypot(stand[0] - at.x, stand[1] - at.z), id).toBeLessThan(2.2)
      // it is not where someone has to stand for a stall
      for (const s of Object.values(town.stalls))
        expect(Math.hypot(s.stand[0] - stand[0], s.stand[1] - stand[1]), id).toBeGreaterThan(1.2)
    }
  })

  it('TG-12: none stands in a lane, or in anything else', () => {
    for (const { id } of games.list)
      for (const s of PROPS[id].solids ?? []) {
        expect(town.onRoad(s.x, s.z, s.r ?? s.d), id).toBe(false)
        for (const o of alone) expect(gap(o, s.x, s.z), id).toBeGreaterThan(s.r ?? s.d)
      }
  })

  it('TG-12, TS-43: on foot, on wheels or pushing a cart, everyone can still go wherever they could', () => {
    const now = makeFloors(town)
    const solids = games.list.flatMap(({ id }) => PROPS[id].solids ?? [])
    for (const [floor, { room }] of [
      ['b', SIZE.person],
      ['w', SIZE.wheels],
      ['p', SIZE.push],
    ]) {
      const cut = [...now.G[floor].keys()]
        .filter((c) => now.G[floor][c] && !open.G[floor][c])
        .map((c) => now.spot(c))
        .filter((at) => solids.every((s) => gap(s, ...at) > room + 0.4))
      expect(cut, floor).toEqual([])
    }
    for (const { id, stand } of games.list)
      if (stand) expect(now.G.w[now.cell(...stand)], `${id} can be reached`).toBe(0)
  })

  it('TG-16: adds at most a tenth more triangles and a sixth more draw calls', () => {
    const now = count(town.root)
    expect(now.triangles / before.triangles).toBeLessThan(1.1)
    expect(now.calls - before.calls).toBeLessThan(before.calls / 6)
  })

  it('HG-101: a stone rings when AST-3R comes onto it, and not while it stands there', () => {
    const rung = []
    const other = buildTown(makeRender())
    const { step, tapped } = setOut({
      scene: new THREE.Scene(),
      render: makeRender(),
      town: other,
      calm: true,
      play: (sound, note) => rung.push([sound, note]),
      list: built.filter((g) => g.id === 'ringing-stones'),
      state: () => null,
    })
    const at = (x, z) => step(0, 0.02, { x, z })
    at(0.2, -1.4) // starting on one rings nothing
    at(0.25, -1.4)
    expect(rung).toEqual([])
    at(-0.2, -1.4) // across north, onto the last stone
    at(-0.25, -1.4)
    expect(rung).toEqual([['stone', 6]])
    at(-0.25, -3.4) // off the floor, and back on
    at(-0.2, -1.4)
    expect(rung).toHaveLength(2)
    expect(tapped(0.2, -1.4)).toBe(true)
    expect(rung.at(-1)).toEqual(['stone', 0])
    expect(tapped(0, 1)).toBe(false) // the fountain
    expect(tapped(6, 1)).toBe(false)
  })
})
