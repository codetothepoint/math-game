// The Harvest Festival's lessons: ducks, boats and nests (specs/stalls/w04-town-hall-errands.md HF-43 to HF-45), in numbers that
// no festival has.
import { widthOf } from '../bakery/view/writing.js'
import type { Box } from '../bakery/view/layout.js'
import type { LessonArt } from '../bakery/view/lesson.js'
import { box, INK, oval, path } from '../../town-games/draw.ts'
import { stepper } from '../shop/lesson.ts'
import { ring, sign, TERM } from '../shop/look.ts'
import { at } from './folk.ts'
import { boat } from './goods.ts'
import { pack, type Sized } from './pack.ts'

const s1 = (v: number): string => v.toFixed(1)
const GOOD = '#17703a'
const fade = (k: number, inner: string): string => `<g opacity="${k.toFixed(2)}">${inner}</g>`
const range = (n: number): number[] => Array.from({ length: n }, (_, i) => i)

/** A duck facing right, sitting on 0, 0: about 36 wide and 32 high. */
export const duck = (hat = false): string =>
  path(
    'M-14 -4Q-21 -10 -19 -15Q-12 -13 -6 -12Q3 -15 6 -18Q2 -31 13 -32Q24 -32 23 -21Q22 -15 17 -11Q17 0 1 0Q-10 0 -14 -4Z',
    { fill: '#ffd84d', ink: '#6b4a05', w: 2.8 },
  ) +
  path('M22 -25Q31 -26 32 -22Q28 -19 21 -20Z', { fill: '#f08a2c', ink: '#6b3305', w: 2.2 }) +
  oval(15.6, -24, 1.9, 2.4, { fill: INK, w: 0 }) +
  path('M-9 -8q8 7 16 -2', { ink: '#c98f10', w: 2.6 }) +
  (hat ? path('M5 -31Q13 -39 21 -31', { ink: '#e4573d', w: 4 }) : '')
/** A nest with room for four, or for `places`, and how many are in it. */
const NEST = { w: 172, h: 62 }
const SMALL = { w: 102, h: 62 }
function nest(n: number, empty = false, places = 4): string {
  const side = 14 + places * 17.5
  const x = (i: number): number => side * -1 + 30 + i * 35
  let twigs = ''
  for (let i = 0; i < Math.floor((side * 2 - 8) / 12); i++)
    twigs += `M${s1(8 - side + i * 12)} ${s1(-17 + (i % 3) * 3)}l${i % 2 ? 13 : -6} ${i % 2 ? 8 : 11}`
  return (
    oval(0, -19, side - 2, 9, { fill: '#7f5a34', ink: '#4a2f14', w: 3 }) +
    range(places)
      .map((i) =>
        i < n
          ? at(x(i), -14, duck())
          : empty
            ? oval(x(i) + 2, -30, 13, 13, {
                ink: '#a3835a',
                w: 2.6,
                more: 'stroke-dasharray="4 6"',
              })
            : '',
      )
      .join('') +
    path(
      `M${s1(-side)} -20Q${s1(4 - side)} 2 ${s1(34 - side)} 4H${s1(side - 34)}Q${s1(side - 4)} 2 ${s1(side)} -20Q${s1(side * 0.72)} -10 0 -10T${s1(-side)} -20Z`,
      { fill: '#c79a5e', ink: '#4a2f14', w: 3.2 },
    ) +
    path(twigs, { ink: '#8f6635', w: 3.2 })
  )
}
const water = (a: Box, y: number, h: number): string => {
  let waves = ''
  for (let i = 0; i < 9; i++)
    waves += `M${s1(a.x + 14 + ((i * 97) % Math.max(60, a.w - 60)))} ${s1(y + 14 + ((i * 53) % Math.max(20, h - 26)))}q7 -6 14 0t14 0`
  return (
    box(a.x, y, a.w, h, 20, { fill: '#a9dcf4', ink: '#5aa3c8', w: 3 }) +
    path(waves, { ink: '#dff3fc', w: 3.4 })
  )
}
const meadow = (a: Box, y: number, h: number): string =>
  box(a.x, y, a.w, h, 20, { fill: '#c9e8b2', ink: '#86b86a', w: 3 })

/** Things in rows in a box, each with how far it has come up. */
const rows = (all: readonly (Sized & { svg: string; k: number })[], r: Box, most = 1.6): string => {
  const put = pack(all, { ...r, most, gap: 12 })
  return all
    .map((o, i) => {
      const p = put[i]
      return p ? fade(o.k, at(p.x, p.y + (1 - o.k) * 14, o.svg, p.k)) : ''
    })
    .join('')
}
/** A line of math whose parts come up one after another; `parts` are words with their colors. */
function math(
  x: number,
  y: number,
  size: number,
  w: number,
  parts: readonly (readonly [text: string, ink?: string | undefined, k?: number])[],
): string {
  const wide = (s: number): number =>
    parts.reduce((sum, [t]) => sum + widthOf(t, s, 700) + s * 0.3, -s * 0.3)
  const s = Math.min(size, (size * w) / wide(size))
  let from = x - wide(s) / 2
  return parts
    .map(([t, ink, k = 1]) => {
      const len = widthOf(t, s, 700)
      const out = fade(k, sign(from + len / 2, y, t, s, ink))
      from += len + s * 0.3
      return out
    })
    .join('')
}

export const art: LessonArt = (book, page, a, t, calm) => {
  const step = stepper(t, calm)
  const cx = a.x + a.w / 2
  const size = Math.max(19, Math.min(34, a.w * 0.07, a.h * 0.1))
  const foot = a.y + a.h
  const nests = (
    upTo: number,
    last: { n: number; empty: boolean; k: number } | null,
    lone = 0,
    k = 1,
  ) => [
    ...range(upTo).map((i) => ({ ...NEST, svg: nest(4), k: k === 1 ? step(i, 260) : 1 })),
    ...(last ? [{ ...NEST, svg: nest(last.n, last.empty), k: last.k }] : []),
    ...(lone ? [{ w: 66, h: 44, svg: at(-4, 0, duck()), k: lone }] : []),
  ]
  if (book === 0 && page === 0) {
    const h = a.h - size * 3.1
    const crew = (): string => {
      const b = boat(5)
      return b.under + b.seats.map((s) => at(s.x - 2, s.y - 6, duck())).join('') + b.over
    }
    const swim = path('M-44 4q8 -6 16 0t16 0t16 0t16 0t16 0', { ink: '#2f7ea6', w: 3 })
    return (
      water(a, a.y, h) +
      rows(
        [
          ...range(3).map((i) => ({ w: 226, h: 66, svg: crew(), k: step(i, 330) })),
          { w: 110, h: 46, svg: at(-22, 0, duck()) + at(24, 2, duck()) + swim, k: step(4, 420) },
        ],
        { x: a.x + 12, y: a.y + 12, w: a.w - 24, h: h - 26 },
      ) +
      math(cx, foot - size * 2.05, size, a.w, [
        ['3 × 5 =', undefined, step(2, 480)],
        ['15', GOOD, step(2, 480)],
      ]) +
      math(cx, foot - size * 0.62, size, a.w, [
        ['15 + 2 =', undefined, step(5, 400)],
        ['17', GOOD, step(5, 400)],
      ])
    )
  }
  if (book === 0 && page === 3) {
    const h = a.h - size * 1.9
    return (
      meadow(a, a.y, h) +
      rows([...nests(4, null, 0, 0), { ...SMALL, svg: nest(1, true, 2), k: step(1) }], {
        x: a.x + 14,
        y: a.y + 14,
        w: a.w - 28,
        h: h - 36,
      }) +
      math(cx, foot - size * 0.7, size * 1.1, a.w, [
        ['4 + 4 + 4 + 4 + 2 =', undefined, step(2)],
        ['18', GOOD, step(3)],
        ['places', undefined, step(3)],
      ])
    )
  }
  if (book === 0) {
    const h = a.h - size * 1.9
    const last = page === 2
    const inside = { x: a.x + 14, y: a.y + 14, w: a.w - 28, h: h - 36 }
    const things = last
      ? nests(4, { n: 1, empty: true, k: step(1) }, 0, 0)
      : nests(4, null, step(5, 300))
    const put = pack(things, { ...inside, most: 1.6, gap: 12 })
    const p = put.at(-1)
    return (
      meadow(a, a.y, h) +
      rows(things, inside) +
      (p
        ? fade(
            last ? step(2) : step(6, 320),
            ring(p.x, p.y - (last ? 24 : 17) * p.k, (last ? 94 : 38) * p.k, (last ? 40 : 30) * p.k),
          )
        : '') +
      (last
        ? math(cx, foot - size * 0.7, size * 1.1, a.w, [
            ['4 full, and 1 more:', undefined, step(2)],
            ['5', GOOD, step(3)],
          ])
        : math(cx, foot - size * 0.7, size * 1.1, a.w, [
            ['17 ÷ 4 =', undefined, step(5, 300)],
            ['4 R 1', GOOD, step(6, 320)],
          ]))
    )
  }
  if (page === 0) {
    const h = a.h * (a.h > a.w ? 0.58 : 0.46)
    const big = Math.min(62, a.w * 0.13, a.h * 0.17)
    const y = a.y + h + (a.h - h) * 0.4
    const parts = ['17 ÷ 4 =', '4', 'R 1'] as const
    const wide = (s: number): number =>
      widthOf(parts[0], s, 700) + widthOf(parts[1], s, 700) + widthOf(parts[2], s, 700) + s * 0.6
    const s = Math.min(big, (big * a.w) / wide(big))
    const from = cx - wide(s) / 2
    const r = from + wide(s) - widthOf(parts[2], s, 700) / 2
    const word = Math.min(size * 1.05, 30)
    const wx = Math.min(a.x + a.w - widthOf('remainder', word, 700) / 2 - 2, r)
    return (
      meadow(a, a.y, h) +
      rows(nests(4, null, 1, 0), { x: a.x + 14, y: a.y + 12, w: a.w - 28, h: h - 26 }) +
      math(cx, y, s, a.w + 1, [[parts[0]], [parts[1], GOOD, step(0)], [parts[2], TERM, step(1)]]) +
      fade(
        step(2),
        path(
          `M${s1(r)} ${s1(y + s * 0.95)}V${s1(y + s * 0.6)}M${s1(r - 8)} ${s1(y + s * 0.6 + 8)}l8 -9l8 9`,
          { ink: TERM, w: 4 },
        ) + sign(wx, y + s * 1.05 + word * 0.7, 'remainder', word, TERM),
      )
    )
  }
  if (page === 1) {
    const gap = 9
    const h = (a.h - gap * 2) / 3
    const num = Math.min(54, h * 0.6)
    const col = num * 1.5
    return [
      { all: nests(4, null, 0, 0), n: '4' },
      { all: nests(4, { n: 1, empty: true, k: 1 }, 0, 0), n: '5' },
      { all: [{ w: 66, h: 40, svg: at(-4, 0, duck()), k: 1 }], n: '1' },
    ]
      .map(({ all, n }, i) => {
        const y = a.y + i * (h + gap)
        return fade(
          step(i, 700),
          meadow({ ...a, w: a.w - col - 8 }, y, h) +
            rows(all, { x: a.x + 10, y: y + 8, w: a.w - col - 28, h: h - 18 }, 1.2) +
            box(a.x + a.w - col, y, col, h, 16, { fill: '#e3f7dc', ink: GOOD, w: 4 }) +
            sign(a.x + a.w - col / 2, y + h / 2, n, num, GOOD),
        )
      })
      .join('')
  }
  // 17 beside 16: four fours, and one more; and what can't be.
  const block = Math.min(a.w * 0.54, a.h * 0.66)
  const u = block / 4.4
  const [x0, y0] = [a.x + a.w * 0.04, a.y + (a.h - block * 0.86 - size * 1.9) / 2]
  const ducks = range(16)
    .map((i) =>
      at(x0 + u * (0.55 + (i % 4)), y0 + u * 0.84 * (0.95 + Math.floor(i / 4)), duck(), u / 44),
    )
    .join('')
  const side = x0 + block + u * 0.2
  const chip = Math.min(size * 1.25, 42)
  const chipAt = (x: number, y: number, n: string, ok: boolean): string =>
    box(x - chip * 0.95, y - chip * 0.8, chip * 1.9, chip * 1.6, 12, {
      fill: ok ? '#e3f7dc' : '#eee9e2',
      ink: ok ? GOOD : '#a9a096',
      w: 4,
    }) +
    sign(x, y, n, chip, ok ? GOOD : '#a9a096') +
    (ok
      ? ''
      : path(
          `M${s1(x - chip * 0.8)} ${s1(y + chip * 0.6)}L${s1(x + chip * 0.8)} ${s1(y - chip * 0.6)}`,
          { ink: TERM, w: 5 },
        ))
  const free = a.x + a.w - side
  const mid = side + free / 2
  return (
    meadow({ x: x0 - 8, y: 0, w: block + 16, h: 0 }, y0 - 6, block * 0.86 + 12) +
    ducks +
    fade(
      step(0),
      at(side + u * 0.5, y0 + u * 3.3, duck(), u / 44) +
        ring(side + u * 0.52, y0 + u * 3, u * 0.56, u * 0.5),
    ) +
    fade(
      step(2),
      chipAt(mid - chip * 1.1, y0 + chip * 0.9, '4', true) +
        chipAt(mid + chip * 1.1, y0 + chip * 0.9, '5', true),
    ) +
    fade(step(3), chipAt(mid + chip * 0.4, y0 + chip * 2.9, '40', false)) +
    math(x0 + block / 2, y0 + block * 0.86 + size * 1.3, size, block * 1.05, [
      ['16 ÷ 4 =', undefined, step(1)],
      ['4', GOOD, step(1)],
    ])
  )
}
