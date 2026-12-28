// The Luthier's lessons (specs/stalls/w09-luthier.md LU-30, LU-31): a walk across a square, a number line and two baskets, with parts
// that no rack has and a root that no square has (TS-35).
import type { LessonArt } from '../bakery/view/lesson.js'
import { stepper } from '../shop/lesson.ts'
import { MEANS } from '../shop/hollow.ts'
import { box, dot, f, path, put, see, text, wide } from '../shop/pen.ts'
import { script, scriptSize, type Script } from '../shop/script.ts'
import { INK, PAPER } from '../shop/world-09.ts'

const ROOT = MEANS.every
const PLAIN = MEANS.much
const WORD = '#c23b14'
interface Area {
  readonly x: number
  readonly y: number
  readonly w: number
  readonly h: number
}
const third: Script = [{ over: ['1'], under: ['3'] }]
const quarter: Script = [{ over: ['1'], under: ['4'] }]
const two: Script = [{ root: '2' }]
const mid = (line: Script, x: number, y: number, size: number, ink = INK): string =>
  script(line, x - scriptSize(line, size).w / 2, y, size, { ink })
/** π, which the game's letters don't have, with its middle at x, y. */
const pi = (x: number, y: number, s: number, ink: string): string =>
  path(
    `M${f(x - s * 0.34)} ${f(y - s * 0.1)}Q${f(x - s * 0.28)} ${f(y - s * 0.25)} ${f(x - s * 0.12)} ${f(y - s * 0.25)}H${f(x + s * 0.34)}M${f(x - s * 0.12)} ${f(y - s * 0.24)}Q${f(x - s * 0.1)} ${f(y + s * 0.2)} ${f(x - s * 0.24)} ${f(y + s * 0.33)}M${f(x + s * 0.13)} ${f(y - s * 0.24)}V${f(y + s * 0.2)}Q${f(x + s * 0.14)} ${f(y + s * 0.35)} ${f(x + s * 0.3)} ${f(y + s * 0.3)}`,
    { ink, w: s * 0.13 },
  )

/** So much of the way from one point to another. */
const stroke = (
  a: readonly [number, number],
  b: readonly [number, number],
  k: number,
  ink: string,
  w: number,
): string =>
  k <= 0
    ? ''
    : path(`M${f(a[0])} ${f(a[1])}L${f(a[0] + (b[0] - a[0]) * k)} ${f(a[1] + (b[1] - a[1]) * k)}`, {
        ink,
        w,
      })
/** A person seen from over them, who walks across. */
const walker = (x: number, y: number, s: number): string =>
  dot(x, y, s * 0.62, { fill: '#6fb8c6', ink: INK, w: 2.4 }) +
  dot(x, y, s * 0.36, { fill: '#2a1c28', ink: INK, w: 1.6 })

function across(a: Area, size: number, step: ReturnType<typeof stepper>): string {
  const s = Math.min(a.w * 0.62, a.h - size * 3)
  const x = a.x + (a.w - s) / 2
  const y = a.y + (a.h - s) / 2 - size * 0.4
  const [one, walk, name] = [step(0), step(1, 700, 1100), step(3, 620)]
  const [p, q] = [
    [x, y + s],
    [x + s, y],
  ] as const
  return (
    box(x, y, s, s, 4, { fill: '#cfdfb8', ink: INK, w: 3 }) +
    see(
      one,
      stroke([x, y + s], [x + s, y + s], 1, PLAIN, 6) +
        text(x + s / 2, y + s + size * 1.05, size * 1.3, '1', { fill: PLAIN }) +
        text(x - size * 0.95, y + s / 2, size * 1.3, '1', { fill: PLAIN }) +
        stroke([x, y + s], [x, y], 1, PLAIN, 6),
    ) +
    stroke(p, q, walk, ROOT, 7) +
    (walk > 0 ? walker(p[0] + (q[0] - p[0]) * walk, p[1] + (q[1] - p[1]) * walk, size * 0.8) : '') +
    see(
      name,
      put(
        x + s * 0.36,
        y + s * 0.38,
        1,
        box(-size * 1.35, -size * 0.95, size * 2.7, size * 1.9, 9, {
          fill: PAPER,
          ink: INK,
          w: 2,
        }) + mid(two, 0, size * 0.05, size * 1.3, ROOT),
      ),
    )
  )
}
function onLine(a: Area, size: number, step: ReturnType<typeof stepper>): string {
  const [x0, x1] = [a.x + a.w * 0.08, a.x + a.w * 0.92]
  const y = a.y + a.h * 0.64
  const at = (v: number): number => x0 + (x1 - x0) * (v - 1)
  const [r, s] = [at(Math.SQRT2), at(Math.SQRT2 + 1 / 3)]
  const high = Math.min(a.h * 0.28, (s - r) * 0.72)
  let ticks = ''
  for (let k = 0; k <= 6; k++)
    ticks += `M${f(at(1 + k / 6))} ${f(y - (k % 6 ? 9 : 17))}V${f(y + (k % 6 ? 9 : 17))}`
  const [first, hop, end] = [step(0), step(1, 700, 800), step(2, 850)]
  const top = y - size * 1.1
  const mx = (r + s) / 2
  return (
    path(`M${f(x0 - 14)} ${f(y)}H${f(x1 + 14)}`, { ink: INK, w: 4 }) +
    path(ticks, { ink: INK, w: 2.6 }) +
    text(at(1), y + size * 1.8, size * 1.15, '1') +
    text(at(2), y + size * 1.8, size * 1.15, '2') +
    see(
      first,
      dot(r, y, size * 0.36, { fill: ROOT, ink: INK, w: 2.4 }) +
        mid(two, r, y + size * 1.75, size * 1.15, ROOT),
    ) +
    (hop > 0
      ? see(
          Math.min(1, hop * 2),
          path(`M${f(r)} ${f(top)}Q${f(mx)} ${f(top - 2 * high)} ${f(s)} ${f(top)}`, {
            ink: PLAIN,
            w: 4,
            more: `pathLength="1" stroke-dasharray="${f(hop)} 2"`,
          }) + mid(['+ ', ...third], mx, top - high - size * 1.25, size * 1.2, PLAIN),
        )
      : '') +
    see(
      end,
      path(`M${f(s - 6)} ${f(top - 7)}L${f(s)} ${f(top)}L${f(s - 11)} ${f(top - 1)}`, {
        ink: PLAIN,
        w: 4,
      }) +
        dot(s, y, size * 0.36, { fill: ROOT, ink: INK, w: 2.4 }) +
        mid([...two, ' + ', ...third], s + size * 0.2, y + size * 1.85, size * 1.05, ROOT),
    )
  )
}
function away(a: Area, size: number, step: ReturnType<typeof stepper>): string {
  const w = Math.min(a.w * 0.6, 340)
  const h = Math.min(a.h * 0.15, 54)
  const x = a.x + (a.w - w) / 2
  const y = a.y + a.h * 0.2
  const [one, two1, sum] = [step(0), step(1, 700, 600), step(2, 900)]
  const bar = (at: number, k: number, words: string, gone: boolean): string =>
    see(
      k,
      box(
        x,
        at,
        w,
        h,
        6,
        gone
          ? { fill: '#fff', ink: ROOT, w: 3, more: 'stroke-dasharray="9 7"' }
          : { fill: '#e5937f', ink: INK, w: 3 },
      ) +
        mid(
          [...(words ? [words] : []), ...two],
          x + w / 2,
          at + h / 2,
          Math.min(size * 1.3, h * 0.6),
          gone ? ROOT : INK,
        ),
    )
  const line: Script = [...two, ' − ', ...two, ' = ', '0']
  return (
    bar(y, one, '', false) +
    bar(y + h + size * 0.9 + (1 - two1) * -14, two1, '− ', true) +
    see(sum, mid(line, a.x + a.w / 2, y + 2 * h + size * 3.4, size * 1.7))
  )
}
/** A basket with its middle at x and its foot at y. */
function basket(
  x: number,
  y: number,
  w: number,
  h: number,
  fill: string,
  name: string,
  size: number,
): string {
  return (
    path(
      `M${f(x - w / 2)} ${f(y - h)}L${f(x - w * 0.41)} ${f(y)}H${f(x + w * 0.41)}L${f(x + w / 2)} ${f(y - h)}z`,
      { fill, ink: INK, w: 3 },
    ) +
    path(
      `M${f(x - w * 0.47)} ${f(y - h * 0.7)}H${f(x + w * 0.47)}M${f(x - w * 0.44)} ${f(y - h * 0.36)}H${f(x + w * 0.44)}`,
      { ink: 'rgba(60,35,30,.2)', w: 3 },
    ) +
    box(x - w * 0.53, y - h - 7, w * 1.06, 14, 7, { fill: '#c98f56', ink: INK, w: 2.6 }) +
    text(x, y + size * 1.05, size, name, { fill: WORD })
  )
}
const plate = (x: number, y: number, size: number, line: Script, ink: string): string => {
  const it = scriptSize(line, size)
  const [w, h] = [it.w + size * 0.7, Math.max(size * 1.6, it.up + it.down + size * 0.35)]
  return (
    box(x - w / 2, y - h / 2, w, h, size * 0.35, { fill: PAPER, ink: INK, w: 2.2 }) +
    mid(line, x, y, size, ink)
  )
}
function baskets(a: Area, size: number, step: ReturnType<typeof stepper>): string {
  const w = Math.min(a.w * 0.42, 230)
  const h = Math.min(a.h * 0.44, w * 0.72)
  const foot = a.y + (a.h + h) / 2 + size * 1.1
  const [l, r] = [a.x + a.w * 0.26, a.x + a.w * 0.74]
  const word = Math.min(size, (w * 0.98) / wide('irrational', 1))
  const s = Math.min(size * 1.15, w * 0.15)
  const drop = (i: number, x: number, y: number, inner: (y: number) => string): string => {
    const k = step(i, 380)
    return see(k, inner(y - (1 - k) * 26) + (x ? '' : ''))
  }
  const y0 = foot - h
  const pie = (y: number): string =>
    box(r + w * 0.2 - s * 0.85, y - s * 0.8, s * 1.7, s * 1.6, s * 0.35, {
      fill: PAPER,
      ink: INK,
      w: 2.2,
    }) + pi(r + w * 0.2, y, s * 1.1, ROOT)
  return (
    drop(0, l, y0 - s * 2.95, (y) => plate(l - w * 0.02, y, s, ['7'], PLAIN)) +
    drop(1, l, y0 - s * 1.22, (y) => plate(l - w * 0.24, y, s, third, PLAIN)) +
    drop(2, l, y0 - s * 1.0, (y) => plate(l + w * 0.2, y, s, ['0.25'], PLAIN)) +
    drop(3, r, y0 - s * 1.0, (y) => plate(r - w * 0.2, y, s, two, ROOT)) +
    drop(4, r, y0 - s * 1.0, pie) +
    basket(l, foot, w, h, '#a9cfc6', 'rational', word) +
    basket(r, foot, w, h, '#eeb5a4', 'irrational', word)
  )
}
function closed(a: Area, size: number, step: ReturnType<typeof stepper>): string {
  const s = Math.min(size * 1.55, a.w * 0.085, a.h * 0.13)
  const [w, h] = [Math.min(a.w * 0.94, s * 11), Math.min(a.h * 0.86, s * 8)]
  const [x, y] = [a.x + a.w / 2, a.y + a.h / 2 - s * 0.2]
  const line = (sign: string, top: string): readonly [Script, Script] => [
    [...third, ` ${sign} `, ...quarter, ' =', { gap: 0.5 }],
    [{ over: [top], under: ['12'] }],
  ]
  const row = (i: number, at: number, [left, right]: readonly [Script, Script]): string => {
    const [lw, rw] = [scriptSize(left, s).w, scriptSize(right, s).w]
    const from = x - (lw + rw) / 2
    return (
      see(step(i * 2), script(left, from, at, s)) +
      see(
        step(i * 2 + 1),
        box(from + lw - s * 0.2, at - s * 1.05, rw + s * 0.4, s * 2.1, s * 0.35, {
          fill: '#cfe6df',
          ink: PLAIN,
          w: 2.6,
        }) + script(right, from + lw, at, s, { ink: PLAIN }),
      )
    )
  }
  // The fence that nothing leaves.
  return (
    box(x - w / 2, y - h / 2, w, h, s * 1.3, { fill: '#f5efdf', ink: PLAIN, w: 5 }) +
    box(x - s * 2.6, y - h / 2 - s * 0.55, s * 5.2, s * 1.1, s * 0.4, {
      fill: PLAIN,
      ink: INK,
      w: 2.4,
    }) +
    text(x, y - h / 2, s * 0.68, 'rational', { fill: '#fff' }) +
    row(0, y - h * 0.17, line('+', '7')) +
    row(1, y + h * 0.24, line('×', '1'))
  )
}
function mixed(a: Area, size: number, step: ReturnType<typeof stepper>): string {
  const s = Math.min(size * 1.5, a.w * 0.08, a.h * 0.13)
  const x = a.x + a.w / 2
  const row = (
    i: number,
    y: number,
    line: Script,
    name: string,
    fill: string,
    ink: string,
  ): string => {
    const lw = scriptSize(line, s).w
    const nw = wide(name, s * 0.78) + s * 0.9
    const all = lw + s * 1.7 + nw
    const from = x - all / 2
    const k = step(i * 2 + 1)
    return (
      see(step(i * 2), script(line, from, y, s)) +
      see(
        k,
        path(
          `M${f(from + lw + s * 0.35)} ${f(y)}h${f(s * 0.9)}m${f(-s * 0.32)} ${f(-s * 0.28)}l${f(s * 0.32)} ${f(s * 0.28)}l${f(-s * 0.32)} ${f(s * 0.28)}`,
          {
            ink: INK,
            w: 3.4,
          },
        ) +
          box(from + lw + s * 1.7, y - s * 0.75, nw, s * 1.5, s * 0.45, {
            fill,
            ink: INK,
            w: 2.4,
          }) +
          text(from + lw + s * 1.7 + nw / 2, y, s * 0.78, name, { fill: ink }),
      )
    )
  }
  return (
    row(0, a.y + a.h * 0.32, [...two, ' + ', ...third], 'irrational', ROOT, '#fff') +
    row(
      1,
      a.y + a.h * 0.68,
      [{ root: '3' }, ' × ', { root: '3' }, ' = ', '3'],
      'rational',
      PLAIN,
      '#fff',
    )
  )
}

export const art: LessonArt = (book, page, a, t, calm) => {
  const step = stepper(t, calm)
  const size = Math.max(15, Math.min(26, a.w * 0.055, a.h * 0.085))
  if (book === 0)
    return page === 0
      ? across(a, size, step)
      : page === 1
        ? onLine(a, size, step)
        : away(a, size, step)
  return page === 0
    ? baskets(a, size, step)
    : page === 1
      ? closed(a, size, step)
      : mixed(a, size, step)
}
