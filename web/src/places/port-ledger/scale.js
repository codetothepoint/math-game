import { disc, rrect } from '../../drawing/kit.js'
import { C } from '../town/parts.js'
import { PLATE, SCALE } from './land.js'
import { chalk, roundel, sheet } from './props.js'
// Weigh Station (specs/design/world-04/port-ledger/port-myriad.md §3, §4): a long low shed under a roof that goes up and down
// like the hilly road, with the top of each wave exactly halfway between two dips. The plate in the road is its scale, and the
// dial over the door goes up a mark for each one who is on it.
export const WAVES = 5
const LONG = SCALE.w + 0.8, // the roof, from end to end
  LOW = 2.5, // its dips
  RISE = 0.7
/** How high the roof is at x, from the middle of the front. */
export const roof = (x) =>
  LOW + RISE * (0.5 + 0.5 * Math.cos(((x + LONG / 2) / (LONG / WAVES)) * Math.PI * 2))
const SKY = '#7cc7e8',
  SKYD = '#5aaed4',
  SKYI = '#1f4a6b',
  WALL = '#fff1d2',
  WALLI = '#8a5a2c',
  ORANGE = '#ff9a3d',
  ORANGEI = '#7a360b',
  RED = '#e0564a',
  STEEL = { c: '#8a97a3', ink: '#2b3640' },
  DARK = { c: '#3a3f49', ink: '#15181e' },
  GX = 2.15 // the middle of the garage

export function buildScale(town) {
  const { out, zone, put, solid, round, vol, stall, spotFrame, PORT } = town,
    { side, left, rear, win, doorway, board, aboard, backDoor, paint, apart, add } = town
  const k = zone(),
    { w: W, d: D } = SCALE,
    f = spotFrame(SCALE.x, SCALE.z, 0),
    WAVE = LONG / WAVES,
    TX = -LONG / 2 + 1.5 * WAVE, // the turret stands in a dip
    TW = 2.5,
    TH = 5.1,
    TZ = 0.8, // its front, clear of the roof's edge
    pane = { f: C.white, ink: WALLI },
    sign = { rim: ORANGE, ink: ORANGEI, c: PORT.cream }
  put(f, () => {
    k.box(0, 0, -D / 2, W, 2.3, D, { c: WALL, ink: WALLI })
    k.box(0, 0, -D / 2, W + 0.12, 0.34, D + 0.12, { c: PORT.stone, ink: PORT.stoneI })
    sheet(
      k,
      -W / 2,
      W / 2,
      48,
      -D,
      0,
      (x) => roof(x) - 0.04,
      () => 2.28,
      { c: WALL, ink: WALLI, edge: 0 },
    )
    // an orange stripe all round, and the walls in boards
    const boards = (k, x0, x1) => {
      k.face(
        [
          [x0, 0.42],
          [x1, 0.42],
          [x1, 0.72],
          [x0, 0.72],
        ],
        0.006,
        ORANGE,
      )
      for (const y of [0.42, 0.72]) k.seg([x0, y, 0.008], [x1, y, 0.008], ORANGEI, 0.45)
      for (let x = x0 + 0.52; x < x1 - 0.2; x += 0.52)
        k.seg([x, 0.72, 0.006], [x, 2.36, 0.006], '#dfc391', 0.5)
    }
    boards(k, -W / 2, W / 2)
    // the roof
    sheet(
      k,
      -LONG / 2,
      LONG / 2,
      60,
      -D - 0.4,
      0.45,
      (x) => roof(x) + 0.12,
      (x) => roof(x) - 0.06,
      {
        ...{ c: SKY, ink: SKYI },
      },
    )
    for (let i = 0; i <= WAVES * 2; i++) {
      // a light line along each top and a dark one along each dip
      const x = Math.min(LONG / 2 - 0.04, Math.max(-LONG / 2 + 0.04, -LONG / 2 + (i * WAVE) / 2)),
        y = roof(x) + 0.125
      k.seg([x, y, -D - 0.38], [x, y, 0.43], i % 2 ? SKYI : '#e4f6ff', i % 2 ? 0.55 : 1.5)
      if (i < WAVES * 2)
        for (const t of [0.17, 0.33]) {
          const u = x + t * WAVE * 0.98
          k.seg([u, roof(u) + 0.128, -D - 0.38], [u, roof(u) + 0.128, 0.43], SKYD, 0.5)
        }
    }

    /* ---- the turret with the dial ---- */
    k.box(TX, 0, TZ - 1.1, TW, TH, 2.2, { c: ORANGE, ink: ORANGEI })
    k.box(TX, 0, TZ - 1.1, TW + 0.1, 0.34, 2.3, { c: PORT.stone, ink: PORT.stoneI })
    k.box(TX, TH, TZ - 1.1, TW + 0.4, 0.14, 2.6, { c: PORT.cream, ink: ORANGEI })
    k.box(TX, TH + 0.12, TZ - 1.1, TW + 0.24, 0.76, 2.44, { c: SKY, ink: SKYI, top: 0.1 })
    k.ball(TX, TH + 0.96, TZ - 1.1, 0.17, { c: PORT.yellow, ink: C.yellowI, n: 10, m: 6 })
    k.push().move(0, 0, TZ)
    doorway(k, 'weigh', TX, 1.3, 2.1, {
      ...{ c: '#5fae5a', cI: '#1c481d', cs: '#438a40', cl: '#8fd08a', trim: PORT.cream },
    })
    // ten marks round it, 0 at the top
    const [DY, DR] = [3.72, 1.08]
    roundel(k, TX, DY, 0, DR, { rim: '#fbc84a', ink: C.yellowI, face: '#fffdf6' })
    for (let i = 0; i < 50; i++) {
      const a = (i / 50) * Math.PI * 2,
        [x, y] = [Math.sin(a), Math.cos(a)],
        r = i % 5 ? 0.83 : 0.77
      k.seg(
        [TX + x * r, DY + y * r, 0.112],
        [TX + x * 0.9, DY + y * 0.9, 0.112],
        '#4a2318',
        i % 5 ? 0.45 : 1.1,
      )
    }
    paint(k, TX, DY, 0.116, 1.5, 1.5, (c, w) => {
      c.fillStyle = '#4a2318'
      c.textAlign = 'center'
      c.textBaseline = 'middle'
      c.font = `700 ${w * 0.15}px Fredoka, "Trebuchet MS", sans-serif`
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2
        c.fillText(String(i), w * (0.5 + Math.sin(a) * 0.4), w * (0.51 - Math.cos(a) * 0.4))
      }
    })
    k.pop()
    // portholes on its other sides, above the roof
    const hole = (k, x, r) => {
      roundel(k, x, 4.2, 0, r, { rim: PORT.cream, ink: ORANGEI, face: C.glass })
      k.face(
        [
          [x - 0.26 * r, 4.2 + 0.1 * r],
          [x + 0.14 * r, 4.2 + 0.6 * r],
          [x + 0.34 * r, 4.2 + 0.56 * r],
          [x - 0.2 * r, 4.2 - 0.12 * r],
        ],
        0.112,
        '#ffffff',
      )
    }
    k.push().move(TX, 0, 0)
    side(k, TW / 2, (k) => hole(k, 1.1 - TZ, 0.36))
    left(k, TW / 2, (k) => hole(k, TZ - 1.1, 0.36))
    rear(k, 2.2 - TZ, (k) => hole(k, 0, 0.5))
    k.pop()

    /* ---- the garage, a window at each end, and the name over it ---- */
    k.slab(rrect(3.7, 2.2, 0.08, 2, GX, 1.1), -0.02, 0.1, { c: PORT.stone, ink: PORT.stoneI })
    k.face(rrect(3.3, 2, 0.04, 1, GX, 1), 0.104, '#4a3a3a')
    k.face(
      [
        [GX - 1.65, 0],
        [GX + 1.65, 0],
        [GX + 1.2, 0.62],
        [GX - 1.2, 0.62],
      ],
      0.108,
      '#cbb48c',
    )
    // a shelf at the back of it with cans, and tires on the wall
    k.face(rrect(1.3, 0.09, 0.02, 1, GX - 0.5, 1.02), 0.11, '#c98546')
    ;[PORT.red, PORT.yellow, '#7cc7bd', '#8fb8e8'].forEach((c, i) =>
      k.face(rrect(0.2, 0.26, 0.03, 1, GX - 0.98 + i * 0.32, 1.2), 0.112, c),
    )
    for (const x of [0.62, 1.12]) {
      k.face(disc(0.25, 16, GX + x, 1.12), 0.11, '#23262e')
      k.face(disc(0.12, 12, GX + x, 1.12), 0.112, '#a9b3bf')
    }
    // the roller door, most of the way up
    k.slab(rrect(3.3, 0.5, 0.03, 1, GX, 1.76), 0.1, 0.16, { c: ORANGE, ink: ORANGEI, w: 0.8 })
    for (const y of [1.68, 1.84]) k.seg([GX - 1.62, y, 0.164], [GX + 1.62, y, 0.164], ORANGEI, 0.45)
    for (const x of [GX - 1.85, GX + 1.85])
      for (let i = 0; i < 4; i++)
        k.box(x, i * 0.2, 0.2, 0.18, 0.2, 0.18, {
          ...{ c: i % 2 ? '#3a3f49' : PORT.yellow, ink: '#15181e', w: 0.6 },
        })
    win(k, -4.62, 1, 0.76, 0.95, pane)
    win(k, -0.55, 1, 0.76, 0.95, pane)
    win(k, 4.62, 1, 0.66, 0.95, pane)
    for (const x of [GX - 1.7, GX + 1.7]) k.box(x, roof(x), 0.2, 0.12, 4.1 - roof(x), 0.12, STEEL)
    board(k, GX, 3.86, 0.28, 4.6, 0.86, 'Weigh Station', sign)
    // its back shows over the roof from the land: rails across it, and the posts they are on
    for (const y of [3.62, 4.02])
      k.box(GX, y, 0.25, 4.1, 0.1, 0.06, { c: C.woodL, ink: ORANGEI, w: 0.6 })
    side(k, W / 2, (k) => {
      boards(k, 0, D)
      for (const x of [1.3, 3.2]) win(k, x, 1, 0.95, 0.95, pane)
    })
    apart(() => {
      left(k, W / 2, (k) => {
        boards(k, -D, 0)
        for (const x of [-1.3, -3.2]) win(k, x, 1, 0.95, 0.95, pane)
      })
      rear(k, D, (k) => {
        boards(k, -W / 2, W / 2)
        for (const x of [-4, -1.9, 3.9]) win(k, x, 1, 1.15, 0.95, { ...pane, box: C.wood })
        backDoor(k, 1.1, 1.05, 2, '#5fae5a', '#1c481d')
        for (const x of [-1.6, 1.6]) k.box(x, 2.5, 0.24, 0.12, 0.12, 0.5, STEEL)
        board(k, 0, 2.86, 0.46, 4.3, 0.84, 'Weigh Station', sign)
      })
    })

    // iron weights, each half the one below it, under the window
    k.push().move(-4.62, 0, 0.62)
    let y = 0
    for (const s of [0.44, 0.35, 0.28]) {
      k.cyl(0, y, 0, s, s * 0.94, s * 0.8, 14, DARK)
      k.cyl(0, y + s * 0.28, 0, s + 0.01, s, s * 0.2, 14, {
        c: '#5b6270',
        ink: DARK.ink,
        w: 0.4,
        rim: 0,
      })
      y += s * 0.8
    }
    k.box(0, y, 0, 0.26, 0.09, 0.08, DARK)
    k.pop()
  })
  aboard(k, ...f.w(-4, 1.7), f.a - 0.15, chalk(['362', '≈', '400']))

  /* ---- the scale: a plate in the road, level with it, and the needle it moves ---- */
  {
    const { x0, x1, z0, z1 } = PLATE,
      [X, Z] = [(x0 + x1) / 2, (z0 + z1) / 2],
      at = (w, d) => rrect(w, d, 0.05, 1).map(([x, z]) => [x + X, z + Z])
    k.plate(at(x1 - x0, z1 - z0), -0.05, 0.006, { c: '#3a3f49', flat: 1, edge: 0 })
    // black and yellow round the edge
    const n = 26
    for (let i = 0; i < n; i += 2)
      for (const [z, s] of [
        [z0 + 0.04, 1],
        [z1 - 0.26, 1],
      ]) {
        const u = x0 + 0.06 + (i * (x1 - x0 - 0.12)) / n,
          v = (x1 - x0 - 0.12) / n
        k.floor([[u, z], [u + v, z], [u + v * 1.9 * s, z + 0.22], [u + v * 0.9 * s, z + 0.22]].map(([x, z]) => [Math.min(x, x1 - 0.05), z]), 0.009, PORT.yellow) // prettier-ignore
      }
    k.plate(at(x1 - x0 - 0.16, z1 - z0 - 0.62), 0, 0.012, { c: '#c3ced8', flat: 1, edge: 0 })
    k.path(
      at(x1 - x0 - 0.16, z1 - z0 - 0.62).map(([x, z]) => [x, 0.014, z]),
      '#4f6073',
      0.6,
      true,
    )
    k.seg([X, 0.014, z0 + 0.34], [X, 0.014, z1 - 0.34], '#4f6073', 0.6)
    // a tread, so that wheels don't slip on it in the rain
    for (let i = 0; i < 16; i++)
      for (let j = 0; j < 8; j++) {
        const [x, z] = [x0 + 0.38 + i * 0.296, z0 + 0.52 + j * 0.31],
          s = (i + j) % 2 ? 1 : -1
        k.seg([x - 0.06, 0.014, z - 0.06 * s], [x + 0.06, 0.014, z + 0.06 * s], '#8d9cab', 0.55)
      }
    // the strip its cable runs under, from the plate to the dial
    const cx = SCALE.x + TX - 0.95,
      [from, turn] = [SCALE.z + TZ + 0.1, z0 + 0.7],
      // down from the dial and round the corner into the plate, clear of the door
      edge = (s) => [
        [cx + s, from],
        [cx + s, turn - s],
        [x0, turn - s],
      ]
    // it is bent, so it is laid in two pieces
    for (const i of [0, 1]) {
      const [p, q] = [edge(0.09), edge(-0.09)]
      k.floor([p[i], p[i + 1], q[i + 1], q[i]], 0.01, '#c3ced8')
    }
    for (const s of [-0.09, 0.09])
      k.path(
        edge(s).map(([x, z]) => [x, 0.012, z]),
        '#4f6073',
        0.5,
      )

    const needle = add(
      (k) => {
        k.slab(
          [
            [-0.05, -0.24],
            [0.05, -0.24],
            [0.07, 0.1],
            [0, 0.76],
            [-0.07, 0.1],
          ],
          0,
          0.04,
          { c: RED, ink: C.redI, w: 0.6 },
        )
        k.slab(disc(0.12, 12), 0, 0.07, { c: PORT.yellow, ink: C.yellowI, w: 0.6 })
      },
      ...f.w(TX, TZ + 0.13).flatMap((v, i) => (i ? [3.72, v] : [v])),
    )
    out.needle = needle
    let shown = 0,
      speed = 0
    out.moving.push((_, dt, who) => {
      const on = who.filter(
          (p) => !p.inside && p.x > x0 && p.x < x1 && p.z > z0 && p.z < z1,
        ).length,
        mark = Math.min(9, on),
        s = Math.min(0.05, dt ?? 0.016)
      // it overshoots a little and comes to rest, as a needle does
      speed += ((mark - shown) * 60 - speed * 7) * s
      shown += speed * s
      needle.rotation.z = (-shown / 10) * Math.PI * 2
    })
  }

  /* ---- Guillermo's tow truck, beside the shed ---- */
  const t = spotFrame(SCALE.x + W / 2 + 3.2, SCALE.z + 0.35, 0)
  put(t, () => towTruck(k))
  put(f, () => {
    // and two pairs of tires for it
    for (const [x, z, n] of [
      [W / 2 + 0.85, -0.45, 3],
      [W / 2 + 0.85, -1.4, 2],
    ])
      for (let i = 0; i < n; i++)
        k.lathe(
          x,
          i * 0.24,
          z,
          [
            [0.24, 0.02],
            [0.38, 0],
            [0.42, 0.12],
            [0.38, 0.24],
            [0.24, 0.22],
            [0.2, 0.12],
          ],
          14,
          { ...DARK, w: 0.7 },
        )
  })

  solid(f, -W / 2 - 0.1, W / 2 + 0.1, -D - 0.1, 0.12)
  solid(f, TX - TW / 2 - 0.05, TX + TW / 2 + 0.05, 0.12, TZ + 0.12)
  round(f, -4.62, 0.62, 0.46)
  round(f, W / 2 + 0.85, -0.45, 0.42)
  round(f, W / 2 + 0.85, -1.4, 0.42)
  solid(t, -0.95, 0.95, -2.35, 2.35)
  vol(f, -W / 2, W / 2, -D, 0, 0, 2.5)
  vol(f, -W / 2 - 0.4, W / 2 + 0.4, -D - 0.4, 0.4, 2.45, 3.1)
  vol(f, TX - TW / 2, TX + TW / 2, TZ - 2.2, TZ, 0, TH + 0.2)
  vol(t, -0.85, 0.85, -0.2, 2.2, 0.3, 1.6)
  vol(t, -0.85, 0.85, -2.2, -0.2, 0.3, 1)
  stall('weigh', 'Weigh Station', f, [TX, TZ], [TX, TZ + 1.4], [-W / 2, W / 2, -D, 0.2, 2.5], {
    over: [
      [-W / 2 - 0.4, W / 2 + 0.4, -D - 0.4, 0.4, 3.3, 2.5],
      [TX - TW / 2, TX + TW / 2, TZ - 2.2, TZ + 0.1, TH + 0.8, 3.3],
      [GX - 2.3, GX + 2.3, 0.2, 0.45, 4.3, 3.3],
    ],
    ...{ dw: 1.3, dh: 2.1 },
  })
  out.keepers.weigh = f.w(TX + 1.7, 1.9)
  out.serve.weigh = f.w(TX + 1.9, 3.25)
}

/** A tow truck in the middle of the plane, its cab toward +z and its hook behind. */
function towTruck(k) {
  const paint = { c: ORANGE, ink: ORANGEI },
    white = { c: '#fff6e0', ink: ORANGEI }
  for (const z of [-1.25, 1.35])
    for (const s of [-1, 1]) {
      k.push()
        .move(s * 0.76, 0.4, z)
        .rz(Math.PI / 2)
      k.cyl(0, -0.13, 0, 0.4, 0.4, 0.26, 16, DARK)
      k.pop()
      k.push()
        .move(s * 0.895, 0.4, z)
        .ry((s * Math.PI) / 2)
      k.face(disc(0.22, 14), 0.008, '#fdf0d0')
      k.face(disc(0.08, 10), 0.012, '#8a97a3')
      k.pop()
    }
  k.box(0, 0.42, -1.05, 1.62, 0.3, 2.3, paint)
  k.box(0, 0.72, -1.05, 1.5, 0.05, 2.2, { c: '#cbb48c', ink: ORANGEI, w: 0.6 })
  for (const s of [-1, 1]) k.box(s * 0.75, 0.72, -1.05, 0.12, 0.16, 2.3, white)
  // the cab, the hood and what is on them
  k.box(0, 0.42, 0.66, 1.62, 1.5, 1.2, { ...paint, top: 0.86, topz: 0.84 })
  k.box(0, 0.42, 1.65, 1.5, 0.78, 0.9, { ...paint, top: 0.94 })
  k.box(0, 0.86, 1.66, 1.56, 0.12, 0.84, white)
  const glass = rrect(1.16, 0.52, 0.1, 3, 0, 1.52)
  k.push().move(0, 0, 1.33).rx(-0.065)
  k.face(glass, 0.012, C.glass)
  k.path(
    glass.map((p) => [...p, 0.02]),
    ORANGEI,
    0.7,
    true,
  )
  k.pop()
  const rear = rrect(1, 0.42, 0.08, 2, 0, 1.54)
  k.push().move(0, 0, 0.033).ry(Math.PI).rx(-0.064)
  k.face(rear, 0.012, C.glass)
  k.path(
    rear.map((p) => [...p, 0.02]),
    ORANGEI,
    0.6,
    true,
  )
  k.pop()
  for (const s of [-1, 1]) {
    k.push()
      .move(s * 0.81, 0, 0.66)
      .ry((s * Math.PI) / 2)
      .rx(-0.075)
    k.face(rrect(0.72, 0.46, 0.08, 2, 0, 1.52), 0.05, C.glass)
    k.path(
      rrect(0.72, 0.46, 0.08, 2, 0, 1.52).map((p) => [...p, 0.054]),
      ORANGEI,
      0.6,
      true,
    )
    k.path(
      rrect(0.84, 1.16, 0.08, 2, 0, 1.2).map((p) => [...p, 0.046]),
      ORANGEI,
      0.45,
      true,
    )
    k.pop()
    k.push().move(s * 0.46, 0.76, 2.1)
    k.slab(disc(0.15, 12), -0.02, 0.05, { c: '#fff3b0', ink: ORANGEI, w: 0.7 })
    k.pop()
  }
  k.box(0, 0.4, 2.2, 1.66, 0.16, 0.16, { c: '#dfe6ef', ink: '#4f6073' })
  for (let i = 0; i < 4; i++)
    k.seg([-0.24, 0.62 + i * 0.07, 2.108], [0.24, 0.62 + i * 0.07, 2.108], ORANGEI, 0.5)
  k.box(0, 1.9, 0.66, 0.9, 0.08, 0.3, STEEL)
  for (const s of [-1, 1])
    k.cyl(s * 0.26, 1.97, 0.66, 0.12, 0.1, 0.2, 10, { c: '#ffd45e', ink: C.yellowI })
  // the boom and the hook
  const boom = { c: '#fbc84a', ink: C.yellowI }
  k.box(0, 0.76, -0.7, 0.6, 0.4, 0.6, STEEL)
  for (const s of [-1, 1]) {
    k.rod([s * 0.34, 0.76, -0.6], [s * 0.08, 2.15, -2.15], 0.065, 7, boom)
    k.rod([s * 0.3, 0.76, -1.75], [s * 0.18, 1.55, -1.5], 0.05, 6, boom)
  }
  k.rod([-0.14, 2.15, -2.15], [0.14, 2.15, -2.15], 0.11, 10, STEEL)
  k.seg([0, 1.1, -0.7], [0, 2.24, -2.12], '#4a2318', 0.6)
  k.seg([0, 2.15, -2.26], [0, 1.42, -2.26], '#4a2318', 0.8)
  k.tube(
    [
      [0, 1.42, -2.26],
      [0, 1.24, -2.26],
      [0, 1.12, -2.33],
      [0, 1.1, -2.43],
      [0, 1.2, -2.49],
    ],
    0.045,
    6,
    { c: RED, ink: C.brickI, w: 0.6 },
  )
}
