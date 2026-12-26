// specs/art-direction.md AD-11, AD-13; specs/design/world-04/places.md §2: things that move stand clear of what is round them.
import * as THREE from 'three'
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { makeRender } from '../../src/drawing/kit.js'
import { makeShip } from '../../src/drawing/ship.js'
import * as land from '../../src/places/river-valley/land.js'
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
        if (heading !== null) expect(turn(Math.atan2(dz, dx), heading)).toBeLessThan(0.15)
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
    for (let x = -9; x < 9; x += 0.04) {
      const column = points.filter((p) => Math.abs(p[0] - x) < 0.5)
      for (let z = -10; z < 12; z += 0.04) {
        if (paved(x, z)) continue
        const near = column.filter((p) => Math.hypot(p[0] - x, p[1] - z) < 0.5)
        const d = Math.min(...near.map((p) => Math.hypot(p[0] - x, p[1] - z)))
        if (d < land.WAY + 0.003 || d > land.ROAD + 0.14) continue
        const ways = near
          .filter((p) => Math.hypot(p[0] - x, p[1] - z) < d + 0.02)
          .map((p) => Math.atan2(p[1] - z, p[0] - x))
        if (ways.some((p) => ways.some((q) => turn(p, q) > 1.4))) notches.push([x, z])
      }
    }
    expect(notches).toEqual([])
  })

  it('run clear of ponds and hills, and no pond, meadow or hill lies in the river', () => {
    for (const [x, z, a, b = a] of [...land.PONDS, ...land.HILLS.map((h) => h.slice(0, 3))]) {
      expect(land.offRoad(x, z)).toBeGreaterThan(Math.max(a, b) * 0.95 + land.ROAD)
    }
    for (const [x, z, a] of [...land.PONDS, ...land.HILLS, ...land.MEADOWS])
      expect(Math.abs(x - land.rx(z))).toBeGreaterThan(land.half(z) + a)
  })
})

// places.md §1, "The ride", and AD-13
describe('the ride', () => {
  const ends = [
    [land.WS, land.QUAYS.spaceport, land.BERTHS.spaceport, land.HOME.spaceport],
    [land.WH, land.QUAYS.hearthbake, land.BERTHS.hearthbake, land.HOME.hearthbake],
  ]
  /** Calls f at each hundredth of the way along some points. */
  const along = (points, f) => {
    for (let i = 1; i < points.length; i++)
      for (let k = 0; k <= 10; k++)
        f(
          points[i - 1][0] + ((points[i][0] - points[i - 1][0]) * k) / 10,
          points[i - 1][1] + ((points[i][1] - points[i - 1][1]) * k) / 10,
        )
  }

  it('takes AST-3R from the ship to its stage on the road, up one easy slope', () => {
    let last = null
    along([land.FOOT, ...land.WALK, land.HOME.spaceport], (x, z) => {
      const onStage = x > land.WS[0] - 0.7
      if (!onStage) expect(land.offRoad(x, z)).toBeLessThan(0.15)
      if (last) {
        const d = Math.hypot(x - last[0], z - last[1])
        expect(Math.abs(land.floorAt(x, z) - land.floorAt(...last))).toBeLessThan(d * 0.3 + 0.004)
      }
      last = [x, z]
    })
  })

  it('has the raised road clear of the landing pad and of the river', () => {
    for (const [x, z] of land.WALK) {
      const h = land.lift(x, z)
      const wide = land.ROAD + h * 1.1
      if (h > 0) expect(Math.hypot(x - land.PORT.x, z - land.PORT.z)).toBeGreaterThan(1.62 + wide)
      if (x < land.WS[0] - 0.75) expect(land.rx(z) - land.half(z) - x).toBeGreaterThan(wide)
    }
  })

  it('passes both stages without touching them, close enough to roll aboard', () => {
    for (const [, quay, berth] of ends) {
      const edgeAt = (z) => {
        const i = quay.findIndex((p, k) => k && p[1] >= z)
        const [a, b] = [quay[i - 1], quay[i]]
        return a[0] + ((b[0] - a[0]) * (z - a[1])) / (b[1] - a[1])
      }
      const gapFrom = (b) => {
        let least = 9
        for (const side of land.SIDES) {
          const [x, z] = land.aboard(b, ...side)
          if (z > quay[0][1] && z < quay[quay.length - 1][1]) least = Math.min(least, x - edgeAt(z))
        }
        return least
      }
      let least = 9
      for (let b = land.BERTHS.spaceport; b >= land.BERTHS.hearthbake; b -= 0.01)
        least = Math.min(least, gapFrom(b))
      expect(least).toBeGreaterThan(0.01)
      expect(gapFrom(berth)).toBeLessThan(0.06)
      // where AST-3R's two wheels cross, a quarter either side of its middle, the gap is one they roll over
      const middle = quay[4][1]
      for (const z of [middle - 0.25, middle, middle + 0.25]) {
        const near = land.SIDES.map((side) => land.aboard(berth, ...side)).filter(
          (p) => Math.abs(p[1] - z) < 0.03,
        )
        expect(Math.min(...near.map((p) => p[0])) - edgeAt(z)).toBeLessThan(0.12)
      }
    }
  })

  it('goes aboard and ashore on the level, ahead of the paddle wheels', () => {
    for (const [, , berth, home] of ends) {
      const seat = land.aboard(berth, 0, land.BOAT.seat)
      expect(seat[1]).toBeCloseTo(home[1], 3)
      along([home, seat], (x, z) => {
        expect(Math.abs(land.floorAt(x, z) - land.BOAT.y - land.BOAT.deck)).toBeLessThan(0.02)
        for (const u of [-land.BOAT.wheels.u, land.BOAT.wheels.u]) {
          const wheel = land.aboard(berth, u, land.BOAT.wheels.v)
          expect(Math.hypot(wheel[0] - x, wheel[1] - z)).toBeGreaterThan(land.BOAT.wheels.r + 0.25)
        }
      })
    }
  })
})
