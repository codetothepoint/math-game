// specs/town-games.md TG-11 to TG-16, TG-26, TG-30, TG-31 and TG-50 in Eulerwick, and specs/games/w04-compass-point.md: its games as they
// stand there, and its surprises at work.
import * as THREE from 'three'
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { WORLDS } from '../../src/data/worlds.ts'
import { makeRender } from '../../src/drawing/kit.js'
import { buildCountry } from '../../src/places/compass-point/country.js'
import * as days from '../../src/places/compass-point/days.js'
import { PROPS, setOut } from '../../src/places/compass-point/games/index.js'
import { STOPS as STOPS_OF_HIS } from '../../src/places/compass-point/games/sneaky-gnome.js'
import { SPOTS, YAW } from '../../src/places/compass-point/land.js'
import { buildTown } from '../../src/places/compass-point/town.js'
import { PITCH } from '../../src/places/hearthbake/figures.js'
import { makeFloors, SIZE } from '../../src/places/town/floors.js'
import { gap } from '../../src/places/town/parts.js'
import { places, POUNCES } from '../../src/town-games/lamp-cat/cat.ts'
import { fresh, setOut as startAt, write } from '../../src/town-games/lamplighter/lanes.ts'
import { MAPS } from '../../src/town-games/lamplighter/maps.ts'
import { BUILT_GAMES, gamesOf } from '../../src/town-games/registry.ts'
import { along, CORNERS, SIDES } from '../../src/town-games/square-crab/square.ts'
import { R, roll, STEP, STEPS } from '../../src/town-games/starfish/star.ts'
import { GULLS, WRONG } from '../../src/town-games/weathervane-gulls/gulls.ts'
import { walkedFrom } from './eulerwick-solve.ts'

const WHEELS = SIZE.wheels.room
const built = gamesOf(BUILT_GAMES, WORLDS, 4, 'compass-point')
const nothing = () => undefined
// the lettering is painted on canvases, which this browser stand-in doesn't have
const noPen = new Proxy(
  {},
  {
    get: (_, key) => (key === 'measureText' ? () => ({ width: 1 }) : nothing),
    set: () => true,
  },
)
/** Everything there is to draw, whether it shows just now or not. */
const count = (root) => {
  let [triangles, calls] = [0, 0]
  root.traverse((o) => {
    if (!(o instanceof THREE.Mesh || o instanceof THREE.Sprite)) return
    calls++
    triangles +=
      ((o.geometry.index?.count ?? o.geometry.getAttribute('position').count) / 3) * (o.count ?? 1)
  })
  return { triangles, calls }
}
const env = { play: nothing, state: () => null, keep: nothing, setAside: nothing, person: nothing }
const STOPS = Object.values(days)
  .filter((l) => Array.isArray(l) && typeof l[0] !== 'string')
  .flatMap((list) => (typeof list[0] === 'number' ? [list] : list))

let town, scene, before, alone, games, open
beforeAll(() => {
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(noPen)
  vi.stubGlobal('Path2D', function () {
    return new Proxy({}, { get: () => nothing })
  })
  const render = makeRender()
  town = buildTown(render)
  for (const f of town.moving) f(0, 0.1, [])
  alone = [...town.solids]
  scene = new THREE.Scene()
  scene.add(town.root, buildCountry(render, town).root)
  before = count(scene)
  open = makeFloors(town)
  games = setOut({ ...env, scene, render, town, calm: false, list: built, player: nothing })
}, 30_000)

describe('Eulerwick’s games in the town', () => {
  it('TG-61: every one has a place, and there is no place without one', () => {
    expect(built).toHaveLength(10)
    expect(Object.keys(PROPS).sort()).toEqual(built.map((b) => b.id).sort())
  })

  it('TG-11, TG-12: each puzzle has a spot beside it with room for wheels, clear of every stall', () => {
    for (const { id, stand, at, kind } of games.list) {
      expect(!!stand, id).toBe(kind === 'puzzle')
      if (!stand) continue
      for (const solid of town.solids) expect(gap(solid, ...stand), id).toBeGreaterThan(WHEELS)
      expect(town.blocked(...stand, WHEELS), id).toBe(false)
      expect(Math.hypot(stand[0] - at.x, stand[1] - at.z), id).toBeLessThan(3.8)
      for (const s of Object.values(town.stalls))
        expect(Math.hypot(s.stand[0] - stand[0], s.stand[1] - stand[1]), id).toBeGreaterThan(1.2)
    }
  })

  it('TG-12: none stands in anything else', () => {
    for (const { id } of games.list)
      for (const s of PROPS[id].solids ?? [])
        for (let i = 0; i < 40; i++) {
          const t = (i / 40) * 2 * Math.PI
          const [u, v] = s.r
            ? [Math.cos(t) * s.r, Math.sin(t) * s.r]
            : [
                Math.max(-s.w, Math.min(s.w, Math.cos(t) * s.w * 1.5)),
                Math.max(-s.d, Math.min(s.d, Math.sin(t) * s.d * 1.5)),
              ]
          const [c, k] = s.r ? [1, 0] : [Math.cos(s.a), Math.sin(s.a)]
          for (const o of alone)
            expect(gap(o, s.x + u * c + v * k, s.z - u * k + v * c), id).toBeGreaterThan(-1e-6)
        }
  })

  it('TG-12, TS-43: on foot, on wheels or pushing a pram, everyone can still go wherever they could', () => {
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
    const free = (g, p, what) => expect(now.G[g][now.cell(...p)], what).toBe(0)
    for (const { id, stand } of games.list) if (stand) free('w', stand, id)
    for (const s of Object.values(town.stalls)) free('w', s.stand, s.name)
    for (const p of [...town.spots, ...STOPS]) free('b', p, String(p))
    free('w', town.start, 'the start')
    // and nobody who stops somewhere stands where AST-3R does to play
    for (const { id, stand } of games.list)
      for (const p of [...town.spots, ...STOPS])
        if (stand) expect(Math.hypot(p[0] - stand[0], p[1] - stand[1]), `${id}, ${p}`).toBeGreaterThan(1) // prettier-ignore
  })

  it('TG-10, TG-11: AST-3R can get near enough to each for it to stir', () => {
    const { G, spot } = makeFloors(town)
    const free = [...G.w.keys()].filter((c) => !G.w[c]).map((c) => spot(c))
    for (const { id, at, near } of games.list)
      expect(Math.min(...free.map(([x, z]) => Math.hypot(x - at.x, z - at.z))), id).toBeLessThan(
        near - 1,
      )
  })

  it('TG-13, TG-17: each is in plain sight from the usual view and a little to either side, and the cart and the table from half of the way round', () => {
    const [ray, up] = [new THREE.Raycaster(), new THREE.Vector3()]
    ray.far = 60
    town.root.updateMatrixWorld(true)
    const solid = []
    town.root.traverse((o) => {
      // where the games' moving parts are is not where their points are, so those are left out
      if (o.kit && o.body && !o.body.geometry.attributes.part) solid.push(o.body)
    })
    for (const m of new Set(solid.map((o) => o.material))) m.side = THREE.DoubleSide
    games.step(0, 0.02, { x: 90, z: 90, path: [] })
    for (const { id, box, live } of games.list) {
      const [{ x, z, y = 0, h }] = live.boxes?.() ?? [box]
      // the table is seen in front of its parasol's pole, and the cave in its mouth; houses stand nearer to both
      const inside = { 'fold-and-snip': 0.68, 'bouncing-light': 0.5 }[id]
      const out = inside ? 0.5 : 0
      const hides = (turn) => {
        const a = YAW + turn
        const points = [[0, 0], [0.3, 0], [-0.3, 0], [0, 0.3], [0, -0.3]].map(([u, v]) => [x + u + Math.sin(a) * out, y + h * (inside ?? 1) + 0.05, z + v + Math.cos(a) * out]) // prettier-ignore
        ray.ray.direction.set(
          Math.sin(a) * Math.cos(PITCH),
          Math.sin(PITCH),
          Math.cos(a) * Math.cos(PITCH),
        )
        return points.filter((p) => {
          ray.ray.origin.copy(up.set(...p))
          return solid.some((o) => ray.intersectObject(o, false).length)
        }).length
      }
      for (const turn of inside ? [0, -0.3, 0.3] : [0, -0.5, 0.5])
        expect(hides(turn), `${id}, turned by ${turn}`).toBeLessThanOrEqual(1)
      // the cave is let into its knoll, and is seen from where that looks
      if (id !== 'lamplighter' && id !== 'fold-and-snip') continue
      const round = [1, 2, 3, 4, 5, 6, 7].map((i) => (i / 4) * Math.PI)
      expect(round.filter((turn) => hides(turn) <= 1).length, id).toBeGreaterThanOrEqual(4)
    }
    // CO-1001: and wherever the gnome stands still on his way, his hat and his face are, with AST-3R free to come near
    const { G, spot } = makeFloors(town)
    const free = [...G.w.keys()].filter((c) => !G.w[c]).map((c) => spot(c))
    const look = [Math.sin(YAW) * Math.cos(PITCH), Math.sin(PITCH), Math.cos(YAW) * Math.cos(PITCH)]
    ray.ray.direction.set(...look)
    for (const [i, { p }] of STOPS_OF_HIS.entries()) {
      for (const y of [0.5, 0.95]) {
        ray.ray.origin.set(p[0] + look[0] * 0.3, y, p[1] + look[2] * 0.3)
        expect(solid.some((o) => ray.intersectObject(o, false).length), `stop ${i}, ${y} up`).toBe(false) // prettier-ignore
      }
      expect(Math.min(...free.map(([x, z]) => Math.hypot(x - p[0], z - p[1]))), `stop ${i}`).toBeLessThan(2.5) // prettier-ignore
    }
  })

  it('TG-16: at most a tenth more triangles, and no more than 295 draw calls in all', () => {
    const now = count(scene)
    const added = now.triangles - before.triangles
    expect(added).toBeGreaterThan(before.triangles / 60)
    expect(added).toBeLessThan(before.triangles / 10)
    expect(now.calls).toBeLessThanOrEqual(295)
  })
})

describe('Eulerwick’s surprises', () => {
  const far = { x: 60, z: 60, dir: 0, path: [], go: nothing }
  let spare
  /** These alone in the town, and everything they did. */
  function some(ids, { calm = false, kept = {}, me = far, inView = () => true } = {}) {
    const did = []
    const aside = {}
    const own = (spare ??= buildTown(makeRender()))
    const render = makeRender()
    /** Where the copies of each part are now, null where one is hidden. */
    const drawn = []
    /** The parts there is one of, in the order they were made. */
    const nodes = []
    const parts = () => {
      const all = render.parts()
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
    const world = new THREE.Scene()
    const it = setOut({
      scene: world,
      render: { ...render, parts },
      town: { ...own, solids: [], moving: [], root: new THREE.Group() },
      calm,
      play: (sound) => did.push(sound),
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
      inView,
    })
    let clock = 0
    return {
      ...{ did, kept, aside, drawn, nodes, games: it, town: own },
      live: (id) => it.get(id).live,
      run(seconds, each) {
        for (let t = 0; t < seconds; t += 0.02) {
          it.step((clock += 0.02), 0.02, me)
          each?.()
        }
      },
    }
  }
  const heard = (did, sound) => did.filter((d) => d === sound).length
  const TOUCHES = ['lamp-cat', 'square-crab', 'starfish', 'weathervane-gulls']

  it('TG-14, TG-30: each goes off at once, says so, and keeps that it has been found', () => {
    for (const id of TOUCHES) {
      const { live, kept, did } = some([id])
      expect(kept[id], id).toBeFalsy()
      expect(live(id).touch(far).length, id).toBeGreaterThan(20)
      expect(did.length, id).toBeGreaterThan(1)
      expect(kept[id], id).toBeTruthy()
    }
  })

  it('TG-31: what can’t be read is set aside, and the game starts fresh', () => {
    const kept = { 'lamp-cat': '2', 'square-crab': 'x', starfish: '0', 'weathervane-gulls': '5' }
    const { aside, live } = some(TOUCHES, { kept: { ...kept } })
    expect(aside).toEqual(kept)
    expect(live('weathervane-gulls').touch(far)).toMatch(/^The wind swings/)
    const puzzles = built.filter((g) => g.kind === 'puzzle').map((g) => g.id)
    expect(puzzles).toHaveLength(4)
    expect(() => some(puzzles, { kept: Object.fromEntries(puzzles.map((id) => [id, 'no'])) })).not.toThrow() // prettier-ignore
  })

  it.each(TOUCHES)(
    'TG-26: a tap while %s is under way has it done at once, and is no more',
    (id) => {
      const { live, run, kept, nodes } = some([id])
      run(0.1)
      expect(live(id).touch(far)).not.toBe('')
      run(1)
      const was = kept[id]
      expect(live(id).touch(far)).toBe('')
      run(0.5)
      const at = nodes.map((n) => n.position.clone())
      run(0.04)
      nodes.forEach((n, i) => {
        expect(n.position.distanceTo(at[i])).toBeLessThan(0.02)
      })
      expect(kept[id]).toBe(was)
      // and it can be done again
      expect(live(id).touch(far)).not.toBe('')
    },
  )

  it.each(TOUCHES)(
    'TG-50: under reduce motion a tap on %s shows a still moment of it, and then how it ends',
    (id) => {
      const { live, run, nodes, did } = some([id], { calm: true })
      run(0.1)
      const all = () => nodes.map((n) => [n.position.clone(), n.quaternion.clone()])
      const off = (was) => Math.max(...nodes.map((n, i) => Math.max(n.position.distanceTo(was[i][0]), n.quaternion.angleTo(was[i][1])))) // prettier-ignore
      // the gulls have two things to show
      for (let i = 0; i < 2; i++) {
        const rest = all()
        expect(live(id).touch(far)).not.toBe('')
        run(0.04)
        const shown = all()
        expect(off(rest), id).toBeGreaterThan(0.5)
        run(2.4, () => expect(off(shown), id).toBeLessThan(0.01))
        run(0.3)
        run(3, () => expect(off(rest), id).toBeLessThan(0.01))
      }
      // and another tap meanwhile ends it
      const rest = all()
      live(id).touch(far)
      run(0.5)
      expect(live(id).touch(far)).toBe('')
      run(0.04)
      expect(off(rest), id).toBeLessThan(0.01)
      expect(did.length).toBeLessThan(25)
    },
  )

  it('CO-107: of the seven lanterns on the cart as many burn as he has lit of his map, the last only once it is done', () => {
    const { drawn, games, kept, run } = some(['lamplighter'], { kept: {} })
    const [lanterns] = drawn
    /** The dark ones are drawn first, then the lit ones, each in its own place. */
    const lit = (text) => {
      kept.lamplighter = text
      games.show('lamplighter')
      run(0.04)
      const [dark, bright] = [lanterns.slice(0, 7), lanterns.slice(7)].map((l) => l.filter(Boolean).length) // prettier-ignore
      expect([lanterns.length, dark + bright]).toEqual([14, 7])
      return bright
    }
    for (const [i, { lanes }] of MAPS.entries()) {
      const { start, way } = walkedFrom(i).find((s) => s.way)
      for (let n = 0; n <= lanes.length; n++) {
        const on = lit(write({ ...startAt(fresh(i), start), way: way.slice(0, n) }))
        expect(on === 7, `map ${i}, ${n} lit`).toBe(n === lanes.length)
        expect(Math.abs(on - (7 * n) / lanes.length), `map ${i}, ${n} lit`).toBeLessThan(1)
      }
    }
  })

  describe('the cat (CO-401 to CO-403)', () => {
    it('every time it comes down the light has just been there, and in the end it sits on it', () => {
      const { live, run, nodes, did } = some(['lamp-cat'])
      const [spot, cat] = nodes
      const apart = () => Math.hypot(spot.position.x - cat.position.x, spot.position.z - cat.position.z) // prettier-ignore
      run(0.1)
      expect(apart()).toBeLessThan(0.05)
      live('lamp-cat').touch(far)
      let [away, leaps, was, out] = [0, 0, 0, 0]
      run(12, () => {
        const far = apart() > 0.6
        if (far && !was) away++
        was = far
        leaps = Math.max(leaps, cat.position.y)
        out = Math.max(out, Math.hypot(cat.position.x - SPOTS.cat.x, cat.position.z - SPOTS.cat.z))
      })
      expect(away).toBe(POUNCES)
      expect(leaps).toBeGreaterThan(0.8)
      expect(out).toBeLessThan(SPOTS.cat.r)
      expect(apart()).toBeLessThan(0.05)
      expect(heard(did, 'hop')).toBe(POUNCES - 1)
      expect(did).toContain('purr')
    })

    it('it goes round AST-3R, wherever on the lawn that is', () => {
      for (let i = 0; i < 24; i++)
        for (const r of [0.6, 1.2, 1.8]) {
          const me = [Math.sin(i) * r, Math.cos(i) * r]
          for (const first of [0, 0.29, 0.58]) {
            const all = places([-0.5, 0.35], me, first)
            expect(all).toHaveLength(POUNCES)
            for (const p of all.slice(0, -1)) expect(Math.hypot(p[0] - me[0], p[1] - me[1])).toBeGreaterThan(0.94) // prettier-ignore
          }
        }
    })
  })

  describe('the crab (CO-501 to CO-503)', () => {
    it('proof 4: four sides as long as each other and four square corners, and it always goes sideways', () => {
      const sides = CORNERS.map((p, i) => {
        const q = CORNERS[(i + 1) % SIDES]
        return [q[0] - p[0], q[1] - p[1]]
      })
      sides.forEach(([x, y], i) => {
        const [u, v] = sides[(i + 1) % SIDES]
        expect(Math.hypot(x, y)).toBeCloseTo(Math.hypot(u, v), 9)
        expect(x * u + y * v).toBeCloseTo(0, 9)
        const { turn } = along(i + 0.5)
        expect(Math.sin(turn) * x + Math.cos(turn) * y).toBeCloseTo(0, 9)
      })
      expect(along(2, 0).turn - along(1).turn).toBeCloseTo(0, 9)
      expect(along(2, 1).turn - along(1).turn).toBeCloseTo(Math.PI / 2, 9)
    })

    it('its feet draw the square as it goes, and it is home again at the end', () => {
      const { live, run, nodes, drawn } = some(['square-crab'])
      const [crab] = nodes
      const [prints] = drawn
      run(0.1)
      const home = crab.position.clone()
      expect(prints.filter(Boolean)).toHaveLength(0)
      live('square-crab').touch(far)
      let many = 0
      let most = 0
      run(9, () => {
        const now = prints.filter(Boolean).length
        expect(now).toBeGreaterThanOrEqual(many)
        many = now
        most = Math.max(most, Math.hypot(crab.position.x - home.x, crab.position.z - home.z))
      })
      expect(many).toBe(prints.length)
      expect(most).toBeGreaterThan(2.8)
      expect(crab.position.distanceTo(home)).toBeLessThan(0.05)
      // found before, its square is still there
      expect(
        some(['square-crab'], { kept: { 'square-crab': '1' } }).live('square-crab'),
      ).toBeTruthy()
    })
  })

  describe('the starfish (CO-601 to CO-603)', () => {
    it('proof 5: it rolls a fifth of a turn at a time over the tip of an arm, which stays where it is', () => {
      for (let n = 0; n < STEPS; n++) {
        // the tip that it turns over: where it comes down next
        const tip = (n + 0.5) * STEP
        for (const u of [0, 0.2, 0.5, 0.8, 0.999]) {
          const { far: x, high } = roll(n + u)
          expect(Math.hypot(tip - x, high)).toBeCloseTo(R, 6)
          expect(high).toBeGreaterThan(R * 0.8)
        }
        expect(roll(n).turn).toBeCloseTo((n * 2 * Math.PI) / 5, 9)
      }
      expect(roll(STEPS).turn).toBeCloseTo(2 * Math.PI, 9)
    })

    it('it gets out of the pool, along the sand, and is back in it', () => {
      const { live, run, nodes, did, town } = some(['starfish'])
      const [star] = nodes
      run(0.1)
      const home = star.position.clone()
      live('starfish').touch(far)
      let most = 0
      run(9, () => {
        most = Math.max(most, Math.hypot(star.position.x - home.x, star.position.z - home.z))
        // never in the ground, once it is out of the water
        if (Math.hypot(star.position.x - SPOTS.pool.x, star.position.z - SPOTS.pool.z) > 1.7) expect(star.position.y - town.height(star.position.x, star.position.z)).toBeGreaterThan(R * 0.6) // prettier-ignore
      })
      expect(most).toBeGreaterThan(4.5)
      expect(star.position.distanceTo(home)).toBeLessThan(0.05)
      expect(heard(did, 'bounce')).toBe(2 * STEPS)
      expect(heard(did, 'splash')).toBe(2)
    })
  })

  describe('the gulls (CO-701 to CO-704)', () => {
    it('stir by themselves only while they are on the screen', () => {
      const me = { ...far, x: SPOTS.vane.x, z: SPOTS.vane.z }
      for (const seen of [true, false]) {
        const { did, run } = some(['weathervane-gulls'], { me, inView: () => seen })
        run(60)
        expect(did.includes('gull')).toBe(seen)
      }
    })

    const birds = (nodes) => nodes.filter((_, i) => i % 3 === 0)
    /** Which way each looks, against the first. */
    const looks = (nodes) => birds(nodes).map((b) => Math.cos(b.rotation.y - birds(nodes)[0].rotation.y)) // prettier-ignore
    it('three look into the wind and one the wrong way, and they go round together', () => {
      const { live, run, nodes, kept, town } = some(['weathervane-gulls'])
      run(0.1)
      expect(birds(nodes)).toHaveLength(GULLS)
      const others = looks(nodes).map((c, i) => (i === WRONG ? -c : c))
      for (const c of others) expect(c).toBeGreaterThan(0.99)
      live('weathervane-gulls').touch(far)
      let [turned, was] = [0, town.vane.node.rotation.y]
      run(2.4, () => {
        const a = town.vane.node.rotation.y
        turned += Math.abs(Math.atan2(Math.sin(a - was), Math.cos(a - was)))
        was = a
        for (const c of looks(nodes).map((c, i) => (i === WRONG ? -c : c))) expect(c).toBeGreaterThan(0.99) // prettier-ignore
      })
      expect(turned).toBeGreaterThan(6)
      expect(kept['weathervane-gulls']).toBe('1')
    })

    it('the next wind blows that one off, and it comes back and sits down the wrong way again', () => {
      const { live, run, nodes, did, kept } = some(['weathervane-gulls'], { kept: { 'weathervane-gulls': '1' } }) // prettier-ignore
      run(0.1)
      const bird = birds(nodes)[WRONG]
      expect(live('weathervane-gulls').touch(far)).toMatch(/blown off/)
      let most = 0
      const stay = birds(nodes).filter((b) => b !== bird)
      run(6, () => {
        most = Math.max(most, Math.hypot(bird.position.x - SPOTS.vane.x, bird.position.z - SPOTS.vane.z)) // prettier-ignore
        for (const b of stay) expect(Math.hypot(b.position.x - SPOTS.vane.x, b.position.z - SPOTS.vane.z)).toBeLessThan(1) // prettier-ignore
      })
      expect(most).toBeGreaterThan(2.4)
      expect(Math.hypot(bird.position.x - SPOTS.vane.x, bird.position.z - SPOTS.vane.z)).toBeLessThan(1) // prettier-ignore
      expect(looks(nodes)[WRONG]).toBeLessThan(-0.99)
      expect(did).toContain('gull')
      expect(kept['weathervane-gulls']).toBe('0')
    })
  })
})
