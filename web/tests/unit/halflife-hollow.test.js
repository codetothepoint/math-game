// specs/design/world-09/growth/halflife-hollow.md, specs/towns-and-stalls.md TS-42 to TS-46, TS-50, TS-55, and specs/art-direction.md AD-10
// to AD-13: Halflife Hollow as it is built.
import * as THREE from 'three'
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { WORLDS } from '../../src/data/worlds.ts'
import { makeRender } from '../../src/drawing/kit.js'
import { PITCH } from '../../src/places/hearthbake/figures.js'
import { People } from '../../src/places/hearthbake/people.js'
import { CAST as PORT } from '../../src/places/port-ledger/cast.js'
import { buildCountry } from '../../src/places/growth/country.js'
import { DISHES, GOLDEN, colonies } from '../../src/places/growth/culture.js'
import { GROWING, LAB, SAMPLES, TRACK } from '../../src/places/growth/days.js'
import {
  BASIN,
  BEDS,
  CHANNEL,
  FLOWERS,
  POND,
  UNDER,
  WATERFALL,
  bedAt,
} from '../../src/places/growth/garden.js'
import {
  AT_GLASS,
  DOWN,
  DROP,
  EDGE,
  END,
  FLOOR,
  GLASS,
  JOIN,
  LAST,
  R0,
  RAMP,
  SQUARE,
  STALLS,
  START,
  STOP,
  TERRACE,
  TURN,
  WALK,
  YAW,
  beside,
  half,
  height,
  level,
  placeAt,
  reach,
  rim,
  wall,
} from '../../src/places/growth/land.js'
import {
  FLYERS,
  FRETS,
  SHARES,
  SOIL,
  STRING,
  VINE,
  billLines,
  fret,
  mark,
  vine,
} from '../../src/places/growth/shops.js'
import { buildTown } from '../../src/places/growth/town.js'
import { CURB, DOORS, MOUTHS, WAYS, edge, within } from '../../src/places/growth/ways.js'
import { C } from '../../src/places/world-09/colors.js'
import { S } from '../../src/places/world-09/land.js'
import { SIZE, makeFloors } from '../../src/places/town/floors.js'
import { gap } from '../../src/places/town/parts.js'
import { People9 } from '../../src/places/world-09/people.js'
import { pour } from '../../src/places/world-09/look.js'

let town, own, country, floors
beforeAll(() => {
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
  own = [...town.solids]
  country = buildCountry(render, town)
  floors = makeFloors(town)
})

/** How many cells it takes on wheels from one place to all others: -1 where there is no way. */
const from = (start) => {
  const { G, cell } = floors,
    far = new Int32Array(G.w.length).fill(-1),
    line = [cell(...start)]
  far[line[0]] = 0
  for (let n = 0; n < line.length; n++) {
    const c = line[n]
    for (const d of [1, -1, G.nx, -G.nx])
      if (far[c + d] === -1 && !G.w[c + d]) {
        far[c + d] = far[c] + 1
        line.push(c + d)
      }
  }
  return ([x, z]) => far[cell(x, z)]
}
/** The steepest there is along a way, a quarter of a step at a time. */
const steepest = (line) => {
  let most = 0
  line.slice(1).forEach((b, i) => {
    const a = line[i],
      l = Math.hypot(b[0] - a[0], b[1] - a[1])
    for (let t = 0; t + 0.25 / l <= 1; t += 0.25 / l) {
      const at = (t) => height(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t)
      most = Math.max(most, Math.abs(at(t + 0.25 / l) - at(t)) / 0.25)
    }
  })
  return most
}
const spot = (i, r) => beside(i, r - reach(i))
const range = (a, b, step) =>
  Array.from({ length: Math.round((b - a) / step) + 1 }, (_, i) => a + i * step)

describe('where people go', () => {
  it('TS-43: every door, the cable car and the glasshouse can be reached on wheels from every other', () => {
    const { G, cell } = floors
    const all = {
      'the cable car': town.ride.stand,
      'the glasshouse': AT_GLASS,
      'the square': SQUARE,
      ...Object.fromEntries(Object.values(town.stalls).map((s) => [s.name, s.stand])),
    }
    expect(Object.keys(all)).toHaveLength(11)
    for (const [a, p] of Object.entries(all)) {
      expect(G.w[cell(...p)], a).toBe(0)
      const far = from(p)
      for (const [b, q] of Object.entries(all))
        expect(far(q), `${a} to ${b}`).toBeGreaterThanOrEqual(0)
    }
  })

  it('TS-44, TS-47: and so can everywhere that people stop', () => {
    const { G, cell } = floors
    const open = (g, p, what) => expect(G[g][cell(...p)], `${what} at ${String(p)}`).toBe(0)
    for (const p of town.spots) open('b', p, 'a spot')
    for (const p of TRACK) open('w', p, 'Sofya')
    for (const p of [LAB, ...SAMPLES]) open('b', p, 'Percy')
    for (const p of GROWING) open('b', p, 'Jagadish')
    for (const id of town.standing) open('b', town.serve[id], id)
  })

  it('TS-43: no way is steeper than 1 in 12: the road, the ramp, the walk along the rim and the way across', () => {
    const road = range(START, DOWN, 0.02)
    expect(steepest(road.map((i) => beside(i)))).toBeLessThan(1 / 14)
    expect(steepest(road.map((i) => beside(i, -half(i) + SIZE.wheels.r)))).toBeLessThan(1 / 12)
    const { f } = STALLS.culture
    for (const u of [RAMP.x0 + 0.6, 2.6, RAMP.x1 - 0.6])
      expect(steepest([f.w(u, 0), f.w(u, RAMP.z1 - 0.01)]), `the ramp at ${u}`).toBeLessThan(1 / 12)
    // wide enough for two on wheels
    expect(RAMP.x1 - RAMP.x0).toBeGreaterThan(4 * SIZE.wheels.r + 0.4)
    const walk = range(WALK.i0 + 0.27, WALK.i1, 0.01).map((i) => spot(i, (rim(i) + wall(i)) / 2))
    expect(steepest(walk)).toBeLessThan(1 / 12)
    for (const { id, line } of WAYS)
      if (id !== 'ramp') expect(steepest(line), id).toBeLessThan(1 / 11.9)
    // it keeps this far from the middle for that
    const across = WAYS.find((w) => w.id === 'across').line
    expect(Math.min(...across.map((p) => Math.hypot(...p)))).toBeGreaterThan(6)
  })

  it('the way across is a short cut, and so is the walk from the cable car to the Culture Room', () => {
    const { rumor, vine: v, culture } = town.stalls
    const along = (a, b) =>
      range(a, b, 0.01)
        .slice(1)
        .reduce((l, i) => l + Math.hypot(...beside(i).map((q, k) => q - beside(i - 0.01)[k])), 0)
    // counted square by square, a way is up to 1.4 times as long as it is
    expect(from(rumor.stand)(v.stand) * 0.25).toBeLessThan(along(5.1, 7) * 1.25)
    expect(from(town.ride.stand)(culture.stand) * 0.25).toBeLessThan(along(START, 3) * 0.5)
  })

  it('TS-43: the channel is no wall: whoever goes round the rim gets under one of its bays', () => {
    const [a, b] = [CHANNEL.from, CHANNEL.to].map(([x, , z]) => [x, z]),
      l = Math.hypot(a[0] - b[0], a[1] - b[1]),
      n = Math.round(l / 2.6),
      t = (UNDER + 0.5) / n,
      side = (d) => [
        b[0] + (a[0] - b[0]) * t - ((a[1] - b[1]) / l) * d,
        b[1] + (a[1] - b[1]) * t + ((a[0] - b[0]) / l) * d,
      ]
    for (const d of [-3, 0, 3]) expect(height(...side(d))).toBe(0)
    expect(from(side(-3))(side(3))).toBeGreaterThan(0)
    expect(from(side(-3))(side(3)) * 0.25).toBeLessThan(10)
    // and with their head clear of it: the arch's crown is 0.38 under the water
    const water = CHANNEL.to[1] + ((CHANNEL.from[1] - CHANNEL.to[1]) * UNDER) / n
    expect(water - 0.38).toBeGreaterThan(1.95)
  })

  it('TS-43: there is level ground in front of every door, with room to turn', () => {
    for (const s of Object.values(town.stalls)) {
      const [x, z] = s.stand
      for (let t = 0; t < 6.3; t += 0.4)
        expect(
          Math.abs(height(x + Math.cos(t) * 0.6, z + Math.sin(t) * 0.6) - height(x, z)),
          s.name,
        ).toBeLessThan(0.06)
      // from where one stands to the sill
      const [u, v] = [Math.sin(s.face), Math.cos(s.face)]
      for (let d = 0; d < 1.2; d += 0.1)
        expect(Math.abs(height(x + u * d, z + v * d) - height(x, z)), s.name).toBeLessThan(0.08)
      for (const o of own) expect(gap(o, x, z), s.name).toBeGreaterThan(0.56)
      const k = town.keepers[s.id]
      expect(Math.hypot(k[0] - x, k[1] - z), s.name).toBeGreaterThan(1.05)
      for (const o of own) expect(gap(o, ...k), `${s.name}’s keeper`).toBeGreaterThan(0.3)
    }
  })

  it('TS-55: the cable car waits on the rim where the road starts, level with it, and AST-3R looks down the road', () => {
    const { ride } = town
    expect([height(...ride.stand), height(...ride.deck), level(START)].map(Math.abs)).toEqual([
      0, 0, 0,
    ])
    const [x, z] = beside(START)
    expect(Math.hypot(ride.stand[0] - x, ride.stand[1] - z)).toBeLessThan(5.5)
    expect(x < 0 && z < 0).toBe(true) // in the north-west
    const [u, v] = beside(START + 0.05)
    expect(Math.cos(ride.then - Math.atan2(u - x, v - z))).toBeGreaterThan(0.98)
    expect(ride.name).toBe('Cable car')
  })

  it('nobody can stand in a building, in a wall or over the edge of one', () => {
    const { G, spot: at } = floors
    const e = 0.35
    for (let c = 0; c < G.b.length; c++) {
      if (G.b[c]) continue
      const [x, z] = at(c),
        y = height(x, z)
      expect(Math.hypot(x, z)).toBeLessThan(EDGE)
      for (const [u, v] of [
        [e, 0],
        [-e, 0],
        [0, e],
        [0, -e],
      ])
        if (Math.abs(height(x + u, z + v) - y) > 0.15)
          throw new Error(`${x}, ${z} is at the edge of a wall`)
      for (const { name, box } of Object.values(town.stalls))
        if (gap(box, x, z) < 0.3) throw new Error(`${x}, ${z} is in ${name}`)
    }
  })
})

describe('nothing cuts through anything', () => {
  const round = (s, n = 24) =>
    Array.from({ length: n }, (_, i) => {
      const t = (i / n) * 2 * Math.PI
      if (s.r != null) return [s.x + Math.cos(t) * s.r, s.z + Math.sin(t) * s.r]
      const [c, k] = [Math.cos(s.a), Math.sin(s.a)],
        [u, v] = [
          Math.max(-s.w, Math.min(s.w, Math.cos(t) * s.w * 1.5)),
          Math.max(-s.d, Math.min(s.d, Math.sin(t) * s.d * 1.5)),
        ]
      return [s.x + u * c + v * k, s.z - u * k + v * c]
    })

  it('TS-44, AD-13: every building stands on one level, clear of the walls, the road and each other', () => {
    for (const s of Object.values(town.stalls)) {
      const { box } = s
      if (s.id === 'seeds') continue // a mound: below
      for (const [x, z] of round({ ...box, w: box.w + 0.1, d: box.d + 0.1 }, 60)) {
        expect(Math.abs(height(x, z) - box.y), `${s.name} at ${x}, ${z}`).toBeLessThan(0.35)
        const [r, i] = [Math.hypot(x, z), placeAt(x, z)]
        for (const j of [i, i + TURN, i + 2 * TURN])
          if (j < END) expect(Math.abs(r - reach(j)), s.name).toBeGreaterThan(half(j) + 0.2)
        for (const o of Object.values(town.stalls))
          if (o !== s) expect(gap(o.box, x, z), `${s.name}, ${o.name}`).toBeGreaterThan(2.5)
        expect(Math.hypot(x - GLASS.x, z - GLASS.z)).toBeGreaterThan(GLASS.r + 1)
      }
    }
    for (const [x, z] of round({ ...town.stalls.seeds.box, w: 2, d: 1.2 }, 40))
      expect(Math.abs(height(x, z) - town.stalls.seeds.box.y)).toBeLessThan(0.35)
  })

  it('TS-45: what stands in town stands clear of everything else', () => {
    // parts of one thing: a pool's two halves, a wall's lengths, the terrace's edge and the wall it runs into, a neck by its shop
    const parts = (a, b) =>
      (a.wall && b.wall) || (Math.abs(a.a - b.a) < 1e-6 && Math.hypot(a.x - b.x, a.z - b.z) < 12)
    const { f } = STALLS.culture
    const edge = (s) => s.d === 0.15 && Math.hypot(s.x - f.x, s.z - f.z) < 12
    own.forEach((a, i) => {
      for (const b of own.slice(i + 1)) {
        if (
          Math.hypot(a.x - b.x, a.z - b.z) > 14 ||
          parts(a, b) ||
          (edge(a) && (edge(b) || b.wall)) ||
          (edge(b) && a.wall)
        )
          continue
        const near = Math.min(...round(a).map(([x, z]) => gap(b, x, z)))
        expect(near, `${JSON.stringify(a)} and ${JSON.stringify(b)}`).toBeGreaterThan(-0.01)
      }
    })
  })

  it('nothing stands on the road, or on a way to a door', () => {
    const doors = [
      ...Object.values(town.stalls).map((s) => s.door),
      AT_GLASS.map((v, i) => v - i * 0.8),
    ]
    for (const s of own) {
      for (const [x, z] of round(s, 12)) {
        const [r, i] = [Math.hypot(x, z), placeAt(x, z)]
        for (const j of [i, i + TURN, i + 2 * TURN])
          if (j < END)
            expect(Math.abs(r - reach(j)), `${s.x}, ${s.z}`).toBeGreaterThan(half(j) - 0.02)
      }
      for (const { line } of WAYS)
        for (const p of line.filter((p) =>
          doors.every((d) => Math.hypot(p[0] - d[0], p[1] - d[1]) > 1.8),
        ))
          expect(gap(s, ...p), `${s.x}, ${s.z}`).toBeGreaterThan(0.38)
    }
  })

  it('TS-46: the country keeps out of the town, off the channel and from under the cable', () => {
    expect(country.taken.length).toBeGreaterThan(80)
    const { from: a, to: b } = CHANNEL
    for (const [x, z, w, d] of country.taken.slice(1)) {
      const r = Math.min(w, d)
      expect(Math.hypot(x, z) - r, `${x}, ${z}`).toBeGreaterThan(EDGE - 0.5)
      const t = Math.max(
        0,
        Math.min(
          1,
          ((x - a[0]) * (b[0] - a[0]) + (z - a[2]) * (b[2] - a[2])) /
            ((b[0] - a[0]) ** 2 + (b[2] - a[2]) ** 2),
        ),
      )
      expect(
        Math.hypot(a[0] + (b[0] - a[0]) * t - x, a[2] + (b[2] - a[2]) * t - z),
        `${x}, ${z}`,
      ).toBeGreaterThan(Math.min(r, 1.2))
    }
  })
})

describe('the ways', () => {
  it('AD-13: every way lies on the ground, whole, and hangs over no wall', () => {
    // all that is drawn in the ways' color: a point of it is no higher over what is right under it than the paving is thick
    let points = 0
    const off = []
    town.root.traverse((o) => {
      if (!o.kit || !o.body) return
      const { position: p, col } = o.body.geometry.attributes
      for (let i = 0; i < p.count; i += 3) {
        const c = new THREE.Color(col.getX(i), col.getY(i), col.getZ(i))
        if (c.getHexString(THREE.LinearSRGBColorSpace) !== 'f3e6cb') continue
        const T = [0, 1, 2].map((k) => [p.getX(i + k), p.getY(i + k), p.getZ(i + k)])
        for (const [u, v] of [
          [0.02, 0.02],
          [0.96, 0.02],
          [0.02, 0.96],
          [0.5, 0.01],
          [0.01, 0.5],
          [0.49, 0.49],
          [0.33, 0.33],
        ]) {
          const [x, y, z] = [0, 1, 2].map((k) => T[0][k] * (1 - u - v) + T[1][k] * u + T[2][k] * v)
          points++
          if (Math.abs(y - height(x, z)) > 0.05) off.push([x, y, z].map((q) => q.toFixed(2)).join())
        }
      }
    })
    expect(off).toEqual([])
    expect(points).toBeGreaterThan(2000)
  })

  /** How far a line turns at each of its points, in degrees. */
  const turns = (line) =>
    line.slice(1, -1).map((p, i) => {
      const [a, b] = [line[i], line[i + 2]],
        t = Math.atan2(b[1] - p[1], b[0] - p[0]) - Math.atan2(p[1] - a[1], p[0] - a[0])
      return Math.abs((((t * 180) / Math.PI + 540) % 360) - 180)
    })
  const apart = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1])
  /** The road's edge on one side, from one place to another. */
  const kerb = (side, i0, i1) =>
    Array.from({ length: 13 }, (_, n) => edge(i0 + ((i1 - i0) * n) / 12, side))

  it('TS-45: every way is one smooth curve, with no corner in it and no fold', () => {
    for (const { id, line, sides } of WAYS) {
      for (const one of [line, ...sides])
        turns(one).forEach((t, n) => {
          // pieces as short as a finger is thick may turn more
          const long = Math.min(apart(one[n], one[n + 1]), apart(one[n + 1], one[n + 2])) > 0.08
          expect(t, id).toBeLessThan(long ? 20 : 32)
        })
      line.slice(1).forEach((b, i) => {
        const a = line[i],
          d = [b[0] - a[0], b[1] - a[1]]
        for (const side of sides) {
          const [q, s] = [side[i], side[i + 1]]
          // where it opens out into the road a side may run straight across, never back
          expect((s[0] - q[0]) * d[0] + (s[1] - q[1]) * d[1], id).toBeGreaterThan(-0.02)
        }
      })
    }
  })

  it('TS-50: every way opens into the road: its end is the edge of the road, and its sides run on in that edge', () => {
    const ends = Object.fromEntries(WAYS.map((w) => [w.id, w.mouths.length]))
    expect(ends).toEqual({
      ...{ luthier: 1, print: 1, savings: 1, timber: 1, rumor: 1, seeds: 1, vine: 1 },
      ...{ ramp: 1, walk: 1, across: 2, first: 0, last: 0 },
    })
    for (const { id, rows, mouths } of WAYS)
      for (const { side, i0, i1 } of mouths) {
        expect(i1 - i0, id).toBeGreaterThan(0)
        const [far] = [rows, [...rows].reverse()]
            .filter((r) => r[0].every((p) => kerb(side, i0, i1).some((q) => apart(p, q) < 0.3)))
            .map((r) => r.slice(0, 2)),
          [last, before] = far
        // along all of its end
        for (const p of last) {
          const r = Math.hypot(...p),
            j = placeAt(...p),
            k = j + TURN * Math.round(((i0 + i1) / 2 - j) / TURN)
          expect(Math.abs(r - Math.hypot(...edge(k, side))), id).toBeLessThan(0.01)
        }
        // and at both corners its side goes the way the edge does
        for (const n of [0, last.length - 1]) {
          const i = apart(last[n], edge(i0, side)) < apart(last[n], edge(i1, side)) ? i0 : i1,
            on = edge(i + (i === i0 ? -0.01 : 0.01), side)
          expect(apart(last[n], edge(i, side)), id).toBeLessThan(1e-6)
          expect(turns([before[n], last[n], on])[0], id).toBeLessThan(15)
        }
      }
    // no two of them where the other is
    for (const side of [-1, 1]) {
      const all = MOUTHS.filter((m) => m.side === side).sort((a, b) => a.i0 - b.i0)
      all.slice(1).forEach((m, n) => expect(m.i0).toBeGreaterThan(all[n].i1))
    }
  })

  it('the road comes from the end of the platform, and at its last to the glasshouse’s doorstep', () => {
    const [first, last] = ['first', 'last'].map((id) => WAYS.find((w) => w.id === id))
    // it starts under the platform's end, clear of its corners
    for (const { [0]: p } of first.sides) {
      const { f } = STOP,
        [dx, dz] = [p[0] - f.x, p[1] - f.z],
        [u, v] = [dx * Math.cos(f.a) - dz * Math.sin(f.a), dx * Math.sin(f.a) + dz * Math.cos(f.a)]
      expect(u).toBeCloseTo(-4.65, 6)
      expect(v).toBeGreaterThan(-2.03)
      expect(v).toBeLessThan(2.27)
    }
    // where it and the spiral meet, both edges run on
    for (const [n, side] of [
      [0, -1],
      [1, 1],
    ]) {
      const [a, b] = first.sides[n].slice(-2),
        [c, d] = last.sides[n]
      expect(apart(b, edge(JOIN, side))).toBeLessThan(1e-9)
      expect(turns([a, b, edge(JOIN + 0.01, side)])[0]).toBeLessThan(4)
      expect(apart(c, edge(LAST, side))).toBeLessThan(1e-9)
      expect(turns([edge(LAST - 0.01, side), c, d])[0]).toBeLessThan(8)
      const [x, z] = last.sides[n].at(-1)
      expect(Math.abs(x - GLASS.x)).toBeLessThan(0.95)
      expect(z).toBeCloseTo(GLASS.z + GLASS.r + 1.8, 6)
    }
    // and nowhere near the wall round the glasshouse
    for (const p of last.sides[1]) {
      const i = placeAt(...p) + 2 * TURN
      if (i > 9.8 && i < 11.3) expect(wall(i) - Math.hypot(...p)).toBeGreaterThan(0.3)
    }
  })

  /** Every flat piece of the town in one of these colors: its color and its three corners. */
  const flats = (...colors) => {
    const all = []
    town.root.traverse((o) => {
      if (!o.kit || !o.body) return
      const { position: p, col } = o.body.geometry.attributes
      for (let i = 0; i < p.count; i += 3) {
        const c = new THREE.Color(col.getX(i), col.getY(i), col.getZ(i)).getHexString(
          THREE.LinearSRGBColorSpace,
        )
        if (!colors.includes(c)) continue
        const T = [0, 1, 2].map((k) => [p.getX(i + k), p.getY(i + k), p.getZ(i + k)])
        if (Math.max(...T.map((q) => q[1])) - Math.min(...T.map((q) => q[1])) < 0.6)
          all.push([c, T])
      }
    })
    return all
  }
  /** The heights of all of these that are over a point. */
  const over = (all, [x, z]) =>
    all.flatMap(([, [a, b, c]]) => {
      const d = (b[2] - c[2]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[2] - c[2]),
        u = ((b[2] - c[2]) * (x - c[0]) + (c[0] - b[0]) * (z - c[2])) / d,
        v = ((c[2] - a[2]) * (x - c[0]) + (a[0] - c[0]) * (z - c[2])) / d
      return Math.abs(d) < 1e-9 || u < -1e-3 || v < -1e-3 || u + v > 1 + 1e-3
        ? []
        : [u * a[1] + v * b[1] + (1 - u - v) * c[1]]
    })
  const [PAVE, WAY, EDGING, WARM, SAND] = [
    'f0dfbf',
    'f3e6cb',
    'd3bb93',
    C.warm.slice(1).toLowerCase(),
    S.top.slice(1).toLowerCase(),
  ]
  /** Paved, and lying on the ground. */
  const paved = (all, p, what) => {
    const on = over(all, p).filter((y) => Math.abs(y - height(...p)) < 0.05)
    expect(on.length, `${what} at ${String(p)}`).toBeGreaterThan(0)
  }

  it('AD-13: the road, every way and the ramp are paved from end to end, and lie on the ground', () => {
    const road = flats(PAVE),
      way = flats(WAY),
      ramp = flats(WARM)
    for (let i = JOIN - 0.005; i < LAST; i += 0.093)
      for (const s of [-0.8, 0, 0.8]) paved(road, beside(i, s * half(i)), 'the road')
    for (const { id, road: own, rows } of WAYS)
      for (const row of rows.slice(1))
        for (const [n, u] of [
          [0, 0.05],
          [1, 0.9],
          [3, 0.95],
        ]) {
          const p = row[n].map((v, c) => v + (row[n + 1][c] - v) * u)
          paved(own ? road : id === 'ramp' ? ramp : way, p, id)
        }
    // and on past the end of the way to the walk, so that no line shows there
    for (const u of [0.1, 0.5, 0.9]) {
      const i = WALK.i1,
        r = wall(i) + CURB + (rim(i) - wall(i) - CURB) * u
      for (const n of [0.0005, 0, -0.0005]) {
        const p = spot(i + n, r)
        expect(Math.max(...over(way, p)) - height(...p)).toBeGreaterThan(0.015)
      }
    }
  })

  it('TS-50: the edging runs along the road, and is open where a way goes through', () => {
    const edging = flats(EDGING)
    for (const [side, at] of [
      [-1, (i) => 0.08 - half(i)],
      [1, (i) => half(i) - 0.08],
    ]) {
      const mouths = MOUTHS.filter((m) => m.side === side)
      for (let i = JOIN + 0.01; i < LAST; i += 0.031) {
        // it runs out to a point for the last 0.8 beside a mouth
        const near = 0.85 / (reach(i) * 1.3),
          p = beside(i, at(i))
        if (mouths.some((m) => i > m.i0 && i < m.i1))
          expect(over(edging, p), `side ${side} at ${i}`).toEqual([])
        else if (mouths.every((m) => i < m.i0 - near || i > m.i1 + near)) paved(edging, p, 'edging')
      }
    }
  })

  it('each way to a door starts in front of that door, under its doorstep, which nothing covers', () => {
    const steps = flats(WARM),
      way = flats(WAY)
    for (const [id, { u, step }] of Object.entries(DOORS)) {
      const { f } = STALLS[id],
        { line, sides, seen } = WAYS.find((w) => w.id === id),
        [x, v] = within(f, line[0]),
        door = within(f, town.stalls[id].door)
      expect(x).toBeCloseTo(u, 6)
      expect(Math.abs(x - door[0]), id).toBeLessThan(0.25)
      expect(v).toBeLessThan(0.65)
      if (!step) continue
      for (const a of [-0.9, 0, 0.9])
        for (const b of [0.2, 0.9]) {
          const p = f.w(u + a * step[0], step[1] * b),
            top = Math.max(...over(steps, p).filter((y) => y < height(...p) + 0.3))
          expect(top - Math.max(height(...p), ...over(way, p)), id).toBeGreaterThan(0.005)
          expect(top - height(...p), id).toBeLessThan(0.05)
        }
      for (const side of sides)
        for (const p of seen(side)) {
          const [a, b] = within(f, p)
          expect(Math.abs(a - u) > step[0] || b > step[1], id).toBe(true)
        }
    }
  })

  it('AD-13: the Savings Office’s step lies level on its porch, all of it to be seen', () => {
    const steps = flats(WARM),
      { f } = STALLS.savings,
      porch = town.stalls.savings.door
    const [u, v] = within(f, porch)
    const top = [-0.9, 0, 0.9].flatMap((a) =>
      [0.3, 0.5].map((b) =>
        Math.max(...over(steps, f.w(u + a, v - 0.1 + b)).filter((y) => y < height(...porch) + 0.3)),
      ),
    )
    // the porch floor is 0.02 over the ground at its middle
    const floor = height(...f.w(0, 0.6)) + 0.02
    for (const y of top) {
      expect(y).toBeCloseTo(top[0], 4)
      expect(y - floor).toBeGreaterThan(0.005)
      expect(y - floor).toBeLessThan(0.03)
    }
  })

  it('AD-13: the walls have no hole: their stone goes from the ground below to the ground above', () => {
    // every upright piece of the town that stands along a wall, by the place it is at
    for (const [what, f, a, b] of [
      ['the rim', rim, 0.01, WALK.i1 - 0.01],
      ['the wall', wall, WALK.i0 + 0.01, DOWN + TURN - 0.01],
    ]) {
      const bins = new Map()
      town.root.traverse((o) => {
        if (!o.kit || !o.body) return
        const p = o.body.geometry.attributes.position
        for (let n = 0; n < p.count; n += 3) {
          const T = []
          for (let k = 0; k < 3; k++) {
            const [x, y, z] = [p.getX(n + k), p.getY(n + k), p.getZ(n + k)]
            let i = placeAt(x, z)
            while (i < a - 0.2) i += TURN
            const turn = [i, i + TURN, i + 2 * TURN].find(
              (j) => j < b + 0.2 && Math.abs(Math.hypot(x, z) - f(j)) < 0.16,
            )
            if (turn === undefined) break
            T.push([turn, y])
          }
          if (T.length < 3) continue
          const [lo, hi] = [Math.min, Math.max].map((m) => m(...T.map((q) => q[0])))
          if (hi - lo > 0.2) continue
          for (let c = Math.floor(lo * 20); c <= Math.floor(hi * 20); c++)
            bins.set(c, [...(bins.get(c) ?? []), T])
        }
      })
      const there = (i, y) =>
        (bins.get(Math.floor(i * 20)) ?? []).some(([p, q, r]) => {
          const d = (q[1] - r[1]) * (p[0] - r[0]) + (r[0] - q[0]) * (p[1] - r[1]),
            u = ((q[1] - r[1]) * (i - r[0]) + (r[0] - q[0]) * (y - r[1])) / d,
            v = ((r[1] - p[1]) * (i - r[0]) + (p[0] - r[0]) * (y - r[1])) / d
          return Math.abs(d) > 1e-12 && u > -1e-3 && v > -1e-3 && u + v < 1 + 1e-3
        })
      const holes = []
      for (let i = a; i < b; i += 0.0053) {
        const [low, high] = [-0.05, 0.05].map((n) => height(...spot(i, f(i) + n)))
        if (high - low < 0.1) continue
        for (const y of [low + 0.02, (low + high) / 2, high - 0.03])
          if (!there(i, y)) holes.push([i.toFixed(3), y.toFixed(2)].join())
      }
      expect(holes, what).toEqual([])
    }
  })

  it('AD-13: the way across keeps clear of the curb round the glasshouse and of the Seed Bank’s back step', () => {
    const steps = flats(C.stone2.slice(1).toLowerCase())
    for (const p of WAYS.find((w) => w.id === 'across').sides.flat()) {
      const i = placeAt(...p) + 2 * TURN
      if (i > 10.25 && i < 11.8)
        expect(Math.hypot(...p) - wall(i) - CURB, String(p)).toBeGreaterThan(0.15)
      // and of the Seed Bank's back step, which would be a step on it for wheels (TS-43)
      expect(over(steps, p), String(p)).toEqual([])
    }
  })

  it('the cable car hangs over its pit, and the road reaches its platform with hardly a bend', () => {
    const sand = flats(SAND),
      { f, back } = STOP
    for (const u of [-1.75, 0, 1.75])
      for (const v of [back - 0.3, back - 1.3, back - 2.3])
        expect(over(sand, f.w(u, v)), `${u}, ${v}`).toEqual([])
    for (const p of WAYS.find((w) => w.id === 'first').line) {
      const i = placeAt(...p)
      const j = i > 2 ? i - TURN : i
      expect(Math.abs(Math.hypot(...p) - reach(j))).toBeLessThan(0.45)
    }
  })

  it('the way to the walk along the rim ends just where the walk starts, between the wall and the curb', () => {
    const { sides } = WAYS.find((w) => w.id === 'walk'),
      i = WALK.i1
    expect(sides.map((s) => Math.hypot(...s.at(-1))).sort((a, b) => a - b)).toEqual(
      [wall(i) + CURB, rim(i)].map((r) => expect.closeTo(r, 9)),
    )
    for (const p of sides.flat()) expect(height(...p)).toBeCloseTo(0, 1)
  })
})

describe('what is written in it', () => {
  it('AD-10: every name is there, whole, from in front of it and from behind', () => {
    town.root.updateMatrixWorld(true)
    const solid = []
    town.root.traverse((o) => {
      if (o.kit && o.body) {
        o.body.material = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })
        solid.push(o.body)
      }
    })
    const ray = new THREE.Raycaster()
    ray.far = 40
    const names = [
      ...WORLDS.worlds
        .find((w) => w.world === 9)
        .map.towns.find((t) => t.id === 'growth')
        .stalls.map((s) => s.name),
      'Halflife Hollow',
    ]
    for (const name of names)
      expect(
        town.signs.filter((s) => s.text === name),
        name,
      ).toHaveLength(2)
    for (const { text, corners } of town.signs) {
      const [a, b, c, d] = corners.map((p) => new THREE.Vector3(...p))
      const out = b.clone().sub(a).cross(d.clone().sub(a)).normalize()
      // from the side it faces, at the slant that a town is always seen at
      const yaw = Math.atan2(out.x, out.z),
        at = new THREE.Vector3(
          Math.sin(yaw) * Math.cos(PITCH),
          Math.sin(PITCH),
          Math.cos(yaw) * Math.cos(PITCH),
        )
      let clear = 0
      for (const u of [0.02, 0.25, 0.5, 0.75, 0.98])
        for (const v of [0.06, 0.5, 0.94]) {
          const p = a.clone().lerp(b, u).lerp(d.clone().lerp(c, u), v)
          ray.set(p.addScaledVector(at, 0.03), at)
          if (!ray.intersectObjects(solid, false).length) clear++
        }
      expect(clear, text).toBe(15)
    }
  })

  it('TS-52: the usual view sees the front of every stall', () => {
    for (const s of Object.values(town.stalls))
      expect(Math.cos(s.face + Math.PI - YAW), s.name).toBeGreaterThan(0.5)
  })
})

describe('who is in it', () => {
  it('TS-42: nobody here has the name of anyone else in either world', () => {
    const names = [People.CAST, PORT, People9.CAST].map((c) => Object.values(c).map((p) => p.name)),
      here = names.pop()
    expect(new Set(here).size).toBe(here.length)
    expect(here.filter((n) => names.flat().includes(n))).toEqual([])
  })
})

describe('what is hidden in it', () => {
  it('AD-12: four places along the road is always half as far from the middle, and it goes down by the same amount each', () => {
    expect(R0).toBe(32)
    for (let i = START; i < 8; i += 0.3) expect(reach(i + 4)).toBeCloseTo(reach(i) / 2, 10)
    expect([reach(0), reach(4), reach(8)]).toEqual([32, 16, 8])
    for (let i = 0; i < DOWN - 1; i += 0.5)
      expect(level(i + 1) - level(i)).toBeCloseTo(-DROP / DOWN, 10)
    expect(level(DOWN)).toBe(FLOOR)
    // it goes on in the same curve to the glasshouse's door
    const [x, z] = beside(END)
    expect(Math.hypot(x - AT_GLASS[0], z - AT_GLASS[1])).toBeLessThan(2)
  })

  it('AD-12: the dishes have 1, 2, 4, 8 and 16 colonies, none on top of another or over the rim', () => {
    expect(DISHES).toEqual([1, 2, 4, 8, 16])
    for (const n of DISHES) {
      const all = colonies(n, 0.7)
      expect(all).toHaveLength(n)
      all.forEach(([x, y, s], i) => {
        expect(Math.hypot(x, y) + s).toBeLessThan(0.75)
        for (const [u, v, t] of all.slice(i + 1))
          expect(Math.hypot(x - u, y - v)).toBeGreaterThan(s + t)
      })
    }
  })

  it('AD-12: the pond is exactly half covered', () => {
    // its weed ends at a line through the middle of the water, and an oval is the same on both sides of one
    const green = []
    town.root.traverse((o) => {
      if (!o.kit || !o.body) return
      const { position: p, col } = o.body.geometry.attributes
      for (let i = 0; i < p.count; i += 3) {
        const c = new THREE.Color(col.getX(i), col.getY(i), col.getZ(i)).getHexString(
          THREE.LinearSRGBColorSpace,
        )
        if (c === '8fb56a' || c === '4f9fb4')
          green.push([c, ...[0, 1, 2].map((k) => [p.getX(i + k), p.getZ(i + k)])])
      }
    })
    const [x, z] = beside(POND.i, POND.dr),
      area = (color) =>
        green
          .filter(
            ([c, ...t]) =>
              c === color && t.every(([u, v]) => Math.hypot(u - x, v - z) < POND.a + 0.1),
          )
          .reduce(
            (s, [, a, b, c]) =>
              s + Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1])) / 2,
            0,
          )
    expect(area('8fb56a') / area('4f9fb4')).toBeCloseTo(0.5, 2)
  })

  it('AD-12: the seed beds have 1, 2, 4 and 8 sprouts, in that order along the road', () => {
    expect(BEDS).toEqual([1, 2, 4, 8])
    const at = BEDS.map((_, n) => placeAt(...bedAt(n)))
    expect(at).toEqual([...at].sort((a, b) => a - b))
  })

  it('AD-12: the frets are where a real neck has them, and the twelfth is halfway along the string', () => {
    expect(fret(0)).toBe(0)
    expect(fret(12)).toBeCloseTo(STRING / 2, 12)
    for (let n = 1; n < FRETS; n++)
      expect((STRING - fret(n + 1)) / (STRING - fret(n))).toBeCloseTo(2 ** (-1 / 12), 12)
  })

  it('AD-12: on the Rumor Mill one row adds and the other doubles; the vine doubles from post to post', () => {
    FLYERS.slice(1).forEach((n, i) => expect(n - FLYERS[i]).toBe(1))
    SHARES.slice(1).forEach((n, i) => expect(n / SHARES[i]).toBe(2))
    for (let i = 0; i < VINE.doublings; i++)
      expect(vine((i + 1) / VINE.doublings) / vine(i / VINE.doublings)).toBeCloseTo(2, 12)
    expect(vine(1)).toBe(VINE.top)
  })

  it('AD-12: the rule beside the vine is marked from the soil, so it reads 1, 2, 4, 8 and 16 at the posts', () => {
    expect([1, 2, 4, 8, 16].map(mark)).toEqual(
      [0, 1, 2, 3, 4].map((i) => expect.closeTo(SOIL + vine(i / VINE.doublings), 10)),
    )
  })

  it('AD-12: each line of Fine Print’s bill is shorter than the one before, and closer to it, by one and the same share', () => {
    const lines = billLines(),
      share = lines[1][1] / lines[0][1]
    expect(lines.length).toBeGreaterThan(20)
    expect(share).toBeLessThan(0.96)
    lines.slice(1).forEach(([y, long], i) => {
      expect(long / lines[i][1]).toBeCloseTo(share, 10)
      if (i) expect((lines[i][0] - y) / (lines[i - 1][0] - lines[i][0])).toBeCloseTo(share, 10)
    })
  })

  it('AD-12: each plant of the round bed is turned about 137.5 degrees from the one before', () => {
    expect((FLOWERS.turn * 180) / Math.PI).toBeCloseTo(137.508, 3)
    expect(GOLDEN).toBe(FLOWERS.turn)
    expect(FLOWERS.n).toBeGreaterThan(100)
  })

  it('the channel comes in over the rim and drops into its basin by the road', () => {
    const [x, z] = beside(BASIN.i, BASIN.dr)
    expect(Math.hypot(x - CHANNEL.to[0], z - CHANNEL.to[2])).toBeLessThan(3)
    expect(CHANNEL.to[1]).toBeGreaterThan(height(x, z) + 2)
    expect(CHANNEL.from[1]).toBeGreaterThan(CHANNEL.to[1])
    // the basin is straight ahead of the channel, and so the water falls the way it was going
    const [u, v] = [CHANNEL.to[0] - CHANNEL.from[0], CHANNEL.to[2] - CHANNEL.from[2]],
      l = Math.hypot(u, v),
      [dx, dz] = [x - CHANNEL.to[0], z - CHANNEL.to[2]]
    expect(Math.abs(dx * v - dz * u) / l).toBeLessThan(0.02)
    expect((dx * u + dz * v) / l).toBeGreaterThan(1.8)
    // that is the way it falls: level at the lip and as wide as it ran, down into the middle of the basin
    const fall = pour(WATERFALL)
    const [a, b, end] = [fall(-1, 0), fall(1, 0), fall(0, 1)]
    expect((WATERFALL.way[0] * u + WATERFALL.way[1] * v) / l).toBeCloseTo(1, 6)
    expect(Math.hypot(a[0] - b[0], a[2] - b[2])).toBeCloseTo(0.75, 6)
    expect(Math.abs((b[0] - a[0]) * u + (b[2] - a[2]) * v) / l).toBeLessThan(1e-6)
    expect(a[1]).toBeCloseTo(CHANNEL.to[1] + 0.05, 6)
    expect((fall(0, 0)[1] - fall(0, 0.02)[1]) / (0.02 * WATERFALL.out)).toBeLessThan(0.05)
    expect(Math.hypot(end[0] - x, end[2] - z)).toBeLessThan(0.02)
    expect(TERRACE.y).toBeGreaterThan(level(3))
  })
})

it('TG-16: is less to draw than Octus Valley', () => {
  let [triangles, calls] = [0, 0]
  for (const root of [town.root, country.root])
    root.traverse((o) => {
      if (!o.isMesh) return
      calls++
      triangles += (o.geometry.index?.count ?? o.geometry.getAttribute('position').count) / 3
    })
  expect(triangles).toBeLessThan(300_000)
  expect(calls).toBeLessThan(230)
})
