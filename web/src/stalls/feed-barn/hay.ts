// Feed Barn's hay (specs/stalls/w04-feed-barn.md FE-01, FE-03, FE-05): bales in a row, bundles tied up with a string, ten in a
// net, and the troughs they lie in. A row starts at x and lies on y.
import { path } from '../../town-games/draw.ts'
import { n, put } from './face.ts'

export interface Tint {
  readonly fill: string
  readonly top: string
  readonly twine: string
  /** The two strings round each bale. */
  readonly string: string
}
export const HAY: Tint = { fill: '#f8cd4b', top: '#ffeb9c', twine: '#b9741d', string: '#c2452d' }
/** FE-10: a color of its own for each copy, and one for the few that are more. */
export const COPIES: readonly Tint[] = [
  { fill: '#5cc4b4', top: '#a8ebe0', twine: '#1c7a70', string: '#1c7a70' },
  { fill: '#8fb7f2', top: '#cfe1ff', twine: '#3867b3', string: '#3867b3' },
  { fill: '#b99be8', top: '#e3d3fb', twine: '#6d4aa8', string: '#6d4aa8' },
  { fill: '#8fd07a', top: '#cdf0bf', twine: '#417f2f', string: '#417f2f' },
  { fill: '#f2a65c', top: '#ffd7a8', twine: '#a85f1c', string: '#a85f1c' },
  { fill: '#74cbe8', top: '#c5ecf8', twine: '#25789a', string: '#25789a' },
]
export const MORE: Tint = { fill: '#f48fae', top: '#ffd0de', twine: '#b03a63', string: '#b03a63' }

/**
 * Some bales side by side, each `w` by `h`: one drawing for all of them, because there may be a hundred on the screen. Each has
 * soft corners, a top that its two strings pull in, and straw that sticks out of it; the notch between two of them is what makes
 * them easy to count when they are small.
 */
export function row(
  x: number,
  y: number,
  w: number,
  h: number,
  count: number,
  tint: Tint = HAY,
): string {
  if (count <= 0) return ''
  const wide = w > 19
  let [bales, light, dark, twine, ends] = ['', '', '', '', '']
  const [r, up] = [Math.min(w, h) * 0.2, h * 0.055]
  const strings = w > 14 ? [0.3, 0.7] : [0.5]
  const at = (i: number) => (kx: number, ky: number) => `${n(x + (i + kx) * w)} ${n(y - h * ky)}`
  for (let i = 0; i < count; i++) {
    const to = at(i)
    const [l, t] = [x + i * w, y - h]
    // Its top: up between the strings and in where they are.
    let top = ''
    let from = r / w
    for (const k of [...strings, 1 - r / w]) {
      const end = k === 1 - r / w ? t : t + up
      top += `Q${n(l + ((from + k) / 2) * w)} ${n(t - up)} ${n(l + k * w)} ${n(end)}`
      from = k
    }
    bales +=
      `M${n(l + r)} ${n(t)}${top}Q${n(l + w)} ${n(t)} ${n(l + w)} ${n(t + r)}V${n(y - r)}` +
      `Q${n(l + w)} ${n(y)} ${n(l + w - r)} ${n(y)}H${n(l + r)}Q${n(l)} ${n(y)} ${n(l)} ${n(y - r)}V${n(t + r)}Q${n(l)} ${n(t)} ${n(l + r)} ${n(t)}Z`
    for (const k of strings) twine += `M${to(k, 0.93)}V${n(y - h * 0.03)}`
    // Straw, longer on some than on others.
    const j = (i * 7) % 3
    const stalk = (kx: number, lean: number, high: number): void => {
      ends += `M${to(kx, 0.86)}L${to(kx + lean, high)}`
    }
    stalk(0.2, -0.16 + j * 0.05, 1.16)
    if (w > 11) stalk(0.56, 0.16 - j * 0.15, 1.2)
    if (wide) {
      stalk(0.27, 0.04, 1.23)
      stalk(0.5, -0.12 + j * 0.03, 1.13)
      stalk(0.78, 0.17 - j * 0.04, 1.19)
    }
    if (wide) {
      light += `M${to(0.1, 0.78)}L${to(0.22, 0.83)}M${to(0.37, 0.74)}L${to(0.62, 0.82)}M${to(0.39, 0.36)}L${to(0.6, 0.31)}M${to(0.77, 0.56)}L${to(0.91, 0.62)}`
      dark += `M${to(0.1, 0.5)}L${to(0.23, 0.44)}M${to(0.4, 0.55)}L${to(0.63, 0.58)}M${to(0.38, 0.15)}L${to(0.58, 0.19)}M${to(0.78, 0.27)}L${to(0.91, 0.2)}M${to(0.11, 0.2)}L${to(0.21, 0.26)}`
    } else if (w > 11)
      light += `M${to(0.42, 0.72)}L${to(0.6, 0.78)}M${to(0.42, 0.34)}L${to(0.6, 0.3)}`
  }
  // At both ends of the row it sticks out to the side.
  if (wide) {
    const [z, u] = [x + count * w - 4, h / 40]
    for (const [ky, dx, dy] of [
      [0.7, 11, -4],
      [0.6, 9, 1],
      [0.26, 11, 3],
    ] as const)
      ends += `M${n(x + 4)} ${n(y - h * ky)}l${n(-dx * u)} ${n(dy * u)}M${n(z)} ${n(y - h * (ky + 0.08))}l${n(dx * u)} ${n(dy * u)}`
  }
  const edge = Math.max(1.8, Math.min(4, w * 0.11))
  const straw = Math.max(1.3, Math.min(2.8, w * 0.07))
  return (
    path(ends, {
      ink: tint.twine === HAY.twine ? '#7a4a10' : tint.twine,
      w: straw + Math.max(1.6, edge * 0.8),
    }) +
    path(ends, { ink: tint.top, w: straw }) +
    path(bales, { fill: tint.fill, w: edge }) +
    (light ? path(light, { ink: tint.top, w: Math.max(2, w * 0.075) }) : '') +
    (dark
      ? path(dark, { ink: tint.twine, w: Math.max(1.6, w * 0.05), more: 'opacity="0.55"' })
      : '') +
    path(twine, { ink: tint.string, w: Math.max(1.5, Math.min(3.6, w * 0.1)) })
  )
}
/** FE-03: a string of its own for each size of bundle, and the net's. */
export const STRING: Readonly<Record<number, string>> = {
  1: '#e0408c',
  2: '#2f86e0',
  3: '#8748cf',
  4: '#e2481f',
  5: '#2f9a48',
  10: '#1f7f6c',
}
export const stringOf = (count: number): string => STRING[count] ?? HAY.string
/** The string round some bales side by side: it goes from end to end, and shows where they end at any size. */
export function string(x: number, y: number, wide: number, h: number, count: number): string {
  const w = Math.max(3, h * 0.13)
  const line = `M${n(x + w)} ${n(y - h * 0.5)}h${n(wide - 2 * w)}`
  return path(line, { w: w + Math.max(3, w * 0.8) }) + path(line, { w, ink: stringOf(count) })
}
/** A bundle as it lies in a trough: all of it in one row, inside a line of its own. */
export function tied(x: number, y: number, w: number, h: number, count: number): string {
  const wide = w * count
  return (
    row(x, y, w, h, count, { ...HAY, string: stringOf(count) }) +
    string(x, y, wide, h, count) +
    path(pen(x, y, wide, h), { w: Math.max(2.6, Math.min(4.6, w * 0.3)) })
  )
}
/** A line round some bales that belong together: as soft as they are. */
const pen = (x: number, y: number, wide: number, h: number): string => {
  const r = h * 0.2
  return `M${n(x + r)} ${n(y - h)}h${n(wide - 2 * r)}q${n(r)} 0 ${n(r)} ${n(r)}v${n(h - 2 * r)}q0 ${n(r)} ${n(-r)} ${n(r)}h${n(2 * r - wide)}q${n(-r)} 0 ${n(-r)} ${n(-r)}v${n(2 * r - h)}q0 ${n(-r)} ${n(r)} ${n(-r)}Z`
}
/** The net over ten bales, side by side or in two rows: looser than they are wide, and round, so that each is still seen. */
export function net(x: number, y: number, wide: number, high: number, layers = 1): string {
  let mesh = ''
  const [cell, h] = [wide / 5, high / layers]
  for (let j = 0; j < layers; j++)
    for (let i = 0; i < 5; i++) {
      const [l, f] = [x + i * cell, y - j * h]
      mesh += `M${n(l)} ${n(f - h * 0.94)}Q${n(l + cell / 2)} ${n(f + h * 0.06)} ${n(l + cell)} ${n(f - h * 0.94)}`
      mesh += `M${n(l)} ${n(f - h * 0.06)}Q${n(l + cell / 2)} ${n(f - h * 1.06)} ${n(l + cell)} ${n(f - h * 0.06)}`
    }
  return (
    path(mesh, { ink: '#2c8a74', w: Math.max(1.5, Math.min(3.4, cell * 0.05)) }) +
    path(pen(x, y, wide, high), { w: 4.6, ink: '#164f42' })
  )
}
/** Ten bales in a net, as they lie in a trough. */
export const netted = (x: number, y: number, w: number, h: number): string =>
  row(x, y, w, h, 10) + net(x, y, w * 10, h)

/** How deep a trough's front board is, and how far its legs go under it. */
export const BOARD = 13
export const LEGS = 7
/** What is behind the hay in a trough `w` long. */
export function troughBack(x: number, y: number, w: number, h: number): string {
  const top = y - h * 0.6
  return path(`M${n(x - 6)} ${n(top)}h${n(w + 12)}V${n(y + 4)}h${n(-w - 12)}Z`, {
    fill: '#6b3f26',
    w: 4,
  })
}
/**
 * Its front, its legs, and its two ends, which show how far it goes (FE-04). `ten` is how long ten bales are, where the hay comes
 * in tens: a notch after each (FE-01).
 */
export function troughFront(x: number, y: number, w: number, h: number, ten = 0): string {
  const post = (l: number): string =>
    path(`M${n(l)} ${n(y - h * 0.86)}q5 -5 10 0V${n(y + BOARD)}h-10Z`, { fill: '#e0a05c', w: 4 })
  let notches = ''
  if (ten > 0) for (let at = ten; at < w - 4; at += ten) notches += `M${n(x + at)} ${n(y)}v${BOARD}`
  let grain = ''
  for (let i = 0; i * 90 + 90 < w; i++)
    grain += `M${n(x + 20 + i * 90)} ${n(y + 8)}h${n(34 + (i % 3) * 9)}`
  return (
    path(
      [0.06, 0.5, 0.94]
        .map((k) => `M${n(x + w * k - 7)} ${n(y + 8)}h14v${n(BOARD + LEGS - 8)}h-14Z`)
        .join(''),
      { fill: '#8a5426', w: 3.6 },
    ) +
    path(`M${n(x - 8)} ${n(y)}h${n(w + 16)}v${BOARD}h${n(-w - 16)}Z`, { fill: '#c98546', w: 4 }) +
    path(grain, { ink: '#a8682f', w: 2.6 }) +
    (notches ? path(notches, { w: 4 }) : '') +
    post(x - 12) +
    post(x + w + 2)
  )
}

/** Loose straw round a point. */
export const wisps = (
  x: number,
  y: number,
  r: number,
  count = 7,
  seed = 0,
  high = r * 0.36,
): string => {
  let d = ''
  for (let i = 0; i < count; i++) {
    const a = seed + i * 2.4
    const [px, py] = [
      x + Math.cos(a) * r * (0.4 + ((i * 37) % 10) / 16),
      y + Math.sin(a * 1.7) * high,
    ]
    d += `M${n(px)} ${n(py)}l${n(Math.cos(a * 3) * 9)} ${n(-4 - ((i * 13) % 5))}`
  }
  return path(d, { ink: '#a8701c', w: 5 }) + path(d, { ink: '#ffdc6b', w: 2.6 })
}

/** All the hay that was too much, on whoever got it: only the ears look out. 0, 0 as an animal has it (small.ts). */
export function heap(k = 1): string {
  const top = -108
  return put(
    2,
    0,
    path(
      `M-68 7Q-68 -2 -62 -8Q-66 -30 -50 -44Q-50 -72 -32 -80Q-26 ${n(top)} 0 ${n(top - 2)}Q30 ${n(top)} 36 -80Q56 -70 54 -42Q70 -26 66 -6Q72 0 70 7Q36 13 0 10T-68 7Z`,
      { fill: HAY.fill },
    ) +
      path(
        'M-52 -4l20 -10M-40 -42l18 8M-16 -76l16 -10M14 -56l20 6M28 -20l22 -8M-26 2l24 -8M8 -4l18 6M-10 -34l16 -4M44 2l14 -8',
        { ink: HAY.twine, w: 3.6 },
      ) +
      path('M-34 -60l14 -8M6 -90l12 4M34 -52l8 6M-6 -10l12 -6M-52 -18l10 -6', {
        ink: HAY.top,
        w: 5,
      }) +
      // Two that kept their shape.
      put(-36, 1, row(0, 0, 32, 28, 1), ' rotate(-12)') +
      put(26, -44, row(0, 0, 30, 26, 1), ' rotate(16)') +
      path('M-60 -8l-14 -6M-46 -46l-12 -10M34 -82l12 -10M54 -44l14 -6M66 -4l14 -4', { w: 5.4 }) +
      path('M-60 -8l-14 -6M-46 -46l-12 -10M34 -82l12 -10M54 -44l14 -6M66 -4l14 -4', {
        ink: '#ffdc6b',
        w: 2.6,
      }),
    ` scale(1 ${k.toFixed(3)})`,
  )
}
