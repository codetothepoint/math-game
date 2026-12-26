import * as THREE from 'three'
import { Kit, arch, ccw, disc, rrect } from '../../drawing/kit.js'
// Hearthbake, a sample: the buildings, the ground, the river and the small moving things. One unit is about a metre and a bit.
// How it grew: the farm road from the south-west met the river at its one good crossing. The square is where the two roads and the mill lane meet.
const C = {
  grass: '#a5d48c',
  grass2: '#8fc578',
  grassD: '#6db56a',
  path: '#f6e3b9',
  path2: '#edd09a',
  pathL: '#cfa873',
  stone: '#efe2c8',
  stoneS: '#d8c29c',
  stoneL: '#8a6a45',
  cream: '#fdf0d0',
  creamS: '#f0d9a8',
  brick: '#d0644a',
  brickL: '#dd7a59',
  brickD: '#b54d37',
  brickI: '#5d2114',
  wood: '#d39351',
  woodL: '#f0c48b',
  woodD: '#a5642f',
  woodI: '#5e3112',
  teal: '#4fb0a6',
  tealD: '#3a8d86',
  tealI: '#174b48',
  glass: '#c9edfb',
  glassI: '#3b6f86',
  leaf: '#6fbb63',
  leafL: '#98d67c',
  leafD: '#4f9f57',
  leafI: '#23582d',
  dark: '#4a2114',
  white: '#fffdf6',
  red: '#e0564a',
  redI: '#6b1a14',
  yellow: '#fbc84a',
  yellowI: '#7d4a0c',
  water: '#5fb8e2',
}
const sm = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}
export const PLAZA = { x: 0, z: 1, r: 3.4 }
const RISE = 0.42,
  WALL = -6.8, // where its wall is, in front of the square
  STAIR = { x0: -1, x1: 3.1, d: 1.0 },
  RAMP = { x0: 4.4, x1: 8.4, z: 0 },
  WIDE = 4.6
export const bankL = (z) =>
    25.2 +
    2.1 * Math.sin(z * 0.1 + 0.43) +
    3 * Math.sin(z * 0.035 - 0.3) -
    (z < -18.5 ? 0.11 * (-18.5 - z) ** 1.35 : 0) +
    (z > 33.5 ? 0.09 * (z - 33.5) ** 1.3 : 0),
  bankR = (z) => bankL(z) + WIDE
export const BRIDGE = { z: 3.9, w: 1.9, h: 0.36, x0: bankL(3.9) - 2.6, x1: bankR(3.9) + 2.6 },
  ease = (a, b, x) => {
    const t = Math.min(1, Math.max(0, (x - a) / (b - a)))
    return t * 0.75 + t * t * (3 - 2 * t) * 0.25
  } // every slope here is one a wheelchair could take
// the Rise: a shelf of higher ground north of the square, held up by a stone wall that runs out to nothing at both ends
const wallZ = (x) =>
    x < -2.6
      ? WALL - 0.8 * (1 - Math.cos((x + 2.6) * 0.23))
      : x > 9.8
        ? WALL + 1.3 * Math.sin((x - 9.8) * 0.32)
        : WALL,
  rise = (x, z) =>
    RISE *
    ease(-25.4, -16.6, x) *
    (1 - ease(14.7, 20.7, x)) *
    sm(-35.4, -27.6, z) *
    sm(0.2, 3.2, bankL(z) - x)
// how far back from the wall the paving in front of the shops goes
const pavedTo = (x) =>
  -11.9 + Math.sin(x * 0.7) * 0.45 + sm(-11.7, -17.2, x) * 2.1 + sm(13.7, 16.1, x) * 3.1
// where a lane crosses the line of the wall, the ground is banked up to meet it instead
// (from and to in x, how far out it slopes, and how gently it fades at each end: the pasture lane climbs its east end)
const CUTS = [
    [-26.7, -10.8, 6, 1, 2.6],
    [16.9, 22, 4.4, 1, 1],
  ],
  cut = (x) => {
    for (const [a, b, l, up, down] of CUTS)
      if (x > a && x < b) return [sm(a, a + up, x) * (1 - sm(b - down, b, x)), l]
    return [0, 1]
  }
export function height(x, z) {
  const wz = wallZ(x)
  if (z < wz) {
    const h = rise(x, z)
    if (h > 0) return h
  } else if (x >= STAIR.x0 && x <= STAIR.x1 && z <= WALL + STAIR.d)
    return RISE * Math.min(1, ((WALL + STAIR.d - z) / STAIR.d) * 1.02)
  else if (x >= RAMP.x0 && x <= RAMP.x1 && z <= RAMP.z)
    return RISE * Math.min(1, (RAMP.z - z) / (RAMP.z - WALL))
  if (z >= wz && z < wz + 6.5) {
    const [c, l] = cut(x)
    if (c && z < wz + l) return rise(x, wz - 0.01) * c * (1 - ease(0, l, z - wz))
  }
  if (x > BRIDGE.x0 && x < BRIDGE.x1 && Math.abs(z - BRIDGE.z) < BRIDGE.w + 0.2)
    return BRIDGE.h * ease(0, 4.2, Math.min(x - BRIDGE.x0, BRIDGE.x1 - x))
  return 0
}
// a place to build in: x and z in the town, a the way it is turned; its own +z is its front
export const spotFrame = (x, z, a = 0, y = height(x, z)) => {
  const c = Math.cos(a),
    s = Math.sin(a)
  return { x, z, a, y, w: (u, v) => [x + u * c + v * s, z - u * s + v * c] }
}
// how far a point is from something solid (negative inside)
export const gap = (o, x, z) => {
  if (o.r != null) return Math.hypot(x - o.x, z - o.z) - o.r
  const c = Math.cos(o.a),
    s = Math.sin(o.a),
    dx = x - o.x,
    dz = z - o.z,
    u = Math.abs(dx * c - dz * s) - o.w,
    v = Math.abs(dx * s + dz * c) - o.d
  return u > 0 && v > 0 ? Math.hypot(u, v) : Math.max(u, v)
}

/** The tiled wall on the north-west side of the square, facing the fountain. */
export const MONUMENT = spotFrame(-6.2, -4.2, Math.PI / 4)

export function buildTown(R) {
  let K
  const kits = [],
    zone = () => {
      K = new Kit()
      K.ground = height
      kits.push(K)
      return K
    }
  zone()
  // posts, lamps and strings of flags: too thin to hide anyone, so AST-3R doesn't show through them (AD-10)
  const slim = new Kit()
  slim.ground = height
  const out = {
      root: new THREE.Group(),
      stalls: {},
      solids: [],
      doors: {},
      moving: [],
      keepers: {},
      serve: {},
      shades: [],
    },
    texts = [],
    seeded = (s) => () => (s = (s * 16807) % 2147483647) / 2147483647
  // The lie of the land hangs on the order these numbers are drawn in, so whatever goes on the backs of things draws its own
  let q = seeded(77)
  const backs = seeded(41),
    apart = (f) => {
      const was = q
      q = backs
      f()
      q = was
    }
  const pick = (a) => a[(q() * a.length) | 0]
  // lettering and pictures painted flat on a sign: a rectangle on the current plane
  const paint = (k, x, y, z, w, h, draw) =>
    texts.push({
      c: [
        [x - w / 2, y - h / 2, z],
        [x + w / 2, y - h / 2, z],
        [x + w / 2, y + h / 2, z],
        [x - w / 2, y + h / 2, z],
      ].map((p) => k.P(p)),
      w,
      h,
      draw,
    })
  const word =
    (t, col, size = 0.74, shade) =>
    (c, w, h) => {
      c.textAlign = 'center'
      c.textBaseline = 'middle'
      let s = h * size
      c.font = `700 ${s}px Fredoka, "Trebuchet MS", sans-serif`
      const m = c.measureText(t).width
      if (m > w * 0.9) {
        s *= (w * 0.9) / m
        c.font = `700 ${s}px Fredoka, "Trebuchet MS", sans-serif`
      }
      if (shade) {
        c.fillStyle = shade
        c.fillText(t, w / 2 + s * 0.035, h * 0.53 + s * 0.05)
      }
      c.fillStyle = col
      c.fillText(t, w / 2, h * 0.53)
    }
  const fr = (n, d, unit) => (c, w, h) => {
    const s = h * 0.4
    c.fillStyle = c.strokeStyle = '#fffaf0'
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.font = `700 ${s}px Kalam, "Comic Sans MS", cursive`
    const x = w / 2
    c.fillText(n, x, h * 0.2)
    c.fillText(d, x, h * 0.62)
    c.lineWidth = s * 0.1
    c.lineCap = 'round'
    c.beginPath()
    c.moveTo(x - s * 0.36, h * 0.395)
    c.lineTo(x + s * 0.36, h * 0.385)
    c.stroke()
    if (unit) {
      c.font = `700 ${s * 0.62}px Kalam, "Comic Sans MS", cursive`
      c.fillText(unit, x, h * 0.9)
    }
  }
  const side = (k, x, f) => {
    k.push()
      .move(x, 0, 0)
      .ry(Math.PI / 2)
    f(k)
    k.pop()
  } // work on a wall that faces +x; there, x runs towards the back as it falls

  // work on a wall that faces -x (there, x runs from the back to the front, and the front corner is 0), and on the back wall
  const left = (k, x, f) => {
      k.push()
        .move(-x, 0, 0)
        .ry(-Math.PI / 2)
      f(k)
      k.pop()
    },
    rear = (k, d, f) => {
      k.push().move(0, 0, -d).ry(Math.PI)
      f(k)
      k.pop()
    }

  /* ---- parts ---- */
  /** A plain door for the back of a shop: it doesn't open, and is no way in. */
  function backDoor(k, x, w, h, c, ink) {
    k.push().move(x, 0, 0)
    k.slab(rrect(w + 0.26, h + 0.14, 0.05, 2, 0, (h + 0.14) / 2), -0.02, 0.07, {
      c: C.woodL,
      ink: C.woodI,
    })
    k.face(rrect(w, h, 0.03, 1, 0, h / 2), 0.075, c)
    for (const u of [-0.17, 0.17]) k.seg([u * w, 0.04, 0.078], [u * w, h - 0.04, 0.078], ink, 0.5)
    k.ball(w * 0.36, h * 0.46, 0.1, 0.05, { c: C.yellow, ink: C.yellowI, n: 6, m: 4, w: 0.6 })
    k.box(0, 0, 0.3, w + 0.4, 0.1, 0.5, { c: C.stone, ink: C.stoneL })
    k.pop()
  }
  function bricks(k, x0, x1, y0, y1, z, n) {
    const cols = ['#dd7a59', '#c1543d', '#e08a69', '#c75c44']
    for (let i = 0; i < n; i++) {
      const row = Math.floor((q() * (y1 - y0)) / 0.2),
        y = y0 + row * 0.2 + 0.1,
        x = x0 + 0.2 + Math.round(q() * ((x1 - x0 - 0.4) / 0.42)) * 0.42 + (row % 2 ? 0.0 : 0.21)
      if (x > x1 - 0.2) continue
      const m = q() < 0.4 ? 2 : 1
      for (let j = 0; j < m; j++)
        if (x + j * 0.42 < x1 - 0.18) {
          k.face(rrect(0.37, 0.155, 0.035, 1, x + j * 0.42, y), z, pick(cols))
        }
    }
  }
  function win(k, x, y, w, h, o = {}) {
    const f = o.f || C.woodL,
      I = o.ink || C.woodI
    k.push().move(x, y, 0)
    if (o.arch) {
      k.slab(arch(w + 0.24, h + 0.14, 9, 0, -0.06), -0.02, 0.09, { c: f, ink: I })
      k.face(arch(w, h, 9), 0.095, o.glass || C.glass)
    } else {
      k.slab(rrect(w + 0.24, h + 0.24, 0.07, 2, 0, h / 2), -0.02, 0.09, { c: f, ink: I })
      k.face(rrect(w, h, 0.03, 1, 0, h / 2), 0.095, o.glass || C.glass)
    }
    if (!o.plain) {
      k.face(
        [
          [-w * 0.42, h * 0.42],
          [-w * 0.42, h * 0.62],
          [-w * 0.1, h * 0.93],
          [w * 0.08, h * 0.93],
        ],
        0.098,
        '#ffffff',
      )
      k.face(
        [
          [-w * 0.42, h * 0.2],
          [-w * 0.42, h * 0.3],
          [w * 0.22, h * 0.93],
          [w * 0.32, h * 0.93],
        ],
        0.098,
        '#eefaff',
      )
    }
    if (o.bars !== 0) {
      k.box(0, 0, 0.11, 0.075, h, 0.03, { c: f, ink: I, w: 0.5, edge: 0 })
      k.box(0, h * 0.5 - 0.035, 0.11, w, 0.075, 0.03, { c: f, ink: I, w: 0.5, edge: 0 })
    }
    if (o.sill !== 0) k.box(0, -0.22, 0.1, w + 0.42, 0.13, 0.26, { c: f, ink: I })
    if (o.shut)
      for (const s of [-1, 1]) {
        k.push().move(s * (w / 2 + 0.12 + w * 0.24), 0, 0)
        k.slab(rrect(w * 0.46, h + 0.1, 0.04, 1, 0, h / 2), 0, 0.07, {
          c: o.shut,
          ink: o.shutI || I,
        })
        for (let i = 1; i < 5; i++)
          k.seg([-w * 0.15, (h * i) / 5, 0.075], [w * 0.15, (h * i) / 5, 0.075], o.shutI || I, 0.45)
        k.pop()
      }
    if (o.box) {
      k.box(0, -0.46, 0.2, w + 0.3, 0.26, 0.3, { c: o.box, ink: I })
      flowers(k, -w / 2 - 0.05, w / 2 + 0.05, -0.18, 0.2, Math.round(w * 6), o.fl)
    }
    k.pop()
  }
  function flowers(k, x0, x1, y, z, n, cols = ['#ff8fa8', '#ffd45e', '#ffffff']) {
    for (let i = 0; i < n; i++) {
      const x = x0 + ((x1 - x0) * (i + 0.5)) / n
      k.ball(x, y + q() * 0.06, z + (q() - 0.5) * 0.1, 0.115, {
        c: i % 2 ? C.leaf : C.leafL,
        ink: C.leafI,
        n: 7,
        m: 4,
        w: 0.8,
      })
    }
    for (let i = 0; i < n; i++) {
      const x = x0 + ((x1 - x0) * (i + 0.5)) / n
      k.ball(x + (q() - 0.5) * 0.06, y + 0.13 + q() * 0.06, z + 0.05, 0.062, {
        c: pick(cols),
        ink: '#8a3a4a',
        n: 6,
        m: 4,
        w: 0.55,
      })
    }
  }
  function awning(k, x, y, w, dep, drop, cols, o = {}) {
    const n = o.n || Math.round(w / 0.52) | 1,
      s = w / n,
      I = o.ink || C.brickI
    k.push().move(x, y, 0)
    for (let i = 0; i < n; i++) {
      const a = -w / 2 + i * s,
        b = a + s,
        c = cols[i % cols.length]
      k.solid(
        [
          [a, 0, 0],
          [b, 0, 0],
          [b, -drop, dep],
          [a, -drop, dep],
          [a, -0.08, 0],
          [b, -0.08, 0],
          [b, -drop - 0.08, dep],
          [a, -drop - 0.08, dep],
        ],
        [
          [0, 3, 2, 1],
          [4, 5, 6, 7],
          [3, 7, 6, 2],
          [0, 1, 5, 4],
          [0, 4, 7, 3],
          [1, 2, 6, 5],
        ],
        { c, ink: I, edge: 0 },
      )
      const p = [[a, 0]]
      for (let j = 0; j <= 7; j++) {
        const t = (j / 7) * Math.PI
        p.push([a + s / 2 - (Math.cos(t) * s) / 2, -Math.sin(t) * s * 0.42 - 0.06])
      }
      p.push([b, 0])
      k.push().move(0, -drop, dep)
      k.slab(p, -0.05, 0.02, { c, ink: I, edge: 0.55 })
      k.pop()
    }
    k.seg([-w / 2, 0.004, 0.02], [w / 2, 0.004, 0.02], I, 0.7)
    k.pop()
  }
  function doorway(k, id, x, w, h, o = {}) {
    k.push().move(x, 0, 0)
    k.slab(arch(w + 0.44, h + 0.22, 11), -0.02, 0.11, {
      c: o.frame || C.stone,
      ink: o.ink || C.stoneL,
    })
    const n = 9
    for (let i = 1; i < n; i++) {
      const a = (i / n) * Math.PI,
        r = w / 2
      k.seg(
        [Math.cos(a) * r, h - r + Math.sin(a) * r, 0.115],
        [Math.cos(a) * (r + 0.2), h - r + Math.sin(a) * (r + 0.2), 0.115],
        o.ink || C.stoneL,
        0.45,
      )
    }
    k.face(arch(w, h, 11), 0.115, o.in || '#6b3318')
    k.face(
      [
        [-w / 2, 0],
        [w / 2, 0],
        [w * 0.3, 0.5],
        [-w * 0.3, 0.5],
      ],
      0.118,
      '#a4602f',
    )
    k.path(
      arch(w, h, 11).map((p) => [...p, 0.12]),
      o.ink || C.stoneL,
      0.8,
      true,
    )
    if (o.step !== 0)
      k.plate(rrect(w + 0.7, 0.7, 0.12, 3, 0, 0.24), 0, 0.022, {
        c: C.stone,
        ink: C.stoneL,
        edge: 0,
      })
    const hinge = k.P([-w / 2, 0, 0.13]),
      yaw = Math.atan2(-k.M[6], k.M[0])
    k.pop()
    const d = new Kit()
    d.slab(arch(w - 0.04, h - 0.02, 11, w / 2, 0.01), 0, 0.085, { c: o.c, ink: o.cI, sc: o.cs })
    if (o.pane !== 0) {
      d.slab(disc(w * 0.23, 16, w / 2, h * 0.66), 0.05, 0.115, {
        c: o.trim || C.woodL,
        ink: o.cI,
        w: 0.8,
      })
      d.face(disc(w * 0.165, 16, w / 2, h * 0.66), 0.12, '#fff0b8')
    }
    d.slab(rrect(w * 0.62, h * 0.3, 0.05, 2, w / 2, h * 0.25), 0.06, 0.1, {
      c: o.cl || o.c,
      ink: o.cI,
      w: 0.6,
    })
    d.ball(w * 0.84, h * 0.42, 0.13, 0.055, { c: C.yellow, ink: C.yellowI, n: 8, m: 5, w: 0.8 })
    const g = R.build(d, { cast: false, receive: false })
    g.position.set(...hinge)
    g.rotation.y = yaw
    out.root.add(g)
    out.doors[id] = { g, yaw, a: 0, to: 0 }
  }
  function board(k, x, y, z, w, h, text, o = {}) {
    k.push().move(x, y, z)
    k.slab(rrect(w, h, 0.12, 3), 0, 0.1, { c: o.rim || C.wood, ink: o.ink || C.woodI })
    k.face(rrect(w - 0.18, h - 0.18, 0.07, 3), 0.104, o.c || C.cream)
    k.path(
      rrect(w - 0.18, h - 0.18, 0.07, 3).map((p) => [...p, 0.106]),
      o.ink || C.woodI,
      0.45,
      true,
    )
    paint(k, 0, 0, 0.112, w - 0.2, h - 0.16, word(text, o.t || '#7a2f1c', 0.86, o.s))
    k.pop()
  }
  function gable(k, w, d, y, h, o) {
    const a = Math.atan2(h, w / 2 + o.over),
      len = Math.hypot(w / 2 + o.over, h) + 0.08
    k.push().move(0, y, -d / 2)
    k.slab(
      [
        [-w / 2, 0],
        [w / 2, 0],
        [0, (h * w) / 2 / (w / 2 + o.over)],
      ],
      -d / 2,
      d / 2,
      { c: o.wall, ink: o.ink2 || C.stoneL },
    )
    for (const s of [-1, 1]) {
      k.push()
        .move(s * (w / 2 + o.over), ((-h * o.over) / (w / 2 + o.over)) * 0 - 0.02, 0)
        .rz(s > 0 ? Math.PI - a : a)
      const L = len,
        D = d + 0.7
      k.push()
      if (s > 0) k.mul([1, 0, 0, 0, -1, 0, 0, 0, 1])
      k.box(L / 2 - 0.04, 0, 0.0, L, 0.2, D, { c: o.c, tc: o.tc || o.c, ink: o.ink })
      // rows of tiles
      const rows = o.rows || 5
      for (let r = 1; r < rows; r++) {
        const x = (L * r) / rows
        const n = Math.round(D / 0.5)
        for (let i = 0; i < n; i++) {
          const z0 = -D / 2 + (D * i) / n,
            z1 = -D / 2 + (D * (i + 1)) / n,
            p = []
          for (let j = 0; j <= 4; j++) {
            const t = j / 4
            p.push([x - Math.sin(t * Math.PI) * 0.1, 0.205, z0 + (z1 - z0) * t])
          }
          k.path(p, o.line || o.ink, 0.42)
        }
      }
      k.pop()
      k.pop()
    }
    k.pop()
  }
  function tree(k, x, z, s = 1, o = {}) {
    const y = o.y ?? height(x, z),
      c = o.c || [C.leafD, C.leaf, C.leafL]
    k.push()
      .move(x, y, z)
      .ry(q() * 6)
      .size(s)
    k.cyl(0, 0, 0, 0.2, 0.13, 1.1, 8, { c: '#a8693a', ink: C.woodI })
    k.ball(0, 1.75, 0, 1.0, { c: c[1], ink: C.leafI, n: 12, m: 7, sy: 0.92 })
    k.ball(0.62, 1.45, 0.3, 0.62, { c: c[1], ink: C.leafI, n: 10, m: 6 })
    k.ball(-0.58, 1.5, 0.34, 0.64, { c: c[1], ink: C.leafI, n: 10, m: 6 })
    k.ball(0, 2.45, 0.06, 0.64, { c: c[2], ink: C.leafI, n: 10, m: 6 })
    for (let i = 0; i < (o.fruit ? 8 : 0); i++) {
      const a = q() * 6.3,
        h = 1.3 + q() * 1
      k.ball(Math.cos(a) * 0.98, h, Math.sin(a) * 0.98, 0.1, {
        c: o.fruit,
        ink: '#7a1f14',
        n: 7,
        m: 5,
        w: 0.7,
      })
    }
    k.pop()
    out.shades.push({ x, y: y + 1.8 * s, z, r: 1.12 * s })
    out.solids.push({ x, z, r: 1.25 * s })
  }
  function pine(k, x, z, s = 1) {
    const y = height(x, z)
    k.push().move(x, y, z).size(s)
    k.cyl(0, 0, 0, 0.17, 0.13, 0.6, 7, { c: '#a8693a', ink: C.woodI })
    ;[
      [0.95, 0.5, 1.2],
      [0.75, 1.25, 1.05],
      [0.52, 1.95, 0.95],
    ].forEach(([r, yy, h], i) =>
      k.cyl(0, yy, 0, r, 0.001, h, 11, {
        c: [C.leafD, '#5cab5c', C.leaf][i],
        ink: C.leafI,
        rim: 0,
      }),
    )
    k.pop()
    out.shades.push({ x, y: y + 1.3 * s, z, r: 0.75 * s })
    out.solids.push({ x, z, r: 0.85 * s })
  }
  function bush(k, x, z, s = 1, fl) {
    const y = height(x, z)
    k.push().move(x, y, z).size(s)
    k.ball(0, 0.26, 0, 0.42, { c: C.leaf, ink: C.leafI, n: 10, m: 6 })
    k.ball(0.36, 0.2, 0.12, 0.3, { c: C.leafL, ink: C.leafI, n: 9, m: 5 })
    k.ball(-0.34, 0.18, 0.14, 0.28, { c: C.leaf, ink: C.leafI, n: 9, m: 5 })
    if (fl)
      for (let i = 0; i < 7; i++) {
        const a = i * 2.4
        k.ball(Math.cos(a) * 0.28, 0.46 + Math.sin(i * 5) * 0.1, 0.22 + Math.sin(a) * 0.16, 0.07, {
          c: fl,
          ink: '#8a3a4a',
          n: 6,
          m: 4,
          w: 0.55,
        })
      }
    k.pop()
    out.solids.push({ x, z, r: 0.62 * s })
  }
  function pot(k, x, z, kind) {
    k.push().move(x, height(x, z), z)
    k.lathe(
      0,
      0,
      0,
      [
        [0.16, 0],
        [0.24, 0.32],
        [0.28, 0.33],
        [0.28, 0.42],
        [0.2, 0.42],
      ],
      12,
      { c: C.brickL, ink: C.brickI },
    )
    if (kind === 'ball') {
      k.cyl(0, 0.4, 0, 0.035, 0.035, 0.4, 6, { c: '#a8693a', ink: C.woodI })
      k.ball(0, 0.98, 0, 0.32, { c: C.leaf, ink: C.leafI, n: 10, m: 6 })
    } else flowers(k, -0.14, 0.14, 0.46, 0, 3)
    k.pop()
    out.solids.push({ x, z, r: 0.28 })
  }
  function sack(k, x, y, z, s) {
    k.push().move(x, y, z).size(s)
    k.lathe(
      0,
      0,
      0,
      [
        [0.3, 0],
        [0.36, 0.12],
        [0.34, 0.36],
        [0.24, 0.5],
        [0.27, 0.6],
      ],
      12,
      { c: '#dcb898', ink: C.dark, bands: ['#c39c7c', '#dcb898', '#dcb898', '#e8ccb0'] },
    )
    k.ball(0, 0.55, 0, 0.22, { c: C.white, ink: '#8a5a3c', n: 9, m: 5, sy: 0.7, w: 0.6 })
    k.pop()
  }
  function lamp(k, x, z) {
    const y = height(x, z)
    k.push().move(x, y, z)
    k.cyl(0, 0, 0, 0.17, 0.12, 0.22, 8, { c: '#3d6a72', ink: C.tealI })
    k.cyl(0, 0.2, 0, 0.055, 0.05, 1.95, 7, { c: '#3d6a72', ink: C.tealI })
    k.cyl(0, 2.15, 0, 0.12, 0.2, 0.4, 6, { c: '#ffe9a0', ink: C.tealI, round: false, edge: 0.5 })
    k.cyl(0, 2.55, 0, 0.27, 0.04, 0.22, 6, { c: '#3d6a72', ink: C.tealI, round: false })
    k.pop()
    out.solids.push({ x, z, r: 0.38 })
  }
  function loaf(k, x, y, z, s, ry = 0) {
    k.push().move(x, y, z).ry(ry).size(s)
    k.ball(0, 0.3, 0, 0.42, {
      c: '#dc8f3d',
      ink: '#6d340f',
      n: 12,
      m: 7,
      sx: 1.28,
      sy: 0.78,
      sz: 0.8,
      w: 0.8,
    })
    for (const d of [-0.24, 0, 0.24])
      k.solid(
        [
          [d - 0.09, 0.5, 0.22],
          [d - 0.02, 0.5, 0.25],
          [d + 0.1, 0.62, -0.02],
          [d + 0.03, 0.63, -0.05],
        ].map((p) => [p[0], p[1] + 0.015, p[2] + 0.03]),
        [[0, 1, 2, 3]],
        { flat: 1, c: '#fde6b4' },
      )
    k.pop()
  }
  function crate(k, x, y, z, w, h, d, o = {}) {
    k.push()
      .move(x, y, z)
      .ry(o.ry || 0)
    k.box(0, 0, 0, w, h, d, { c: o.c || C.wood, ink: C.woodI, tc: o.tc || C.woodD })
    for (const r of [0.33, 0.66]) {
      k.seg([-w / 2, h * r, d / 2 + 0.004], [w / 2, h * r, d / 2 + 0.004], C.woodI, 0.42)
      k.seg([w / 2 + 0.004, h * r, -d / 2], [w / 2 + 0.004, h * r, d / 2], C.woodI, 0.42)
    }
    k.pop()
  }
  function aboard(k, x, z, ry, draw) {
    const y = height(x, z)
    k.push().move(x, y, z).ry(ry)
    k.push().move(0, 0, 0.2).rx(-0.2)
    k.slab(rrect(0.78, 1.12, 0.08, 2, 0, 0.6), -0.05, 0.02, { c: C.wood, ink: C.woodI })
    k.face(rrect(0.62, 0.9, 0.04, 2, 0, 0.62), 0.026, '#2f5650')
    paint(k, 0, 0.62, 0.032, 0.6, 0.86, draw)
    k.pop()
    k.push().move(0, 0, -0.2).rx(0.2)
    k.slab(rrect(0.78, 1.1, 0.08, 2, 0, 0.58), -0.05, 0.0, { c: C.woodD, ink: C.woodI })
    k.pop()
    k.pop()
    out.solids.push({ x, z, r: 0.4 })
  }
  const put = (f, g) => {
    K.push().move(f.x, f.y, f.z).ry(f.a)
    g(K)
    K.pop()
  }
  const solid = (f, x0, x1, z0, z1) => {
      const [x, z] = f.w((x0 + x1) / 2, (z0 + z1) / 2)
      out.solids.push({ x, z, w: (x1 - x0) / 2, d: (z1 - z0) / 2, a: f.a })
    },
    round = (f, u, v, r) => {
      const [x, z] = f.w(u, v)
      out.solids.push({ x, z, r })
    }
  const vol = (f, x0, x1, z0, z1, y0, y1) => {
    const [x, z] = f.w((x0 + x1) / 2, (z0 + z1) / 2)
    out.shades.push({
      x,
      z,
      w: (x1 - x0) / 2,
      d: (z1 - z0) / 2,
      a: f.a,
      y0: f.y + y0,
      y1: f.y + y1,
    })
  }
  // a stall: where its door is, where you stand to go in, which way in, and the box a tap can land on. dw, dh: the doorway
  const stall = (id, name, f, door, stand, box, o = {}) => {
    const [x0, x1, z0, z1, h] = box,
      [x, z] = f.w((x0 + x1) / 2, (z0 + z1) / 2)
    out.stalls[id] = {
      id,
      name,
      f,
      door: f.w(...door),
      stand: f.w(...stand),
      face: o.face ?? f.a + Math.PI,
      box: { x, z, w: (x1 - x0) / 2, d: (z1 - z0) / 2, a: f.a, h: f.y + h },
      dw: o.dw,
      dh: o.dh,
    }
  }
  const flo = (p, dy, c) => {
    p = ccw(p)
    K.solid(
      p.map((v) => [v[0], height(v[0], v[1]) + dy, v[1]]),
      [p.map((_, i) => p.length - 1 - i)],
      { flat: 1, c },
    )
  } // lies on the ground, slopes and all
  const round2 = (p, n = 2) => {
    for (let k = 0; k < n; k++) {
      const o = []
      p.forEach((a, i) => {
        const b = p[(i + 1) % p.length]
        o.push(
          [a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25],
          [a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75],
        )
      })
      p = o
    }
    return p
  }

  /* ---- ground ---- */
  {
    const L = [],
      Rr = []
    for (let z = -135; z <= 135; z += 1.5) {
      L.push([bankL(z), z])
      Rr.push([bankR(z), z])
    }
    for (let i = 0; i < L.length - 1; i++) {
      K.solid(
        [
          [-150, 0, L[i][1]],
          [L[i][0], 0, L[i][1]],
          [L[i + 1][0], 0, L[i + 1][1]],
          [-150, 0, L[i + 1][1]],
        ],
        [[3, 2, 1, 0]],
        { flat: 1, c: C.grass },
      )
      K.solid(
        [
          [Rr[i][0], 0, Rr[i][1]],
          [160, 0, Rr[i][1]],
          [160, 0, Rr[i + 1][1]],
          [Rr[i + 1][0], 0, Rr[i + 1][1]],
        ],
        [[3, 2, 1, 0]],
        { flat: 1, c: C.grass },
      )
      // the side of each bank, down to the water
      for (const [y0, y1, c] of [
        [-0.16, 0, '#83b96c'],
        [-0.8, -0.16, '#c79a66'],
      ])
        for (const [B, face] of [
          [L, [1, 0, 3, 2]],
          [Rr, [0, 1, 2, 3]],
        ])
          K.solid(
            [
              [B[i][0], y0, B[i][1]],
              [B[i + 1][0], y0, B[i + 1][1]],
              [B[i + 1][0], y1, B[i + 1][1]],
              [B[i][0], y1, B[i][1]],
            ],
            [face],
            { flat: 1, c },
          )
      K.seg([L[i][0], 0.006, L[i][1]], [L[i + 1][0], 0.006, L[i + 1][1]], C.leafI, 0.8)
      K.seg([Rr[i][0], 0.006, Rr[i][1]], [Rr[i + 1][0], 0.006, Rr[i + 1][1]], C.leafI, 0.8)
    }
  }
  // the Rise
  {
    const X = []
    for (let x = -25.4; x < 20.7; x += 1) X.push(x)
    X.push(20.7)
    const Z = (x, j) => {
      const w = wallZ(x)
      return w + (-35.4 - w) * [0, 0.12, 0.3, 0.5, 0.66, 0.74, 0.82, 0.9, 1][j]
    }
    for (let i = 0; i < X.length - 1; i++)
      for (let j = 0; j < 8; j++) {
        const p = [
          [X[i], j],
          [X[i + 1], j],
          [X[i + 1], j + 1],
          [X[i], j + 1],
        ].map(([x, k]) => {
          const z = Z(x, k)
          x = Math.min(x, bankL(z) - 0.12)
          return [x, rise(x, z) + 0.003, z]
        })
        K.solid(p, [[0, 1, 2, 3]], { flat: 1, c: C.grass })
      }
    // paving along the shops' fronts
    for (let x = -17.2; x < 16.1; x += 0.8) {
      const b = pavedTo,
        f = (x) => wallZ(x) + (x > STAIR.x0 - 1.7 && x < RAMP.x1 + 0.9 ? 0.04 : -0.05),
        p = [
          [x, f(x)],
          [x + 0.8, f(x + 0.8)],
          [x + 0.8, b(x + 0.8)],
          [x, b(x)],
        ]
      // the strip along the wall; the rest of it, and its edge, are drawn with the roads
      if (x > -16.4 && x < 14.8)
        K.solid(
          p
            .map(([x, z], i) => [x, z, i])
            .map(([x, z, i]) => {
              const v = i < 2 ? z : f(x) - 0.7
              return [x, rise(x, v) + 0.012, v]
            }),
          [[0, 1, 2, 3]],
          { flat: 1, c: C.path },
        )
      if (q() < 0.75) {
        const X = x + q() * 0.8,
          z = f(X) - 0.5 - q() * 2.4
        const w = 0.3 + q() * 0.3
        if (X > -15.9 && z > pavedTo(X) + 0.3) {
          K.push().move(0, height(X, z), 0)
          K.floor(rrect(w, 0.2, 0.06, 2, X, z), 0.018, C.path2)
          K.pop()
        }
      }
    }
    // the wall
    for (let x = -24.7; x < 20.5; x += 0.75) {
      const a = x,
        b = Math.min(20.5, x + 0.75)
      if (b > STAIR.x0 - 0.2 && a < RAMP.x1 - 0.1) continue
      const h = [a, b].map((x) => rise(x, -13)),
        z = [wallZ(a), wallZ(b)]
      if (Math.max(...h) < 0.05 || [a, b].some((x) => cut(x)[0] > 0.8)) continue
      const P = (i, dz, y) => [[a, b][i], y, z[i] + dz]
      K.solid(
        [
          P(0, 0.1, 0),
          P(1, 0.1, 0),
          P(1, 0.1, h[1] + 0.05),
          P(0, 0.1, h[0] + 0.05),
          P(0, -0.26, h[0]),
          P(1, -0.26, h[1]),
          P(1, -0.26, h[1] + 0.05),
          P(0, -0.26, h[0] + 0.05),
        ],
        [
          [0, 1, 2, 3],
          [3, 2, 6, 7],
          [1, 5, 6, 2],
          [4, 0, 3, 7],
        ],
        { c: (i) => (i === 1 ? '#fbf0d8' : C.stoneS), ink: C.stoneL, edge: 0.4 },
      )
      if (h[0] > 0.3 && q() < 0.7) {
        const m = (a + b) / 2
        K.push()
          .move(m, 0, (z[0] + z[1]) / 2 + 0.106)
          .ry(Math.atan2(-(z[1] - z[0]), b - a))
        K.face(rrect(0.5, 0.17, 0.04, 1, 0, 0.14 + (q() < 0.5 ? 0.2 : 0)), 0.004, '#e9d6b2')
        K.pop()
      }
    }
    for (const [a, b, l] of CUTS) {
      const n = Math.ceil((b - a) / 0.5),
        m = 5
      for (let i = 0; i < n; i++)
        for (let j = 0; j < m; j++) {
          const p = [
            [i, j + 1],
            [i + 1, j + 1],
            [i + 1, j],
            [i, j],
          ].map(([u, v]) => {
            const x = a + ((b - a) * u) / n,
              z = wallZ(x) + (l * v) / m + (v ? 0 : 0.001)
            return [x, height(x, z) - 0.008, z]
          })
          if (p.every((v) => v[1] < 0.004)) continue
          K.solid(p, [[0, 1, 2, 3]], { flat: 1, c: C.grass })
        }
    }
    // the steps
    const n = 3
    for (let i = 0; i < n - 1; i++)
      K.box(
        (STAIR.x0 + STAIR.x1) / 2,
        0,
        WALL + (STAIR.d * (i + 0.5)) / (n - 1),
        STAIR.x1 - STAIR.x0,
        RISE * (1 - (i + 1) / n),
        STAIR.d / (n - 1),
        { c: C.stone, ink: C.stoneL, tc: '#fbf0d8' },
      )
    // and the slope beside them, for wheels
    {
      const { x0, x1, z } = RAMP
      K.solid(
        [
          [x0, 0, z],
          [x1, 0, z],
          [x1, RISE + 0.01, WALL],
          [x0, RISE + 0.01, WALL],
          [x0, 0, WALL],
          [x1, 0, WALL],
        ],
        [
          [0, 1, 2, 3],
          [1, 5, 2],
          [0, 3, 4],
        ],
        { c: (i) => (i ? C.stoneS : '#f3dfb6'), ink: C.stoneL, edge: 0.5 },
      )
      for (let i = 1; i < 13; i++) {
        const t = i / 13,
          h = RISE * t,
          zz = z + (WALL - z) * t
        K.seg([x0 + 0.12, h + 0.014, zz], [x1 - 0.12, h + 0.014, zz], '#d9b37a', 0.6)
      }
      for (const x of [x0, x1]) {
        K.push().move(x, 0, 0)
        K.solid(
          [
            [-0.09, 0, z + 0.05],
            [0.09, 0, z + 0.05],
            [0.09, 0.14, z + 0.05],
            [-0.09, 0.14, z + 0.05],
            [-0.09, 0, WALL - 0.1],
            [0.09, 0, WALL - 0.1],
            [0.09, RISE + 0.14, WALL - 0.1],
            [-0.09, RISE + 0.14, WALL - 0.1],
          ],
          [
            [0, 1, 2, 3],
            [1, 5, 6, 2],
            [4, 0, 3, 7],
            [3, 2, 6, 7],
            [5, 4, 7, 6],
          ],
          { c: (i) => (i === 3 ? '#fbf0d8' : C.stoneS), ink: C.stoneL, edge: 0.5 },
        )
        K.pop()
        out.solids.push({ x, z: (z + WALL - 0.1) / 2, w: 0.09, d: (z - WALL + 0.1) / 2, a: 0 })
        K.box(x, 0, z + 0.1, 0.42, 0.42, 0.42, { c: C.stoneS, ink: C.stoneL, tc: C.stone })
        K.push().move(x, 0.42, z + 0.1)
        K.lathe(
          0,
          0,
          0,
          [
            [0.1, 0],
            [0.19, 0.2],
            [0.22, 0.21],
            [0.22, 0.28],
            [0.12, 0.28],
          ],
          10,
          { c: C.brickL, ink: C.brickI },
        )
        flowers(K, -0.1, 0.1, 0.32, 0, 3)
        K.pop()
        out.solids.push({ x, z: z + 0.1, w: 0.21, d: 0.21, a: 0 })
      }
    }
    for (const x of [STAIR.x0 - 0.22]) {
      K.box(x, 0, WALL + 0.45, 0.4, RISE + 0.14, 1.5, { c: C.stoneS, ink: C.stoneL, tc: C.stone })
      K.push().move(x, RISE + 0.14, WALL + 0.9)
      K.lathe(
        0,
        0,
        0,
        [
          [0.1, 0],
          [0.19, 0.2],
          [0.22, 0.21],
          [0.22, 0.28],
          [0.12, 0.28],
        ],
        10,
        { c: C.brickL, ink: C.brickI },
      )
      flowers(K, -0.1, 0.1, 0.32, 0, 3)
      K.pop()
      out.solids.push({ x, z: WALL + 0.45, w: 0.22, d: 0.78, a: 0 })
    }
  }
  // a line through some points; its .fine is the same line in short steps, for drawing
  const curve = (...p) => {
    const o = through(p, 1.1)
    o.fine = through(p, 0.3)
    return o
  }
  const through = (p, step) => {
    const o = [],
      n = p.length
    for (let i = 0; i < n - 1; i++) {
      const P = (k) => p[Math.max(0, Math.min(n - 1, k))],
        [a, b, c, d] = [P(i - 1), P(i), P(i + 1), P(i + 2)],
        m = Math.max(2, Math.ceil(Math.hypot(c[0] - b[0], c[1] - b[1]) / step))
      for (let j = 0; j < m; j++) {
        const t = j / m,
          t2 = t * t,
          t3 = t2 * t
        o.push(
          [0, 1].map(
            (k) =>
              0.5 *
              (2 * b[k] +
                (c[k] - a[k]) * t +
                (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t2 +
                (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t3),
          ),
        )
      }
    }
    o.push(p[n - 1])
    return o
  }
  const SQ = round2([
      [-8.1, -3.4],
      [-3.1, -5.8],
      [4.2, -6],
      [9.9, -5.8],
      [10.4, -2.1],
      [9.6, 0.7],
      [8.3, 1],
      [7.3, 5.4],
      [3.4, 7.9],
      [-1.8, 8.7],
      [-6.4, 6.2],
      [-8.6, 1.5],
    ]),
    inside = (P, x, z) => {
      let c = false
      for (let i = 0, j = P.length - 1; i < P.length; j = i++)
        if (
          P[i][1] > z !== P[j][1] > z &&
          x < ((P[j][0] - P[i][0]) * (z - P[i][1])) / (P[j][1] - P[i][1]) + P[i][0]
        )
          c = !c
      return c
    }
  const roads = []
  const road = (pts, w) => {
    roads.push({ pts, w })
    for (let i = 0; i < pts.length * 1.4; i++) {
      const t = q() * (pts.length - 1.01),
        j = t | 0,
        u = t - j,
        x = pts[j][0] + (pts[j + 1][0] - pts[j][0]) * u + (q() - 0.5) * w * 1.2,
        z = pts[j][1] + (pts[j + 1][1] - pts[j][1]) * u + (q() - 0.5) * w * 1.2
      flo(rrect(0.2 + q() * 0.3, 0.14 + q() * 0.1, 0.06, 2, x, z), 0.018, C.path2)
    }
  }
  const onRoad = (x, z, m = 0, but = -1) =>
    roads.some(
      (r, k) =>
        k !== but &&
        r.pts.some((p, i) => {
          const b = r.pts[i + 1]
          if (!b) return false
          const dx = b[0] - p[0],
            dz = b[1] - p[1],
            t = Math.max(0, Math.min(1, ((x - p[0]) * dx + (z - p[1]) * dz) / (dx * dx + dz * dz)))
          return Math.hypot(p[0] + dx * t - x, p[1] + dz * t - z) < r.w + m
        }),
    )
  road(curve([7.8, 1.8], [12.2, 2.8], [17.6, 4.4], [BRIDGE.x0 + 0.3, BRIDGE.z]), 1.35) // to the river crossing
  road(
    curve(
      [-2.1, 7.2],
      [-3.4, 12.7],
      [-3.8, 19.2],
      [-5.7, 27],
      [-7.7, 36.1],
      [-9.1, 51.7],
      [-12.5, 67.3],
      [-12.9, 82.9],
    ),
    1.3,
  ) // the farm road, south-west
  road(curve([-7.3, 0], [-11.2, 0.9], [-12.1, 3.6]), 1.25) // to the cloth shop
  road(
    curve(
      [-10.6, 0.5],
      [-11.8, -3.6],
      [-17.4, -8.2],
      [-25.4, -10.8],
      [-41.1, -11.9],
      [-57.2, -9.7],
      [-74.1, -12.8],
    ),
    1.0,
  ) // the pasture lane, west
  {
    const riverside = curve(
      [17.3, 4.4],
      [18.5, 8.8],
      [16.4, 13.2],
      [10.9, 14.3],
      [8.3, 17.1],
      [9.4, 21.8],
    )
    riverside.fine.splice(-4) // its round end stops short of the vegetable bed
    road(riverside, 1.05) // the riverside path, round to the juice stand
  }
  road(curve([18.5, 3.9], [19.6, -1.6], [19.4, -6.3], [17.2, -9.1], [15.6, -9.3]), 1.0) // up the bank to the Bakery
  road(
    curve(
      [2.1, -8.1],
      [2.1, -13.3],
      [0.8, -19.2],
      [-4.4, -24.5],
      [-9.4, -28.4],
      [-12.2, -39.3],
      [-8.6, -57.5],
      [-11.2, -73.1],
    ),
    1.05,
  ) // the mill lane, north
  road(curve([1.3, -18.5], [6.5, -20.6], [12.2, -21.4]), 0.9) // and its branch to the watermill
  road(
    curve(
      [BRIDGE.x1 - 0.3, BRIDGE.z],
      [38.5, 2.8],
      [45.5, 3.9],
      [54.5, 6.1],
      [69.9, 7.2],
      [84.5, 3],
    ),
    1.2,
  ) // over the river, east
  road(curve([16.2, 13.4], [18.6, 17], [22.2, 20.6], [26, 21.7]), 1.05) // the quay lane, to the landing stage
  road(curve([-2.9, 14], [0, 15.8], [3.9, 15.7], [8.3, 16.1]), 0.9) // the short cut behind the square
  // All the roads and the square are drawn as one shape: near a point, its distance to each of them is worked out and the
  // distances are melted together, so that they join in curves and end round, with no corner anywhere.
  {
    const G = 0.36,
      REACH = 1.3,
      sq = round2(SQ, 2),
      near = new Map(),
      key = (i, j) => i * 4096 + j,
      // the wall parts the square from the shops' shelf, except where a lane goes through it
      north = (x, z) => (x > -12.6 && x < 17 ? z < wallZ(x) : null),
      put = (i, j, d, side) => {
        const x = i * G - 100,
          z = j * G - 100,
          here = north(x, z)
        if (side !== null && here !== null && side !== here) return
        const k = key(i, j),
          a = near.get(k)
        if (a === undefined) near.set(k, d)
        else {
          const h = Math.max(0.9 - Math.abs(a - d), 0) / 0.9
          near.set(k, Math.min(a, d) - h * h * 0.9 * 0.25)
        }
      },
      span = (v0, v1) => [Math.floor((v0 + 100) / G), Math.ceil((v1 + 100) / G)]
    roads.forEach(({ pts, w }, n) => {
      // the least distance to this road alone first, then into the whole
      const own = new Map(),
        f = pts.fine
      let run = n * 3
      for (let i = 0; i < f.length - 1; i++) {
        const [a, b] = [f[i], f[i + 1]],
          dx = b[0] - a[0],
          dz = b[1] - a[1],
          l = Math.hypot(dx, dz)
        run += l
        const v = w * (1 + 0.07 * Math.sin(run * 0.8) + 0.05 * Math.sin(run * 1.7)),
          m = v + REACH,
          [i0, i1] = span(Math.min(a[0], b[0]) - m, Math.max(a[0], b[0]) + m),
          [j0, j1] = span(Math.min(a[1], b[1]) - m, Math.max(a[1], b[1]) + m)
        for (let i = i0; i <= i1; i++)
          for (let j = j0; j <= j1; j++) {
            const x = i * G - 100,
              z = j * G - 100,
              t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (l * l))),
              d = Math.hypot(a[0] + dx * t - x, a[1] + dz * t - z) - v,
              s = north(a[0] + dx * t, a[1] + dz * t),
              h = north(x, z)
            if (s !== null && h !== null && s !== h) continue
            const k = key(i, j)
            if (!(own.get(k) <= d)) own.set(k, d)
          }
      }
      for (const [k, d] of own) put(Math.floor(k / 4096), k % 4096, d, null)
    })
    const front = []
    for (let x = -17; x <= 15.5; x += 0.4) front.push([x, pavedTo(x)])
    for (let x = 15.5; x >= -17; x -= 0.4) front.push([x, wallZ(x) + 0.5])
    for (const [shape, side, box] of [
      [sq, false, [-12, 14.5, -9, 11.5]],
      [front, true, [-19.5, 18.5, -14.8, -4]],
    ]) {
      const [i0, i1] = span(box[0], box[1]),
        [j0, j1] = span(box[2], box[3])
      for (let i = i0; i <= i1; i++)
        for (let j = j0; j <= j1; j++) {
          const x = i * G - 100,
            z = j * G - 100
          let d = 99
          shape.forEach((a, n) => {
            const b = shape[(n + 1) % shape.length],
              dx = b[0] - a[0],
              dz = b[1] - a[1],
              t = Math.max(
                0,
                Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz)),
              )
            d = Math.min(d, Math.hypot(a[0] + dx * t - x, a[1] + dz * t - z))
          })
          if (inside(shape, x, z)) d = -d
          if (d < REACH) put(i, j, d, side)
        }
    }
    const at = (i, j) => near.get(key(i, j)) ?? REACH,
      P = (i, j) => [i * G - 100, j * G - 100],
      up = (x, z) => height(x, z) + (cut(x)[0] && Math.abs(z - wallZ(x)) < 7.5 ? 0.026 : 0.0135),
      // no edge line along the wall, the steps, the ramp or the bridge, which have their own
      edged = (x, z) =>
        !(Math.abs(z - wallZ(x)) < 0.5 && x > -12.6 && x < 15.6) &&
        !(z < WALL + 1.4 && z > wallZ(x) - 0.4 && x > STAIR.x0 - 0.8 && x < RAMP.x1 + 0.4) &&
        !(x > BRIDGE.x0 && x < BRIDGE.x1 && Math.abs(z - BRIDGE.z) < BRIDGE.w + 0.2),
      fill = (p) =>
        K.solid(
          p.map((v) => [v[0], up(...v), v[1]]),
          [p.map((_, i) => p.length - 1 - i)],
          { flat: 1, c: C.path },
        )
    const cells = [...near.keys()].sort((a, b) => (a % 4096) - (b % 4096) || a - b),
      done = new Set()
    for (const k of cells) {
      if (done.has(k)) continue
      const i = Math.floor(k / 4096),
        j = k % 4096,
        c = [
          [i, j],
          [i + 1, j],
          [i + 1, j + 1],
          [i, j + 1],
        ],
        full = (i) => at(i, j) < 0 && at(i + 1, j) < 0 && at(i + 1, j + 1) < 0 && at(i, j + 1) < 0,
        flat = (i) => [P(i, j), P(i, j + 1)].every((v) => height(...v) === 0 && !cut(v[0])[0])
      if (full(i)) {
        // on level ground a row of whole squares is one long one
        let n = 1
        while (flat(i) && flat(i + n) && full(i + n) && flat(i + n + 1)) done.add(key(i + n++, j))
        fill([P(i, j), P(i + n, j), P(i + n, j + 1), P(i, j + 1)])
        continue
      }
      const v = c.map((q) => at(...q)),
        p = [],
        e = []
      for (let n = 0; n < 4; n++) {
        const m = (n + 1) % 4
        if (v[n] < 0) p.push(P(...c[n]))
        if (v[n] < 0 !== v[m] < 0) {
          const t = v[n] / (v[n] - v[m]),
            [a, b] = [P(...c[n]), P(...c[m])],
            x = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]
          p.push(x)
          e.push(x)
        }
      }
      if (p.length > 2) fill(p)
      for (let n = 0; n + 1 < e.length; n += 2) {
        const m = [(e[n][0] + e[n + 1][0]) / 2, (e[n][1] + e[n + 1][1]) / 2]
        if (!edged(...m)) continue
        K.seg(
          [e[n][0], up(...e[n]) + 0.006, e[n][1]],
          [e[n + 1][0], up(...e[n + 1]) + 0.006, e[n + 1][1]],
          C.pathL,
          0.75,
        )
      }
    }
  }
  for (let i = 0; i < 60; i++) {
    const a = q() * 6.28,
      r = 3.9 + q() * 3.2,
      x = PLAZA.x + Math.cos(a) * r,
      z = PLAZA.z + Math.sin(a) * r
    if (inside(SQ, x, z)) K.floor(rrect(0.3 + q() * 0.3, 0.2, 0.06, 2, x, z), 0.018, C.path2)
  }
  // the round floor of the square, cut in equal parts
  {
    const P = PLAZA,
      n = 16
    K.floor(disc(P.r + 0.34, 40, P.x, P.z), 0.021, '#e2bf86')
    K.path(
      disc(P.r + 0.34, 40, P.x, P.z).map((p) => [p[0], 0.026, p[1]]),
      C.pathL,
      0.9,
      true,
    )
    for (let i = 0; i < n; i++) {
      const a = (i / n) * 6.2832,
        b = ((i + 1) / n) * 6.2832,
        w = []
      for (let j = 0; j <= 4; j++) {
        const t = a + ((b - a) * j) / 4
        w.push([P.x + Math.cos(t) * P.r, P.z + Math.sin(t) * P.r])
      }
      w.push([P.x, P.z])
      K.floor(w, 0.024, i % 2 ? '#fbedca' : '#f3dba9')
    }
    for (const r of [P.r, P.r * 0.66])
      K.path(
        disc(r, 36, P.x, P.z).map((p) => [p[0], 0.03, p[1]]),
        '#d3ab70',
        0.55,
        true,
      )
    for (let i = 0; i < n; i++) {
      const a = (i / n) * 6.2832
      K.seg(
        [P.x + Math.cos(a) * 1.2, 0.03, P.z + Math.sin(a) * 1.2],
        [P.x + Math.cos(a) * P.r, 0.03, P.z + Math.sin(a) * P.r],
        '#d9b37a',
        0.5,
      )
    }
  }

  /* ---- Bakery ---- */
  zone()
  const fb = spotFrame(10.8, -12.8, -0.05)
  put(fb, (k) => {
    const W = 6,
      D = 4.4
    k.box(0, 0, -D / 2, W + 0.16, 0.24, D + 0.16, { c: C.stone, ink: C.stoneL })
    k.box(0, 0.2, -D / 2, W, 2.75, D, { c: C.brick, ink: C.brickI })
    bricks(k, -W / 2, W / 2, 0.3, 2.9, 0.006, 46)
    side(k, W / 2, (k) => bricks(k, 0, D, 0.3, 2.9, 0.006, 34))
    k.box(0, 2.92, -D / 2, W + 0.2, 0.2, D + 0.2, { c: C.woodL, ink: C.woodI })
    k.box(0, 3.1, -D / 2, W - 0.05, 1.75, D - 0.05, { c: C.cream, ink: C.stoneL })
    gable(k, W - 0.05, D - 0.05, 4.85, 2.5, {
      c: C.teal,
      tc: C.teal,
      over: 0.34,
      wall: C.cream,
      ink: C.tealI,
      line: C.tealD,
      rows: 6,
    })
    // window full of loaves
    k.push().move(-1.45, 0.85, 0)
    k.slab(rrect(2.75, 1.75, 0.12, 3, 0, 0.72), -0.02, 0.14, { c: C.wood, ink: C.woodI })
    k.face(rrect(2.42, 1.42, 0.06, 2, 0, 0.72), 0.145, '#8a4a22')
    k.face(rrect(2.42, 0.72, 0.05, 2, 0, 1.06), 0.147, '#a86030')
    for (const [y, a] of [
      [
        0.06,
        [
          [-0.75, 0.95],
          [0.06, 1.05],
          [0.82, 0.9],
        ],
      ],
      [
        0.74,
        [
          [-0.62, 0.8],
          [0.2, 0.72],
          [0.84, 0.7],
        ],
      ],
    ]) {
      k.box(0, y - 0.07, 0.22, 2.4, 0.07, 0.26, { c: C.woodL, ink: C.woodI, w: 0.8 })
      a.forEach(([x, s]) => loaf(k, x, y - 0.02, 0.22, s * 0.82))
    }
    k.box(0, -0.32, 0.2, 3.0, 0.16, 0.5, { c: C.woodL, ink: C.woodI })
    k.pop()
    doorway(k, 'bakery', 1.75, 1.3, 2.12, { c: C.teal, cI: C.tealI, cs: C.tealD, cl: '#6cc6bb' })
    awning(k, -0.05, 3.08, 5.7, 0.8, 0.26, [C.red, C.cream], { ink: C.brickI })
    board(k, 0, 3.92, 0.03, 3.3, 0.98, 'Bakery', { t: '#a63a25', c: '#fff6dd' })
    for (const x of [-2.35, 2.35]) win(k, x, 3.5, 0.62, 0.86, { f: C.white, shut: null })
    // the big loaf over the door
    k.push().move(0, 5.72, 0.12)
    k.slab(disc(0.86, 22), -0.05, 0.1, { c: '#fff1cc', ink: C.woodI })
    k.path(
      disc(0.74, 22).map((p) => [...p, 0.104]),
      '#d9a566',
      0.7,
      true,
    )
    k.push().move(0, -0.3, 0.3).rx(0.32)
    loaf(k, 0, 0, 0, 1.32)
    k.pop()
    k.pop()
    // chimney
    k.push().move(1.75, 4.6, -2.9)
    k.box(0, 0, 0, 1.0, 3.5, 1.0, { c: C.brick, ink: C.brickI })
    bricks(k, -0.5, 0.5, 0.9, 3.4, 0.506, 13)
    side(k, 0.5, (k) => {
      k.move(-0.5, 0, 0)
      bricks(k, 0, 1, 0.9, 3.4, 0.006, 12)
    })
    apart(() => {
      left(k, 0.5, (k) => bricks(k, -0.5, 0.5, 0.9, 3.4, 0.006, 12))
      rear(k, 0.5, (k) => bricks(k, -0.5, 0.5, 0.9, 3.4, 0.006, 13))
    })
    k.box(0, 3.3, 0, 1.24, 0.24, 1.24, { c: C.stone, ink: C.stoneL })
    k.box(0, 3.54, 0, 0.8, 0.24, 0.8, { c: C.brickD, ink: C.brickI, tc: '#4a2114' })
    out.smoke = [k.P([0, 3.8, 0])]
    k.pop()
    side(k, W / 2, (k) => {
      win(k, 2.6, 1.05, 1.0, 1.15, { f: C.white, shut: C.teal, shutI: C.tealI, box: C.wood })
      win(k, 2.2, 3.45, 0.8, 0.95, { f: C.white })
    })
    apart(() => {
      left(k, W / 2, (k) => {
        bricks(k, -D, 0, 0.3, 2.9, 0.006, 34)
        win(k, -2.2, 1.05, 1.0, 1.15, { f: C.white, shut: C.teal, shutI: C.tealI, box: C.wood })
        win(k, -2.2, 3.45, 0.8, 0.95, { f: C.white })
      })
      rear(k, D, (k) => {
        bricks(k, -W / 2, W / 2, 0.3, 2.9, 0.006, 46)
        backDoor(k, 1.5, 1.05, 1.95, C.teal, C.tealI)
        win(k, -1.3, 1.05, 1.2, 1.15, { f: C.white, shut: C.teal, shutI: C.tealI, box: C.wood })
        board(k, 0, 3.92, 0.03, 2.6, 0.82, 'Bakery', { t: '#a63a25', c: '#fff6dd' })
        // logs for the oven
        for (let j = 0; j < 3; j++)
          for (let i = 0; i < 5 - j; i++)
            k.push()
              .move(-0.05 + (i + j / 2) * 0.24 - 0.4, 0.36 + j * 0.2, 0.05)
              .slab(disc(0.12, 8), 0, 0.42, {
                c: i % 2 ? C.woodL : '#e3b274',
                sc: C.wood,
                ink: C.woodI,
                w: 0.6,
              })
              .pop()
      })
    })
    // out front
    sack(k, -2.72, -0.0, 0.62, 1.05)
    sack(k, -2.2, 0, 0.86, 0.85)
  })
  solid(fb, -3.1, 3.1, -4.5, 0.12)
  solid(fb, -1.9, 0.1, 0, 0.5)
  solid(fb, -3.05, -1.85, 0, 1.15)
  vol(fb, -3, 3, -4.4, 0, 0, 4.9)
  vol(fb, -3.35, 3.35, -4.75, 0.35, 4.75, 6.4)
  vol(fb, -2.9, 2.8, 0, 0.82, 2.6, 3.1)
  stall('bakery', 'Bakery', fb, [1.75, 0], [1.75, 1.4], [-3, 3, -4.4, 0.1, 7.3], {
    dw: 1.3,
    dh: 2.12,
  })
  out.keepers.ada = fb.w(3.35, 1.45)
  aboard(K, ...fb.w(-0.55, 1.75), 0.3, fr('3', '4', 'cup'))
  pot(K, ...fb.w(3.55, 0.35), 'ball')

  /* ---- Pizza ---- */
  zone()
  const fp = spotFrame(-6.1, -13.2, 0.2)
  put(fp, (k) => {
    const W = 5.2,
      D = 4
    k.box(0, 0, -D / 2, W + 0.12, 0.2, D + 0.12, { c: C.stone, ink: C.stoneL })
    k.box(0, 0.16, -D / 2, W, 3.3, D, { c: '#ffe9b8', ink: '#7a5a2c' })
    k.box(0, 0.16, -D / 2, W + 0.06, 0.92, D + 0.06, { c: '#63b06c', ink: C.leafI })
    for (let i = 1; i < 10; i++)
      k.seg(
        [-W / 2 + (i * W) / 10, 0.2, 0.035],
        [-W / 2 + (i * W) / 10, 1.06, 0.035],
        '#3f8a4c',
        0.5,
      )
    side(k, W / 2 + 0.03, (k) => {
      for (let i = 1; i < 8; i++)
        k.seg([(i * D) / 8, 0.2, 0.006], [(i * D) / 8, 1.06, 0.006], '#3f8a4c', 0.5)
    })
    k.box(0, 3.36, -D / 2, W + 0.3, 0.34, D + 0.3, { c: C.red, ink: C.redI, tc: '#f0b9a0' })
    k.box(0, 3.62, -D / 2 - 0.05, W - 0.1, 0.1, D - 0.2, { c: '#f3dcb4', ink: C.redI, w: 0.5 })
    // the hatch, with the oven's fire behind it
    k.push().move(0.85, 1.18, 0)
    k.slab(rrect(2.75, 1.42, 0.1, 3, 0, 0.6), -0.02, 0.13, { c: C.wood, ink: C.woodI })
    k.face(rrect(2.45, 1.14, 0.05, 2, 0, 0.62), 0.135, '#7a3a1c')
    k.face(arch(1.05, 0.9, 10, 0.55, 0.1), 0.14, C.brick)
    k.path(
      arch(1.05, 0.9, 10, 0.55, 0.1).map((p) => [...p, 0.145]),
      C.brickI,
      0.6,
      true,
    )
    k.face(arch(0.72, 0.66, 10, 0.55, 0.1), 0.146, '#3a130a')
    k.face(
      [
        [0.27, 0.1],
        [0.83, 0.1],
        [0.74, 0.42],
        [0.63, 0.28],
        [0.53, 0.55],
        [0.42, 0.3],
        [0.34, 0.4],
      ],
      0.15,
      '#f4761c',
    )
    k.face(
      [
        [0.4, 0.1],
        [0.7, 0.1],
        [0.63, 0.27],
        [0.55, 0.4],
        [0.47, 0.25],
      ],
      0.153,
      '#ffd15a',
    )
    k.box(-0.62, -0.16, 0.24, 1.76, 0.15, 0.62, { c: C.woodL, ink: C.woodI })
    k.box(0.9, -0.5, 0.24, 1.3, 0.15, 0.66, { c: C.woodL, ink: C.woodI })
    for (const x of [0.4, 1.4])
      k.box(x, -0.86, 0.1, 0.1, 0.36, 0.36, { c: C.wood, ink: C.woodI, w: 0.7 })
    k.cyl(-0.72, 0, 0.28, 0.32, 0.32, 0.05, 16, { c: C.white, ink: '#7a86a6' })
    k.cyl(-0.72, 0.05, 0.28, 0.27, 0.27, 0.05, 16, {
      c: '#e2a04a',
      ink: '#7a3d12',
      tc: '#ffd670',
      w: 0.7,
    })
    for (const [x, z] of [
      [-0.82, 0.2],
      [-0.6, 0.25],
      [-0.72, 0.42],
    ])
      k.cyl(x, 0.1, z, 0.055, 0.055, 0.015, 8, { c: C.red, ink: C.redI, w: 0.4, rim: 0 })
    k.pop()
    doorway(k, 'pizza', -1.62, 1.2, 2.05, {
      c: '#4f9f57',
      cI: C.leafI,
      cs: '#377a41',
      cl: '#79c27a',
    })
    awning(k, 0, 3.26, 5.1, 0.84, 0.36, ['#ffffff', C.red, '#ffffff', '#63b06c'], {
      n: 11,
      ink: '#5d3014',
    })
    // the pizza on the roof, one slice on its way out
    k.push()
      .move(0.15, 3.66, -1.5)
      .ry(Math.PI / 4 - 0.12)
    for (const x of [-0.85, 0.85]) k.box(x, 0, -0.12, 0.14, 1.0, 0.14, { c: C.woodD, ink: C.woodI })
    k.move(0, 1.68, 0).rx(-0.16)
    const n = 8
    for (let i = 0; i < n; i++) {
      const a0 = (i / n) * 6.2832 + 0.1,
        a1 = a0 + 6.2832 / n,
        am = (a0 + a1) / 2,
        o = i === 7 ? 0.42 : 0
      k.push().move(Math.cos(am) * o, Math.sin(am) * o, o ? 0.1 : 0)
      const wedge = (r, a = a0, b = a1) => {
        const p = [[0, 0]]
        for (let j = 0; j <= 5; j++) {
          const t = a + ((b - a) * j) / 5
          p.push([Math.cos(t) * r, Math.sin(t) * r])
        }
        return p
      }
      k.slab(wedge(1.55), -0.13, 0.13, {
        c: '#d98b3a',
        sc: '#c27730',
        ink: '#6d340f',
        w: o ? 0.9 : 0.95,
        edge: 0,
      })
      // cheese and toppings, on both faces: it is seen from the front of the town and from the back
      for (const m of [1, -1]) {
        const flat = (r) => wedge(r).map((p) => [m * p[0], p[1]])
        k.push()
        if (m < 0) k.ry(Math.PI)
        k.face(flat(1.33), 0.134, '#ffd15f')
        k.path(
          flat(1.33)
            .slice(1)
            .map((p) => [...p, 0.138]),
          '#e08a2c',
          0.7,
        )
        k.seg([0, 0, 0.139], [m * Math.cos(a0) * 1.5, Math.sin(a0) * 1.5, 0.139], '#a85a1c', 0.7)
        if (o)
          k.seg([0, 0, 0.139], [m * Math.cos(a1) * 1.5, Math.sin(a1) * 1.5, 0.139], '#a85a1c', 0.7)
        for (const [r, t] of i % 2
          ? [[0.98, 0.5]]
          : [
              [1.05, 0.32],
              [0.62, 0.62],
            ]) {
          const a = a0 + (a1 - a0) * t
          k.push().move(m * Math.cos(a) * r, Math.sin(a) * r, 0.13)
          k.slab(disc(0.17, 12), 0, 0.045, { c: '#d9483b', ink: C.redI, w: 0.65, edge: 0 })
          k.face(disc(0.05, 7, -0.05, 0.06), 0.048, '#f08a72')
          k.pop()
        }
        if (i % 2)
          k.push()
            .move(m * Math.cos(am) * 0.6, Math.sin(am) * 0.6, 0.137)
            .rz(m * am)
            .face(
              [
                [-0.12, 0],
                [0, -0.06],
                [0.13, 0],
                [0, 0.06],
              ],
              0.003,
              '#4f9f57',
            )
            .pop()
        k.pop()
      }
      k.pop()
    }
    k.pop()
    side(k, W / 2, (k) => {
      win(k, 2.2, 1.55, 0.9, 1.0, { f: C.white, shut: '#63b06c', shutI: C.leafI })
    })
    apart(() => {
      left(k, W / 2, (k) => {
        for (let i = 1; i < 8; i++)
          k.seg([-(i * D) / 8, 0.2, 0.036], [-(i * D) / 8, 1.06, 0.036], '#3f8a4c', 0.5)
        win(k, -2.0, 1.55, 0.9, 1.0, { f: C.white, shut: '#63b06c', shutI: C.leafI })
      })
      rear(k, D, (k) => {
        for (let i = 1; i < 10; i++)
          k.seg(
            [-W / 2 + (i * W) / 10, 0.2, 0.035],
            [-W / 2 + (i * W) / 10, 1.06, 0.035],
            '#3f8a4c',
            0.5,
          )
        backDoor(k, -1.5, 1.05, 2.0, '#4f9f57', C.leafI)
        win(k, 1.2, 1.55, 1.3, 1.0, { f: C.white, shut: '#63b06c', shutI: C.leafI, box: C.wood })
        board(k, 0.0, 3.52, 0.17, 2.0, 0.7, 'Pizza', {
          t: '#b23a2c',
          c: '#fff6dd',
          rim: '#63b06c',
          ink: C.leafI,
        })
      })
    })
    board(k, 0.0, 3.52, 0.17, 2.3, 0.78, 'Pizza', {
      t: '#b23a2c',
      c: '#fff6dd',
      rim: '#63b06c',
      ink: C.leafI,
    })
    k.push().move(1.5, 3.6, -3.1)
    k.box(0, 0, 0, 0.7, 1.0, 0.7, { c: C.brick, ink: C.brickI })
    k.box(0, 0.96, 0, 0.88, 0.18, 0.88, { c: C.stone, ink: C.stoneL })
    out.smoke.push(k.P([0, 1.1, 0]))
    k.pop()
  })
  solid(fp, -2.7, 2.7, -4.1, 0.12)
  solid(fp, -0.65, 2.4, 0, 0.58)
  vol(fp, -2.6, 2.6, -4, 0, 0, 3.7)
  vol(fp, -2.6, 2.6, 0, 0.86, 2.65, 3.3)
  stall('pizza', 'Pizza', fp, [-1.62, 0], [-1.62, 1.4], [-2.6, 2.6, -4, 0.1, 5.6], {
    dw: 1.2,
    dh: 2.05,
  })
  out.keepers.pizza = fp.w(0.0, 1.2)
  out.serve.pizza = fp.w(0.75, 2.25)
  // a table with a checked cloth
  {
    const [x, z] = fp.w(4.1, -2)
    K.push().move(x, RISE, z)
    K.cyl(0, 0, 0, 0.24, 0.07, 0.1, 10, { c: C.woodD, ink: C.woodI })
    K.cyl(0, 0.1, 0, 0.06, 0.06, 0.6, 7, { c: C.wood, ink: C.woodI })
    K.cyl(0, 0.7, 0, 0.55, 0.52, 0.08, 18, { c: C.red, tc: C.white, ink: C.redI })
    for (let i = -2; i <= 2; i++)
      for (let j = -2; j <= 2; j++)
        if ((i + j) % 2 && Math.hypot(i, j) < 2.3)
          K.floor(rrect(0.18, 0.18, 0.01, 1, i * 0.19, j * 0.19), 0.785, C.red)
    K.cyl(0.05, 0.78, 0, 0.09, 0.07, 0.16, 8, { c: C.white, ink: '#7a86a6', w: 0.7 })
    K.pop()
    out.solids.push({ x, z, r: 1.2 })
    for (const a of [0.6, 2.6]) {
      const sx = x + Math.cos(a) * 0.95,
        sz = z + Math.sin(a) * 0.8
      K.push().move(sx, RISE, sz)
      K.cyl(0, 0, 0, 0.14, 0.18, 0.42, 9, { c: C.wood, ink: C.woodI })
      K.cyl(0, 0.42, 0, 0.23, 0.22, 0.08, 11, { c: '#63b06c', ink: C.leafI })
      K.pop()
    }
  }

  /* ---- Fabric ---- (faces the square from the west) */
  zone()
  const ff = spotFrame(-16.1, 3.9, Math.PI / 2 - 0.16)
  put(ff, (k) => {
    const W = 5.6,
      D = 4
    k.box(0, 0, -D / 2, W + 0.14, 0.22, D + 0.14, { c: C.stone, ink: C.stoneL })
    k.box(0, 0.18, -D / 2, W, 3.0, D, { c: '#c9b2ec', ink: '#4a3470' })
    for (let i = 0; i < 13; i++)
      k.face(
        [
          [-W / 2 + 0.1 + i * 0.43, 0.95],
          [-W / 2 + 0.2 + i * 0.43, 0.95],
          [-W / 2 + 0.2 + i * 0.43, 3.15],
          [-W / 2 + 0.1 + i * 0.43, 3.15],
        ],
        0.004,
        '#d8c6f4',
      )
    k.box(0, 0.18, -D / 2, W + 0.05, 0.72, D + 0.05, { c: '#a688d6', ink: '#4a3470' })
    // a patchwork roof
    const RH = 2.1,
      ov = 0.4,
      dz = D / 2 + ov,
      ang = Math.atan2(RH, dz),
      L = Math.hypot(RH, dz)
    k.push().move(0, 3.16, -D / 2)
    for (const s of [-1, 1])
      k.push()
        .move(s * (W / 2), 0, 0)
        .ry((s * Math.PI) / 2)
        .slab(
          [
            [-D / 2, 0],
            [D / 2, 0],
            [0, RH * 0.86],
          ],
          -0.05,
          0,
          { c: '#c9b2ec', ink: '#4a3470' },
        )
        .pop()
    const pc = ['#f58fa5', '#fbd05a', '#7cc7e8', '#fff1d2', '#8fd08a', '#f2905a', '#b590e4']
    for (const s of [1, -1]) {
      k.push()
        .move(0, 0, s * dz)
        .ry(s > 0 ? 0 : Math.PI)
        .rx(-Math.PI / 2 + ang)
      const w = W + 0.7
      k.slab(
        [
          [-w / 2, 0],
          [w / 2, 0],
          [w / 2, L + 0.06],
          [-w / 2, L + 0.06],
        ],
        0,
        0.17,
        { c: '#fff1d2', sc: '#d9c6f0', ink: '#4a3470' },
      )
      {
        const nx = 8,
          ny = 4
        for (let i = 0; i < nx; i++)
          for (let j = 0; j < ny; j++) {
            const a = -w / 2 + (w * i) / nx,
              b = (L * j) / ny,
              ww = w / nx,
              hh = L / ny,
              c = pc[(i * 3 + j * 5) % 7],
              pat = (i * 2 + j) % 4
            k.face(
              [
                [a + 0.02, b + 0.02],
                [a + ww - 0.02, b + 0.02],
                [a + ww - 0.02, b + hh - 0.02],
                [a + 0.02, b + hh - 0.02],
              ],
              0.173,
              c,
            )
            if (pat === 0)
              for (const [u, v] of [
                [0.3, 0.3],
                [0.7, 0.3],
                [0.3, 0.7],
                [0.7, 0.7],
              ])
                k.face(disc(0.075, 8, a + ww * u, b + hh * v), 0.177, '#ffffff')
            if (pat === 2)
              for (const v of [0.3, 0.7])
                k.face(
                  [
                    [a + 0.04, b + hh * v - 0.045],
                    [a + ww - 0.04, b + hh * v - 0.045],
                    [a + ww - 0.04, b + hh * v + 0.045],
                    [a + 0.04, b + hh * v + 0.045],
                  ],
                  0.177,
                  '#ffffff',
                )
          }
        for (let i = 1; i < nx; i++)
          k.seg(
            [-w / 2 + (w * i) / nx, 0.02, 0.18],
            [-w / 2 + (w * i) / nx, L, 0.18],
            '#7a5aa8',
            0.42,
          )
        for (let j = 1; j < ny; j++)
          k.seg([-w / 2, (L * j) / ny, 0.18], [w / 2, (L * j) / ny, 0.18], '#7a5aa8', 0.42)
      }
      k.pop()
    }
    k.pop()
    // the spool on top, with its needle
    k.push().move(1.35, 5.12, -D / 2)
    k.cyl(0, 0, 0, 0.72, 0.72, 0.2, 18, { c: C.woodL, ink: C.woodI })
    k.lathe(
      0,
      0.2,
      0,
      [
        [0.5, 0],
        [0.6, 0.1],
        [0.62, 0.6],
        [0.6, 1.1],
        [0.5, 1.2],
      ],
      18,
      { c: '#f2654f', ink: C.redI },
    )
    for (let i = 0; i < 8; i++) {
      const y = 0.28 + i * 0.14,
        p = []
      for (let j = 0; j <= 18; j++) {
        const a = (j / 18) * 6.283,
          r = 0.625
        p.push([Math.sin(a) * r, y + (j / 18) * 0.07, Math.cos(a) * r])
      }
      k.path(p, '#c23f30', 0.5)
    }
    k.cyl(0, 1.4, 0, 0.72, 0.72, 0.2, 18, { c: C.woodL, ink: C.woodI })
    k.cyl(0, 1.6, 0, 0.2, 0.2, 0.012, 10, { c: C.woodD, ink: C.woodI, w: 0.5 })
    k.rod([0.95, -0.2, 0.5], [0.35, 2.35, 0.62], 0.07, 7, {
      c: '#dfe6ef',
      ink: '#4f6073',
      r1: 0.09,
    })
    k.path(
      [
        [0.38, 2.2, 0.7],
        [0.9, 1.9, 0.75],
        [1.05, 1.2, 0.7],
        [0.62, 0.7, 0.45],
      ],
      '#c23f30',
      1.2,
    )
    k.pop()
    // rolls of cloth in the window
    k.push().move(-1.15, 0.98, 0)
    k.slab(rrect(2.7, 1.72, 0.12, 3, 0, 0.72), -0.02, 0.13, { c: C.white, ink: '#4a3470' })
    k.face(rrect(2.38, 1.4, 0.06, 2, 0, 0.72), 0.135, '#6d4f9c')
    ;['#f58fa5', '#fbd05a', '#7cc7e8', '#8fd08a', '#f2905a'].forEach((c, i) => {
      const x = -0.92 + i * 0.46,
        h = 1.02 + ((i * 37) % 5) * 0.06
      k.cyl(x, 0.03, 0.25, 0.17, 0.17, h, 11, { c, ink: '#4a3470', tc: '#fff6dd', w: 0.8 })
      k.cyl(x, 0.03 + h, 0.25, 0.06, 0.06, 0.05, 7, { c: C.woodD, ink: C.woodI, w: 0.5 })
      for (let j = 1; j < 4; j++)
        k.seg([x - 0.12, (h * j) / 4, 0.42], [x + 0.12, (h * j) / 4, 0.42], '#ffffff', 0.9)
    })
    k.box(0, -0.18, 0.2, 2.95, 0.16, 0.5, { c: C.white, ink: '#4a3470' })
    k.pop()
    doorway(k, 'fabric', 1.6, 1.25, 2.08, {
      c: '#fbc84a',
      cI: C.yellowI,
      cs: '#d99a2a',
      cl: '#ffde80',
      in: '#4d356f',
    })
    awning(k, 0, 3.22, 5.4, 0.78, 0.32, ['#f58fa5', '#fff6ee'], { ink: '#7a2c44' })
    board(k, 0, 3.42, 0.72, 2.6, 0.82, 'Fabric', {
      t: '#6d4da0',
      c: '#fff6ee',
      rim: '#a688d6',
      ink: '#4a3470',
    })
    side(k, W / 2, (k) => {
      win(k, 2.2, 1.4, 0.95, 1.1, { f: C.white, shut: '#fbc84a', shutI: C.yellowI, box: '#a688d6' })
    })
    apart(() => {
      left(k, W / 2, (k) =>
        win(k, -2.0, 1.4, 0.95, 1.1, {
          f: C.white,
          shut: '#fbc84a',
          shutI: C.yellowI,
          box: '#a688d6',
        }),
      )
      rear(k, D, (k) => {
        for (let i = 0; i < 13; i++)
          k.face(
            [
              [-W / 2 + 0.1 + i * 0.43, 0.95],
              [-W / 2 + 0.2 + i * 0.43, 0.95],
              [-W / 2 + 0.2 + i * 0.43, 3.15],
              [-W / 2 + 0.1 + i * 0.43, 3.15],
            ],
            0.004,
            '#d8c6f4',
          )
        backDoor(k, 1.7, 1.0, 1.95, '#fbc84a', C.yellowI)
        win(k, -1.75, 1.4, 0.95, 1.05, { f: C.white, shut: '#fbc84a', shutI: C.yellowI })
        board(k, 0, 2.55, 0.03, 1.9, 0.66, 'Fabric', {
          t: '#6d4da0',
          c: '#fff6ee',
          rim: '#a688d6',
          ink: '#4a3470',
        })
      })
    })
    // a basket of rolls by the door
    k.push().move(2.55, 0, 0.62)
    ;['#7cc7e8', '#f2905a', '#8fd08a'].forEach((c, i) =>
      k.rod(
        [-0.12 + i * 0.13, 0.2, 0],
        [-0.3 + i * 0.3, 1.15 + i * 0.08, -0.08 + i * 0.06],
        0.12,
        9,
        { c, ink: '#4a3470', w: 0.8 },
      ),
    )
    k.lathe(
      0,
      0,
      0,
      [
        [0.26, 0],
        [0.36, 0.42],
        [0.4, 0.44],
        [0.4, 0.54],
        [0.3, 0.54],
      ],
      12,
      { c: C.wood, ink: C.woodI, bands: [C.wood, C.woodL, C.woodL, C.woodD] },
    )
    k.pop()
  })
  solid(ff, -2.9, 2.9, -4.1, 0.1)
  solid(ff, -2.7, 0.35, 0, 0.5)
  round(ff, 2.6, 0.62, 0.42)
  vol(ff, -2.8, 2.8, -4, 0, 0, 3.2)
  vol(ff, -3.2, 3.2, -4.45, 0.42, 3.15, 4.6)
  vol(ff, -2.75, 2.75, 0, 0.8, 2.6, 3.2)
  stall('fabric', 'Fabric', ff, [1.6, 0], [1.6, 1.45], [-2.8, 2.8, -4, 0.1, 5.6], {
    dw: 1.25,
    dh: 2.08,
  })
  out.keepers.fabric = ff.w(0.1, 1.25)
  out.serve.fabric = ff.w(-0.9, 2.3)

  /* ---- Juice ---- */
  zone()
  const J = [13.5, 17.8],
    fj = spotFrame(...J, 0)
  K.at(J[0], 0, J[1], (k) => {
    k.size(0.86)
    k.cyl(0, 0, 0, 1.8, 1.8, 0.02, 24, { c: C.stone, ink: C.stoneL })
    k.cyl(0, 0.02, 0, 1.38, 1.44, 0.74, 20, {
      c: '#ff9a3d',
      side: ['#ff9a3d', '#fff1d2'],
      ink: '#7a360b',
    })
    k.cyl(0, 0.76, 0, 1.64, 1.64, 0.14, 24, { c: C.woodL, ink: C.woodI, tc: '#fbdcae' })
    slim.push()
    slim.M = k.M.slice()
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2
      slim.cyl(Math.sin(a) * 1.26, 0.88, Math.cos(a) * 1.26, 0.065, 0.065, 2.75, 7, {
        c: C.white,
        ink: C.woodI,
      })
    }
    slim.pop()
    k.floor(disc(0.86, 22), 0.906, '#6b3318')
    k.path(
      disc(0.86, 22).map((p) => [p[0], 0.91, p[1]]),
      C.woodI,
      0.7,
      true,
    )
    k.push().move(0, 0.26, 0)
    k.lathe(
      0,
      3.3,
      0,
      [
        [1.36, 0],
        [1.62, 0.08],
        [1.68, 0.26],
        [1.55, 0.74],
        [1.2, 1.14],
        [0.7, 1.4],
        [0.24, 1.46],
        [0.08, 1.38],
      ],
      24,
      {
        c: '#ff9a3d',
        ink: '#7a360b',
        bands: ['#fff1d2', '#ffb05e', '#ff9a3d', '#ff9a3d', '#ff9a3d', '#ff9a3d', '#ff8a2a'],
      },
    )
    for (let i = 0; i < 40; i++) {
      const a = q() * 6.283,
        e = 0.25 + q() * 1.0,
        r = 1.68 * Math.cos(e * 0.95),
        y = 3.38 + 1.4 * Math.sin(e)
      k.push()
        .move(Math.sin(a) * r, y, Math.cos(a) * r)
        .ry(a)
        .rx(-e)
      k.face(disc(0.042, 6), 0.026, '#e87a1c')
      k.pop()
    }
    k.push().move(0.04, 4.7, 0).size(0.85)
    k.cyl(0, 0, 0, 0.09, 0.07, 0.22, 7, { c: '#8a5a2c', ink: C.woodI })
    k.push().ry(0.5).rz(0.35)
    k.solid(
      [
        [0, 0.1, 0],
        [0.35, 0.18, 0.24],
        [0.95, 0.12, 0.0],
        [0.35, 0.18, -0.24],
        [0.42, 0.24, 0],
      ],
      [
        [0, 1, 4],
        [1, 2, 4],
        [2, 3, 4],
        [3, 0, 4],
        [3, 2, 1, 0],
      ],
      { c: C.leaf, ink: C.leafI, edge: 0.4, crease: 0.99 },
    )
    k.pop()
    k.pop()
    {
      const a = [0.45, 4.4, -0.3],
        b = [1.0, 6.1, -0.3],
        n = 7
      for (let i = 0; i < n; i++) {
        const t = (v) => a.map((p, j) => p + (b[j] - p) * v)
        k.rod(t(i / n), t((i + 1) / n), 0.11, 9, { c: i % 2 ? C.white : C.red, ink: C.redI })
      }
      k.rod(b, [1.6, 6.4, -0.3], 0.11, 9, { c: C.white, ink: C.redI })
    }
    k.pop()
    // jugs, each a different part full
    const jug = (a, f, c, cd) => {
      k.push()
        .move(Math.sin(a) * 1.36, 0.9, Math.cos(a) * 1.36)
        .ry(a + 0.9)
      const H = 0.6
      k.lathe(
        0,
        0,
        0,
        [
          [0.16, 0],
          [0.19, H * f],
        ],
        11,
        { c, ink: cd, w: 0.6 },
      )
      k.cyl(0, H * f - 0.01, 0, 0.19, 0.19, 0.012, 11, {
        c,
        tc: '#fff3d0',
        ink: cd,
        w: 0.3,
        rim: 0,
      })
      k.lathe(
        0,
        H * f,
        0,
        [
          [0.19, 0],
          [0.19, H * (1 - f)],
          [0.22, H * (1 - f) + 0.05],
        ],
        11,
        { c: '#e4f6fb', ink: C.glassI, w: 0.7 },
      )
      for (const [p, r] of [
        [
          [0.18, 0.14, 0],
          [0.32, 0.2, 0],
        ],
        [
          [0.32, 0.2, 0],
          [0.32, 0.44, 0],
        ],
        [
          [0.32, 0.44, 0],
          [0.18, 0.5, 0],
        ],
      ])
        k.rod(p, r, 0.03, 6, { c: '#e4f6fb', ink: C.glassI, w: 0.6 })
      k.pop()
    }
    jug(-0.12, 0.75, '#ff9a3d', '#a5500c')
    jug(1.75, 0.5, '#e0405a', '#7a1428')
    jug(2.3, 0.25, '#9b6ad0', '#4a2a78')
    for (const [a, r, y] of [
      [-0.62, 1.5, 0],
      [-0.82, 1.46, 0],
      [-0.72, 1.3, 0.12],
    ])
      k.ball(Math.sin(a) * r, 1.04 + y, Math.cos(a) * r, 0.145, {
        c: '#ffa53d',
        ink: '#7a360b',
        n: 9,
        m: 6,
        w: 0.75,
      })
    for (const a of [Math.PI / 4, (-3 * Math.PI) / 4]) {
      k.push().ry(a)
      board(k, 0, 0.4, 1.46, 1.75, 0.62, 'Juice', {
        t: '#d9601a',
        c: '#fff6dd',
        rim: '#6fbb63',
        ink: C.leafI,
      })
      k.pop()
    }
  })
  round(fj, 0, 0, 1.62)
  out.shades.push({ x: J[0], y: 3.75, z: J[1], r: 1.25 })
  stall('juice', 'Juice', fj, [-1.2, -0.5], [-2.2, -0.85], [-1.5, 1.5, -1.5, 1.5, 4.1], {
    face: 1.2,
  })
  out.keepers.juice = [J[0] - 0.05, J[1] - 0.05, 0.1]
  out.serve.juice = [J[0] - 2.0, J[1] + 1.0]

  /* ---- Produce ---- */
  zone()
  const fr2 = spotFrame(-7.7, 18.4, 1.44)
  put(fr2, (k) => {
    const W = 4.4
    for (const x of [-W / 2 + 0.1, W / 2 - 0.1]) {
      k.cyl(x, 0, 0.05, 0.08, 0.08, 2.98, 7, { c: C.white, ink: C.woodI })
      k.cyl(x, 0, -2.1, 0.08, 0.08, 3.58, 7, { c: C.white, ink: C.woodI })
    }
    k.push().move(0, 3.75, -2.2)
    awning(k, 0, 0, W + 0.3, 2.6, 0.62, ['#63b06c', C.white], { n: 9, ink: C.leafI })
    k.pop()
    k.box(0, 0, -0.2, W - 0.1, 0.62, 1.1, { c: C.wood, ink: C.woodI, tc: C.woodD })
    for (let i = 1; i < 8; i++)
      k.seg([-W / 2 + (i * W) / 8, 0.02, 0.354], [-W / 2 + (i * W) / 8, 0.6, 0.354], C.woodI, 0.42)
    // sloping crates of fruit and vegetables
    const things = [
      ['#e0453a', '#6b1a14', 0.15],
      ['#ff9a3d', '#7a360b', 0.15],
      ['#8fd06a', '#2f6a1f', 0.17],
      ['#fbd05a', '#7d4a0c', 0.14],
    ]
    things.forEach(([c, ci, r], n) => {
      const x = -W / 2 + 0.62 + n * 1.05
      k.push().move(x, 0.66, -0.12).rx(0.34)
      k.box(0, 0, 0, 0.96, 0.24, 1.0, { c: C.woodL, ink: C.woodI, tc: C.woodD })
      for (let a = 0; a < 3; a++)
        for (let b = 0; b < 3; b++)
          k.ball(-0.29 + a * 0.29, 0.27 + (b % 2) * 0.02, -0.3 + b * 0.3, r, {
            c,
            ink: ci,
            n: 9,
            m: 6,
            w: 0.7,
          })
      k.pop()
    })
    // the scale, hanging
    k.push().move(1.45, 0, 0.0)
    k.rod([0, 3.1, -0.2], [0, 2.3, -0.2], 0.025, 5, { c: '#5f7480', ink: C.tealI, w: 0.6 })
    k.push().move(0, 2.08, -0.2)
    k.slab(disc(0.26, 18), -0.07, 0.07, { c: '#5ea4d8', ink: '#16335c' })
    k.face(disc(0.19, 16), 0.074, C.white)
    k.seg([0, 0, 0.08], [0.09, 0.12, 0.08], '#e0403f', 1)
    k.pop()
    for (const s of [-1, 1]) k.seg([s * 0.06, 1.84, -0.2], [s * 0.26, 1.52, -0.2], '#16335c', 0.6)
    k.lathe(
      0,
      1.42,
      -0.2,
      [
        [0.12, 0],
        [0.28, 0.08],
        [0.31, 0.12],
      ],
      14,
      { c: '#8fc1e4', ink: '#16335c' },
    )
    k.pop()
    for (const a of [0, Math.PI]) {
      k.push().move(0, 3.87, -1.35).ry(a)
      board(k, 0, 0, 0, 2.7, 0.74, 'Produce', {
        t: '#2f7a3c',
        c: '#fff6dd',
        rim: C.wood,
        ink: C.woodI,
      })
      k.pop()
    }
    // pumpkins and a cabbage crate beside it
    const pump = (x, z, s) => {
      k.push().move(x, 0, z).size(s)
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * 6.283
        k.ball(Math.cos(a) * 0.2, 0.27, Math.sin(a) * 0.2, 0.27, {
          c: i % 2 ? '#f98a2c' : '#ff9a3d',
          ink: '#7a360b',
          n: 8,
          m: 6,
          sy: 1,
          w: 0.7,
        })
      }
      k.rod([0, 0.45, 0], [0.06, 0.7, 0.02], 0.05, 6, { c: C.leafD, ink: C.leafI })
      k.pop()
    }
    pump(-2.75, 0.35, 1.05)
    pump(-2.95, -0.4, 0.8)
    pump(-2.45, 0.85, 0.62)
    crate(k, 2.75, 0, 0.1, 0.85, 0.45, 0.8)
    for (const [x, z] of [
      [2.57, 0.25],
      [2.93, 0.22],
      [2.75, -0.08],
    ])
      k.ball(x, 0.55, z, 0.23, { c: '#a5dc7c', ink: C.leafI, n: 9, m: 6, w: 0.8 })
  })
  solid(fr2, -2.35, 2.35, -2.25, 0.42)
  round(fr2, -2.72, 0.22, 0.78)
  round(fr2, 2.75, 0.1, 0.6)
  vol(fr2, -2.35, 2.35, -2.3, 0.55, 3.05, 3.9)
  vol(fr2, -2.15, 2.15, -0.75, 0.36, 0, 0.95)
  stall('produce', 'Produce', fr2, [0, 0.5], [0, 1.3], [-2.3, 2.3, -2.2, 0.4, 4.3])
  out.keepers.produce = fr2.w(0.35, -1.2)
  out.serve.produce = fr2.w(-1.5, 1.35)

  /* ---- Coins ---- */
  zone()
  const fo = spotFrame(15.36, -0.2, 0.32)
  put(fo, (k) => {
    const W = 5,
      D = 4.1,
      brass = { c: '#e8b64c', ink: '#6b4409' },
      wall = { f: C.white, shut: '#4fb0a6', shutI: C.tealI }
    k.box(0, 0, -D / 2, W + 0.14, 0.2, D + 0.14, { c: C.stone, ink: C.stoneL })
    k.box(0, 0.16, -D / 2, W, 3.2, D, { c: '#fff1d2', ink: '#7a5a2c' })
    k.box(0, 0.16, -D / 2, W + 0.06, 0.9, D + 0.06, { c: C.teal, ink: C.tealI })
    const panels = (w, z) => {
      for (let i = 0; i < 6; i++)
        k.path(
          rrect(w / 6 - 0.16, 0.56, 0.04, 1, -w / 2 + ((i + 0.5) * w) / 6, 0.62).map((p) => [
            ...p,
            z,
          ]),
          C.tealI,
          0.45,
          true,
        )
    }
    panels(W, 0.036)
    // a cornice with a row of brass studs, and the flat roof behind it
    const studs = (w) => {
      for (let i = 0; i < 12; i++)
        k.slab(disc(0.1, 10, -w / 2 + ((i + 0.5) * w) / 12, 3.5), 0.17, 0.21, { ...brass, w: 0.5 })
    }
    k.box(0, 3.32, -D / 2, W + 0.32, 0.36, D + 0.32, { c: C.tealD, ink: C.tealI, tc: '#a9d8cf' })
    k.box(0, 3.62, -D / 2 - 0.05, W - 0.1, 0.1, D - 0.2, { c: '#f3dcb4', ink: C.tealI, w: 0.5 })
    studs(W)
    // the window, and the prize machine that stands in it
    k.push().move(0.92, 1.16, 0)
    k.slab(arch(2.5, 1.86, 12, 0, -0.1), -0.02, 0.12, { c: C.woodL, ink: C.woodI })
    k.face(arch(2.2, 1.62, 12), 0.125, '#8a4a3a')
    k.slab(rrect(1.3, 1.24, 0.12, 3, 0, 0.62), 0.12, 0.17, { ...brass, w: 0.8 })
    k.face(rrect(1.06, 0.7, 0.08, 2, 0, 0.82), 0.174, '#eaf8fc')
    const balls = ['#e0564a', '#5b9bd5', '#fbc84a', '#6fbb63', '#b590e4', '#ff8fa8']
    for (let i = 0; i < 11; i++)
      k.face(
        disc(
          0.115,
          10,
          -0.4 + (i % 4) * 0.265 + (i > 3 && i < 8 ? 0.02 : 0),
          0.61 + Math.floor(i / 4) * 0.21,
        ),
        0.178,
        balls[i % balls.length],
      )
    k.face(rrect(0.42, 0.2, 0.05, 1, -0.2, 0.26), 0.176, '#4f3208')
    k.slab(disc(0.13, 12, 0.36, 0.26), 0.17, 0.21, { c: '#c78f2a', ink: '#6b4409', w: 0.6 })
    k.seg([0.36, 0.26, 0.22], [0.36, 0.44, 0.22], '#6b4409', 1.4)
    k.face(
      [
        [-1.0, 0.5],
        [-0.98, 0.8],
        [-0.75, 1.3],
        [-0.7, 1.1],
      ],
      0.18,
      '#ffffff',
    )
    k.box(0, -0.2, 0.14, 2.7, 0.14, 0.34, { c: C.woodL, ink: C.woodI })
    k.pop()
    doorway(k, 'coins', -1.55, 1.2, 2.05, {
      c: C.teal,
      cI: C.tealI,
      cs: C.tealD,
      cl: '#7cc9c0',
      trim: '#e8b64c',
    })
    awning(k, -1.55, 3.22, 1.8, 0.7, 0.3, ['#e8b64c', C.white], { n: 5, ink: '#6b4409' })
    // a dime as tall as a door on the roof, and a penny leaning on it, both with two faces
    const coin = (x, r, name, face, rim, ink) => {
      k.push().move(x, 3.7 + r, 0)
      k.slab(disc(r, 32), -0.13, 0.13, { c: rim, ink })
      for (const m of [0, Math.PI]) {
        k.push().ry(m)
        k.face(disc(r * 0.84, 30), 0.135, face)
        k.path(
          disc(r * 0.84, 30).map((p) => [...p, 0.138]),
          ink,
          0.6,
          true,
        )
        paint(k, 0, 0, 0.142, r * 1.5, r * 1.1, word(name, ink, 0.86))
        k.pop()
      }
      k.pop()
    }
    k.push()
      .move(-0.2, 0, -1.3)
      .ry(Math.PI / 4 - 0.32)
    for (const x of [-0.7, 0.7]) k.box(x, 3.66, -0.2, 0.14, 0.9, 0.14, { c: C.woodD, ink: C.woodI })
    coin(0, 1.22, '10¢', '#e6edf3', '#b4c2cf', '#40505f')
    k.move(1.62, 0, 0.42)
    coin(0, 0.72, '1¢', '#e9a56e', '#c47840', '#6b3112')
    k.pop()
    side(k, W / 2, (k) => {
      win(k, 2.1, 1.5, 0.95, 1.05, wall)
      k.push().move(2.05, 0, 0.032)
      panels(D, 0)
      k.pop()
    })
    left(k, W / 2, (k) => {
      win(k, -2.1, 1.5, 0.95, 1.05, wall)
      k.push().move(-2.05, 0, 0.032)
      panels(D, 0)
      k.pop()
    })
    rear(k, D, (k) => {
      panels(W, 0.036)
      studs(W)
      backDoor(k, 1.4, 1.05, 2.0, C.teal, C.tealI)
      win(k, -1.1, 1.5, 1.3, 1.0, { ...wall, box: C.wood })
      board(k, -1.1, 3.02, 0.03, 1.9, 0.6, 'Coins', {
        t: '#8a5a12',
        c: '#fff6dd',
        rim: '#e8b64c',
        ink: '#6b4409',
      })
    })
    board(k, 0.95, 3.5, 0.2, 2.3, 0.72, 'Coins', {
      t: '#8a5a12',
      c: '#fff6dd',
      rim: '#e8b64c',
      ink: '#6b4409',
    })
    // stacks of pennies on the step for show: ten of them stand as high as one dime does on its side
    k.push().move(2.72, 0, 0.42)
    for (let i = 0; i < 7; i++)
      k.cyl(0.02 * (i % 2), i * 0.07, 0, 0.24, 0.24, 0.065, 12, {
        c: '#e09a63',
        ink: '#6b3112',
        w: 0.5,
      })
    k.pop()
  })
  solid(fo, -2.6, 2.6, -4.2, 0.12)
  round(fo, 2.72, 0.42, 0.3)
  vol(fo, -2.5, 2.5, -4.1, 0, 0, 3.7)
  vol(fo, -1.6, 2.2, -2.4, -0.6, 3.7, 6)
  stall('coins', 'Coins', fo, [-1.55, 0], [-1.55, 1.4], [-2.5, 2.5, -4.1, 0.1, 5.9], {
    dw: 1.2,
    dh: 2.05,
  })
  out.keepers.coins = fo.w(0.5, 1.15)
  out.serve.coins = fo.w(1.0, 2.25)

  /* ---- Price Tags ---- */
  zone()
  const ft = spotFrame(39.7, -1.8, 0.055)
  put(ft, (k) => {
    const W = 4,
      D = 3.7,
      plum = '#8d5aa6',
      plumI = '#3f2350',
      wall = '#e9ddf8',
      frame = { f: C.white, shut: '#f2b53c', shutI: C.yellowI }
    // a tag: a card with a pointed end, a hole and a bit of string
    const tag = (w, h) => [
      [-w / 2, 0],
      [-w / 2 + h * 0.42, -h / 2],
      [w / 2, -h / 2],
      [w / 2, h / 2],
      [-w / 2 + h * 0.42, h / 2],
    ]
    // one tied to something: it hangs from (x, y) by its string
    const tied = (x, y, z, t, c, s = 1) => {
      k.push().move(x, y, z)
      k.seg([0, 0, 0.012], [0.02, -0.1 * s, 0.012], plumI, 0.6)
      k.move(0.02, -0.1 * s - 0.2 * s, 0).rz(-Math.PI / 2)
      k.slab(tag(0.44 * s, 0.26 * s), 0, 0.03, { c, ink: plumI, w: 0.6 })
      k.pop()
      if (t) paint(k, x + 0.02, y - 0.34 * s, z + 0.036, 0.25 * s, 0.17 * s, word(t, plumI, 0.9))
    }
    k.box(0, 0, -D / 2, W + 0.14, 0.2, D + 0.14, { c: C.stone, ink: C.stoneL })
    k.box(0, 0.16, -D / 2, W, 2.7, D, { c: wall, ink: plumI })
    k.box(0, 0.16, -D / 2, W + 0.06, 0.5, D + 0.06, { c: plum, ink: plumI })
    // the upper floor leans out over the street on its beams
    k.box(0, 2.86, -D / 2, W + 0.36, 0.2, D + 0.36, { c: C.woodL, ink: C.woodI })
    k.box(0, 3.06, -D / 2, W + 0.24, 1.15, D + 0.24, { c: '#fff4e0', ink: plumI })
    gable(k, W + 0.24, D + 0.24, 4.2, 1.75, {
      c: plum,
      over: 0.3,
      wall: '#fff4e0',
      ink: plumI,
      ink2: plumI,
      line: '#5d3672',
      rows: 5,
    })
    k.box(1.1, 4.9, -2.5, 0.52, 1.3, 0.52, { c: C.brick, ink: C.brickI })
    const beams = (w, z) => {
      for (const x of [-w / 2 + 0.1, w / 2 - 0.1])
        k.box(x, 3.06, z, 0.15, 1.12, 0.05, { c: C.woodD, ink: C.woodI, w: 0.6 })
    }
    beams(W + 0.24, 0.14)
    // the shop's sign is a tag as wide as the shop
    k.push().move(0.06, 3.86, 0.2).rz(0.05)
    k.slab(tag(3.5, 1.02), 0, 0.12, { c: '#ffd45e', ink: C.yellowI })
    k.face(disc(0.13, 14, -1.42, 0), 0.124, plumI)
    k.path(
      disc(0.2, 16, -1.42, 0).map((p) => [...p, 0.126]),
      C.yellowI,
      0.8,
      true,
    )
    paint(k, 0.24, 0, 0.13, 2.5, 0.86, word('Price Tags', '#6b2f7a', 0.86))
    k.pop()
    k.seg([-1.35, 3.8, 0.33], [-1.62, 4.5, 0.2], C.woodI, 1.4)
    k.seg([-1.35, 3.8, 0.33], [-1.18, 4.62, 0.2], C.woodI, 1.4)
    win(k, 0, 4.78, 0.55, 0.55, { f: C.white, bars: 0, sill: 0 })
    // the window, and what is for sale in it, each thing with its tag
    k.push().move(0.8, 0.92, 0)
    k.slab(rrect(2.02, 1.5, 0.08, 2, 0, 0.7), -0.02, 0.1, { c: C.white, ink: plumI })
    k.face(rrect(1.8, 1.28, 0.04, 2, 0, 0.7), 0.104, '#5d4378')
    k.face(rrect(1.8, 0.1, 0.02, 1, 0, 0.5), 0.107, '#c98a4c')
    k.face(disc(0.2, 14, -0.52, 0.28), 0.112, '#5b9bd5')
    k.face(rrect(0.14, 0.14, 0.02, 1, -0.52, 0.5), 0.111, '#a8d0f0')
    k.face(disc(0.17, 14, 0.06, 0.24), 0.112, '#e0564a')
    k.face(rrect(0.36, 0.06, 0.03, 1, 0.06, 0.12), 0.113, '#ffd45e')
    k.face(rrect(0.3, 0.32, 0.05, 1, 0.56, 0.24), 0.112, '#6fbb63')
    k.face(
      [
        [-0.72, 0.86],
        [-0.36, 0.86],
        [-0.44, 1.14],
        [-0.64, 1.14],
      ],
      0.112,
      '#ffb347',
    )
    k.face(rrect(0.05, 0.3, 0.01, 1, -0.54, 0.71), 0.111, C.white)
    k.face(rrect(0.5, 0.14, 0.05, 1, 0.12, 0.62), 0.112, '#4fb0a6')
    k.face(rrect(0.3, 0.22, 0.05, 1, 0.12, 0.76), 0.113, '#4fb0a6')
    k.face(disc(0.2, 12, 0.62, 0.78), 0.112, '#ff8fa8')
    k.box(0, -0.18, 0.14, 2.2, 0.12, 0.3, { c: C.woodL, ink: C.woodI })
    k.pop()
    tied(0.44, 1.36, 0.13, '', C.white, 0.62)
    tied(1.02, 1.28, 0.13, '', C.white, 0.62)
    tied(1.52, 1.86, 0.13, '', C.white, 0.62)
    doorway(k, 'tags', -1.18, 1.12, 2.0, {
      c: '#f2b53c',
      cI: C.yellowI,
      cs: '#c98a1c',
      cl: '#ffd77e',
      trim: C.white,
    })
    // a string of little tags all along under the beams
    const bunting = (w, z, n) => {
      for (let i = 0; i < n; i++)
        tied(
          -w / 2 + ((i + 0.5) * w) / n,
          2.86,
          z,
          '',
          ['#ff8fa8', '#ffd45e', '#8fd0c4', '#ffffff', '#9fc5ee'][i % 5],
          0.8,
        )
    }
    bunting(W, 0.1, 11)
    side(k, W / 2, (k) => {
      win(k, 1.9, 1.05, 0.95, 1.05, frame)
      k.push().move(0, 0, 0.12)
      win(k, 1.9, 3.3, 0.9, 0.62, { f: C.white, sill: 0 })
      k.pop()
    })
    apart(() => {
      left(k, W / 2, (k) => {
        win(k, -1.9, 1.05, 0.95, 1.05, frame)
        k.push().move(0, 0, 0.12)
        win(k, -1.9, 3.3, 0.9, 0.62, { f: C.white, sill: 0 })
        k.pop()
      })
      rear(k, D, (k) => {
        backDoor(k, 1.0, 1.0, 1.95, plum, plumI)
        win(k, -0.9, 1.05, 1.2, 0.95, { ...frame, box: C.wood })
        bunting(W, 0.1, 11)
        k.push().move(0.06, 3.7, 0.16)
        k.slab(tag(2.7, 0.82), 0, 0.1, { c: '#ffd45e', ink: C.yellowI })
        k.face(disc(0.1, 12, -1.1, 0), 0.104, plumI)
        paint(k, 0.18, 0, 0.11, 1.9, 0.66, word('Price Tags', '#6b2f7a', 0.86))
        k.pop()
      })
    })
    // a chest of drawers out on the step, with a hat on it, and both for sale
    k.push().move(1.44, 0, 0.52)
    k.box(0, 0.02, 0, 0.84, 0.86, 0.5, { c: '#c98a4c', ink: C.woodI })
    for (const y of [0.14, 0.42, 0.64]) {
      k.face(rrect(0.68, 0.18, 0.02, 1, 0, y + 0.06), 0.254, '#e3ae72')
      k.face(disc(0.035, 8, 0, y + 0.06), 0.258, C.yellowI)
    }
    k.cyl(-0.2, 0.88, 0, 0.26, 0.26, 0.05, 14, { c: '#4a5d8a', ink: '#1a2440', w: 0.7 })
    k.cyl(-0.2, 0.93, 0, 0.16, 0.14, 0.2, 12, { c: '#4a5d8a', ink: '#1a2440', w: 0.7 })
    k.pop()
    tied(1.7, 0.86, 0.79, '$', C.white, 1)
  })
  solid(ft, -2.12, 2.12, -3.9, 0.14)
  solid(ft, 0.98, 1.9, 0.14, 0.82)
  vol(ft, -2, 2, -3.7, 0, 0, 2.9)
  vol(ft, -2.12, 2.12, -3.85, 0.15, 2.9, 5.1)
  stall('tags', 'Price Tags', ft, [-1.18, 0], [-1.18, 1.4], [-2, 2, -3.7, 0.14, 5.6], {
    dw: 1.12,
    dh: 2.0,
  })
  out.keepers.tags = ft.w(0.42, 1.0)
  out.serve.tags = ft.w(1.0, 2.25)

  /* ---- Bulk Bins ---- */
  zone()
  const fk = spotFrame(-27.05, -2.9, 0.588)
  put(fk, (k) => {
    const W = 3.4,
      D = 4.4,
      steel = { c: '#c3d0dc', ink: '#40505f' },
      honey = '#ffd58a',
      honeyI = '#7a4a1c',
      frame = { f: C.white }
    k.box(0, 0, -D / 2, 5.3, 0.2, D + 0.14, { c: C.stone, ink: C.stoneL })
    k.push().move(-0.95, 0, 0)
    k.box(0, 0.16, -D / 2, W, 2.75, D, { c: honey, ink: honeyI })
    k.box(0, 0.16, -D / 2, W + 0.06, 0.34, D + 0.06, { c: C.brick, ink: C.brickI })
    const planks = (w, z, h = 2.9) => {
      for (let i = 1; i < Math.round(w / 0.36); i++) {
        const x = -w / 2 + (i * w) / Math.round(w / 0.36)
        k.seg([x, 0.5, z], [x, h, z], '#d9a55a', 0.6)
      }
    }
    planks(W, 0.004)
    gable(k, W, D, 2.9, 1.9, {
      c: C.brick,
      over: 0.32,
      wall: honey,
      ink: C.brickI,
      ink2: honeyI,
      line: '#8f3626',
      rows: 5,
    })
    // the loft: a hoist for the sacks
    k.slab(rrect(0.86, 0.9, 0.04, 1, 0, 3.72), -0.02, 0.07, { c: C.white, ink: honeyI })
    k.face(rrect(0.68, 0.74, 0.03, 1, 0, 3.72), 0.074, '#8a4a2a')
    k.seg([-0.32, 3.38, 0.08], [0.32, 4.06, 0.08], C.white, 1.6)
    k.seg([0.32, 3.38, 0.08], [-0.32, 4.06, 0.08], C.white, 1.6)
    k.rod([0, 4.52, -0.2], [0, 4.52, 0.62], 0.07, 6, { c: C.woodD, ink: C.woodI })
    k.seg([0, 4.5, 0.52], [0, 4.2, 0.52], C.woodI, 1.1)
    sack(k, 0, 3.78, 0.52, 0.72)
    doorway(k, 'bulk', -0.8, 1.2, 2.05, {
      c: C.brick,
      cI: C.brickI,
      cs: '#8f3626',
      cl: '#e58d72',
      trim: C.white,
    })
    // the window: four bins, each with something else in it
    k.push().move(0.78, 1.0, 0)
    k.slab(rrect(1.56, 1.36, 0.07, 2, 0, 0.6), -0.02, 0.1, { c: C.white, ink: honeyI })
    k.face(rrect(1.36, 1.16, 0.04, 2, 0, 0.6), 0.104, '#7a4a30')
    ;['#edc77e', '#8a5a3a', '#e8893c', '#7fb069'].forEach((c, i) => {
      const [x, y] = [-0.34 + (i % 2) * 0.68, i < 2 ? 0.64 : 0.08]
      k.face(rrect(0.6, 0.5, 0.04, 1, x, y + 0.25), 0.107, '#eaf8fc')
      k.face(rrect(0.6, i % 3 ? 0.26 : 0.36, 0.04, 1, x, y + (i % 3 ? 0.13 : 0.18)), 0.11, c)
    })
    k.box(0, -0.18, 0.14, 1.76, 0.12, 0.3, { c: C.woodL, ink: C.woodI })
    k.pop()
    board(k, 0, 2.84, 0.1, 2.9, 0.72, 'Bulk Bins', {
      t: '#7a2f1c',
      c: '#fff6dd',
      rim: C.brick,
      ink: C.brickI,
    })
    apart(() => {
      left(k, W / 2, (k) => {
        win(k, -2.2, 1.1, 1.0, 0.95, { ...frame, box: C.wood })
        k.push().move(-D / 2, 0, 0)
        planks(D, 0.004, 1.0)
        k.pop()
      })
      rear(k, D, (k) => {
        planks(W, 0.004)
        backDoor(k, 0.8, 1.05, 2.0, C.brick, C.brickI)
        win(k, -0.8, 1.1, 0.95, 0.9, { ...frame, box: C.wood })
        board(k, 0, 2.9, 0.1, 2.5, 0.64, 'Bulk Bins', {
          t: '#7a2f1c',
          c: '#fff6dd',
          rim: C.brick,
          ink: C.brickI,
        })
      })
    })
    k.pop()
    // the oats stand beside it in a steel bin, marked up its side the way the trough inside is marked
    for (const [z, r, h] of [
      [-1.15, 0.82, 4.5],
      [-3.1, 0.8, 3.7],
    ]) {
      k.cyl(1.86, 0.2, z, r, r, h, 20, steel)
      for (let y = 0.95; y < h; y += 0.72)
        k.cyl(1.86, y, z, r + 0.025, r + 0.025, 0.06, 20, { c: '#dbe5ee', ink: '#6a7a8a', w: 0.4 })
      k.cyl(1.86, h + 0.2, z, r + 0.1, 0.1, 0.72, 20, { c: '#8fa0b2', ink: '#40505f' })
      k.ball(1.86, h + 0.98, z, 0.1, { c: C.yellow, ink: C.yellowI, n: 8, m: 5 })
    }
    k.push().move(1.86, 0, -0.32)
    k.slab(rrect(0.4, 3.3, 0.04, 1, 0, 2.75), 0, 0.05, { c: C.white, ink: '#40505f', w: 0.8 })
    k.face(rrect(0.24, 2.1, 0.03, 1, 0, 2.2), 0.054, '#edc77e')
    for (let i = 0; i <= 12; i++)
      k.seg(
        [-0.17, 1.2 + i * 0.26, 0.058],
        [i % 4 ? -0.05 : 0.08, 1.2 + i * 0.26, 0.058],
        '#5a2f14',
        i % 4 ? 0.7 : 1.3,
      )
    // its spout, over a barrow
    k.push().move(0, 0.86, 0.1).rx(0.7)
    k.box(0, -0.1, 0.1, 0.34, 0.5, 0.3, { c: '#8fa0b2', ink: '#40505f' })
    k.pop()
    k.box(0, 0.2, 0.62, 0.9, 0.36, 0.62, { c: C.wood, ink: C.woodI })
    k.face(rrect(0.7, 0.16, 0.03, 1, 0, 0.38), 0.94, C.woodL)
    k.lathe(
      0,
      0.5,
      0.62,
      [
        [0.3, 0],
        [0.22, 0.12],
        [0.02, 0.2],
      ],
      12,
      { c: '#edc77e', ink: '#a8782f' },
    )
    k.pop()
  })
  solid(fk, -2.75, 2.75, -4.5, 0.12)
  solid(fk, 1.36, 2.36, 0.12, 0.72)
  vol(fk, -2.65, 0.95, -4.4, 0, 0, 2.9)
  vol(fk, -2.2, 0.5, -4.6, 0.2, 2.9, 4.4)
  vol(fk, 1.1, 2.62, -3.9, -0.3, 0, 4.4)
  stall('bulk', 'Bulk Bins', fk, [-1.75, 0], [-1.75, 1.4], [-2.65, 2.65, -4.4, 0.14, 5.2], {
    dw: 1.2,
    dh: 2.05,
  })
  out.keepers.bulk = fk.w(0.35, 1.0)
  out.serve.bulk = fk.w(0.6, 2.15)

  /* ---- clock tower ---- */
  zone()
  const fc = spotFrame(-15.5, -12.8, 0.04)
  put(fc, (k) => {
    const W = 2.1
    k.box(0, 0, 0, W + 0.3, 0.4, W + 0.3, { c: C.stoneS, ink: C.stoneL })
    k.box(0, 0.4, 0, W, 6.1, W, { c: C.cream, ink: C.stoneL })
    for (const turn of [0, 1, 2, 3]) {
      k.push().ry((turn * Math.PI) / 2)
      k.move(0, 0, W / 2)
      for (let y = 0.5; y < 6.4; y += 0.42)
        for (const s of [-1, 1])
          k.face(
            rrect(
              Math.round(y / 0.42) % 2 ? 0.42 : 0.28,
              0.32,
              0.04,
              1,
              s * (W / 2 - (Math.round(y / 0.42) % 2 ? 0.21 : 0.14)),
              y + 0.2,
            ),
            0.006,
            C.brickL,
          )
      win(k, 0, 1.4, 0.5, 1.05, { arch: 1, f: C.white })
      k.slab(disc(0.82, 24, 0, 5.15), -0.02, 0.13, { c: C.wood, ink: C.woodI })
      k.face(disc(0.69, 24, 0, 5.15), 0.134, C.white)
      for (const i of [0, 2])
        k.face(disc(0.69, 6, 0, 5.15, (i * Math.PI) / 2, ((i + 1) * Math.PI) / 2), 0.137, '#cdeae6')
      k.path(
        disc(0.69, 24, 0, 5.15).map((p) => [...p, 0.14]),
        C.woodI,
        0.6,
        true,
      )
      for (let i = 0; i < 12; i++) {
        const a = (i * Math.PI) / 6
        k.seg(
          [Math.cos(a) * 0.62, 5.15 + Math.sin(a) * 0.62, 0.142],
          [Math.cos(a) * (i % 3 ? 0.55 : 0.48), 5.15 + Math.sin(a) * (i % 3 ? 0.55 : 0.48), 0.142],
          C.woodI,
          i % 3 ? 0.6 : 1,
        )
      }
      k.seg([0, 5.15, 0.15], [0, 5.63, 0.15], '#a63a25', 1.3)
      k.seg([0, 5.15, 0.15], [0.33, 5.15, 0.15], '#a63a25', 1.6)
      k.pop()
    }
    k.box(0, 6.5, 0, W + 0.4, 0.22, W + 0.4, { c: C.woodL, ink: C.woodI })
    k.cyl(0, 6.72, 0, 1.95, 0.05, 2.0, 4, {
      c: C.brick,
      ink: C.brickI,
      round: false,
      turn: Math.PI / 4,
      edge: 0.6,
    })
    k.rod([0, 8.6, 0], [0, 9.3, 0], 0.04, 6, { c: C.yellow, ink: C.yellowI })
    k.ball(0, 9.35, 0, 0.12, { c: C.yellow, ink: C.yellowI, n: 8, m: 6 })
  })
  solid(fc, -1.25, 1.25, -1.25, 1.25)
  vol(fc, -1.05, 1.05, -1.05, 1.05, 0, 6.8)
  vol(fc, -1.3, 1.3, -1.3, 1.3, 6.5, 7.8)

  /* ---- cottages, not stalls ---- */
  zone()
  const cottage = (x, z, ry, wall, wallI, roof, roofI, s = 1) => {
    const f = spotFrame(x, z, ry)
    solid(f, -1.9 * s, 1.9 * s, -3.3 * s, 0.1)
    vol(f, -1.8 * s, 1.8 * s, -3.2 * s, 0, 0, 2.4 * s)
    vol(f, -2.1 * s, 2.1 * s, -3.5 * s, 0.25, 2.35 * s, 3.4 * s)
    K.push().move(x, height(x, z), z).ry(ry).size(s)
    const k = K
    k.box(0, 0, -1.6, 3.6, 2.3, 3.2, { c: wall, ink: wallI })
    k.box(0, 0, -1.6, 3.7, 0.3, 3.3, { c: C.stone, ink: C.stoneL })
    gable(k, 3.6, 3.2, 2.3, 1.7, {
      c: roof,
      over: 0.3,
      wall,
      ink: roofI,
      ink2: wallI,
      line: roofI,
      rows: 4,
    })
    k.slab(arch(0.85, 1.55, 9, 0.75, 0), -0.02, 0.07, { c: C.woodD, ink: C.woodI })
    k.ball(1.02, 0.75, 0.09, 0.05, { c: C.yellow, ink: C.yellowI, n: 6, m: 4, w: 0.6 })
    win(k, -0.8, 0.85, 0.8, 0.8, { f: C.white, box: C.wood })
    win(k, 0, 2.62, 0.5, 0.5, { f: C.white, bars: 0, sill: 0 })
    side(k, 1.8, (k) => win(k, 1.6, 0.9, 0.9, 0.85, { f: C.white }))
    apart(() => {
      left(k, 1.8, (k) => win(k, -1.6, 0.9, 0.9, 0.85, { f: C.white }))
      rear(k, 3.2, (k) => {
        win(k, 0.8, 0.9, 0.85, 0.8, { f: C.white, box: C.wood })
        win(k, 0, 2.62, 0.5, 0.5, { f: C.white, bars: 0, sill: 0 })
        backDoor(k, -0.8, 0.8, 1.45, C.woodD, C.woodI)
      })
    })
    k.box(-0.95, 3.2, -2.2, 0.5, 1.2, 0.5, { c: C.brick, ink: C.brickI })
    k.pop()
  }
  const PEACH = ['#ffd9a8', '#7a4a1c', '#5b9fc9', '#1f4a6b'],
    BLUE = ['#bfe0f2', '#2f5f80', '#e07a52', C.brickI],
    TEAL = ['#fff1d2', C.stoneL, '#4fb0a6', C.tealI],
    ROSE = ['#ffd9a8', '#7a4a1c', '#d0644a', C.brickI]
  cottage(-18.7, 18.2, 1.3, ...PEACH)
  cottage(7, -26, 0.12, ...TEAL)
  cottage(38.5, 14.5, 0.2, ...BLUE)
  cottage(2.1, 31.2, 0.34, ...ROSE)

  /* ---- fountain ---- */
  K.at(PLAZA.x, 0, PLAZA.z, (k) => {
    k.lathe(
      0,
      0,
      0,
      [
        [1.18, 0],
        [1.22, 0.42],
        [1.3, 0.44],
        [1.3, 0.56],
        [1.06, 0.56],
      ],
      24,
      { c: C.stone, ink: C.stoneL, bands: [C.stoneS, C.stone, C.stone, '#fbf0d8'] },
    )
    k.cyl(0, 0.36, 0, 1.07, 1.07, 0.08, 24, { c: '#5fb8e2', tc: '#7ccaec', ink: '#2f6f96', w: 0.5 })
    k.lathe(
      0,
      0.4,
      0,
      [
        [0.2, 0],
        [0.15, 0.5],
        [0.2, 0.62],
        [0.55, 0.8],
        [0.6, 0.88],
        [0.5, 0.88],
      ],
      16,
      { c: C.stone, ink: C.stoneL },
    )
    k.cyl(0, 1.24, 0, 0.5, 0.5, 0.035, 14, { c: '#7ccaec', ink: '#2f6f96', w: 0.4 })
    k.lathe(
      0,
      1.26,
      0,
      [
        [0.11, 0],
        [0.08, 0.2],
        [0.16, 0.28],
        [0.14, 0.38],
        [0.02, 0.46],
      ],
      10,
      { c: C.stone, ink: C.stoneL },
    )
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2 + Math.PI / 4,
        p = []
      for (let j = 0; j <= 6; j++) {
        const t = j / 6
        p.push([
          Math.cos(a) * (0.56 + t * 0.3),
          1.26 - t * t * 0.82,
          Math.sin(a) * (0.56 + t * 0.3),
        ])
      }
      k.tube(p, 0.045, 6, { c: '#c9eefa', ink: '#5fa8cc', w: 0.5 })
    }
  })
  out.solids.push({ x: PLAZA.x, z: PLAZA.z, r: 1.4 })

  /* ---- bridge ---- */
  {
    const B = BRIDGE,
      n = 14,
      X = (i) => B.x0 + ((B.x1 - B.x0) * i) / n,
      Y = (x) => height(x, B.z),
      k = K
    for (let i = 0; i < n; i++) {
      const a = X(i) + (i ? 0 : 0.001),
        b = X(i + 1) - (i === n - 1 ? 0.001 : 0),
        ya = Y(a) + 0.02,
        yb = Y(b) + 0.02
      k.solid(
        [
          [a, ya, B.z + B.w],
          [b, yb, B.z + B.w],
          [b, yb, B.z - B.w],
          [a, ya, B.z - B.w],
        ],
        [[0, 1, 2, 3]],
        { flat: 1, c: i % 2 ? C.path : '#f0d9a8' },
      )
    }
    for (const s of [1, -1]) {
      const zz = B.z + s * (B.w + 0.14),
        p = []
      for (let i = 0; i <= n; i++) p.push([X(i), Y(X(i)) + 0.5])
      const q2 = []
      for (let i = 0; i <= 12; i++) {
        const a = (i / 12) * Math.PI
        q2.push([(B.x0 + B.x1) / 2 + Math.cos(a) * 2.05, -0.75 + Math.sin(a) * 1.4])
      }
      // the side wall, with the river's arch through it
      for (let i = 0; i < n; i++) {
        const x0 = X(i),
          x1 = X(i + 1),
          mid = (B.x0 + B.x1) / 2,
          lo = (x) => {
            const u = (x - mid) / 2.05
            return Math.abs(u) < 1 ? -0.75 + Math.sqrt(1 - u * u) * 1.4 : -0.8
          }
        k.solid(
          [
            [x0, lo(x0), zz + 0.14],
            [x1, lo(x1), zz + 0.14],
            [x1, p[i + 1][1], zz + 0.14],
            [x0, p[i][1], zz + 0.14],
            [x0, lo(x0), zz - 0.14],
            [x1, lo(x1), zz - 0.14],
            [x1, p[i + 1][1], zz - 0.14],
            [x0, p[i][1], zz - 0.14],
          ],
          [
            [0, 1, 2, 3],
            [5, 4, 7, 6],
            [3, 2, 6, 7],
            [0, 4, 5, 1],
          ],
          { c: (i) => (i === 2 ? '#fbf0d8' : C.stoneS), ink: C.stoneL, edge: 0, w: 0.9 },
        )
      }
      k.path(
        p.map((v) => [v[0], v[1] + 0.004, zz + 0.14]),
        C.stoneL,
        0.6,
      )
      k.path(
        q2.map((v) => [v[0], v[1], zz + 0.15]),
        C.stoneL,
        0.9,
      )
      for (let i = 0; i < 9; i++) {
        const a = ((i + 0.5) / 9) * Math.PI
        k.push()
          .move((B.x0 + B.x1) / 2 + Math.cos(a) * 2.25, -0.75 + Math.sin(a) * 1.56, zz + 0.142)
          .rz(a + Math.PI / 2)
        k.face(rrect(0.42, 0.24, 0.05, 1), 0.004, i % 2 ? C.stone : '#e3cda4')
        k.pop()
      }
      for (const x of [B.x0, B.x1]) {
        k.box(x, 0, zz, 0.42, 0.85, 0.42, { c: C.stone, ink: C.stoneL })
        k.box(x, 0.85, zz, 0.54, 0.14, 0.54, { c: '#fbf0d8', ink: C.stoneL })
        k.ball(x, 1.13, zz, 0.17, { c: C.stone, ink: C.stoneL, n: 9, m: 6 })
      }
      out.solids.push({ x: (B.x0 + B.x1) / 2, z: zz, w: (B.x1 - B.x0) / 2 + 0.3, d: 0.24, a: 0 })
    }
  }
  /* ---- gardens, trees, lamps, benches, bunting ---- */
  const fenceRun = (p, o = {}) => {
    for (let i = 0; i < p.length - 1; i++) {
      const [a, b] = [p[i], p[i + 1]],
        L = Math.hypot(b[0] - a[0], b[1] - a[1]),
        n = Math.max(1, Math.round(L / (o.gap || 0.95))),
        ang = Math.atan2(-(b[1] - a[1]), b[0] - a[0])
      out.solids.push({
        x: (a[0] + b[0]) / 2,
        z: (a[1] + b[1]) / 2,
        w: L / 2 + 0.06,
        d: 0.07,
        a: ang,
      })
      for (let j = 0; j <= n; j++) {
        if (j === n && i < p.length - 2) continue
        const x = a[0] + ((b[0] - a[0]) * j) / n,
          z = a[1] + ((b[1] - a[1]) * j) / n
        K.push().move(x, height(x, z), z).ry(ang)
        K.box(0, 0, 0, 0.12, o.h || 0.62, 0.1, {
          c: o.c || C.white,
          ink: C.woodI,
          w: 0.75,
          edge: 0,
        })
        K.pop()
      }
      const m = Math.ceil(L / 2)
      for (let j = 0; j < m; j++) {
        const P = (t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t],
          [u, v] = [P(j / m), P((j + 1) / m)],
          hu = height(...u),
          hv = height(...v)
        for (const y of [0.2, 0.43].map((v) => (v * (o.h || 0.62)) / 0.62))
          K.rod([u[0], hu + y, u[1]], [v[0], hv + y, v[1]], 0.036, 4, {
            c: o.c || C.white,
            ink: C.woodI,
            w: 0.6,
          })
      }
    }
  }
  const hedge = (p, h = 0.55) => {
    for (let i = 0; i < p.length - 1; i++) {
      const [a, b] = [p[i], p[i + 1]],
        L = Math.hypot(b[0] - a[0], b[1] - a[1]),
        n = Math.max(1, Math.round(L / 0.62)),
        ang = Math.atan2(-(b[1] - a[1]), b[0] - a[0])
      out.solids.push({
        x: (a[0] + b[0]) / 2,
        z: (a[1] + b[1]) / 2,
        w: L / 2 + 0.15,
        d: 0.3,
        a: ang,
      })
      for (let j = 0; j <= n; j++) {
        const x = a[0] + ((b[0] - a[0]) * j) / n + (q() - 0.5) * 0.1,
          z = a[1] + ((b[1] - a[1]) * j) / n + (q() - 0.5) * 0.1
        K.ball(x, height(x, z) + h * 0.42, z, 0.36 + q() * 0.08, {
          c: j % 3 ? C.leaf : C.leafD,
          ink: C.leafI,
          n: 8,
          m: 5,
          sy: h * 1.25,
          w: 0.8,
        })
      }
    }
  }
  // a bed in the garden, planted in rows
  const plant = {
    cabbage: (x, y, z) =>
      K.ball(x, y + 0.1, z, 0.17, {
        c: q() < 0.5 ? '#a5dc7c' : '#8fce6e',
        ink: C.leafI,
        n: 7,
        m: 4,
        w: 0.65,
      }),
    herb: (x, y, z) =>
      K.ball(x, y + 0.1, z, 0.13, {
        c: pick([C.leaf, C.leafD, C.leafL]),
        ink: C.leafI,
        n: 6,
        m: 4,
        sy: 1.3,
        w: 0.6,
      }),
    tomato: (x, y, z) => {
      K.rod([x, y, z], [x, y + 0.95, z], 0.022, 4, { c: C.wood, ink: C.woodI, w: 0.5 })
      K.ball(x, y + 0.42, z, 0.18, { c: C.leaf, ink: C.leafI, n: 7, m: 4, sy: 1.9, w: 0.65 })
      for (const [u, v, w] of [
        [0.1, 0.3, 0.14],
        [-0.08, 0.5, 0.15],
        [0.13, 0.62, 0.08],
      ])
        K.ball(x + u, y + v, z + w, 0.065, { c: '#e0453a', ink: C.redI, n: 6, m: 4, w: 0.5 })
    },
    carrot: (x, y, z) => {
      for (const u of [-0.07, 0, 0.07])
        K.seg([x, y, z], [x + u * 1.6, y + 0.28, z + u], '#4f9f57', 1.1)
      K.ball(x, y + 0.01, z, 0.06, { c: '#ff9a3d', ink: '#7a360b', n: 6, m: 4, w: 0.5 })
    },
    pea: (x, y, z) => {
      K.rod([x, y, z], [x, y + 1.15, z], 0.022, 4, { c: C.wood, ink: C.woodI, w: 0.5 })
      for (const [v, r] of [
        [0.3, 0.19],
        [0.62, 0.16],
        [0.92, 0.12],
      ])
        K.ball(x, y + v, z, r, { c: C.leafL, ink: C.leafI, n: 6, m: 4, w: 0.6 })
    },
    lavender: (x, y, z) => {
      K.ball(x, y + 0.12, z, 0.15, { c: '#8fb58a', ink: C.leafI, n: 6, m: 4, w: 0.55 })
      K.ball(x, y + 0.29, z, 0.12, { c: '#a98be0', ink: '#4a3470', n: 6, m: 4, w: 0.55 })
    },
  }
  const bed = (x, z, w, d, a, cols, rows, kinds, o = {}) => {
    const f = spotFrame(x, z, a)
    solid(f, -w / 2, w / 2, -d / 2, d / 2)
    put(f, (k) => {
      k.box(0, 0, 0, w, 0.16, d, { c: o.rim || C.woodL, ink: C.woodI, tc: '#a8743f', w: 0.8 })
      for (let i = 0; i < cols; i++)
        for (let j = 0; j < rows; j++) {
          const kd = typeof kinds === 'function' ? kinds(i, j) : kinds
          if (!kd) continue
          const p = k.P([-w / 2 + (w * (i + 0.5)) / cols, 0.16, -d / 2 + (d * (j + 0.5)) / rows])
          k.push()
          k.M = [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0]
          plant[kd](...p)
          k.pop()
        }
    })
  }
  const posy = (x, z, n, r, cols = ['#ff8fa8', '#ffffff', '#ffd45e']) => {
    for (let i = 0; i < n; i++) {
      const a = q() * 6.28,
        d = Math.sqrt(q()) * r,
        X = x + Math.cos(a) * d,
        Z = z + Math.sin(a) * d * 0.8,
        y = height(X, Z),
        h = 0.12 + q() * 0.1
      K.seg([X, y, Z], [X, y + h, Z], C.grassD, 0.6)
      K.push()
        .move(X, y + h, Z)
        .ry(Math.PI / 4)
        .rx(-0.7)
      K.face(disc(0.075, 6), 0, pick(cols))
      K.face(disc(0.028, 5), 0.004, '#fbb03a')
      K.pop()
    }
  }
  const tuft = (x, z) => {
    const y = height(x, z)
    K.path(
      [
        [x - 0.12, y + 0.17, z],
        [x - 0.03, y + 0.01, z],
        [x, y + 0.21, z],
        [x + 0.04, y + 0.01, z],
        [x + 0.14, y + 0.16, z],
      ],
      C.grassD,
      0.8,
    )
  }
  const bench = (x, z, a) => {
    const f = spotFrame(x, z, a)
    solid(f, -0.88, 0.88, -0.3, 0.28)
    out.shades.push({ x: f.x, z: f.z, w: 0.85, d: 0.25, a, y0: f.y, y1: f.y + 0.5 })
    put(f, (k) => {
      for (const x of [-0.65, 0.65]) {
        k.box(x, 0, 0, 0.12, 0.4, 0.42, { c: '#3d6a72', ink: C.tealI })
        k.box(x, 0.4, -0.2, 0.1, 0.5, 0.08, { c: '#3d6a72', ink: C.tealI })
      }
      k.box(0, 0.4, 0.02, 1.7, 0.09, 0.46, { c: C.woodL, ink: C.woodI })
      for (const y of [0.6, 0.8]) k.box(0, y, -0.18, 1.7, 0.13, 0.07, { c: C.woodL, ink: C.woodI })
    })
  }
  const barrel = (x, z, s = 1, y = height(x, z)) => {
    K.push().move(x, y, z).size(s)
    K.lathe(
      0,
      0,
      0,
      [
        [0.24, 0],
        [0.32, 0.2],
        [0.33, 0.4],
        [0.32, 0.6],
        [0.25, 0.8],
      ],
      11,
      { c: C.wood, ink: C.woodI, bands: [C.wood, '#5f7480', C.wood, '#5f7480'] },
    )
    K.pop()
    out.solids.push({ x, z, r: 0.34 * s })
  }

  // the square
  zone()
  for (const [x, z] of [
    [-9.2, -5.2],
    [11.2, -4.9],
    [9.4, 5.9],
    [-7.4, 7.2],
  ])
    lamp(slim, x, z)
  bench(-6.1, 4.4, 2.05)
  bench(6, 6.3, -2.5)
  pot(K, -3.9, -6, 'ball')
  // strings of flags from pole to pole, well over everyone's heads
  {
    const pole = [
      [-9.1, -2.4],
      [-2.5, -6],
      [9.7, -6],
      [11.2, -0.8],
    ].map(([x, z]) => {
      slim.cyl(x, 0, z, 0.09, 0.06, 4.3, 7, { c: C.white, ink: C.woodI })
      slim.ball(x, 4.36, z, 0.13, { c: C.yellow, ink: C.yellowI, n: 8, m: 5 })
      out.solids.push({ x, z, r: 0.2 })
      return [x, 4.2, z]
    })
    for (const [a, b] of [
      [pole[0], pole[1]],
      [pole[1], pole[2]],
      [pole[2], pole[3]],
    ]) {
      const L = Math.hypot(a[0] - b[0], a[2] - b[2]),
        n = Math.round(L / 0.85),
        P = (t) => [
          a[0] + (b[0] - a[0]) * t,
          a[1] + (b[1] - a[1]) * t - Math.sin(t * Math.PI) * 0.7,
          a[2] + (b[2] - a[2]) * t,
        ],
        p = []
      for (let i = 0; i <= 14; i++) p.push(P(i / 14))
      slim.path(p, C.woodI, 0.5)
      const cs = ['#f2654f', '#fbc84a', '#4fb0a6', '#fff6dd', '#7cc7e8']
      for (let i = 0; i < n; i++) {
        const u = P((i + 0.28) / n),
          v = P((i + 0.78) / n),
          m = [(u[0] + v[0]) / 2, (u[1] + v[1]) / 2 - 0.36, (u[2] + v[2]) / 2]
        slim.solid(
          [
            u,
            v,
            m,
            [u[0] + 0.02, u[1], u[2] + 0.02],
            [v[0] + 0.02, v[1], v[2] + 0.02],
            [m[0] + 0.02, m[1], m[2] + 0.02],
          ],
          [
            [0, 2, 1],
            [3, 4, 5],
          ],
          { c: cs[i % 5], flat: 1 },
        )
        slim.path([u, v, m], C.woodI, 0.55, true)
      }
    }
  }

  // up on the Rise: the kitchen garden between the tower and the pizza oven, a flour cart by the Bakery
  zone()
  bed(-11.7, -14.5, 1.5, 2.6, 0.04, 3, 5, (i) => (i === 1 ? 'tomato' : 'herb'))
  bed(-11.8, -18.5, 1.7, 2.0, 0.04, 3, 3, 'cabbage')
  tree(K, -8.6, -22.7, 1.15)
  tree(K, -19.4, -17.5, 1.1)
  tree(K, 5.3, -17.1, 1.0, { fruit: '#e0453a' })
  tree(K, 19.9, -11.9, 1.05)
  pine(K, -15.1, -20.6, 1.1)
  bush(K, -19.4, -11.5, 0.9, '#ff8fa8')
  bush(K, -2.1, -18, 0.85)
  {
    const f = spotFrame(16.2, -12.1, 0.35)
    solid(f, -0.62, 0.62, -1.05, 0.85)
    put(f, (k) => {
      for (const s of [-1, 1]) {
        k.push()
          .move(s * 0.6, 0.36, -0.25)
          .ry(Math.PI / 2)
        k.slab(disc(0.36, 14), -0.05, 0.05, { c: C.wood, ink: C.woodI })
        k.slab(disc(0.1, 8), -0.08, 0.08, { c: C.yellow, ink: C.yellowI, w: 0.6 })
        k.pop()
      }
      k.box(0, 0.36, -0.2, 1.05, 0.4, 1.5, { c: C.teal, ink: C.tealI, tc: C.woodD })
      for (const s of [-1, 1])
        k.rod([s * 0.42, 0.5, 0.5], [s * 0.36, 0.3, 1.25], 0.04, 5, { c: C.woodD, ink: C.woodI })
      sack(k, -0.2, 0.68, -0.5, 0.85)
      sack(k, 0.22, 0.68, -0.2, 0.85)
      sack(k, -0.1, 0.68, 0.15, 0.75)
    })
  }
  crate(K, 14.9, RISE * 0.96, -14.3, 0.8, 0.5, 0.7)
  crate(K, 15, RISE * 0.96, -15.2, 0.7, 0.45, 0.7)
  out.solids.push({ x: 15, z: -14.75, w: 0.42, d: 0.85, a: 0 })
  hedge(
    [
      [-15.9, -10.1],
      [-14.2, -10.1],
    ],
    0.5,
  )
  // the cloth shop: dyed sheets drying, dye pots, lavender for the purple
  zone()
  {
    const [ax, az] = ff.w(-4.4, -0.6),
      [bx, bz] = ff.w(-9.0, -1.4),
      P = (t) => [ax + (bx - ax) * t, az + (bz - az) * t],
      ang = Math.atan2(-(bz - az), bx - ax)
    for (const t of [0, 0.5, 1]) {
      const [x, z] = P(t)
      K.cyl(x, 0, z, 0.07, 0.06, 2.1, 6, { c: C.wood, ink: C.woodI })
    }
    K.seg([ax, 2.04, az], [bx, 2.04, bz], C.woodI, 0.6)
    ;['#f58fa5', '#fbd05a', '#7cc7e8', '#8fd08a', '#b590e4'].forEach((c, i) => {
      const [x, z] = P((i + 0.5 + (i > 2 ? 0.12 : -0.1)) / 5.1)
      K.push().move(x, 0, z).ry(ang)
      const w = 0.7
      K.slab(
        [
          [-w / 2, 2.03],
          [w / 2, 2.03],
          [w / 2 + 0.04, 0.72 + (i % 2) * 0.18],
          [0, 0.64 + (i % 2) * 0.18],
          [-w / 2 + 0.02, 0.74 + (i % 2) * 0.18],
        ],
        -0.03,
        0.03,
        { c, ink: '#4a3470', edge: 0.4 },
      )
      K.pop()
    })
    out.solids.push({
      x: (ax + bx) / 2,
      z: (az + bz) / 2,
      w: Math.hypot(bx - ax, bz - az) / 2 + 0.1,
      d: 0.12,
      a: ang,
    })
    out.shades.push({
      x: (ax + bx) / 2,
      z: (az + bz) / 2,
      w: Math.hypot(bx - ax, bz - az) / 2,
      d: 0.06,
      a: ang,
      y0: 0.6,
      y1: 2.1,
    })
  }
  {
    const [x, z] = ff.w(-3.6, -2.6)
    bed(x, z, 1.5, 2.6, ff.a, 3, 5, 'lavender')
  }
  tree(K, -23.9, 10.5, 1.1)
  bush(K, ...ff.w(3.7, -0.4), 0.9, '#ff8fa8')
  bush(K, -12.2, 6.6, 0.85, '#ffffff')
  tree(K, -9.6, 10.9, 1.0, { fruit: '#e0453a' })
  // the farm road: the grower's garden behind the stall, a fence to keep the geese off it
  zone()
  bed(-13.8, 16.6, 1.7, 2.4, 0.1, 3, 4, 'cabbage')
  bed(-13.5, 21, 1.7, 2.4, 0.1, 4, 4, () => 'carrot')
  bed(-11.6, 20.9, 0.9, 2.4, 0.1, 2, 4, 'pea')
  fenceRun([
    [-15.9, 13.9],
    [-11.6, 14.1],
  ])
  fenceRun([
    [-16, 23.9],
    [-13.4, 23.8],
  ])
  tree(K, -13.6, 26.4, 1.05)
  pine(K, -12.2, 28.3, 1.1)
  tree(K, 1.8, 20.9, 0.95, { fruit: '#ff9a3d' })
  bush(K, -0.9, 11.3, 0.8, '#ffd45e')
  bush(K, -0.8, 24, 0.85)
  lamp(slim, -6.1, 12.7)
  aboard(K, ...fr2.w(2.2, 1.95), 1.1, (c, w, h) => word('0.8 lb', '#fffaf0', 0.34)(c, w, h))
  // allotments: six equal plots, some planted, some not
  for (let i = 0; i < 3; i++)
    for (let j = 0; j < 2; j++)
      bed(
        4.2 + i * 1.95 + j * 0.35,
        24.6 + j * 2.35 - i * 0.33,
        1.5,
        1.8,
        0.17,
        3,
        3,
        ['cabbage', 'carrot', 'lavender', 'tomato', null, 'herb'][i * 2 + j],
      )
  // the river: juice stand's orchard side, the landing stage, reeds
  zone()
  aboard(K, 9.6, 20, 0.45, fr('5', '6', 'jug'))
  bench(20.9, 10.6, 1.45)
  tree(K, 10.9, 9.6, 1.0)
  bush(K, 13.8, 7.9, 0.85, '#ff8fa8')
  tree(K, 23.2, 15.2, 1.05)
  tree(K, 20, 28.6, 1.1, { fruit: '#ff9a3d' })
  tree(K, 17, 28.6, 1.0, { fruit: '#ff9a3d' })
  bush(K, 15.5, 15.9, 0.75, '#ffd45e')
  lamp(slim, 21.6, 7)
  lamp(slim, 21.2, 0.6)
  {
    const z0 = 21.7,
      x0 = bankL(z0) - 0.7
    for (let i = 0; i < 5; i++)
      K.box(x0 + 0.28 + i * 0.52, 0.02, z0, 0.48, 0.1, 1.5, {
        c: i % 2 ? C.woodL : '#e3b274',
        ink: C.woodI,
        w: 0.8,
      })
    for (const [u, v] of [
      [1.2, 0.7],
      [2.5, 0.7],
      [2.5, -0.7],
    ])
      K.cyl(x0 + u, -0.7, z0 + v, 0.09, 0.09, 1.25, 7, { c: C.woodD, ink: C.woodI })
    barrel(x0 - 0.3, z0 - 0.9, 0.95)
    barrel(x0 - 0.95, z0 - 0.55, 0.85)
    crate(K, x0 - 0.5, 0, z0 + 0.8, 0.8, 0.5, 0.7, { ry: 0.3 })
    out.solids.push({ x: x0 - 0.5, z: z0 + 0.8, r: 0.5 })
  }
  for (const z of [-2.6, 10.2, 15.4, 26.4, 30.1]) {
    const x = bankL(z) - 0.1
    for (let i = 0; i < 6; i++) {
      const X = x - q() * 0.7,
        Z = z + (i - 3) * 0.17,
        h = 0.55 + q() * 0.45
      K.seg([X, 0, Z], [X + 0.05, h, Z], C.leafD, 1.2)
      if (i % 2)
        K.rod([X + 0.05, h, Z], [X + 0.06, h + 0.2, Z], 0.045, 5, {
          c: '#8a5a2c',
          ink: C.woodI,
          w: 0.5,
        })
    }
    out.solids.push({ x: x - 0.35, z, r: 0.5 })
  }
  // over the river
  zone()
  {
    const f = spotFrame(35.4, 7.4, 0)
    put(f, (k) => {
      k.cyl(0, 0, 0, 0.09, 0.08, 2.1, 7, { c: C.wood, ink: C.woodI })
      for (const [y, d, c] of [
        [1.62, 1, '#fff1d2'],
        [1.12, -1, '#cdeae6'],
      ])
        k.push()
          .move(0, y, 0.1)
          .slab(
            [
              [-0.7, -0.17],
              [0.55, -0.17],
              [0.85, 0],
              [0.55, 0.17],
              [-0.7, 0.17],
            ].map((p) => [p[0] * d, p[1]]),
            0,
            0.08,
            { c, ink: C.woodI },
          )
          .pop()
    })
    out.solids.push({ x: f.x, z: f.z, r: 0.3 })
  }
  tree(K, 43.2, 7.8, 1.1)
  tree(K, 34.6, 16.1, 1.0, { fruit: '#e0453a' })
  bush(K, 34.1, -1.9, 0.85, '#ffd45e')
  bush(K, 42.9, -4.2, 0.8, '#ff8fa8')
  lamp(slim, 41.1, 6.1)
  fenceRun([
    [35.6, 10.9],
    [41.3, 10.1],
  ])
  bed(35.9, 12.6, 1.4, 1.7, 0.2, 3, 3, 'cabbage')
  // up the mill lane
  zone()
  tree(K, 10.9, -27.3, 1.1)
  bush(K, 3.4, -24.1, 0.85, '#ffffff')
  fenceRun([
    [3.1, -22.9],
    [10.1, -23.7],
  ])
  tree(K, -1.6, -30.2, 1.15)
  pine(K, -4.4, -33.3, 1.2)
  tree(K, -32.4, -8.1, 1.0)
  bed(-22.6, 21.3, 1.4, 2, 1.3, 3, 3, 'cabbage')
  fenceRun([
    [-16.6, 15.6],
    [-16.4, 21],
  ])
  /* the watermill, just upstream: flour for the Bakery */
  // set square to the river, its wall at the water's edge, so that the whole wheel hangs over the river
  const WM = (() => {
    const z = -23.8,
      a = Math.atan((bankL(z - 2.2) - bankL(z + 2.2)) / -4.4),
      out = 2.12,
      back = -1.7 // from the mill's front to its wheel
    const f = spotFrame(bankL(z), z, a),
      [x, y] = f.w(-out, -back)
    return spotFrame(x, y, a, height(x, y) + 0.17) // its door above the slope
  })()
  put(WM, (k) => {
    // a footing that meets the ground, which falls towards the river
    k.box(0, -0.6, -1.9, 4.02, 0.78, 3.92, { c: '#cdb488', ink: C.stoneL })
    k.box(0, 0, -1.9, 3.9, 2.1, 3.8, { c: C.stoneS, ink: C.stoneL })
    for (let i = 0; i < 16; i++)
      k.face(rrect(0.4, 0.18, 0.04, 1, -1.7 + q() * 3.4, 0.2 + q() * 1.7), 0.006, '#cdb488')
    k.box(0, 2.1, -1.9, 3.8, 1.5, 3.7, { c: '#fff1d2', ink: C.stoneL })
    gable(k, 3.8, 3.7, 3.6, 2.0, {
      c: '#c1543d',
      over: 0.32,
      wall: '#fff1d2',
      ink: C.brickI,
      line: C.brickI,
      rows: 5,
    })
    k.slab(arch(1.0, 1.7, 9, -0.8, 0), -0.02, 0.08, { c: C.woodD, ink: C.woodI })
    win(k, 0.85, 0.8, 0.75, 0.8, { f: C.white })
    win(k, -0.8, 2.45, 0.7, 0.75, { f: C.white, shut: C.teal, shutI: C.tealI })
    win(k, 0.85, 2.45, 0.7, 0.75, { f: C.white, shut: C.teal, shutI: C.tealI })
    apart(() => {
      const stones = (k, x0, x1) => {
        for (let i = 0; i < 14; i++)
          k.face(
            rrect(0.4, 0.18, 0.04, 1, x0 + 0.25 + q() * (x1 - x0 - 0.5), 0.2 + q() * 1.7),
            0.006,
            '#cdb488',
          )
      }
      left(k, 1.95, (k) => {
        stones(k, -3.8, 0)
        win(k, -1.9, 2.45, 0.7, 0.75, { f: C.white, shut: C.teal, shutI: C.tealI })
      })
      side(k, 1.95, (k) => win(k, 1.7, 2.6, 0.7, 0.75, { f: C.white }))
      rear(k, 3.8, (k) => {
        stones(k, -1.95, 1.95)
        win(k, -0.85, 0.8, 0.75, 0.8, { f: C.white })
        win(k, 0.85, 0.8, 0.75, 0.8, { f: C.white })
        win(k, 0, 2.5, 0.7, 0.75, { f: C.white, shut: C.teal, shutI: C.tealI })
      })
    })
    for (const [u, v, s] of [
      [-1.75, 0.55, 0.95],
      [-1.95, 1.1, 0.8],
    ])
      sack(k, u, height(...WM.w(u, v)) - WM.y, v, s)
  })
  solid(WM, -2, 2, -3.9, 0.1)
  vol(WM, -1.95, 1.95, -3.8, 0, 0, 3.7)
  vol(WM, -2.2, 2.2, -4.1, 0.3, 3.6, 4.9)
  round(WM, -1.85, 0.8, 0.55)
  out.wheel = [...WM.w(2.74, -1.7), WM.a]
  // white water where the paddles dip
  for (const [u, v, l] of [
    [2.2, 0.75, 0.5],
    [2.75, 0.95, 0.7],
    [3.3, 0.7, 0.45],
    [2.45, 1.5, 0.35],
    [3.1, 1.6, 0.4],
    [2.3, -0.5, 0.3],
    [3.25, -0.55, 0.3],
  ]) {
    const [a, b] = [WM.w(u, v - 1.4), WM.w(u, v - 1.4 + l)]
    K.seg([a[0], -0.49, a[1]], [b[0], -0.49, b[1]], '#eef9ff', 1.7)
  }

  /* ---- homes for the town games: each stands with something of the town's own (specs/town-games.md TG-17) ---- */
  zone()
  // The tiled wall, in honour of al-Kashi, who wrote on reckoning with decimals in 1427, and on how to measure arches and domes. It has its picture
  // on both faces (games/sliding-picture.js).
  {
    const f = MONUMENT,
      wall = { c: C.stone, ink: C.stoneL, edge: 0.6 },
      point = (w, y, h) => {
        // an arch that comes to a point
        const o = [
          [-w, 0],
          [w, 0],
        ]
        for (let i = 0; i <= 5; i++)
          o.push([
            w * Math.cos((i / 5) * 1.2) * (1 - (i / 5) ** 3 * 0.36),
            y + h * Math.sin((i / 5) * 1.571),
          ])
        for (let i = 4; i >= 0; i--)
          o.push([
            -w * Math.cos((i / 5) * 1.2) * (1 - (i / 5) ** 3 * 0.36),
            y + h * Math.sin((i / 5) * 1.571),
          ])
        return o
      },
      star = (x, y, r, turn = 0) =>
        Array.from({ length: 16 }, (_, i) => {
          const a = (i * Math.PI) / 8 + turn,
            d = i % 2 ? r * 0.72 : r
          return [x + Math.sin(a) * d, y + Math.cos(a) * d]
        })
    solid(f, -1.75, 1.75, -0.42, 0.42)
    vol(f, -1.4, 1.4, -0.2, 0.2, 0, 2.9)
    put(f, (k) => {
      k.box(0, 0, 0, 3.5, 0.2, 0.84, { c: C.stoneS, ink: C.stoneL, tc: C.stone })
      k.box(0, 0.2, 0, 3.1, 0.16, 0.62, { c: C.stone, ink: C.stoneL, tc: '#fbf0d8' })
      k.push().move(0, 0.36, 0)
      k.slab(point(1.4, 1.85, 0.95), -0.2, 0.2, wall)
      k.pop()
      for (const turn of [0, Math.PI]) {
        k.push().ry(turn).move(0, 0.36, 0)
        k.face(point(1.26, 1.8, 0.86), 0.206, '#2c6e9f')
        // a border of tiles up both sides, and a fan of stars in the arch
        for (const u of [-1.08, 1.08])
          for (let i = 0; i < 6; i++) {
            k.face(
              rrect(0.25, 0.25, 0.02, 1, u, 0.2 + i * 0.3),
              0.21,
              i % 2 ? '#3fb5a6' : '#f3dba9',
            )
            k.face(star(u, 0.2 + i * 0.3, 0.1), 0.214, i % 2 ? '#fff6dd' : '#2c6e9f')
          }
        for (const [x, y, r, c] of [
          [0, 2.2, 0.27, '#ffd45e'],
          [-0.5, 2.05, 0.16, '#3fb5a6'],
          [0.5, 2.05, 0.16, '#3fb5a6'],
          [-0.9, 2.0, 0.1, '#ffd45e'],
          [0.9, 2.0, 0.1, '#ffd45e'],
        ]) {
          k.face(star(x, y, r), 0.211, c)
          k.face(star(x, y, r * 0.5, 0.39), 0.215, '#2c6e9f')
        }
        // the frame the picture sits in
        k.slab(rrect(1.74, 1.74, 0.06, 2, 0, 0.95), 0.2, 0.25, { c: '#b98c55', ink: C.woodI })
        k.face(rrect(1.56, 1.56, 0.03, 1, 0, 0.95), 0.253, '#7a5a36')
        k.pop()
        k.push().ry(turn)
        paint(k, 0, 0.29, 0.318, 1.5, 0.15, word('al-Kashi 1427', '#7a5a36', 0.95))
        k.pop()
      }
    })
  }
  // The garden shed by the allotments, its rain pipe running down into the barrel (games/thirsty-pots.js).
  {
    const f = spotFrame(11.3, 26.1, 0.17),
      board = { c: '#8fbfa8', ink: '#2c5a4a' }
    solid(f, -1.25, 1.25, -1.75, 0.04)
    vol(f, -1.2, 1.2, -1.7, 0, 0, 1.75)
    vol(f, -1.4, 1.4, -2, 0.25, 1.7, 2.6)
    put(f, (k) => {
      k.box(0, 0, -0.85, 2.4, 1.75, 1.7, board)
      for (let i = 1; i < 6; i++)
        k.seg([-1.2, i * 0.29, 0.004], [1.2, i * 0.29, 0.004], board.ink, 0.4)
      gable(k, 2.4, 1.7, 1.75, 0.85, {
        c: '#c98e4e',
        over: 0.22,
        wall: '#8fbfa8',
        ink: C.woodI,
        ink2: board.ink,
        line: C.woodI,
        rows: 3,
      })
      side(k, 1.2, (k) => {
        k.slab(rrect(0.75, 1.45, 0.04, 1, 0.85, 0.72), -0.02, 0.05, { c: C.woodL, ink: C.woodI })
        k.ball(1.1, 0.72, 0.07, 0.04, { c: C.yellow, ink: C.yellowI, n: 6, m: 4, w: 0.6 })
      })
      left(k, 1.2, (k) => win(k, -0.85, 0.8, 0.6, 0.5, { f: C.white }))
      rear(k, 1.7, (k) => win(k, 0, 0.8, 0.6, 0.5, { f: C.white }))
      k.rod([-1.4, 1.66, 0.12], [-1.12, 1.55, 0.2], 0.035, 6, { c: '#6d7f92', ink: '#33404d' })
      k.rod([-1.12, 1.55, 0.2], [-0.76, 0.68, 0.36], 0.035, 6, { c: '#6d7f92', ink: '#33404d' })
    })
  }
  // The green's playground: a sand patch with a log round it, a swing, and the seesaw (games/silly-seesaw.js).
  {
    const edge = Array.from({ length: 18 }, (_, i) => {
      const a = (i / 18) * 6.2832
      return [
        5.9 + Math.cos(a) * 3.1 + Math.sin(a) * 0.5,
        11.7 + Math.sin(a) * 2.2 - Math.cos(a) * 1.1,
      ]
    })
    flo(edge, 0.012, '#f0dca6')
    edge.forEach((a, i) => {
      const b = edge[(i + 1) % edge.length]
      K.rod([a[0], 0.04, a[1]], [b[0], 0.04, b[1]], 0.07, 5, { c: C.wood, ink: C.woodI, w: 0.7 })
    })
    const f = spotFrame(7.7, 10.5, Math.PI / 4)
    solid(f, -1.2, 1.2, -0.45, 0.45)
    put(f, (k) => {
      const post = { c: '#4fb0a6', ink: C.tealI }
      for (const x of [-1.1, 1.1])
        for (const z of [-0.42, 0.42]) k.rod([x, 0, z], [x, 1.75, 0], 0.05, 6, post)
      k.rod([-1.2, 1.75, 0], [1.2, 1.75, 0], 0.055, 6, post)
      for (const x of [-0.5, 0.5]) {
        k.box(x, 0.45, 0, 0.44, 0.05, 0.2, { c: x < 0 ? C.red : C.yellow, ink: C.woodI })
        for (const u of [-0.18, 0.18]) k.seg([x + u, 0.5, 0], [x + u, 1.72, 0], C.woodI, 0.6)
      }
    })
  }
  // The clockmaker's spare cogs, against the foot of the tower (games/drawing-machine.js).
  put(fc, (k) => {
    for (const [x, r, n, c] of [
      [0.55, 0.42, 12, C.yellow],
      [1.0, 0.25, 9, '#c9d3df'],
    ]) {
      const cog = Array.from({ length: n * 4 }, (_, i) => {
        const a = (((i >> 2) + [0.05, 0.32, 0.5, 0.77][i & 3]) / n) * Math.PI * 2,
          d = r * ((i & 3) < 2 ? 1.1 : 0.9)
        return [Math.sin(a) * d, Math.cos(a) * d]
      })
      k.push()
        .move(x, r + 0.02, 1.5)
        .rx(-0.2)
      k.slab(cog, -0.04, 0.04, { c, ink: C.yellowI, edge: 0.5 })
      k.face(disc(r * 0.3, 8), 0.044, C.dark)
      k.pop()
    }
  })
  round(fc, 0.75, 1.5, 0.42)
  // The ducks' house on the bank (games/duck-shuffle.js).
  {
    const z = -6.6,
      f = spotFrame(bankL(z) - 0.75, z, Math.PI / 4)
    round(f, 0, 0, 0.5)
    put(f, (k) => {
      k.box(0, 0, 0, 0.72, 0.16, 0.66, { c: C.woodD, ink: C.woodI })
      k.box(0, 0.16, 0, 0.62, 0.46, 0.56, { c: C.white, ink: C.woodI })
      k.face(arch(0.3, 0.34, 7, 0, 0.18), 0.285, C.dark)
      gable(k, 0.62, 0.56, 0.62, 0.3, { c: C.red, over: 0.1, wall: C.white, ink: C.redI, rows: 1 })
    })
  }
  // A stone edge to the green's flower bed (games/counting-flowers.js).
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * 6.2832,
      [u, v] = [Math.cos(a) * 1.6, Math.sin(a) * 0.5],
      c = Math.SQRT1_2
    K.push()
      .move(0.8 + (u + v) * c, 0, 10.9 + (v - u) * c)
      .ry(a)
    K.box(0, 0, 0, 0.3, 0.13, 0.22, { c: i % 2 ? C.stone : C.stoneS, ink: C.stoneL, w: 0.6 })
    K.pop()
  }

  // meadow: darker patches, tufts, flowers
  const free = (x, z, m) =>
    !onRoad(x, z, m) &&
    !inside(SQ, x, z) &&
    (x < bankL(z) - 0.6 - m || x > bankR(z) + 0.6 + m) &&
    !out.solids.some((o) => gap(o, x, z) < m) &&
    Math.abs(z - wallZ(x)) > 0.5 + m &&
    !(z < wallZ(x) && z > -11.9 && x > -17.4 && x < 16.4)
  zone()
  for (let i = 0; i < 60; i++) {
    const x = -35 + q() * 80,
      z = -33 + q() * 65
    if (!free(x, z, 1.6)) continue
    const p = [],
      rx = 1 + q() * 1.6,
      rz = 0.8 + q() * 1.2
    for (let j = 0; j < 12; j++) {
      const a = (j / 12) * 6.283,
        r = 0.82 + q() * 0.3
      p.push([x + Math.cos(a) * rx * r, z + Math.sin(a) * rz * r])
    }
    flo(round2(p), 0.006, C.grass2)
  }
  for (let i = 0; i < 230; i++) {
    const x = -34 + q() * 78,
      z = -31 + q() * 62
    if (free(x, z, 0.25)) tuft(x, z)
  }
  for (let i = 0; i < 36; i++) {
    const x = -29 + q() * 70,
      z = -26 + q() * 57
    if (free(x, z, 0.7))
      posy(
        x,
        z,
        (5 + q() * 6) | 0,
        0.75,
        pick([undefined, ['#ffffff', '#fff6dd'], ['#ff8fa8', '#ffc2d0'], ['#b590e4', '#ffffff']]),
      )
  }
  out.spots = [
    [-4.7, -3.5],
    [12.1, 1],
    [4.5, 4.4],
    [-1.3, 7],
    [2.1, -12.3],
    [-9.9, -10.3],
    [18.5, 10.9],
    [19.1, -2.4],
    [-3.8, 23.9],
    [-2.7, 12.3],
    [-12.1, -2.1],
    [-20.7, -9.3],
    [9.1, 14.3],
    [36.9, 3.1],
    [40.8, 3.2],
    [17, 5.7],
    [7.3, -9],
    [-9.6, 4.1],
  ]

  out.onRoad = onRoad
  out.blocked = (x, z, m = 0.5) => {
    if (x > bankL(z) - 0.1 - m && x < bankR(z) + 0.1 + m && !(Math.abs(z - BRIDGE.z) < BRIDGE.w))
      return 1
    const w = wallZ(x),
      S = STAIR,
      P = RAMP
    if (
      [-0.8, 0, 0.8].some((k) => rise(x + k * m, w - 0.3) * (1 - cut(x + k * m)[0]) > 0.06) &&
      z > w - 0.1 - m &&
      z < w + 0.12 + m &&
      !((x > S.x0 + 0.35 && x < S.x1 - 0.1) || (x > P.x0 + 0.2 && x < P.x1 - 0.2))
    )
      return 1
    return !(
      Math.hypot(x - 1.3, z + 1.6) < 23.4 ||
      Math.hypot(x + 19.5, z + 5.5) < 12.4 ||
      Math.hypot(x - 3.9, z - 16.6) < 17.6 ||
      Math.hypot(x - 37, z - 3.6) < 11 ||
      Math.hypot(x - 27.3, z - BRIDGE.z) < 5.2 ||
      Math.hypot(x - 23, z - 21) < 8 || // the quay
      Math.hypot(x - 14.5, z + 20.5) < 6.8 // the watermill's yard
    )
  }
  out.steps = (x, z) =>
    x > STAIR.x0 - 0.3 && x < STAIR.x1 + 0.3 && z < WALL + STAIR.d + 0.4 && z > WALL - 0.3
  out.inside = (x, z) => inside(SQ, x, z)
  out.tris = 0
  for (const k of [...kits, slim]) {
    out.tris += k.tris
    const g = R.build(k)
    if (k === slim) out.slim = g
    out.root.add(g)
  }

  /* ---- signs, all on one sheet ---- */
  {
    const S = 2048,
      cv = document.createElement('canvas')
    cv.width = S
    cv.height = 1024
    const c = cv.getContext('2d'),
      pos = [],
      uv = [],
      cells = []
    let x = 4,
      y = 4,
      row = 0
    for (const t of texts) {
      if (t.w < 0.05) continue
      const w = Math.round(t.w * 170),
        h = Math.round(t.h * 170)
      if (x + w + 4 > S) {
        x = 4
        y += row + 6
        row = 0
      }
      row = Math.max(row, h)
      cells.push([t, x, y, w, h])
      const U = (v) => v / S,
        V = (v) => 1 - v / 1024,
        a = [
          [x, y + h],
          [x + w, y + h],
          [x + w, y],
          [x, y],
        ]
      for (const i of [0, 1, 2, 0, 2, 3]) {
        pos.push(...t.c[i])
        uv.push(U(a[i][0]), V(a[i][1]))
      }
      x += w + 6
    }
    const tex = new THREE.CanvasTexture(cv)
    tex.colorSpace = THREE.NoColorSpace
    tex.premultiplyAlpha = true
    tex.generateMipmaps = true
    tex.minFilter = THREE.LinearMipmapLinearFilter
    tex.anisotropy = 4
    out.paintSigns = () => {
      c.clearRect(0, 0, S, 1024)
      for (const [t, x, y, w, h] of cells) {
        c.save()
        c.translate(x, y)
        t.draw(c, w, h)
        c.restore()
      }
      tex.needsUpdate = true
    }
    out.paintSigns()
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3))
    g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(uv), 2))
    const m = new THREE.Mesh(
      g,
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.CustomBlending,
        blendSrc: THREE.OneFactor,
        blendDst: THREE.OneMinusSrcAlphaFactor,
        uniforms: { map: { value: tex } },
        vertexShader:
          'varying vec2 vU;void main(){vU=uv;vec4 p=modelViewMatrix*vec4(position,1.);p.z+=.02;gl_Position=projectionMatrix*p;}',
        fragmentShader:
          'uniform sampler2D map;varying vec2 vU;void main(){gl_FragColor=texture2D(map,vU);}',
      }),
    )
    m.renderOrder = 0
    out.root.add(m)
  }

  /* ---- moving things ---- */
  const add = (f, x = 0, y = 0, z = 0, cast = false) => {
    const k = new Kit()
    f(k)
    const g = R.build(k, { cast, receive: false })
    g.position.set(x, y, z)
    out.root.add(g)
    return g
  }
  // water: flat blue with slow, rounded strokes
  {
    const p = [],
      ac = [],
      ix = []
    let n = 0
    for (let z = -135; z <= 135; z += 1.5) {
      p.push(bankL(z) - 0.6, -0.5, z, bankR(z) + 0.6, -0.5, z)
      ac.push(-0.6, WIDE + 0.6)
      if (n) {
        const a = n * 2 - 2
        ix.push(a, a + 2, a + 1, a + 1, a + 2, a + 3)
      }
      n++
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(p), 3))
    g.setAttribute('ac', new THREE.BufferAttribute(new Float32Array(ac), 1))
    g.setIndex(ix)
    const u = { t: { value: 0 } }
    const m = new THREE.Mesh(
      g,
      new THREE.ShaderMaterial({
        side: THREE.DoubleSide,
        uniforms: u,
        vertexShader:
          'attribute float ac;varying vec2 vP;void main(){vP=vec2(ac,position.z);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
        fragmentShader: `uniform float t;varying vec2 vP;float h(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*4375.5);}
     void main(){vec3 c=vec3(.373,.722,.886);float x=vP.x,e=min(x,4.6-x);c=mix(vec3(.62,.85,.94),c,smoothstep(.16,.2,e+sin(vP.y*2.2+t*.8)*.05));
      vec2 q=vec2(x*2.3,(vP.y-t*.55)*.62);vec2 i=floor(q),f=fract(q);float r=h(i);float len=.22+.16*r;vec2 d=vec2(f.x-.5,f.y-.5);d.y=max(abs(d.y)-len*.6,0.)*3.7;float a=1.-smoothstep(.10,.13,length(d));a*=step(.62,r)*smoothstep(0.,.25,sin(t*.9+r*40.)*.5+.6)*step(.3,e);
      c=mix(c,vec3(.80,.94,.985),a);gl_FragColor=vec4(c,1.);}`,
      }),
    )
    out.root.add(m)
    out.moving.push((t) => {
      u.t.value = t
    })
  }
  // windmill
  {
    const x = -12.7,
      z = -32,
      y = 1.75
    out.shades.push({ x, z, r: 0, y: 0 })
    add(
      (k) => {
        k.lathe(
          0,
          0,
          0,
          [
            [1.6, 0],
            [1.15, 4.6],
          ],
          10,
          { c: C.white, ink: C.stoneL, smooth: 0, edge: 0.4, crease: 0.9 },
        )
        k.lathe(
          0,
          4.6,
          0,
          [
            [1.35, 0],
            [1.2, 0.35],
            [0.7, 1.0],
            [0.05, 1.3],
          ],
          10,
          { c: C.brick, ink: C.brickI, smooth: 0 },
        )
        k.push().move(0, 0, 1.45).rx(-0.09)
        k.slab(arch(0.9, 1.7), -0.05, 0.1, { c: C.teal, ink: C.tealI })
        k.pop()
        k.push().move(0, 2.7, 1.32).rx(-0.09)
        win(k, 0, 0, 0.5, 0.6, { f: C.woodL })
        k.pop()
      },
      x,
      y,
      z,
      true,
    )
    const s = add(
      (k) => {
        for (let i = 0; i < 4; i++) {
          k.push().rz((i * Math.PI) / 2 + 0.4)
          k.box(0, 0, 0, 0.14, 3.1, 0.1, { c: C.woodD, ink: C.woodI })
          k.slab(
            [
              [0.07, 0.7],
              [0.82, 0.7],
              [0.82, 3.0],
              [0.07, 3.0],
            ],
            -0.03,
            0.03,
            { c: '#fff6dd', ink: C.woodI },
          )
          for (let j = 1; j < 5; j++)
            k.seg([0.07, 0.7 + j * 0.46, 0.035], [0.82, 0.7 + j * 0.46, 0.035], C.woodI, 0.5)
          k.seg([0.44, 0.7, 0.035], [0.44, 3, 0.035], C.woodI, 0.5)
          k.pop()
        }
        k.slab(disc(0.24, 12), -0.12, 0.16, { c: C.yellow, ink: C.yellowI })
      },
      x,
      y + 4.9,
      z + 1.5,
    )
    out.moving.push((t) => {
      s.rotation.z = -t * 0.35
    })
  }
  // the watermill's wheel
  {
    const g = add(
      (k) => {
        for (const s of [-1, 1]) {
          k.push()
            .move(s * 0.4, 0, 0)
            .ry(Math.PI / 2)
          const n = 16
          for (let i = 0; i < n; i++) {
            const a = (i / n) * 6.283,
              b = ((i + 1) / n) * 6.283,
              P = (r, a) => [Math.cos(a) * r, Math.sin(a) * r]
            k.slab([P(1.25, a), P(1.5, a), P(1.5, b), P(1.25, b)], -0.05, 0.05, {
              c: C.wood,
              ink: C.woodI,
              edge: 0,
            })
          }
          k.pop()
        }
        for (let i = 0; i < 8; i++) {
          k.push().rx((i * Math.PI) / 4)
          k.box(0, 0.1, 0, 0.1, 1.3, 0.1, { c: C.woodD, ink: C.woodI, edge: 0, w: 0.7 })
          k.box(0, 1.12, 0, 0.92, 0.42, 0.07, { c: C.woodL, ink: C.woodI, w: 0.8 })
          k.pop()
        }
        k.rod([-1.2, 0, 0], [0.6, 0, 0], 0.12, 8, { c: C.woodD, ink: C.woodI })
      },
      out.wheel[0],
      0.75,
      out.wheel[1],
    )
    g.rotation.order = 'YXZ'
    g.rotation.y = out.wheel[2]
    out.moving.push((t) => {
      g.rotation.x = t * 0.55
    })
  }
  // smoke from the ovens
  {
    const P = [],
      spots = [out.smoke[0], out.smoke[1]]
    spots.forEach((s, i) => {
      for (let j = 0; j < 5; j++) {
        const g = add((k) =>
          k.ball(0, 0, 0, 0.42, { c: '#ffffff', ink: '#b9a79a', n: 10, m: 7, w: 0.8 }),
        )
        P.push({ g, s, o: j / 5, i })
      }
    })
    out.moving.push((t) => {
      for (const p of P) {
        const a = (t * 0.13 + p.o + p.i * 0.13) % 1,
          k = a < 0.12 ? a / 0.12 : a > 0.72 ? Math.max(0.001, (1 - a) / 0.28) : 1
        p.g.position.set(
          p.s[0] + a * 1.5 + Math.sin(a * 7 + p.o * 9) * 0.16,
          p.s[1] + a * 2.9,
          p.s[2] - a * 0.5,
        )
        p.g.scale.setScalar(Math.max(0.001, k * (0.42 + a * 0.85)))
      }
    })
  }
  // a paddle steamer on its way up the river
  {
    const B = add((k) => {
      const hull = [
        [-0.75, -1.7],
        [-0.8, 1.2],
        [-0.5, 2.1],
        [0, 2.5],
        [0.5, 2.1],
        [0.8, 1.2],
        [0.75, -1.7],
      ]
      k.plate(hull, -0.1, 0.42, { c: '#e0564a', sc: '#e0564a', ink: C.redI })
      k.plate(
        hull.map((p) => [p[0] * 0.92, p[1] * 0.96]),
        0.42,
        0.5,
        { c: '#fbdcae', ink: C.woodI },
      )
      k.box(0, 0.5, -0.1, 1.15, 0.72, 1.9, { c: C.white, ink: '#6e7488' })
      for (let i = 0; i < 3; i++) {
        k.push()
          .move(0.58, 0.72, -0.7 + i * 0.6)
          .ry(Math.PI / 2)
        k.face(disc(0.14, 12, 0, 0.14), 0.006, C.glass)
        k.path(
          disc(0.14, 12, 0, 0.14).map((p) => [...p, 0.008]),
          C.glassI,
          0.6,
          true,
        )
        k.pop()
      }
      k.box(0, 1.22, -0.1, 1.35, 0.09, 2.15, { c: C.teal, ink: C.tealI })
      k.cyl(0, 1.3, -0.25, 0.2, 0.17, 0.9, 10, { c: '#fbc84a', ink: C.yellowI })
      k.cyl(0, 2.1, -0.25, 0.2, 0.2, 0.14, 10, { c: '#4a2114', ink: C.dark })
      k.box(0, 1.3, 0.65, 0.7, 0.5, 0.6, { c: C.white, ink: '#6e7488' })
      k.box(0, 1.8, 0.65, 0.84, 0.08, 0.74, { c: '#e0564a', ink: C.redI })
    })
    const w = add((k) => {
      for (let i = 0; i < 8; i++) {
        k.push().rx((i * Math.PI) / 4)
        k.box(0, 0.12, 0, 1.3, 0.5, 0.06, { c: C.woodL, ink: C.woodI, w: 0.7 })
        k.pop()
      }
    })
    out.root.remove(w)
    w.position.set(0, 0.3, -2.0)
    B.add(w)
    out.boat = B
    out.moving.push((t) => {
      // up from the south to the landing stage, a while there, and away again: it never reaches the bridge
      const T = 120,
        a = ((t + 40) % T) / T,
        e = (u) => 1 - (1 - u) ** 2.2,
        g = a < 0.4 ? e(a / 0.4) : a < 0.58 ? 1 : a < 0.98 ? e((0.98 - a) / 0.4) : 0,
        z = 75 - g * 50.8,
        x = bankL(z) + 2.65
      B.position.set(x, -0.42 + Math.sin(t * 1.5) * 0.02, z)
      B.rotation.y = Math.PI - Math.atan2(bankL(z - 0.5) - bankL(z), 0.5) * 0.9
      B.visible = g > 0
      if (a > 0.58) w.rotation.x = t * 1.8
      else if (a < 0.4) w.rotation.x = -t * 2.2
    })
  }
  // pigeons that hop off when someone walks by
  {
    const S = [
        [2.1, 3.1],
        [2.55, 2.7],
        [1.7, 3.6],
        [-2.3, 2.9],
      ],
      B = S.map(([x, z], i) => {
        const g = add(pigeon, x, 0, z)
        return { g, x, z, hx: x, hz: z, a: i * 1.7, fly: 0 }
      })
    out.moving.push((t, dt, who) => {
      for (const b of B) {
        const near = who.find((p) => Math.hypot(p.x - b.x, p.z - b.z) < 1.0)
        if (near && b.fly <= 0) {
          const a = Math.atan2(b.z - near.z, b.x - near.x) + (Math.random() - 0.5)
          b.fly = 1
          b.fx = b.x
          b.fz = b.z
          let tx = b.hx + (Math.random() - 0.5) * 2,
            tz = b.hz + (Math.random() - 0.5) * 2
          if (Math.hypot(tx - near.x, tz - near.z) < 1.6) {
            tx = b.x + Math.cos(a) * 1.9
            tz = b.z + Math.sin(a) * 1.9
          }
          if (
            Math.hypot(tx - PLAZA.x, tz - PLAZA.z) < 1.6 ||
            Math.hypot(tx - PLAZA.x, tz - PLAZA.z) > 4
          ) {
            const r = 2.6,
              g = Math.atan2(tz - PLAZA.z, tx - PLAZA.x)
            tx = PLAZA.x + Math.cos(g) * r
            tz = PLAZA.z + Math.sin(g) * r
          }
          b.tx = tx
          b.tz = tz
          b.a = Math.atan2(tx - b.x, tz - b.z)
        }
        if (b.fly > 0) {
          b.fly -= dt * 1.5
          const u = 1 - Math.max(0, b.fly)
          b.x = b.fx + (b.tx - b.fx) * u
          b.z = b.fz + (b.tz - b.fz) * u
          b.g.position.set(
            b.x,
            0.02 + Math.sin(u * Math.PI) * 0.8 + Math.abs(Math.sin(t * 24)) * 0.05,
            b.z,
          )
          b.g.rotation.set(0, b.a, 0)
        } else {
          const p = Math.sin(t * 1.7 + b.hx * 9) > 0.55
          b.g.position.set(b.x, 0.02, b.z)
          b.g.rotation.set(
            p ? Math.abs(Math.sin(t * 9)) * 0.55 : 0,
            b.a + Math.sin(t * 0.4 + b.hz) * 0.5,
            0,
          )
        }
      }
    })
  }
  return out
}
/** A pigeon standing at the kit's origin, looking along +z. */
export function pigeon(k) {
  k.ball(0, 0.15, 0, 0.13, {
    c: '#b9c3d6',
    ink: '#3f4a63',
    n: 9,
    m: 6,
    sz: 1.35,
    w: 0.75,
  })
  k.ball(0, 0.29, 0.14, 0.085, { c: '#8fa0c0', ink: '#3f4a63', n: 8, m: 5, w: 0.75 })
  k.solid(
    [
      [-0.03, 0.29, 0.21],
      [0.03, 0.29, 0.21],
      [0, 0.27, 0.3],
      [0, 0.31, 0.21],
    ],
    [
      [0, 2, 1],
      [0, 1, 3],
      [1, 2, 3],
      [2, 0, 3],
    ],
    { c: '#ff9a3d', ink: '#7a360b', w: 0.5 },
  )
  k.solid(
    [
      [-0.07, 0.17, -0.14],
      [0.07, 0.17, -0.14],
      [0, 0.13, -0.36],
      [0, 0.21, -0.14],
    ],
    [
      [0, 1, 2],
      [0, 3, 1],
      [1, 3, 2],
      [3, 0, 2],
    ],
    { c: '#8fa0c0', ink: '#3f4a63', w: 0.7 },
  )
}
