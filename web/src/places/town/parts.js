import * as THREE from 'three'
import { Kit, arch, ccw, disc, rrect } from '../../drawing/kit.js'
// What Tessera's towns are built of (specs/design/world-04/look.md): one box of parts, so that a door, a window or a lamp is
// the same thing in every town.
export const C = {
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
/** A place to build in: x and z in the town, a the way it is turned; its own +z is its front. */
export const frameAt = (x, z, a = 0, y = 0) => {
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

/**
 * A town to be built, on ground this high. out is the town as the rest of the game knows it (./play.js). Work goes into the
 * zone that is open: K() is its kit. Each zone is drawn in one go. kit: a new kit in the world's own line and ink. sunk: its
 * ground goes down below 0, so what a tap can land on counts from the ground it stands on.
 */
export function makeParts(R, height, { kit = () => new Kit(), sunk = false } = {}) {
  const spotFrame = (x, z, a = 0, y = height(x, z)) => frameAt(x, z, a, y)
  let K
  const kits = [],
    zone = () => {
      K = kit()
      K.ground = height
      kits.push(K)
      return K
    }
  zone()
  // posts, lamps and strings of flags: too thin to hide anyone, so AST-3R doesn't show through them (AD-10)
  const slim = kit()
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
      /** What is written on boards, and where each one's corners are. */
      signs: [],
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
    const d = kit()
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
    out.signs.push({ text, corners: texts.at(-1).c })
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
  // a stall: where its door is, where you stand to go in, which way in, and the box a tap can land on. dw, dh: the doorway;
  // seen: where the view shows it best from, if that isn't straight in front. over: more boxes, for a roof that slopes: [x0, x1, z0, z1, top, bottom]
  const stall = (id, name, f, door, stand, box, o = {}) => {
    const at = ([x0, x1, z0, z1, h, y = 0]) => {
      const [x, z] = f.w((x0 + x1) / 2, (z0 + z1) / 2)
      return {
        x,
        z,
        w: (x1 - x0) / 2,
        d: (z1 - z0) / 2,
        a: f.a,
        ...(sunk ? { h: h - y, y: f.y + y } : { h: y ? h - y : f.y + h, ...(y && { y }) }),
      }
    }
    out.stalls[id] = {
      id,
      name,
      f,
      door: f.w(...door),
      stand: f.w(...stand),
      face: o.face ?? f.a + Math.PI,
      seen: o.seen,
      box: at(box),
      over: (o.over ?? []).map(at),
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
  /** Every zone becomes a few draws. Nothing goes into a zone after this. */
  const build = () => {
    out.tris = 0
    for (const k of [...kits, slim]) {
      out.tris += k.tris
      const g = R.build(k)
      if (k === slim) out.slim = g
      out.root.add(g)
    }
  }
  /** Every sign's lettering, all on one sheet, as tall as there is writing for. */
  const signs = () => {
    const S = 2048,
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
      x += w + 6
    }
    const tall = Math.max(1024, Math.ceil((y + row + 4) / 256) * 256),
      cv = document.createElement('canvas')
    cv.width = S
    cv.height = tall
    const c = cv.getContext('2d')
    for (const [t, x, y, w, h] of cells) {
      const U = (v) => v / S,
        V = (v) => 1 - v / tall,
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
    }
    const tex = new THREE.CanvasTexture(cv)
    tex.colorSpace = THREE.NoColorSpace
    tex.premultiplyAlpha = true
    tex.generateMipmaps = true
    tex.minFilter = THREE.LinearMipmapLinearFilter
    tex.anisotropy = 4
    out.paintSigns = () => {
      c.clearRect(0, 0, S, tall)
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
  const add = (f, x = 0, y = 0, z = 0, cast = false) => {
    const k = kit()
    f(k)
    const g = R.build(k, { cast, receive: false })
    g.position.set(x, y, z)
    out.root.add(g)
    return g
  }
  /** A paddle steamer with its wheel, which turns at its stern. */
  const steamer = () => {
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
    return { boat: B, wheel: w }
  }
  /**
   * The world's ride, waiting where it let AST-3R off (TS-55): the steamer tied up at the river end of a level stage, with a plank
   * down to it. edge: the middle of the stage's end; face: the way AST-3R rolls aboard; lie: the way the bow points; stand: where
   * AST-3R waits on the stage. The deck is level with the stage, so nobody needs a step. y: how high that is.
   */
  const moor = ({ edge, face, lie, stand, y = 0 }) => {
    const size = 1.62,
      ahead = 1.45 * size, // the open foredeck, that far ahead of the boat's middle
      off = 1.6, // from the stage to the middle of the boat
      deck = [edge[0] + Math.sin(face) * off, edge[1] + Math.cos(face) * off],
      { boat } = steamer(),
      low = y + 0.03 - 0.5 * size
    boat.scale.setScalar(size)
    boat.rotation.y = lie
    const [s, c] = [Math.sin(lie), Math.cos(lie)],
      [x, z] = [deck[0] - s * ahead, deck[1] - c * ahead]
    out.moving.push((t) => boat.position.set(x, low + Math.sin(t * 1.5) * 0.012, z))
    const plank = add((k) => {
      const wood = { c: '#e6bd84', ink: C.woodI }
      // it lies on the deck, short of the far side, and a wedge brings it down to the stage
      k.box(0, 0, 0.42, 1.6, 0.05, 1.12, wood)
      k.solid(
        [
          [-0.8, 0.05, -0.14],
          [0.8, 0.05, -0.14],
          [0.8, 0, -0.62],
          [-0.8, 0, -0.62],
        ],
        [[0, 1, 2, 3]],
        wood,
      )
      for (const u of [0.2, 0.5, 0.8]) k.seg([-0.78, 0.052, u], [0.78, 0.052, u], '#a5743f', 0.5)
    })
    plank.position.set(edge[0], y + 0.045, edge[1])
    plank.rotation.y = face
    out.boat = boat
    out.ride = {
      ...{ id: 'ride', stand, deck, face },
      /** What a tap on it is a tap on: the hull with its open deck, and the cabin with its funnel. */
      boxes: [
        { ...{ y: low, w: 1.3, d: 3.4, h: 1, a: lie }, x: x + s * 0.65, z: z + c * 0.65 },
        { ...{ y: low, w: 1.1, d: 1.75, h: 3.63, a: lie }, x: x - s * 0.16, z: z - c * 0.16 },
      ],
      pin: [x, y + 3.4, z],
    }
  }
  /** Pigeons that hop off when someone walks by. keep: puts where one would come down back where they belong. */
  const pigeons = (spots, keep) => {
    const B = spots.map(([x, z], i) => {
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
          ;[tx, tz] = keep(tx, tz)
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
  // prettier-ignore
  return {
    out, slim, zone, apart, pick, paint, word, fr, side, left, rear, backDoor, bricks, win, flowers, awning, doorway,
    board, gable, tree, pine, bush, pot, sack, lamp, loaf, crate, aboard, put, solid, round, vol, stall, flo, round2,
    cottage, bench, barrel, curve, build, signs, add, moor, pigeons, spotFrame, q: () => q(),
  }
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
