// What is only so in Halflife Hollow, which goes down 4.7 below its rim in walls of rock, comes after what holds in every town.
import { expect, it, vi } from 'vitest'
import { makeGrowth } from '../../src/places/growth/growth.js'
import { AT_GLASS, beside } from '../../src/places/growth/land.js'
import { atPlay, open, probe, run } from '../town-stand.js'

vi.mock('three', async (real) => (await import('../town-stand.js')).noGraphics(real))
atPlay('Halflife Hollow at play', {
  make: makeGrowth,
  behindADoor: ['culture', 'culture-room'],
  inTheOpen: ['vine', 'vine-wall'],
  others: [
    ['luthier', 'luthier'],
    ['print', 'fine-print'],
    ['savings', 'savings-office'],
    ['timber', 'timber-lab'],
    ['rumor', 'rumor-mill'],
    ['seeds', 'seed-bank'],
  ],
  ride: 'Cable car',
})

it('TS-25: a tap lands where it was meant, on every level and from every side', async () => {
  await open(makeGrowth)
  const { town, V, cam, me, onScreen, tap, folk, step } = probe()
  for (const w of folk) w.fig.visible = false
  await run(2)
  ;[me.x, me.z] = town.ride.stand // out of the way
  let [tried, off] = [0, []]
  for (let n = 0; n < 8; n++) {
    V.yaw = (n * Math.PI) / 4
    for (let i = -0.6; i < 10.2; i += 0.3) {
      const [x, z] = beside(i, n % 2 ? 0.3 : -0.3),
        y = town.height(x, z)
      Object.assign(V, { x, z, y: y + 1, free: true, to: null, spin: 0 })
      Object.assign(me, { path: [], then: null })
      step(0.05)
      Object.assign(V, { x, z, y: y + 1 })
      cam.updateMatrixWorld()
      // where a building, a tree or the rock is in front of it, that is what is tapped
      const eye = [
        Math.sin(V.yaw) * Math.cos(0.56),
        Math.sin(0.56),
        Math.cos(V.yaw) * Math.cos(0.56),
      ]
      const hidden = Array.from({ length: 80 }, (_, k) => 0.4 + k * 0.25).some((d) => {
        const [X, Y, Z] = [x + eye[0] * d, y + eye[1] * d, z + eye[2] * d]
        return (
          town.height(X, Z) > Y - 0.05 ||
          [...town.shades, ...Object.values(town.stalls).flatMap((s) => [s.box, ...s.over])].some(
            (s) =>
              Math.hypot(s.x - X, s.z - Z) < (s.r ?? Math.hypot(s.w, s.d)) + 0.5 &&
              Y < (s.y1 ?? (s.h ? s.y + s.h : s.y + s.r)) + 0.5,
          )
        )
      })
      if (hidden) continue
      tried++
      const p = onScreen(x, y, z)
      me.path = []
      tap(p.x, p.y)
      const to = me.path.at(-1)
      if (!to || Math.hypot(to[0] - x, to[1] - z) > 0.45)
        off.push(`${n}: place ${i.toFixed(1)} ${String(to)}`)
    }
  }
  expect(off).toEqual([])
  expect(tried).toBeGreaterThan(120)
}, 60_000)

it('TS-54: the view goes down with AST-3R and over the walls without a jump', async () => {
  await open(makeGrowth, { at: [...beside(-0.6), 0] })
  const { me, V, town } = probe()
  await run(3)
  me.go([...AT_GLASS])
  let [was, most, lag] = [V.y, 0, 0]
  await run(60, () => {
    most = Math.max(most, Math.abs(V.y - was))
    was = V.y
    lag = Math.max(lag, Math.abs(me.y - town.height(me.x, me.z)))
  })
  expect(Math.hypot(me.x - AT_GLASS[0], me.z - AT_GLASS[1])).toBeLessThan(0.3)
  expect(V.y).toBeCloseTo(town.height(...AT_GLASS) + 1, 1)
  expect(most).toBeLessThan(0.12) // in a tenth of a second
  expect(lag).toBeLessThan(0.06) // its wheels stay on the ground
  // and moved by hand, straight across the town and all its walls
  const { lie } = town
  for (let a = 0; a < 12; a++)
    for (let r = 0; r < 44; r += 0.25) {
      const at = (r) => lie(Math.cos(a / 2) * r, Math.sin(a / 2) * r)
      expect(Math.abs(at(r + 0.25) - at(r))).toBeLessThan(0.45)
      expect(Math.abs(at(r) - town.height(Math.cos(a / 2) * r, Math.sin(a / 2) * r))).toBeLessThan(
        3,
      )
    }
}, 30_000)
