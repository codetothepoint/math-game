import { disc, rrect } from '../../drawing/kit.js'
import { C } from '../town/parts.js'
import { DOCK, RAMP, YAW } from './land.js'
// Loading Dock (specs/design/world-04/port-ledger/port-myriad.md §3, §4): a platform as high as a truck's bed, four trucks
// backed up to it, and one crane beam with a hook over each. Its roof has a tooth for each truck, in the truck's color.
export const TRUCKS = [
  ['#e0564a', '#6b1a14'],
  ['#fbc84a', '#7d4a0c'],
  ['#4fb0a6', '#174b48'],
  ['#5b86c9', '#1c3259'],
]
const SHED = '#234a6b',
  STEEL = { c: '#8a97a3', ink: '#2b3640' }

export function buildDock(town) {
  const { out, slim, zone, put, solid, vol, stall, spotFrame, PORT } = town,
    { side, left, rear, win, doorway, board, aboard } = town
  const k = zone(),
    { w, d, h } = DOCK,
    f = spotFrame(DOCK.x, DOCK.z, -Math.PI / 2, 0),
    white = { f: C.white },
    crate = { c: PORT.crate, tc: PORT.crateT, ink: C.woodI },
    beam = { c: PORT.yellow, ink: C.yellowI },
    BAY = 2.4,
    bay = (i) => -3.6 + i * BAY
  put(f, () => {
    k.box(0, 0, -d / 2, w, h, d, { c: '#e4d3ae', tc: '#e6bd84', ink: PORT.stoneI })
    for (let i = 1; i < 20; i++)
      k.seg([-w / 2 + i * 0.5, h + 0.004, -d], [-w / 2 + i * 0.5, h + 0.004, 0], '#b88a52', 0.42)
    for (let i = 0; i < 20; i++)
      k.face(
        rrect(0.5, 0.2, 0, 1, -w / 2 + 0.25 + i * 0.5, h - 0.1),
        0.006,
        i % 2 ? '#2b2a33' : PORT.yellow,
      )

    // the shed at the back of it
    const [W, D, T] = [w - 0.5, 2.2, 2.75],
      ribs = (k, x0, x1) => {
        for (let x = x0; x < x1; x += 0.53) k.seg([x, 0, 0.004], [x, T, 0.004], '#5b8fbd', 0.4)
      }
    k.push().move(0, h, -4)
    k.box(0, 0, -D / 2, W, T, D, { c: '#7fb0d8', ink: SHED })
    ribs(k, -W / 2 + 0.53, W / 2)
    side(k, W / 2, (k) => {
      ribs(k, 0.4, D)
      win(k, 1.1, 0.9, 0.9, 0.95, white)
    })
    left(k, W / 2, (k) => {
      ribs(k, 0.4 - D, 0)
      win(k, -1.1, 0.9, 0.9, 0.95, white)
    })
    rear(k, D, (k) => {
      ribs(k, -W / 2 + 0.53, W / 2)
      for (const x of [-3, 0, 3]) win(k, x, 0.9, 1.3, 1, white)
    })
    doorway(k, 'shed', -2.9, 1.1, 1.95, { c: PORT.yellow, cI: C.yellowI, cs: '#d99a08', step: 0 })
    win(k, 3.1, 0.9, 1.3, 1, { ...white, box: C.wood })
    win(k, 0.4, 0.9, 1.3, 1, white)
    k.pop()
    // the saw-tooth roof
    const a = (w + 0.5) / 4,
      [z0, z1] = [-1.5, -6.5]
    for (let i = 0; i < 4; i++) {
      k.push().move(-(w + 0.5) / 2 + a * i, h + T, 0)
      k.slab(
        [
          [0, 0],
          [a, 0],
          [a, 0.12],
          [0.12, 1.15],
          [0, 1.15],
        ],
        z1,
        z0,
        {
          ...{ c: '#fdf0d0', ink: SHED, edge: 0.5 },
        },
      )
      k.solid(
        [
          [a + 0.03, 0.1, z0 + 0.14],
          [0.06, 1.26, z0 + 0.14],
          [0.06, 1.26, z1 - 0.14],
          [a + 0.03, 0.1, z1 - 0.14],
          [a + 0.03, -0.02, z0 + 0.14],
          [-0.04, 1.16, z0 + 0.14],
          [-0.04, 1.16, z1 - 0.14],
          [a + 0.03, -0.02, z1 - 0.14],
        ],
        [
          [0, 3, 2, 1],
          [4, 5, 6, 7],
          [0, 1, 5, 4],
          [1, 2, 6, 5],
          [2, 3, 7, 6],
          [3, 0, 4, 7],
        ],
        { c: TRUCKS[i][0], ink: TRUCKS[i][1], edge: 0.6 },
      )
      const pane = rrect(a * 0.34, 0.42, 0.05, 2, a * 0.27, 0.42)
      for (const [z, s] of [
        [z0, 1],
        [z1, -1],
      ]) {
        k.push().move(s < 0 ? a * 0.54 : 0, 0, z)
        if (s < 0) k.ry(Math.PI)
        k.face(pane, 0.006, C.glass)
        k.path(
          pane.map((p) => [...p, 0.01]),
          C.glassI,
          0.6,
          true,
        )
        k.pop()
      }
      k.pop()
    }
    board(k, 0, 5.72, -1.2, 5.4, 0.95, 'Loading Dock', { c: PORT.cream })
    k.push().move(0, 5.72, -1.202).ry(Math.PI)
    board(k, 0, 0, 0, 5.4, 0.95, 'Loading Dock', { c: PORT.cream })
    k.pop()
    for (const x of [-2, 2]) k.box(x, 4.3, -1.2, 0.14, 0.95, 0.14, STEEL)

    // the crane: two legs and a beam, with a hook over each truck
    for (const x of [-5.35, 5.35]) {
      k.box(x, 0, 1.6, 0.42, 5, 0.42, { ...beam, top: 0.8 })
      k.box(x, 0, 1.6, 0.8, 0.3, 1.4, STEEL)
      k.rod([x, 3.6, 1.6], [x - Math.sign(x) * 1.3, 4.95, 1.6], 0.1, 8, {
        c: '#f1b93a',
        ink: C.yellowI,
      })
    }
    k.box(0, 4.9, 1.6, 11.6, 0.5, 0.5, beam)
    for (const s of [1, -1]) {
      k.push().move(0, 0, 1.6)
      if (s < 0) k.ry(Math.PI)
      for (let i = 0; i < 14; i++) {
        const x = -5.6 + i * 0.8
        k.face(
          [
            [x, 4.96],
            [x + 0.3, 4.96],
            [x + 0.6, 5.34],
            [x + 0.3, 5.34],
          ],
          0.256,
          '#e59a1c',
        )
      }
      k.pop()
    }
    for (let i = 0; i < 4; i++) {
      const x = bay(i),
        // each at its own height. The first is just being set down on its truck, where it doesn't hide Mary or who comes to her
        y = [1.09, 2.66, 3.1, 2.5][i],
        rope = { c: '#4a2318', ink: '#4a2318', w: 0.4 }
      k.box(x, 4.72, 1.6, 0.46, 0.22, 0.56, { c: '#5f7480', ink: '#1f2d36' })
      slim.push().move(f.x, 0, f.z).ry(f.a)
      slim.rod([x, 4.72, 1.6], [x, y + 0.7, 1.6], 0.03, 5, rope)
      slim.pop()
      for (const s of [-0.55, 0.55])
        k.seg([x, y + 0.74, 1.6], [x + s, y + 0.34, 1.6], '#4a2318', 0.6)
      k.box(x, y, 1.6, 1.36, 0.34, 0.42, crate)
      for (const z of [1.386, 1.814])
        for (let j = 1; j < 5; j++) {
          const u = x - 0.68 + j * 0.272
          k.seg([u, y, z], [u, y + 0.34, z], C.woodI, 0.4)
        }
    }
    for (let i = 0; i < 4; i++) {
      k.push().move(bay(i), 0, 0.25)
      truck(k, ...TRUCKS[i], i < 2 ? 4 : 3, crate)
      k.pop()
    }
    // steps at the far end, for anyone who'd rather
    for (let i = 0; i < 3; i++)
      k.box(w / 2 + 0.18 + i * 0.36, 0, -1.4, 0.36, h - (i + 1) * 0.137, 1.2, {
        c: PORT.stone,
        ink: PORT.stoneI,
      })
  })

  // the ramp up from the square, with a rail down each side
  {
    const { x0, x1, z0, z1 } = RAMP,
      top = z1 - 0.2,
      slope = (t) => [h * t, z0 + (top - z0) * t]
    k.solid(
      [
        [x0, -0.02, z0],
        [x1, -0.02, z0],
        [x1, -0.02, z1],
        [x0, -0.02, z1],
        [x0, 0, z0],
        [x1, 0, z0],
        [x1, h, top],
        [x0, h, top],
        [x1, h, z1],
        [x0, h, z1],
      ],
      [
        [4, 7, 6, 5],
        [7, 9, 8, 6],
        [0, 4, 5, 1],
        [0, 3, 9, 7, 4],
        [1, 5, 6, 8, 2],
        [3, 2, 8, 9],
      ],
      { c: '#f0dcae', ink: PORT.stoneI, edge: 0.5 },
    )
    for (let i = 1; i < 9; i++) {
      const [y, z] = slope(i / 9)
      k.seg([x0 + 0.1, y + 0.006, z], [x1 - 0.1, y + 0.006, z], '#cfae72', 0.5)
    }
    const rail = { c: PORT.teal, ink: PORT.tealI, w: 0.6 }
    for (const x of [x0 + 0.05, x1 - 0.05]) {
      const line = []
      for (let i = 0; i <= 5; i++) {
        const [y, z] = slope(0.02 + (i / 5) * 0.96)
        slim.rod([x, y, z], [x, y + 0.8, z], 0.045, 6, rail)
        line.push([x, y + 0.8, z])
      }
      slim.tube(line, 0.05, 6, rail)
      out.solids.push({ x, z: (z0 + z1) / 2, w: 0.06, d: (z1 - z0) / 2, a: 0 })
    }
  }
  aboard(k, 13.4, 6.9, -Math.PI / 2 + 0.1, (c, w, h) => {
    c.fillStyle = '#fffaf0'
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.font = `700 ${h * 0.33}px Kalam, "Comic Sans MS", cursive`
    for (const [t, y] of [
      ['137', 0.2],
      ['÷', 0.5],
      ['4', 0.8],
    ])
      c.fillText(t, w / 2, h * y)
  })

  solid(f, -w / 2, w / 2, -d, 0)
  solid(f, w / 2, w / 2 + 1.1, -2, -0.8)
  for (let i = 0; i < 4; i++) solid(f, bay(i) - 0.9, bay(i) + 0.9, 0, 4.8)
  for (const x of [-5.35, 5.35]) solid(f, x - 0.4, x + 0.4, 0.9, 2.3)
  vol(f, -w / 2, w / 2, -d, 0, 0, h)
  vol(f, -w / 2 + 0.25, w / 2 - 0.25, -6.2, -4, h, h + 2.75)
  vol(f, -w / 2 - 0.25, w / 2 + 0.25, -6.6, -1.4, h + 2.75, h + 3.9)
  for (let i = 0; i < 4; i++) {
    vol(f, bay(i) - 0.8, bay(i) + 0.8, 0.3, 3, 0.3, 1.6)
    vol(f, bay(i) - 0.75, bay(i) + 0.75, 3, 4.6, 0.3, 1.8)
    vol(f, bay(i) - 0.68, bay(i) + 0.68, 1.4, 1.8, i ? 2.5 : 1, i ? 3.5 : 1.5)
  }
  vol(f, -5.8, 5.8, 1.35, 1.85, 4.9, 5.4)
  // You stop at the top of the ramp, where the platform begins, and Mary is in front of you. The usual view shows her as it is.
  stall('dock', 'Loading Dock', f, [-4.25, -0.9], [-5.65, -0.9], [-w / 2, w / 2, -d, 0.2, 2.6], {
    // the shed and its roof, the crane's beam, and the sign
    over: [
      [-4.75, 4.75, -6.2, -4, 3.3, 2.6],
      [-5.25, 5.25, -6.6, -1.4, 4.4, 3.3],
      [-5.8, 5.8, 1.35, 1.85, 5.4, 4.9],
      [-2.7, 2.7, -1.4, -1, 6.2, 5.2],
    ],
    ...{ face: 0, seen: YAW },
  })
  out.keepers.dock = [...f.w(-4.25, -0.9), h]
  out.serve.dock = f.w(-5.65, -2.4)
}

/** A truck with its tailgate at the origin and its cab along +z, loaded with rows of two crates. */
function truck(k, c, ink, rows, crate) {
  for (const z of [0.9, 3.35])
    for (const s of [-1, 1]) {
      k.push()
        .move(s * 0.72, 0.34, z)
        .rz(Math.PI / 2)
      k.cyl(0, -0.12, 0, 0.34, 0.34, 0.24, 14, { c: '#3a3f49', ink: '#15181e' })
      k.pop()
      k.push()
        .move(s * 0.845, 0.34, z)
        .ry((s * Math.PI) / 2)
      k.face(disc(0.17, 12), 0.01, '#fdf0d0')
      k.pop()
    }
  k.box(0, 0.42, 1.35, 1.55, 0.16, 2.7, { c: C.woodL, ink: C.woodI })
  for (const s of [-1, 1]) k.box(s * 0.74, 0.58, 1.35, 0.08, 0.3, 2.7, { c, ink })
  k.box(0, 0.58, 2.66, 1.55, 0.3, 0.08, { c, ink })
  for (let a = 0; a < 2; a++)
    for (let b = 0; b < rows; b++)
      k.box(-0.33 + a * 0.66, 0.58, 0.42 + b * 0.56, 0.6, 0.5, 0.5, { ...crate, w: 0.8 })
  k.box(0, 0.4, 3.3, 1.5, 1.35, 1.05, { c, ink, top: 0.88, topz: 0.86 })
  k.box(0, 0.4, 4, 1.36, 0.66, 0.72, { c, ink, top: 0.94 })
  const glass = rrect(1.1, 0.5, 0.1, 3, 0, 1.36)
  k.push().move(0, 0, 3.81).rx(-0.07)
  k.face(glass, 0.012, C.glass)
  k.path(
    glass.map((p) => [...p, 0.02]),
    ink,
    0.7,
    true,
  )
  k.pop()
  for (const s of [-1, 1]) {
    // a side window, and a headlamp
    k.push()
      .move(s * 0.69, 0, 3.3)
      .ry((s * Math.PI) / 2)
    k.face(rrect(0.6, 0.42, 0.08, 2, 0, 1.36), 0.02, C.glass)
    k.pop()
    k.push().move(s * 0.42, 0.74, 4.36)
    k.face(disc(0.13, 12), 0.012, '#fff3b0')
    k.path(
      disc(0.13, 12).map((p) => [...p, 0.02]),
      ink,
      0.6,
      true,
    )
    k.pop()
  }
  k.box(0, 0.36, 4.4, 1.5, 0.13, 0.12, { c: '#dfe6ef', ink: '#4f6073' })
  k.box(0, 1.75, 3.3, 0.5, 0.16, 0.3, { c: '#fff6e0', ink })
}
