// specs/design/world-09/places.md §1, §2, and specs/towns-and-stalls.md TS-23, TS-24, TS-43, TS-55: World 9's map at work, with no
// picture drawn. The cable cars go between any two stops, through nothing, and AST-3R is on its wheels all the way.
import * as THREE from 'three'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { WORLDS, findWorld } from '../../src/data/worlds.ts'
import * as land from '../../src/places/world-09/map-land.js'
import * as roads from '../../src/places/world-09/map-roads.js'
import * as line from '../../src/places/world-09/map-line.js'
import { DRIFTS, WORKS } from '../../src/places/world-09/map-scenery.js'
import { blob } from '../../src/places/world-09/land.js'
import { pour } from '../../src/places/world-09/look.js'
import { HOME, TOWNS, floorAt, makeWorld9Map } from '../../src/places/world-09/map.js'

let drawn
vi.mock('three', async (real) => ({
  ...(await real()),
  WebGLRenderer: class {
    shadowMap = {}
    capabilities = { maxTextureSize: 1024 }
    info = {}
    setClearColor() {}
    setPixelRatio() {}
    setSize() {}
    render(scene) {
      drawn = scene
    }
    dispose() {}
    forceContextLoss() {}
  },
}))

vi.setConfig({ testTimeout: 30_000 }) // each opens the whole map, some of them many times

const SPOTS = Object.keys(land.STOPS)
const TALL = 1.63 * 0.78 // AST-3R, at the map's size
let frames, clock, map, picked
/** Goes on for so many seconds, calling f after each picture. */
const run = async (seconds, f) => {
  for (let i = 0; i < seconds * 25; i++) {
    clock += 40
    const now = frames
    frames = []
    for (const g of now) g(clock)
    f?.()
    for (let k = 0; k < 6; k++) await Promise.resolve()
  }
}
const open = async (spot, calm = false) => {
  picked = []
  map = makeWorld9Map(document.getElementById('host'), {
    calm,
    spot,
    onPick: (town, again) => picked.push([town?.id ?? null, !!again]),
  })
  await run(0.2)
}
const size = (w, h) => {
  vi.stubGlobal('innerWidth', w)
  vi.stubGlobal('innerHeight', h)
}

beforeEach(() => {
  document.body.innerHTML = '<div id="host"></div>'
  frames = []
  clock = 0
  vi.stubGlobal('requestAnimationFrame', (f) => frames.push(f))
  const pen = new Proxy({}, { get: () => () => undefined, set: () => true })
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(pen)
})
afterEach(() => {
  map?.dispose()
  map = null
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

it('has the five towns of the world data, by their ids, with their own names and subjects', () => {
  const towns = findWorld(WORLDS, 9).map.towns
  expect(TOWNS.map((t) => t.id).sort()).toEqual(towns.map((t) => t.id).sort())
  for (const t of TOWNS) {
    const { name, subject } = towns.find((o) => o.id === t.id)
    expect([t.name, t.line]).toEqual([name, subject])
  }
  expect(TOWNS.filter((t) => t.built).map((t) => t.id)).toEqual(['growth'])
  expect(SPOTS.sort()).toEqual(['spaceport', ...towns.map((t) => t.id)].sort())
})

/** Whether a place is on a stop's platform. */
const onDeck = ([x, z]) => Object.values(land.DECKS).some((line) => land.inside(line, x, z))

describe('the stops', () => {
  const gap = (car, s) => {
    // from the car's side to the platform's edge, and how far their floors are apart
    const [dx, dz] = [car.x - s.at[0], car.z - s.at[1]]
    return [
      land.DECK.from - land.CAR.v - (dx * s.out[0] + dz * s.out[1]),
      car.y - land.CAR.hang - s.level,
    ]
  }
  const cars = [
    ...line.ROUND.map((id) => [id, line.RING.at(line.RING_STOPS[id])]),
    ['data', line.SPUR.at(line.SPUR_STOPS.data)],
  ]

  it.each(cars)('at %s a car stands level with the platform, close beside it', (id, car) => {
    const [far, step] = gap(car, land.STOPS[id])
    expect(far).toBeGreaterThan(0.03)
    expect(far).toBeLessThan(0.15)
    expect(Math.abs(step)).toBeLessThan(0.02)
  })

  it('has the other rope’s car level with the same platform at the spaceport', () => {
    const car = line.SPUR.at(line.SPUR_STOPS.spaceport)
    expect(Math.abs(car.y - land.CAR.hang - land.STOPS.spaceport.level)).toBeLessThan(0.02)
    const [x, z] = land.atStop(land.STOPS.spaceport, land.STOPS.spaceport.ends[0], land.DECK.wait)
    const off = Math.abs((x - car.x) * Math.cos(car.yaw) - (z - car.z) * Math.sin(car.yaw))
    expect(off - land.CAR.v).toBeGreaterThan(0.03)
    expect(off - land.CAR.v).toBeLessThan(0.15)
  })

  it('TS-43: every way up is a ramp of 1 in 12 or less', () => {
    const lines = [
      // as the roads on the plain come up to the platforms
      ...Object.values(roads.WAYS).map((r) => r.points.map((p) => [...p, roads.rise(p)])),
      ...Object.values(roads.RAMPS).map((r) => [...r.up, ...r.on]),
      Array.from({ length: 160 }, (_, i) => {
        const at = land.HOLLOW.from + ((land.HOLLOW.to - land.HOLLOW.from) * i) / 159
        return [...land.along.at(at, land.along.far(at)), land.along.y(at)]
      }),
    ]
    for (const l of lines)
      for (let i = 1; i < l.length; i++) {
        const run = Math.hypot(l[i][0] - l[i - 1][0], l[i][1] - l[i - 1][1])
        // a road's last points are under the platform that it has come to
        if (run > 1e-6 && ![l[i], l[i - 1]].some(onDeck))
          expect(Math.abs(l[i][2] - l[i - 1][2]) / run).toBeLessThanOrEqual(1 / 12 + 1e-6)
      }
    // each begins on a road, and those up a town's rock end on top of it
    const near = (p) =>
      Math.min(...roads.ROADS.flat().map((q) => Math.hypot(q[0] - p[0], q[1] - p[1])))
    for (const [id, { up }] of Object.entries(roads.RAMPS)) {
      expect(up[0][2]).toBe(0)
      expect(Math.abs(up.at(-1)[2] - land.ROCKS[id].y)).toBeLessThan(0.08)
      expect(near(up[0])).toBeLessThan(0.3)
    }
    expect(near([land.LIFT.x, land.LIFT.z])).toBeLessThan(0.8) // Outlier Butte has a lift
  })

  it('has a road that AST-3R fits on under the ropes and through the channels, from every stop to every other', () => {
    const cars = [line.RING, line.SPUR].flatMap((l) =>
      Array.from({ length: 700 }, (_, i) => l.at((i / 700) * l.length)),
    )
    for (const road of [...roads.ROADS, ...Object.values(roads.RAMPS).map((r) => r.up)])
      for (const [x, z, y = 0] of road) {
        for (const p of cars)
          if (Math.hypot(p.x - x, p.z - z) < 1)
            expect(p.y - land.CAR.hang - land.CAR.under - y - TALL).toBeGreaterThan(0.1)
        for (const { runs } of Object.values(land.CHANNELS))
          for (const [a, b, { bay, gap = [] }] of runs) {
            const [u, v] = [b[0] - a[0], b[2] - a[2]],
              l = Math.hypot(u, v),
              n = Math.round(l / bay),
              t = ((x - a[0]) * u + (z - a[2]) * v) / (l * l)
            if (t < 0 || t > 1 || Math.abs((x - a[0]) * v - (z - a[2]) * u) / l > 0.2) continue
            // through the middle of a bay, and under its crown where the bay is whole
            expect(Math.abs((t * n) % 1) - 0.5).toBeLessThan(0.25)
            expect(l / n - 0.3).toBeGreaterThan(0.86)
            if (!gap.includes(Math.floor(t * n)))
              expect(a[1] + (b[1] - a[1]) * t - 0.28).toBeGreaterThan(TALL)
          }
      }
    // all one network
    const all = [...roads.ROADS, ...Object.values(roads.RAMPS).map((r) => r.up)]
    const met = new Set([0])
    for (let grew = true; grew;) {
      grew = false
      all.forEach((r, i) => {
        if (met.has(i)) return
        const meets = [...met].some((j) =>
          all[j].some((p) => r.some((q) => Math.hypot(p[0] - q[0], p[1] - q[1]) < 0.5)),
        )
        // the spaceport's floor joins the roads that end on it
        const port = (l) =>
          l.some((p) => Math.hypot(p[0] - land.PORT.x, p[1] - land.PORT.z) < land.PORT.r)
        if (meets || (port(r) && [...met].some((j) => port(all[j])))) {
          met.add(i)
          grew = true
        }
      })
    }
    expect(met.size).toBe(all.length)
  })
})

describe('TS-56: the roads', () => {
  const all = [...Object.entries(roads.WAYS), ...Object.entries(roads.RAMPS)]
  const near = (line, [x, z]) => Math.min(...line.map((p) => Math.hypot(p[0] - x, p[1] - z)))
  /** How far it turns at each point of a line, in degrees. */
  const turns = (line) =>
    line.slice(2).map((c, i) => {
      const [a, b] = [line[i], line[i + 1]]
      const t = Math.atan2(c[1] - b[1], c[0] - b[0]) - Math.atan2(b[1] - a[1], b[0] - a[0])
      return Math.abs((Math.atan2(Math.sin(t), Math.cos(t)) * 180) / Math.PI)
    })

  it.each(all)('%s is one smooth curve, and so are both its sides', (_, way) => {
    for (const line of [way.points, ...way.pave, ...way.edge])
      expect(Math.max(...turns(line))).toBeLessThan(19)
  })

  it('go on over the top of a rock in the same curve, and so do their sides', () => {
    for (const { up, on, top, pave, edge } of Object.values(roads.RAMPS))
      for (const line of [
        [...up, ...on.slice(1)],
        ...[0, 1].flatMap((n) => [
          [...pave[n], ...top.pave[n].slice(1)],
          [...edge[n], ...top.edge[n].slice(1)],
        ]),
      ])
        expect(Math.max(...turns(line))).toBeLessThan(19)
  })

  it('each end comes to something: another road, a floor, a way up, the lift or the Hollow’s own road', () => {
    const { walk, round, south, falls, fountain, down, lift } = roads.WAYS
    const floor = ([x, z], { x: a, z: b, r }) => Math.hypot(x - a, z - b) < r
    const { spaceport, west, east, quadratics, equations, functions } = roads.JOINS
    for (const [end, at] of [
      [walk.points.at(-1), spaceport.end],
      [round.points.at(-1), east.end],
      [south.points[0], west.end],
      [falls.points.at(-1), quadratics.end],
      [roads.RAMPS.equations.top.points.at(-1), equations.end],
      [roads.RAMPS.functions.top.points.at(-1), functions.end],
      [down.points.at(-1), land.along.at(-0.5, land.along.far(-0.5))],
    ])
      expect(Math.hypot(end[0] - at[0], end[1] - at[1])).toBeLessThan(1e-6)
    for (const p of [walk.points[0], round.points[0], lift.points[0]])
      expect(floor(p, land.PORT)).toBe(true)
    expect(floor(fountain.points.at(-1), roads.COURT)).toBe(true)
    for (const [p, on] of [
      [south.points.at(-1), walk],
      [falls.points[0], round],
      [fountain.points[0], round],
      [down.points[0], south],
      [roads.RAMPS.equations.up[0], round],
      [roads.RAMPS.functions.up[0], round],
    ])
      expect(near(on.points, p)).toBeLessThan(1e-6)
    expect(Math.abs(lift.points.at(-1)[0] - land.LIFT.x)).toBeLessThan(0.54)
    expect(Math.abs(lift.points.at(-1)[1] - land.LIFT.z) + roads.ROAD).toBeLessThan(0.63)
  })

  it('open out where they meet: each side turns along the other’s edge, and nothing crosses the way', () => {
    const tops = Object.entries(roads.RAMPS).map(([id, r]) => [`${id} on top`, r.top])
    const meets = [...all, ...tops].flatMap(([id, way]) => way.mouths.map((m) => [id, way, m]))
    // three at the spaceport's floor, one at the court, six between two roads and one at each end of a platform with a road
    expect(meets).toHaveLength(2 * (3 + 1 + 6 + Object.keys(roads.JOINS).length))
    for (const [id, way, m] of meets) {
      expect(Math.max(...turns(m.pave)), id).toBeLessThan(28)
      // it begins on the side of its own road
      expect(near(way.pave[0].concat(way.pave[1]), m.pave[0]), id).toBeLessThan(0.1)
      // and ends on the edge of the other, or of the floor
      const others = all.filter(([o]) => o !== id).flatMap(([, w]) => w.pave.flat())
      const onFloor = Math.abs(
        Math.hypot(m.pave.at(-1)[0] - land.PORT.x, (m.pave.at(-1)[1] - land.PORT.z) / 0.92) -
          land.PORT.r,
      )
      const onCourt = Math.abs(
        Math.hypot(m.pave.at(-1)[0] - roads.COURT.x, m.pave.at(-1)[1] - roads.COURT.z) - 1,
      )
      const onEnd = Math.min(...Object.values(roads.JOINS).map((j) => near(j.edge, m.pave.at(-1))))
      expect(Math.min(near(others, m.pave.at(-1)), onFloor, onCourt, onEnd), id).toBeLessThan(0.1)
      // the edging is as wide round the corner as anywhere
      m.pave.forEach((p, i) =>
        expect(Math.hypot(p[0] - m.edge[i][0], p[1] - m.edge[i][1])).toBeCloseTo(roads.EDGING, 6),
      )
    }
    // the ways up begin past where they open out
    for (const { begin } of Object.values(roads.RAMPS)) expect(begin).toBeGreaterThan(0.75)
  })

  it('go round the lake and past every mast, pier and heap of stones', () => {
    const { atStop, STOPS, CHANNELS } = land
    const feet = [
      ...line.masts.map((m) => [m.x + m.way[1] * m.side * 0.95, m.z - m.way[0] * m.side * 0.95]),
      ...['spaceport', 'growth', 'quadratics'].map((id) => atStop(STOPS[id], 0, -0.98)),
      ...['equations', 'functions', 'data'].map((id) => atStop(STOPS[id], 0, land.DECK.to + 0.3)),
      // where bays are missing: the scaffolding and the stones beside it
      ...WORKS.flatMap(([x, z, turn]) =>
        [0, 0.4, 0.8, 1.25, 1.65].map((u) => [
          x + u * Math.cos(turn) + 0.27 * Math.sin(turn),
          z - u * Math.sin(turn) + 0.27 * Math.cos(turn),
        ]),
      ),
      ...Object.values(CHANNELS).flatMap(({ runs }) =>
        runs.flatMap(([a, b, { bay }]) => {
          const n = Math.round(Math.hypot(b[0] - a[0], b[2] - a[2]) / bay)
          return Array.from({ length: n + 1 }, (_, i) => [
            a[0] + ((b[0] - a[0]) * i) / n,
            a[2] + ((b[2] - a[2]) * i) / n,
          ])
        }),
      ),
    ]
    for (const [id, way] of all) {
      for (const p of [...way.points, ...(way.top?.points ?? [])])
        for (const f of feet)
          expect(Math.hypot(p[0] - f[0], p[1] - f[1]), `${id} at ${f}`).toBeGreaterThan(
            roads.ROAD + 0.2,
          )
      for (const p of way.edge.flat()) expect(land.inLake(...p), id).toBeGreaterThan(1.02)
    }
  })

  /** The highest flat thing at a place, among all that is drawn there and lower than `under`: how high it is, and its color. */
  const found = ([x, z], under) => {
    let [top, color] = [-9, null]
    for (const { kit, body } of drawn.children) {
      const g = kit && body?.geometry
      if (!g) continue
      const [p, c] = [g.attributes.position.array, g.attributes.col.array]
      for (let i = 0; i < p.length; i += 9) {
        const [a, b, d] = [0, 3, 6].map((n) => [p[i + n], p[i + n + 2]])
        const area = (q, r, s) => (r[0] - q[0]) * (s[1] - q[1]) - (r[1] - q[1]) * (s[0] - q[0])
        const all = area(a, b, d)
        if (!(all < 0)) continue // it faces down, or is upright
        const [u, v, w] = [area([x, z], b, d), area(a, [x, z], d), area(a, b, [x, z])]
        if (u > 0 || v > 0 || w > 0) continue
        const y = (p[i + 1] * u + p[i + 4] * v + p[i + 7] * w) / all
        if (y > top && y < under) [top, color] = [y, [c[i], c[i + 1], c[i + 2]]]
      }
    }
    return [top, color]
  }
  const seen = (place, under = 0.06) => found(place, under)[1]

  it('are drawn as they are laid: paving in every corner, edging beside it, and no sand over either', async () => {
    await open('spaceport')
    drawn.updateMatrixWorld(true)
    const paving = seen(roads.WAYS.round.points[60])
    const mid = roads.WAYS.round
    const edging = seen([0, 1].map((i) => (mid.pave[0][60][i] + mid.edge[0][60][i]) / 2))
    expect(paving).not.toEqual(edging)
    for (const [id, way] of all)
      for (const m of way.mouths) {
        // the ways that begin on a round floor run in under it
        const [p, q, e] = [m.base[6], m.pave[6], m.edge[6]]
        const at = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t)
        const top = (c) => seen(c, 0.016 + roads.rise(c))
        expect(top(at(p, q, 0.6)), `${id} paving`).toEqual(paving)
        expect(top(at(q, e, 0.5)), `${id} edging`).toEqual(edging)
      }
    // on into the Hollow, where its own road goes down
    for (let i = -0.45; i < 0.6; i += 0.03)
      expect(seen(land.along.at(i, land.along.far(i))), `place ${i}`).toEqual(paving)
  })

  it('run onto the platforms: level with them at the edge, as wide as they open out, with no line across', async () => {
    await open('spaceport')
    drawn.updateMatrixWorld(true)
    const paving = seen(roads.WAYS.round.points[60])
    const lines = []
    drawn.traverse((o) => {
      const { position: p, other: q, part } = o.geometry?.attributes ?? {}
      if (!q || part) return
      for (let i = 0; i < p.count; i++)
        lines.push([p, q].map((a) => [a.getX(i), a.getZ(i), a.getY(i)]))
    })
    expect(lines.length).toBeGreaterThan(1000)
    const side = ([a, b], [c, d], [x, z]) => Math.sign((c - a) * (z - b) - (d - b) * (x - a))
    const cross = (a, b, c, d) => side(a, b, c) !== side(a, b, d) && side(c, d, a) !== side(c, d, b)
    for (const [name, { id, p, d, level }] of Object.entries(roads.JOINS)) {
      const at = (far, off) => [p[0] + d[0] * far - d[1] * off, p[1] + d[1] * far + d[0] * off]
      for (const off of [-0.3, -0.15, 0, 0.15, 0.3]) {
        const [road, c] = found(at(0.02, off), level + 0.03)
        const [deck, stone] = found(at(-0.05, off), level + 0.005)
        expect(c, `${name} at ${off}`).toEqual(paving)
        expect(stone, `${name} at ${off}`).not.toEqual(paving)
        expect(deck).toBeCloseTo(level, 6)
        expect(Math.abs(road - deck), `${name} at ${off}`).toBeLessThan(0.005)
      }
      for (const off of [-0.3, 0, 0.3]) {
        const [a, b] = [at(0.15, off), at(-0.12, off)]
        const over = lines.filter(
          ([m, n]) => m[2] > level - 0.03 && m[2] < level + 0.1 && cross(a, b, m, n),
        )
        expect(over, name).toEqual([])
      }
      // and AST-3R rolls from one onto the other without a step
      const ramp = roads.RAMPS[id]
      const way = ramp
        ? [...ramp.up, ...ramp.on]
        : Object.values(roads.WAYS).find((w) =>
            [w.points[0], w.points.at(-1)].some((q) => Math.hypot(q[0] - p[0], q[1] - p[1]) < 0.2),
          ).points
      const last = way.filter((q) => Math.hypot(q[0] - p[0], q[1] - p[1]) < 1.5)
      expect(last.length).toBeGreaterThan(8)
      last.slice(1).forEach((q, i) => {
        const run = Math.hypot(q[0] - last[i][0], q[1] - last[i][1])
        const step = Math.abs(floorAt(q[0], q[1]) - floorAt(last[i][0], last[i][1]))
        expect(step, `${name} at ${q}`).toBeLessThan(run / 12 + 0.006)
      })
      // nothing that lies under the platform shows through it, between its rail and its bench
      const s = land.STOPS[id]
      const inner = [
        [s.ends[0] + 0.02, land.DECK.from + 0.15],
        [s.ends[1] - 0.02, land.DECK.from + 0.15],
        [s.ends[1] - 0.02, land.DECK.to - 0.28],
        [s.ends[0] + 0.02, land.DECK.to - 0.28],
      ].map(([u, v]) => land.atStop(s, u, v))
      const through = lines
        .flat()
        .filter(([x, z, y]) => y > level - 0.05 && y < level + 0.003 && land.inside(inner, x, z))
      expect(through, name).toEqual([])
    }
  })

  it('lie clear of the rock’s layers as they come up to its top, on a bank that goes back to it', async () => {
    await open('spaceport')
    drawn.updateMatrixWorld(true)
    const paving = seen(roads.WAYS.round.points[60])
    for (const [id, { up, on, bank }] of Object.entries(roads.RAMPS)) {
      const { y, line } = land.ROCKS[id]
      const end = roads.JOINS[id].p
      const way = [...up.filter((p) => p[2] > y - 0.25), ...on.slice(1)].filter(
        (p) => Math.hypot(p[0] - end[0], p[1] - end[1]) > 0.4,
      )
      expect(way.length).toBeGreaterThan(20)
      way.slice(1).forEach((p, i) => {
        const [dx, dz] = [p[0] - way[i][0], p[1] - way[i][1]]
        const l = Math.hypot(dx, dz)
        for (const off of [-0.2, 0, 0.2])
          expect(
            seen([p[0] - (dz / l) * off, p[1] + (dx / l) * off], p[2] + 0.1),
            `${id} at ${p}, ${off}`,
          ).toEqual(paving)
      })
      expect(land.inside(line, ...bank[0])).toBe(false)
      expect(land.inside(line, ...bank.at(-1))).toBe(true)
      // in one piece
      bank
        .slice(1)
        .forEach((p, i) =>
          expect(Math.hypot(p[0] - bank[i][0], p[1] - bank[i][1])).toBeLessThan(0.35),
        )
    }
  })

  it('have a platform at every stop that lies clear of the cars, and at Outlier Butte reaches the lift’s door', () => {
    for (const [id, s] of Object.entries(land.STOPS)) {
      expect(onDeck(HOME[id])).toBe(true)
      expect(land.inside(land.DECKS[id], ...s.at)).toBe(false)
      expect(s.level).toBeGreaterThan(land.ground(...HOME[id]))
      expect(s.level - Math.max(land.PLAIN, land.ground(...HOME[id]))).toBeLessThan(0.1)
    }
    const near = land.DECKS.data.filter(([x]) => Math.abs(x - (land.LIFT.x - 0.46)) < 0.03)
    const z = near.map((p) => p[1])
    expect(Math.min(...z)).toBeLessThan(land.LIFT.z - 0.35)
    expect(Math.max(...z)).toBeGreaterThan(land.LIFT.z + 0.35)
  })

  it('leave the Hollow’s small basin its own ground, and its water is one with the channel’s', async () => {
    await open('spaceport')
    drawn.updateMatrixWorld(true)
    const { from, way, out } = land.SPILLS[2]
    const [x, z] = [from[0] + way[0] * out, from[2] + way[1] * out]
    for (let i = 1.5; i < 3.5; i += 0.02) {
      const [u, v] = land.along.at(i, land.along.far(i))
      expect(Math.hypot(u - x, v - z)).toBeGreaterThan(roads.ROAD + roads.EDGING + 0.26)
    }
    // from the middle of the channel at its bend out along the arm, there is water all the way
    const [bend] = land.CHANNELS.growth.runs[1]
    const [arm, end] = land.CHANNELS.growth.runs[2]
    const water = seen([(arm[0] + end[0]) / 2, (arm[2] + end[2]) / 2], 3)
    for (let t = 0; t < 1; t += 0.04)
      for (const side of [-0.09, 0, 0.09])
        expect(
          seen(
            [
              bend[0] + (arm[0] + way[0] * 0.2 - bend[0]) * t - way[1] * side,
              bend[2] + (arm[2] + way[1] * 0.2 - bend[2]) * t + way[0] * side,
            ],
            3,
          ),
          `${t}, ${side}`,
        ).toEqual(water)
  })

  it('nor does any sand lie over the Hollow', () => {
    for (const [x, z, a, b, , seed] of DRIFTS)
      for (const p of blob(x, z, a, b, seed, 40, 0.16))
        expect(
          Math.hypot(p[0] - land.HOLLOW.x, (p[1] - land.HOLLOW.z) / land.HOLLOW.squash),
          `${x}, ${z}`,
        ).toBeGreaterThan(5.42)
  })
})

it('water leaves a channel’s end the way it was going, as wide as it ran', () => {
  const runs = Object.values(land.CHANNELS).flatMap(({ runs, wet }) => (wet ? runs : []))
  for (const s of land.SPILLS) {
    const run = runs.find(([, b]) => Math.hypot(b[0] - s.from[0], b[2] - s.from[2]) < 1e-9)
    const [[x, , z], b] = run
    const l = Math.hypot(b[0] - x, b[2] - z)
    expect((s.way[0] * (b[0] - x) + s.way[1] * (b[2] - z)) / l).toBeCloseTo(1, 6)
    const [p, q, end] = [pour(s)(-1, 0), pour(s)(1, 0), pour(s)(0, 1)]
    expect(Math.hypot(p[0] - q[0], p[2] - q[2])).toBeCloseTo(land.CHANNEL - 0.2, 6)
    expect(p[1]).toBeCloseTo(b[1] + 0.05, 6)
    expect(end[1]).toBeLessThan(p[1] - 1)
  }
  // two of them into the lake, and one into the Hollow
  const down = land.SPILLS.map((s) => pour(s)(0, 1))
  expect(down.filter(([x, , z]) => land.inLake(x, z) < 0.83)).toHaveLength(2)
  expect(down.filter(([x, , z]) => land.ground(x, z) < -0.5)).toHaveLength(3)
})

describe('the cable cars', () => {
  it('go through no land, mast, building or tree, and neither does AST-3R as it gets in', async () => {
    await open('spaceport')
    drawn.updateMatrixWorld(true)
    // every colored face that stands still, by the square it lies over
    const squares = new Map()
    for (const group of drawn.children) {
      const at = group.kit && group.body?.geometry.attributes.position.array
      if (!at) continue
      for (let i = 0; i < at.length; i += 9) {
        const t = [0, 3, 6].map((k) => new THREE.Vector3(at[i + k], at[i + k + 1], at[i + k + 2]))
        const [x, z] = [t.map((v) => v.x), t.map((v) => v.z)]
        if (Math.max(...x) - Math.min(...x) > 40) continue // the plain, which is lower than any car
        for (let a = Math.floor(Math.min(...x)); a <= Math.max(...x); a++)
          for (let b = Math.floor(Math.min(...z)); b <= Math.max(...z); b++) {
            const k = `${a},${b}`
            if (!squares.has(k)) squares.set(k, [])
            squares.get(k).push(t)
          }
      }
    }
    const touches = (x, y, z, yaw, box) => {
      const back = new THREE.Matrix4().makeRotationY(yaw).setPosition(x, y, z).invert()
      for (let a = Math.floor(x) - 1; a <= Math.floor(x) + 1; a++)
        for (let b = Math.floor(z) - 1; b <= Math.floor(z) + 1; b++)
          for (const t of squares.get(`${a},${b}`) ?? [])
            if (
              box.intersectsTriangle(
                new THREE.Triangle(...t.map((v) => v.clone().applyMatrix4(back))),
              )
            )
              return true
      return false
    }
    const { u, v, hang, high, under } = land.CAR
    const car = new THREE.Box3(
      new THREE.Vector3(-v, -hang - under, -u),
      new THREE.Vector3(v, high + 0.09 - hang, u),
    )
    for (const [l, from, to] of [
      [line.RING, 0, line.RING.length],
      [line.SPUR, line.SPUR_STOPS.spaceport, line.SPUR_STOPS.data],
    ])
      for (let s = from; s < to; s += 0.04) {
        const p = l.at(s)
        expect(touches(p.x, p.y, p.z, p.yaw, car), `at ${p.x.toFixed(1)}, ${p.z.toFixed(1)}`).toBe(
          false,
        )
      }
    const body = new THREE.Box3(
      new THREE.Vector3(-0.42, 0.06, -0.4),
      new THREE.Vector3(0.42, TALL, 0.4),
    )
    for (const [id, s] of Object.entries(land.STOPS))
      for (let k = 0; k <= 1; k += 0.1) {
        const [x, z] = land.atStop(s, 0, land.DECK.wait * (1 - k))
        expect(touches(x, s.level, z, Math.atan2(...s.way), body), id).toBe(false)
      }
  })

  it('never meet each other', () => {
    const at = (l, s) => l.at(s)
    for (let s = 0; s < line.RING.length; s += 0.5) {
      const ring = line.CARS.map((c) => at(line.RING, s + c))
      ring.forEach((p, i) => {
        for (const q of ring.slice(i + 1))
          expect(Math.hypot(p.x - q.x, p.z - q.z)).toBeGreaterThan(1.6)
      })
    }
    // the other rope's car passes only the one that waits for it at the spaceport
    const ring = line.CARS.map((c) => at(line.RING, line.RING_STOPS.spaceport + c))
    for (let s = line.SPUR_STOPS.spaceport; s < line.SPUR_STOPS.data; s += 0.1) {
      const p = at(line.SPUR, s)
      for (const q of ring) expect(Math.hypot(p.x - q.x, p.z - q.z)).toBeGreaterThan(1.5)
    }
  })

  it('balance over the lake: as one goes down, another comes up', () => {
    const [a, b] = line.LAKE_SPAN
    const half = (b - a) / 2
    for (let k = 0.12; k < 0.9; k += 0.04) {
      const slope = (s) => line.RING.at(s + 0.05).y - line.RING.at(s - 0.05).y
      expect(slope(a + half * k)).toBeLessThan(0)
      expect(slope(a + half * (k + 1))).toBeGreaterThan(0)
    }
    expect(line.CARS[1]).toBeCloseTo(half, 6)
    // and that is over water
    const mid = line.RING.at(a + half)
    expect(land.inLake(mid.x, mid.z)).toBeLessThan(0.8)
  })
})

describe('the ride between any two stops', () => {
  const rides = SPOTS.flatMap((a) => SPOTS.filter((b) => b !== a).map((b) => [a, b]))
  it.each(rides)('from %s to %s', async (from, to) => {
    await open(from)
    const { S } = map
    expect(map.where).toBe(from)
    expect([S.hx, S.hz]).toEqual(HOME[from])
    const waits = () => {
      // a car is at the stop where AST-3R is
      const p = S.where === 'data' ? line.SPUR.at(S.spur) : line.RING.at(S.ring)
      const { at } = land.STOPS[S.where]
      expect(Math.hypot(p.x - at[0], p.z - at[1])).toBeLessThan(0.02)
    }
    waits()
    let done = false
    let last = [S.hx, S.hz, S.hy]
    let rode = 0
    void map.ride(to).then(() => (done = true))
    await run(20, () => {
      const [x, z, y] = [S.hx, S.hz, S.hy]
      // never lifted, dropped or thrown from one place to another
      expect(Math.hypot(x - last[0], z - last[1])).toBeLessThan(0.4)
      expect(Math.abs(y - last[2])).toBeLessThan(0.26)
      last = [x, z, y]
      if (S.on === 'car') {
        const p = (S.leg === 'spur' ? line.SPUR : line.RING).at(S[S.leg])
        expect(Math.hypot(x - p.x, z - p.z)).toBeLessThan(0.24) // it swings, and AST-3R with it
        expect(Math.abs(y - (p.y - land.CAR.hang))).toBeLessThan(0.04)
        rode++
      } else expect(Math.abs(y - floorAt(x, z))).toBeLessThan(0.03)
    })
    expect(done).toBe(true)
    expect(rode).toBeGreaterThan(40)
    expect([map.where, map.busy]).toEqual([to, false])
    expect(Math.hypot(S.hx - HOME[to][0], S.hz - HOME[to][1])).toBeLessThan(1e-6)
    waits()
  })

  it('takes about as long as Tessera’s from the spaceport to the Hollow, and a tap hurries it', async () => {
    const time = async (hurry) => {
      await open('spaceport')
      let [t, end] = [0, 0]
      void map.ride('growth').then(() => (end = t))
      if (hurry) map.skip()
      await run(12, () => (t += 0.04))
      map.dispose()
      return end
    }
    const plain = await time(false)
    expect(plain).toBeGreaterThan(4)
    expect(plain).toBeLessThan(8)
    expect(await time(true)).toBeLessThan(2)
  })

  it('goes nowhere to where AST-3R is, or to a place with no stop', async () => {
    await open('growth')
    await map.ride('growth')
    await map.ride('hearthbake')
    expect([map.where, map.busy]).toEqual(['growth', false])
  })

  it('TS-55: from the Hollow’s stop AST-3R can ride on, or leave by the ship', async () => {
    await open('growth')
    void map.ride('spaceport')
    await run(12)
    expect(map.where).toBe('spaceport')
    let left = false
    void map.leave().then(() => (left = true))
    await run(6)
    expect(left).toBe(true)
  })

  it('lands, and rolls from the ship to the stop on the ground all the way', async () => {
    await open('spaceport')
    let done = false
    void map.land().then(() => (done = true))
    let last = null
    await run(9, () => {
      const { S } = map
      if (S.on !== 'ground') return
      if (last) expect(Math.hypot(S.hx - last[0], S.hz - last[1])).toBeLessThan(0.3)
      last = [S.hx, S.hz]
    })
    expect(done).toBe(true)
    expect([map.S.hx, map.S.hz]).toEqual(HOME.spaceport)
  })

  it('in calm, is over at once, with nothing swinging or running', async () => {
    await open('spaceport', true)
    void map.ride('growth')
    await run(1)
    expect([map.where, map.busy]).toEqual(['growth', false])
    const still = () => {
      const out = []
      drawn.traverse((o) => {
        const t = o.material?.uniforms?.t
        if (t && o.renderOrder === 1) out.push(t.value)
      })
      return JSON.stringify([map.S.swing.toArray(), map.S.ring, out])
    }
    const before = still()
    await run(1)
    expect(still()).toBe(before)
  })
})

describe('the names on the map', () => {
  const measure = (el) => {
    const built = el.className.includes('built')
    // about what the letters take (game.css): there is no layout here
    return [el.textContent.length * (built ? 10 : 8.6) + 26, built ? 38 : 29]
  }
  const place = (el) =>
    /translate\(([-\d.]+)px, ?([-\d.]+)px/.exec(el.style.transform).slice(1).map(Number)

  it.each([
    [360, 780],
    [412, 915],
    [400, 927],
    [927, 400],
    [915, 412],
    [780, 360],
    [891, 924],
    [924, 891],
    [1050, 490],
    [1366, 768],
    [2100, 980],
  ])('and the pin lie clear of each other and of the top bar at %i by %i', async (w, h) => {
    size(w, h)
    vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockImplementation(function () {
      return measure(this)[0]
    })
    vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockImplementation(function () {
      return measure(this)[1]
    })
    for (const spot of ['spaceport', 'growth']) {
      await open(spot)
      await run(0.4)
      const all = [...document.querySelectorAll('.tag')].map((t) => {
        const [x, y] = place(t)
        const [wide, high] = measure(t)
        return [t.textContent, [x - wide / 2, y, x + wide / 2, y + high]]
      })
      expect(all).toHaveLength(5)
      const [x, y] = place(document.querySelector('.pin'))
      if (x > -16 && x < w + 16) all.push(['the pin', [x - 16, y - 39, x + 16, y]])
      for (const [i, [name, a]] of all.entries()) {
        expect(a[0], name).toBeGreaterThanOrEqual(-30)
        expect(a[2], name).toBeLessThanOrEqual(w + 30)
        expect(a[1], name).toBeGreaterThanOrEqual(56) // the round buttons
        expect(a[3], name).toBeLessThanOrEqual(h)
        for (const [other, b] of all.slice(i + 1))
          expect(
            a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3],
            `${name} over ${other}`,
          ).toBe(false)
      }
      map.dispose()
    }
  })

  it.each([
    [320, 568],
    [568, 320],
  ])('lie clear of the pin wherever the map is moved to, at %i by %i', async (w, h) => {
    size(w, h)
    for (const [i, side] of ['offsetWidth', 'offsetHeight'].entries())
      vi.spyOn(HTMLElement.prototype, side, 'get').mockImplementation(function () {
        return measure(this)[i]
      })
    await open('spaceport', true)
    const canvas = document.querySelector('canvas'),
      send = (Kind, type, x, y, more) => {
        const e = new Kind(type, more)
        const has = { clientX: x, clientY: y, button: 0, pointerId: 1 }
        for (const [k, value] of Object.entries(has)) Object.defineProperty(e, k, { value })
        canvas.dispatchEvent(e)
      }
    for (const across of [-1, -0.5, 0, 0.5, 1])
      for (const down of [-0.5, 0, 0.5]) {
        send(WheelEvent, 'wheel', w / 2, h / 2, { deltaY: 9000 }) // as far out as it goes
        send(PointerEvent, 'pointerdown', w / 2, h / 2)
        send(PointerEvent, 'pointermove', w / 2 + across * w + 10, h / 2 + down * h + 10)
        send(PointerEvent, 'pointerup', 0, 0)
        await run(0.08)
        const pin = document.querySelector('.pin')
        const [x, y] = place(pin)
        for (const tag of document.querySelectorAll('.tag')) {
          const [[u, v], [wide, high]] = [place(tag), measure(tag)]
          expect(
            Math.abs(u - x) < wide / 2 + 16 && v < y && v + high > y - 39,
            `${tag.textContent} over the pin, moved by ${across}, ${down}`,
          ).toBe(false)
        }
      }
  })

  it('pick a town, built or not, and say which are not built', async () => {
    await open('spaceport')
    const tag = (id) =>
      [...document.querySelectorAll('.tag')].find(
        (t) => t.textContent === TOWNS.find((o) => o.id === id).name,
      )
    tag('quadratics').click()
    map.unpick()
    tag('growth').click()
    expect(picked).toEqual([
      ['quadratics', false],
      [null, false],
      ['growth', false],
    ])
    expect(tag('quadratics').getAttribute('aria-label')).toMatch(/not built yet/)
    expect(tag('growth').getAttribute('aria-label')).not.toMatch(/not built/)
  })
})

describe('the view of the map', () => {
  const RISE = 1 / Math.tan(0.66)
  /** How far it shows from the middle, across and down. */
  const shows = () => [innerWidth / map.V.ppu / 2, innerHeight / map.V.ppu / Math.sin(0.66) / 2]

  it.each([
    [780, 360],
    [915, 412],
    [1050, 490],
    [1366, 768],
    [2100, 980],
    [924, 891],
    [891, 924],
  ])('has every town in it at %i by %i, wherever AST-3R is', async (w, h) => {
    size(w, h)
    for (const spot of ['spaceport', 'growth', 'data']) {
      await open(spot)
      const [a, b] = shows()
      for (const t of [...TOWNS, land.PORT]) {
        expect(Math.abs(t.x - map.V.x)).toBeLessThan(a - 1.5)
        expect(Math.abs(t.z - (t.y ?? 0) * RISE - map.V.z)).toBeLessThan(b - 1.5)
      }
      map.dispose()
    }
  })

  it.each(['spaceport', 'growth', 'data'])(
    'opens on AST-3R in an upright window, at %s',
    async (spot) => {
      size(412, 915)
      await open(spot)
      expect(Math.abs(map.S.hx - map.V.x)).toBeLessThan(shows()[0] - 1)
      expect(Math.abs(map.S.hz - map.V.z)).toBeLessThan(shows()[1] - 1)
    },
  )

  it.each([
    [320, 640],
    [412, 915],
    [1400, 1400],
    [2200, 900],
    [2600, 800],
  ])('never goes so far out at %i by %i that the wilderness ends', async (w, h) => {
    size(w, h)
    await open('spaceport')
    const wheel = new WheelEvent('wheel', { deltaY: 9000 })
    Object.defineProperties(wheel, { clientX: { value: w / 2 }, clientY: { value: h / 2 } }) // it has none here
    document.querySelector('canvas.space').dispatchEvent(wheel)
    await run(0.1)
    const [a, b] = shows()
    expect(Math.abs(map.V.x) + a).toBeLessThan(33.1)
    expect(map.V.z - b).toBeGreaterThan(-46.1)
    expect(map.V.z + b).toBeLessThan(33.1)
  })
})

it('draws no more than Tessera’s towns do', async () => {
  await open('spaceport')
  let [faces, draws] = [0, 0]
  drawn.traverse((o) => {
    if (!o.isMesh) return
    draws++
    faces += (o.geometry.index?.count ?? o.geometry.attributes.position.count) / 3
  })
  expect(faces).toBeLessThan(250_000)
  expect(draws).toBeLessThan(120)
})

it('GF-27: leaves nothing behind when it is closed', async () => {
  const gone = new Set()
  for (const kind of [THREE.BufferGeometry, THREE.Material, THREE.Texture]) {
    const end = kind.prototype.dispose
    vi.spyOn(kind.prototype, 'dispose').mockImplementation(function () {
      gone.add(this)
      return end.call(this)
    })
  }
  const [heard, unheard] = [
    vi.spyOn(window, 'addEventListener'),
    vi.spyOn(window, 'removeEventListener'),
  ]
  await open('spaceport')
  const host = document.getElementById('host')
  expect(host.children).toHaveLength(3) // the picture, the evening light over it, and the names
  const kept = new Set()
  drawn.traverse((q) => {
    if (q.geometry) kept.add(q.geometry)
    for (const m of [q.material].flat()) {
      if (!m) continue
      kept.add(m)
      for (const { value } of Object.values(m.uniforms ?? {})) if (value?.isTexture) kept.add(value)
    }
  })
  expect(kept.size).toBeGreaterThan(20)
  map.dispose()
  expect([...kept].filter((x) => !gone.has(x))).toEqual([])
  for (const [type, f, options] of heard.mock.calls)
    expect(
      options?.signal?.aborted || unheard.mock.calls.some(([t, g]) => t === type && g === f),
      type,
    ).toBe(true)
  expect(host.children).toHaveLength(0)
  await run(0.2)
  expect(frames).toHaveLength(0)
  map = null
})
