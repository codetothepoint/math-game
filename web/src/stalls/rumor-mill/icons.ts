// The Rumor Mill's pictures (specs/stalls/w09-rumor-mill.md RM-01, RM-02, RM-22, RM-27): one for each event, the press, the phone
// that people pass a post on from, and the crowd of a way that nobody has named. As SVG text, round their own middles.
import type { What } from './rounds.ts'
import { INK } from '../shop/world-09.ts'
import { box, dot, f, path, put, see } from '../shop/pen.ts'

const thin = (d: string, w = 1.6, ink: string = INK): string => path(d, { ink, w })
const RED = '#d23b2f'
const BLUE = '#3b6aa6'

/** Each about 26 across. */
const ICON: Readonly<Record<What, string>> = {
  'bake sale':
    path('M-11 0H11L8 12H-8z', { fill: '#8c5a34', ink: INK, w: 1.6 }) +
    thin('M-4 2l1 8M4 2l-1 8', 1.2, '#5b371d') +
    path('M-13 1Q-13 -9 -5 -8Q0 -16 6 -8Q14 -8 13 1z', { fill: '#fbeecb', ink: INK, w: 1.6 }) +
    dot(0, -12, 2.6, { fill: RED, ink: INK, w: 1.2 }),
  'movie night':
    box(-13, -3, 26, 15, 1.5, { fill: INK, ink: INK, w: 1.6 }) +
    thin('M-9 3h11M-9 7.5h7', 1.5, '#cfc6dd') +
    path('M-13 -4L11.5 -11.5L13 -7L-11.5 0.5z', { fill: '#fff', ink: INK, w: 1.6 }) +
    thin('M-7 -5l3 -3.2M0 -7.2l3 -3.2M7 -9.3l2.6 -2.8', 2.4),
  'big game':
    dot(0, 0, 11.5, { fill: '#e08a4a', ink: INK, w: 1.8 }) +
    thin('M-11.5 0H11.5M0 -11.5V11.5M-8 -8Q-2 0 -8 8M8 -8Q2 0 8 8', 1.5),
  'town fair': (() => {
    let s = path('M0 -1L-7 13M0 -1L7 13M-9 13H9', { ink: INK, w: 2 })
    s += dot(0, -1, 10, { ink: INK, w: 1.8 })
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3
      const [x, y] = [Math.cos(a) * 10, Math.sin(a) * 10 - 1]
      s += thin(`M0 -1L${f(x)} ${f(y)}`, 1.2)
      s += dot(x, y, 2.9, { fill: [RED, BLUE, '#fff'][i % 3] ?? RED, ink: INK, w: 1 })
    }
    return s
  })(),
  'book swap':
    box(-12, 5, 24, 7, 1.5, { fill: '#3f8a72', ink: INK, w: 1.6 }) +
    box(-10, -2, 22, 7, 1.5, { fill: '#f0b23c', ink: INK, w: 1.6 }) +
    box(-12, -9, 21, 7, 1.5, { fill: '#c4705a', ink: INK, w: 1.6 }) +
    thin('M-7 -8.5v6M7 -1.5v6M-7 5.5v6', 1.5, '#fff6df'),
  dance:
    thin('M0 -13v3', 1.6) +
    dot(0, 1, 10.5, { fill: '#cfe0ea', ink: INK, w: 1.8 }) +
    thin(
      'M-9.5 -3H9.5M-10.5 2H10.5M-8.5 7H8.5M-4 -8.5Q-7 1 -4 10.5M4 -8.5Q7 1 4 10.5',
      1.1,
      '#5d7f95',
    ) +
    path('M-6 -4.5l2.6 -2.6', { ink: '#fff', w: 2.4 }) +
    thin('M11 -12v4M9 -10h4M-12 -9v3M-13.5 -7.5h3', 1.5, '#8a5a12'),
  'open mic':
    path('M3 -1L-8 11.5', { ink: INK, w: 6.4 }) +
    path('M3 -1L-8 11.5', { ink: '#6b7c90', w: 3.4 }) +
    dot(5, -5, 7.2, { fill: '#cfd6df', ink: INK, w: 1.8 }) +
    thin('M0 -7.5L8 -1M2.5 -10.5L11 -3.5M-0.5 -2.5L9 -11M3 0.5L11.5 -7', 1, '#5b6776') +
    path('M-1.2 -1.8L3.8 3', { ink: INK, w: 3 }),
  'bike race':
    [-8, 8]
      .map((x) => dot(x, 5, 6, { fill: '#fff', ink: INK, w: 2 }) + dot(x, 5, 1.2, { fill: INK }))
      .join('') +
    path('M-8 5L-3.5 -4H5L0 5zM-3.5 -4L0 5M8 5L4.5 -7.5H8M-6 -6.5H-1.5', { ink: RED, w: 2.2 }) +
    path('M-6.5 -6.8H-1.5M4.5 -7.5H9', { ink: INK, w: 2.4 }),
  'plant sale':
    path('M0 2V-6', { ink: '#2f6b46', w: 2.4 }) +
    path('M0 -3Q-12 -2 -11 -11Q-1 -12 0 -3zM0 -5Q1 -15 11 -13Q11 -4 0 -5z', {
      fill: '#6cab6a',
      ink: INK,
      w: 1.6,
    }) +
    path('M-8 3H8L6 13H-6z', { fill: '#c4705a', ink: INK, w: 1.6 }) +
    box(-9.5, 1, 19, 4.5, 1.2, { fill: '#d98a6e', ink: INK, w: 1.6 }),
  'puppet show':
    path('M-9 13Q-8 1 0 1T9 13z', { fill: '#7b63b0', ink: INK, w: 1.6 }) +
    path('M-7 4L-13 0M7 4L13 0', { ink: INK, w: 5.4 }) +
    path('M-7 4L-13 0M7 4L13 0', { ink: '#7b63b0', w: 2.6 }) +
    dot(0, -4, 6.6, { fill: '#e8b98f', ink: INK, w: 1.6 }) +
    path('M-7 -6Q0 -16 7 -6Q0 -9 -7 -6z', { fill: '#f0b23c', ink: INK, w: 1.6 }) +
    dot(0, -13, 1.9, { fill: RED, ink: INK, w: 1 }) +
    dot(-2.4, -4.4, 0.95, { fill: INK }) +
    dot(2.4, -4.4, 0.95, { fill: INK }) +
    thin('M-2.4 -1.4q2.4 2 4.8 0', 1.3),
}
const PAPER_OF: Readonly<Record<What, string>> = {
  'bake sale': '#eebba8',
  'movie night': '#c2b1d8',
  'big game': '#b0d1a7',
  'town fair': '#f6d079',
  'book swap': '#a9cbe0',
  dance: '#f0b9cc',
  'open mic': '#d3c7b2',
  'bike race': '#a5d6ca',
  'plant sale': '#d3dc9c',
  'puppet show': '#f3c292',
}
export const paperOf = (what: What): string => PAPER_OF[what]
export const icon = (what: What, x: number, y: number, k = 1): string => put(x, y, k, ICON[what])

const SKINS = ['#8a5a3c', '#c08d68', '#e0b48c', '#6b432e'] as const
const TOPS = ['#c4705a', '#4c7186', '#4f8272', '#7a5f86'] as const
/** Somebody, 13 across and 16 high. `lit`: the post has reached them. */
export const somebody = (x: number, y: number, i: number, lit = true, k = 1): string =>
  put(
    x,
    y,
    k,
    path('M-6.5 8Q-6.5 0 0 0T6.5 8z', {
      fill: lit ? (TOPS[i % 4] ?? TOPS[0]) : '#d8cfdc',
      ink: INK,
      w: 1.5,
    }) +
      dot(0, -4.5, 4.2, {
        fill: lit ? (SKINS[(i * 3 + 1) % 4] ?? SKINS[0]) : '#ebe4ee',
        ink: INK,
        w: 1.5,
      }),
  )

/** What a picture is drawn in, round its middle. */
export interface Art {
  readonly w: number
  readonly h: number
  /** `t`: 1 at rest; from 0 to 1 while it does what it does, once. */
  draw(t: number): string
}
/** RM-01. */
export const PRESS: Art = {
  w: 108,
  h: 88,
  draw(t) {
    // A flyer slides out, and on the way it lights its lamp.
    const out = t >= 1 ? 1 : Math.min(1, t * 1.3)
    return (
      box(-52, 26, 104, 13, 3, { fill: '#5d6b7c', ink: INK, w: 2 }) +
      path('M-34 -20V-42H4V-20', { fill: '#fff', ink: INK, w: 1.8 }) +
      box(-46, -22, 92, 49, 7, { fill: '#8c97a8', ink: INK, w: 2.4 }) +
      path('M-39 -15H18', { ink: 'rgba(255,255,255,.4)', w: 3 }) +
      dot(35, -12, 4.4, { fill: t < 1 ? '#7be0a0' : '#f0b23c', ink: INK, w: 1.6 }) +
      box(-31, 2, 62, 8, 3, { fill: '#33294a' }) +
      `<g transform="translate(0 ${f((out - 1) * 8)})">` +
      path(`M-22 6H22L${f(24 + 3 * out)} ${f(18 + 20 * out)}H${f(-24 - 3 * out)}z`, {
        fill: '#fff',
        ink: INK,
        w: 1.8,
      }) +
      see(out, path('M-13 15H13M-14 22H14M-15 29H6', { ink: '#b9472f', w: 2.4 })) +
      '</g>'
    )
  },
}
/** RM-23: a big one, on rollers, with what it has printed in piles beside it. */
export const HUGE: Art = {
  w: 150,
  h: 92,
  draw(t) {
    const turn = t >= 1 ? 0 : t * 360
    const roller = (x: number, y: number, r: number): string =>
      put(
        x,
        y,
        1,
        dot(0, 0, r, { fill: '#cfd6df', ink: INK, w: 2 }) +
          path(`M${f(-r * 0.6)} 0H${f(r * 0.6)}M0 ${f(-r * 0.6)}V${f(r * 0.6)}`, {
            ink: '#5b6776',
            w: 1.8,
          }),
        turn,
      )
    const pile = (x: number, n: number): string =>
      Array.from({ length: n }, (_, i) =>
        box(x + (i % 2) * 1.5, 34 - i * 5, 26, 5, 1, {
          fill: i % 2 ? '#f3ead8' : '#fff',
          ink: INK,
          w: 1.3,
        }),
      ).join('') + path(`M${f(x + 6)} ${f(37 - n * 5)}h13`, { ink: '#b9472f', w: 2 })
    return (
      box(-74, 39, 148, 6, 2, { fill: '#5d6b7c', ink: INK, w: 1.8 }) +
      box(-70, -28, 76, 67, 6, { fill: '#8c97a8', ink: INK, w: 2.4 }) +
      box(-62, -42, 44, 14, 3, { fill: '#5d6b7c', ink: INK, w: 2 }) +
      path('M-64 -20H-4', { ink: 'rgba(255,255,255,.4)', w: 3 }) +
      roller(-48, 0, 13) +
      roller(-18, 0, 13) +
      path('M-60 22H8Q16 22 18 27', { ink: INK, w: 7 }) +
      path('M-60 22H8Q16 22 18 27', { ink: '#fff', w: 4 }) +
      dot(-10, -35, 4, { fill: t < 1 ? '#7be0a0' : '#f0b23c', ink: INK, w: 1.5 }) +
      pile(16, 9) +
      pile(45, 12)
    )
  },
}
/** RM-01: everyone who sees it passes it on. */
export const PHONE: Art = {
  w: 122,
  h: 82,
  draw(t) {
    const tree: readonly (readonly (readonly [number, number])[])[] = [
      [[-7, 1]],
      [
        [21, -18],
        [21, 20],
      ],
      [
        [52, -29],
        [52, -9],
        [52, 11],
        [52, 31],
      ],
    ]
    const lit = t >= 1 ? 3 : t * 4
    let lines = path('M-24 1h9', { ink: INK, w: 1.8 })
    let folk = ''
    tree.forEach((row, d) => {
      row.forEach(([x, y], i) => {
        folk += somebody(x, y, d * 2 + i, d < lit, lit > d && lit < d + 1 && t < 1 ? 1.2 : 1)
        for (const [cx, cy] of tree[d + 1]?.slice(i * 2, i * 2 + 2) ?? [])
          lines += path(`M${f(x + 8)} ${f(y)}L${f(cx - 9)} ${f(cy)}`, { ink: INK, w: 1.8 })
      })
    })
    const shake = t < 0.4 ? Math.sin(t * 60) * 4 : 0
    return (
      lines +
      folk +
      put(
        -42,
        0,
        1,
        box(-18, -36, 36, 72, 7, { fill: '#33294a', ink: INK, w: 2.2 }) +
          box(-14, -28, 28, 55, 2.5, { fill: '#cfe6ea' }) +
          box(-10, -23, 20, 17, 2, { fill: '#f4c75e', ink: INK, w: 1.3 }) +
          path('M-10 0H10M-10 6.5H4', { ink: INK, w: 2.2 }) +
          path('M0 20.5l-4.6 -4.4a2.9 2.9 0 0 1 4.6 -3.4a2.9 2.9 0 0 1 4.6 3.4z', {
            fill: '#d9574a',
          }),
        shake,
      )
    )
  },
}
/** RM-22: people, and nothing of how the word gets to them. */
export const CROWD: Art = {
  w: 118,
  h: 66,
  draw(t) {
    let s = ''
    const rows = [
      [-14, 5, 0.95],
      [4, 6, 1.15],
      [23, 5, 1.4],
    ] as const
    rows.forEach(([y, n, k], r) => {
      for (let i = 0; i < n; i++) {
        const up = t >= 1 ? 0 : Math.max(0, Math.sin(t * 9 - i * 0.7 - r)) * 5
        s += somebody((i - (n - 1) / 2) * 21, y - up, i * 3 + r * 5, true, k)
      }
    })
    return s
  },
}
/** A picture in the middle of its room, as big as that lets it be. */
export function hang(
  art: Art,
  x: number,
  y: number,
  w: number,
  h: number,
  t = 1,
  most = 1.9,
): string {
  const k = Math.min(w / art.w, h / art.h, most)
  return put(x + w / 2, y + h / 2, k, art.draw(t))
}
