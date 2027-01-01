// Road Crew's lessons (specs/stalls/w04-road-crew.md RC-28, RC-29): a railway, the corner of a page, and lines with nothing on them.
import { box, INK, oval, path, word } from '../../town-games/draw.ts'
import type { LessonArt } from '../bakery/view/lesson.js'
import { widthOf } from '../bakery/view/writing.js'
import { stepper } from '../shop/lesson.ts'
import { sign, TERM } from '../shop/look.ts'
import { at, n, see, type Spot } from './pen.ts'

const [ONE, TWO] = ['#3c8fd6', '#ea5a41'] as const
/** A straight line from one spot to another, with a dot or an arrow at each end. */
function straight(
  a: Spot,
  b: Spot,
  ink: string,
  w: number,
  ends: readonly ['dot' | 'arrow' | '', 'dot' | 'arrow' | ''] = ['arrow', 'arrow'],
): string {
  const deg = (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI
  const long = Math.hypot(b.x - a.x, b.y - a.y)
  const end = (x: number, how: string, flip: boolean): string =>
    how === 'dot'
      ? `<circle cx="${n(x)}" cy="0" r="${n(w * 1.05)}" fill="#fffdf4" stroke="${INK}" stroke-width="${n(w * 0.42)}"/>`
      : how === 'arrow'
        ? at(
            x,
            0,
            path(`M${n(-w * 1.5)} ${n(-w * 1.5)}L${n(w * 1.2)} 0L${n(-w * 1.5)} ${n(w * 1.5)}Z`, {
              fill: ink,
              w: w * 0.4,
            }),
            1,
            flip ? 180 : 0,
          )
        : ''
  return at(
    a.x,
    a.y,
    path(`M0 0H${n(long)}`, { w: w * 1.75 }) +
      path(`M0 0H${n(long)}`, { ink, w }) +
      end(0, ends[0], true) +
      end(long, ends[1], false),
    1,
    deg,
  )
}
/** A page whose corner is at 0, 0: it lies to the right of it and above. */
const page = (size: number): string => {
  const [w, h] = [size, size * 1.16]
  return (
    box(3, -h + 4, w, h, 0, { fill: 'rgba(40,30,50,.16)', w: 0 }) +
    path(`M0 0V${n(-h)}H${n(w)}V0Z`, { fill: '#fffdf4', w: 2.8 }) +
    path(
      [0.24, 0.4, 0.56, 0.72]
        .map((k, i) => `M${n(w * 0.16)} ${n(-h * (1 - k))}h${n(w * (i === 3 ? 0.4 : 0.68))}`)
        .join(''),
      { ink: '#b9cfe0', w: 3 },
    )
  )
}
const square = (size: number): string => path(`M0 ${n(-size)}H${n(size)}V0`, { ink: TERM, w: 4 })
const tag = (x: number, y: number, size: number, text: string, ink = TERM): string => {
  const w = widthOf(text, size, 700) + size * 0.8
  return (
    box(x - w / 2, y - size * 0.72, w, size * 1.44, 8, { fill: '#fffef8', ink, w: 2.6 }) +
    sign(x, y, text, size, ink)
  )
}
/** An engine and its wagon, seen from above, going to the right. */
const train = (k: number): string =>
  at(
    0,
    0,
    box(-66, -15, 42, 30, 5, { fill: '#ffc93c', ink: '#6b4406', w: 3 }) +
      path('M-56 -8h22M-56 0h22M-56 8h22', { ink: '#d99a12', w: 3 }) +
      path('M-24 0H-14', { w: 6 }) +
      box(-14, -16, 26, 32, 4, { fill: '#2fb5a8', ink: '#0c4f49', w: 3 }) +
      box(8, -11, 38, 22, 10, { fill: '#ea5a41', ink: '#6b1c10', w: 3 }) +
      oval(34, 0, 6.5, 6.5, { fill: '#3a3340', w: 2.4 }) +
      path('M-8 -8h13M-8 8h13', { ink: '#bff0ea', w: 3.4 }),
    k,
  )
const arc = (o: Spot, r: number, from: number, to: number, fill: string, ink: string): string => {
  const p = (d: number): string =>
    `${n(o.x + Math.cos((d * Math.PI) / 180) * r)} ${n(o.y - Math.sin((d * Math.PI) / 180) * r)}`
  return path(`M${n(o.x)} ${n(o.y)}L${p(from)}A${n(r)} ${n(r)} 0 0 0 ${p(to)}Z`, {
    fill,
    ink,
    w: 3,
  })
}
const toward = (o: Spot, deg: number, far: number): Spot => ({
  x: o.x + Math.cos((deg * Math.PI) / 180) * far,
  y: o.y - Math.sin((deg * Math.PI) / 180) * far,
})
const WEDGE = 'rgba(104, 182, 236, .46)'

export const art: LessonArt = (book, nth, a, t, calm) => {
  const step = stepper(t, calm)
  const run = (from: number, ms: number): number =>
    calm ? 1 : Math.max(0, Math.min(1, (t - from) / ms))
  const size = Math.max(16, Math.min(26, a.w * 0.052, a.h * 0.085))
  const c = { x: a.x + a.w / 2, y: a.y + a.h / 2 }
  const w = Math.max(6, Math.min(11, a.w * 0.022))

  if (book === 0 && nth === 0) {
    const gap = Math.min(a.h * 0.26, a.w * 0.2, 92)
    const long = a.w * 0.96
    const go = run(200, 2100)
    const ties: string[] = []
    for (let x = -long / 2 + 10; x < long / 2; x += 25)
      ties.push(`M${n(x)} ${n(-gap * 0.72)}V${n(gap * 0.72)}`)
    const rail = (y: number): string =>
      path(`M${n(-long / 2)} ${n(y)}H${n(long / 2)}`, { w: w * 1.7 }) +
      path(`M${n(-long / 2)} ${n(y)}H${n(long / 2)}`, { ink: '#c5cfe0', w })
    const k = gap / 34
    const even = (x: number): string => {
      const e = gap / 2 - w * 1.2
      const d = `M${n(x)} ${n(-e)}V${n(e)}M${n(x - 7)} ${n(-e + 8)}L${n(x)} ${n(-e)}L${n(x + 7)} ${n(-e + 8)}M${n(x - 7)} ${n(e - 8)}L${n(x)} ${n(e)}L${n(x + 7)} ${n(e - 8)}`
      return path(d, { ink: '#fffdf4', w: 9 }) + path(d, { ink: TERM, w: 4 })
    }
    return at(
      c.x,
      c.y,
      path(ties.join(''), { ink: '#6e3c17', w: 11 }) +
        path(ties.join(''), { ink: '#b97a43', w: 6 }) +
        rail(-gap / 2) +
        rail(gap / 2) +
        [-0.42, -0.25, -0.08].map((x, i) => see(step(i + 0.4), even(x * long))).join('') +
        at(-long / 2 + 50 * k + go * (long - 84 * k), 0, train(k * 0.64)),
      1,
      -14,
    )
  }
  if (book === 0 && nth < 3) {
    const r = Math.min(a.w * 0.46, a.h * 0.46)
    const o = { x: 0, y: 0 }
    const side = r * 0.66
    const turn = nth === 2 ? 32 * run(700, 1300) : 0
    const edge = w * 0.9
    const come = nth === 1 ? run(500, 900) : 1
    const lines =
      straight({ x: -r, y: 0 }, { x: r, y: 0 }, TWO, w) +
      straight({ x: 0, y: r }, { x: 0, y: -r }, ONE, w)
    const sheet =
      see(
        Math.min(1, come * 2),
        at(edge + (1 - come) * r * 0.5, -edge - (1 - come) * r * 0.4, page(side)),
      ) + see(come >= 1 ? 1 : 0, at(edge, -edge, square(size * 1.1)))
    const was =
      nth === 2
        ? `<g opacity=".28">${straight({ x: -r, y: 0 }, { x: r, y: 0 }, TWO, w)}${straight({ x: 0, y: r }, { x: 0, y: -r }, ONE, w)}</g>` +
          (turn > 3
            ? [180, 270]
                .map((d) => {
                  const [p, q] = [toward(o, d, r * 0.84), toward(o, d + turn, r * 0.84)]
                  const e = ((d + turn) * Math.PI) / 180
                  return (
                    path(
                      `M${n(p.x)} ${n(p.y)}A${n(r * 0.84)} ${n(r * 0.84)} 0 0 0 ${n(q.x)} ${n(q.y)}`,
                      { ink: TERM, w: 4 },
                    ) +
                    at(
                      q.x,
                      q.y,
                      path('M-7 -9L0 0L-7 9', { ink: TERM, w: 4 }),
                      1,
                      (-e * 180) / Math.PI - 90,
                    )
                  )
                })
                .join('')
            : '')
        : ''
    return at(c.x, c.y, was + at(0, 0, sheet + lines, 1, -turn))
  }
  if (book === 0) {
    const wide = a.w / 2
    return ([48, 132] as const)
      .map((deg, i) => {
        const long = Math.min(wide * (i ? 0.5 : 0.72), a.h * 0.58)
        const o = { x: a.x + wide * (i + (i ? 0.44 : 0.14)), y: a.y + a.h * 0.68 }
        const k = run(500 + i * 800, 700)
        const now = deg * k
        return (
          at(o.x, o.y, page(long * 0.78)) +
          (now > 2 ? arc(o, long * 0.42, 0, now, WEDGE, '#1f78b8') : '') +
          straight(o, { x: o.x + long, y: o.y }, TWO, w, ['', 'arrow']) +
          straight(o, toward(o, now, long), ONE, w, ['dot', 'arrow']) +
          see(
            step(2.2 + i * 1.3),
            tag(
              a.x + wide * (i + 0.5),
              a.y + a.h * 0.68 + size * 2.1,
              size,
              i ? 'obtuse' : 'acute',
            ),
          )
        )
      })
      .join('')
  }

  const rows = [0.2, 0.5, 0.8].map((k) => a.y + a.h * k)
  const KINDS = [
    { name: 'line', ends: ['arrow', 'arrow'], ink: TWO },
    { name: 'ray', ends: ['dot', 'arrow'], ink: '#37a862' },
    { name: 'segment', ends: ['dot', 'dot'], ink: ONE },
  ] as const
  if (nth === 0)
    return KINDS.map(({ name, ends, ink }, i) => {
      const y = rows[i] ?? 0
      const from = a.x + a.w * 0.1
      const long = a.w * (i === 2 ? 0.4 : 0.52)
      const k = calm ? 1 : Math.max(0.05, step(i * 1.2))
      return see(
        step(i * 1.2),
        straight({ x: from, y: y + 8 }, { x: from + long * k, y: y - 8 * k }, ink, w, ends) +
          sign(a.x + a.w * 0.82, y, name, size * 1.15, TERM),
      )
    }).join('')
  if (nth === 1)
    return KINDS.map(({ ends, ink }, i) => {
      const y = rows[i] ?? 0
      const [x0, x1] = [a.x + a.w * 0.1, a.x + a.w * 0.54]
      const big = size * 1.7
      const x = a.x + a.w * 0.8
      const top = y - big * 0.62
      const half = big * 0.62
      const head = (q: number, way: 1 | -1): string =>
        `M${n(q - way * 7)} ${n(top - 6)}L${n(q)} ${n(top)}L${n(q - way * 7)} ${n(top + 6)}`
      const [p, q] = [x0 + (x1 - x0) * (i ? 0 : 0.22), x0 + (x1 - x0) * (i === 2 ? 1 : 0.72)]
      const spot = (sx: number, letter: string): string =>
        `<circle cx="${n(sx)}" cy="${n(y)}" r="${n(w * 1.05)}" fill="#fffdf4" stroke="${INK}" stroke-width="${n(w * 0.42)}"/>` +
        word(sx, y - w * 1.9, size, letter)
      return (
        see(
          step(i * 1.1),
          straight({ x: x0, y }, { x: x1, y }, ink, w, ends) + spot(p, 'A') + spot(q, 'B'),
        ) +
        see(
          step(i * 1.1 + 0.6),
          sign(x, y + big * 0.16, 'AB', big, INK) +
            path(
              `M${n(x - half)} ${n(top)}H${n(x + half)}` +
                (i < 2 ? head(x + half, 1) : '') +
                (i < 1 ? head(x - half, -1) : ''),
              { ink: TERM, w: 4 },
            ),
        )
      )
    }).join('')
  return ([50, 90, 130] as const)
    .map((deg, i) => {
      const y = a.y + a.h * (0.29 + i * 0.32)
      const long = Math.min(a.w * 0.3, a.h * 0.215)
      const o = { x: a.x + a.w * (deg > 90 ? 0.36 : 0.22), y }
      const q = long * 0.46
      return see(
        step(i * 1.2),
        (deg === 90
          ? path(`M${n(o.x)} ${n(o.y)}V${n(o.y - q * 0.8)}H${n(o.x + q * 0.8)}V${n(o.y)}Z`, {
              fill: WEDGE,
              ink: '#1f78b8',
              w: 3,
            })
          : arc(o, q, 0, deg, WEDGE, '#1f78b8')) +
          straight(o, { x: o.x + long, y: o.y }, TWO, w * 0.9, ['', 'arrow']) +
          straight(o, toward(o, deg, long), ONE, w * 0.9, ['dot', 'arrow']) +
          sign(
            a.x + a.w * 0.78,
            y - long * 0.58,
            ['acute', 'right', 'obtuse'][i] ?? '',
            size,
            TERM,
          ) +
          sign(
            a.x + a.w * 0.78,
            y - long * 0.58 + size * 1.35,
            `${String(deg)}°`,
            size * 1.15,
            INK,
          ),
      )
    })
    .join('')
}
