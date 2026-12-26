// Who and what sits on the silly seesaw in the town (specs/games/w04-hearthbake.md HG-1501), each on (0, 0, 0) and looking along z.
const small = { n: 9, m: 6, w: 0.6 }
const eyes = (k, x, y, z, r = 0.014) => {
  for (const s of [-1, 1]) k.ball(s * x, y, z, r, { c: '#2b2230', n: 6, m: 4, flat: 1 })
}

export function hen(k) {
  const white = { c: '#fff6ea', ink: '#6b4a2a', ...small }
  for (const s of [-1, 1])
    k.rod([s * 0.03, 0.07, 0], [s * 0.03, 0, 0.01], 0.009, 5, {
      c: '#e09a35',
      ink: '#7d4a0c',
      flat: 1,
    })
  k.soft(0, 0.13, 0, 0.075, 0.075, 0.11, 0.9, white)
  k.soft(0, 0.2, -0.11, 0.025, 0.07, 0.04, 0.9, { ...white, c: '#a5552f' })
  k.soft(0, 0.23, 0.07, 0.04, 0.06, 0.042, 0.9, white)
  k.soft(0, 0.295, 0.07, 0.01, 0.025, 0.03, 0.8, { ...white, c: '#d8353f', flat: 1 })
  k.push()
    .move(0, 0.235, 0.105)
    .rx(Math.PI / 2)
  k.cyl(0, 0, 0, 0.016, 0, 0.04, 6, { c: '#f4b63f', flat: 1 })
  k.pop()
  eyes(k, 0.032, 0.25, 0.092, 0.008)
}
export function cat(k) {
  const fur = { c: '#7a7f94', ink: '#2f3242', ...small }
  k.soft(0, 0.1, -0.01, 0.085, 0.1, 0.09, 0.85, fur)
  k.soft(0, 0.09, 0.066, 0.045, 0.06, 0.02, 0.9, { c: '#e9e6f2', n: 8, m: 5, flat: 1 })
  k.soft(0, 0.24, 0.02, 0.095, 0.072, 0.075, 0.85, fur)
  for (const s of [-1, 1]) k.cyl(s * 0.062, 0.29, 0.02, 0.03, 0, 0.06, 5, { ...fur, c: '#6d7286' })
  k.tube(
    [
      [0.07, 0.04, -0.05],
      [0.13, 0.06, -0.06],
      [0.14, 0.14, -0.05],
    ],
    0.018,
    6,
    fur,
  )
  eyes(k, 0.036, 0.25, 0.092)
  k.ball(0, 0.226, 0.098, 0.01, { c: '#f0b3bd', n: 6, m: 4, flat: 1 })
}
export function pumpkin(k) {
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * 2 * Math.PI
    k.ball(Math.cos(a) * 0.055, 0.09, Math.sin(a) * 0.055, 0.075, {
      c: i % 2 ? '#f98a2c' : '#ff9a3d',
      ink: '#7a360b',
      n: 7,
      m: 5,
      sy: 1.15,
      w: 0.5,
    })
  }
  k.rod([0, 0.16, 0], [0.02, 0.215, 0.005], 0.016, 6, { c: '#5da244', ink: '#2f4a22', w: 0.5 })
}
export function goat(k) {
  const wool = { c: '#fbf5e9', ink: '#6b5a42', ...small }
  for (const x of [-0.055, 0.055])
    for (const z of [-0.1, 0.07]) {
      k.rod([x, 0.12, z], [x, 0.02, z], 0.02, 6, { ...wool, c: '#efe6d6' })
      k.rod([x, 0.03, z], [x, 0, z], 0.022, 6, { c: '#7a6a5a', flat: 1 })
    }
  k.soft(0, 0.18, -0.01, 0.09, 0.07, 0.15, 0.8, wool)
  k.soft(0, 0.265, 0.16, 0.06, 0.06, 0.065, 0.85, wool)
  k.soft(0, 0.19, 0.2, 0.014, 0.035, 0.014, 0.9, { ...wool, c: '#efe6d6', flat: 1 })
  for (const s of [-1, 1]) {
    k.tube(
      [
        [s * 0.025, 0.31, 0.15],
        [s * 0.035, 0.36, 0.13],
        [s * 0.045, 0.38, 0.08],
      ],
      0.013,
      5,
      { c: '#c9b48c', flat: 1 },
    )
    k.soft(s * 0.08, 0.28, 0.14, 0.035, 0.012, 0.02, 0.9, { ...wool, c: '#efe6d6', flat: 1 })
  }
  eyes(k, 0.03, 0.28, 0.218, 0.011)
}
export const FOUR = [
  { high: 0.27, make: hen },
  { high: 0.31, make: cat },
  { high: 0.17, make: pumpkin },
  { high: 0.25, make: goat },
]

function trunk(k) {
  k.box(0, 0, 0, 0.44, 0.17, 0.27, { c: '#a5642f', ink: '#4a2114' })
  k.push()
    .move(0.22, 0.17, 0)
    .rz(Math.PI / 2)
  k.cyl(0, 0, 0, 0.135, 0.135, 0.44, 14, { c: '#c98e4e', ink: '#4a2114' })
  k.pop()
  for (const x of [-0.13, 0.13]) {
    k.push()
      .move(x + 0.02, 0.17, 0)
      .rz(Math.PI / 2)
    k.cyl(0, 0, 0, 0.143, 0.143, 0.04, 14, { c: '#fbc23f', ink: '#7d4a0c', w: 0.5 })
    k.pop()
  }
  k.box(0, 0.12, 0.137, 0.07, 0.08, 0.02, { c: '#fbc23f', ink: '#7d4a0c', w: 0.6 })
}
function snowman(k) {
  const snow = { c: '#ffffff', ink: '#5f7f9c', n: 10, m: 6, w: 0.7 }
  k.ball(0, 0.13, 0, 0.15, snow)
  k.ball(0, 0.34, 0, 0.105, snow)
  k.cyl(0, 0.245, 0, 0.09, 0.1, 0.035, 12, { c: '#e4574c', ink: '#6b1624', w: 0.6 })
  k.cyl(0, 0.42, 0, 0.12, 0.12, 0.018, 14, { c: '#3b3a4a', ink: '#1d1c28', w: 0.6 })
  k.cyl(0, 0.435, 0, 0.075, 0.08, 0.11, 14, { c: '#3b3a4a', ink: '#1d1c28', w: 0.6 })
  k.push()
    .move(0, 0.34, 0.1)
    .rx(Math.PI / 2)
  k.cyl(0, 0, 0, 0.018, 0, 0.08, 7, { c: '#f0883a', flat: 1 })
  k.pop()
  for (const s of [-1, 1]) {
    k.rod([s * 0.12, 0.18, 0], [s * 0.27, 0.27, 0.02], 0.011, 5, {
      c: '#7a4a24',
      ink: '#3a2118',
      flat: 1,
    })
    k.rod([s * 0.21, 0.235, 0.012], [s * 0.23, 0.3, 0.012], 0.009, 5, { c: '#7a4a24', flat: 1 })
  }
  eyes(k, 0.035, 0.37, 0.097, 0.012)
}
function tuba(k) {
  const brass = { c: '#fbc23f', ink: '#7d4a0c', w: 0.7 }
  k.tube(
    [
      [0.02, 0.3, 0],
      [-0.07, 0.34, 0],
      [-0.14, 0.27, 0],
      [-0.14, 0.11, 0],
      [-0.08, 0.05, 0],
      [0.06, 0.05, 0],
      [0.12, 0.12, 0],
      [0.12, 0.32, 0],
    ],
    0.04,
    8,
    brass,
  )
  k.lathe(
    0.12,
    0.3,
    0,
    [
      [0.045, 0],
      [0.06, 0.08],
      [0.12, 0.15],
      [0.16, 0.17],
      [0.12, 0.155],
      [0.05, 0.06],
    ],
    14,
    { ...brass, bands: ['#fbc23f', '#fbc23f', '#fbc23f', '#a86a14', '#7d4a0c'] },
  )
  for (const x of [-0.05, 0, 0.05])
    k.cyl(x - 0.01, 0.09, 0.02, 0.018, 0.018, 0.16, 7, { c: '#ffe08a', ink: '#7d4a0c', w: 0.5 })
}
function cow(k) {
  const hide = { c: '#ffffff', ink: '#4a3a30', n: 10, m: 6, w: 0.7 }
  k.soft(0, 0.12, -0.05, 0.2, 0.13, 0.17, 0.8, {
    ...hide,
    at: (x, y, z) =>
      (x > 0.1 && z > -0.2 && y > -0.2 && x + z < 1.1) || (x < -0.5 && z < 0.1)
        ? '#6a4a3a'
        : '#ffffff',
  })
  k.soft(-0.09, 0.2, 0.14, 0.085, 0.085, 0.07, 0.85, hide)
  k.soft(-0.09, 0.155, 0.195, 0.06, 0.04, 0.03, 0.85, { ...hide, c: '#f5b9b0' })
  for (const s of [-1, 1]) {
    k.soft(-0.09 + s * 0.1, 0.24, 0.13, 0.035, 0.015, 0.022, 0.9, { ...hide, c: '#6a4a3a', w: 0.5 })
    k.cyl(-0.09 + s * 0.045, 0.27, 0.13, 0.014, 0.003, 0.05, 6, {
      c: '#e0cda6',
      ink: '#6b5a42',
      flat: 1,
    })
    // asleep
    k.path(
      [
        [-0.09 + s * 0.04 - 0.016, 0.225, 0.205],
        [-0.09 + s * 0.04, 0.218, 0.209],
        [-0.09 + s * 0.04 + 0.016, 0.225, 0.205],
      ],
      '#2b2230',
      0.5,
    )
  }
}
export const LOADS = [trunk, snowman, tuba, cow]
/** A flower as the pots grow them: a stem, two leaves and a head of its own kind (HG-1406). */
export const HEADS = [
  { c: '#ffffff', eye: '#fbc23f', n: 9 },
  { c: '#ff7a8c', eye: '#ff9fac', n: 5 },
  { c: '#ffd23f', eye: '#8a5a2c', n: 10 },
  { c: '#7f8fe8', eye: '#c9d0ff', n: 5 },
  { c: '#ff8fc0', eye: '#fbc23f', n: 7 },
  { c: '#e4574c', eye: '#a02c2c', n: 6 },
]
export function flower(k, kind, tall = 0.2, r = 0.075) {
  const { c, eye, n } = HEADS[kind]
  if (kind === 4)
    k.soft(0, tall * 0.42, 0, 0.045, tall * 0.45, 0.045, 0.7, {
      c: '#5da244',
      ink: '#2f4a22',
      n: 10,
      m: 7,
      w: 0.6,
    })
  else {
    k.rod([0, 0, 0], [0, tall, 0], 0.011, 5, { c: '#4d9a45', flat: 1 })
    for (const s of [-1, 1])
      k.soft(s * 0.04, tall * 0.35, 0, 0.04, 0.012, 0.02, 0.9, {
        c: '#7cc05a',
        ink: '#2f4a22',
        n: 7,
        m: 4,
        flat: 1,
      })
  }
  // the petals are one flat piece with a wavy rim: two points to a petal's round end and one between each two
  const rim = (r) =>
    Array.from({ length: n * 3 }, (_, i) => {
      const a = ((i - 0.5) / (n * 3)) * 2 * Math.PI,
        out = i % 3 === 2 ? 0.62 : 1
      return [Math.cos(a) * r * out, Math.sin(a) * r * out]
    })
  k.floor(rim(r + 0.007), tall, '#5a3a5a')
  k.floor(rim(r), tall + 0.006, c)
  k.ball(0, tall + 0.018, 0, r * 0.36, { c: eye, ink: '#5a3418', n: 7, m: 4, sy: 0.7, flat: 1 })
}
