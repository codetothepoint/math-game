// specs/design/world-04/compass-point/eulerwick.md, and specs/art-direction.md AD-10 to AD-13: Eulerwick as it is built.
import * as THREE from 'three'
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { makeRender } from '../../src/drawing/kit.js'
import { OUT_AT_SEA, buildCountry } from '../../src/places/compass-point/country.js'
import * as days from '../../src/places/compass-point/days.js'
import { PANES } from '../../src/places/compass-point/glass.js'
import { STONES, lay } from '../../src/places/compass-point/ground.js'
import { KITES } from '../../src/places/compass-point/kites.js'
import {
  APRONS,
  BEACH,
  DOWN,
  FLOOR,
  FOOT,
  KNOLL,
  LANDING,
  LANES,
  PLAY,
  SHOP,
  SIX,
  SPOTS,
  WATER,
  WAYS,
  YAW,
  ashore,
  before as front,
  fall,
  height,
  inland,
  onDown,
  onWay,
  seen,
} from '../../src/places/compass-point/land.js'
import { TOWER } from '../../src/places/compass-point/lighthouse.js'
import { PANES as FACES } from '../../src/places/compass-point/middle.js'
import { BENCHES, COTTAGES, TREES } from '../../src/places/compass-point/plants.js'
import { buildTown } from '../../src/places/compass-point/town.js'
import { PITCH } from '../../src/places/hearthbake/figures.js'
import { crossing } from '../../src/places/town/curves.js'
import { SIZE, makeFloors } from '../../src/places/town/floors.js'
import { gap } from '../../src/places/town/parts.js'

const TAU = Math.PI * 2
let town, own, country, floors, words
beforeAll(() => {
  words = []
  const pen = new Proxy(
    {},
    {
      get: (_, key) =>
        key === 'measureText'
          ? () => ({ width: 1 })
          : key === 'fillText'
            ? (text) => words.push(text)
            : () => undefined,
      set: () => true,
    },
  )
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(pen)
  const render = makeRender()
  town = buildTown(render)
  for (const f of town.moving) f(0, 0.1, [])
  own = [...town.solids]
  country = buildCountry(render, town)
  floors = makeFloors(town)
})

/** The ground a shop takes, as solids: with its walls, and for Slide Repair its round of sand. */
const feet = (id) =>
  id === 'slide'
    ? [{ x: PLAY.x, z: PLAY.z, r: PLAY.r }]
    : FOOT[id].map(({ u0, u1, v0, v1 }, i) => {
        const [x, z] = front(SHOP[id], (u0 + u1) / 2, (v0 + v1) / 2)
        if (id === 'light' && !i) return { x, z, r: TOWER.r0 } // the tower is round
        return { x, z, w: (u1 - u0) / 2, d: (v0 - v1) / 2, a: SHOP[id].a }
      })
const round = (s, n = 72) =>
  Array.from({ length: n }, (_, i) => {
    const t = (i / n) * TAU
    if (s.r != null) return [s.x + Math.cos(t) * s.r, s.z + Math.sin(t) * s.r]
    const [c, k] = [Math.cos(s.a), Math.sin(s.a)],
      [u, v] = [
        Math.max(-s.w, Math.min(s.w, Math.cos(t) * s.w * 1.5)),
        Math.max(-s.d, Math.min(s.d, Math.sin(t) * s.d * 1.5)),
      ]
    return [s.x + u * c + v * k, s.z - u * k + v * c]
  })
/** How far apart two shapes' feet are. */
const between = (a, b) =>
  Math.min(...round(a).map((p) => gap(b, ...p)), ...round(b).map((p) => gap(a, ...p)))
const shops = Object.keys(SHOP)
const points = ({ line }) => line.map(({ p }) => p)
/** No bend in a line has a corner. */
const smooth = (line, what) =>
  line.slice(2).forEach(({ p: d }, i) => {
    const [a, b] = [line[i].p, line[i + 1].p],
      [u, v] = [Math.atan2(b[1] - a[1], b[0] - a[0]), Math.atan2(d[1] - b[1], d[0] - b[0])]
    expect(Math.cos(u - v), `${what} at ${String(b)}`).toBeGreaterThan(0.97)
  })

describe('the twelve lanes (TS-50): an octahedron, flattened', () => {
  it('four meet at every one of the six doors, and each door has one to every other but one', () => {
    expect(LANES).toHaveLength(12)
    const pairs = LANES.map(({ from, to }) => [from, to].sort().join(' '))
    expect(new Set(pairs).size).toBe(12)
    for (const id of SIX) expect(LANES.filter(({ from, to }) => from === id || to === id), id).toHaveLength(4) // prettier-ignore
    for (const [a, b] of [['light', 'kites'], ['tent', 'roads'], ['ramp', 'glass']]) expect(pairs).not.toContain([a, b].sort().join(' ')) // prettier-ignore
    // from the edge of one door's apron to the edge of the other's
    for (const { from, to, line } of LANES)
      for (const [id, { p }] of [
        [from, line[0]],
        [to, line.at(-1)],
      ])
        expect(Math.hypot(p[0] - APRONS[id].x, p[1] - APRONS[id].z)).toBeCloseTo(APRONS[id].r, 6)
  })

  it('none crosses another, nor another door’s apron', () => {
    LANES.forEach((a, i) => {
      for (const b of LANES.slice(i + 1))
        expect(crossing(points(a), points(b)), `${a.from}–${a.to} and ${b.from}–${b.to}`).toBe(null)
      for (const [id, { x, z, r }] of Object.entries(APRONS))
        if (id !== a.from && id !== a.to)
          for (const p of points(a)) expect(Math.hypot(p[0] - x, p[1] - z)).toBeGreaterThan(r + 1)
    })
  })

  it('AD-12: all twelve can be walked once each and home again, from any door: and Lewis does', () => {
    const left = (list) => new Set(list.map(({ from, to }) => [from, to].sort().join(' ')))
    const walk = (at, todo, home) => {
      if (!todo.size) return at === home ? [at] : null
      for (const pair of todo) {
        const [a, b] = pair.split(' ')
        if (a !== at && b !== at) continue
        const rest = new Set(todo)
        rest.delete(pair)
        const on = walk(a === at ? b : a, rest, home)
        if (on) return [at, ...on]
      }
      return null
    }
    for (const id of SIX) expect(walk(id, left(LANES), id), id).toHaveLength(13)
    const his = days.WALK.slice(1).map((id, i) => [days.WALK[i], id].sort().join(' '))
    expect(new Set(his)).toEqual(left(LANES))
    expect(his).toHaveLength(12)
    expect(days.WALK[0]).toBe(days.WALK.at(-1))
  })

  it('TS-56: no bend in a lane or a way has a corner', () => {
    for (const { from, to, line } of LANES) smooth(line, `${from}–${to}`)
    for (const { id, line } of WAYS) smooth(line, id)
  })

  it('AD-12: they are laid as one shape with eight faces, and only the lanes have stones along them, at true equal steps', () => {
    const laid = lay()
    // six points and twelve edges make eight faces: the seven fields, and all that is outside
    expect(laid).toHaveLength(2 - SIX.length + LANES.length)
    let all = 0
    for (const { line, stones } of laid) {
      const at = (i) => line[(i + line.length) % line.length]
      line.forEach((b, i) => {
        const [a, d] = [at(i - 1), at(i + 1)]
        if ([a, b, d].some(([x, z]) => x < -50 || x > 48 || z < -48 || z > 56)) return
        const [u, v] = [Math.atan2(b[1] - a[1], b[0] - a[0]), Math.atan2(d[1] - b[1], d[0] - b[0])]
        expect(Math.cos(u - v), String(b)).toBeGreaterThan(0.7)
      })
      all += stones.length
      const steps = stones.slice(1).map((p, i) => Math.hypot(p[0] - stones[i][0], p[1] - stones[i][1])) // prettier-ignore
      // all but where another way comes in are a step apart
      const even = steps.filter((d) => Math.abs(d - STONES.step) < 0.09)
      expect(even.length).toBeGreaterThan(stones.length * 0.94 - 3)
    }
    expect(all).toBeGreaterThan(900)
  })
})

describe('room (TS-45; eulerwick.md §3)', () => {
  it('from any door the next is 25 to 35 away, and no two that share a field are nearer', () => {
    for (const id of shops) {
      const near = shops.filter((o) => o !== id).map((o) => Math.hypot(SHOP[o].x - SHOP[id].x, SHOP[o].z - SHOP[id].z)) // prettier-ignore
      expect(Math.min(...near), id).toBeGreaterThan(25)
      expect(Math.min(...near), id).toBeLessThan(31)
    }
  })

  it('at least twelve units are clear between any two shops, and ten between a cottage and any of them', () => {
    shops.forEach((a, i) => {
      for (const b of shops.slice(i + 1))
        for (const p of feet(a)) for (const q of feet(b)) expect(between(p, q), `${a} and ${b}`).toBeGreaterThan(12) // prettier-ignore
      for (const [r, u] of COTTAGES) {
        const [x, z] = seen(r, u)
        for (const p of feet(a)) expect(gap(p, x, z) - 4, `${a} and the cottage at ${r}, ${u}`).toBeGreaterThan(9) // prettier-ignore
      }
    })
  })

  it('and about three between a shop and any lane that isn’t its own', () => {
    for (const id of shops)
      for (const { from, to, line, w } of LANES) {
        if (from === id || to === id) continue
        for (const foot of feet(id)) for (const { p } of line) expect(gap(foot, ...p) - w, `${id}, ${from}–${to}`).toBeGreaterThan(2.6) // prettier-ignore
      }
  })

  it('a field has a tree, a bench or a small game in it, and never two', () => {
    const inside = (loop, [x, z]) => {
      let n = false
      loop.forEach(([a, b], i) => {
        const [c, d] = loop.at(i - 1)
        if (b > z !== d > z && x < ((c - a) * (z - b)) / (d - b) + a) n = !n
      })
      return n
    }
    const size = (p) => Math.abs(p.reduce((s, [a, b], i) => s + a * p.at(i - 1)[1] - p.at(i - 1)[0] * b, 0)) // prettier-ignore
    const fields = lay().map(({ line }) => line).sort((a, b) => size(b) - size(a)).slice(1) // prettier-ignore
    expect(fields).toHaveLength(7)
    const games = ['cart', 'paper', 'cat', 'ices'].map((id) => [SPOTS[id].x, SPOTS[id].z])
    for (const f of fields) {
      const trees = TREES.filter(([r, u]) => inside(f, seen(r, u))),
        benches = BENCHES.filter(([r, u]) => inside(f, seen(r, u))),
        play = games.filter((p) => inside(f, p))
      // a bench may stand in the shade of its field's tree
      const shared = trees.length && benches.length ? Math.hypot(trees[0][0] - benches[0][0], trees[0][1] - benches[0][1]) < 5 : false // prettier-ignore
      // Road Crew stands across the middle of its field: a tree at the one end of it, the ice cream cart at the other
      const ends = trees.length && play.length ? Math.hypot(seen(...trees[0])[0] - play[0][0], seen(...trees[0])[1] - play[0][1]) > 18 : false // prettier-ignore
      expect(trees.length + benches.length + play.length - (shared || ends ? 1 : 0)).toBeLessThanOrEqual(1) // prettier-ignore
    }
  })
})

describe('where people go', () => {
  it('TS-43: from the boat to every door, every spot for a game and both roads out, all of it on wheels', () => {
    const { G, cell } = floors
    const open = (g, [x, z], what) => expect(G[g][cell(x, z)], what).toBe(0)
    open('w', town.ride.stand, 'the landing')
    open('w', town.start, 'the start')
    open('w', seen(-52, -23.5), 'the road to Fourfair')
    open('w', seen(24.6, -42), 'the road to Port Myriad')
    for (const s of Object.values(town.stalls)) open('w', s.stand, s.name)
    for (const [id, { from }] of Object.entries(SPOTS)) open('w', from, id)
    for (const p of town.spots) open('p', p, `a stop at ${String(p)}`)
    for (const id of town.standing) open('p', town.serve[id], id)
    for (const key of ['TABLE', 'SKATING', 'LOOKOUTS', 'SHELLS']) for (const p of days[key]) open('b', p, `${key} at ${String(p)}`) // prettier-ignore
    days.WALK.slice(1).forEach((id, i) => {
      for (const p of days.along(days.WALK[i], id)) open('b', p, `${days.WALK[i]} to ${id}`)
    })
    for (const { from, to, line } of LANES) for (const { p } of line) open('p', p, `${from}–${to} at ${String(p)}`) // prettier-ignore
  })

  it('TS-43: all of it is level but the sand by the water and the way down, which is one smooth fall of 1 in 14 or less', () => {
    for (let r = -50; r < 30; r += 0.5)
      for (let u = -44; u < 44; u += 0.5) {
        const [x, z] = seen(r, u)
        if (inland(x, z) > 0) expect(height(x, z)).toBe(0)
      }
    let steepest = 0
    const { line, far, w } = DOWN
    for (let d = 0.1; d < far.at(-1); d += 0.1) steepest = Math.max(steepest, (fall(d - 0.1) - fall(d)) / 0.1) // prettier-ignore
    expect(steepest).toBeLessThanOrEqual(1 / 14 + 1e-3)
    expect(fall(0)).toBe(0)
    expect(fall(far.at(-1))).toBeCloseTo(BEACH, 9)
    line.forEach(({ p }, i) => {
      expect(height(...p), `${far[i]}`).toBeCloseTo(inland(...p) >= 0 ? 0 : fall(far[i]), 2)
      expect(floors.G.p[floors.cell(...p)], `on the way down at ${far[i]}`).toBe(0)
    })
    expect(w * 2).toBeGreaterThan(2.4)
    // where it has begun to fall it is clear of the cliff's edge
    const first = far.findIndex((d) => fall(d) < -0.05)
    expect(inland(...line[first].p)).toBeLessThan(-0.6)
    expect(town.steps(0, 0)).toBe(false)
  })

  it('TG-11, TG-12: what is left empty for a game is empty, with room all round', () => {
    const { G, cell } = floors
    for (const id of ['cart', 'paper', 'cat', 'crab']) {
      const { x, z, r } = SPOTS[id]
      for (const s of town.solids) expect(gap(s, x, z), id).toBeGreaterThan(r)
      for (let i = 0; i < 16; i++) {
        const t = (i / 16) * TAU,
          d = r + SIZE.wheels.room + 0.15
        expect(G.w[cell(x + Math.cos(t) * d, z + Math.sin(t) * d)], `${id}, ${i}`).toBe(0)
      }
    }
  })

  it('every door is level with the ground before it, with room to turn there', () => {
    const { G, cell } = floors
    for (const id of town.standing) {
      const { stand, face, name } = town.stalls[id],
        out = [-Math.sin(face), -Math.cos(face)]
      for (let d = 0; d < 2.6; d += 0.25) expect(G.w[cell(stand[0] + out[0] * d, stand[1] + out[1] * d)], `${name}, ${d}`).toBe(0) // prettier-ignore
      const k = town.keepers[id]
      expect(Math.hypot(k[0] - stand[0], k[1] - stand[1]), name).toBeGreaterThan(1.05)
      for (const s of own) expect(gap(s, ...k), `${name}’s keeper`).toBeGreaterThan(0.3)
    }
  })

  it('nobody can stand in a shop, over the edge of the cliff or in the water', () => {
    const { G, spot } = floors
    for (let c = 0; c < G.b.length; c++) {
      if (G.b[c]) continue
      const [x, z] = spot(c)
      for (const id of SIX)
        for (const f of feet(id)) expect(gap(f, x, z), `${id}, ${x}, ${z}`).toBeGreaterThan(0.2)
      const onStage = x > LANDING.x1 - 0.4 && Math.abs(z - LANDING.z) < LANDING.w - 0.3
      if (onStage) continue
      if (inland(x, z) < 0) expect(ashore(x, z), `${x}, ${z}`).toBeGreaterThan(1.5)
      if (!onDown(x, z)) expect(Math.abs(inland(x, z)), `${x}, ${z}`).toBeGreaterThan(0.6)
    }
  })

  it('nothing solid stands on a lane, on an apron or on another way', () => {
    for (const { id, from, to, line, w } of [...LANES, ...WAYS])
      for (const { p } of line) {
        if (Math.hypot(...p) > 62) continue
        if (id === 'playground' && Math.hypot(p[0] - PLAY.x, p[1] - PLAY.z) < PLAY.r + 0.4) continue
        for (const s of town.solids) {
          if (s.gate || s.wall) continue // the arch stands astride the way, and the wall along it
          const on = id === 'landing' && p[0] > LANDING.x1 - 0.5
          if (!on) expect(gap(s, ...p), `${id ?? `${from}–${to}`} at ${String(p)}, ${s.x}, ${s.z}`).toBeGreaterThan(w - 0.15) // prettier-ignore
        }
      }
    for (const [id, { x, z, r }] of Object.entries(APRONS))
      for (const s of town.solids) {
        // but for what stands right by the door
        const v = (s.x - SHOP[id].x) * Math.sin(SHOP[id].a) + (s.z - SHOP[id].z) * Math.cos(SHOP[id].a) // prettier-ignore
        if (v > 1.7) expect(gap(s, x, z), `${id}, ${s.x}, ${s.z}`).toBeGreaterThan(r - 0.3)
      }
  })
})

describe('nothing cuts through anything', () => {
  it('AD-13: whatever stands in town stands clear of everything else', () => {
    /** The shop a thing belongs to: what stands round it is part of it. */
    const home = (s) =>
      Object.entries(town.stalls).find(([id, { f, box }]) => s.of === f || gap(box, s.x, s.z) < 1.9 || feet(id).some((o) => gap(o, s.x, s.z) < 1.9))?.[0] // prettier-ignore
    const same = (a, b) =>
      (home(a) && home(a) === home(b)) ||
      (a.of && a.of === b.of) ||
      (a.rail && b.rail) ||
      (a.wall && b.wall) ||
      (a.x > LANDING.x1 && b.x > LANDING.x1) ||
      // a cottage with its garden
      (Math.hypot(a.x - b.x, a.z - b.z) < 7 && a.r == null && b.r == null)
    own.forEach((a, i) => {
      for (const b of own.slice(i + 1)) {
        if (same(a, b) || Math.hypot(a.x - b.x, a.z - b.z) > 16) continue
        expect(between(a, b), `${a.x}, ${a.z} and ${b.x}, ${b.z}`).toBeGreaterThan(-0.02)
      }
    })
  })

  it('nothing grows over the edge, on a way or in a garden', () => {
    for (const [x, z, a, b] of country.taken) {
      const r = Math.min(a, b)
      expect(inland(x, z), `${x}, ${z}`).toBeGreaterThan(r - 0.1)
      expect(onWay(x, z, r - 0.4), `${x}, ${z}`).toBe(false)
    }
    const at = [OUT_AT_SEA.buoy, OUT_AT_SEA.rocks, OUT_AT_SEA.island, ...OUT_AT_SEA.sails.map(([r, u]) => seen(r, u))] // prettier-ignore
    for (const p of at) expect(ashore(...p), String(p)).toBeLessThan(-4)
  })

  it('TS-55: the steamer lies in the sea at the landing, level with it, clear of the stage and of the sand', () => {
    const { boat, ride } = town
    boat.updateMatrixWorld(true)
    const at = new THREE.Vector3()
    for (const v of [-2.4, -1.7, 0, 1.2, 2.5])
      for (const u of [-0.8, 0.8]) {
        at.set(u * (v > 2 ? 0 : 1), 0, v).applyMatrix4(boat.matrixWorld)
        expect(at.x).toBeGreaterThan(LANDING.x0 + 0.2)
        expect(ashore(at.x, at.z)).toBeLessThan(-1.5)
      }
    expect(at.set(0, 0, 0).applyMatrix4(boat.matrixWorld).y).toBeCloseTo(WATER, 1)
    for (const p of [ride.stand, ride.deck]) expect(height(...p)).toBe(BEACH)
  })
})

describe('what is written in it', () => {
  it('AD-10, AD-13: from the usual view and from behind, every name is there, whole', () => {
    town.root.updateMatrixWorld(true)
    const solid = []
    town.root.traverse((o) => {
      if (o.kit && o.body && !o.body.geometry.attributes.part) {
        o.body.material = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })
        solid.push(o.body)
      }
    })
    const ray = new THREE.Raycaster()
    ray.far = 60
    for (const yaw of [YAW, YAW + Math.PI]) {
      const at = new THREE.Vector3(Math.sin(yaw) * Math.cos(PITCH), Math.sin(PITCH), Math.cos(yaw) * Math.cos(PITCH)) // prettier-ignore
      const read = []
      for (const { text, corners } of town.signs) {
        const [a, b, c, d] = corners.map((p) => new THREE.Vector3(...p))
        const out = b.clone().sub(a).cross(d.clone().sub(a)).normalize()
        if (out.dot(at) < 0.1) continue // the side that faces away
        read.push(text)
        for (const u of [0.04, 0.25, 0.5, 0.75, 0.96])
          for (const v of [0.1, 0.5, 0.9]) {
            const p = a.clone().lerp(b, u).lerp(d.clone().lerp(c, u), v)
            ray.set(p.addScaledVector(at, 0.03), at)
            const what = `${text} at ${u}, ${v}, from ${yaw.toFixed(1)}`
            expect(ray.intersectObjects(solid, false).length, what).toBe(0)
          }
      }
      expect(read.sort()).toEqual(['Eulerwick', 'Kite Shop', 'Lighthouse', 'Road Crew', 'Skate Ramp', 'Slide Repair', 'Stained Glass', 'Surveyor’s Tent']) // prettier-ignore
    }
  })

  it('has each shop’s job chalked by its door, the letters of the compass, and the roads out by name', () => {
    for (const text of [
      '1/4 turn',
      '= 90°',
      'N 60°',
      '140°',
      '25° + 45°',
      '= 70°',
      '4 sides,',
      '2 parallel',
      'N',
      'E',
      'S',
      'W',
      'Fourfair',
      'Port Myriad',
    ])
      // prettier-ignore
      expect(words, text).toContain(text)
  })
})

describe('what is hidden in it (AD-12)', () => {
  it('the compass has 36 stones of ten degrees, and the octahedron eight faces', () => {
    expect(360 / FLOOR.stones).toBe(10)
    expect(FACES).toHaveLength(8)
    expect(SIX.length + FACES.length - LANES.length).toBe(2)
  })

  it('the lighthouse has eight bands and eight windows, and stands 15 high', () => {
    expect([TOWER.bands, TOWER.windows]).toEqual([8, 8])
    expect(TOWER.y0 + TOWER.bands * TOWER.band + 4.7).toBeGreaterThan(14.9)
  })

  it('the big window is the same on both its halves, to the last pane', () => {
    const key = ({ p, c }, s) => c + p.map(([x, y]) => `${(x * s).toFixed(3)},${y.toFixed(3)}`).map((v) => v.replace('-0.000', '0.000')).sort().join(' ') // prettier-ignore
    const all = new Set(PANES.map((o) => key(o, 1)))
    expect(PANES.length).toBeGreaterThan(30)
    for (const o of PANES) expect(all.has(key(o, -1))).toBe(true)
  })

  it('the kites are what their names say', () => {
    const sides = (p) => p.map((a, i) => Math.hypot(p[(i + 1) % p.length][0] - a[0], p[(i + 1) % p.length][1] - a[1])) // prettier-ignore
    const corner = (p, i) => {
      const [a, b, c] = [p.at(i - 1), p[i], p[(i + 1) % p.length]],
        [u, v] = [
          [a[0] - b[0], a[1] - b[1]],
          [c[0] - b[0], c[1] - b[1]],
        ]
      return (Math.acos((u[0] * v[0] + u[1] * v[1]) / Math.hypot(...u) / Math.hypot(...v)) * 180) / Math.PI // prettier-ignore
    }
    const by = Object.fromEntries(KITES.map(({ name, p }) => [name, p]))
    expect(Object.keys(by)).toHaveLength(6)
    const even = (list) => Math.max(...list) - Math.min(...list) < 1e-9
    expect(even(sides(by.square)) && Math.abs(corner(by.square, 0) - 90) < 1e-9).toBe(true)
    expect(even(sides(by.rhombus)) && Math.abs(corner(by.rhombus, 0) - 90) > 10).toBe(true)
    const k = sides(by.kite)
    expect(Math.abs(k[0] - k[1]) < 1e-9 && Math.abs(k[2] - k[3]) < 1e-9 && k[0] - k[2] > 0.3).toBe(true) // prettier-ignore
    const t = by.trapezoid
    expect(t[0][1] === t[1][1] && t[2][1] === t[3][1] && sides(t)[0] !== sides(t)[2]).toBe(true)
    expect(corner(by['right triangle'], 0)).toBeCloseTo(90, 6)
    const i = sides(by['isosceles triangle'])
    expect(i[1]).toBeCloseTo(i[2], 9)
    expect(i[0]).not.toBeCloseTo(i[1], 1)
  })

  it('the knoll stands at the very edge, with its cave to the usual view', () => {
    expect(inland(...front(KNOLL, 0, -6.6))).toBeLessThan(1.3)
    expect(Math.abs(KNOLL.a - YAW)).toBeLessThan(0.3)
  })
})

it('what looks usable answers a tap in some small way of its own (§3)', () => {
  expect(town.answers.map(({ id }) => id).sort()).toEqual(['octahedron', 'rocking gull', 'steamer’s bell', 'swings', 'telescope']) // prettier-ignore
  for (const calm of [false, true])
    for (const { touch, boxes } of town.answers) {
      const played = []
      expect(touch({ calm, play: (name) => played.push(name) })).toMatch(/\.$/)
      for (let i = 0; i < 90; i++) for (const f of town.moving) f(i * 0.1, 0.1, [])
      expect(played.length).toBeGreaterThan(0)
      for (const b of boxes()) expect(Object.values(b).every(Number.isFinite)).toBe(true)
    }
})

it('is no more to draw than a phone can take', () => {
  let triangles = 0
  let calls = 0
  for (const root of [town.root, country.root])
    root.traverse((o) => {
      if (!o.isMesh) return
      calls++
      triangles += (o.geometry.index?.count ?? o.geometry.getAttribute('position').count) / 3
    })
  expect(triangles).toBeLessThan(700_000)
  expect(calls).toBeLessThanOrEqual(260)
})
