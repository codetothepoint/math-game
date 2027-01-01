// The Kite Shop's lessons: rails, the corners of a page, and a handful of buttons (specs/stalls/w04-kite-shop.md KS-32, KS-33). No
// round has eight things on its wall (KS-34).
import { box, INK, oval, path } from '../../town-games/draw.ts'
import type { LessonArt } from '../bakery/view/lesson.js'
import { stepper } from '../shop/lesson.ts'
import { TERM } from '../shop/look.ts'
import { at, clamp, fade, lerp, n, NO, text, YES } from './pen.ts'

const BLUE = '#1463c8'
const PINK = '#c2255c'

/** Two rails on their ties, from x0 to x1, and how much of them is lit. */
function track(x0: number, x1: number, y: number, gap: number, lit: number): string {
  let ties = ''
  const step = gap * 0.62
  for (let x = x0 + step * 0.5; x < x1; x += step)
    ties += box(x - gap * 0.11, y - gap * 0.78, gap * 0.22, gap * 1.56, 3, {
      fill: '#b98250',
      ink: '#5d3511',
      w: 2.6,
    })
  const rail = (v: number, k: number, ink: string, w: number): string =>
    path(`M${n(x0)} ${n(v)}H${n(lerp(x0, x1, k))}`, { ink, w })
  const [a, b] = [y - gap / 2, y + gap / 2]
  return (
    ties +
    rail(a, 1, INK, 10) +
    rail(b, 1, INK, 10) +
    rail(a, 1, '#c3ccd6', 5) +
    rail(b, 1, '#c3ccd6', 5) +
    (lit > 0 ? rail(a, lit, BLUE, 6) + rail(b, lit, BLUE, 6) : '')
  )
}
/** A small steam engine, going right, its wheels on 0, 0, about 90 wide. */
const engine = (turn: number): string => {
  const wheel = (x: number, r: number): string =>
    oval(x, -r, r, r, { fill: '#e4573d', w: 3.4 }) +
    path(`M${n(x)} ${n(-r)}l${n(Math.cos(turn) * r * 0.7)} ${n(Math.sin(turn) * r * 0.7)}`, {
      w: 2.6,
    })
  return (
    box(-44, -58, 30, 46, 4, { fill: '#ffc93c', w: 3.6 }) +
    box(-37, -51, 16, 15, 3, { fill: '#cdebf7', w: 2.8 }) +
    box(-50, -64, 42, 8, 3, { fill: '#8c2413', w: 3 }) +
    box(-16, -40, 52, 28, 9, { fill: '#2fb0a4', w: 3.6 }) +
    path('M16 -40V-54H12L15 -62H29L32 -54H28V-40Z', { fill: INK, w: 2 }) +
    path('M36 -12L50 0H30Z', { fill: '#8894a0', w: 3 }) +
    oval(33, -27, 4, 5, { fill: '#fff2a8', w: 2.6 }) +
    wheel(-30, 13) +
    wheel(0, 9) +
    wheel(22, 9)
  )
}
/** A corner whose point is at 0, 0: one side lies along, the other is turned up `a` degrees. */
function angle(a: number, long: number, color: string, k = 1): string {
  const t = (a * Math.PI) / 180
  const [x, y] = [Math.cos(t) * long, -Math.sin(t) * long]
  const r = long * 0.3
  const mark =
    a === 90
      ? `M${n(r)} 0v${n(-r)}h${n(-r)}`
      : `M${n(r * 1.2)} 0A${n(r * 1.2)} ${n(r * 1.2)} 0 0 0 ${n(Math.cos(t) * r * 1.2)} ${n(-Math.sin(t) * r * 1.2)}`
  return (
    path(`M${n(x)} ${n(y)}L0 0H${n(long)}Z`, { fill: `${color}22`, w: 0 }) +
    fade(k, path(mark, { ink: color, w: 4.4 })) +
    path(`M${n(x)} ${n(y)}L0 0H${n(long)}`, { w: 8 })
  )
}
/** A sheet of paper with a few lines on it, its lower left corner at 0, 0. */
const sheet = (w: number, h: number): string =>
  box(3, -h + 4, w, h, 2, { fill: 'rgba(60,40,20,.2)', w: 0 }) +
  path(`M0 0V${n(-h)}H${n(w * 0.76)}L${n(w)} ${n(-h + w * 0.24)}V0Z`, { fill: '#fff', w: 4 }) +
  path(`M${n(w * 0.76)} ${n(-h)}V${n(-h + w * 0.24)}H${n(w)}`, { fill: '#e8eef4', w: 3 }) +
  path(
    [0.42, 0.58, 0.74].map((v) => `M${n(w * 0.24)} ${n(-h * (1 - v))}H${n(w * 0.82)}`).join(''),
    { ink: '#b9c9d8', w: 3.4 },
  )
const button1 = (r: number, fill: string, edge: string): string =>
  oval(0, r * 0.1, r, r, { fill: edge, w: 0 }) +
  oval(0, 0, r, r, { fill, ink: edge, w: Math.max(2.6, r * 0.11) }) +
  oval(0, 0, r * 0.66, r * 0.66, { ink: edge, w: Math.max(1.6, r * 0.06) }) +
  [-1, 1]
    .flatMap((a) =>
      [-1, 1].map((b) => oval(a * r * 0.2, b * r * 0.2, r * 0.1, r * 0.1, { fill: edge, w: 0 })),
    )
    .join('')

export const art: LessonArt = (book, page, a, t, calm) => {
  const step = stepper(t, calm)
  const [cx, cy] = [a.x + a.w / 2, a.y + a.h / 2]
  const size = clamp(Math.min(a.w / 15, a.h / 8.5), 15, 32)

  if (!book && page === 0) {
    const gap = Math.min(a.h * 0.3, a.w * 0.14)
    const [x0, x1] = [a.x + 8, a.x + a.w - 8]
    const y = cy + a.h * 0.1
    const k = gap / 46
    const go = step(0, 300, 1700)
    return (
      track(x0, x1, y, gap, step(1, 900, 700)) +
      at(lerp(x0 + 60 * k, x1 - 62 * k, go), y + gap / 2 - 5, engine(go * 18), k * 1.15) +
      fade(step(2, 800), text(cx, y + gap * 0.5 + gap * 0.3 + size * 1.1, size, 'parallel', TERM))
    )
  }
  if ((!book && page === 1) || (book && page === 0)) {
    // Side by side, or one over the other where there is only room for that.
    const long = Math.min(a.w * 0.2, a.h * 0.58)
    const y = cy + long * 0.5 - size * 0.4
    const names = book ? ['acute', 'right angle', 'obtuse'] : ['narrow', 'square', 'wide']
    const spots = [0.17, 0.5, 0.85].map((v) => a.x + a.w * v)
    const all: readonly (readonly [number, string])[] = [
      [45, PINK],
      [90, BLUE],
      [125, '#2b8a3e'],
    ]
    return all
      .map(([deg, color], i) => {
        const k = i === 1 ? 1 : step(i === 0 ? 1 : 2, 700)
        const x = (spots[i] ?? cx) - (deg > 90 ? long * 0.3 : long * 0.5)
        const mark = i === 1 ? step(0) : k
        return fade(
          k,
          (i === 1 && !book ? at(x, y, sheet(long * 0.94, long * 1.1)) : '') +
            at(x, y, angle(deg, long, color, mark)) +
            fade(
              mark,
              text(
                spots[i] ?? cx,
                y + size * 1.1,
                clamp(size, 14, a.w * 0.05),
                names[i] ?? '',
                color,
              ),
            ),
        )
      })
      .join('')
  }
  if (!book) {
    const r = Math.min(a.w / 11, a.h / 7)
    const ask = step(0, 500)
    const apart = step(1, 1000, 700)
    const reds = new Set([0, 3, 5, 6])
    let [red, other] = [0, 0]
    const all = Array.from({ length: 8 }, (_, i) => {
      const isRed = reds.has(i)
      const mine = isRed ? red++ : other++
      const from = { x: cx + ((i % 4) - 1.5) * r * 2.4, y: cy + (i < 4 ? -0.1 : 2.2) * r }
      const to = {
        x: cx + (isRed ? -1 : 1) * r * 2.9 + ((mine % 2) - 0.5) * r * 2.15,
        y: cy + (mine < 2 ? -0.1 : 2.05) * r,
      }
      return at(
        lerp(from.x, to.x, apart),
        lerp(from.y, to.y, apart),
        isRed ? button1(r * 0.92, '#ef5d43', '#8c2413') : button1(r * 0.92, '#4a94e6', '#153f73'),
      )
    }).join('')
    const y = cy - r * 2.3
    return (
      fade(ask * (1 - apart), text(cx, y, size * 1.1, 'Is it red?', INK)) +
      fade(
        apart,
        text(cx - r * 2.9, y, size * 1.1, 'Yes: 4', YES) +
          text(cx + r * 2.9, y, size * 1.1, 'No: 4', NO),
      ) +
      all +
      fade(
        apart,
        path(`M${n(cx)} ${n(y - size * 0.6)}V${n(cy + r * 3)}`, {
          ink: '#a99',
          w: 3,
          more: 'stroke-dasharray="8 8"',
        }),
      )
    )
  }
  if (page === 1) {
    const gap = Math.min(a.h * 0.2, a.w * 0.09)
    const [l, r] = [a.x + a.w * 0.25, a.x + a.w * 0.76]
    const half = Math.min(a.w * 0.2, a.h * 0.42)
    const y = cy - size * 0.7
    const k = step(1, 700)
    const foot1 = y + half + size * 0.95
    return (
      track(l - half, l + half, y, gap, step(0)) +
      text(l, foot1, size, 'parallel', BLUE) +
      fade(
        k,
        path(`M${n(r - half)} ${n(y)}H${n(r + half)}`, { ink: INK, w: 10 }) +
          path(`M${n(r)} ${n(y - half)}V${n(y + half * 0.86)}`, { ink: INK, w: 10 }) +
          path(`M${n(r - half)} ${n(y)}H${n(r + half)}`, { ink: BLUE, w: 5 }) +
          path(`M${n(r)} ${n(y - half)}V${n(y + half * 0.86)}`, { ink: PINK, w: 5 }) +
          fade(
            step(2, 800),
            path(`M${n(r)} ${n(y - half * 0.26)}h${n(half * 0.26)}v${n(half * 0.26)}`, {
              ink: INK,
              w: 3.6,
            }),
          ) +
          text(r, foot1, size, 'perpendicular', PINK),
      )
    )
  }
  // A square among the rectangles, and the same among the rhombuses.
  const s = Math.min(a.w * 0.14, a.h * 0.34)
  const y = cy - size * 0.5
  const lot = (x: number, ink: string, name: string, k: number): string => {
    const [w, h] = [Math.min(a.w * 0.56, a.h * 1.5), s * 2.15]
    return fade(
      k,
      box(x - w / 2, y - h / 2, w, h, h * 0.3, {
        fill: `${ink}18`,
        ink,
        w: 4,
        more: 'stroke-dasharray="12 9"',
      }) + text(x, y + h / 2 + size * 0.95, size, name, ink),
    )
  }
  const d = Math.min(a.w * 0.2, a.h * 0.56)
  const shape = (x: number, p: string, fill: string, ink: string): string =>
    at(x, y, path(p, { fill, ink, w: 5 }))
  return (
    lot(cx - d, BLUE, 'rectangles', step(1)) +
    lot(cx + d, PINK, 'rhombuses', step(2)) +
    fade(
      step(1),
      shape(
        cx - d * 1.5,
        `M${n(-s * 0.72)} ${n(-s * 0.36)}H${n(s * 0.72)}V${n(s * 0.36)}H${n(-s * 0.72)}Z`,
        '#93c4fa',
        '#153f73',
      ),
    ) +
    fade(
      step(2),
      shape(
        cx + d * 1.5,
        `M0 ${n(-s * 0.84)}L${n(s * 0.5)} 0L0 ${n(s * 0.84)}L${n(-s * 0.5)} 0Z`,
        '#ffbcd6',
        '#85204c',
      ),
    ) +
    shape(
      cx,
      `M${n(-s / 2)} ${n(-s / 2)}H${n(s / 2)}V${n(s / 2)}H${n(-s / 2)}Z`,
      '#ffc93c',
      '#7a5200',
    )
  )
}
