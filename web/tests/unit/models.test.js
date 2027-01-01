// specs/art-direction.md AD-11, AD-13; specs/design/world-04/places.md §2: things that move stand clear of what is round them.
import * as THREE from 'three'
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { Kit, hex, makeRender } from '../../src/drawing/kit.js'
import { makeShip } from '../../src/drawing/ship.js'
import * as land from '../../src/places/river-valley/land.js'
import { COGS, evenwheel, outline } from '../../src/places/river-valley/evenwheel.js'
import { BLUFF, EDGE, ROUND, SHELL, offTop, sheer } from '../../src/places/river-valley/bluff.js'
import { DOORS, LANES, LIGHT, eulerwick } from '../../src/places/river-valley/eulerwick.js'
import { APRONS, FLOOR, SPOKES, fourfair } from '../../src/places/river-valley/fourfair.js'
import { portMyriad } from '../../src/places/river-valley/port-myriad.js'
import { bankL, bankR, buildTown, gap } from '../../src/places/hearthbake/town.js'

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
})

describe('AST-3R in the ship', () => {
  it.each(['calm', 'glad', 'curious', 'puzzled'])(
    'stands on the floor, inside the glass, when %s',
    (mood) => {
      const ship = makeShip(makeRender())
      ship.set(0.6, 0, 0)
      ship.hero.setMood(mood)
      const v = new THREE.Vector3()
      let far = 0
      let low = 9
      for (let i = 0; i < 700; i++) {
        ship.step(i * 0.02, 0.02, {})
        if (i % 6) continue
        ship.updateMatrixWorld(true)
        const inside = ship.ship.matrixWorld.clone().invert()
        ship.hero.traverse((part) => {
          if (!(part instanceof THREE.Mesh)) return
          const geometry = part.geometry
          const outline = geometry.getAttribute('mit')
          if (!(outline instanceof THREE.BufferAttribute)) return
          const at = geometry.getAttribute('position')
          for (let j = 0; j < at.count; j += 5) {
            v.set(
              at.getX(j) + outline.getX(j),
              at.getY(j) + outline.getY(j),
              at.getZ(j) + outline.getZ(j),
            )
            v.applyMatrix4(part.matrixWorld).applyMatrix4(inside)
            far = Math.max(far, v.distanceTo(ship.dome.at))
            low = Math.min(low, v.y)
          }
        })
      }
      expect(far).toBeLessThan(ship.dome.r - 0.05)
      expect(low).toBeGreaterThanOrEqual(ship.deck - 0.001)
    },
  )
})

describe('the watermill', () => {
  let town, x, z, a, mill
  beforeAll(() => {
    town = buildTown(makeRender())
    ;[x, z, a] = town.wheel
    mill = town.solids.find((s) => s.r == null && Math.hypot(s.x - x, s.z - z) < 4)
  })

  it('has its whole wheel over the river, clear of the bank and of its own wall', () => {
    for (const u of [-0.46, 0.46])
      for (const v of [-1.5, -0.75, 0, 0.75, 1.5]) {
        const px = x + u * Math.cos(a) + v * Math.sin(a)
        const pz = z - u * Math.sin(a) + v * Math.cos(a)
        expect(px).toBeGreaterThan(bankL(pz) + 0.05)
        expect(px).toBeLessThan(bankR(pz) - 1)
        expect(gap(mill, px, pz)).toBeGreaterThan(0.05)
      }
  })

  it('has room between it and every other building', () => {
    const c = Math.cos(mill.a)
    const s = Math.sin(mill.a)
    for (const other of town.solids) {
      if (other === mill || other.r != null || Math.min(other.w, other.d) < 1) continue
      for (const u of [-1, 0, 1])
        for (const v of [-1, 0, 1]) {
          const px = mill.x + u * mill.w * c + v * mill.d * s
          const pz = mill.z - u * mill.w * s + v * mill.d * c
          expect(gap(other, px, pz)).toBeGreaterThan(1)
        }
    }
  })
})

// places.md §1: "one unbroken shape": curves, one easy slope to a bridge or a stage, rounded corners where roads join
describe('the map’s roads', () => {
  const turn = (p, q) => Math.abs(Math.atan2(Math.sin(p - q), Math.cos(p - q)))

  it('bend and climb gently at every step', () => {
    for (const road of land.ROADS) {
      let heading = null
      for (let i = 1; i < road.length; i++) {
        const dx = road[i][0] - road[i - 1][0]
        const dz = road[i][1] - road[i - 1][1]
        const d = Math.hypot(dx, dz)
        if (d < 1e-6) continue
        expect(Math.abs(land.lift(...road[i]) - land.lift(...road[i - 1])) / d).toBeLessThan(0.25)
        if (heading !== null)
          expect(turn(Math.atan2(dz, dx), heading), `${road[i]}`).toBeLessThan(0.15)
        heading = Math.atan2(dz, dx)
      }
    }
  })

  it('join in rounded corners, never in a sharp notch', () => {
    // just outside a road's edge, the nearest road lies one way; in the notch of a sharp corner it lies two ways
    const points = land.ROADS.flat()
    const paved = (x, z) =>
      land.TOWNS.some((t) => Math.hypot((t.x - x) / 1.15, t.z - z) < 2.2) ||
      Math.hypot(land.PORT.x - x, land.PORT.z - z) < 2.2
    const notches = []
    for (let x = -17; x < 18; x += 0.05) {
      const column = points.filter((p) => Math.abs(p[0] - x) < 0.5)
      for (let z = -12; z < 12; z += 0.05) {
        const near = column.filter((p) => Math.hypot(p[0] - x, p[1] - z) < 0.5)
        const d = Math.min(...near.map((p) => Math.hypot(p[0] - x, p[1] - z)))
        if (d < land.WAY + 0.003 || d > land.ROAD + 0.14 || paved(x, z)) continue
        const ways = near
          .filter((p) => Math.hypot(p[0] - x, p[1] - z) < d + 0.02)
          .map((p) => Math.atan2(p[1] - z, p[0] - x))
        if (ways.some((p) => ways.some((q) => turn(p, q) > 1.4))) notches.push([x, z])
      }
    }
    expect(notches).toEqual([])
  })

  it('run clear of ponds and hills, and no pond, meadow or hill lies in the water', () => {
    for (const [x, z, a, b = a] of [...land.PONDS, ...land.HILLS.map((h) => h.slice(0, 3))]) {
      expect(land.offRoad(x, z), `${x} ${z}`).toBeGreaterThan(Math.max(a, b) * 0.95 + land.ROAD)
    }
    for (const [x, z, a] of [...land.PONDS, ...land.HILLS, ...land.MEADOWS])
      expect(land.offWater(x, z), `${x} ${z}`).toBeGreaterThan(a)
    for (const [x, z, r] of land.HILLS)
      for (let t = 0; t < 6.3; t += 0.2)
        expect(land.inPond(x + Math.cos(t) * r, z + Math.sin(t) * r), `${x} ${z}`).toBe(false)
  })

  it('cross the water only on a bridge, and never where the steamer goes', () => {
    for (const road of land.ROADS)
      for (const [x, z] of road)
        if (land.offWater(x, z) < land.ROAD && !land.onDeck(x, z)) {
          // the end of a stage's own road, over the bank
          const stage = Object.values(land.STOPS).find(
            (s) => Math.hypot(s.at[0] - x, s.at[1] - z) < 1.1,
          )
          expect(stage, `${x} ${z}`).toBeTruthy()
        }
    for (const b of land.BRIDGES)
      for (const [way, { boatAt }] of Object.entries(land.WAYS))
        for (let s = land.REACH[way][0]; s <= land.REACH[way][1]; s += 0.1) {
          const [x, z] = boatAt(s)
          expect(Math.hypot(x - b.x, z - b.z)).toBeGreaterThan(2.5)
        }
  })
})

// places.md §1: room between the towns, and Octus Valley in a valley
describe('the lie of World 4', () => {
  const at = (id) => land.TOWNS.find((t) => t.id === id)
  const places = [...land.TOWNS, { id: 'spaceport', ...land.PORT }]

  it('has room to travel between any two places', () => {
    for (const [i, a] of places.entries())
      for (const b of places.slice(i + 1))
        expect(Math.hypot(a.x - b.x, a.z - b.z), `${a.id} ${b.id}`).toBeGreaterThan(9)
  })

  it('is about half as wide again as it is deep, or more, so that it fills a wide window', () => {
    const [xs, zs] = [places.map((p) => p.x), places.map((p) => p.z)]
    const long = (l) => Math.max(...l) - Math.min(...l)
    expect(long(xs)).toBeGreaterThan(long(zs) * 1.5)
  })

  it('has Octus Valley between two walls of hills, on the level, open to the south', () => {
    const { x, z } = at('hearthbake')
    const highest = (x0, x1, z) => {
      let most = 0
      for (let u = x0; u <= x1; u += 0.1) most = Math.max(most, land.ground(u, z))
      return most
    }
    const TOWER = 2.51 // the clock tower, to the tip of its roof
    // a wall on either side, higher than that, all along the town
    for (const v of [z - 2, z, z + 2]) {
      expect(highest(x - 7, x - 3, v), `west ${v}`).toBeGreaterThan(TOWER)
      expect(highest(x + 6, x + 11, v), `east ${v}`).toBeGreaterThan(TOWER)
    }
    for (let a = 0; a < 6.3; a += 0.1)
      for (const r of [0, 1.2, 2.4])
        expect(land.ground(x + Math.cos(a) * r, z + Math.sin(a) * r)).toBe(0)
    for (let v = z; v < land.PORT.z; v += 0.2) expect(land.ground(x + 1.5, v)).toBeLessThan(0.3)
  })

  it('has Port Myriad by the water, Eulerwick close above the sea, and the other towns well back from it', () => {
    expect(land.offWater(at('port-ledger').x, at('port-ledger').z)).toBeLessThan(4)
    for (const id of ['hearthbake', 'cogsworth', 'fairgrounds'])
      expect(land.offWater(at(id).x, at(id).z), id).toBeGreaterThan(4)
    // all along its cliff the sea is at its foot, and no more than a beach between them
    for (const { p } of EDGE) {
      expect(land.offWater(...p), `${p}`).toBeGreaterThan(0.2)
      if (sheer(p) > 0.9 && p[1] > BLUFF.z - 1.5)
        expect(land.offWater(...p), `${p}`).toBeLessThan(1)
    }
  })

  it('is level wherever there is water, a road, a pond, a meadow or a hill that stands alone', () => {
    for (const [x, z, a, b = a] of [...land.PONDS, ...land.MEADOWS, ...land.HILLS])
      for (let t = 0; t < 6.3; t += 0.2)
        for (const m of [0, 0.6, 1.1])
          expect(land.ground(x + Math.cos(t) * a * m, z + Math.sin(t) * b * m), `${x} ${z}`).toBe(0)
    for (const [x, z] of land.ROADS.flat()) expect(land.ground(x, z)).toBe(0)
    for (const r of land.RIVERS)
      for (const [x, z, w] of r)
        for (const u of [-w, 0, w]) expect(land.ground(x + u, z)).toBeLessThan(0.02)
  })

  it('has islands, each half as wide as the one before, out in the sea', () => {
    for (const [i, [x, z, r]] of land.ISLES.entries()) {
      expect(land.offWater(x, z)).toBeLessThan(-r * 1.24)
      if (i) expect(r).toBe(land.ISLES[i - 1][2] / 2)
    }
  })
})

// places.md §1, "The ride", and AD-13
describe('the ride', () => {
  const stops = Object.entries(land.STOPS).map(([id, { at, side, road }]) => ({
    id,
    at,
    side,
    road,
    quay: land.QUAYS[id],
    home: land.HOME[id],
  }))
  /** Every way the steamer goes with its stops, and where it lies at each. */
  const berths = Object.entries(land.BERTHS).flatMap(([way, on]) =>
    Object.entries(on).map(([id, berth]) => ({
      ...stops.find((s) => s.id === id),
      ...land.WAYS[way],
      reach: land.REACH[way],
      berth,
      name: `${id}, ${way}`,
    })),
  )
  /** Calls f at each hundredth of the way along some points. */
  const along = (points, f) => {
    for (let i = 1; i < points.length; i++)
      for (let k = 0; k <= 10; k++)
        f(
          points[i - 1][0] + ((points[i][0] - points[i - 1][0]) * k) / 10,
          points[i - 1][1] + ((points[i][1] - points[i - 1][1]) * k) / 10,
        )
  }
  /** Every place the steamer is in, on any ride. */
  const sailing = (f) => {
    for (const [way, line] of Object.entries(land.WAYS))
      for (let b = land.REACH[way][0]; b <= land.REACH[way][1]; b += 0.1) f(line, b)
  }

  it('has a stage for the spaceport and for each town that can be gone into, each on its bank', () => {
    const built = land.TOWNS.filter((t) => t.built).map((t) => t.id)
    expect(stops.map((s) => s.id).sort()).toEqual(['spaceport', ...built].sort())
    for (const { name, at, side, berth, boatAt } of berths)
      expect(Math.sign(at[0] - boatAt(berth)[0]), name).toBe(side)
    expect(land.STOPS['port-ledger'].side).toBe(1) // the east bank
    expect(land.STOPS.cogsworth.side).toBe(-1)
    // Evenwheel's: south-east of it, below the bridge on the great river
    const town = land.TOWNS.find((t) => t.id === 'cogsworth')
    const [x, z] = land.STOPS.cogsworth.at
    expect(x).toBeGreaterThan(town.x + 2)
    expect(z).toBeGreaterThan(Math.max(town.z + 2, land.BRIDGES[1].z + 2))
    expect(land.offRiver(land.RIVERS[1], x, z)).toBeLessThan(0.1)
  })

  it('has Fourfair’s on the other bank of the great river, south-west of it and clear of Evenwheel’s', () => {
    const { side, at } = land.STOPS.fairgrounds
    const town = land.TOWNS.find((t) => t.id === 'fairgrounds')
    expect(side).toBe(1)
    expect(at[0]).toBeLessThan(town.x - 2)
    expect(at[1]).toBeGreaterThan(Math.max(town.z + 2, land.BRIDGES[1].z + 2))
    expect(land.offRiver(land.RIVERS[1], ...at)).toBeLessThan(0.1)
    // a steamer's length and more between the two, up and down the river
    expect(at[1] - land.STOPS.cogsworth.at[1]).toBeGreaterThan(3)
    const of = (id) => land.QUAYS[id]
    for (const [x, z] of of('fairgrounds'))
      for (const [u, v] of of('cogsworth')) expect(Math.hypot(x - u, z - v)).toBeGreaterThan(2)
  })

  it('has Eulerwick’s in the bay south-east of it, on the coast, with no bridge or river to pass on the last of the way', () => {
    const { side, at } = land.STOPS['compass-point']
    const town = land.TOWNS.find((t) => t.id === 'compass-point')
    expect(side).toBe(-1)
    expect(at[0]).toBeGreaterThan(town.x + 1)
    expect(at[1]).toBeGreaterThan(town.z + 4)
    expect(Math.abs(land.offWater(...at))).toBeLessThan(0.12)
    for (const r of land.RIVERS) expect(land.offRiver(r, ...at)).toBeGreaterThan(5)
  })

  it('goes by sea clear of the boats under sail and of the islands', () => {
    for (const way of ['sea', 'out'])
      for (let b = land.REACH[way][0]; b <= land.REACH[way][1]; b += 0.2) {
        const [x, z] = land.WAYS[way].boatAt(b)
        // a boat goes 1.2 to each side of its place, and is 0.6 long each way; the steamer is 1.5
        for (const [u, v] of land.SAILS)
          expect(Math.hypot(Math.max(0, Math.abs(x - u) - 1.2), z - v)).toBeGreaterThan(2.3)
        for (const [u, v, r] of land.ISLES) expect(Math.hypot(x - u, z - v)).toBeGreaterThan(r + 2)
      }
  })

  it('goes between every two of them', () => {
    for (const a of stops)
      for (const b of stops)
        if (a !== b) expect(land.wayOf(a.id, b.id), `${a.id} ${b.id}`).toBeTruthy()
  })

  it('bends evenly on every way, and goes alike where two of them share a river', () => {
    let last = null
    sailing((line, b) => {
      const at = line.boatAt(b)
      if (last?.line === line)
        // a turn of three units across at the tightest
        expect(Math.abs(Math.sin(at[2] - last.at[2])) / 0.1, `${at}`).toBeLessThan(1 / 1.5)
      last = { line, at }
    })
    for (const a of berths)
      for (const b of berths)
        if (a.id === b.id) {
          const [x, z, turn] = a.boatAt(a.berth)
          const [u, v, w] = b.boatAt(b.near(x, z))
          expect(Math.hypot(x - u, z - v), `${a.name} ${b.name}`).toBeLessThan(0.03)
          expect(Math.abs(Math.sin(turn - w)), `${a.name} ${b.name}`).toBeLessThan(0.03)
        }
  })

  it('takes AST-3R from the ship to its stage on the road, up one easy slope', () => {
    let last = null
    along([land.FOOT, ...land.WALK, land.HOME.spaceport], (x, z) => {
      const onStage = x > land.STOPS.spaceport.at[0] - 0.7
      if (!onStage) expect(land.offRoad(x, z)).toBeLessThan(0.15)
      if (last) {
        const d = Math.hypot(x - last[0], z - last[1])
        expect(Math.abs(land.floorAt(x, z) - land.floorAt(...last))).toBeLessThan(d * 0.3 + 0.004)
      }
      last = [x, z]
    })
  })

  it('has a road from each stage down to its town in one easy slope, and from Eulerwick’s up', () => {
    for (const { id, road, home } of stops) {
      const up = id === 'compass-point'
      expect(land.lift(...road[0]), id).toBe(up ? BLUFF.high : 0)
      let last = null
      along([...road, home], (x, z) => {
        const y = land.floorAt(x, z)
        if (last) {
          const d = Math.hypot(x - last[0], z - last[1])
          expect(Math.abs(y - last[2]), id).toBeLessThan(d * 0.3 + 0.004)
          expect((y - last[2]) * (up ? -1 : 1), id).toBeGreaterThanOrEqual(-1e-6)
        }
        last = [x, z, y]
      })
      expect(last[2], id).toBeCloseTo(0.06 + land.PIER, 6)
    }
  })

  it('has the raised roads clear of the landing pad and of the river', () => {
    for (const { at, side, road } of stops)
      for (const [x, z] of road) {
        const h = land.lift(x, z)
        const wide = land.ROAD + h * 1.1
        if (h > 0) expect(Math.hypot(x - land.PORT.x, z - land.PORT.z)).toBeGreaterThan(1.62 + wide)
        // up to where the stage begins
        if ((x - at[0]) * side > 0.75)
          expect((x - at[0]) * side + 0.05).toBeGreaterThan(Math.min(wide, 0.7))
      }
  })

  it('stays between the banks, wherever it goes', () => {
    // round its outline, a point to every tenth of a unit
    const round = land.SIDES.filter((_, i) => i % 3 === 0)
    let dry = -9
    sailing(({ aboard }, b) => {
      for (const c of round) dry = Math.max(dry, land.offWater(...aboard(b, ...c)))
    })
    expect(dry).toBeLessThan(-0.2)
  })

  it('passes every stage without touching it, close enough to roll aboard', () => {
    for (const { name: id, side, quay, berth, aboard, reach } of berths) {
      const edgeAt = (z) => {
        const i = quay.findIndex((p, k) => k && p[1] >= z)
        const [a, b] = [quay[i - 1], quay[i]]
        return a[0] + ((b[0] - a[0]) * (z - a[1])) / (b[1] - a[1])
      }
      const gapFrom = (b) => {
        let least = 9
        for (const c of land.SIDES) {
          const [x, z] = aboard(b, ...c)
          if (z > quay[0][1] && z < quay[quay.length - 1][1])
            least = Math.min(least, (edgeAt(z) - x) * side)
        }
        return least
      }
      let least = 9
      const [from, to] = [Math.max(reach[0], berth - 4), Math.min(reach[1], berth + 4)]
      for (let b = from; b <= to; b += 0.015) least = Math.min(least, gapFrom(b))
      expect(least, id).toBeGreaterThan(0.01)
      expect(gapFrom(berth), id).toBeLessThan(0.06)
      // where AST-3R's two wheels cross, a quarter either side of its middle, the gap is one they roll over
      const middle = quay[4][1]
      for (const z of [middle - 0.25, middle, middle + 0.25]) {
        const near = land.SIDES.map((c) => aboard(berth, ...c)).filter(
          (p) => Math.abs(p[1] - z) < 0.03,
        )
        expect(Math.min(...near.map((p) => (edgeAt(z) - p[0]) * side)), id).toBeLessThan(0.12)
      }
    }
  })

  it('goes aboard and ashore on the level, ahead of the paddle wheels', () => {
    for (const { berth, home, aboard } of berths) {
      const seat = aboard(berth, 0, land.BOAT.seat)
      expect(seat[1]).toBeCloseTo(home[1], 3)
      along([home, seat], (x, z) => {
        expect(Math.abs(land.floorAt(x, z) - land.BOAT.y - land.BOAT.deck)).toBeLessThan(0.02)
        for (const u of [-land.BOAT.wheels.u, land.BOAT.wheels.u]) {
          const wheel = aboard(berth, u, land.BOAT.wheels.v)
          expect(Math.hypot(wheel[0] - x, wheel[1] - z)).toBeGreaterThan(land.BOAT.wheels.r + 0.25)
        }
      })
    }
  })

  it('leaves room between the stages for a steamer at any of them', () => {
    for (const a of berths)
      for (const { id, quay } of stops) {
        if (a.id === id) continue
        for (const c of land.SIDES) {
          const [x, z] = a.aboard(a.berth, ...c)
          for (const [qx, qz] of quay) expect(Math.hypot(x - qx, z - qz)).toBeGreaterThan(0.03)
        }
      }
  })
})

/** Points all over every face and outline of a town's model that stands up from the ground. */
const pointsOf = (town) => {
  const standing = []
  const kit = new Kit()
  town(kit)
  const spread = (at) => {
    for (let i = 0; i < at.length; i += 3) {
      const [a, b, c] = at.slice(i, i + 3)
      if (Math.max(a[1], b[1], c[1]) < 0.1) continue
      for (let u = 0; u <= 6; u++)
        for (let v = 0; v <= 6 - u; v++)
          standing.push([0, 1, 2].map((k) => (a[k] * u + b[k] * v + c[k] * (6 - u - v)) / 6))
    }
  }
  const points = (p, m) =>
    Array.from({ length: p.length / 3 }, (_, i) =>
      [0, 1, 2].map((k) => p[i * 3 + k] + (m?.[i * 3 + k] ?? 0)),
    )
  spread(points(kit.t.p))
  spread(points(kit.h.p, kit.h.m))
  return standing
}

/** Every color that a model has. */
const colorsOf = ({ t: { c } }) => {
  const has = new Set()
  for (let i = 0; i < c.length; i += 3) has.add(c.slice(i, i + 3).join())
  return has
}

// places.md §1 and AD-13: Port Myriad as the map shows it
describe('Port Myriad on the map', () => {
  let standing = []
  const least = (f) => standing.reduce((m, p) => Math.min(m, f(p)), 99)
  /** How far it is from here to the nearest of them, over the ground. */
  const room = (x, z) => least((p) => Math.hypot(p[0] - x, p[2] - z))
  beforeAll(() => {
    standing = pointsOf(portMyriad)
  })

  it('keeps out of the steamer’s way on every ride', () => {
    // how far east any of it comes, along the river
    const reach = new Map()
    for (const way of ['down', 'past', 'sea', 'out'])
      for (let b = land.REACH[way][0]; b <= land.REACH[way][1]; b += 0.02)
        for (const c of land.SIDES) {
          const [x, z] = land.WAYS[way].aboard(b, ...c)
          const k = Math.round(z * 10)
          if (z > 4 && x < 10) reach.set(k, Math.max(reach.get(k) ?? -9, x))
        }
    expect(least(([x, , z]) => x - (reach.get(Math.round(z * 10)) ?? -9))).toBeGreaterThan(0.12)
  })

  it('leaves the stage, its slope and the road in from the south open', () => {
    const { road, at } = land.STOPS['port-ledger']
    const south = land.ROADS.filter((r) => r[r.length - 1][0] === 10.5).flat()
    expect(south.length).toBeGreaterThan(20)
    for (const [x, z] of road) expect(room(x, z)).toBeGreaterThan(land.ROAD + land.lift(x, z) * 1.1)
    for (let x = land.QUAYS['port-ledger'][4][0]; x < at[0] + 0.7; x += 0.1)
      expect(room(x, at[1])).toBeGreaterThan(land.DEEP)
    for (const [x, z] of south)
      if (z > land.QUAYSIDE[3] - 0.3) expect(room(x, z)).toBeGreaterThan(land.ROAD)
  })

  it('stands on its quay, off the roads round it, and sinks into nothing', () => {
    expect(least(([, y]) => y)).toBeGreaterThan(-0.06) // no more than an outline's width
    for (const r of land.ROADS) {
      if (r === land.STOPS['port-ledger'].road || r[r.length - 1][0] === 10.5) continue // its own
      for (const [x, z] of r) if (z > 5) expect(room(x, z), `${x} ${z}`).toBeGreaterThan(land.ROAD)
    }
  })
})

// places.md §1, and specs/design/world-04/cogsworth/evenwheel.md §3
describe('Evenwheel on the map', () => {
  let standing = []
  let kit = null
  const least = (f) => standing.reduce((m, p) => Math.min(m, f(p)), 99)
  const room = (x, z) => least((p) => Math.hypot(p[0] - x, p[2] - z))
  const { road, at } = land.STOPS.cogsworth
  beforeAll(() => {
    kit = new Kit()
    evenwheel(kit)
    standing = pointsOf(evenwheel)
  })

  it('has the town’s four cogs, where the town has them', () => {
    const plan = [
      [30, 6, -8.6, -7.8],
      [24, 4, 7.5, -6.2],
      [20, 5, 5.1, 6.8],
      [18, 3, -6.3, 6.4],
    ]
    for (const [i, [teeth, spokes, x, z]] of plan.entries()) {
      expect([COGS[i].teeth, COGS[i].spokes]).toEqual([teeth, spokes])
      expect(Math.hypot(COGS[i].x - x, COGS[i].z - z), COGS[i].name).toBeLessThan(0.3)
    }
  })

  it('has them tooth in tooth at all four places, and never one on another', () => {
    const inside = (line, x, z) => {
      let y = false
      for (let i = 0, j = line.length - 1; i < line.length; j = i++) {
        const [a, b] = [line[i], line[j]]
        if (a[1] > z !== b[1] > z && x < ((b[0] - a[0]) * (z - a[1])) / (b[1] - a[1]) + a[0]) y = !y
      }
      return y
    }
    for (let i = 0; i < 4; i++) {
      const [a, b] = [COGS[i], COGS[(i + 1) % 4]]
      expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeCloseTo(a.r + b.r, 6)
      const way = Math.atan2(b.z - a.z, b.x - a.x)
      const [p, q] = [
        ((way - a.turn) * a.teeth) / (2 * Math.PI),
        ((way + Math.PI - b.turn) * b.teeth) / (2 * Math.PI),
      ]
      expect(Math.abs(p + q - 0.5 - Math.round(p + q - 0.5)), a.name).toBeLessThan(1e-3)
      const [m, n] = [outline(a), outline(b)]
      for (const [x, z] of m) expect(inside(n, x, z)).toBe(false)
      for (const [x, z] of n) expect(inside(m, x, z)).toBe(false)
    }
  })

  it('stands in color: its own brass, copper green, barn red and brick', () => {
    const has = colorsOf(kit)
    for (const color of ['#e8b23c', '#3e8e7a', '#c8452f', '#cf6a4c', '#fff3d6'])
      expect(has.has(hex(color).join()), color).toBe(true)
  })

  it('stands on the level, sinks into nothing, and is the tallest of them all', () => {
    expect(least(([, y]) => y)).toBeGreaterThan(-0.06)
    for (const [x, y, z] of standing) if (y < 0.3) expect(land.ground(x, z)).toBe(0)
    expect(-least(([, y]) => -y)).toBeGreaterThan(2.51)
  })

  it('leaves every road to it open, and its road joins the stage straight and level', () => {
    // from the edge of its floor out
    const out = ([x, z]) =>
      Math.hypot((x - land.YARD.x) / land.YARD.a, (z - land.YARD.z) / land.YARD.b) > 1
    for (const r of [land.ROADS[1], land.ROADS[2], road])
      for (const p of r.filter(out)) expect(room(...p), `${p}`).toBeGreaterThan(land.ROAD)
    for (const r of [land.ROADS[1], land.ROADS[2], road]) {
      const ends = [r[0], r[r.length - 1]]
      expect(ends.filter((p) => !out(p)).length, 'one end is on its floor').toBe(1)
    }
    const [a, b] = road.slice(-2)
    expect(b).toEqual([at[0] - 0.7, at[1]])
    expect(Math.abs(b[1] - a[1])).toBeLessThan(0.01)
  })
})

// places.md §1, and specs/design/world-04/fairgrounds/fourfair.md §3
describe('Fourfair on the map', () => {
  let standing = []
  let kit = null
  const least = (f) => standing.reduce((m, p) => Math.min(m, f(p)), 99)
  /** How far it is from here to the nearest of them. A string of flags may hang over AST-3R's head, which is at 0.8. */
  const room = (x, z) => least((p) => (p[1] > 0.85 ? 99 : Math.hypot(p[0] - x, p[2] - z)))
  const { road, at } = land.STOPS.fairgrounds
  const far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1])
  const nearest = (line, p) => Math.min(...line.map((q) => far(q.p, p)))
  beforeAll(() => {
    kit = new Kit()
    fourfair(kit)
    standing = pointsOf(fourfair)
  })

  it('has six lanes that join each of its four tents to every other, and none crosses another', () => {
    // three in the ring, past three tents
    for (const p of APRONS) expect(nearest(land.RING, p)).toBeLessThan(0.05)
    // and three from those to the middle floor, before the fourth
    const middle = [land.LANE.x + FLOOR.u, land.LANE.z + FLOOR.v]
    expect(SPOKES).toHaveLength(3)
    for (const [i, s] of SPOKES.entries()) {
      expect(far(s[0].p, middle)).toBeLessThan(FLOOR.r)
      expect(far(s.at(-1).p, APRONS[[0, 1, 2][i]])).toBeLessThan(0.1)
      for (const t of SPOKES.slice(i + 1))
        for (const { p } of s)
          if (far(p, middle) > FLOOR.r + 0.1) expect(nearest(t, p)).toBeGreaterThan(0.26)
      // it comes to the ring only at its end
      for (const { p } of s.slice(0, -12)) expect(nearest(land.RING, p)).toBeGreaterThan(0.17)
    }
  })

  it('runs in curves, with no corner in any lane', () => {
    for (const line of [land.RING, ...SPOKES])
      for (let i = 1; i < line.length; i++) {
        const [a, b] = [line[i - 1].d, line[i].d]
        expect(Math.abs(a[0] * b[1] - a[1] * b[0]), `${line[i].p}`).toBeLessThan(0.16)
      }
    const [a, b] = [land.RING[0], land.RING.at(-1)]
    expect(far(a.p, b.p)).toBeLessThan(1e-9) // round and round
    expect(a.d[0] * b.d[0] + a.d[1] * b.d[1]).toBeCloseTo(1, 6)
  })

  it('stands in color: yellow, blue, red and teal, each with cream', () => {
    const has = colorsOf(kit)
    for (const color of ['#fbc231', '#3f7fcb', '#e4573d', '#4fb0a6', '#fff6e0'])
      expect(has.has(hex(color).join()), color).toBe(true)
  })

  it('stands on the level and sinks into nothing', () => {
    expect(least(([, y]) => y)).toBeGreaterThan(-0.06)
    for (const [x, y, z] of standing) if (y < 0.3) expect(land.ground(x, z)).toBe(0)
  })

  it('leaves every road to it open, and each runs square on into its ring of lanes', () => {
    for (const r of [land.ROADS[2], land.ROADS[3].toReversed(), road.toReversed()]) {
      for (const p of r)
        if (far(p, [land.LANE.x, land.LANE.z]) < 5)
          expect(room(...p), `${p}`).toBeGreaterThan(land.ROAD)
      const [a, b] = r.slice(-2)
      const end = land.RING.reduce((m, q) => (far(q.p, b) < far(m.p, b) ? q : m))
      // its round end lies in the lane, and doesn't come out on the far side
      expect(far(end.p, b)).toBeGreaterThan(land.WAY - land.LANE.ring)
      expect(far(end.p, b)).toBeLessThan(land.WAY)
      const l = far(a, b)
      const along = ((b[0] - a[0]) * end.d[0] + (b[1] - a[1]) * end.d[1]) / l
      expect(Math.abs(along), `${b}`).toBeLessThan(0.2)
    }
  })

  it('joins its road to the stage straight and level', () => {
    const [a, b] = road.slice(-2)
    expect(b).toEqual([at[0] + 0.7, at[1]])
    expect(Math.abs(b[1] - a[1])).toBeLessThan(0.01)
  })
})

// places.md §1, and specs/design/world-04/compass-point/eulerwick.md §3
describe('Eulerwick on the map', () => {
  let standing = []
  let kit = null
  const H = BLUFF.high
  const least = (f) => standing.reduce((m, p) => Math.min(m, f(p)), 99)
  /** How far it is from here to the nearest of what stands on the hill. Kites fly over AST-3R's head, which is at 0.8. */
  const room = (x, z) =>
    least((p) => (p[1] < H + 0.1 || p[1] > H + 0.85 ? 99 : Math.hypot(p[0] - x, p[2] - z)))
  const { road, at } = land.STOPS['compass-point']
  const far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1])
  const nearest = (line, p) => Math.min(...line.map((q) => far(q.p, p)))
  const door = (id) => [BLUFF.x + DOORS[id][0], BLUFF.z + DOORS[id][1]]
  beforeAll(() => {
    kit = new Kit()
    eulerwick(kit)
    standing = pointsOf(eulerwick)
  })

  it('has twelve lanes, four at each of its six doors, and none between the three pairs that have none', () => {
    expect(LANES).toHaveLength(12)
    const met = new Set(LANES.map(({ ends }) => ends.toSorted().join()))
    expect(met.size).toBe(12)
    for (const id of Object.keys(DOORS))
      expect(
        LANES.filter(({ ends }) => ends.includes(id)),
        id,
      ).toHaveLength(4)
    for (const none of [
      ['kite-shop', 'lighthouse'],
      ['road-crew', 'surveyors-tent'],
      ['skate-ramp', 'stained-glass'],
    ])
      expect(met.has(none.join())).toBe(false)
  })

  it('has each lane from door to door in one curve, and none crosses another', () => {
    for (const { ends, line } of LANES) {
      expect(far(line[0].p, door(ends[0])), `${ends}`).toBeLessThan(0.05)
      expect(far(line.at(-1).p, door(ends[1])), `${ends}`).toBeLessThan(0.05)
      for (let i = 1; i < line.length; i++) {
        const [a, b] = [line[i - 1].d, line[i].d]
        expect(Math.abs(a[0] * b[1] - a[1] * b[0]), `${ends} ${line[i].p}`).toBeLessThan(0.16)
      }
    }
    for (const [i, a] of LANES.entries())
      for (const b of LANES.slice(i + 1)) {
        const shared = a.ends.filter((id) => b.ends.includes(id)).map(door)
        for (const { p } of a.line)
          if (shared.every((d) => far(d, p) > 0.66))
            expect(nearest(b.line, p), `${a.ends} and ${b.ends}`).toBeGreaterThan(SHELL * 2)
      }
  })

  it('stands in color: coral, slate, orange, teal, honey, blue and brass, on white chalk', () => {
    const has = colorsOf(kit)
    for (const color of [
      '#f0785a',
      '#5b7796',
      '#f2913a',
      '#3fa59b',
      '#f0bd55',
      '#3d8fd6',
      '#e8b23c',
      '#ffffff',
    ])
      expect(has.has(hex(color).join()), color).toBe(true)
  })

  it('stands on its hill, all of it on the level top, and the lighthouse is the tallest thing there', () => {
    expect(least(([, y]) => y)).toBeGreaterThan(-0.1)
    for (const [x, y, z] of standing) if (y > H + 0.1) expect(offTop(x, z), `${x} ${z}`).toBe(0)
    const top = standing.reduce((a, b) => (b[1] > a[1] ? b : a))
    expect(far([top[0], top[2]], [LIGHT.x, LIGHT.z])).toBeLessThan(0.15)
    expect(top[1]).toBeLessThan(LIGHT.top + 0.06)
  })

  it('leaves every lane and every road to it open, and each road runs square on into its ring of lanes', () => {
    for (const { line, ends } of LANES)
      for (const { p } of line) expect(room(...p), `${ends} ${p}`).toBeGreaterThan(0.02)
    for (const r of [land.ROADS[3], land.ROADS[4].toReversed(), road.toReversed()]) {
      for (const p of r)
        if (far(p, [BLUFF.x, BLUFF.z]) < 5) expect(room(...p), `${p}`).toBeGreaterThan(land.ROAD)
      const [a, b] = r.slice(-2)
      const end = ROUND.reduce((m, q) => (far(q.p, b) < far(m.p, b) ? q : m))
      // it ends within the lane, and up on the top
      expect(far(end.p, b)).toBeLessThan(SHELL)
      expect(land.lift(...b)).toBe(H)
      const l = far(a, b)
      const along = ((b[0] - a[0]) * end.d[0] + (b[1] - a[1]) * end.d[1]) / l
      expect(Math.abs(along), `${b}`).toBeLessThan(0.2)
    }
  })

  it('joins its road to the stage straight and level', () => {
    const [a, b] = road.slice(-2)
    expect(b).toEqual([at[0] - 0.7, at[1]])
    expect(Math.abs(b[1] - a[1])).toBeLessThan(0.01)
  })
})
