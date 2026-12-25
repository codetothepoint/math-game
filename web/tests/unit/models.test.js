// specs/art-direction.md AD-11, AD-12; specs/design/world-04/places.md §2: things that move stand clear of what is round them.
import * as THREE from 'three'
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { makeRender } from '../../src/drawing/kit.js'
import { makeShip } from '../../src/drawing/ship.js'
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
  it('has its whole wheel over the river, clear of the bank and of its own wall', () => {
    const town = buildTown(makeRender())
    const [x, z, a] = town.wheel
    const wall = town.solids.filter((s) => s.r == null && Math.hypot(s.x - x, s.z - z) < 4)
    expect(wall).toHaveLength(1)
    for (const u of [-0.46, 0.46])
      for (const v of [-1.5, -0.75, 0, 0.75, 1.5]) {
        const px = x + u * Math.cos(a) + v * Math.sin(a)
        const pz = z - u * Math.sin(a) + v * Math.cos(a)
        expect(px).toBeGreaterThan(bankL(pz) + 0.05)
        expect(px).toBeLessThan(bankR(pz) - 1)
        expect(gap(wall[0], px, pz)).toBeGreaterThan(0.05)
      }
  })
})
