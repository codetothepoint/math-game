// specs/town-games.md TG-11 to TG-16, TG-26, TG-30, TG-31 and TG-50 in Evenwheel, and specs/games/w04-cogsworth.md: its games as they
// stand there, and its surprises at work.
import * as THREE from 'three'
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { WORLDS } from '../../src/data/worlds.ts'
import { makeRender } from '../../src/drawing/kit.js'
import { buildCountry } from '../../src/places/cogsworth/country.js'
import { CALLS, MIDDLE, ROWS, WORKSHOP } from '../../src/places/cogsworth/days.js'
import { PROPS, setOut } from '../../src/places/cogsworth/games/index.js'
import { APART, POOL, PUMP } from '../../src/places/cogsworth/games/pump.js'
import { CORNERS, LANES } from '../../src/places/cogsworth/games/busy-bee.js'
import { COG, FACE, PADDOCK, SIEVE, SPOTS, TOWER, YAW } from '../../src/places/cogsworth/land.js'
import { buildTown } from '../../src/places/cogsworth/town.js'
import { PITCH } from '../../src/places/hearthbake/figures.js'
import { makeFloors, SIZE } from '../../src/places/town/floors.js'
import { gap } from '../../src/places/town/parts.js'
import { place } from '../../src/town-games/pump/pump.ts'
import { multiples } from '../../src/town-games/number-wall/wall.ts'
import { BUILT_GAMES, builtGame, gamesOf } from '../../src/town-games/registry.ts'

const WHEELS = SIZE.wheels.room
const built = gamesOf(BUILT_GAMES, WORLDS, 4, 'cogsworth')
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

let town, scene, before, alone, games, open
beforeAll(() => {
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(noPen)
  const render = makeRender()
  town = buildTown(render)
  for (const f of town.moving) f(0, 0.1, [])
  alone = [...town.solids]
  scene = new THREE.Scene()
  scene.add(town.root, buildCountry(render, town).root)
  before = count(scene)
  open = makeFloors(town)
  games = setOut({ ...env, scene, render, town, calm: false, list: built, player: nothing })
})

describe('Evenwheel’s games in the town', () => {
  it('TG-61: every one has a place, and there is no place without one', () => {
    expect(built).toHaveLength(12)
    expect(Object.keys(PROPS).sort()).toEqual(built.map((b) => b.id).sort())
  })

  it('TG-11, TG-12, TG-20: each that leans in has a spot beside it with room for wheels, clear of every stall', () => {
    for (const { id, stand, at } of games.list) {
      expect(!!stand, id).toBe(!!builtGame(BUILT_GAMES, 4, 'cogsworth', id).load)
      if (!stand) continue
      for (const solid of town.solids) expect(gap(solid, ...stand), id).toBeGreaterThan(WHEELS)
      expect(town.blocked(...stand, WHEELS), id).toBe(false)
      expect(Math.hypot(stand[0] - at.x, stand[1] - at.z), id).toBeLessThan(2.2)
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
          for (const o of alone) expect(gap(o, s.x + u, s.z + v), id).toBeGreaterThan(0)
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
    const free = (g, p, what) => expect(now.G[g][now.cell(...p)], what).toBe(0)
    for (const { id, stand } of games.list) if (stand) free('w', stand, id)
    for (const s of Object.values(town.stalls)) free('w', s.stand, s.name)
    for (const p of [...town.spots, ...ROWS]) free('b', p, String(p))
    for (const p of MIDDLE) free('w', p, String(p))
    for (const p of [WORKSHOP, ...CALLS]) free('p', p, String(p))
    free('w', town.start, 'the start')
    // and nobody who stops somewhere stands where AST-3R does to play
    for (const { id, stand } of games.list)
      for (const p of [...town.spots, ...MIDDLE, ...ROWS, ...CALLS])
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

  it('TG-13, TG-17: each is in plain sight from the usual view, a little to either side, and at least half of the way round', () => {
    const [ray, up] = [new THREE.Raycaster(), new THREE.Vector3()]
    ray.far = 60
    town.root.updateMatrixWorld(true)
    const solid = []
    town.root.traverse((o) => {
      // where the games' moving parts are is not where their points are, so those are left out
      if (o.kit && o.body && !o.body.geometry.attributes.part) solid.push(o.body)
    })
    const mats = new Set(solid.map((o) => o.material))
    for (const m of mats) m.side = THREE.DoubleSide
    for (const { id, at, box, live } of games.list) {
      const boxes = live.boxes?.() ?? [box]
      // the prank at noon has nothing of its own in the town
      if (!boxes.length) {
        expect(id).toBe('thirteen-oclock')
        continue
      }
      // the mouse’s clock is a face on a wall, so it is seen from in front of that
      const face = id === 'mouse-and-clock'
      const mid = face ? boxes[0] : { x: at.x, z: at.z }
      const high = face ? FACE.y : (boxes[0].y ?? at.y) + boxes[0].h + 0.05
      const [s, c] = [Math.sin(TOWER.a), Math.cos(TOWER.a)]
      const points = [
        [0, 0],
        [0.45, 0],
        [-0.45, 0],
        [0, 0.45],
        [0, -0.45],
      ].map(([u, v]) =>
        face
          ? [mid.x + u * c + 0.3 * s, high + v, mid.z - u * s + 0.3 * c]
          : [mid.x + u, high, mid.z + v],
      )
      const clear = (turn) => {
        const a = YAW + turn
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
      expect(seen.length, `${id}, of eight ways round`).toBeGreaterThanOrEqual(face ? 3 : 4)
    }
  })

  it('TG-16: adds at most a tenth more triangles, and six draw calls', () => {
    const now = count(scene)
    const added = now.triangles - before.triangles
    expect(added).toBeGreaterThan(before.triangles / 40)
    expect(added).toBeLessThan(before.triangles / 10)
    expect(now.calls - before.calls).toBe(6)
    // and one more while the wall of numbers is lit
    scene.getObjectByName('lights on the wall').visible = true
    expect(count(scene).calls - now.calls).toBe(1)
    scene.getObjectByName('lights on the wall').visible = false
  })
})

describe('Evenwheel’s surprises', () => {
  const me = { x: 60, z: 60 }
  let spare
  /** These alone in the town, and everything they did. */
  function some(ids, { calm = false, kept = {} } = {}) {
    const did = []
    const aside = {}
    const own = (spare ??= buildTown(makeRender()))
    const root = new THREE.Group()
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
      town: { ...own, solids: [], root },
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
    })
    let clock = 0
    return {
      ...{ did, kept, aside, drawn, nodes, games: it, town: own, root },
      live: (id) => it.get(id).live,
      run(seconds, each) {
        for (let t = 0; t < seconds; t += 0.02) {
          it.step((clock += 0.02), 0.02, me)
          each?.()
        }
      },
    }
  }
  const TOUCHES = ['mouse-and-clock', 'counting-sheep', 'cabbage-caterpillar', 'musical-cats', 'pump'] // prettier-ignore
  const heard = (did, sound) => did.filter((d) => d === sound).length

  it('TG-14, TG-30: each goes off at once, says so, and keeps that it has been found', () => {
    const { live, kept, did } = some(TOUCHES)
    for (const id of TOUCHES) {
      expect(kept[id], id).toBeFalsy()
      did.length = 0
      expect(live(id).touch(me).length, id).toBeGreaterThan(20)
      expect(did.length, id).toBeGreaterThan(1)
      expect(kept[id], id).toBeTruthy()
    }
  })

  it('TG-31: what can’t be read is set aside, and the game starts fresh', () => {
    const kept = {
      'mouse-and-clock': '13',
      'counting-sheep': 'x',
      'cabbage-caterpillar': '9',
      'musical-cats': '2',
      pump: '2',
      'cog-bench': '0:--',
      'busy-bee': '0:0,2',
      'dove-rows': 'no',
      'party-tables': '1',
    }
    const { aside, live } = some(TOUCHES, { kept: { ...kept } })
    expect(aside).toEqual(Object.fromEntries(TOUCHES.map((id) => [id, kept[id]])))
    expect(live('mouse-and-clock').touch(me)).toMatch(/strikes one/)
    // a puzzle reads its own when it opens, and until then stands as it does for a new player
    const puzzles = built.filter((g) => g.kind === 'toy' || g.kind === 'puzzle').map((g) => g.id)
    expect(puzzles).toHaveLength(4)
    expect(() => some(puzzles, { kept })).not.toThrow()
  })

  it('TG-31: what a browser still keeps of games that are gone is left alone, and the town opens with it', () => {
    const gone = { 'ring-of-pots': '12385674', dovecote: '010101010101:000000000000:2' }
    const { aside, kept, run, games: all } = some(built.map((g) => g.id), { kept: { ...gone } }) // prettier-ignore
    run(0.5)
    expect(all.list).toHaveLength(12)
    expect(aside).toEqual({})
    expect(kept).toEqual(gone)
  })

  it('CG-105, CG-205, CG-306: the town shows each puzzle as it was left', () => {
    const n = (list) => list.filter(Boolean).length
    // the bee has been to three of five flowers, to some of nineteen, or is home from all
    for (const [kept, open] of [
      [null, 0],
      ['0:0,1,2,3', 4],
      // of nineteen, one is less than one of seven; and all of them before it is home are all
      ['5:0,1', 1],
      ['5:0,1,2,3,4,9', 2],
      ['0:0,1,2,3,4,5', 7],
      ['0:0,1,2,3,4,5,0', 7],
    ]) {
      const { drawn, run } = some(['busy-bee'], { kept: { 'busy-bee': kept } })
      run(0.1)
      expect(drawn.map(n), kept).toEqual([7 - open, open])
    }
    for (const [kept, doves, scarves] of [
      [null, 6, 6], // two of each of three flocks wait on the roof
      ['0:2x8::5443:0.8.-.-', 9 + 4, 9 + 4],
      ['0:2x8::5443:0.8.12.5', 16, 16],
      // a house bigger than this one: what is outside its three rows of eight doesn't show
      ['2:3x10:14:64223255:0.6.10.12.15.18.20.25', 23, 23],
    ]) {
      const { drawn, run } = some(['dove-rows'], { kept: { 'dove-rows': kept } })
      run(0.1)
      expect(drawn.map(n), kept).toEqual([doves, scarves])
    }
    const { nodes } = some(['cog-bench'], { kept: { 'cog-bench': '0:2--' } })
    // the large one on its peg lies on the table, tooth in tooth with both ends, and the others hang on their hooks
    const [crank, her, , , large, other] = nodes.map((n) => n.position)
    expect(large.y).toBeCloseTo(crank.y, 6)
    expect(other.y).toBeLessThan(crank.y - 0.2)
    const [a, b] = [crank, her].map((p) => Math.hypot(p.x - large.x, p.z - large.z))
    expect(a).toBeCloseTo(b, 4)
  })

  it('CG-201: the bed in the town is a garden too: it has a round, which its bee flies, and no two of its lanes cross', () => {
    const on = (a, b) => LANES.some(([p, q]) => (p === a && q === b) || (p === b && q === a))
    CORNERS.forEach((_, i) => {
      expect(on(i, (i + 1) % CORNERS.length), String(i)).toBe(true)
    })
    const side = ([a, b], [c, d], [e, f]) => Math.sign((c - a) * (f - b) - (d - b) * (e - a))
    for (const [a, b] of LANES)
      for (const [c, d] of LANES) {
        if (new Set([a, b, c, d]).size < 4) continue
        const [p, q, r, s] = [a, b, c, d].map((i) => CORNERS[i])
        expect(side(p, q, r) !== side(p, q, s) && side(r, s, p) !== side(r, s, q), `${a}-${b}, ${c}-${d}`).toBe(false) // prettier-ignore
      }
    const { live, nodes, run } = some(['busy-bee'])
    run(0.1)
    const home = nodes[0].position.clone()
    live('busy-bee').stir()
    let far = 0
    run(8, () => {
      far = Math.max(far, nodes[0].position.distanceTo(home))
      expect(Math.hypot(nodes[0].position.x - SPOTS.bee.x, nodes[0].position.z - SPOTS.bee.z)).toBeLessThan(1.1) // prettier-ignore
    })
    expect(far).toBeGreaterThan(1.3)
    expect(nodes[0].position.distanceTo(home)).toBeLessThan(0.2)
  })

  it('TG-10: a dove looks out of a hole that nobody sleeps in, and is gone again', () => {
    const { live, drawn, run } = some(['dove-rows'])
    run(0.1)
    const n = () => drawn[0].filter(Boolean).length
    live('dove-rows').stir()
    run(1)
    expect(n()).toBe(7)
    run(2)
    expect(n()).toBe(6)
  })

  describe('the number wall', () => {
    /** The numbers written on the pane before the wall, and where, since it was last wiped; none while it isn't there. */
    let written = []
    beforeEach(() => {
      let [at, saved] = [[1, 0, 0], []]
      const pen = {
        clearRect: () => (written = []),
        save: () => saved.push([...at]),
        restore: () => (at = saved.pop()),
        scale: (k) => (at[0] *= k),
        translate: (x, y) => (at = [at[0], at[1] + x * at[0], at[2] + y * at[0]]),
        fillText: (text) => written.push([Number(text), at[1], at[2]]),
      }
      const all = new Proxy(pen, { get: (o, k) => o[k] ?? nothing, set: () => true })
      vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(all)
    })
    afterEach(() => {
      vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(noPen)
    })
    const lit = ({ root }) => {
      const pane = root.getObjectByName('lights on the wall')
      if (!pane.visible) return []
      root.updateMatrixWorld(true)
      const { width } = pane.material.uniforms.map.value.image
      const across = pane.geometry.parameters.width
      return written.map(([n, x, y]) => {
        const p = pane.localToWorld(new THREE.Vector3((x / width - 0.5) * across, (0.5 - y / width) * across, 0)) // prettier-ignore
        const [u, v] = [p.x - SIEVE.x, p.z - SIEVE.z]
        const [cos, sin] = [Math.cos(SIEVE.a), Math.sin(SIEVE.a)]
        const [column, row] = [(n - 1) % 10, Math.floor((n - 1) / 10)]
        // right on its own tile, and before the wall
        expect((u * cos - v * sin) / SIEVE.tile + 4.5, String(n)).toBeCloseTo(column, 6)
        expect(9.5 - (p.y - SIEVE.y) / SIEVE.tile, String(n)).toBeCloseTo(row, 6)
        expect(u * sin + v * cos).toBeGreaterThan(0.15)
        return n
      })
    }
    it('CG-1010: leant back out, the lights of the number touched last run once over it, each on its own tile', () => {
      for (const calm of [false, true]) {
        const all = some(['number-wall'], { calm, kept: { 'number-wall': '7' } })
        const { live, run, did } = all
        run(1.5)
        // it doesn't by itself, on another day
        expect(lit(all)).toEqual([])
        live('number-wall').show('13')
        run(0.5)
        expect(lit(all)).toEqual([])
        run(2)
        expect(lit(all)).toEqual(multiples(13))
        run(4)
        expect(lit(all)).toEqual([])
        expect(did).toEqual([])
      }
    })
    it('TG-10: now and then the lights of one number glint on it, and are gone', () => {
      const all = some(['number-wall'])
      const { live, run } = all
      live('number-wall').stir()
      run(1)
      const glints = lit(all)
      expect(glints.length).toBeGreaterThan(2)
      expect(glints).toEqual(multiples(glints[0]).slice(0, glints.length))
      run(6)
      expect(lit(all)).toEqual([])
    })
    it('CG-1010: its lights lie over the numbers painted on the wall, whichever way the view is turned, and under whoever stands before it', () => {
      const { root } = some(['number-wall'])
      const order = root.getObjectByName('lights on the wall').renderOrder
      const painted = []
      town.root.traverse((o) => {
        if (o.isMesh && o.material.transparent && o.material.uniforms?.map) painted.push(o.renderOrder) // prettier-ignore
      })
      expect(painted.length).toBeGreaterThan(0)
      expect(order).toBeGreaterThan(Math.min(...painted))
      expect(order).toBeLessThan(1) // the shadows under people, and then the people
    })
    it('TG-10, AD-10: it doesn’t glint while AST-3R is behind it, nor in the middle of the lights of what was played', () => {
      const all = some(['number-wall'])
      const live = all.live('number-wall')
      const [cos, sin] = [Math.cos(SIEVE.a), Math.sin(SIEVE.a)]
      live.step(0, 0.02, { x: SIEVE.x - 2 * sin, z: SIEVE.z - 2 * cos })
      live.stir()
      expect(all.did).toEqual([])
      live.step(0, 0.02, { x: SIEVE.x + 2 * sin, z: SIEVE.z + 2 * cos })
      live.show('13')
      live.stir()
      expect(all.did).toEqual([])
      for (let i = 0; i < 400; i++)
        live.step(0, 0.02, { x: SIEVE.x + 2 * sin, z: SIEVE.z + 2 * cos })
      live.stir()
      expect(all.did).toEqual(['star'])
    })
    it('TS-45: AST-3R stops right before it, on open grass, with the bed between', () => {
      const [x, z] = PROPS['number-wall'].stand
      expect([x, z]).toEqual(SPOTS.wall.from)
      const [cos, sin] = [Math.cos(SIEVE.a), Math.sin(SIEVE.a)]
      expect((x - SIEVE.x) * cos - (z - SIEVE.z) * sin).toBeCloseTo(0, 1)
      expect((x - SIEVE.x) * sin + (z - SIEVE.z) * cos).toBeGreaterThan(1.36 + WHEELS)
    })
  })

  describe('the pump', () => {
    const ducks = (drawn) => drawn[2].filter(Boolean)
    it('CG-901: the pool is round, in the exact middle of the barn’s cog, and the pump stands beside it', () => {
      const [pool, pump] = PROPS.pump.solids
      expect([pool.x, pool.z]).toEqual([COG.barn.x, COG.barn.z])
      expect([PROPS.pump.at.x, PROPS.pump.at.z]).toEqual([COG.barn.x, COG.barn.z])
      // and that is how it is drawn: turned about that very place, as far out as it is solid
      const turned = []
      const kit = new Proxy({}, { get: (_, f) => (...a) => (f === 'lathe' && turned.push(a), kit) }) // prettier-ignore
      PROPS.pump.still(kit)
      const [[x, , z, stone]] = turned
      expect([x, z, Math.max(...stone.map(([r]) => r))]).toEqual([0, 0, pool.r])
      // inside the tile band round the hub, and clear of it all round
      expect(pool.r).toBeLessThan(COG.barn.hub - 0.55)
      const away = Math.hypot(pump.x - pool.x, pump.z - pool.z)
      expect(away).toBeGreaterThan(pool.r + 0.1)
      expect(away).toBeLessThan(pool.r + 0.6)
      // on the side away from the usual view
      expect((pump.x - pool.x) * Math.sin(YAW) + (pump.z - pool.z) * Math.cos(YAW)).toBeLessThan(-1) // prettier-ignore
      expect([PUMP.x, PUMP.z]).toEqual([pump.x, pump.z])
    })

    it('CG-901: they come 1, 3, 5 and 7 at a time and swim in a true square in the middle, clear of each other and of the rim', () => {
      for (const calm of [false, true]) {
        const { live, drawn, run, kept, did } = some(['pump'], { calm })
        const it = live('pump')
        for (let side = 1; side <= 4; side++) {
          expect(it.touch(me)).toMatch(side === 1 ? /a duckling comes/ : new RegExp(`${2 * side - 1} more ducklings .* ${side * side} swim there in a square, ${side} by ${side}`)) // prettier-ignore
          expect(kept.pump).toBe(String(side * side))
          run(calm ? 0.1 : 7)
          const swim = ducks(drawn)
          expect(swim).toHaveLength(side * side)
          swim.forEach((p, i) => {
            const [u, v] = place(i, side).map((d) => d * APART)
            const [c, s] = [Math.cos(YAW), Math.sin(YAW)]
            expect(p.x).toBeCloseTo(COG.barn.x + u * c + v * s, 6)
            expect(p.z).toBeCloseTo(COG.barn.z + v * c - u * s, 6)
            // each is about 0.28 long
            expect(Math.hypot(p.x - COG.barn.x, p.z - COG.barn.z)).toBeLessThan(POOL.water - 0.14)
            for (const q of swim.slice(i + 1)) expect(p.distanceTo(q)).toBeGreaterThan(0.3)
          })
        }
        if (!calm) expect(did).toEqual(expect.arrayContaining(['creak', 'pour', 'quack 2', 'splash'])) // prettier-ignore
        expect(it.touch(me)).toMatch(/All sixteen .* in one line/)
        run(calm ? 0.1 : 9)
        expect(ducks(drawn)).toHaveLength(0)
        expect(kept.pump).toBe('0')
        expect(it.touch(me)).toMatch(/a duckling comes/)
      }
    })

    it('CG-901, CG-902: they come from the grass and go back to it, over no bed, through nothing, and round whoever stands there', () => {
      const { town: own } = some([])
      const beds = own.solids.filter((s) => Math.hypot(s.x - COG.barn.x, s.z - COG.barn.z) < COG.barn.r) // prettier-ignore
      expect(beds.length).toBeGreaterThan(10)
      const way = COG.barn.turn + (2 * Math.PI) / 3
      const on = (d, off = 0) => ({ x: COG.barn.x + Math.cos(way) * d - Math.sin(way) * off, z: COG.barn.z + Math.sin(way) * d + Math.cos(way) * off }) // prettier-ignore
      for (const who of [null, on(3), on(4.2, 0.3), on(1.7, -0.2), on(6)])
        for (const from of ['9', '16']) {
          const { drawn, games: all } = some(['pump'], { kept: { pump: from } })
          all.get('pump').live.touch()
          let [most, was] = [0, []]
          for (let t = 0; t < 9; t += 0.02) {
            all.step(t, 0.02, who ?? me)
            const now = drawn[2].map((p) => p && p.clone())
            now.forEach((p, i) => {
              if (!p) return
              const d = Math.hypot(p.x - COG.barn.x, p.z - COG.barn.z)
              most = Math.max(most, d)
              if (was[i]) expect(p.distanceTo(was[i]), `${i} at ${d}`).toBeLessThan(0.16)
              if (p.y > 0.12) return
              if (!who) for (const s of beds) expect(gap(s, p.x, p.z), `${i} at ${d}`).toBeGreaterThan(0.2) // prettier-ignore
              if (who && was[i]) expect(Math.hypot(p.x - who.x, p.z - who.z), `${i} at ${d}`).toBeGreaterThan(0.5) // prettier-ignore
            })
            was = now
          }
          expect(most).toBeGreaterThan(COG.barn.r + 0.8)
        }
    })

    it('CG-902, TG-26: a tap while they come hurries them, and is no more', () => {
      const { live, drawn, run, kept } = some(['pump'], { kept: { pump: '4' } })
      live('pump').touch(me)
      run(0.6)
      expect(live('pump').touch(me)).toBe('')
      run(0.02)
      expect(ducks(drawn)).toHaveLength(9)
      expect(kept.pump).toBe('9')
    })

    it('CG-902: nothing solid stands where they walk', () => {
      const way = COG.barn.turn + (2 * Math.PI) / 3
      for (let d = 1.3; d < COG.barn.r + 1.5; d += 0.1)
        for (const s of town.solids) expect(gap(s, COG.barn.x + Math.cos(way) * d, COG.barn.z + Math.sin(way) * d)).toBeGreaterThan(0.15) // prettier-ignore
    })
  })

  it('CG-401, CG-402: the mouse is up at the twelve while it strikes, one more each time, and home after', () => {
    const { live, did, run, nodes, town: own } = some(['mouse-and-clock'])
    const it = live('mouse-and-clock')
    const at = new THREE.Vector3()
    for (let n = 1; n <= 12; n++) {
      did.length = 0
      it.touch(me)
      let [most, highest] = [0, 0]
      run(5 + n, () => {
        for (const g of nodes)
          if (g.visible) highest = Math.max(highest, at.setFromMatrixPosition(g.matrix).y)
        most = Math.max(most, own.clock.swing)
      })
      expect(heard(did, 'strike')).toBe(n)
      expect(highest).toBeGreaterThan(FACE.y + FACE.r)
      expect(most).toBeGreaterThan(0.9)
      expect(nodes.some((g) => g.visible)).toBe(false)
    }
    did.length = 0
    expect(it.touch(me)).toMatch(/strikes one/)
  })

  it('CG-401: nothing of the tower hides any of the mouse on the face or at the twelve, and there it stands up and looks out', () => {
    const { live, run, nodes, town: own } = some(['mouse-and-clock'])
    own.root.updateMatrixWorld(true)
    const walls = []
    own.root.traverse((o) => o.kit && o.body && !o.body.geometry.attributes.part && walls.push(o.body)) // prettier-ignore
    const near = walls.filter((o) => {
      o.geometry.computeBoundingSphere()
      const { center, radius } = o.geometry.boundingSphere
      return Math.hypot(center.x - SPOTS.mouse.x, center.z - SPOTS.mouse.z) < radius + 4
    })
    expect(near.length).toBeGreaterThan(0)
    const ray = new THREE.Raycaster()
    ray.far = 40
    ray.ray.direction.set(Math.sin(YAW) * Math.cos(PITCH), Math.sin(PITCH), Math.cos(YAW) * Math.cos(PITCH)) // prettier-ignore
    const [, , held] = nodes
    /** The middle, the paws, the ears and the end of the tail, each as it is drawn. */
    const RUNS = [[0, 0.13, 0], [0.12, 0.05, -0.16], [-0.12, 0.05, -0.16], [0.12, 0.05, 0.12], [-0.12, 0.05, 0.12], [0.12, 0.25, 0.2], [-0.12, 0.25, 0.2], [0, 0.12, -0.3], [0.05, 0.1, -0.62]] // prettier-ignore
    const STANDS = [[0, 0.2, 0.2], [0.3, 0.13, 0.37], [-0.3, 0.13, 0.37], [0.16, 0.12, 0.7], [-0.16, 0.12, 0.7], [0.07, 0.25, 0.02], [-0.07, 0.25, 0.02], [0.22, 0.21, -0.4]] // prettier-ignore
    live('mouse-and-clock').touch(me)
    run(1.7)
    const [p, up, out] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()]
    let stood = 0
    for (let t = 1.7; t < 4; t += 0.1) {
      run(0.1)
      const on = nodes.find((g) => g.visible)
      for (const q of on === held ? STANDS : RUNS) {
        ray.ray.origin.copy(p.set(...q).applyMatrix4(on.matrix))
        expect(near.some((o) => ray.intersectObject(o, false).length), `${t.toFixed(1)} s: ${String(q)}`).toBe(false) // prettier-ignore
      }
      if (on !== held) continue
      stood++
      held.matrix.extractBasis(p, out, up)
      expect(up.normalize().y).toBeGreaterThan(0.95)
      expect(out.normalize().dot(ray.ray.direction)).toBeGreaterThan(0.7)
    }
    expect(stood).toBeGreaterThan(4)
  }, 20_000)

  it('CG-401: a tap meanwhile makes it stop, look round, and go on faster', () => {
    const lasts = (taps) => {
      const { live, run, nodes, did, kept } = some(['mouse-and-clock'], {
        kept: { 'mouse-and-clock': '5' },
      })
      const it = live('mouse-and-clock')
      it.touch(me)
      let t = 0
      run(1)
      if (taps) {
        const [a, b] = [new THREE.Vector3(), new THREE.Vector3()]
        run(0.02)
        const on = nodes.find((g) => g.visible)
        a.setFromMatrixPosition(on.matrix)
        expect(it.touch(me)).toBe('')
        run(0.5)
        expect(b.setFromMatrixPosition(on.matrix).distanceTo(a)).toBeLessThan(0.05)
      }
      run(14, () => {
        if (nodes.some((g) => g.visible)) t += 0.02
      })
      expect(heard(did, 'strike')).toBe(6)
      expect(kept['mouse-and-clock']).toBe('6')
      return t
    }
    expect(lasts(true)).toBeLessThan(lasts(false) - 1)
  })

  it('CG-501, CG-502: they hop one after another, white, white, black; the last sleeps on top; and then all go back', () => {
    const { live, run, nodes, did, kept } = some(['counting-sheep'])
    const it = live('counting-sheep')
    // a body and a head to each
    const flock = nodes.slice(0, 18).filter((_, i) => i % 2 === 0)
    const east = () => flock.map((g) => g.position.x > SPOTS.stile.x + 0.5)
    run(0.1)
    expect(east()).toEqual(Array(9).fill(true))
    it.touch(me)
    did.length = 0
    const order = []
    run(9, () => {
      flock.forEach((g, i) => {
        if (g.position.y > 0.4 && !order.includes(i)) order.push(i)
      })
    })
    expect(order).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8])
    expect(did.filter((d) => /bleat|baa/.test(d))).toEqual(
      ['bleat', 'bleat', 'baa', 'bleat', 'bleat', 'baa', 'bleat', 'bleat', 'baa'], // prettier-ignore
    )
    expect(did).toContain('yawn')
    expect(east().filter(Boolean)).toHaveLength(0)
    expect(flock[8].position.y).toBeGreaterThan(0.3)
    expect(kept['counting-sheep']).toBe('1')
    expect(it.touch(me)).toMatch(/wakes up/)
    run(9)
    expect(east()).toEqual(Array(9).fill(true))
    expect(flock.every((g) => g.position.y < 0.01)).toBe(true)
  })

  it('CG-501: in the line none is in the one ahead, and none is at the fence, the pony or the horse', () => {
    const { live, run, nodes } = some(['counting-sheep'])
    const flock = nodes.slice(0, 18).filter((_, i) => i % 2 === 0)
    for (let k = 0; k < 2; k++) {
      live('counting-sheep').touch(me)
      run(1.3)
      flock.forEach((g, i) => {
        const { x, z } = g.position
        // each is 1.06 long and 0.66 wide
        if (i) expect(Math.hypot(x - flock[i - 1].position.x, z - flock[i - 1].position.z), `${i}`).toBeGreaterThan(1.06) // prettier-ignore
        for (const s of alone) expect(gap(s, x, z), `${i} at ${x}, ${z}`).toBeGreaterThan(0.4)
      })
      run(9)
    }
  })

  it('CG-501: the last one yawns with its mouth open, and sleeps with its face to the usual view', () => {
    const { live, run, nodes, did } = some(['counting-sheep'])
    const [shut, mouth] = nodes.slice(18)
    const faces = () => {
      nodes[16].updateMatrixWorld(true)
      const to = new THREE.Vector3(0, 0, 1).transformDirection(shut.matrixWorld)
      return Math.atan2(to.x, to.z)
    }
    const wide = () => shut.visible && mouth.visible && mouth.scale.y > 1
    live('counting-sheep').touch(me)
    let [yawned, before] = [0, false]
    run(10, () => {
      if (!wide()) return
      yawned += 0.02
      before ||= !did.includes('yawn')
      if (mouth.scale.y > 1.2) expect(Math.abs(faces() - YAW)).toBeLessThan(0.3)
    })
    expect(yawned).toBeGreaterThan(0.4)
    expect(before).toBe(false)
    expect([shut.visible, mouth.visible, nodes[17].visible]).toEqual([true, false, false])
    expect(Math.abs(faces() - YAW)).toBeLessThan(0.3)
    // and awake again it has its own face back
    live('counting-sheep').touch(me)
    run(0.1)
    expect([shut.visible, nodes[17].visible]).toEqual([false, true])
  })

  it('CG-501, TG-50: its three Zs never lie over each other, moving or still', () => {
    for (const calm of [true, false]) {
      const { live, run, drawn } = some(['counting-sheep'], { calm })
      live('counting-sheep').touch(me)
      run(9)
      run(4, () => {
        const y = drawn[0].map((z) => z.y).toSorted((a, b) => a - b)
        // each is up to 0.27 high
        for (const i of [1, 2]) expect(y[i] - y[i - 1]).toBeGreaterThan(0.4)
      })
    }
  })

  it('CG-502: on the way they stay in the paddock, jump over nothing but the stile, and none jumps in its place', () => {
    const { live, run, nodes } = some(['counting-sheep'])
    const flock = nodes.slice(0, 18).filter((_, i) => i % 2 === 0)
    const solids = alone.filter((s) => s.x > PADDOCK.x0 + 1 && s.x < PADDOCK.x1 - 0.5 && s.z > PADDOCK.z0 + 0.5 && s.z < PADDOCK.z1 - 0.5) // prettier-ignore
    expect(solids.length).toBeGreaterThan(2)
    for (let k = 0; k < 2; k++) {
      let was = null
      run(0.02)
      live('counting-sheep').touch(me)
      run(9, () => {
        const now = flock.map((g) => g.position.clone())
        now.forEach((p, i) => {
          if (was) expect(p.distanceTo(was[i]), `${i}`).toBeLessThan(0.35)
          expect(p.x > PADDOCK.x0 + 0.4 && p.x < PADDOCK.x1 - 0.2, `${i}: ${p.x}`).toBe(true)
          expect(p.z > PADDOCK.z0 + 0.4 && p.z < PADDOCK.z1 - 0.2, `${i}: ${p.z}`).toBe(true)
          if (p.y > 0.3) return
          for (const s of solids) expect(gap(s, p.x, p.z), `${i} at ${p.x}, ${p.z} in ${s.x}, ${s.z}`).toBeGreaterThan(0) // prettier-ignore
        })
        was = now
      })
    }
  })

  it('TG-26: one tap while the sheep hop has them all where they are going, and is no more', () => {
    const { live, run, nodes, kept } = some(['counting-sheep'])
    const it = live('counting-sheep')
    it.touch(me)
    run(1.5)
    expect(it.touch(me)).toBe('')
    run(0.02)
    expect(Math.abs(nodes[16].position.x - SPOTS.stile.x)).toBeLessThan(0.1)
    expect(kept['counting-sheep']).toBe('1')
  })

  it('CG-601, CG-602: 1, 3, 6, 10 rings, a cocoon, a butterfly that goes round AST-3R, and a new small one', () => {
    const { live, run, drawn, nodes, did, kept } = some(['cabbage-caterpillar'])
    const it = live('cabbage-caterpillar')
    const [rings, small, leaves] = drawn
    const [head, silk, fly] = nodes
    const n = (list) => list.filter(Boolean).length
    run(0.1)
    expect([n(rings), n(small), n(leaves)]).toEqual([0, 1, 10])
    for (const [long, left] of [
      [1, 9],
      [3, 7],
      [6, 4],
      [10, 0],
    ]) {
      did.length = 0
      expect(it.touch(me)).toMatch(new RegExp(`${long} rings? long`))
      run(3)
      expect([n(rings), n(leaves)]).toEqual([long, left])
      expect(heard(did, 'munch')).toBe(10 - left - [0, 1, 3, 6][[1, 3, 6, 10].indexOf(long)])
    }
    expect(it.touch(me)).toMatch(/cocoon/)
    run(3)
    expect([silk.visible, head.visible, n(rings)]).toEqual([true, false, 0])
    const near = { x: 19.7, z: 9.2 }
    expect(it.touch(near)).toMatch(/fifteen spots/)
    let [round, a0] = [0, null]
    run(5, () => {
      if (!fly.visible) return
      const [x, z] = [fly.position.x - near.x, fly.position.z - near.z]
      if (Math.hypot(x, z) > 1.5) return
      const a = Math.atan2(x, z)
      if (a0 !== null) round += Math.atan2(Math.sin(a - a0), Math.cos(a - a0))
      a0 = a
    })
    expect(Math.abs(round)).toBeGreaterThan(3.5 * Math.PI) // twice round, or nearly
    run(4)
    expect([fly.visible, n(small), n(leaves)]).toEqual([false, 1, 10])
    expect(kept['cabbage-caterpillar']).toBe('0')
  })

  it('CG-602: what is said of the butterfly is where it flies: round AST-3R, or over the row if AST-3R is far away', () => {
    for (const [who, words, at] of [
      [{ x: 19.7, z: 8 }, /round AST-3R/, [19.7, 8]],
      [me, /over the cabbages/, SPOTS.cabbages.from],
    ]) {
      const { live, run, nodes } = some(['cabbage-caterpillar'], { kept: { 'cabbage-caterpillar': '5' } }) // prettier-ignore
      expect(live('cabbage-caterpillar').touch(who)).toMatch(words)
      run(3)
      const { x, z } = nodes[2].position
      expect(Math.hypot(x - at[0], z - at[1])).toBeCloseTo(1.25, 1)
    }
  })

  it('TG-26: a tap while it eats only has it done', () => {
    const { live, run, drawn, kept } = some(['cabbage-caterpillar'], {
      kept: { 'cabbage-caterpillar': '3' },
    })
    live('cabbage-caterpillar').touch(me)
    run(0.3)
    expect(live('cabbage-caterpillar').touch(me)).toBe('')
    run(0.02)
    expect(drawn[0].filter(Boolean)).toHaveLength(10)
    expect(kept['cabbage-caterpillar']).toBe('4')
  })

  it('CG-701, CG-702: they trot to the music, five get a chair, and the sixth the lap of the biggest, another one each time', () => {
    const { live, run, drawn, did } = some(['musical-cats'])
    const it = live('musical-cats')
    const [sits, trots, sleeps] = drawn
    run(0.1)
    expect(sleeps.filter(Boolean)).toHaveLength(6)
    const laps = []
    for (let k = 0; k < 6; k++) {
      did.length = 0
      it.touch(me)
      run(1)
      expect(trots.filter(Boolean)).toHaveLength(6)
      expect(did.filter((d) => d.startsWith('stone')).length).toBeGreaterThan(3)
      if (k % 2) it.touch(me) // that stops the music at once
      if (k % 2) run(0.1)
      if (k % 2) expect(trots.filter(Boolean)).toHaveLength(0)
      run(8)
      expect(sits.filter(Boolean)).toHaveLength(6)
      const up = sits.flatMap((p, i) => (p.y > 0.55 ? [i] : []))
      expect(up).toHaveLength(1)
      expect(up[0]).not.toBe(laps.at(-1))
      laps.push(up[0])
      // the lap is the biggest one's
      expect(Math.hypot(sits[up[0]].x - sits[0].x, sits[up[0]].z - sits[0].z)).toBeLessThan(0.25)
      const chairs = sits.filter((_, i) => i !== up[0])
      chairs.forEach((p, i) => {
        for (const q of chairs.slice(i + 1)) expect(p.distanceTo(q)).toBeGreaterThan(0.6)
      })
    }
  })

  it('CG-702: stopped at any moment, each goes on from where it is, and none is somewhere else at once', () => {
    for (const after of [0.02, 0.06, 0.1, 0.2, 0.3, 0.4, 0.6, 1.5]) {
      const { live, run, drawn } = some(['musical-cats'])
      const it = live('musical-cats')
      const [sits, trots, sleeps] = drawn
      let was = null
      const watch = () => {
        const now = sits.map((_, i) => sits[i] ?? trots[i] ?? sleeps[i])
        now.forEach((p, i) => {
          if (was) expect(p.distanceTo(was[i]), `${i}, stopped after ${after}`).toBeLessThan(0.25)
        })
        was = now
      }
      run(0.1)
      for (let k = 0; k < 2; k++) {
        it.touch(me)
        run(after, watch)
        it.touch(me)
        run(3, watch)
      }
    }
  })

  it('TG-10, TG-50: now and then each stirs by itself, and under reduce motion none does', () => {
    // noon comes of a dare, so that one has no small thing it does by itself
    for (const id of built.map((g) => g.id).filter((id) => id !== 'thirteen-oclock')) {
      const { live, did } = some([id])
      live(id).stir()
      expect(did.length, id).toBeGreaterThan(0)
    }
    const { did, run, games: all } = some(TOUCHES, { calm: true })
    for (const { at } of all.list) for (let t = 0; t < 20; t += 0.1) all.step(t, 0.1, at)
    run(1)
    expect(did).toEqual([])
  })

  it('TG-50: with reduce motion on, each shows how it ends', () => {
    const { live, run, drawn, nodes, did } = some(TOUCHES, { calm: true })
    for (const id of TOUCHES) live(id).touch(me)
    run(0.1)
    expect(drawn.length).toBeGreaterThan(3)
    expect(nodes.length).toBeGreaterThan(3)
    run(8)
    expect(heard(did, 'strike')).toBe(1)
    for (const id of TOUCHES) expect(live(id).touch(me).length, id).toBeGreaterThan(20)
  })
})
