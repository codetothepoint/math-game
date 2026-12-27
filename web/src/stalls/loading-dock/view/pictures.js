// The small pictures at Loading Dock from level 4 on (specs/stalls/w04-loading-dock.md LD-15, LD-20): a truck from the side, what
// can be in a crate, a crate with its lid on or off, and what the three signs show. Each is drawn round a point, at a scale.
import { at, box, clamp, INK, oval, shape, stroke } from '../../shared/pen.js'

const WOOD = { face: '#e8b272', plank: '#d79a55', line: '#6b3a15', dark: '#8a5426' }

/**
 * A truck from the side, its wheels on the ground at (x, y), 100 wide at a scale of 1. It looks to the right. `load(c)` draws what
 * is on its bed, from the middle of the bed's floor up. `roll`: how far it has gone, for its wheels. `dull`: it is on a button that can't be pressed yet.
 */
export function sideTruck(
  c,
  x,
  y,
  k,
  { look = ['#e0564a', '#b23a33', '#6b1a14'], load, roll = 0, puff = 0, dull = false } = {},
) {
  const [face, dark, line] = look
  at(c, x, y, k, (c) => {
    if (puff > 0)
      for (let i = 0; i < 3; i++) {
        const u = (puff + i / 3) % 1
        c.save()
        c.globalAlpha *= 0.85 * (1 - u)
        shape(c, oval(-54 - u * 26, -10 - u * 13, 4 + u * 6), '#fffaf0', '#a99c86', 1.6)
        c.restore()
      }
    if (load) at(c, -19, -20, 1, load)
    shape(c, box(-50, -15, 98, 8, 3), '#4b515c', '#23272e', 2.4)
    shape(c, box(-51, -29, 65, 15, 3), face, line, 3)
    stroke(c, 'M-30 -28V-15M-8 -28V-15', dark, 2.6)
    shape(c, 'M16 -9V-44q0 -6 6 -6h11q5 0 7 4l8 15q2 3 2 7V-9z', face, line, 3)
    shape(c, 'M23 -44h9q2 0 3 2l6 12H23z', dull ? '#d6d0c2' : '#c9edfb', line, 2.4)
    shape(c, box(44, -22, 6, 7, 2.5), dull ? '#d6d0c2' : '#fff3b0', line, 2)
    for (const wx of [-32, 32])
      at(
        c,
        wx,
        -7,
        1,
        (c) => {
          shape(c, oval(0, 0, 9), '#3a3f49', '#15181e', 2.6)
          shape(c, oval(0, 0, 3.8), '#dfe6ef', '#15181e', 1.8)
          stroke(c, 'M0 -7v3M0 7v-3', '#8a97a3', 1.8)
        },
        roll,
      )
  })
}

/* ───────── what is in the crates ───────── */
/** The stamps on letters, so that no two look alike. */
const STAMPS = ['#e0564a', '#4fb0a6', '#5b86c9', '#f08a3c', '#9a6cc0', '#86b84e']
/** Each is about 20 across at a scale of 1. `i`: which one it is. `soft`: how far an orange has gone soft. */
export const THING = {
  letters(c, x, y, k, { i = 0, turn = 0 } = {}) {
    at(
      c,
      x,
      y,
      k,
      (c) => {
        shape(c, box(-10, -7, 20, 14, 1.6), '#fffaf0', '#41608a', 1.8)
        stroke(c, 'M-9 -6L0 1.6L9 -6', '#41608a', 1.6)
        shape(c, oval(0, 1.4, 2.7), STAMPS[i % STAMPS.length])
      },
      turn,
    )
  },
  bricks(c, x, y, k, { turn = 0 } = {}) {
    at(
      c,
      x,
      y,
      k,
      (c) => {
        shape(c, 'M-10 -3L-6 -7H10L6 -3z', '#e58a68', '#6d2413', 1.8)
        shape(c, 'M6 -3L10 -7V3L6 7z', '#a8432b', '#6d2413', 1.8)
        shape(c, box(-10, -3, 16, 10, 0.8), '#cc5b3d', '#6d2413', 1.8)
        for (const hx of [-6, -2, 2]) shape(c, oval(hx, 2, 1.25), '#7d2c18')
      },
      turn,
    )
  },
  oranges(c, x, y, k, { soft = 0 } = {}) {
    at(c, x, y, k, (c) => {
      c.scale(1 + 0.16 * soft, 1 - 0.26 * soft)
      shape(c, oval(0, soft * 3, 8.2), soft > 0.5 ? '#c79a3a' : '#f79a2e', '#8a4708', 1.8)
      if (soft > 0.5)
        for (const [dx, dy, r] of [
          [-3, 1, 2.6],
          [3.4, 4.6, 2],
          [2, -1.4, 1.5],
        ])
          shape(c, oval(dx, dy, r), '#7f9a55')
      else shape(c, oval(-2.8, -2.8, 2, 1.5), 'rgba(255,255,255,.7)')
      shape(c, 'M0 -7q4 -5 8 -3q-2 4 -8 3z', soft > 0.5 ? '#8c7a3a' : '#5da345', '#2f5a20', 1.3)
    })
  },
}

/** A crate from above, `s` wide, with its picture on the lid. `lit`: Mary points it out. */
export function crateOf(c, x, y, s, cargo, { lit = 0, lid = 1 } = {}) {
  const lw = clamp(s * 0.055, 1.3, 3)
  at(c, x, y, 1, (c) => {
    c.fillStyle = 'rgba(60,30,15,.2)'
    c.fillRect(-s / 2 + s * 0.05, -s / 2 + s * 0.09, s, s)
    shape(c, box(-s / 2, -s / 2, s, s, s * 0.07), WOOD.face, WOOD.line, lw)
    stroke(
      c,
      `M${-s * 0.46} ${-s * 0.17}H${s * 0.46}M${-s * 0.46} ${s * 0.17}H${s * 0.46}`,
      WOOD.plank,
      lw * 0.8,
    )
    for (const side of [-1, 1])
      stroke(c, `M${side * s * 0.4} ${-s * 0.44}V${s * 0.44}`, WOOD.plank, lw * 1.5)
    if (lit > 0) {
      c.save()
      c.globalAlpha *= lit
      shape(c, box(-s / 2, -s / 2, s, s, s * 0.07), 'rgba(255,224,122,.55)', '#d99a08', lw * 1.3)
      c.restore()
    }
    if (lid > 0) {
      c.save()
      c.globalAlpha *= lid
      THING[cargo](c, -s * 0.01, s * 0.01, (s / 20) * 0.7)
      c.restore()
    }
  })
}
/** Where up to four things lie in an open crate, from its middle, and how big: a crate wide. Fewer lie closer, and are bigger. */
const LIE = [
  [],
  [[0, 0]],
  [
    [-0.165, 0.03],
    [0.165, -0.03],
  ],
  [
    [-0.165, 0.14],
    [0.165, 0.14],
    [0, -0.16],
  ],
  [
    [-0.17, -0.16],
    [0.17, -0.16],
    [-0.17, 0.16],
    [0.17, 0.16],
  ],
]
/** How many of the things in a crate can be seen from above. */
const SEEN = LIE.length - 1
/** The same, with its lid off and leaning beside it, and `n` of the `all` things it held. More than can be seen lie under them. */
export function openCrate(c, x, y, s, cargo, n, all, more = {}) {
  const lw = clamp(s * 0.055, 1.3, 3)
  at(c, x, y, 1, (c) => {
    at(
      c,
      s * 0.13,
      -s * 0.07,
      1,
      (c) => shape(c, box(-s / 2, -s / 2, s, s, s * 0.07), WOOD.plank, WOOD.line, lw),
      0.13,
    )
    shape(c, box(-s / 2, -s / 2, s, s, s * 0.07), WOOD.face, WOOD.line, lw)
    shape(
      c,
      box(-s * 0.37, -s * 0.37, s * 0.74, s * 0.74, s * 0.04),
      '#5e3112',
      WOOD.line,
      lw * 0.8,
    )
    const lie = LIE[Math.min(SEEN, all)],
      k = (s / 20) * (lie.length < 3 ? 0.5 : 0.42)
    lie.slice(0, n).forEach(([dx, dy], i) => THING[cargo](c, dx * s, dy * s, k, { i, ...more }))
  })
}

/* ───────── the signs (LD-15) ───────── */
/** What each sign shows, about 60 wide and 40 tall round its middle at a scale of 1. */
export const SHOWS = {
  /** A boat, with the moon over it: they wait here for a night. */
  wait: (c, x, y, k) =>
    at(c, x, y, k, (c) => {
      shape(c, box(-30, -20, 60, 40, 7), '#2f4a7c', '#1c2f54', 2.4)
      shape(c, 'M20 -14A8 8 0 1 0 24 -3A6.5 6.5 0 0 1 20 -14z', '#ffe9a3')
      for (const [sx, sy] of [
        [-22, -12],
        [-9, -15],
        [5, -10],
      ])
        shape(c, oval(sx, sy, 1.3), '#fff')
      shape(c, 'M-29 9q5 -4 10 0t10 0t10 0t10 0t10 0t9 0V13q0 6 -6 6H-23q-6 0 -6 -6z', '#5fb8e2')
      shape(c, 'M-19 3H15l-5 10H-14z', '#e0564a', '#6b1a14', 2.2)
      shape(c, box(-10, -5, 10, 8, 1.5), '#fffaf0', '#6b1a14', 2)
      shape(c, box(2, -4, 7, 7, 1), WOOD.face, WOOD.line, 1.6)
    }),
  trip: (c, x, y, k) =>
    at(c, x, y, k, (c) => {
      stroke(c, 'M-30 18H30', '#8b7a5c', 3)
      stroke(c, 'M-31 1h-7M-31 8h-9', INK, 2.4)
      sideTruck(c, 2, 18, 0.62, {
        load: (c) => {
          for (const dx of [-14, 8])
            shape(c, box(dx - 9, -28, 19, 19, 2), WOOD.face, WOOD.line, 2.6)
        },
      })
    }),
  /** A crate with its lid off, and what is in it going three ways. */
  share: (c, x, y, k) =>
    at(c, x, y, k, (c) => {
      at(c, 0, 9, 1, (c) => {
        shape(c, 'M-15 -7L-26 -15L-20 -18L-12 -10z', WOOD.plank, WOOD.line, 2)
        shape(c, 'M15 -7L26 -15L20 -18L12 -10z', WOOD.plank, WOOD.line, 2)
        shape(c, box(-15, -8, 30, 18, 2), WOOD.face, WOOD.line, 2.4)
        stroke(c, 'M-14 1H14', WOOD.plank, 2.2)
      })
      for (const [dx, dy, turn] of [
        [-17, -9, -0.75],
        [0, -14, 0],
        [17, -9, 0.75],
      ])
        at(
          c,
          dx * 1.05,
          dy + 1,
          1,
          (c) => {
            stroke(c, 'M0 6V-3M-4 1L0 -4L4 1', '#fffaf0', 6.4)
            stroke(c, 'M0 6V-3M-4 1L0 -4L4 1', '#2f9a4c', 3.2)
          },
          turn,
        )
    }),
}

/* ───────── what comes of it ───────── */
/** A plate at a truck's place, `w` wide, with that truck's badge on the cloth under it. */
export function plateFor(c, x, y, w, h, look) {
  shape(
    c,
    box(x - w / 2, y - h / 2, w, h, Math.min(w, h) * 0.12),
    look[0],
    look[2],
    clamp(w * 0.03, 1.4, 3),
  )
  shape(c, oval(x, y, w * 0.41, h * 0.41), '#fffaf0', '#b9ab92', clamp(w * 0.025, 1.2, 2.6))
  shape(c, oval(x, y, w * 0.31, h * 0.31), null, '#e3d8c2', clamp(w * 0.02, 1, 2))
}
export function clock(c, x, y, k, ring) {
  at(
    c,
    x,
    y,
    k,
    (c) => {
      stroke(c, 'M-7 9l-4 5M7 9l4 5', INK, 3)
      for (const side of [-1, 1])
        at(
          c,
          side * 8,
          -10,
          1,
          (c) => shape(c, 'M-5 2A5 5 0 0 1 5 2z', '#fbc84a', '#7d4a0c', 2),
          side * 0.7,
        )
      shape(c, oval(0, 0, 11.5), '#fffaf0', '#b23a33', 3.4)
      stroke(c, 'M0 -7V0L5 3', INK, 2.4)
    },
    ring,
  )
}
