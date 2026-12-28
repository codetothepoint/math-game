// The Timber Lab's lessons (specs/stalls/w09-timber-lab.md TL-30, TL-31): frogs in a pond and bubbles in a glass, never mold, and
// numbers that no round has (TS-35).
import type { LessonArt } from '../bakery/view/lesson.js'
import { chipOf, MEANS } from '../shop/hollow.ts'
import type { Rect } from '../shop/kind.ts'
import { stepper } from '../shop/lesson.ts'
import { TERM } from '../shop/look.ts'
import { box, dot, f, oval, path, put, see, text } from '../shop/pen.ts'
import { fitScript, script, scriptSize, type Script } from '../shop/script.ts'
import { INK, PAPER } from '../shop/world-09.ts'

type P = readonly [x: number, y: number]
const FROG = '#6f9f5a'
const FROGS = '#3f6b33'
const BUBBLES = '#2f6f8f'
/** The wall of the picture, round letters. */
const HALO = '#e3edea'

const arrow = (from: P, by: P, to: P, ink: string, w = 3.6): string => {
  const turn = Math.atan2(to[1] - by[1], to[0] - by[0])
  const tip = (d: number): string =>
    `${f(to[0] - Math.cos(turn + d) * 11)} ${f(to[1] - Math.sin(turn + d) * 11)}`
  return path(
    `M${f(from[0])} ${f(from[1])}Q${f(by[0])} ${f(by[1])} ${f(to[0])} ${f(to[1])}M${tip(0.5)}L${f(to[0])} ${f(to[1])}L${tip(-0.5)}`,
    { ink, w },
  )
}
const frog = (x: number, y: number, r: number): string =>
  put(
    x,
    y,
    r / 10,
    path('M-9 5q-5 2 -4 -3M9 5q5 2 4 -3', { ink: '#33512b', w: 3 }) +
      oval(0, 1, 9.5, 7, { fill: FROG, ink: '#33512b', w: 2 }) +
      dot(-4.8, -5, 3.6, { fill: FROG, ink: '#33512b', w: 1.8 }) +
      dot(4.8, -5, 3.6, { fill: FROG, ink: '#33512b', w: 1.8 }) +
      dot(-4.8, -5.2, 1.5, { fill: '#1d2b18' }) +
      dot(4.8, -5.2, 1.5, { fill: '#1d2b18' }) +
      path('M-3.6 2.6q3.6 2.6 7.2 0', { ink: '#33512b', w: 1.6 }),
  )
/** Where each of so many goes in rows, in the middle of a box: the same places whatever comes after. */
function rows(at: Rect, all: number, cols: number): readonly P[] {
  const high = Math.ceil(all / cols)
  const [dx, dy] = [at.w / cols, at.h / high]
  return Array.from({ length: all }, (_, i): P => {
    const row = Math.floor(i / cols)
    return [
      at.x + ((i % cols) + 0.5 + (row % 2 ? 0.18 : -0.18)) * dx,
      at.y + at.h - (row + 0.5) * dy,
    ]
  })
}

/** Three pictures in a row, a day apart, with what happens each time on an arrow over them. */
function days(
  a: Rect,
  size: number,
  step: (i: number) => number,
  {
    counts,
    by,
    ink,
    one,
  }: {
    readonly counts: readonly [number, number, number]
    readonly by: string
    readonly ink: string
    readonly one: (r: Rect, n: number, day: number) => string
  },
): string {
  const gap = Math.min(34, a.w * 0.05)
  const w = Math.min((a.w - 2 * gap - 12) / 3, 200)
  const head = size * 2.7
  const foot = size * 2.9
  const h = Math.min(a.h - head - foot, w * 1.05)
  const [x0, y] = [a.x + (a.w - 3 * w - 2 * gap) / 2, a.y + head + (a.h - head - foot - h) / 2]
  let s = ''
  counts.forEach((n, i) => {
    const r = { x: x0 + i * (w + gap), y, w, h }
    const mid = r.x + w / 2
    const k = i === 0 ? 1 : step(i * 2 - 1)
    s += see(
      k,
      one(r, n, i) +
        text(mid, y + h + size * 0.95, size * 1.35, String(n), { fill: ink }) +
        text(mid, y + h + size * 2.15, size * 0.82, i === 0 ? 'today' : `day ${String(i)}`),
    )
    if (i === 0) return
    const from: P = [mid - w - gap + w * 0.16, y - size * 0.35]
    const to: P = [mid - w * 0.16, y - size * 0.35]
    const top: P = [(from[0] + to[0]) / 2, y - size * 1.7]
    s += see(
      step(i * 2 - 2),
      arrow(from, top, to, MEANS.every) +
        text(top[0], y - size * 1.85, size, by, { fill: MEANS.every, halo: HALO }),
    )
  })
  return s
}
const pond = (r: Rect, n: number): string => {
  const [cx, cy, rx, ry] = [r.x + r.w / 2, r.y + r.h / 2, r.w / 2, r.h / 2]
  // As far apart as 45 of them can be, and always from the middle out.
  const apart = Math.sqrt((Math.PI * rx * ry * 0.74) / 45)
  const all: P[] = []
  for (let j = -5; j <= 5; j++)
    for (let i = -6; i <= 6; i++)
      all.push([cx + (i + (j % 2 ? 0.5 : 0) + 0.1) * apart, cy + j * apart * 0.86])
  const out = ([x, y]: P): number => Math.hypot((x - cx) / rx, (y - cy) / ry)
  return (
    oval(cx, cy, rx, ry, { fill: '#9ccad0', ink: '#3b6f7c', w: 3 }) +
    all
      .sort((p, q) => out(p) - out(q))
      .slice(0, n)
      .sort((p, q) => p[1] - q[1])
      .map(([x, y]) => frog(x, y, apart * 0.37))
      .join('')
  )
}
/** A glass of something fizzy. The bubbles that pop before the next day are only rings. */
const glass = (r: Rect, n: number, day: number): string => {
  const [l, w] = [r.x + r.w * 0.1, r.w * 0.8]
  const lean = w * 0.07
  const shape = `M${f(l)} ${f(r.y)}L${f(l + lean)} ${f(r.y + r.h - 8)}q1 8 10 8H${f(l + w - lean - 10)}q9 0 10 -8L${f(l + w)} ${f(r.y)}`
  const top = r.y + r.h * 0.1
  const spots = rows(
    { x: l + lean + 7, y: top + 5, w: w - 2 * lean - 14, h: r.h * 0.9 - 14 },
    80,
    8,
  )
  const pops = day < 2 ? n / 4 : 0
  const size = Math.min((w - 2 * lean - 14) / 8, (r.h * 0.9 - 14) / 10) * 0.36
  return (
    path(
      `M${f(l + lean * 0.1)} ${f(top)}L${f(l + lean)} ${f(r.y + r.h - 8)}q1 8 10 8H${f(l + w - lean - 10)}q9 0 10 -8L${f(l + w - lean * 0.1)} ${f(top)}Z`,
      { fill: '#bfe3ea' },
    ) +
    spots
      .slice(0, n)
      .map(([x, y], i) =>
        i < n - pops
          ? dot(x, y, size, { fill: '#fff', ink: BUBBLES, w: 1.7 })
          : dot(x, y, size, { ink: MEANS.every, w: 1.9, more: 'stroke-dasharray="2.4 2.6"' }),
      )
      .join('') +
    path(shape, { ink: '#3b6f7c', w: 3.4 })
  )
}

/** A bar of a whole, some of it gone or some more beside it. */
function share(a: Rect, y: number, size: number, k: number, more: boolean): string {
  const one = Math.min(a.w * 0.52, 290)
  const h = size * 1.7
  const x = a.x + a.w / 2 - one * 0.75
  const part = more ? 0.5 : 0.25
  const line: Script = more
    ? ['1 + 0.5 = ', chipOf('1.5', 'every')]
    : ['1 − 0.25 = ', chipOf('0.75', 'every')]
  const big = fitScript([line], { w: a.w - 20 }, size * 1.3)
  const its = scriptSize(line, big)
  const keep = more ? one : one * (1 - part)
  const px = more ? x + one : x + keep
  const pw = one * part
  const dash = 'stroke-dasharray="6 6"'
  return (
    box(x, y, one, h, 6, { fill: '#8cc3bd', ink: INK, w: 3 }) +
    (more ? '' : see(k, box(px, y, pw, h, 6, { fill: HALO, ink: INK, w: 3 }))) +
    see(
      k,
      box(px + 1, y + 1, pw - 2, h - 2, 5, {
        fill: more ? '#f3cfc2' : '#fff',
        ink: MEANS.every,
        w: 3,
        more: more ? '' : dash,
      }) +
        text(px + pw / 2, y + h / 2, Math.min(size * 0.8, pw / 3.1), more ? '+50%' : '−25%', {
          fill: MEANS.every,
        }),
    ) +
    text(x + keep / 2, y + h / 2, size * 0.9, more || k < 0.5 ? '100%' : '75%') +
    see(k, script(line, a.x + (a.w - its.w) / 2, y + h + size * 1.35, big))
  )
}

/** Days along the bottom, counts up the side, and a line through what each day has. */
function graph(a: Rect, size: number, most: number, days: number) {
  const [x0, x1] = [a.x + size * 1.6, a.x + a.w - size * 2.2]
  const [y0, y1] = [a.y + a.h - size * 2, a.y + size * 1.5]
  const x = (d: number): number => x0 + ((x1 - x0) * d) / days
  const y = (v: number): number => y0 - ((y0 - y1) * v) / most
  const curve = (at: (d: number) => number, to = days): string =>
    `M${Array.from({ length: 41 }, (_, i) => {
      const d = (to * i) / 40
      return `${f(x(d))} ${f(y(at(d)))}`
    }).join('L')}`
  const axes = path(`M${f(x0)} ${f(y1 - 10)}V${f(y0)}H${f(x1 + size)}`, { ink: INK, w: 3.6 })
  return { x, y, curve, axes, x0, x1, y0, y1 }
}

export const art: LessonArt = (book, page, a, t, calm) => {
  const step = stepper(t, calm)
  const size = Math.max(15, Math.min(25, a.w * 0.05, a.h * 0.078))
  if (book === 0 && page === 0)
    return days(a, size, step, { counts: [20, 30, 45], by: '× 1.5', ink: FROGS, one: pond })
  if (book === 0 && page === 1)
    return days(a, size, step, { counts: [80, 60, 45], by: '× 0.75', ink: BUBBLES, one: glass })
  if (book === 0 && page === 2) {
    const each = size * 4.1
    const top = a.y + (a.h - 2 * each - size) / 2
    return share(a, top, size, step(0), false) + share(a, top + each + size, size, step(2), true)
  }
  if (book === 0) {
    const g = graph(a, size, 84, 2)
    const lines = [
      { at: [80, 60, 45], how: (d: number) => 80 * 0.75 ** d, ink: BUBBLES, up: 1 },
      { at: [20, 30, 45], how: (d: number) => 20 * 1.5 ** d, ink: FROGS, up: -1 },
    ]
    let s = g.axes
    for (let d = 0; d < 3; d++)
      s += text(
        g.x(d) + (d === 0 ? size * 0.9 : 0),
        g.y0 + size,
        size * 0.85,
        d ? `day ${String(d)}` : 'today',
      )
    lines.forEach(({ at, how, ink, up }, j) => {
      const k = step(j * 2, 450)
      s += see(k, path(g.curve(how), { ink, w: 5 }))
      at.forEach((v, d) => {
        if (d === 2) return
        s += see(
          k,
          dot(g.x(d), g.y(v), size * 0.34, { fill: PAPER, ink, w: 3 }) +
            text(g.x(d) + size * 1.05, g.y(v) - up * size * 1.02, size * 1.05, String(v), {
              fill: ink,
              halo: HALO,
            }),
        )
      })
      s += see(
        k,
        text(g.x(1.45), g.y(how(1.45)) - up * size * 1.35, size, j ? '× 1.5' : '× 0.75', {
          fill: MEANS.every,
          halo: HALO,
        }),
      )
    })
    return (
      s +
      see(
        step(4, 450),
        dot(g.x(2), g.y(45), size * 0.72, { fill: '#f4c75e', ink: INK, w: 3 }) +
          text(g.x(2) + size * 0.2, g.y(45) - size * 1.6, size * 1.3, '45', { halo: HALO }),
      )
    )
  }
  if (page === 0) {
    const g = graph(a, size, 105, 5)
    const [up, down] = [(d: number) => 12 * 1.52 ** d, (d: number) => 96 * 0.66 ** d]
    return (
      g.axes +
      see(step(0), path(g.curve(up), { ink: FROGS, w: 5.5 })) +
      see(
        step(1),
        text(g.x(4.05) - size * 0.4, g.y(up(4.05)) - size * 1.7, size * 1.2, 'growth', {
          fill: TERM,
          halo: HALO,
          at: 'end',
        }),
      ) +
      see(step(2), path(g.curve(down), { ink: BUBBLES, w: 5.5 })) +
      see(
        step(3),
        text(g.x(0.62) + size * 0.4, g.y(down(0.62)) - size * 0.9, size * 1.2, 'decay', {
          fill: TERM,
          halo: HALO,
          at: 'start',
        }),
      )
    )
  }
  if (page === 1) {
    // All of it, half of it, and half of that, with the same time between.
    const w = Math.min(a.w - size * 5, 430)
    const h = Math.min(size * 1.9, a.h * 0.16)
    const gap = Math.min(size * 1.9, (a.h - 3 * h) / 3)
    const x = a.x + (a.w - w - size * 2) / 2
    const y0 = a.y + (a.h - 3 * h - 2 * gap) / 2
    let s = ''
    for (let i = 0; i < 3; i++) {
      const y = y0 + i * (h + gap)
      const part = w / 2 ** i
      s += see(
        i === 0 ? 1 : step(i * 2 - 1),
        box(x, y, w, h, 7, { ink: 'rgba(51,41,74,.35)', w: 2, more: 'stroke-dasharray="5 6"' }) +
          box(x, y, part, h, 7, { fill: '#8cc3bd', ink: INK, w: 3 }) +
          text(x + part / 2, y + h / 2, size, ['all', 'half', 'quarter'][i] ?? ''),
      )
      if (i > 0) {
        const bend = x + w + size * 1.7
        s += see(
          step(i * 2 - 2),
          arrow(
            [x + w + 6, y - gap - h / 2],
            [bend, y - gap / 2 - h / 2],
            [x + w + 6, y + h / 2],
            TERM,
          ) + text(x + w * 0.5, y - gap / 2, size * 0.92, 'one half-life', { fill: TERM }),
        )
      }
    }
    return s
  }
  const [b, two, tt, c] = [
    chipOf('1.3', 'every'),
    chipOf('2', 'times'),
    chipOf('t', 'times'),
    chipOf('1.69', 'every'),
  ]
  const parts: readonly Script[] = [
    [b, { up: [two, ' × ', tt], round: true }],
    ['(', b, { up: [two] }, ')', { up: [tt] }],
    [c, { up: [tt] }],
  ]
  const says = ['twice a day', '1.3 × 1.3 a day', 'once a day']
  const line = a.w > 520
  const all: Script = parts.flatMap((it, i) => (i ? ['  =  ', ...it] : it))
  if (line) {
    const big = fitScript([all], { w: a.w - 40 }, size * 1.7)
    const eq = scriptSize(['  =  '], big).w
    let x = a.x + (a.w - scriptSize(all, big).w) / 2
    const y = a.y + a.h * 0.48
    return parts
      .map((it, i) => {
        const its = scriptSize(it, big)
        const at = x
        x += its.w + eq
        return see(
          i ? step(i) : 1,
          (i ? script(['  =  '], at - eq, y, big) : '') +
            script(it, at, y, big) +
            text(at + its.w / 2, y + big * 1.7, size * 0.9, says[i] ?? ''),
        )
      })
      .join('')
  }
  const big = Math.min(size * 1.6, 30)
  const high = Math.min(a.h / 3.2, big * 2.9)
  return parts
    .map((it, i) => {
      const its = scriptSize(it, big)
      const y = a.y + a.h / 2 + (i - 1) * high + big * 0.3
      const eq = scriptSize(['=  '], big).w
      const x = a.x + a.w * 0.1 + eq
      return see(
        i ? step(i) : 1,
        (i ? script(['=  '], x - eq, y, big) : '') +
          script(it, x, y, big) +
          text(x + its.w + size * 0.8, y, size * 0.9, says[i] ?? '', { at: 'start' }),
      )
    })
    .join('')
}
