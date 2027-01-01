// The sea of specs/stalls/w04-lighthouse.md LH-01: water, the fog on it and where that is cleared, the shore with the town and its pier,
// the red buoy, and the gallery of the lighthouse that Hasan stands on.
import { box, oval, path, word } from '../../town-games/draw.ts'
import type { Point, View } from '../../town-games/stage.ts'
import { widthOf } from '../bakery/view/writing.js'
import { CORAL, CREAM } from './boats.ts'
import type { Rect } from '../shop/kind.ts'
import { DIAL, out, SHORE, type Buoy, type Plan, type Side } from './plan.ts'
import { BUOY, PIER } from './words.ts'

const f = (v: number): string => String(Math.round(v * 10) / 10)
const WOOD = { fill: '#d9a566', ink: '#6e3c17' } as const
export const WATER = '#5bb3d8'
/** So many places spread evenly over a box, the same ones every time. */
const spread = (many: number, x: number, y: number, w: number, h: number): [number, number][] =>
  Array.from({ length: many }, (_, i) => [
    x + ((0.37 + i * 0.7548777) % 1) * w,
    y + ((0.11 + i * 0.5698403) % 1) * h,
  ])
const waves = (at: readonly (readonly [number, number])[]): string =>
  path(at.map(([x, y]) => `M${f(x - 14)} ${f(y)}q7 -7 14 0t14 0`).join(''), {
    ink: '#a5dcf1',
    w: 3.6,
  })
/** A bank of fog: flat below, in round puffs above. */
const bank = (x: number, y: number, k: number, fill: string): string =>
  path(
    `M${f(x - 74 * k)} ${f(y)}q${f(-16 * k)} ${f(-4 * k)} ${f(-6 * k)} ${f(-16 * k)}q${f(12 * k)} ${f(-12 * k)} ${f(26 * k)} ${f(-4 * k)}q${f(10 * k)} ${f(-24 * k)} ${f(38 * k)} ${f(-14 * k)}q${f(22 * k)} ${f(-16 * k)} ${f(38 * k)} ${f(6 * k)}q${f(24 * k)} ${f(-10 * k)} ${f(32 * k)} ${f(10 * k)}q${f(8 * k)} ${f(14 * k)} ${f(-8 * k)} ${f(18 * k)}Z`,
    { fill, w: 0 },
  )
/** The sea with its fog, over the whole window: the cards and Hasan stand before it. */
export function room(v: View): string {
  const [l, t, w, h] = [v.left - 10, v.top - 10, v.right - v.left + 20, v.bottom - v.top + 20]
  const many = Math.round((w * h) / 5200)
  return (
    box(l, t, w, h, 0, { fill: '#a3bccb', w: 0 }) +
    waves(spread(Math.round(many / 3), l, t + 60, w, h - 60)) +
    spread(many, l, t + 50, w, h - 30)
      .toSorted((a, b) => a[1] - b[1])
      .map(([x, y], i) =>
        bank(x, y, 0.8 + (i % 3) * 0.22, ['#bccdd7', '#cad8e0', '#d6e1e7'][i % 3] ?? ''),
      )
      .join('')
  )
}
/** No fog anywhere (§3). */
export const clearSea = (q: Plan): string => {
  const v = q.view
  return (
    box(v.left - 10, v.top, v.right - v.left + 20, v.bottom - v.top + 10, 0, {
      fill: WATER,
      w: 0,
    }) +
    waves(
      spread(
        Math.round((q.sea.w * q.sea.h) / 6800),
        v.left,
        SHORE + 20,
        v.right - v.left,
        v.bottom - SHORE,
      ),
    )
  )
}
const pie = (q: Plan, a: number, b: number): string => {
  const far = Math.hypot(q.w, q.h) + 80
  const [p, m, n] = [out(q, far, a), out(q, far * 1.1, (a + b) / 2), out(q, far, b)]
  return `M${f(q.x)} ${f(q.y)}L${f(p.x)} ${f(p.y)}L${f(m.x)} ${f(m.y)}L${f(n.x)} ${f(n.y)}Z`
}
/** LH-07: the fog is gone where the beam was. */
export function cleared(q: Plan, place: number, beam: number): string {
  const r0 = q.ring + 8
  const many = beam > 30 ? 16 : 10
  const spots = Array.from({ length: many }, (_, i): [number, number] => {
    const p = out(q, r0 + 12 + i * 29, place + (((i * 0.618 + 0.3) % 1) - 0.5) * beam * 0.68)
    return [p.x, p.y]
  })
  return `${path(pie(q, place - beam / 2, place + beam / 2), { fill: WATER, ink: '#eef4f7', w: 7 })}${waves(spots)}`
}
/** LH-02: a hole in the clip: what is behind the card, and beside it at the window's edge, gets no light. */
export const clips = (q: Plan): string => {
  const { view: v, card, shape } = q
  const from = `M${f(v.left - 20)} ${f(v.top - 20)}H${f(v.right + 20)}V${f(v.bottom + 20)}H${f(v.left - 20)}Z`
  const hole =
    shape === 'wide'
      ? `M${f(card.x + 12)} ${f(card.y + 10)}H${f(v.right + 20)}V${f(v.bottom + 20)}H${f(card.x + 12)}Z`
      : ''
  const sea = `M${f(v.left - 20)} ${f(SHORE + 4)}H${f(v.right + 20)}V${f(v.bottom + 20)}H${f(v.left - 20)}Z`
  return `<defs><clipPath id="lit"><path clip-rule="evenodd" d="${from}${hole}"/></clipPath><clipPath id="beam"><path clip-rule="evenodd" d="${sea}${hole}"/></clipPath></defs>`
}
/** LH-02: the beam, over the fog, or over water. `flash`: how bright it is beyond that, from 0 to 1. */
export const beamOf = (q: Plan, place: number, beam: number, flash = 0, clear = false): string =>
  path(pie(q, place - beam / 2, place + beam / 2), {
    fill:
      flash > 0.02
        ? `rgba(255,250,205,${f(0.4 + flash * 0.6)})`
        : clear
          ? 'rgba(255,246,190,.34)'
          : 'rgba(255,224,110,.55)',
    ink: '#d99a12',
    w: 3,
  })

const house = (x: number, y: number, roof: string, k = 1): string =>
  `<g transform="translate(${f(x)} ${f(y)}) scale(${f(k)})">${
    box(-13, -19, 26, 19, 1.5, { fill: '#fffaf0', w: 2.4 }) +
    path('M-17 -18L0 -32L17 -18Z', { fill: roof, w: 2.4 }) +
    box(-8, -14, 6, 6, 1, { fill: '#8fd0ea', w: 1.7 }) +
    box(3, -12, 7, 12, 1, { fill: '#a8672f', w: 1.7 })
  }</g>`
const tree = (x: number, y: number): string =>
  path(`M${f(x)} ${f(y)}v-9`, { ink: '#6e3c17', w: 4 }) +
  oval(x, y - 17, 9, 11, { fill: '#62b34c', ink: '#2d6a2a', w: 2.4 })
/** Half as wide as the pier. */
export const pierHalf = (u: number): number => 20 + 3 * Math.min(u, 2)
/** LH-01: the shore along the top, and the pier down to the dial. */
export function shore(q: Plan): string {
  const { view: v, x, y, u } = q
  const [l, r, t] = [v.left - 10, v.right + 10, v.top - 10]
  const edge = (dy: number): string => {
    let d = `M${f(l)} ${f(t)}V${f(SHORE - 12 + dy)}`
    for (let a = l, i = 0; a < r; a += 46, i++) d += `q23 ${i % 2 ? 8 : -5} 46 0`
    return `${d}V${f(t)}Z`
  }
  const roofs = [CORAL, '#4f86c6', '#fbc231', '#2f9c93', '#8d63c9']
  let town = ''
  let i = 0
  for (let a = l + 34; a < r; a += 43, i++) {
    const foot = 38 + (i % 2) * 5
    town += i % 4 === 3 ? tree(a, foot + 2) : house(a, foot, roofs[i % 5] ?? CORAL, 0.92)
  }
  const wide = pierHalf(u)
  const end = y - DIAL.rim * u + 6
  let boards = ''
  for (let b = SHORE - 14; b < end - 4; b += 11) boards += `M${f(x - wide)} ${f(b)}h${f(wide * 2)}`
  const posts = [SHORE + 8, end - 12]
    .flatMap((b) =>
      [-1, 1].map((s) => oval(x + s * wide, b, 5, 5, { fill: '#8a5426', ink: '#4a2810', w: 2.2 })),
    )
    .join('')
  return (
    path(edge(9), { fill: '#eefaff', w: 0 }) +
    path(edge(5), { fill: '#f6dfa8', ink: '#b98d45', w: 2.4 }) +
    path(edge(-7), { fill: '#9ad874', ink: '#5d9a3e', w: 2.4 }) +
    town +
    box(x - wide, SHORE - 24, wide * 2, end - SHORE + 24, 3, { ...WOOD, w: 3 }) +
    path(boards, { ink: '#a8703a', w: 2.2 }) +
    posts
  )
}
/** LH-01: a sign, with a point on one of its sides at what it names. */
function board(
  r: Rect,
  rows: readonly string[],
  most: number,
  side: Side,
  to: Point,
  ink: string,
): string {
  const size = Math.min(most, ...rows.map((t) => (most * (r.w - 14)) / widthOf(t, most, 700)))
  const flat = side === 'left' || side === 'right'
  // Where on that side the point is, and how far out.
  const on = flat
    ? Math.max(r.y + 11, Math.min(r.y + r.h - 11, to.y))
    : Math.max(r.x + 13, Math.min(r.x + r.w - 13, to.x))
  const edge = { left: r.x, right: r.x + r.w, top: r.y, bottom: r.y + r.h }[side]
  const [a, b] = [on - 7, on + 7]
  const into = edge + (side === 'left' || side === 'top' ? 3 : -3)
  const tip = flat
    ? `M${f(into)} ${f(a)}L${f(to.x)} ${f(to.y)}L${f(into)} ${f(b)}`
    : `M${f(a)} ${f(into)}L${f(to.x)} ${f(to.y)}L${f(b)} ${f(into)}`
  const line = { ink, w: 2.8 }
  return (
    box(r.x, r.y, r.w, r.h, 5, { fill: CREAM, ...line }) +
    path(tip, { fill: CREAM, ...line }) +
    rows
      .map((t, i) =>
        word(
          r.x + r.w / 2,
          r.y + r.h / 2 + size * (0.36 + (i - (rows.length - 1) / 2) * 1.14),
          size,
          t,
        ),
      )
      .join('')
  )
}
const lettersOn = (h: number): number => (h < 24 ? 11 : 15)
/** LH-19: where the point of the buoy's sign ends. */
const buoyEdge = ({ box: b, at, side }: Buoy): Point =>
  ({
    left: { x: b.x + b.w + 1, y: at.y },
    right: { x: b.x - 1, y: at.y },
    top: { x: at.x, y: b.y + b.h + 2 },
    bottom: { x: at.x, y: b.y - 1 },
  })[side]
export function signs(q: Plan, buoy: Buoy | null): string {
  const { pier, pierAt, x, u } = q
  let s = ''
  if (pier) {
    const way = pierAt === 'left' ? 1 : -1
    const [edge, mid] = [pierAt === 'left' ? pier.x + pier.w : pier.x, pier.y + pier.h / 2]
    const to = x - way * (pierHalf(u) - 2)
    // From the sign to what it names.
    const line = `M${f(edge + way * 7)} ${f(mid)}H${f(to)}`
    if (way * (to - edge) > 14)
      s += path(line, { ink: '#6e3c17', w: 7 }) + path(line, { ink: '#d9a566', w: 3 })
    s += board(
      pier,
      [buoy ? PIER.other : PIER.start],
      lettersOn(pier.h),
      pierAt === 'left' ? 'right' : 'left',
      { x: edge + way * Math.max(2, Math.min(9, way * (to - edge))), y: mid },
      '#6e3c17',
    )
  }
  if (buoy) {
    s += redBuoy(buoy.at.x, buoy.at.y + 12 * buoy.k, buoy.k)
    if (buoy.sign)
      s += board(
        buoy.sign,
        BUOY,
        lettersOn(buoy.sign.h / 1.6),
        buoy.side,
        buoyEdge(buoy),
        '#a8281c',
      )
  }
  return s
}
const redBuoy = (x: number, y: number, k: number): string =>
  `<g transform="translate(${f(x)} ${f(y)}) scale(${k.toFixed(2)})">${
    path('M-9 -4L-4 -25H4L9 -4Z', { fill: '#e03a2c', w: 2.4 }) +
    path('M-6.6 -14H6.6', { ink: '#fff', w: 4.4 }) +
    oval(0, -28, 3.6, 3.6, { fill: '#fbc231', w: 2.2 }) +
    path('M-14 -5H14L10 4H-10Z', { fill: '#e03a2c', w: 2.4 }) +
    path('M-17 5q4 -4 8.5 0t8.5 0t8.5 0t8.5 0', { ink: '#eefaff', w: 3 })
  }</g>`
/** §5: where Hasan stands: a round gallery with a brass rail in a wide window, and its whole front in the others. */
export function gallery(q: Plan): string {
  const { view: v, stand, shape, sea } = q
  const [l, b] = [v.left - 10, v.bottom + 10]
  const rail = (x0: number, x1: number, y: number, high: number): string => {
    let posts = ''
    const many = Math.max(2, Math.round((x1 - x0) / 34))
    for (let i = 0; i <= many; i++)
      posts += `M${f(x0 + ((x1 - x0) * i) / many)} ${f(y)}v${f(-high)}`
    const bars = `M${f(x0)} ${f(y - high)}H${f(x1)}M${f(x0)} ${f(y - high / 2)}H${f(x1)}`
    return (
      path(posts + bars, { ink: '#5a3a06', w: 7 }) +
      path(posts + bars, { ink: '#f2bd35', w: 3.2 }) +
      oval(x1, y - high, 5, 5, { fill: '#ffe27a', ink: '#5a3a06', w: 2.4 })
    )
  }
  if (shape === 'wide') {
    const { x, y } = stand
    return (
      rail(l, x - 8, y, 46) +
      path(
        `M${f(l)} ${f(y)}H${f(x - 4)}Q${f(x + 6)} ${f(y)} ${f(x + 4)} ${f(y + 9)}L${f(x - 10)} ${f(b)}H${f(l)}Z`,
        { fill: CREAM, w: 3.2 },
      ) +
      path(`M${f(l)} ${f(y + 15)}H${f(x - 2)}`, { ink: CORAL, w: 7 })
    )
  }
  const y = sea.y + sea.h + 4
  return (
    box(l, y, v.right - v.left + 20, b - y, 0, { fill: '#f7ead0', w: 3.2 }) +
    path(`M${f(l)} ${f(b - 20)}H${f(v.right + 10)}`, { ink: CORAL, w: 22 })
  )
}
