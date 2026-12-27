// The harbor round Grace's line of ships (specs/stalls/w04-harbor-board.md HB-01, §3): the water and the way out past the
// lighthouse, the paint, and who turns up when a ship runs aground, or when it all goes well.
import { box, INK, line, oval, path } from '../../town-games/draw.ts'
import type { View } from '../../town-games/stage.ts'
import type { Rect } from '../shop/kind.ts'
import { move, sign } from '../shop/look.ts'

const n = (v: number): string => String(Math.round(v * 10) / 10)
const SEA = '#5db7ea'

/** Little waves along a stretch of water. */
function ripples(l: number, r: number, t: number, b: number, k: number): string {
  let d = ''
  let row = 0
  for (let y = t; y < b; y += 34 * k, row++)
    for (let x = l + (row % 3) * 70 * k; x < r; x += 210 * k)
      d += `M${n(x)} ${n(y)}q${n(9 * k)} ${n(-7 * k)} ${n(18 * k)} 0t${n(18 * k)} 0`
  return path(d, { ink: '#a9defa', w: 3.4 })
}
const cloud = (x: number, y: number, k: number): string =>
  move(
    x,
    y,
    path('M-52 14Q-66 -6 -42 -12Q-34 -34 -8 -26Q14 -44 30 -20Q58 -20 52 2Q52 14 40 14Z', {
      fill: '#fffdf8',
      w: 0,
    }),
    ` scale(${k.toFixed(2)})`,
  )
const gull = (x: number, y: number, k: number): string =>
  move(
    x,
    y,
    path('M-15 -4Q-8 -11 0 0Q8 -11 15 -4', { ink: '#5a6b78', w: 3.6 }),
    ` scale(${k.toFixed(2)})`,
  )
export interface Scene {
  readonly horizon: number
  /** Where the water ends and Grace's quay begins. */
  readonly quay: number
  /** The foot of the lighthouse, and how tall it is. */
  readonly light: { readonly x: number; readonly y: number; readonly h: number }
  readonly sand: Rect
  /** Where a post for the ships' ropes stands, on a quay with room for it. */
  readonly post: { readonly x: number; readonly y: number } | null
}
/** SH-32: everything that stays where it is. */
export function harbor(v: View, { horizon, quay, light, sand, post }: Scene, k: number): string {
  const [l, r] = [v.left - 10, v.right + 10]
  const w = r - l
  const hill = (x: number, wide: number, high: number, fill: string): string =>
    path(`M${n(x)} ${n(horizon)}q${n(wide / 2)} ${n(-high * 2)} ${n(wide)} 0Z`, { fill, w: 0 })
  let joints = ''
  for (let x = Math.floor(l / 96) * 96; x < r; x += 96)
    joints += `M${n(x)} ${n(quay + 22)}V${n(v.bottom + 10)}`
  for (let y = quay + 22 + 74; y < v.bottom; y += 74) joints += `M${n(l)} ${n(y)}H${n(r)}`
  return (
    box(l, v.top - 10, w, horizon - v.top + 12, 0, { fill: '#c5ecfb', w: 0 }) +
    cloud(l + w * 0.64, v.top + (horizon - v.top) * 0.5, k) +
    cloud(l + w * 0.9, v.top + (horizon - v.top) * 0.68, k * 0.8) +
    hill(l - 60, w * 0.42, 34 * k, '#a5d49a') +
    hill(l + w * 0.46, w * 0.36, 26 * k, '#b4dca6') +
    hill(l + w * 0.68, w * 0.44, 40 * k, '#a5d49a') +
    gull(l + w * 0.5, v.top + (horizon - v.top) * 0.74, k) +
    gull(l + w * 0.56, v.top + (horizon - v.top) * 0.66, k * 0.8) +
    // Somebody who left a while ago.
    move(
      l + w * 0.77,
      horizon,
      path('M-15 -7H17L11 3H-9Z', { fill: '#d95b45', ink: '#7d2a20', w: 2.4 }) +
        path('M-1 -9V-38L-14 -12ZM3 -9V-34L15 -12Z', { fill: '#fffdf4', ink: '#8a7a6a', w: 2.2 }),
      ` scale(${k.toFixed(2)})`,
    ) +
    box(l, horizon, w, quay - horizon + 10, 0, { fill: SEA, w: 0 }) +
    path(`M${n(l)} ${n(horizon)}H${n(r)}`, { ink: '#3f93c6', w: 3.5 }) +
    ripples(l, r, horizon + 24 * k, quay - 6, k) +
    lighthouse(light.x, light.y, light.h) +
    sandbank(sand) +
    // The quay's edge, pale stone in big squares like the rest of the port.
    box(l, quay, w, v.bottom - quay + 20, 0, { fill: '#efe2c4', ink: '#8f7a55', w: 0 }) +
    path(joints, { ink: '#dccba4', w: 3.5 }) +
    box(l, quay - 4, w, 26, 0, { fill: '#fbf2dc', ink: '#8f7a55', w: 4 }) +
    spots(l, r, quay, v.bottom) +
    (post ? move(post.x, post.y, bollard) : '')
  )
}
/** An iron post with a coil of rope beside it, standing on y = 0. */
const bollard =
  oval(-14, 0, 118, 17, { fill: 'rgba(90,60,30,.18)', w: 0 }) +
  path('M22 -8L28 -62H66L72 -8Q47 6 22 -8Z', { fill: '#4a5a72', ink: '#1f2a3c', w: 5 }) +
  path('M12 -74Q12 -92 47 -92T82 -74Q82 -60 47 -60T12 -74Z', {
    fill: '#5f7290',
    ink: '#1f2a3c',
    w: 5,
  }) +
  path('M28 -80Q40 -85 54 -84', { ink: '#a9bad2', w: 5 }) +
  path('M25 -34Q47 -24 69 -34M24 -22Q47 -12 70 -22', { ink: '#8a5a24', w: 13 }) +
  path('M25 -34Q47 -24 69 -34M24 -22Q47 -12 70 -22', { ink: '#e2b46c', w: 8 }) +
  path('M26 -20Q4 -8 -14 -14', { ink: '#8a5a24', w: 13 }) +
  path('M26 -20Q4 -8 -14 -14', { ink: '#e2b46c', w: 8 }) +
  [0, 1, 2]
    .map((i) =>
      oval(-58, -10 - i * 13, 52 - i * 5, 15 - i, { fill: '#e2b46c', ink: '#8a5a24', w: 4.5 }),
    )
    .join('') +
  oval(-58, -38, 20, 6, { fill: '#8a5a24', w: 0 })
/** Paint that has dripped on the stones over the years. */
function spots(l: number, r: number, t: number, b: number): string {
  let s = ''
  for (let i = 0; i < 26; i++) {
    const [x, y] = [l + ((i * 197 + 60) % Math.max(1, r - l)), t + 36 + ((i * 83) % 230)]
    if (y > b - 6) continue
    const k = 3 + ((i * 5) % 4) * 1.6
    s +=
      oval(x, y, k * 1.5, k, { fill: COLOR[i % 9] ?? INK, w: 0, more: 'opacity=".5"' }) +
      oval(x + k * 2.6, y + k, k * 0.5, k * 0.4, {
        fill: COLOR[i % 9] ?? INK,
        w: 0,
        more: 'opacity=".5"',
      })
  }
  return s
}
/** Red and white, on its rock, `h` tall. */
function lighthouse(x: number, y: number, h: number): string {
  const k = h / 200
  const band = (a: number, b: number): string => {
    const at = (t: number): number => 30 - 11 * t
    return path(
      line([
        [-at(a), -150 * a],
        [at(a), -150 * a],
        [at(b), -150 * b],
        [-at(b), -150 * b],
      ]),
      { fill: '#d95b45', w: 0 },
    )
  }
  return move(
    x,
    y,
    path('M-58 14Q-54 -10 -30 -8Q-6 -20 18 -10Q48 -12 60 14Z', {
      fill: '#a9a29a',
      ink: '#544c48',
      w: 4.5,
    }) +
      path('M-30 -4L-19 -150H19L30 -4Z', { fill: '#fffaf0', w: 0 }) +
      band(0.18, 0.42) +
      band(0.66, 0.9) +
      path('M-30 -4L-19 -150H19L30 -4Z', { ink: '#5a2620', w: 4.5 }) +
      path('M-9 -6V-26q9 -12 18 0V-6Z', { fill: '#7a4522', ink: '#4a2412', w: 3.4 }) +
      box(-15, -180, 30, 30, 3, { fill: '#ffe37a', ink: '#5a2620', w: 4 }) +
      path('M0 -180V-150', { ink: '#5a2620', w: 3 }) +
      box(-26, -154, 52, 9, 4, { fill: '#5a2620', w: 0 }) +
      path('M-21 -178Q0 -206 21 -178Z', { fill: '#d95b45', ink: '#5a2620', w: 4 }),
    ` scale(${k.toFixed(3)})`,
  )
}
/** Where ships don't want to go. */
function sandbank({ x, y, w, h }: Rect): string {
  const at = (t: number): number => x + w * t
  return (
    path(
      `M${n(at(-0.05))} ${n(y + h)}Q${n(at(0.08))} ${n(y + h * 0.1)} ${n(at(0.34))} ${n(y + h * 0.18)}Q${n(at(0.5))} ${n(y - h * 0.16)} ${n(at(0.7))} ${n(y + h * 0.16)}Q${n(at(0.96))} ${n(y + h * 0.12)} ${n(at(1.06))} ${n(y + h)}Z`,
      { fill: '#c9eefc', w: 0 },
    ) +
    path(
      `M${n(at(0))} ${n(y + h)}Q${n(at(0.1))} ${n(y + h * 0.28)} ${n(at(0.34))} ${n(y + h * 0.32)}Q${n(at(0.5))} ${n(y)} ${n(at(0.7))} ${n(y + h * 0.3)}Q${n(at(0.94))} ${n(y + h * 0.3)} ${n(at(1))} ${n(y + h)}Z`,
      { fill: '#f6dfa6', ink: '#b58f4c', w: 4 },
    ) +
    path(
      `M${n(at(0.24))} ${n(y + h * 0.66)}h12M${n(at(0.46))} ${n(y + h * 0.46)}h10M${n(at(0.66))} ${n(y + h * 0.7)}h14M${n(at(0.82))} ${n(y + h * 0.56)}h8`,
      { ink: '#d8b873', w: 4 },
    )
  )
}
/** The sand in front of a ship that lies in it. */
export const dug = (x: number, y: number, w: number, h: number): string =>
  path(
    `M${n(x - w / 2)} ${n(y + h)}Q${n(x - w * 0.4)} ${n(y + h * 0.06)} ${n(x - w * 0.18)} ${n(y + h * 0.2)}Q${n(x)} ${n(y - h * 0.18)} ${n(x + w * 0.2)} ${n(y + h * 0.14)}Q${n(x + w * 0.42)} ${n(y)} ${n(x + w / 2)} ${n(y + h)}Z`,
    { fill: '#f6dfa6', ink: '#b58f4c', w: 4 },
  )
/** HB-01: which way out, and who goes first. Its point is at x, y. */
export function arrowSign(x: number, y: number, w: number, h: number, text: string, size: number) {
  return (
    path(
      line([
        [x, y],
        [x + h * 0.62, y - h * 0.72],
        [x + h * 0.62, y - h / 2],
        [x + w, y - h / 2],
        [x + w, y + h / 2],
        [x + h * 0.62, y + h / 2],
        [x + h * 0.62, y + h * 0.72],
      ]),
      { fill: '#fbc84a', ink: '#6b4306', w: 4.5 },
    ) + sign(x + h * 0.5 + (w - h * 0.5) / 2, y, text, size, '#3a2606')
  )
}

// ── the paint ──
/** Each digit has a color of its own, dark enough to read on a cream square. */
export const COLOR: readonly string[] = [
  '#4c46b8',
  '#d23c2c',
  '#1d8a48',
  '#b9580a',
  '#1467ba',
  '#b0257f',
  '#0c7d88',
  '#7c4a16',
  '#7a2fb4',
  '#5c6a10',
]
const LIGHT = '#e4ebf0'
/** An open can standing on y = 0, w wide, with its digit on it. An empty one waits for its paint to come back. */
export function can(d: number, w: number, full: boolean, lit = false): string {
  const c = COLOR[d] ?? INK
  const k = w / 80
  return (
    `<g transform="scale(${k.toFixed(3)})">` +
    path('M-37 -72C-52 -112 52 -112 37 -72', { ink: '#7d8a94', w: 4.5 }) +
    path('M-40 -74V-8Q-40 6 0 6T40 -8V-74Z', {
      fill: full ? LIGHT : '#d5dbdf',
      ink: lit ? '#1f7ad0' : '#3f4a54',
      w: lit ? 8 : 5,
    }) +
    path('M-40 -56Q0 -42 40 -56V-14Q0 0 -40 -14Z', { fill: full ? c : '#aeb7bd', w: 0 }) +
    oval(0, -31, 23, 21, { fill: full ? '#fffdf4' : '#dfe4e7', w: 0 }) +
    sign(0, -31, String(d), 40, full ? c : '#8b959c') +
    oval(0, -74, 40, 13, { fill: full ? c : '#6b767e', ink: '#3f4a54', w: 5 }) +
    (full
      ? path('M-22 -76Q-6 -83 14 -80', { ink: 'rgba(255,255,255,.55)', w: 5 }) +
        path('M20 -64v13a6 6 0 0 0 12 0v-16Z', { fill: c, w: 0 })
      : path('M-26 -72Q0 -64 26 -72', { ink: c, w: 5 })) +
    '</g>'
  )
}
/** Paint flying off a square as a digit lands on it: `t` from 0 to 1. */
export function splash(d: number, size: number, t: number): string {
  if (t <= 0 || t >= 1) return ''
  let s = ''
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2 + 0.4
    const far = size * (0.45 + 0.75 * t * (0.7 + (i % 3) * 0.25))
    const r = size * (0.13 - 0.03 * (i % 3)) * (1 - t)
    s += oval(Math.cos(a) * far, Math.sin(a) * far * 0.9 + size * 0.5 * t * t, r, r, {
      fill: COLOR[d] ?? INK,
      w: 0,
    })
  }
  return s
}
/** A blob of paint with its digit, on the way from one square to another. */
export const blob = (d: number, size: number): string =>
  path(
    'M-40 -4Q-46 -34 -18 -38Q2 -56 22 -40Q50 -38 42 -6Q52 18 28 32Q12 50 -8 38Q-40 42 -40 -4ZM30 40a7 9 0 1 0 14 0a7 9 0 1 0 -14 0',
    { fill: COLOR[d] ?? INK, w: 0, more: `transform="scale(${(size / 80).toFixed(2)})"` },
  ) + sign(0, 0, String(d), size * 0.72, '#fff')

// ── what a result brings ──
/** A burst where two ships meet. */
export function burst(r: number, t: number): string {
  const spike = Array.from({ length: 20 }, (_, i): [number, number] => {
    const far = (i % 2 ? 0.6 : 1) * r * (0.5 + 0.5 * t)
    const a = (i / 20) * Math.PI * 2
    return [Math.cos(a) * far, Math.sin(a) * far]
  })
  return path(line(spike), { fill: '#ffe37a', ink: '#d0591c', w: 4.5 })
}
/** Steam from a horn, `t` from 0 to 1. */
export const steam = (t: number, k: number): string =>
  t <= 0 || t >= 1
    ? ''
    : [0, 1, 2]
        .map((i) => {
          const at = Math.min(1, Math.max(0, t * 1.5 - i * 0.2))
          return at <= 0 || at >= 1
            ? ''
            : oval(
                at * (14 + i * 9) * k,
                -at * (30 + i * 8) * k,
                (6 + at * 13) * k,
                (6 + at * 12) * k,
                {
                  fill: '#fff',
                  ink: '#9fb4c0',
                  w: 2.6,
                  more: `opacity="${(1 - at * at).toFixed(2)}"`,
                },
              )
        })
        .join('')
/** Its feet on y = 0, looking left: about 90 wide and 100 tall. `flap` lifts its wings. */
export const pelican = (flap: number): string =>
  path('M-6 -4V6M10 -4V6M-14 6H0M4 6H18', { ink: '#e08a24', w: 5 }) +
  path('M44 -40L66 -30L46 -22Z', { fill: '#e9e2da', w: 4 }) +
  path('M-22 -30Q-22 -4 8 -4Q46 -4 50 -34Q26 -48 -2 -46Q-22 -44 -22 -30Z', {
    fill: '#fffdf8',
    w: 4.5,
  }) +
  path('M-20 -32Q-32 -52 -20 -74L-6 -72Q-16 -52 -2 -42Z', { fill: '#fffdf8', w: 4.5 }) +
  path('M-18 -36Q-30 -52 -19 -72L-8 -70Q-17 -52 -5 -40Z', { fill: '#fffdf8', w: 0 }) +
  oval(-14, -78, 15, 14, { fill: '#fffdf8', w: 4.5 }) +
  path('M-26 -80L-74 -70L-26 -70Z', { fill: '#f7b63c', w: 4 }) +
  path('M-70 -69Q-46 -44 -25 -69Z', { fill: '#f2913a', w: 4 }) +
  path('M-20 -83q4 -5 9 0', { w: 3.4 }) +
  path('M-24 -90q-3 -10 6 -10', { w: 3.4 }) +
  (flap > 0.02
    ? path(
        `M0 -40Q14 ${n(-40 - 60 * flap)} 52 ${n(-44 - 54 * flap)}Q50 ${n(-30 - 20 * flap)} 38 -22Z`,
        { fill: '#e9e2da', w: 4.5 },
      )
    : path('M-2 -36Q22 -48 46 -32Q34 -12 14 -16Q-2 -20 -2 -36Z', { fill: '#e9e2da', w: 4.5 }))
/** A crab on y = 0, about 70 wide, pleased with itself. */
export const crab = (t: number): string => {
  const w = Math.sin(t * 26) * 4
  return (
    path(
      `M-20 -8L${n(-32 + w)} 0M-24 -14L${n(-38 - w)} -6M20 -8L${n(32 - w)} 0M24 -14L${n(38 + w)} -6`,
      { w: 4.5 },
    ) +
    path('M-22 -20L-36 -34M22 -20L36 -34', { w: 5 }) +
    path('M-36 -34Q-52 -38 -44 -54L-36 -44L-30 -56Q-20 -42 -36 -34Z', { fill: '#e8583e', w: 4 }) +
    path('M36 -34Q52 -38 44 -54L36 -44L30 -56Q20 -42 36 -34Z', { fill: '#e8583e', w: 4 }) +
    path('M-28 -16Q-26 -36 0 -36T28 -16Q22 -2 0 -2T-28 -16Z', { fill: '#ef6a4c', w: 4.5 }) +
    path('M-9 -34V-44M9 -34V-44', { w: 4 }) +
    oval(-9, -47, 6, 6.5, { fill: '#fff', w: 3 }) +
    oval(9, -47, 6, 6.5, { fill: '#fff', w: 3 }) +
    oval(-9, -46, 2.6, 3, { fill: INK, w: 0 }) +
    oval(9, -46, 2.6, 3, { fill: INK, w: 0 }) +
    path('M-8 -16q8 8 16 0', { w: 3.6 })
  )
}
/** A whale's tail out of the water at y = 0, about 150 wide and 120 tall; `sway` tips it, `up` is how far it is out. */
export const whale = (up: number, sway: number): string =>
  up <= 0
    ? ''
    : `<g transform="rotate(${n(sway)}) scale(1 ${up.toFixed(3)})">` +
      path('M-22 8Q-20 -40 -6 -66H6Q20 -40 22 8Z', { fill: '#4a7ba8', ink: '#1d3a56', w: 5 }) +
      path(
        'M0 -60Q-12 -88 -44 -92Q-72 -94 -82 -114Q-84 -76 -56 -64Q-28 -52 0 -56Q28 -52 56 -64Q84 -76 82 -114Q72 -94 44 -92Q12 -88 0 -60Z',
        { fill: '#4a7ba8', ink: '#1d3a56', w: 5 },
      ) +
      path('M-60 -78Q-34 -68 -12 -66M60 -78Q34 -68 12 -66', { ink: '#7fb0d6', w: 4.5 }) +
      '</g>'
/** What is under the water isn't seen: for a group whose waterline is at y = 0. */
export const AFLOAT = '<clipPath id="afloat"><path d="M-900 -900H900V3H-900Z"/></clipPath>'
/** The waves round something that comes out of the water. */
export const foam = (w: number): string =>
  path(
    `M${n(-w / 2)} 0q${n(w / 12)} -9 ${n(w / 6)} 0t${n(w / 6)} 0t${n(w / 6)} 0t${n(w / 6)} 0t${n(w / 6)} 0t${n(w / 6)} 0`,
    { ink: '#e4f6ff', w: 5 },
  )
/** What Grace calls through. Its small end is at 0, 0, and it points right and a little up. */
export const megaphone = (t: number): string => {
  const waves =
    t > 0 && t < 1
      ? [0, 1, 2]
          .map((i) => {
            const at = Math.min(1, Math.max(0, t * 2.2 - i * 0.3))
            return at <= 0 || at >= 1
              ? ''
              : path(
                  `M${n(96 + at * 40)} ${n(-44 - at * 8)}q${n(22 + at * 8)} 40 0 ${n(80 + at * 16)}`,
                  {
                    ink: '#d0591c',
                    w: 5,
                    more: `opacity="${(1 - at).toFixed(2)}"`,
                  },
                )
          })
          .join('')
      : ''
  return (
    `<g transform="rotate(-16)">` +
    waves +
    path('M26 14L22 40Q34 46 40 38L42 18Z', { fill: '#3a4660', ink: '#141b2c', w: 4 }) +
    path('M0 -9L72 -40V40L0 9Z', { fill: '#d95b45', ink: '#5a1a12', w: 5 }) +
    path('M40 -26L72 -40V40L40 26Z', { fill: '#fffaf0', ink: '#5a1a12', w: 5 }) +
    oval(73, 0, 13, 42, { fill: '#8a2c20', ink: '#5a1a12', w: 5 }) +
    box(-10, -11, 14, 22, 5, { fill: '#3a4660', ink: '#141b2c', w: 4 }) +
    '</g>'
  )
}
/** A green tick (PT-04), r round. */
export const tick = (x: number, y: number, r: number): string =>
  oval(x, y, r, r, { fill: '#2f9e44', ink: '#1a5c28', w: Math.max(2, r * 0.18) }) +
  path(
    `M${n(x - r * 0.45)} ${n(y + r * 0.02)}l${n(r * 0.34)} ${n(r * 0.36)}l${n(r * 0.58)} ${n(-r * 0.7)}`,
    {
      ink: '#fff',
      w: r * 0.28,
    },
  )
