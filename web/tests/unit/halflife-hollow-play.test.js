// What is only so in Halflife Hollow, which goes down 4.7 below its rim in walls of rock, comes after what holds in every town.
import { expect, it, vi } from 'vitest'
import { readSave } from '../../src/game/save.ts'
import { makeGrowth } from '../../src/places/growth/growth.js'
import { AT_GLASS, EDGE, FLOOR, GLASS, STOP, beside } from '../../src/places/growth/land.js'
import { MASTS } from '../../src/places/growth/stop.js'
import { makeLimits } from '../../src/places/town/look.js'
import { picture } from '../town-picture.js'
import { atPlay, open, opened, probe, run } from '../town-stand.js'
import OLD from '../vine-wall-save.json'

vi.mock('three', async (real) => (await import('../town-stand.js')).noGraphics(real))
atPlay('Halflife Hollow at play', {
  make: makeGrowth,
  behindADoor: ['culture', 'culture-room'],
  others: [
    ['luthier', 'luthier'],
    ['print', 'fine-print'],
    ['savings', 'savings-office'],
    ['timber', 'timber-lab'],
    ['rumor', 'rumor-mill'],
    ['seeds', 'seed-bank'],
    ['studio', 'glass-studio'],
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

it('TS-25: whatever ground can be seen, on the road or off it, past any building and from any side, is where AST-3R goes', async () => {
  await open(makeGrowth)
  const { town, V, cam, me, onScreen, tap, folk, step, G, cell } = probe()
  await run(1)
  for (const w of folk) {
    w.fig.visible = false
    w.x = 500
  }
  me.x = 500 // out of the way
  me.go = (p) => (me.path = [p])
  let tried = 0
  const off = []
  for (let n = 0; n < 9; n++) {
    V.yaw = (n * 2 * Math.PI) / 9
    const seen = picture(town.root, V.yaw)
    for (let x = 1 - EDGE; x < EDGE; x += 1.3)
      for (let z = 1 - EDGE; z < EDGE; z += 1.3) {
        const y = town.height(x, z)
        if (G.w[cell(x, z)] || !seen(x, y, z)) continue
        Object.assign(V, { x, z, y: y + 1, free: true, to: null, spin: 0, run: null, slip: null })
        step(0)
        cam.updateMatrixWorld()
        const p = onScreen(x, y, z)
        me.path = []
        tap(p.x, p.y)
        tried++
        const to = me.path[0]
        if (!to || Math.hypot(to[0] - x, to[1] - z) > 0.7)
          off.push(`${n * 40}: ${x.toFixed(1)}, ${z.toFixed(1)} to ${String(to)}`)
      }
  }
  expect(off).toEqual([])
  expect(tried).toBeGreaterThan(12_000)
  // and the glasshouse itself is not the ground behind it
  for (let n = 0; n < 8; n++) {
    V.yaw = (n * Math.PI) / 4
    const { x, z } = GLASS
    Object.assign(V, { x, z, y: FLOOR + 1 })
    step(0)
    cam.updateMatrixWorld()
    const p = onScreen(x, FLOOR + 2.5, z)
    me.path = []
    tap(p.x, p.y)
    const [u, v] = me.path[0]
    expect((u - x) * Math.sin(V.yaw) + (v - z) * Math.cos(V.yaw), `from ${n * 45}`).toBeGreaterThan(
      3,
    )
  }
}, 60_000)

const windowOf = (w, h) => {
  vi.stubGlobal('innerWidth', w)
  vi.stubGlobal('innerHeight', h)
  dispatchEvent(new Event('resize'))
}

it('GF-14: a game saved inside the Vine Wall opens in the town, with AST-3R at the Glass Studio’s door', async () => {
  const { where, stands } = readSave(JSON.stringify(OLD)),
    { x, z, dir } = stands.growth
  await open(makeGrowth, { at: [x, z, dir], stall: where.stall })
  const { town, me } = probe(),
    { stand, f } = town.stalls.studio
  expect(Math.hypot(me.x - stand[0], me.z - stand[1])).toBeLessThan(0.3)
  expect(dir).toBeCloseTo(f.a, 2) // it has just come out
  await run(1)
  expect(opened().where()).toMatchObject({ stall: null, game: null })
})

it('TS-52: with AST-3R at the Culture Room’s door its whole roof shows, on a phone held sideways too', async () => {
  await open(makeGrowth)
  const at = [...probe().town.stalls.culture.stand, 0]
  document.body.innerHTML = '<div id="host"></div>'
  windowOf(927, 400)
  await open(makeGrowth, { at })
  await run(4)
  const { town, V, onScreen, step } = probe(),
    { f } = town.stalls.culture,
    [c, s] = [Math.cos(f.a), Math.sin(f.a)]
  for (const [w, h] of [
    [927, 400],
    [915, 412],
    [2100, 980],
    [980, 1050],
  ]) {
    windowOf(w, h)
    step(0.1)
    expect(V.zoom).toBe(1)
    let top = h
    town.root.traverse((o) => {
      if (!o.kit || !o.body) return
      const p = o.body.geometry.attributes.position
      for (let i = 0; i < p.count; i++) {
        const [dx, dz, y] = [p.getX(i) - f.x, p.getZ(i) - f.z, p.getY(i)],
          [u, v] = [dx * c - dz * s, dx * s + dz * c]
        if (Math.abs(u) < 6.3 && v > -5 && v < 0.6 && y > 0.5)
          top = Math.min(top, onScreen(p.getX(i), y, p.getZ(i)).y)
      }
    })
    expect(top, `${w} by ${h}`).toBeGreaterThan(10)
    expect(top, `${w} by ${h}`).toBeLessThan(h / 2)
  }
}, 30_000)

it('TS-46, TS-55: the cable is never seen to end, however far the view is moved and in every window', async () => {
  await open(makeGrowth)
  const { V, cam, step, onScreen, G } = probe()
  await run(1)
  const { f } = STOP,
    ends = MASTS.map((way) => f.w(way.at(-1)[0], STOP.back - 1.3)),
    seen = []
  // the corners of all that AST-3R can stand on, and how far past them the view goes
  const within = makeLimits(G, G.w, 2.5)
  for (const [w, h] of [
    [412, 923],
    [923, 412],
    [860, 850],
    [2100, 980],
  ]) {
    windowOf(w, h)
    for (const [i, [x, z]] of ends.entries())
      for (let n = 0; n < 24; n++) {
        const yaw = (n * Math.PI) / 12
        for (const away of [-0.6, -0.3, 0, 0.3, 0.6]) {
          const a = Math.atan2(x, z) + away,
            [u, v] = within(Math.sin(a) * 90, Math.cos(a) * 90)
          Object.assign(V, { x: u, z: v, y: 0, yaw, zoom: 0.5, free: true, run: null, slip: null })
          step(0)
          cam.updateMatrixWorld()
          for (let y = 0; y <= MASTS[i].at(-1)[1]; y++) {
            const p = onScreen(x, y, z)
            if (p.x > 0 && p.x < w && p.y > 0 && p.y < h)
              seen.push(`${w} by ${h}: end ${i} at yaw ${n * 15}`)
          }
        }
      }
  }
  expect(seen).toEqual([])
}, 30_000)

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
