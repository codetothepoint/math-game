// specs/art-direction.md AD-11, AD-12; specs/design/world-04/places.md §2: things that move stand clear of what is round them.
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
        if (ways.some((p) => ways.some((q) => turn(p, q) > 1.3))) notches.push([x, z])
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

// places.md §1, "The ride", and AD-12
describe('the steamer and its stages', () => {
  const stages = [
    [land.WS, land.QUAYS.spaceport],
    [land.WH, land.QUAYS.hearthbake],
  ]

  it('passes both stages without touching them, close enough to roll aboard', () => {
    for (const [stage, end] of stages) {
      let least = 9
      for (let b = land.BERTHS.spaceport; b >= land.BERTHS.hearthbake; b -= 0.01)
        for (const side of land.SIDES) {
          const [x, z] = land.aboard(b, ...side)
          if (Math.abs(z - stage[1]) < land.DEEP) least = Math.min(least, x - end)
        }
      expect(least).toBeGreaterThan(0.02)
    }
    for (const [at, [stage, end]] of [
      [land.BERTHS.spaceport, stages[0]],
      [land.BERTHS.hearthbake, stages[1]],
    ]) {
      const { u, v0, v1 } = land.BOAT.guard
      const edge = land.aboard(at, u * Math.sign(Math.cos(land.boatAt(at)[1])) * -1, (v0 + v1) / 2)
      expect(edge[0] - end).toBeLessThan(0.2)
      expect(land.aboard(at, 0, land.BOAT.seat)[1]).toBeCloseTo(stage[1], 3)
    }
  })

  it('has its deck level with the stages, and AST-3R crosses only the guard, ahead of the wheels', () => {
    for (const [at, home] of [
      [land.BERTHS.spaceport, land.HOME.spaceport],
      [land.BERTHS.hearthbake, land.HOME.hearthbake],
    ]) {
      const seat = land.aboard(at, 0, land.BOAT.seat)
      const deck = land.BOAT.y + land.BOAT.deck
      let last = land.floorAt(...home)
      for (let i = 0; i <= 100; i++) {
        const x = home[0] + ((seat[0] - home[0]) * i) / 100
        const z = home[1] + ((seat[1] - home[1]) * i) / 100
        const h = land.floorAt(x, z)
        expect(Math.abs(h - deck)).toBeLessThan(0.02)
        expect(Math.abs(h - last)).toBeLessThan(0.005)
        last = h
        for (const u of [-land.BOAT.wheels.u, land.BOAT.wheels.u]) {
          const wheel = land.aboard(at, u, land.BOAT.wheels.v)
          expect(Math.hypot(wheel[0] - x, wheel[1] - z)).toBeGreaterThan(land.BOAT.wheels.r + 0.25)
        }
      }
    }
  })
})
