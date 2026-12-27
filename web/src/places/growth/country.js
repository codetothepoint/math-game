import { C, cypress, newKit, olive } from '../world-09/look.js'
import { S, blob, hoodoo, rock } from '../world-09/land.js'
import { makeWild } from '../town/wild.js'
import { CHANNEL } from './garden.js'
import { EDGE, STOP } from './land.js'
// The country round Halflife Hollow (TS-46): sand, low mesas, balancing rocks, a dry river bed and a few olives, far enough out that
// no screen ever shows where it stops.

/** Mesas: [x, z, half as wide, half as deep, how high]. The first is where the channel's spring is. */
export const MESAS = [
  [63, -57, 9, 7, 4.2],
  [-62, -28, 10, 7, 3.4],
  [58, 14, 7, 6, 2.8],
  [-58, 40, 9, 7, 3],
  [8, -68, 17, 6, 4.4],
  [34, 62, 11, 7, 3.2],
  [-26, 74, 13, 7, 4],
  [-40, -78, 14, 8, 5],
  [88, -14, 9, 12, 4.6],
  [-92, 4, 9, 14, 5],
  [78, 48, 12, 9, 4.8],
  [-84, 74, 14, 10, 5.4],
  [52, 98, 18, 9, 5.6],
  [-20, -112, 22, 9, 6],
  [100, -76, 12, 10, 6],
  [-100, -58, 12, 12, 6],
  [4, 116, 22, 8, 6],
  [114, 30, 9, 16, 6.4],
]
/** Rocks that stand on rocks: [x, z, size, lean]. */
const BALANCED = [
  [-46.5, -8, 2.2, 0.04],
  [-51, -3, 1.5, -0.05],
  [49, -22, 1.9, 0.04],
  [38, 41, 2.3, -0.03],
  [43.5, 38, 1.5, 0.06],
  [-30, 49, 1.8, 0.05],
  [14, 55, 1.6, -0.04],
  [-6, -52, 1.7, 0.03],
  [30, -58, 2.1, -0.04],
  [72, 26, 2.4, 0.04],
  [-74, 24, 2.4, -0.04],
  [-52, -56, 2.2, 0.05],
  [2, 82, 2.6, 0.03],
]
/** A river that used to be: it runs by in the south, from west to east. */
const bed = (x) => 60 + 9 * Math.sin(x * 0.045 + 0.6) + 3 * Math.sin(x * 0.12)

export function buildCountry(R, town) {
  const q = (
      (s) => () =>
        (s = (s * 16807) % 2147483647) / 2147483647
    )(4801),
    wild = makeWild(R, q, { kit: newKit, cell: 38 }),
    { at, make, stamp, taken, pick, done } = wild
  const free = (x, z, m) => {
    if (taken.some((t) => Math.hypot((x - t[0]) / (t[2] + m), (z - t[1]) / (t[3] + m)) < 1))
      return false
    // the channel and the cable keep their ground clear
    const { from, to } = CHANNEL,
      [dx, dz] = [from[0] - to[0], from[2] - to[2]],
      t = Math.max(0, Math.min(1, ((x - to[0]) * dx + (z - to[2]) * dz) / (dx * dx + dz * dz)))
    if (Math.hypot(to[0] + dx * t - x, to[2] + dz * t - z) < 1.2 + m) return false
    const { f } = STOP,
      v = (x - f.x) * Math.sin(f.a) + (z - f.z) * Math.cos(f.a)
    return !(
      Math.abs(v + 3.8) < 2.2 + m &&
      Math.abs((x - f.x) * Math.cos(f.a) - (z - f.z) * Math.sin(f.a)) < 136
    )
  }

  /* ---- the big things first ---- */
  MESAS.forEach(([x, z, a, b, h], i) => {
    // away from the town they are made of fewer pieces
    const n = Math.hypot(x, z) < 75 ? 30 : 20
    rock(at(x, z), blob(x, z, a, b, 3 + i * 7, n, 0.09), -0.05, h, {
      cx: x,
      cz: z,
      seed: 4 + i,
      band: 1.3,
    })
    taken.push([x, z, a * 1.35, b * 1.35])
  })
  // the spring
  {
    const [x, z, , , h] = MESAS[0],
      k = at(x, z)
    k.plate(blob(x - 3.2, z + 2.6, 2.5, 1.9, 8, 22, 0.08), h - 0.1, h + 0.1, {
      c: C.stone,
      ink: C.stoneI,
    })
    k.floor(blob(x - 3.2, z + 2.6, 2.1, 1.5, 8, 22, 0.08), h + 0.11, C.water2)
    for (const [u, v] of [
      [-1, 3],
      [0.8, 0.4],
      [-5.8, 0.2],
    ])
      olive(k, x + u, h, z + v, 1.1)
  }
  for (const [x, z, s, tilt] of BALANCED) {
    hoodoo(at(x, z), x, 0, z, s, tilt)
    taken.push([x, z, s * 0.8, s * 0.8])
    if (Math.hypot(x, z) < EDGE + 6) town.solids.push({ x, z, r: s * 0.7 })
  }

  /* ---- the dry bed, with its stones ---- */
  for (let x = -170; x < 170; x += 4) {
    const w = (x) => 2.6 + 0.8 * Math.sin(x * 0.2),
      k = at(x + 2, bed(x + 2)),
      quad = (a, y, c) =>
        k.solid(
          [
            [x, y, bed(x) + w(x) * a],
            [x + 4, y, bed(x + 4) + w(x + 4) * a],
            [x + 4, y, bed(x + 4) - w(x + 4) * a],
            [x, y, bed(x) - w(x) * a],
          ],
          [[0, 1, 2, 3]],
          { flat: 1, c },
        )
    quad(1, 0.01, S.top2)
    quad(0.55, 0.016, '#cbb083')
    for (const s of [-1, 1])
      k.seg([x, 0.02, bed(x) + s * w(x)], [x + 4, 0.02, bed(x + 4) + s * w(x + 4)], S.ink, 0.5)
  }
  const inBed = (x, z, m) => Math.abs(z - bed(x)) < 3.4 + m

  /* ---- and the small ---- */
  // the same trees as in the town, out of fewer pieces: there are many, and nobody comes near them
  const leaves = (k, x, y, z, r, c, sy) => k.ball(x, y, z, r, { c, ink: C.treeI, n: 7, m: 4, sy }),
    tree = (c, c2) =>
      make((k) => {
        k.cyl(0, 0, 0, 0.14, 0.1, 0.9, 5, { c: C.trunk, ink: C.woodI, rim: 0 })
        leaves(k, 0, 1.4, 0, 0.74, c, 0.8)
        leaves(k, 0.5, 1.2, 0.2, 0.46, c, 0.85)
        leaves(k, -0.4, 1.55, 0.1, 0.52, c2, 0.85)
      }),
    bush = (c) => make((k) => leaves(k, 0, 0.26, 0, 0.46, c, 0.75)),
    TREES = [tree('#9aa57c', '#adb58c'), tree(C.oli, C.oli2)],
    BUSHES = [bush('#b0ad7c'), bush('#a3a878'), bush(C.oli)],
    TALL = make((k) => cypress(k, 0, 0, 0, 1)),
    STONES = [S.rose, S.redD, S.cream].map((c) =>
      make((k) => k.ball(0, 0.12, 0, 0.32, { c, ink: S.ink, n: 6, m: 3, sy: 0.7 })),
    )
  const scatter = (n, r0, r1, m, f) => {
    for (let i = 0; i < n; i++) {
      const [t, r] = [q() * 6.283, Math.sqrt(r0 * r0 + q() * (r1 * r1 - r0 * r0))],
        [x, z] = [Math.cos(t) * r, Math.sin(t) * r]
      if (free(x, z, m) && !inBed(x, z, m)) f(x, z)
    }
  }
  scatter(100, EDGE + 2.5, 118, 1.6, (x, z) => {
    stamp(q() < 0.12 ? TALL : pick(TREES), x, -0.02, z, q() * 6, 0.9 + q() * 0.5)
    taken.push([x, z, 1.2, 1.2])
  })
  scatter(210, EDGE + 1.5, 122, 0.6, (x, z) =>
    stamp(pick(BUSHES), x, -0.02, z, q() * 6, 0.8 + q() * 0.7),
  )
  scatter(170, EDGE + 1, 122, 0.3, (x, z) => stamp(pick(STONES), x, 0, z, q() * 6, 0.6 + q() * 1.1))
  // wind lines and paler sand
  scatter(110, EDGE + 4, 120, 1, (x, z) => {
    const [a, b] = [3 + q() * 6, 1.2 + q() * 2]
    at(x, z).floor(
      blob(x, z, a, b, 2 + Math.floor(q() * 900), 16, 0.14),
      0.004 + q() * 0.004,
      q() < 0.5 ? '#ead6ac' : '#e1c697',
    )
  })
  scatter(420, EDGE + 1, 118, 0.2, (x, z) =>
    at(x, z).path(
      [
        [x - 0.12, 0.17, z],
        [x - 0.03, 0, z],
        [x, 0.21, z],
        [x + 0.04, 0, z],
        [x + 0.14, 0.15, z],
      ],
      '#b39f6c',
      0.8,
    ),
  )
  return done()
}
