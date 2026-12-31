// specs/design/world-04/fairgrounds/fourfair.md, and specs/art-direction.md AD-10 to AD-13: Fourfair as it is built.
import * as THREE from 'three'
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { makeRender } from '../../src/drawing/kit.js'
import { LAMPS, STRINGS, lowest } from '../../src/places/fairgrounds/about.js'
import { buildCountry } from '../../src/places/fairgrounds/country.js'
import * as days from '../../src/places/fairgrounds/days.js'
import { TAPE, lay } from '../../src/places/fairgrounds/ground.js'
import {
  APRONS,
  BAND_STAND,
  FLOOR,
  LANDING,
  LANES,
  PADDOCK,
  RAMP_ENDS,
  SPOTS,
  TENT,
  WAYS,
  YAW,
  bank,
  before as front,
  farBank,
  height,
  onWay,
} from '../../src/places/fairgrounds/land.js'
import { COLORS, PIECES } from '../../src/places/fairgrounds/map.js'
import { BAND, FLAGS } from '../../src/places/fairgrounds/parts.js'
import { RULER } from '../../src/places/fairgrounds/science.js'
import { buildTown } from '../../src/places/fairgrounds/town.js'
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

/** Points all round a thing's foot. */
const round = (s, n = 24) =>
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
/** The two nearest places of one shape's foot and another's. */
const between = (a, b) =>
  Math.min(...round(a, 72).map((p) => gap(b, ...p)), ...round(b, 72).map((p) => gap(a, ...p)))
/** No bend in a line has a corner. */
const smooth = (line, what) =>
  line.slice(2).forEach(({ p: d }, i) => {
    const [a, b] = [line[i].p, line[i + 1].p],
      [u, v] = [Math.atan2(b[1] - a[1], b[0] - a[0]), Math.atan2(d[1] - b[1], d[0] - b[0])]
    expect(Math.cos(u - v), `${what} at ${String(b)}`).toBeGreaterThan(0.97)
  })

describe('the six lanes (TS-50): a tetrahedron, flattened', () => {
  it('there is one from every tent to every other, from the edge of one apron to the edge of the other', () => {
    const ids = Object.keys(TENT)
    expect(ids).toHaveLength(4)
    const pairs = LANES.map(({ from, to }) => [from, to].sort().join(' '))
    expect(new Set(pairs)).toEqual(
      new Set(ids.flatMap((a, i) => ids.slice(i + 1).map((b) => [a, b].sort().join(' ')))),
    )
    expect(pairs).toHaveLength(6)
    for (const { from, to, line } of LANES)
      for (const [id, { p }] of [
        [from, line[0]],
        [to, line.at(-1)],
      ]) {
        const { x, z, r } = APRONS[id]
        expect(Math.hypot(p[0] - x, p[1] - z), `${from} to ${to}`).toBeCloseTo(r, 6)
      }
  })

  it('none crosses another, nor another tent’s apron', () => {
    LANES.forEach((a, i) => {
      for (const b of LANES.slice(i + 1))
        expect(
          crossing(
            a.line.map(({ p }) => p),
            b.line.map(({ p }) => p),
          ),
          `${a.from}–${a.to} and ${b.from}–${b.to}`,
        ).toBe(null)
      for (const [id, { x, z, r }] of Object.entries(APRONS))
        if (id !== a.from && id !== a.to)
          for (const { p } of a.line)
            expect(Math.hypot(p[0] - x, p[1] - z), `${a.from}–${a.to}, ${id}`).toBeGreaterThan(r)
    })
  })

  it('TS-56: no bend in a lane or a way has a corner, and two of them run round the middle floor', () => {
    for (const { from, to, line } of LANES) smooth(line, `${from}–${to}`)
    for (const { id, line } of WAYS) smooth(line, id)
    for (const { from, to, line } of LANES) {
      const near = Math.min(...line.map(({ p }) => Math.hypot(...p)))
      expect(near, `${from}–${to}`).toBeGreaterThan(FLOOR.r + 0.35)
    }
  })

  it('are laid as one shape with the roads, with no corner in its edges, and only the lanes have a measure along them', () => {
    const laid = lay()
    // the outside, and one field of grass inside each of the three rounds of lanes
    expect(laid).toHaveLength(4)
    for (const { line, wide, marks } of laid) {
      line.forEach((b, i) => {
        const [a, d] = [line.at(i - 1), line[(i + 1) % line.length]]
        if ([a, b, d].some(([x, z]) => Math.abs(x) > 44 || Math.abs(z) > 38)) return
        const [u, v] = [Math.atan2(b[1] - a[1], b[0] - a[0]), Math.atan2(d[1] - b[1], d[0] - b[0])]
        expect(Math.cos(u - v), String(b)).toBeGreaterThan(0.86)
      })
      expect(Math.max(...wide)).toBeCloseTo(TAPE.wide, 6)
      expect(marks.length).toBeGreaterThan(60)
      // one at every step along the true length of the edge, and every third is longer
      const steps = marks.slice(1).map(({ p }, i) => Math.hypot(p[0] - marks[i].p[0], p[1] - marks[i].p[1])) // prettier-ignore
      const even = steps.filter((d) => Math.abs(d - TAPE.step) < 0.03)
      expect(even.length).toBeGreaterThan(marks.length - 8)
      marks.forEach(({ long }, i) => {
        if (steps.slice(i, i + 3).length === 3 && steps.slice(i, i + 3).every((d) => d < 0.6))
          expect(marks[i + 3].long).toBe(long)
      })
      expect(marks.filter((m) => m.long).length / marks.length).toBeCloseTo(1 / 3, 1)
    }
    // far out on a road there is none
    for (const { line, wide } of laid)
      line.forEach(([x, z], i) => {
        if (x < -30 || x > 33) expect(wide[i], `${x}, ${z}`).toBe(0)
      })
  })
})

describe('where people go', () => {
  it('TS-43: from the boat to every flap, every spot for a game and both roads out, all of it on wheels', () => {
    const { G, cell } = floors
    const open = (g, [x, z], what) => expect(G[g][cell(x, z)], what).toBe(0)
    open('w', town.ride.stand, 'the landing')
    open('w', town.start, 'the start')
    open('w', [-34, -33], 'the road to Evenwheel')
    open('w', [33, 21.5], 'the road to Eulerwick')
    for (const s of Object.values(town.stalls)) open('w', s.stand, s.name)
    for (const p of town.spots) open('p', p, String(p))
    for (const id of town.standing) open('w', town.serve[id], id)
    const { PAINTING, JAM, AWAY, LISTENING, GARDENER, LOOKING } = days
    for (const p of [JAM, ...AWAY]) open('w', p, `Eunice at ${String(p)}`)
    for (const p of [...PAINTING, ...LISTENING, ...GARDENER, ...LOOKING]) open('b', p, String(p))
    for (const { line } of LANES) for (const { p } of line) open('p', p, `a lane at ${String(p)}`)
  })

  it('TS-43: it is level everywhere but on the bandstand, whose ramp is 1 in 12 and as wide as a cart needs', () => {
    const { x, z, r, up, ramp } = BAND_STAND
    let high = 0
    for (let u = -40; u < 34; u += 0.25)
      for (let v = -33; v < 32; v += 0.25) {
        const h = height(u, v)
        high = Math.max(high, h)
        if (h > 0) expect(Math.hypot(u - x, v - z)).toBeLessThan(r + ramp.long)
      }
    expect(high).toBe(up)
    const [a, b] = RAMP_ENDS,
      long = Math.hypot(b[0] - a[0], b[1] - a[1])
    expect(up / long).toBeCloseTo(1 / 12, 9)
    const at = (t) => height(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t)
    for (const t of [0.05, 0.3, 0.6, 0.95]) expect(at(t)).toBeCloseTo(up * (1 - t), 2)
    expect(ramp.w * 2).toBeGreaterThan(1.8)
    // it all lies on the round floor, and AST-3R gets up it and can stand there
    expect(Math.hypot(...b)).toBeLessThan(FLOOR.r)
    const { G, cell } = floors
    for (const t of [-0.15, 0, 0.25, 0.5, 0.75, 1, 1.2])
      expect(G.w[cell(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t)], String(t)).toBe(0)
    expect(G.w[cell(x, z)]).toBe(0)
    expect(town.steps(0, 0)).toBe(false)
  })

  it('TG-11, TG-12: each spot for a game can be reached, and what is left empty for one is empty, with room all round', () => {
    const { G, cell } = floors
    for (const [id, { x, z, r, from }] of Object.entries(SPOTS)) {
      if (from) {
        expect(G.w[cell(...from)], id).toBe(0)
        continue
      }
      for (const s of town.solids) expect(gap(s, x, z), id).toBeGreaterThan(r)
      for (let i = 0; i < 16; i++) {
        const t = (i / 16) * TAU,
          d = r + SIZE.wheels.room + 0.15
        expect(G.w[cell(x + Math.cos(t) * d, z + Math.sin(t) * d)], `${id}, ${i}`).toBe(0)
      }
    }
  })

  it('TS-43: every tent is level with the ground before it, with room to turn there', () => {
    const { G, cell } = floors
    for (const id of town.standing) {
      const { stand, face, name } = town.stalls[id],
        out = [-Math.sin(face), -Math.cos(face)]
      for (let d = 0; d < 2.6; d += 0.25)
        expect(G.w[cell(stand[0] + out[0] * d, stand[1] + out[1] * d)], `${name}, ${d}`).toBe(0)
      const at = [stand[0] + out[0] * 1.4, stand[1] + out[1] * 1.4]
      for (const s of own) expect(gap(s, ...at), name).toBeGreaterThan(0.95)
      const k = town.keepers[id]
      expect(Math.hypot(k[0] - stand[0], k[1] - stand[1]), name).toBeGreaterThan(1.05)
      for (const s of own) expect(gap(s, ...k), `${name}’s keeper`).toBeGreaterThan(0.3)
    }
  })

  it('nobody can stand in a tent, in the paddock, in the ring or in the water', () => {
    const { G, spot } = floors
    const { x: px, z: pz, nx, nz, size } = PADDOCK
    for (let c = 0; c < G.b.length; c++) {
      if (G.b[c]) continue
      const [x, z] = spot(c)
      for (const t of Object.values(TENT)) {
        const [u, v] = [
          (x - t.x) * Math.cos(t.a) - (z - t.z) * Math.sin(t.a),
          (x - t.x) * Math.sin(t.a) + (z - t.z) * Math.cos(t.a),
        ]
        expect(Math.abs(u) < 2.4 && v < 0.4 && v > -5, `${x}, ${z}`).toBe(false)
      }
      expect(Math.abs(x - px) < (nx * size) / 2 && Math.abs(z - pz) < (nz * size) / 2).toBe(false)
      expect(Math.hypot(x - SPOTS.ring.x, z - SPOTS.ring.z)).toBeGreaterThan(SPOTS.ring.r)
      const onStage = x > LANDING.x0 + 0.3 && Math.abs(z - LANDING.z) < LANDING.w - 0.3
      if (!onStage) expect(x, `${x}, ${z}`).toBeGreaterThan(bank(z) + 0.6)
    }
  })

  it('TS-45: at least five units lie open between any two tents, and no two that are next to each other are more than 38 apart', () => {
    const big = Object.values(town.stalls).map(({ name, box }) => ({ name, ...box }))
    const homes = own.filter((s) => Math.abs(s.w - 1.41) < 1e-9)
    expect(homes).toHaveLength(4)
    const all = [...big, ...homes.map((h, i) => ({ name: `caravan ${i}`, ...h }))]
    all.forEach((a, i) => {
      for (const b of all.slice(i + 1))
        expect(between(a, b), `${a.name} and ${b.name}`).toBeGreaterThan(5)
    })
    for (const { from, to } of LANES) {
      const [a, b] = [town.stalls[from].door, town.stalls[to].door]
      expect(Math.hypot(a[0] - b[0], a[1] - b[1]), `${from}–${to}`).toBeLessThan(47)
    }
  })

  it('nothing solid stands on a lane, on an apron or on another way', () => {
    for (const { id, from, to, line, w } of [...LANES, ...WAYS])
      for (const { p } of line) {
        if (Math.abs(p[0]) > 41 || Math.abs(p[1]) > 34) continue
        for (const s of town.solids) {
          if (s.gate || s.ring) continue // the arch stands astride the way, and the way to the ring ends at it
          expect(gap(s, ...p), `${id ?? `${from}–${to}`} at ${String(p)}, ${s.x}, ${s.z}`).toBeGreaterThan(w - 0.15) // prettier-ignore
        }
      }
    for (const [id, { x, z, r }] of Object.entries(APRONS)) {
      // but for what stands right by the flap
      const t = TENT[id]
      for (const s of town.solids) {
        const v = (s.x - t.x) * Math.sin(t.a) + (s.z - t.z) * Math.cos(t.a)
        if (v > 2.6) expect(gap(s, x, z), `${id}, ${s.x}, ${s.z}`).toBeGreaterThan(r - 0.2)
      }
    }
  })
})

describe('nothing cuts through anything', () => {
  it('AD-13: whatever stands in town stands clear of everything else', () => {
    /** The tent a thing belongs to: what stands round it, its ropes and its signs are parts of one thing. */
    const home = (s) =>
      Object.entries(town.stalls).find(([, { f, box }]) => s.of === f || gap(box, s.x, s.z) < 1.6)?.[0] // prettier-ignore
    const same = (a, b) =>
      (home(a) && home(a) === home(b)) ||
      (a.of && a.of === b.of) ||
      (a.fence && b.fence) ||
      // a caravan with its ramp and its two boxes of flowers
      (Math.hypot(a.x - b.x, a.z - b.z) < 4 && a.r == null && b.r == null && a.a === b.a)
    own.forEach((a, i) => {
      for (const b of own.slice(i + 1)) {
        if (same(a, b) || Math.hypot(a.x - b.x, a.z - b.z) > 16) continue
        const near = Math.min(...round(a).map(([x, z]) => gap(b, x, z)))
        expect(near, `${a.x}, ${a.z} and ${b.x}, ${b.z}`).toBeGreaterThan(-0.02)
      }
    })
  })

  it('AD-13: every string of flags hangs over every head, and clear of tents, trees and other lamps', () => {
    expect(STRINGS.length).toBeGreaterThan(4)
    for (const ends of STRINGS) {
      const [a, b] = ends.map((id) => LAMPS[id]),
        far = Math.hypot(b[0] - a[0], b[1] - a[1])
      // the tallest of the grown-ups who walk about is 1.8 high
      expect(lowest(far), String(ends)).toBeGreaterThan(1.9)
      for (let d = 0.8; d < far - 0.8; d += 0.2) {
        const p = [0, 1].map((k) => a[k] + ((b[k] - a[k]) * d) / far)
        for (const s of own) expect(gap(s, ...p), `${String(ends)} at ${d.toFixed(1)}`).toBeGreaterThan(0.2) // prettier-ignore
      }
    }
  })

  it('nothing grows in the water, on a way or in the fair', () => {
    for (const [x, z, a, b] of country.taken) {
      const r = Math.min(a, b)
      if (r > 5) continue // hills and fields, and the open green over the water
      expect(x > bank(z) + r - 0.3 || x < farBank(z) - r + 0.3, `${x}, ${z}`).toBe(true)
      expect(onWay(x, z, r - 0.4), `${x}, ${z}`).toBe(false)
    }
  })

  it('TS-55: the steamer lies in the water at the landing, clear of the stage and of the far bank', () => {
    const { boat, ride } = town
    boat.updateMatrixWorld(true)
    const at = new THREE.Vector3()
    for (const v of [-2.4, -1.7, 0, 1.2, 2.5])
      for (const u of [-0.8, 0.8]) {
        at.set(u * (v > 2 ? 0 : 1), 0, v).applyMatrix4(boat.matrixWorld)
        expect(at.x).toBeLessThan(LANDING.x0 - 0.2)
        expect(at.x).toBeGreaterThan(farBank(at.z) + 1)
      }
    expect(ride.stand[0]).toBeGreaterThan(LANDING.x0 + 0.6)
  })
})

describe('what is written in it', () => {
  it('AD-10, AD-13: from the usual view and from behind, every name is there, whole', () => {
    town.root.updateMatrixWorld(true)
    const solid = []
    town.root.traverse((o) => {
      // what moves is drawn all together, and is nowhere near a name
      if (o.kit && o.body && !o.body.geometry.attributes.part) {
        o.body.material = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })
        solid.push(o.body)
      }
    })
    const ray = new THREE.Raycaster()
    ray.far = 40
    for (const yaw of [YAW, YAW + Math.PI]) {
      const at = new THREE.Vector3(
        Math.sin(yaw) * Math.cos(PITCH),
        Math.sin(PITCH),
        Math.cos(yaw) * Math.cos(PITCH),
      )
      const read = []
      for (const { text, corners } of town.signs) {
        const [a, b, c, d] = corners.map((p) => new THREE.Vector3(...p))
        const out = b.clone().sub(a).cross(d.clone().sub(a)).normalize()
        if (out.dot(at) < 0.1) continue // the side that faces away
        read.push(text)
        for (const u of [0.02, 0.25, 0.5, 0.75, 0.98])
          for (const v of [0.06, 0.5, 0.94]) {
            const p = a.clone().lerp(b, u).lerp(d.clone().lerp(c, u), v)
            ray.set(p.addScaledVector(at, 0.03), at)
            const what = `${text} at ${u}, ${v}, from ${yaw.toFixed(1)}`
            expect(ray.intersectObjects(solid, false).length, what).toBe(0)
          }
      }
      expect(read.sort()).toEqual([
        'Festival Planner',
        'Fourfair',
        'Paddock Builder',
        'Rope and Tailor',
        'Science Fair',
      ])
    }
  })

  it('has each stall’s job chalked by its flap, and the roads out by name', () => {
    for (const text of [
      '6 × 4',
      '= 24',
      '3 ft',
      '= 36 in',
      '5/8',
      '> 1/2',
      '25 min',
      '+ 35 min',
      '= 1 h',
      'Evenwheel',
      'Eulerwick',
    ])
      // prettier-ignore
      expect(words).toContain(text)
  })
})

describe('what is hidden in it', () => {
  /** Which pieces of the map have an edge in common, worked out from their outlines. */
  const touching = () => {
    const near = PIECES.map(() => new Set())
    const shared = (p, q) => {
      let long = 0
      p.forEach((a, i) => {
        const b = p[(i + 1) % p.length],
          l = Math.hypot(b[0] - a[0], b[1] - a[1]),
          d = [(b[0] - a[0]) / l, (b[1] - a[1]) / l]
        q.forEach((c, j) => {
          const e = q[(j + 1) % q.length]
          const [m, n] = [c, e].map((v) => [
            (v[0] - a[0]) * d[0] + (v[1] - a[1]) * d[1],
            Math.abs((v[0] - a[0]) * d[1] - (v[1] - a[1]) * d[0]),
          ])
          if (m[1] > 1e-6 || n[1] > 1e-6) return
          long = Math.max(long, Math.min(l, Math.max(m[0], n[0])) - Math.max(0, Math.min(m[0], n[0]))) // prettier-ignore
        })
      })
      return long > 1e-6
    }
    PIECES.forEach((a, i) =>
      PIECES.forEach((b, j) => {
        if (j > i && shared(a.outline, b.outline)) {
          near[i].add(j)
          near[j].add(i)
        }
      }),
    )
    return near
  }

  it('AD-12: the tiled map has 36 pieces in four colors, no two that touch the same, and four that all touch each other', () => {
    expect(PIECES).toHaveLength(36)
    expect(new Set(PIECES.map((p) => p.color))).toEqual(new Set(COLORS))
    expect(COLORS).toHaveLength(4)
    const near = touching()
    near.forEach((o, i) => {
      expect(o.size, `piece ${i}`).toBeGreaterThan(1)
      for (const j of o) expect(PIECES[i].color, `${i} and ${j}`).not.toBe(PIECES[j].color)
    })
    const all = []
    near.forEach((o, a) => {
      for (const b of o)
        for (const c of o)
          for (const d of o)
            if (a < b && b < c && c < d && near[b].has(c) && near[b].has(d) && near[c].has(d)) all.push([a, b, c, d]) // prettier-ignore
    })
    expect(all.length).toBeGreaterThan(0)
    // so three colors would not do
    for (const four of all) expect(new Set(four.map((i) => PIECES[i].color)).size).toBe(4)
  })

  it('AD-12: the middle floor has a yard’s 36 inches round it, and the flags run in the tents’ four colors', () => {
    expect(FLOOR.stones).toBe(36)
    expect(FLAGS).toHaveLength(4)
    expect(12 % FLAGS.length).toBe(0)
    expect(BAND).toHaveLength(4)
  })

  it('AD-12: the paddock is 6 by 4: 24 squares, with 20 yards of fence, and six goats who stay in it', () => {
    const { x, z, nx, nz, size } = PADDOCK
    expect([nx * nz, 2 * (nx + nz)]).toEqual([24, 20])
    const fence = own.filter((s) => s.fence)
    expect(fence.reduce((l, s) => l + 2 * s.w, 0)).toBeCloseTo(20 * size, 6)
    expect(town.kept).toHaveLength(6)
    for (let t = 0; t < 300; t += 0.2) for (const f of town.moving) f(t, 0.2, [])
    const walked = town.kept.filter((g) => g.step > 0)
    expect(walked.length).toBeGreaterThan(3)
    town.kept.forEach((g, i) => {
      expect(Math.abs(g.x - x)).toBeLessThan((nx * size) / 2 - 0.6)
      expect(Math.abs(g.z - z)).toBeLessThan((nz * size) / 2 - 0.6)
      for (const o of town.kept.slice(i + 1))
        expect(Math.hypot(o.x - g.x, o.z - g.z)).toBeGreaterThan(g.r + o.r)
    })
  })

  it('AD-12: the ruler is as tall as its tent, and its marks are true', () => {
    expect(RULER.high).toBeGreaterThan(5.4)
    for (let i = 1; i <= RULER.n; i++) expect(words).toContain(String(i))
    expect(front(TENT.science, RULER.u, RULER.v)[1]).toBeGreaterThan(TENT.science.z)
  })
})

it('is no more to draw than Evenwheel', () => {
  let triangles = 0
  let calls = 0
  for (const root of [town.root, country.root])
    root.traverse((o) => {
      if (!o.isMesh) return
      calls++
      triangles += (o.geometry.index?.count ?? o.geometry.getAttribute('position').count) / 3
    })
  expect(triangles).toBeLessThan(690_000)
  expect(calls).toBeLessThanOrEqual(250)
})
