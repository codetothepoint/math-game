// The Produce Scale's lessons in a long-jump pit (specs/stalls/w04-produce-scale.md PS-21, PS-22), with nothing to stack in them.
import { box, INK, oval, path } from '../../town-games/draw.ts'
import type { LessonArt } from '../bakery/view/lesson.js'
import { stepper } from '../shop/lesson.ts'
import { LIT, sign, TERM, WARM } from '../shop/look.ts'

/** What the panel's drawings lie on. */
const PANEL = '#d9f0ea'
const fade = (k: number, inner: string): string => `<g opacity="${k.toFixed(2)}">${inner}</g>`
const f = (v: number): string => v.toFixed(1)

/** A pit of sand a meter long with its tenths marked, and a jump into it as far as `to`. */
function pit(
  x: number,
  y: number,
  w: number,
  to: number,
  colour: string,
  k: number,
  names = true,
): string {
  let ticks = ''
  for (let i = 0; i <= 10; i++)
    ticks += `M${f(x + (w * i) / 10)} ${f(y + 30)}v${i % 5 ? '-7' : '-12'}`
  const end = x + w * to
  const at = x + (end - x) * k
  const high = Math.min(74, w * 0.2, w * to * 1.2)
  const by = y - Math.sin(k * Math.PI) * high
  return (
    box(x - 34, y - 6, 34, 36, 4, { fill: '#c98d52', w: 4 }) +
    box(x, y, w + 14, 30, 5, { fill: '#f6dfa6', w: 4 }) +
    path(ticks, { ink: '#8a6a3a', w: 3 }) +
    path(`M${f(x)} ${f(y - 6)}Q${f((x + end) / 2)} ${f(y - high * 2 - 6)} ${f(end)} ${f(y - 2)}`, {
      ink: colour,
      w: 3.5,
      more: 'stroke-dasharray="3 9"',
    }) +
    (k >= 1 ? path(`M${f(end - 11)} ${f(y + 5)}q11 10 22 0`, { ink: '#a07a3a', w: 5 }) : '') +
    `<g transform="translate(${f(at)} ${f(by - 3)})">` +
    path(k < 1 ? 'M-3 -13L10 -4M3 -14L17 -11' : 'M-4 -13L-6 0M4 -13L7 0', { w: 6 }) +
    box(-9, -36, 18, 26, 8, { fill: colour, w: 4 }) +
    path(k < 1 ? 'M4 -30L18 -38' : 'M5 -28L15 -20', { w: 5 }) +
    oval(1, -46, 11, 11, { fill: '#b9794a', w: 4 }) +
    path('M-10 -50q2 -12 14 -10q8 2 8 9q-10 -4 -22 1Z', { fill: '#3a2620', w: 3 }) +
    '</g>' +
    (names ? sign(x, y + 48, '0', 19) + sign(x + w, y + 48, '1 m', 19) : '')
  )
}
/** A number with one of its digits in a frame. */
function digits(
  x: number,
  y: number,
  text: string,
  size: number,
  lit: (i: number) => string | null,
): string {
  const wide = [...text].map((c) => (c === '.' ? 0.34 : 0.64) * size)
  const all = wide.reduce((a, b) => a + b, 0)
  let at = x - all / 2
  return [...text]
    .map((c, i) => {
      const w = wide[i] ?? 0
      const mid = at + w / 2
      at += w
      const colour = lit(i)
      return (
        (colour
          ? box(mid - w * 0.52, y - size * 0.6, w * 1.04, size * 1.2, 7, {
              fill: '#fff6dc',
              ink: colour,
              w: 4,
            })
          : '') + sign(mid, y, c, size, colour ?? INK)
      )
    })
    .join('')
}

export const art: LessonArt = (book, page, a, t, calm) => {
  const step = stepper(t, calm)
  const cx = a.x + a.w / 2
  const size = Math.min(46, a.h * 0.15, a.w * 0.11)
  const x = a.x + Math.max(46, a.w * 0.16)
  const w = a.w - (x - a.x) - 46
  const ey = a.y + a.h - size * 1.1
  if (book === 0 && page === 0)
    return (
      pit(x, a.y + a.h * 0.3, w, 0.6, LIT, step(0, 0, 700), false) +
      pit(x, a.y + a.h * 0.61, w, 0.4, WARM, step(1, 620, 700)) +
      fade(
        step(2),
        digits(cx - size * 1.8, ey, '0.6', size, (i) => (i === 2 ? LIT : null)) +
          sign(cx, ey, '>', size) +
          digits(cx + size * 1.8, ey, '0.4', size, (i) => (i === 2 ? WARM : null)),
      )
    )
  // A jump's length stands at the end of its sand, where nobody lands.
  const big = Math.min(62, a.h * 0.17, w * 0.2)
  const beside = (y: number, text: string, at: number, colour: string, k: number): string => {
    // Two of them line up at their points.
    const all = [...text].reduce((s, c) => s + (c === '.' ? 0.34 : 0.64) * big, 0)
    return fade(
      k,
      digits(x + w * 0.72 + all / 2, y - big * 0.82, text, big, (i) => (i === at ? colour : null)),
    )
  }
  if (book === 0 && page === 1) {
    const [y1, y2] = [a.y + a.h * 0.36, a.y + a.h * 0.8]
    return (
      pit(x, y1, w, 0.6, LIT, 1, false) +
      pit(x, y2, w, 0.58, WARM, step(0, 0, 700), a.h > 260) +
      beside(y1, '0.6', 2, LIT, step(1)) +
      beside(y2, '0.58', 2, WARM, step(1))
    )
  }
  if (book === 0 && page === 2) {
    const big = Math.min(92, a.h * 0.24, a.w / 6.1)
    const y = a.y + a.h * 0.36
    const k = step(0)
    const [one, two] = [cx - big * 1.62, cx + big * 1.62]
    const lit = step(1) > 0.5
    return (
      digits(one, y, '0.60', big, (i) => (i > 1 && lit ? LIT : null)) +
      (k < 1
        ? box(one + big * 0.45, y - big * 0.62, big * 0.7, big * 1.24, 8, {
            fill: PANEL,
            w: 0,
            more: `opacity="${(1 - k).toFixed(2)}"`,
          })
        : '') +
      digits(two, y, '0.58', big, (i) => (i > 1 && lit ? WARM : null)) +
      fade(step(2), sign(cx, y, '>', big * 0.7, TERM)) +
      fade(
        step(2),
        sign(cx - big * 0.95, y + big * 1.55, '60', big * 0.8, LIT) +
          sign(cx, y + big * 1.55, '>', big * 0.7, TERM) +
          sign(cx + big * 0.95, y + big * 1.55, '58', big * 0.8, WARM),
      )
    )
  }
  if (book === 1 && page === 2) {
    // A hop and a jump ten times as long, with that hop laid along it ten times.
    const [y1, y2] = [a.y + a.h * 0.36, a.y + a.h * 0.8]
    let hops = ''
    const seen = Math.round(10 * step(2, 620, 900))
    for (let i = 0; i < seen; i++)
      hops += `M${f(x + w * 0.06 * i)} ${f(y2 + 14)}q${f(w * 0.03)} -16 ${f(w * 0.06)} 0`
    return (
      pit(x, y1, w, 0.06, WARM, step(0, 0, 500), false) +
      beside(y1, '0.06', 3, WARM, step(0)) +
      pit(x, y2, w, 0.6, LIT, step(1, 620, 700), a.h > 260) +
      path(hops, { ink: WARM, w: 4 }) +
      beside(y2, '0.6', 2, LIT, step(1))
    )
  }
  if (page === 0) {
    const y = a.y + a.h * 0.5
    const to = (v: number): number => a.x + a.w * (0.1 + ((v - 0.55) / 0.12) * 0.8)
    let ticks = ''
    for (let i = 0; i <= 12; i++) ticks += `M${f(to(0.55 + i / 100))} ${f(y - 9)}v18`
    const mark = (v: number, text: string, colour: string, k: number, up: number): string =>
      fade(
        k,
        path(`M${f(to(v))} ${f(y)}V${f(y - up)}`, { ink: colour, w: 5 }) +
          oval(to(v), y, 9, 9, { fill: colour, w: 4 }) +
          box(to(v) - 40, y - up - 38, 80, 40, 9, { fill: '#fffaf0', ink: colour, w: 4 }) +
          sign(to(v), y - up - 18, text, 27, colour),
      )
    return (
      path(`M${f(a.x + a.w * 0.06)} ${f(y)}H${f(a.x + a.w * 0.94)}`, { w: 5 }) +
      path(ticks, { w: 3 }) +
      mark(0.58, '0.58', WARM, step(0), 38) +
      mark(0.64, '0.64', WARM, step(0), 38) +
      mark(0.6, '0.6', LIT, 1, 92) +
      fade(step(1), sign(cx, ey - size * 0.4, '0.58 < 0.6 < 0.64', size * 0.92, TERM))
    )
  }
  // From 0.5 to 0.6, made bigger.
  const [y1, y2] = [a.y + a.h * 0.24, a.y + a.h * 0.68]
  const [lx, lw] = [a.x + a.w * 0.09, a.w * 0.82]
  const rule = (y: number, names: (i: number) => string, k = 1, size2 = 22): string => {
    let ticks = ''
    let words = ''
    for (let i = 0; i <= 10; i++) {
      const tx = lx + (lw * i) / 10
      ticks += `M${f(tx)} ${f(y - (names(i) ? 13 : 8))}v${names(i) ? '26' : '16'}`
      // Two names side by side make room for each other.
      const apart = Math.max(0, (size2 * 1.9 - lw / 10) / 2)
      const by = names(i + 1) ? -apart : names(i - 1) ? apart : 0
      words += names(i) ? sign(tx + by, y + 30, names(i), size2) : ''
    }
    return fade(
      k,
      path(`M${f(lx - 8)} ${f(y)}H${f(lx + lw + 8)}`, { w: 5 }) + path(ticks, { w: 3.5 }) + words,
    )
  }
  const k = step(0)
  const seen = Math.round(9 * step(1, 620, 900))
  let dots = ''
  for (let i = 1; i <= seen; i++) dots += oval(lx + (lw * i) / 10, y2, 7, 7, { fill: LIT, w: 3 })
  return (
    rule(
      y1,
      (i) => (i === 0 ? '0' : i === 10 ? '1' : i === 5 ? '0.5' : i === 6 ? '0.6' : ''),
      1,
      20,
    ) +
    box(lx + lw * 0.5, y1 - 18, lw * 0.1, 36, 6, { ink: WARM, w: 5 }) +
    fade(
      k,
      path(
        `M${f(lx + lw * 0.5)} ${f(y1 + 48)}L${f(lx)} ${f(y2 - 24)}M${f(lx + lw * 0.6)} ${f(y1 + 48)}L${f(lx + lw)} ${f(y2 - 24)}`,
        { ink: WARM, w: 3.5, more: 'stroke-dasharray="8 8"' },
      ),
    ) +
    rule(y2, (i) => (i === 0 ? '0.5' : i === 10 ? '0.6' : ''), k, 24) +
    fade(k, dots) +
    fade(
      step(2, 760),
      [1, 2]
        .map((i) => {
          const size3 = Math.max(14, Math.min(18, lw * 0.047))
          const up = 26 + (lw / 10 < size3 * 2.4 && i === 2 ? size3 * 1.15 : 0)
          return (
            box(
              lx + (lw * i) / 10 - size3 * 1.1,
              y2 - up - size3 * 0.6,
              size3 * 2.2,
              size3 * 1.2,
              4,
              {
                fill: PANEL,
                w: 0,
              },
            ) + sign(lx + (lw * i) / 10, y2 - up, `0.5${String(i)}`, size3, LIT)
          )
        })
        .join(''),
    )
  )
}
