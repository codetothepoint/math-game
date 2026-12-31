// The drawings of For real? (specs/stalls/w04-town-hall-errands.md HF-46, EW-04), one for each of its cards: they are lessons'
// drawings, and take no notice of which lesson and page.
import { widthOf } from '../bakery/view/writing.js'
import type { LessonArt } from '../bakery/view/lesson.js'
import { box, INK, oval, path } from '../../town-games/draw.ts'
import { ART } from '../shop/story.ts'
import { stepper } from '../shop/lesson.ts'
import { ring, sign, TERM } from '../shop/look.ts'
import { at } from '../shared/folk.ts'

const s1 = (v: number): string => v.toFixed(1)
const fade = (k: number, inner: string): string => `<g opacity="${k.toFixed(2)}">${inner}</g>`
const range = (n: number): number[] => Array.from({ length: n }, (_, i) => i)
const SKIN = ['#f4cfae', '#7b4a33', '#c98a5e', '#a35d3f', '#edc396'] as const

/** A soldier with a cap and a pack, about 58 high. `sad`: the bus has gone. */
function soldier(i: number, sad = false): string {
  const skin = SKIN[(i * 3) % SKIN.length] ?? '#c98a5e'
  return (
    path('M-12 -28Q-18 -26 -17 -12H-9', { fill: '#9a8a55', ink: '#4d431f', w: 2.6 }) +
    path('M-4 -12V-3M5 -12V-3', { w: 8 }) +
    path('M-4 -12V-5M5 -12V-5', { ink: '#6f7f4a', w: 3.6 }) +
    path('M-9 -29Q0 -32 9 -29L12 -9Q0 -6 -11 -9Z', { fill: '#8a9a5b', w: 2.6 }) +
    path('M-10 -15H11', { ink: '#5b4a2a', w: 3.4 }) +
    path('M9 -26Q14 -20 11 -13', { w: 7.4 }) +
    path('M9 -26Q14 -20 11 -13', { ink: '#8a9a5b', w: 3.4 }) +
    oval(1, -40, 12, 11.4, { fill: skin, w: 2.4 }) +
    oval(-1, -40, 1.6, 2.1, { fill: INK, w: 0 }) +
    oval(7, -40, 1.6, 2.1, { fill: INK, w: 0 }) +
    path(sad ? 'M0 -32.6q3 -3.4 6.4 0' : 'M0 -34.6q3 2.6 6.4 0', { w: 1.8 }) +
    path('M-12 -43Q-12 -54 0 -54Q12 -54 13 -45Q20 -45 21 -42Q10 -44 -12 -43Z', {
      fill: '#6f7f4a',
      w: 2.6,
    })
  )
}
/** A bus facing right, about 150 long and 74 high. */
function bus(full = true): string {
  const wheel = (x: number): string =>
    oval(x, -11, 11, 11, { fill: '#3a3644', w: 3.6 }) +
    oval(x, -11, 4.6, 4.6, { fill: '#cfd3dc', w: 0 })
  return (
    path('M-74 -12V-60Q-74 -72 -62 -72H56Q68 -72 71 -60L76 -34V-12Z', { fill: '#fbc231', w: 3.8 }) +
    path('M-68 -30H74', { ink: '#c98706', w: 5 }) +
    range(4)
      .map(
        (i) =>
          box(-66 + i * 28, -64, 23, 22, 5, { fill: '#d5f0fb', w: 2.8 }) +
          (full
            ? oval(-54.5 + i * 28, -48, 6.4, 6, { fill: SKIN[i % 5] ?? '', w: 2 }) +
              path(`M${s1(-61.5 + i * 28)} -50q7 -9 14 0Z`, { fill: '#6f7f4a', w: 1.8 })
            : ''),
      )
      .join('') +
    path('M48 -64H60Q64 -64 66 -56L69 -38H48Z', { fill: '#d5f0fb', w: 2.8 }) +
    oval(72, -22, 3, 4, { fill: '#fff6c8', w: 2 }) +
    wheel(-44) +
    wheel(42)
  )
}

/** 1,128 soldiers: a line that comes from over the hills, and one bus. */
const line: LessonArt = (_book, _page, a, t, calm) => {
  const step = stepper(t, calm)
  const h = Math.min(a.h, a.w * 0.8)
  const y0 = a.y + (a.h - h) / 2
  const [x, w] = [a.x, a.w]
  const k = Math.min(w / 470, h / 330)
  const seats = Math.max(14, 19 * k)
  // The line winds down to the bus, and those in it are bigger the nearer they are.
  const all = range(64).map((i) => {
    const u = i / 63
    const near = 0.28 + 0.72 * u ** 1.4
    // At its end it goes up to the bus's door.
    const winding = 0.5 + Math.sin(u * 8.6 + 0.4) * 0.4 * (0.25 + 0.75 * u)
    const door = Math.min(1, Math.max(0, (u - 0.72) / 0.28))
    return {
      x: x + w * (winding + (0.56 - winding) * door ** 0.8),
      y: y0 + h * (0.27 + 0.68 * u ** 1.25),
      k: near * k * 0.92,
      i,
    }
  })
  return (
    box(x, y0, w, h, 20, { fill: '#cfeaf6', ink: '#86b86a', w: 3 }) +
    path(
      `M${s1(x)} ${s1(y0 + h * 0.3)}Q${s1(x + w * 0.3)} ${s1(y0 + h * 0.16)} ${s1(x + w * 0.55)} ${s1(y0 + h * 0.24)}T${s1(x + w)} ${s1(y0 + h * 0.22)}V${s1(y0 + h - 20)}Q${s1(x + w)} ${s1(y0 + h)} ${s1(x + w - 20)} ${s1(y0 + h)}H${s1(x + 20)}Q${s1(x)} ${s1(y0 + h)} ${s1(x)} ${s1(y0 + h - 20)}Z`,
      { fill: '#b9dd9c', ink: '#86b86a', w: 3 },
    ) +
    all.map((s) => fade(step(s.i / 14, 260), at(s.x, s.y, soldier(s.i), s.k))).join('') +
    fade(step(5, 260), at(x + w * 0.8, y0 + h * 0.93, bus(false), k * 1.12)) +
    fade(
      step(6, 260),
      box(
        x + w * 0.8 - seats * 2.6,
        y0 + h * 0.93 - 88 * k - seats * 1.7,
        seats * 5.2,
        seats * 1.7,
        8,
        { fill: '#fffaf0', w: 3 },
      ) + sign(x + w * 0.8, y0 + h * 0.93 - 88 * k - seats * 0.85, '36 seats', seats),
    )
  )
}
/** 1,128 ÷ 36 = 31 R 12: thirty-one full buses, and twelve soldiers. */
const divided: LessonArt = (_book, _page, a, t, calm) => {
  const step = stepper(t, calm)
  const size = Math.min(38, a.w * 0.085, a.h * 0.14)
  const top = a.h - size * 2.2 - Math.min(74, a.h * 0.24)
  const cols = a.w > top * 1.5 ? 8 : a.w > top * 0.95 ? 6 : 5
  const rows = Math.ceil(31 / cols)
  const u = Math.min(a.w / cols, (top / rows) * 1.75)
  const x0 = a.x + (a.w - u * cols) / 2
  const y0 = a.y + (top - (rows * u) / 1.75) / 2
  const [text, end] = ['1,128 ÷ 36 =', '31 R 12']
  const wide = widthOf(text, size, 700) + widthOf(end, size, 700) + size * 0.3
  const s = Math.min(size, (size * a.w) / wide)
  const from = a.x + (a.w - (wide * s) / size) / 2
  const y = a.y + a.h - s * 0.8
  const low = y - s * 1.15
  const k = Math.min(a.w / 12 / 34, (a.h * 0.2) / 58, 1.1)
  return (
    range(31)
      .map((i) =>
        fade(
          step(i / 9, 330),
          at(
            x0 +
              u *
                ((i % cols) +
                  0.5 +
                  (Math.floor(i / cols) === rows - 1 ? (cols - (31 - cols * (rows - 1))) / 2 : 0)),
            y0 + (u / 1.75) * (Math.floor(i / cols) + 0.92),
            bus(),
            u / 168,
          ),
        ),
      )
      .join('') +
    range(12)
      .map((i) => fade(step(4, 330), at(a.x + a.w / 2 + (i - 5.5) * 32 * k, low, soldier(i), k)))
      .join('') +
    fade(
      step(5, 330),
      sign(from + widthOf(text, s, 700) / 2, y, text, s) +
        sign(from + (wide * s) / size - widthOf(end, s, 700) / 2, y, end, s, '#17703a'),
    )
  )
}
/** Twelve at the stop, and the last bus going. */
const standing: LessonArt = (_book, _page, a, t, calm) => {
  const step = stepper(t, calm)
  const h = Math.min(a.h, a.w * 0.8)
  const y0 = a.y + (a.h - h) / 2
  const [x, w] = [a.x, a.w]
  const k = Math.min(w / 460, h / 320)
  const road = y0 + h * 0.52
  const go = step(1, 300, 1500)
  return (
    box(x, y0, w, h, 20, { fill: '#cfeaf6', ink: '#86b86a', w: 3 }) +
    path(
      `M${s1(x + 2)} ${s1(road - 34 * k)}Q${s1(x + w * 0.35)} ${s1(road - 74 * k)} ${s1(x + w * 0.66)} ${s1(road - 40 * k)}T${s1(x + w - 2)} ${s1(road - 44 * k)}V${s1(road)}H${s1(x + 2)}Z`,
      { fill: '#a9d28c', ink: '#86b86a', w: 3 },
    ) +
    box(x + 2, road, w - 4, h * 0.12, 0, { fill: '#8b8f9d', ink: '#5b5f6d', w: 3 }) +
    path(`M${s1(x + 20)} ${s1(road + h * 0.06)}H${s1(x + w - 20)}`, {
      ink: '#fff',
      w: 4,
      more: 'stroke-dasharray="22 18"',
    }) +
    path(
      `M${s1(x + 2)} ${s1(road + h * 0.12)}H${s1(x + w - 2)}V${s1(y0 + h - 20)}Q${s1(x + w - 2)} ${s1(y0 + h - 2)} ${s1(x + w - 20)} ${s1(y0 + h - 2)}H${s1(x + 20)}Q${s1(x + 2)} ${s1(y0 + h - 2)} ${s1(x + 2)} ${s1(y0 + h - 20)}Z`,
      { fill: '#b9dd9c', w: 0 },
    ) +
    at(x + w * (0.4 + 0.38 * go), road + h * 0.085, bus(), k * 0.86) +
    [0, 1, 2]
      .map((i) =>
        fade(
          go * (0.9 - i * 0.25),
          oval(
            x + w * (0.4 + 0.38 * go) - (84 + i * 22) * k,
            road + h * 0.06 - i * 5 * k,
            (9 + i * 3) * k,
            (7 + i * 2) * k,
            { fill: '#eef0f4', ink: '#a5a9b6', w: 2.6 },
          ),
        ),
      )
      .join('') +
    // The stop, with somebody small sitting on it.
    at(
      x + w * 0.1,
      y0 + h * 0.93,
      path('M0 0V-128', { w: 9 }) +
        path('M0 0V-126', { ink: '#cfd3dc', w: 4 }) +
        box(-25, -146, 50, 38, 8, { fill: '#4b8fdc', w: 3.6 }) +
        sign(0, -127, 'BUS', 20, '#fff') +
        path('M-7 -147Q-14 -158 -3 -162Q8 -166 11 -156Q12 -149 4 -147Z', {
          fill: '#fffdf6',
          w: 2.6,
        }) +
        path('M10 -158l8 2l-7 3Z', { fill: '#f4a63a', w: 2 }) +
        oval(5, -158, 1.3, 1.7, { fill: INK, w: 0 }),
      k,
    ) +
    range(12)
      .map((i) =>
        at(
          x + w * (0.23 + (i % 6) * 0.128 + (i > 5 ? 0.03 : 0)),
          y0 + h * (i > 5 ? 0.95 : 0.8),
          soldier(i, true),
          k * 1.02,
        ),
      )
      .join('') +
    fade(step(3, 520), ring(x + w * 0.565, y0 + h * 0.79, w * 0.4, h * 0.2, TERM))
  )
}
export const REAL_ART: readonly LessonArt[] = [line, divided, standing]
/** The same as they stand on the page: all of it there at once, and as big as that has room for. */
export const PICTURES = REAL_ART.map((draw) =>
  draw(0, 0, { x: 0, y: 0, w: ART[0], h: ART[1] }, 9999, true),
)
