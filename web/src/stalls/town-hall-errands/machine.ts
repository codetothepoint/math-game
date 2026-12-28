// The adding machine on Maryam's desk (specs/stalls/w04-town-hall-errands.md TE-02 to TE-05): two slots with the four signs
// between them, works that turn, a bell, and a strip of paper with every step on it.
import { widthOf } from '../bakery/view/writing.js'
import { box, line, oval, path } from '../../town-games/draw.ts'
import type { Point } from '../../town-games/stage.ts'
import type { Rect } from '../shop/kind.ts'
import { MADE, sign } from '../shop/look.ts'
import { at } from './folk.ts'
import type { Plan } from './plan.ts'
import { OPS, type Line } from './rounds.ts'
import { hole } from './tags.ts'
import { reads, SIGN } from './words.ts'
import { comma } from '../shop/tens.ts'

const n = (v: number): string => String(Math.round(v * 10) / 10)

/** A cog with its middle at 0, 0. */
export function cog(r: number, teeth: number, turn: number, fill: string, ink: string): string {
  const pts: [number, number][] = []
  for (let i = 0; i < teeth; i++)
    for (const [a, k] of [
      [-0.3, 0.84],
      [-0.19, 1.08],
      [0.19, 1.08],
      [0.3, 0.84],
    ] as const) {
      const w = ((i + a) / teeth) * Math.PI * 2
      pts.push([Math.cos(w) * r * k, Math.sin(w) * r * k])
    }
  return (
    `<g transform="rotate(${n(turn)})">` +
    path(line(pts), { fill, ink, w: 3 }) +
    oval(0, 0, r * 0.32, r * 0.32, { fill: '#fff3da', ink, w: 3 }) +
    '</g>'
  )
}
const BODY = '#2f9c93'
const DARK = '#1b6a63'
const EDGE = '#0f3f3b'

/** The machine without what moves on it. */
export function body(p: Plan): string {
  const { machine: m, left, right, equals } = p
  const [r, b] = [m.x + m.w, m.y + m.h]
  const midX = m.x + m.w / 2
  // Where the answer goes: a painted arrow from the slot on the right back to the one on the left, with "=" on its way.
  const [ex, ey] = [equals.x, equals.y]
  const from = right.x + right.w / 2
  const to = left.x + left.w / 2
  const way = `M${n(from)} ${n(right.y + right.h + 6)}V${n(ey - 12)}Q${n(from)} ${n(ey)} ${n(from - 14)} ${n(ey)}H${n(ex + 32)}M${n(ex - 32)} ${n(ey)}H${n(to + 14)}Q${n(to)} ${n(ey)} ${n(to)} ${n(ey - 12)}V${n(left.y + left.h + 13)}`
  const same = `M${n(ex - 13)} ${n(ey - 7.5)}h26M${n(ex - 13)} ${n(ey + 7.5)}h26`
  const tip = `M${n(to - 11)} ${n(left.y + left.h + 22)}L${n(to)} ${n(left.y + left.h + 10)}L${n(to + 11)} ${n(left.y + left.h + 22)}`
  const frame = (s: Rect): string =>
    box(s.x - 9, s.y - 9, s.w + 18, s.h + 18, 22, { fill: '#e8b23c', ink: EDGE, w: 5 }) +
    path(`M${n(s.x + 8)} ${n(s.y - 4)}H${n(s.x + s.w - 8)}`, { ink: '#ffe39a', w: 5 }) +
    box(s.x - 2, s.y - 2, s.w + 4, s.h + 4, 18, { fill: '#174b47', ink: EDGE, w: 4 }) +
    hole({ x: s.x + 9, y: s.y + 9, w: s.w - 18, h: s.h - 18 }, '#7cc4bb', 'none')
  return (
    // Its feet, and its body.
    box(m.x + 22, b - 8, 48, 18, 6, { fill: '#54466e', ink: EDGE, w: 5 }) +
    box(r - 70, b - 8, 48, 18, 6, { fill: '#54466e', ink: EDGE, w: 5 }) +
    path(
      `M${n(m.x)} ${n(b - 14)}V${n(m.y + 34)}Q${n(m.x)} ${n(m.y + 14)} ${n(m.x + 22)} ${n(m.y + 14)}H${n(midX - 96)}Q${n(midX - 70)} ${n(m.y - 22)} ${n(midX)} ${n(m.y - 22)}T${n(midX + 96)} ${n(m.y + 14)}H${n(r - 22)}Q${n(r)} ${n(m.y + 14)} ${n(r)} ${n(m.y + 34)}V${n(b - 14)}Q${n(r)} ${n(b)} ${n(r - 14)} ${n(b)}H${n(m.x + 14)}Q${n(m.x)} ${n(b)} ${n(m.x)} ${n(b - 14)}Z`,
      { fill: BODY, ink: EDGE, w: 6 },
    ) +
    path(
      `M${n(m.x + 24)} ${n(m.y + 23)}H${n(midX - 92)}M${n(midX + 92)} ${n(m.y + 23)}H${n(r - 24)}`,
      {
        ink: '#74cdc2',
        w: 5,
      },
    ) +
    path(way, { ink: DARK, w: 15 }) +
    path(way, { ink: '#7fb6f0', w: 7 }) +
    path(tip, { ink: DARK, w: 15 }) +
    path(tip, { ink: '#7fb6f0', w: 7 }) +
    frame(left) +
    frame(right) +
    // Painted on its plate, as the arrow is: nothing there to press.
    path(same, { ink: DARK, w: 14 }) +
    path(same, { ink: '#7fb6f0', w: 7 })
  )
}
/** The wheel at its side, half of it behind the machine. It turns by itself. */
export const wheel = ({ machine: m }: Plan, turn: number): string =>
  at(m.x + 5, m.y + m.h * 0.52, cog(33, 12, turn * 180, '#aeb4c2', '#4a4f5e'))
/** Its works, seen through a round window at the top, and its bell. `turn` counts half turns of them. */
export function works(p: Plan, turn: number, ring: number): string {
  const { machine: m } = p
  const midX = m.x + m.w / 2
  const y = m.y + 10
  const swing = Math.sin(ring * Math.PI * 6) * 16 * (1 - ring)
  const key = p.keys[0]
  // The works are only as high as there is room for over the keys.
  const room = Math.min(20, ((key?.y ?? 0) - m.y - 2) / 2)
  return (
    at(midX - room * 1.92, y, cog(room, 10, turn * 180, '#e8b23c', EDGE)) +
    at(midX, y, cog(room, 10, -turn * 180 + 18, '#f7f0de', EDGE)) +
    at(midX + room * 1.92, y, cog(room, 10, turn * 180, '#e4573d', EDGE)) +
    // The bell.
    at(
      m.x + m.w - 46,
      m.y + 14,
      `<g transform="rotate(${n(swing)})">` +
        path('M-19 0Q-18 -28 0 -28T19 0Z', { fill: '#ffd23f', ink: EDGE, w: 4.6 }) +
        path('M-10 -8Q-9 -20 -2 -21', { ink: '#fff3b8', w: 4 }) +
        oval(0, -31, 4.4, 4.4, { fill: '#e4573d', ink: EDGE, w: 3.4 }) +
        '</g>',
    )
  )
}
/**
 * The four signs between the slots. `lit`: both slots are full. `press`: which one is going down. `bob`: how far one
 * has come up, from 0 to 1.
 */
export function keys(
  p: Plan,
  lit: boolean,
  press: number | null,
  bob: (i: number) => number = () => 0,
): string {
  return p.keys
    .map((k, i) => {
      const op = OPS[i] ?? '+'
      const down = press === i ? 6 : -7 * bob(i)
      const [mx, my, u] = [k.x + k.w / 2, k.y + k.h / 2 - 2 + down, k.w * 0.2]
      const dot = k.w * 0.075
      const marks = {
        '+': `M${n(mx - u)} ${n(my)}h${n(u * 2)}M${n(mx)} ${n(my - u)}v${n(u * 2)}`,
        '-': `M${n(mx - u)} ${n(my)}h${n(u * 2)}`,
        x: `M${n(mx - u * 0.8)} ${n(my - u * 0.8)}l${n(u * 1.6)} ${n(u * 1.6)}M${n(mx + u * 0.8)} ${n(my - u * 0.8)}l${n(-u * 1.6)} ${n(u * 1.6)}`,
        '/': `M${n(mx - u)} ${n(my)}h${n(u * 2)}`,
      }[op]
      const ink = lit ? '#fff' : '#d8d2c6'
      const mark = (w: number, c: string): string =>
        path(marks, { ink: c, w }) +
        (op === '/'
          ? [-1, 1]
              .map((s) =>
                oval(mx, my + s * u * 0.86, dot + (w > 10 ? 3 : 0), dot + (w > 10 ? 3 : 0), {
                  fill: c,
                  w: 0,
                }),
              )
              .join('')
          : '')
      return (
        (lit
          ? box(k.x - 5, k.y - 5 + Math.min(0, down), k.w + 10, k.h + 12 - Math.min(0, down), 22, {
              fill: '#fff2a8',
              w: 0,
            })
          : '') +
        box(k.x, k.y + 6 + Math.min(0, down), k.w, k.h - 4 - Math.min(0, down), 18, {
          fill: lit ? '#a83a18' : '#7d7468',
          ink: EDGE,
          w: 4.6,
        }) +
        box(k.x, k.y + down, k.w, k.h - 7, 18, {
          fill: lit ? '#f0702e' : '#b3aa9c',
          ink: EDGE,
          w: 4.6,
        }) +
        path(`M${n(k.x + 15)} ${n(k.y + 9 + down)}h${n(k.w - 30)}`, {
          ink: 'rgba(255,255,255,.5)',
          w: 4,
        }) +
        mark(16, lit ? '#8e2f12' : '#8d8475') +
        mark(9, ink)
      )
    })
    .join('')
}
/** How high a line on the paper is, for up to four of them. */
export const rowH = (r: Rect): number => Math.min(64, (r.h - 14) / 4)
export const rowAt = (r: Rect, i: number): Rect => ({
  x: r.x,
  y: r.y + 10 + i * rowH(r),
  w: r.w,
  h: rowH(r),
})
/** The arrow that takes the last step back: its middle, on the paper's edge, and how big it is drawn. */
export function undoAt(r: Rect, i: number): Point & { readonly r: number } {
  const b = rowAt(r, i)
  const w = Math.min(rowH(r) - 8, 42)
  return { x: b.x + b.w - w * 0.12, y: b.y + b.h / 2 - 3, r: (w * 22) / 46 }
}
/** The strip of paper: a line for every step, the player's answers in the player's ink, and an arrow at the last one. */
export function paper(p: Plan, lines: readonly Line[], fresh: number): string {
  const r = p.paper
  const h = r.h * 1
  let torn = `M${n(r.x)} ${n(r.y)}`
  const m = Math.round(r.w / 14)
  for (let i = 0; i < m; i++)
    torn += `l${n(r.w / m / 2)} ${i % 2 ? -5 : -7}l${n(r.w / m / 2)} ${i % 2 ? 5 : 7}`
  const sheet =
    box(r.x + 5, r.y + 5, r.w, h, 3, { fill: 'rgba(60,40,30,.22)', w: 0 }) +
    path(`${torn}V${n(r.y + h)}H${n(r.x)}Z`, { fill: '#fffdf6', ink: '#8a7a66', w: 4 })
  let rules = ''
  for (let i = 1; i <= 4; i++) {
    const y = r.y + 10 + i * rowH(r)
    if (y < r.y + h - 4) rules += `M${n(r.x + 12)} ${n(y - 5)}H${n(r.x + r.w - 12)}`
  }
  const said = lines.map(
    (l) => [`${comma(l.a)} ${SIGN[l.op]} ${comma(l.b)} =`, reads(l.to)] as const,
  )
  const arrowW = Math.min(rowH(r) - 8, 42)
  // Every line as big as the longest can be: the arrow stands on the paper's edge, so that what is left over has its room.
  const size = Math.min(
    33,
    rowH(r) * 0.62,
    ...said.map(
      ([a, z]) => (33 * (r.w - 22 - arrowW * 0.62)) / (widthOf(a + z, 33, 700) + 33 * 0.28),
    ),
  )
  const text = said
    .map(([a, z], i) => {
      const b = rowAt(r, i)
      const last = i === lines.length - 1
      const [wa, wz] = [widthOf(a, size, 700), widthOf(z, size, 700)]
      const y = b.y + b.h / 2 - 3
      const back = undoAt(r, i)
      const arrow = last
        ? at(
            back.x,
            back.y,
            oval(0, 0, 22, 22, { fill: '#ffe07a', ink: '#8a5a08', w: 3.6 }) +
              path('M-10 -5H3Q11 -5 11 2.5T3 10H-4M-4 -11L-10 -5L-4 1', { ink: '#8a5a08', w: 4 }),
            back.r / 22,
          )
        : ''
      return (
        `<g opacity="${(last ? fresh : 1).toFixed(2)}">` +
        sign(b.x + 12 + wa / 2, y, a, size) +
        sign(b.x + 12 + wa + size * 0.28 + wz / 2, y, z, size, MADE) +
        arrow +
        '</g>'
      )
    })
    .join('')
  return sheet + path(rules, { ink: '#dfe6ea', w: 3 }) + text
}
