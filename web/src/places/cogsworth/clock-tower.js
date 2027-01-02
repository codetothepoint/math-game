import * as THREE from 'three'
import { disc, rrect } from '../../drawing/kit.js'
import { C } from '../town/parts.js'
import { FACE, TOWER } from './land.js'
import { WHEEL, brassCog, chalk } from './parts.js'
// Clock Tower (specs/design/world-04/cogsworth/evenwheel.md §3, §4): the tallest thing in the town, with one big face as low
// on it as its name leaves room for, so that it can be seen from near by; its works on the outside of the wall over that; and a bell in
// an open belfry under a copper roof gone green. Its low workshop leans on it.

/** The three brass cogs on the wall, tooth in tooth: how many teeth, and where. Once round for the big one is four times for the small one. */
const TOOTH_SIZE = 0.0325
const spread = [
  { teeth: 40, a: 0 },
  { teeth: 20, a: 0.36 },
  { teeth: 10, a: -1.0 },
]
export const WORKS = spread.reduce((all, { teeth, a }, i) => {
  const r = teeth * TOOTH_SIZE,
    last = all[i - 1]
  // the first tooth points east on each; turned so far, a tooth of one lies in a gap of the last
  if (!last) return [{ teeth, r, x: -0.78, y: 9.12, turn: 0, way: -1 }]
  const share = ((a - last.turn) * last.teeth) / (2 * Math.PI)
  return [
    ...all,
    {
      ...{
        teeth,
        r,
        x: last.x + Math.cos(a) * (last.r + r),
        y: last.y + Math.sin(a) * (last.r + r),
      },
      turn: a + Math.PI - ((0.5 - share) * 2 * Math.PI) / teeth,
      way: -last.way,
    },
  ]
}, [])
/** How far each has turned after so many seconds: the big one takes 40 for once round. */
export const turned = ({ teeth, way }, t) => (way * t * 2 * Math.PI) / teeth
/** The clock shows ten past ten when someone comes, and an hour goes by in four minutes. */
export const hands = (t) => {
  const hours = 10 + 1 / 6 + t / 240
  return { hour: (-hours * Math.PI) / 6, minute: -hours * 2 * Math.PI }
}

const H = 10.9, // to the floor of the belfry
  BELL = 14.2, // to the top of its arches
  ROOF = 3.9

export function buildClockTower(town) {
  const { out, zone, slim, put, solid, round, vol, stall, spotFrame } = town,
    { win, doorway, board, aboard, backDoor, bricks, side, left, rear, apart } = town
  const k = zone(),
    { w: W, d: D } = TOWER,
    f = spotFrame(TOWER.x, TOWER.z, TOWER.a),
    S = 4.7, // the shaft, a little narrower than its foot
    IN = (W - S) / 2,
    brick = { c: WHEEL.brick, ink: C.brickI },
    trim = { c: WHEEL.cream, ink: C.stoneL },
    copper = { c: WHEEL.green, ink: WHEEL.greenI },
    pane = { f: C.white, ink: C.stoneL, arch: 1 }

  put(f, () => {
    k.box(0, 0, -D / 2, W + 0.3, 0.5, D + 0.3, { c: C.stone, ink: C.stoneL })
    k.box(0, 0.4, -D / 2, S, H - 0.4, S, brick)
    // corner stones, long and short by turns, and bands of stone between its floors
    for (const x of [-S / 2, S / 2])
      for (const z of [-IN, -IN - S])
        for (let i = 0; i < 21; i++) {
          const long = i % 2 ? 0.62 : 0.42
          k.box(
            x - Math.sign(x) * (long / 2 - 0.06),
            ...[0.5 + i * 0.49, z + (z < -1 ? 1 : -1) * (long / 2 - 0.06), long, 0.4, long],
            { ...trim, edge: 0.4, w: 0.6 },
          )
        }
    for (const y of [3.2, 7.46]) k.box(0, y, -D / 2, S + 0.2, 0.2, S + 0.2, trim)
    const wall = (k, y0, y1, n) => bricks(k, -S / 2 + 0.6, S / 2 - 0.6, y0, y1, 0.006, n)

    /* ---- the front ---- */
    k.push().move(0, 0, -IN)
    wall(k, 0.6, 3.1, 14)
    wall(k, 3.5, 7.4, 20)
    k.push().move(0, 0, IN + 0.02)
    k.box(-0.9, 0, -0.14, 2.1, 2.62, 0.3, trim)
    doorway(k, 'clock', -0.9, 1.3, 2.2, {
      ...{ c: WHEEL.green, cI: WHEEL.greenI, cs: '#2c6b5b', cl: WHEEL.greenL, trim: WHEEL.brass },
    })
    k.pop()
    win(k, 1.05, 1.05, 0.95, 1.35, { ...pane, box: WHEEL.green })
    // a board behind the works, and the shafts they turn on
    k.slab(rrect(4.1, 2.72, 0.16, 3, -0.03, 9.1), 0, 0.09, { c: '#7d5136', ink: C.woodI })
    for (let y = 8.12; y < 10.4; y += 0.45)
      k.seg([-2.05, y, 0.094], [1.98, y, 0.094], '#6a4129', 0.5)
    // from the big cog down to the clock
    k.rod([-0.78, 7, 0.16], [-0.78, 9.12, 0.16], 0.07, 8, { c: '#8a97a3', ink: '#2b3640' })
    face(k)
    k.pop()

    /* ---- the other three sides ---- */
    const flank = (k) => {
      wall(k, 0.7, 3.1, 14)
      wall(k, 3.5, 7.3, 22)
      wall(k, 7.8, 10.4, 16)
      win(k, 0, 4.4, 1.15, 1.85, pane)
      for (const x of [-0.85, 0.85]) win(k, x, 7.96, 0.8, 1.9, pane)
    }
    side(k, S / 2, (k) => {
      k.push().move(D / 2, 0, 0)
      flank(k)
      k.pop()
    })
    apart(() => {
      left(k, S / 2, (k) => {
        k.push().move(-D / 2, 0, 0)
        flank(k)
        win(k, 0, 1, 1.15, 1.5, { ...pane, box: WHEEL.green })
        k.pop()
      })
      rear(k, D - IN, (k) => {
        wall(k, 0.7, 3.1, 14)
        wall(k, 7.8, 10.4, 16)
        k.box(-0.6, 0, 0.1, 1.5, 2.3, 0.3, trim)
        k.push().move(0, 0, 0.26)
        backDoor(k, -0.6, 1.1, 2.05, WHEEL.green, WHEEL.greenI)
        k.pop()
        board(k, 0, 3.05, 0.24, 4, 0.82, 'Clock Tower', SIGN)
        win(k, 0, 7.96, 1.15, 1.9, pane)
        // at the back of the face, a round window of colored glass: twelve panes
        k.slab(disc(1.3, 28, 0, FACE.y), -0.02, 0.12, { c: WHEEL.cream, ink: C.stoneL })
        for (let i = 0; i < 12; i++) {
          const t = (i * Math.PI) / 6
          k.face(disc(1.08, 4, 0, FACE.y, t, t + Math.PI / 6), 0.125, ['#bfe6f5', '#ffe9a0', '#9fd8c8'][i % 3]) // prettier-ignore
          k.seg([0, FACE.y, 0.13], [Math.cos(t) * 1.08, FACE.y + Math.sin(t) * 1.08, 0.13], C.stoneL, 0.8) // prettier-ignore
        }
        k.path(disc(1.08, 28, 0, FACE.y).map((p) => [...p, 0.13]), C.stoneL, 0.8, true) // prettier-ignore
      })
    })

    /* ---- the belfry, open on all sides, and the roof ---- */
    k.box(0, H - 0.34, -D / 2, S + 0.3, 0.2, S + 0.3, trim)
    k.box(0, H - 0.14, -D / 2, S + 0.7, 0.24, S + 0.7, trim)
    k.box(0, H + 0.1, -D / 2, S + 0.1, 0.42, S + 0.1, brick)
    for (const turn of [0, 1, 2, 3]) {
      k.push()
        .move(0, 0, -D / 2)
        .ry((turn * Math.PI) / 2)
      k.box(-S / 2 + 0.34, H + 0.5, S / 2 - 0.34, 0.66, BELL - H - 0.5, 0.66, brick)
      k.box(-S / 2 + 0.34, H + 0.5, S / 2 - 0.34, 0.8, 0.16, 0.8, trim)
      // an arch from each pier to the next
      const r = S / 2 - 0.66,
        top = BELL - H,
        p = [[-r - 0.02, top + 0.02], [-r - 0.02, top - 1.2]] // prettier-ignore
      for (let i = 0; i <= 14; i++) {
        const t = Math.PI - (i / 14) * Math.PI
        p.push([Math.cos(t) * r, top - 1.18 + Math.sin(t) * 0.96])
      }
      p.push([r + 0.02, top - 1.2], [r + 0.02, top + 0.02])
      k.push().move(0, H, S / 2 - 0.5)
      bow(k, p, brick)
      k.pop()
      k.pop()
    }
    k.box(0, BELL, -D / 2, S + 0.3, 0.2, S + 0.3, trim)
    k.push().move(0, BELL + 0.2, -D / 2)
    const eave = (S / 2 + 0.55) * Math.SQRT2
    k.lathe(
      0,
      0,
      0,
      [
        [eave, 0],
        [eave, 0.14],
        [eave * 0.78, 0.5],
        [eave * 0.52, 1.5],
        [eave * 0.26, 2.9],
        [0.12, ROOF],
      ],
      4,
      { ...copper, smooth: 0, edge: 0.7, turn: Math.PI / 4, crease: 0.995 },
    )
    // seams down each side of it
    for (const turn of [0, 1, 2, 3]) {
      k.push().ry((turn * Math.PI) / 2)
      for (const u of [-0.6, -0.2, 0.2, 0.6]) {
        const p = [[eave, 0.14], [eave * 0.78, 0.5], [eave * 0.52, 1.5], [eave * 0.26, 2.9]] // prettier-ignore
        k.path(
          p.map(([r, y]) => [(u * r) / Math.SQRT2, y + 0.012, r / Math.SQRT2 + 0.012]),
          '#2c6b5b',
          0.55,
        )
      }
      k.pop()
    }
    k.ball(0, ROOF + 0.12, 0, 0.2, { c: WHEEL.brass, ink: WHEEL.brassI, n: 10, m: 7 })
    k.pop()

    board(k, 0, 3.04, 0.12, 4.1, 0.76, 'Clock Tower', SIGN)
    workshop(k, town)
  })
  // a cog for a weathercock
  slim
    .push()
    .move(...at3(f, 0, BELL + ROOF + 0.4, -D / 2))
    .ry(YAW_VANE)
  {
    const iron = { c: '#3d6a72', ink: C.tealI, w: 0.7 }
    slim.rod([0, 0, 0], [0, 0.95, 0], 0.045, 6, iron)
    slim.rod([-0.75, 0.5, 0], [0.7, 0.5, 0], 0.035, 5, iron)
    slim.slab([[0.68, 0.34], [1, 0.5], [0.68, 0.66]], -0.03, 0.03, { c: WHEEL.brass, ink: WHEEL.brassI, w: 0.7 }) // prettier-ignore
    slim.slab([[-0.95, 0.34], [-0.6, 0.42], [-0.6, 0.58], [-0.95, 0.66], [-0.82, 0.5]], -0.03, 0.03, { c: WHEEL.brass, ink: WHEEL.brassI, w: 0.7 }) // prettier-ignore
    slim.push().move(0, 1.2, 0).size(0.9)
    brassCog(slim, 12, 0.34, { z0: -0.04, z1: 0.04, spokes: 4 })
    slim.pop()
  }
  slim.pop()

  moving(town, f, IN)
  aboard(k, ...f.w(-2.55, 1.1), f.a + 0.3, chalk(['3, 7,', '11, 15,', '19']))

  solid(f, -W / 2 - 0.16, W / 2 + 0.16, -D - 0.16, 0.16)
  solid(f, W / 2 + 0.1, W / 2 + 3.2, -4.3, -0.85)
  round(f, W / 2 + 1.1, 0.15, 0.62)
  vol(f, -S / 2, S / 2, -D, 0, 0, H)
  vol(f, -S / 2 - 0.3, S / 2 + 0.3, -D - 0.2, 0.2, H, BELL + 1)
  vol(f, -1.7, 1.7, -D / 2 - 1.7, -D / 2 + 1.7, BELL + 1, BELL + 2.4)
  vol(f, W / 2, W / 2 + 3.1, -4.2, -0.9, 0, 2.7)
  stall('clock', 'Clock Tower', f, [-0.9, 0.05], [-0.9, 1.45], [-W / 2, W / 2, -D, 0.2, H], {
    over: [
      [-2.7, 2.7, -D - 0.2, 0.2, BELL + 0.6, H],
      [-1.8, 1.8, -D / 2 - 1.8, -D / 2 + 1.8, BELL + 2.4, BELL + 0.6],
      [W / 2, W / 2 + 3.1, -4.2, -0.8, 2.9, 0.01],
    ],
    ...{ dw: 1.3, dh: 2.2 },
  })
  out.keepers.clock = f.w(1.15, 1.35)
  out.serve.clock = f.w(1.3, 2.7)
}
const SIGN = { rim: WHEEL.brass, ink: WHEEL.brassI, c: WHEEL.cream, t: WHEEL.greenI },
  YAW_VANE = 0.5
const at3 = (f, u, y, v) => {
  const [x, z] = f.w(u, v)
  return [x, y, z]
}

/** A flat piece with a curve cut out of its underside: p goes along the top corners and the curve. */
function bow(k, p, o) {
  const [a, b, ...rest] = p,
    end = rest.pop(),
    foot = rest.pop(),
    top = a[1],
    under = [b, ...rest, foot]
  under.slice(1).forEach((q, i) => {
    const l = under[i]
    if (q[0] - l[0] < 0.001) return
    k.slab([[l[0], l[1]], [q[0], q[1]], [q[0], top], [l[0], top]], 0, 0.42, { ...o, flat: 1, edge: 0 }) // prettier-ignore
    for (const z of [0, 0.42]) k.seg([...l, z], [...q, z], o.ink, 0.7)
  })
  for (const z of [0, 0.42]) k.seg([a[0], top, z], [end[0], top, z], o.ink, 0.7)
}

/** The clock's face, all but its hands. */
function face(k) {
  const { y, r } = FACE,
    ring = (r, z, c, w) => k.path(disc(r, 40, 0, y).map((p) => [...p, z]), c, w, true) // prettier-ignore
  k.slab(disc(r + 0.26, 40, 0, y), -0.02, 0.14, { c: WHEEL.green, ink: WHEEL.greenI })
  k.slab(disc(r + 0.08, 40, 0, y), 0.14, 0.2, { c: WHEEL.brass, ink: WHEEL.brassI, w: 0.7 })
  k.face(disc(r, 40, 0, y), 0.206, '#fffdf4')
  ring(r, 0.21, WHEEL.brassI, 0.7)
  ring(r * 0.8, 0.21, '#d9c79a', 0.6)
  for (let i = 0; i < 60; i++) {
    const t = (i * Math.PI) / 30,
      [s, c] = [Math.sin(t), Math.cos(t)],
      hour = i % 5 === 0
    if (!hour)
      k.seg([s * r * 0.9, y + c * r * 0.9, 0.212], [s * r * 0.96, y + c * r * 0.96, 0.212], '#7a6a5a', 0.6) // prettier-ignore
    else {
      k.push().move(0, y, 0).rz(-t)
      k.face(rrect(i % 15 ? 0.11 : 0.17, r * 0.24, 0.03, 1, 0, r * 0.82), 0.213, i % 15 ? '#2c4a55' : WHEEL.red) // prettier-ignore
      k.pop()
    }
  }
}

/** The low workshop at the tower's side, with a copper roof, and cogs that wait to be mended against its wall. */
function workshop(k, { win, bricks, side, rear, apart }) {
  const x = TOWER.w / 2 + 1.55,
    [w, d] = [3, 3.3],
    H = 2.25,
    trim = { c: WHEEL.cream, ink: C.stoneL }
  k.push().move(x, 0, -0.95)
  k.box(0, 0, -d / 2, w, H, d, { c: WHEEL.brick, ink: C.brickI })
  k.box(0, 0, -d / 2, w + 0.16, 0.36, d + 0.16, { c: C.stone, ink: C.stoneL })
  bricks(k, -w / 2 + 0.1, w / 2 - 0.1, 0.5, H - 0.1, 0.006, 12)
  win(k, 0, 0.85, 1.7, 1.05, { f: C.white, ink: C.stoneL })
  side(k, w / 2, (k) => {
    k.push().move(d / 2, 0, 0)
    bricks(k, -d / 2 + 0.1, d / 2 - 0.1, 0.5, H - 0.1, 0.006, 12)
    win(k, 0, 0.85, 1.3, 1.05, { f: C.white, ink: C.stoneL })
    k.pop()
  })
  apart(() =>
    rear(k, d, (k) => {
      bricks(k, -w / 2 + 0.1, w / 2 - 0.1, 0.5, H - 0.1, 0.006, 12)
      win(k, 0, 0.85, 1.3, 1.05, { f: C.white, ink: C.stoneL })
    }),
  )
  // its roof runs down from the tower's wall
  k.slab([[-w / 2, H], [w / 2, H], [-w / 2, H + 0.95]], -d, 0, { c: WHEEL.brick, ink: C.brickI }) // prettier-ignore
  const a = Math.atan2(0.95, w),
    L = Math.hypot(w, 0.95) + 0.36
  k.push()
    .move(-w / 2, H + 1, -d / 2)
    .rz(-a)
  k.box(L / 2, 0, 0, L, 0.16, d + 0.5, { c: WHEEL.green, tc: WHEEL.greenL, ink: WHEEL.greenI })
  for (let i = 1; i < 6; i++) {
    const z = -(d + 0.5) / 2 + ((d + 0.5) * i) / 6
    k.seg([0, 0.165, z], [L, 0.165, z], '#2c6b5b', 0.6)
  }
  k.pop()
  k.box(0, H - 0.12, -d / 2, w + 0.1, 0.14, d + 0.1, { ...trim, w: 0.7 })
  k.pop()
  // cogs in for repair
  k.push()
    .move(TOWER.w / 2 + 0.75, 0.62, 0.02)
    .rx(-0.26)
  brassCog(k, 16, 0.52, { z0: 0, z1: 0.13, c: '#f1c862', spokes: 4 })
  k.pop()
  k.push()
    .move(TOWER.w / 2 + 1.62, 0.36, 0.05)
    .rx(-0.3)
  brassCog(k, 11, 0.3, { z0: 0, z1: 0.12, c: '#c9d3da', spokes: 3 })
  k.pop()
}

/** What moves: the works, the hands and the bell. */
function moving({ out, add }, f, back) {
  const on = (y, v, g) => {
    const [x, z] = f.w(0, v)
    g.position.set(x, y, z)
    g.rotation.y = f.a
  }
  const cogs = WORKS.map(({ teeth, r, x, y }, i) => {
    const g = add((k) =>
      brassCog(k, teeth, r, {
        ...{ z0: 0.17, z1: 0.26, spokes: [6, 5, 3][i], c: [WHEEL.brass, '#f1c862', '#e58f4a'][i] },
      }),
    )
    const [u, v] = f.w(x, -back)
    g.position.set(u, y, v)
    g.rotation.y = f.a
    return g
  })
  const hand = (w, l, z, c) =>
      add((k) => {
        k.slab([[-w * 0.6, -l * 0.18], [w * 0.6, -l * 0.18], [w, l * 0.62], [0, l], [-w, l * 0.62]], z, z + 0.05, { c, ink: '#13212c', w: 0.7 }) // prettier-ignore
        k.slab(disc(w * 1.6, 12), z, z + 0.07, { c, ink: '#13212c', w: 0.7 })
      }),
    hour = hand(0.13, FACE.r * 0.56, 0.23, '#2c4a55'),
    minute = hand(0.09, FACE.r * 0.84, 0.3, WHEEL.red)
  on(FACE.y, -back, hour)
  on(FACE.y, -back, minute)
  // the bell hangs from a beam, and sways a little, as if it had just rung
  const bell = new THREE.Group(),
    b = add((k) => {
      k.lathe(0, -2.3, 0, [[0.98, 0], [0.9, 0.12], [0.68, 0.42], [0.58, 0.95], [0.4, 1.22], [0.12, 1.32]], 18, { c: WHEEL.brass, ink: WHEEL.brassI, bands: [WHEEL.brassL, WHEEL.brass, WHEEL.brass, WHEEL.brassL] }) // prettier-ignore
      k.cyl(0, -1.02, 0, 0.09, 0.09, 1.05, 8, { c: '#7a4a1c', ink: WHEEL.brassI })
      k.ball(0, -2.36, 0, 0.17, { c: '#7a4a1c', ink: WHEEL.brassI, n: 8, m: 6 })
    })
  out.root.remove(b)
  bell.add(b)
  out.root.add(bell)
  bell.rotation.order = 'YXZ'
  on(BELL - 0.12, -TOWER.d / 2, bell)
  const beam = add((k) => k.box(0, -0.12, 0, 3.6, 0.2, 0.26, { c: C.woodD, ink: C.woodI }))
  on(BELL - 0.06, -TOWER.d / 2, beam)
  out.moving.push((t) => {
    cogs.forEach((g, i) => (g.rotation.z = WORKS[i].turn + turned(WORKS[i], t)))
    const { hour: h, minute: m } = hands(t)
    hour.rotation.z = h
    minute.rotation.z = m
    // it swings hard when the clock strikes (the mouse's game, or noon, sets how hard)
    const { swing } = out.clock
    bell.rotation.x = Math.sin(t * 1.5) * 0.08 * (1 - swing) + Math.sin(t * 7) * 0.5 * swing
  })
  // mouse: it is out. noon: it is being struck, or will be
  out.clock = {
    mouse: false,
    noon: false,
    f,
    cogs,
    hour,
    minute,
    bell,
    swing: 0,
    face: { ...FACE, z: -back + 0.21 },
  }
}
