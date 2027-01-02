// specs/town-games.md TG-11 to TG-16, TG-26, TG-30, TG-31 and TG-50 in Fourfair, and specs/games/w04-fairgrounds.md: its games as they
// stand there, and its surprises at work.
import * as THREE from 'three'
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { WORLDS } from '../../src/data/worlds.ts'
import { makeRender } from '../../src/drawing/kit.js'
import { buildCountry } from '../../src/places/fairgrounds/country.js'
import * as days from '../../src/places/fairgrounds/days.js'
import { PLACES } from '../../src/places/fairgrounds/games/funhouse-mirrors.js'
import { PROPS, setOut } from '../../src/places/fairgrounds/games/index.js'
import { SPOTS, YAW } from '../../src/places/fairgrounds/land.js'
import { buildTown } from '../../src/places/fairgrounds/town.js'
import { PITCH } from '../../src/places/hearthbake/figures.js'
import { makeFloors, SIZE } from '../../src/places/town/floors.js'
import { gap } from '../../src/places/town/parts.js'
import { BUILT_GAMES, gamesOf } from '../../src/town-games/registry.ts'

const WHEELS = SIZE.wheels.room
const built = gamesOf(BUILT_GAMES, WORLDS, 4, 'fairgrounds')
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
  .filter(Array.isArray)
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
})

describe('Fourfair’s games in the town', () => {
  it('TG-61: every one has a place, and there is no place without one', () => {
    expect(built).toHaveLength(10)
    expect(Object.keys(PROPS).sort()).toEqual(built.map((b) => b.id).sort())
  })

  it('TG-11, TG-12: each puzzle has a spot beside it with room for wheels, clear of every stall', () => {
    for (const { id, stand, at, kind } of games.list) {
      expect(!!stand, id).toBe(kind === 'toy' || kind === 'puzzle')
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
          const [c, k] = s.r ? [1, 0] : [Math.cos(s.a), Math.sin(s.a)]
          for (const o of alone)
            expect(gap(o, s.x + u * c + v * k, s.z - u * k + v * c), id).toBeGreaterThan(-1e-6)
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
    for (const p of PLACES) free('w', p, `a mirror, ${p}`)
    for (const s of Object.values(town.stalls)) free('w', s.stand, s.name)
    for (const p of [...town.spots, ...STOPS]) free('b', p, String(p))
    for (const p of [days.JAM, ...days.AWAY]) free('w', p, `Eunice at ${p}`)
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

  it('TG-13, TG-17: each is in plain sight from the usual view, and a little to either side', () => {
    const [ray, up] = [new THREE.Raycaster(), new THREE.Vector3()]
    ray.far = 60
    town.root.updateMatrixWorld(true)
    const solid = []
    town.root.traverse((o) => {
      // where the games' moving parts are is not where their points are, so those are left out
      if (o.kit && o.body && !o.body.geometry.attributes.part) solid.push(o.body)
    })
    for (const m of new Set(solid.map((o) => o.material))) m.side = THREE.DoubleSide
    for (const { id, box, live } of games.list) {
      const [{ x, z, y = 0, h }] = live.boxes?.() ?? [box]
      // a mirror is seen in its glass, and a table under an awning in front of what stands on it
      const inside = { 'funhouse-mirrors': 0.55, 'ribbon-goose': 0.95 }[id]
      const out = inside ? 0.5 : 0
      const points = [[0, 0], [0.4, 0], [-0.4, 0], [0, 0.4], [0, -0.4]].map(([u, v]) => [x + u + out, y + h * (inside ?? 1) + 0.05, z + v + out]) // prettier-ignore
      for (const turn of [0, -0.5, 0.5]) {
        const a = YAW + turn
        ray.ray.direction.set(
          Math.sin(a) * Math.cos(PITCH),
          Math.sin(PITCH),
          Math.cos(a) * Math.cos(PITCH),
        )
        const hidden = points.filter((p) => {
          ray.ray.origin.copy(up.set(...p))
          return solid.some((o) => ray.intersectObject(o, false).length)
        })
        expect(hidden.length, `${id}, turned by ${turn}`).toBeLessThanOrEqual(1)
      }
    }
  })

  it('TG-16: at most a tenth more triangles, and no more than 285 draw calls in all', () => {
    const now = count(scene)
    const added = now.triangles - before.triangles
    expect(added).toBeGreaterThan(before.triangles / 40)
    expect(added).toBeLessThan(before.triangles / 10)
    expect(now.calls).toBeLessThanOrEqual(285)
  })
})

describe('Fourfair’s surprises', () => {
  const far = { x: 60, z: 60, dir: 0, path: [], go: nothing }
  let spare
  /** These alone in the town, and everything they did. */
  function some(ids, { calm = false, kept = {}, me = far } = {}) {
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
    const world = new THREE.Scene()
    const it = setOut({
      scene: world,
      render: { ...R, parts },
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
    })
    let clock = 0
    return {
      ...{ did, kept, aside, drawn, nodes, games: it, scene: world },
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
  const TOUCHES = ['inchworm', 'funhouse-mirrors', 'high-striker', 'ribbon-goose']
  const at = (x, z, dir = 0) => {
    const me = { x, z, dir, path: [], go: nothing }
    return me
  }
  const byPumpkin = () => at(SPOTS.pumpkin.x + 0.6, SPOTS.pumpkin.z + 3, YAW)

  it('TG-14, TG-30: each goes off at once, says so, and keeps that it has been found', () => {
    for (const id of TOUCHES) {
      const me = id === 'funhouse-mirrors' ? at(...PLACES[0]) : far
      const { live, kept, did } = some([id], { me })
      expect(kept[id], id).toBeFalsy()
      expect(live(id).touch(me).length, id).toBeGreaterThan(20)
      expect(did.length, id).toBeGreaterThan(1)
      expect(kept[id], id).toBeTruthy()
    }
  })

  it('TG-31: what can’t be read is set aside, and the game starts fresh', () => {
    const kept = { inchworm: '2', 'funhouse-mirrors': 'x', 'high-striker': '4', 'ribbon-goose': '5' } // prettier-ignore
    const { aside, live } = some(TOUCHES, { kept: { ...kept } })
    expect(aside).toEqual(kept)
    expect(live('high-striker').touch(far)).toMatch(/A mouse/)
    expect(live('ribbon-goose').touch(far)).toMatch(/She has 1 now/)
    const puzzles = built.filter((g) => g.kind === 'toy' || g.kind === 'puzzle').map((g) => g.id)
    expect(puzzles).toHaveLength(4)
    expect(() => some(puzzles, { kept: Object.fromEntries(puzzles.map((id) => [id, 'no'])) })).not.toThrow() // prettier-ignore
  })

  it('TG-26: a tap while one is under way has it done at once, and is no more', () => {
    const { live, run, kept, nodes } = some(['ribbon-goose', 'high-striker'], {
      kept: { 'ribbon-goose': '1', 'high-striker': '1' },
    })
    for (const [id, to] of [
      ['ribbon-goose', '2'],
      ['high-striker', '2'],
    ]) {
      expect(live(id).touch(far)).not.toBe('')
      run(0.5)
      expect(live(id).touch(far)).toBe('')
      run(0.02)
      const was = nodes.map((n) => n.position.clone())
      run(0.04)
      nodes.forEach((n, i) => {
        expect(n.position.distanceTo(was[i])).toBeLessThan(0.02)
      })
      expect(kept[id]).toBe(to)
    }
  })

  describe('the inchworm (FF-401 to FF-403)', () => {
    it('every loop is one inch, and it leaves a mark at each, with every fourth a longer one; and then it is home again', () => {
      const me = byPumpkin()
      const { live, drawn, nodes, run, did } = some(['inchworm'], { me })
      const it = live('inchworm')
      const [rings, marks] = drawn
      const head = nodes[0]
      run(0.1)
      const home = head.position.clone()
      expect(it.touch(me)).toMatch(/measures the pumpkin.*over AST-3R/)
      let [most, over, high] = [0, 0, 0]
      let was = null
      run(45, () => {
        most = Math.max(most, marks.filter(Boolean).length)
        const d = Math.hypot(head.position.x - me.x, head.position.z - me.z)
        if (d < 0.6) over = Math.max(over, head.position.y)
        const long = rings[0].distanceTo(rings.at(-1))
        high = Math.max(high, long)
        // it never leaps
        if (was) expect(head.position.distanceTo(was)).toBeLessThan(0.2)
        was = head.position.clone()
      })
      expect(most).toBeGreaterThan(30)
      expect(over).toBeGreaterThan(1.2) // over its head
      expect(high).toBeLessThan(0.75)
      expect(head.position.distanceTo(home)).toBeLessThan(0.1)
      expect(heard(did, 'tick')).toBeGreaterThan(8)
      run(6)
      expect(marks.filter(Boolean)).toHaveLength(0)
    })

    it('it measures something else first each time, and goes over the little bench if AST-3R isn’t near', () => {
      const me = byPumpkin()
      const { live, run } = some(['inchworm'], { me })
      for (const what of [/pumpkin/, /leg/, /cucumber/, /pumpkin/]) {
        expect(live('inchworm').touch(me)).toMatch(what)
        run(0.4)
        live('inchworm').touch(me)
        run(0.1)
      }
      expect(some(['inchworm']).live('inchworm').touch(far)).toMatch(/little bench/)
    })

    it('if AST-3R rolls off from under it, it is home at once', () => {
      const me = byPumpkin()
      const { live, run, nodes } = some(['inchworm'], { me })
      run(0.1)
      const home = nodes[0].position.clone()
      live('inchworm').touch(me)
      run(9)
      expect(nodes[0].position.distanceTo(home)).toBeGreaterThan(0.8)
      me.x += 1
      run(0.1)
      expect(nodes[0].position.distanceTo(home)).toBeLessThan(0.1)
    })
  })

  describe('the high striker (FF-601 to FF-603)', () => {
    // in the order they are made: the pad, the puck, the bell
    const top = (from) => {
      const me = at(SPOTS.striker.x + 0.44, SPOTS.striker.z + 0.44)
      const { live, run, nodes, did, kept } = some(['high-striker'], { me, kept: { 'high-striker': String(from) } }) // prettier-ignore
      run(0.1)
      const low = nodes[1].position.y
      let high = 0
      live('high-striker').touch(me)
      run(6, () => {
        high = Math.max(high, nodes[1].position.y - low)
      })
      expect(nodes[1].position.y).toBeCloseTo(low, 6)
      return { high, did, kept: kept['high-striker'] }
    }
    it('proof 4: the puck goes a quarter, a half, three quarters and all the way, and only then does the bell ring', () => {
      const all = [0, 1, 2, 3].map(top)
      expect(all.map((a) => a.kept)).toEqual(['1', '2', '3', '0'])
      all.forEach(({ high, did }, i) => {
        expect(high / all[3].high).toBeCloseTo((i + 1) / 4, 1)
        expect(heard(did, 'bell')).toBe(i === 3 ? 1 : 0)
      })
    })

    it('FF-602: AST-3R is sent to the pad when it is its turn, and only then', () => {
      for (const n of ['0', '1', '2']) expect(some(['high-striker'], { kept: { 'high-striker': n } }).live('high-striker').beside).toBeUndefined() // prettier-ignore
      const { live } = some(['high-striker'], { kept: { 'high-striker': '3' } })
      const [x, z] = live('high-striker').beside
      for (const s of alone) expect(gap(s, x, z)).toBeGreaterThan(WHEELS)
      expect(gap(PROPS['high-striker'].solids[0], x, z)).toBeGreaterThan(0.35)
    })
  })

  describe('the ribbon goose (FF-701, FF-702)', () => {
    it('proof 4: one ribbon more each time, and after the fourth she goes off with them all and comes back with none', () => {
      const { live, run, kept, nodes, did } = some(['ribbon-goose'])
      const it = live('ribbon-goose')
      const body = nodes[0]
      run(0.1)
      const home = body.position.clone()
      for (const n of ['1', '2', '3', '4']) {
        it.touch(far)
        expect(kept['ribbon-goose']).toBe(n)
        run(4)
      }
      expect(it.touch(far)).toMatch(/all four ribbons/)
      let away = 0
      run(24, () => {
        away = Math.max(away, body.position.distanceTo(home))
      })
      expect(away).toBeGreaterThan(8)
      expect(kept['ribbon-goose']).toBe('0')
      expect(body.position.distanceTo(home)).toBeLessThan(0.05)
      expect(body.visible).toBe(true)
      expect(heard(did, 'quack')).toBeGreaterThan(5)
    })

    it('TS-44: wherever she stands to take a ribbon, nobody can roll into her', () => {
      const { live, run, nodes } = some(['ribbon-goose'])
      const { G, cell } = makeFloors(town)
      for (let n = 0; n < 5; n++) {
        run(0.1)
        const { x, z } = nodes[0].position
        expect(Math.min(...PROPS['ribbon-goose'].solids.map((s) => gap(s, x, z))), `${n} ribbons`).toBeLessThan(0.02) // prettier-ignore
        for (const [u, v] of [[0, 0], [0.3, 0], [-0.3, 0], [0, 0.3], [0, -0.3]]) expect(G.w[G.w.length && cell(x + u, z + v)], `${n} ribbons`).toBe(1) // prettier-ignore
        live('ribbon-goose').touch(far)
        run(4)
      }
    })

    it('on her way she walks through nothing', () => {
      const { live, run, nodes } = some(['ribbon-goose'], { kept: { 'ribbon-goose': '4' } })
      live('ribbon-goose').touch(far)
      run(20, () => {
        const { x, z } = nodes[0].position
        if (nodes[0].visible) for (const s of alone) expect(gap(s, x, z), `${x}, ${z}`).toBeGreaterThan(0.15) // prettier-ignore
      })
    })
  })

  describe('the funhouse mirrors (FF-501 to FF-503)', () => {
    it('AST-3R looks in one after another, at a place before each that is a mirror’s width from the next', () => {
      const me = at(...PLACES[0])
      const { live, did } = some(['funhouse-mirrors'], { me })
      const it = live('funhouse-mirrors')
      for (const [i, what] of [
        /twice as tall/,
        /half as tall/,
        /upside down/,
        /twice as tall/,
      ].entries()) {
        const [x, z] = it.beside
        expect([x, z]).toEqual(PLACES[i % 3])
        Object.assign(me, { x, z })
        expect(it.touch(me)).toMatch(what)
      }
      expect(did).toEqual(expect.arrayContaining(['boing', 'pop', 'wobble']))
      // it could not get there
      expect(it.touch(far)).toBe('')
    })
  })

  it('TG-50, FF-604: under reduce motion the puck is at its height for a moment, with whoever did it by the pad, and then all is as before', () => {
    const me = at(SPOTS.striker.x + 0.44, SPOTS.striker.z + 0.44)
    const high = [0, 1, 2, 3].map((n) => {
      const { live, run, nodes } = some(['high-striker'], { calm: true, me, kept: { 'high-striker': String(n) } }) // prettier-ignore
      run(0.1)
      const all = () => nodes.map((o) => o.position.clone())
      const before = all()
      live('high-striker').touch(me)
      run(0.04)
      const then = all()
      run(1.2)
      all().forEach((p, i) => nodes[i].visible && expect(p.distanceTo(then[i])).toBeLessThan(0.05))
      run(1)
      // the mallet, the puck and whoever had it are where they were
      all().forEach(
        (p, i) =>
          nodes[i].visible && expect(p.distanceTo(before[i]), `${n}, ${i}`).toBeLessThan(0.05),
      )
      // and a tap while it shows ends it
      live('high-striker').show(String(n))
      live('high-striker').touch(me)
      run(0.1)
      expect(live('high-striker').touch(me)).toBe('')
      run(0.04)
      all().forEach(
        (p, i) => nodes[i].visible && expect(p.distanceTo(before[i])).toBeLessThan(0.05),
      )
      return then[1].y - before[1].y
    })
    high.forEach((h, i) => expect(h / high[3]).toBeCloseTo((i + 1) / 4, 1))
  })

  it('TG-50: under reduce motion each has done all it does at once', () => {
    const me = byPumpkin()
    for (const id of ['inchworm', 'ribbon-goose']) {
      const { live, run, nodes } = some([id], { calm: true, me })
      live(id).touch(me)
      run(0.04)
      const was = nodes.map((n) => n.position.clone())
      run(3, () => {
        nodes.forEach((n, i) => {
          if (n.visible) expect(n.position.distanceTo(was[i]), id).toBeLessThan(0.05)
        })
      })
    }
  })
})
