// Feed Barn's hay (specs/stalls/w04-feed-barn.md FE-01, FE-03, FE-05): bales in a row, a dinner on its strap, ten in a net, and
// the troughs they lie in. A row starts at x and lies on y.
import { INK, oval, path, word } from '../../town-games/draw.ts'
import { head } from './animals.ts'
import { n, put, type Animal } from './face.ts'

export interface Tint {
  readonly fill: string
  readonly top: string
  readonly twine: string
}
export const HAY: Tint = { fill: '#f8cd4b', top: '#ffeb9c', twine: '#b9741d' }
/** FE-10: a color of its own for each copy, and one for the few that are more. */
export const COPIES: readonly Tint[] = [
  { fill: '#5cc4b4', top: '#a8ebe0', twine: '#1c7a70' },
  { fill: '#8fb7f2', top: '#cfe1ff', twine: '#3867b3' },
  { fill: '#b99be8', top: '#e3d3fb', twine: '#6d4aa8' },
  { fill: '#8fd07a', top: '#cdf0bf', twine: '#417f2f' },
  { fill: '#f2a65c', top: '#ffd7a8', twine: '#a85f1c' },
  { fill: '#74cbe8', top: '#c5ecf8', twine: '#25789a' },
]
export const MORE: Tint = { fill: '#f48fae', top: '#ffd0de', twine: '#b03a63' }

/** Some bales side by side, each `w` by `h`: one drawing for all of them, because there may be sixty. */
export function row(
  x: number,
  y: number,
  w: number,
  h: number,
  count: number,
  tint: Tint = HAY,
): string {
  if (count <= 0) return ''
  let [boxes, tops, twine] = ['', '', '']
  for (let i = 0; i < count; i++) {
    const l = x + i * w
    boxes += `M${n(l)} ${n(y - h)}h${n(w)}v${n(h)}h${n(-w)}Z`
    if (w > 11) tops += `M${n(l + w * 0.2)} ${n(y - h * 0.84)}h${n(w * 0.6)}`
    twine +=
      w > 20
        ? `M${n(l + w * 0.32)} ${n(y - h * 0.7)}V${n(y - h * 0.08)}M${n(l + w * 0.68)} ${n(y - h * 0.7)}V${n(y - h * 0.08)}`
        : `M${n(l + w * 0.5)} ${n(y - h * 0.72)}V${n(y - h * 0.1)}`
  }
  const edge = Math.max(1.8, Math.min(4, w * 0.13))
  return (
    path(boxes, { fill: tint.fill, w: 0 }) +
    (tops ? path(tops, { ink: tint.top, w: Math.max(2.4, h * 0.13) }) : '') +
    path(twine, { ink: tint.twine, w: Math.max(1.3, Math.min(3, w * 0.09)) }) +
    path(boxes, { w: edge })
  )
}
/** A dinner: so many bales on one strap. */
export function strapped(x: number, y: number, w: number, h: number, count: number): string {
  const wide = w * count
  const band = Math.max(5, h * 0.24)
  const strap = `M${n(x + band / 2)} ${n(y - h * 0.42)}h${n(wide - band)}`
  return (
    row(x, y, w, h, count) +
    path(strap, { w: band, ink: INK }) +
    path(strap, { w: band * 0.56, ink: '#4f8fe0' }) +
    path(`M${n(x)} ${n(y - h)}h${n(wide)}v${n(h)}h${n(-wide)}Z`, { w: 4.6 })
  )
}
/** Whose dinner it is: a tag that hangs from its strap, in front of whatever it lies in. */
export function badge(
  x: number,
  y: number,
  w: number,
  h: number,
  count: number,
  who: Animal,
): string {
  const r = Math.max(13, h * 0.44)
  const [bx, by] = [x + (w * count) / 2, y - h * 0.04]
  return oval(bx, by, r, r, { fill: '#fffdf6', w: 3.4 }) + head(who, bx, by, r * 1.66)
}
/** Ten bales in a net. */
export function netted(x: number, y: number, w: number, h: number): string {
  const wide = w * 10
  // A loose mesh, one knot to a bale, so that they can still be counted.
  let mesh = ''
  for (let i = 0; i < 10; i++) {
    const l = x + i * w
    mesh += `M${n(l)} ${n(y - h)}L${n(l + w)} ${n(y)}M${n(l + w)} ${n(y - h)}L${n(l)} ${n(y)}`
  }
  return (
    row(x, y, w, h, 10) +
    path(mesh, { ink: '#2c8a74', w: Math.max(1.3, Math.min(3, w * 0.09)) }) +
    path(`M${n(x)} ${n(y - h)}h${n(wide)}v${n(h)}h${n(-wide)}Z`, { w: 5.4, ink: '#164f42' })
  )
}
/** How many are in a net: a tag like a dinner's (`badge`), its letters `least` big or more. */
export function ten(x: number, y: number, w: number, h: number, least: number): string {
  const r = Math.max(least / 1.26, h * 0.44)
  const [bx, by] = [x + w * 5, y - h * 0.04]
  return (
    oval(bx, by, r * 1.12, r, { fill: '#fffdf6', ink: '#164f42', w: 3.6 }) +
    word(bx, by + r * 0.46, r * 1.26, '10', '#164f42')
  )
}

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
/** Its front, its legs, and its two ends, which show how far it goes (FE-04). */
export function troughFront(x: number, y: number, w: number, h: number): string {
  const post = (l: number): string =>
    path(`M${n(l)} ${n(y - h * 0.86)}q5 -5 10 0V${n(y + BOARD)}h-10Z`, { fill: '#e0a05c', w: 4 })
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
