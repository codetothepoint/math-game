// specs/town-games.md TG-10 to TG-17 and TG-61: what holds for how a town's own games stand in it, whichever town that is, and a way
// to have a few of them by themselves and see all they do.
import * as THREE from 'three'
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { WORLDS } from '../src/data/worlds.ts'
import { makeRender } from '../src/drawing/kit.js'
import { PITCH } from '../src/places/hearthbake/figures.js'
import { makeFloors, SIZE } from '../src/places/town/floors.js'
import { gap } from '../src/places/town/parts.js'
import { BUILT_GAMES, gamesOf } from '../src/town-games/registry.ts'

const WHEELS = SIZE.wheels.room
const nothing = () => undefined
// the lettering is painted on canvases, which this browser stand-in doesn't have
const noPen = new Proxy(
  {},
  {
    get: (_, key) => (key === 'measureText' ? () => ({ width: 1 }) : nothing),
    set: () => true,
  },
)
const count = (root) => {
  let [triangles, calls] = [0, 0]
  root.traverseVisible((o) => {
    if (!(o instanceof THREE.Mesh || o instanceof THREE.Sprite)) return
    calls++
    triangles +=
      ((o.geometry.index?.count ?? o.geometry.getAttribute('position').count) / 3) * (o.count ?? 1)
  })
  return { triangles, calls }
}
const env = { play: nothing, state: () => null, keep: nothing, setAside: nothing, person: nothing }

/**
 * many: how many games it has. props, setOut: its games folder. stops: where people stop, besides the town's own spots. carts: where
 * someone with a cart goes. yaw: its usual view. more(at): what is only so in this town; at() gives it the town and its games.
 */
export function theyStand(
  name,
  { world, id: place, many, buildTown, buildCountry, props, setOut, yaw, stops = [], carts = [] },
  more,
) {
  describe(`${name}’s games in the town`, () => {
    const built = gamesOf(BUILT_GAMES, WORLDS, world, place)
    let town, scene, before, alone, games, open
    beforeAll(() => {
      vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(noPen)
      const render = makeRender()
      town = buildTown(render)
      alone = [...town.solids]
      scene = new THREE.Scene()
      scene.add(town.root, buildCountry(render, town).root)
      before = count(scene)
      open = makeFloors(town)
      games = setOut({ ...env, scene, render, town, calm: false, list: built, player: nothing })
    })
    it('TG-61: every one has a place, and there is no place without one', () => {
      expect(built).toHaveLength(many)
      expect(Object.keys(props).sort()).toEqual(built.map((b) => b.id).sort())
    })

    it('TG-11, TG-12: each has a spot beside it with room for wheels, clear of every stall', () => {
      for (const { id, stand, at, kind } of games.list) {
        expect(!!stand, id).toBe(kind === 'toy' || kind === 'puzzle')
        if (!stand) continue
        for (const solid of town.solids) expect(gap(solid, ...stand), id).toBeGreaterThan(WHEELS)
        expect(town.blocked(...stand, WHEELS), id).toBe(false)
        expect(Math.hypot(stand[0] - at.x, stand[1] - at.z), id).toBeLessThan(2.2)
        for (const s of Object.values(town.stalls))
          expect(Math.hypot(s.stand[0] - stand[0], s.stand[1] - stand[1]), id).toBeGreaterThan(1.2)
      }
      // and where AST-3R goes to touch a tiny touch itself
      for (const { beside } of Object.values(props))
        if (beside) {
          for (const solid of town.solids) expect(gap(solid, ...beside)).toBeGreaterThan(WHEELS)
          expect(town.blocked(...beside, WHEELS)).toBe(false)
        }
    })

    it('TG-12: none stands in anything else, or where nobody can stand', () => {
      for (const { id } of games.list)
        for (const s of props[id].solids ?? [])
          for (let i = 0; i < 40; i++) {
            const t = (i / 40) * 2 * Math.PI
            const [u, v] = s.r
              ? [Math.cos(t) * s.r, Math.sin(t) * s.r]
              : [
                  Math.max(-s.w, Math.min(s.w, Math.cos(t) * s.w * 1.5)),
                  Math.max(-s.d, Math.min(s.d, Math.sin(t) * s.d * 1.5)),
                ]
            const [sin, cos] = [Math.sin(s.a ?? 0), Math.cos(s.a ?? 0)]
            const at = [s.x + u * cos + v * sin, s.z - u * sin + v * cos]
            for (const o of alone) expect(gap(o, ...at), id).toBeGreaterThan(0)
            expect(town.blocked(...at, 0), id).toBe(false)
          }
    })

    it('TG-12, TS-43: on foot, on wheels or pushing a cart, everyone can still go wherever they could', () => {
      const now = makeFloors(town)
      const solids = games.list.flatMap(({ id }) => props[id].solids ?? [])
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
      const free = (g, p, what) => expect(now.G[g][now.cell(...p)], what).toBe(0)
      for (const { id, stand } of games.list) if (stand) free('w', stand, id)
      for (const s of Object.values(town.stalls)) free('w', s.stand, s.name)
      for (const p of [...town.spots, ...stops]) free('b', p, String(p))
      for (const p of carts) free('p', p, String(p))
    })

    it('TG-10: AST-3R can get near enough to each for it to stir', () => {
      const { G, spot } = makeFloors(town)
      const free = [...G.w.keys()].filter((c) => !G.w[c]).map((c) => spot(c))
      for (const { id, at, near } of games.list)
        expect(Math.min(...free.map(([x, z]) => Math.hypot(x - at.x, z - at.z))), id).toBeLessThan(
          near - 1,
        )
    })

    it('TG-13, TG-17: each is in plain sight from the usual view, a little to either side, and at least half of the way round', () => {
      const [ray, up] = [new THREE.Raycaster(), new THREE.Vector3()]
      ray.far = 60
      town.root.updateMatrixWorld(true)
      const solid = []
      town.root.traverse((o) => {
        if (o.kit && o.body) solid.push(o.body)
      })
      const mats = new Set(solid.map((o) => o.material))
      for (const m of mats) m.side = THREE.DoubleSide
      for (const { id, at, box, live } of games.list) {
        const low = live.boxes ? Math.min(...live.boxes().map((b) => b.y)) : at.y
        const points = [
          [0, 0],
          [0.45, 0],
          [-0.45, 0],
          [0, 0.45],
          [0, -0.45],
        ].map(([dx, dz]) => [at.x + dx, low + (box?.h ?? 0.3) + 0.05, at.z + dz])
        const clear = (turn) => {
          const a = yaw + turn
          ray.ray.direction.set(
            Math.sin(a) * Math.cos(PITCH),
            Math.sin(PITCH),
            Math.cos(a) * Math.cos(PITCH),
          )
          const hidden = points.filter((p) => {
            ray.ray.origin.copy(up.set(...p))
            return solid.some(
              (o) => (
                o.geometry.boundingSphere ?? o.geometry.computeBoundingSphere(),
                ray.intersectObject(o, false).length
              ),
            )
          })
          return hidden.length <= 1
        }
        for (const turn of [0, -0.5, 0.5])
          expect(clear(turn), `${id}, from the usual view turned by ${turn}`).toBe(true)
        const seen = [0, 1, 2, 3, 4, 5, 6, 7].filter((e) => clear((e * Math.PI) / 4))
        expect(seen.length, `${id}, of eight ways round`).toBeGreaterThanOrEqual(4)
      }
    })

    it('TG-16: adds at most a tenth more triangles and a sixth more draw calls', () => {
      const now = count(scene)
      const added = now.triangles - before.triangles
      expect(added).toBeGreaterThan(before.triangles / 60)
      expect(added).toBeLessThan(before.triangles / 10)
      expect(now.calls - before.calls).toBeLessThan(before.calls / 6)
    })

    more?.(() => ({ town, games }))
  })
}

/** For a town's games by themselves: some(ids, { calm, kept }) sets them out in it, with everything they did. */
export function byThemselves({ world, id: place, buildTown, setOut }) {
  const built = gamesOf(BUILT_GAMES, WORLDS, world, place)
  const me = { x: 60, z: 60 }
  let spare
  return function some(ids, { calm = false, kept = {} } = {}) {
    const did = []
    const aside = {}
    const own = (spare ??= buildTown(makeRender()))
    const R = makeRender()
    /** Where the copies of each part are now, null where one is hidden: a list for each part, in the order they were made. */
    const drawn = []
    /** The parts there is one of, in the order they were made. */
    const nodes = []
    const parts = () => {
      const all = R.parts()
      return {
        ...all,
        add(kit) {
          const node = all.add(kit)
          nodes.push(node)
          return node
        },
        many(kits) {
          const list = kits.map(() => null)
          drawn.push(list)
          const { put } = all.many(kits)
          return {
            put(i, m) {
              list[i] = m && new THREE.Vector3().setFromMatrixPosition(m)
              put(i, m)
            },
          }
        },
      }
    }
    const it = setOut({
      scene: new THREE.Scene(),
      render: { ...R, parts },
      town: { ...own, solids: [], root: new THREE.Group() },
      calm,
      play: (sound, step) => did.push(step === undefined ? sound : `${sound} ${step}`),
      list: built.filter((g) => ids.includes(g.id)),
      state: (id) => kept[id] ?? null,
      keep: (id, text) => {
        kept[id] = text
      },
      setAside: (id, text) => {
        aside[id] = text
      },
      person: nothing,
      player: (mood) => did.push(`me: ${mood}`),
      soot: (secs) => did.push(`soot ${secs}`),
    })
    return {
      ...{ did, kept, aside, drawn, nodes, games: it },
      live: (id) => it.get(id).live,
      run(seconds) {
        for (let t = 0; t < seconds; t += 0.02) it.step(t, 0.02, me)
      },
    }
  }
}
