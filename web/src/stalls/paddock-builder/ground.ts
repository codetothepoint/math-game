// Level 4's paddock (specs/stalls/w04-paddock-builder.md PB-19): a hedge at its left, a rule along its foot, a side that is pulled along that,
// and light pickets where the rest of the fence will be.
import { box, INK, oval, path } from '../../town-games/draw.ts'
import { widthOf } from '../bakery/view/writing.js'
import type { Rect } from '../shop/kind.ts'
import { GIVEN, MADE, sign } from '../shop/look.ts'
import { across, down, post, WIRE, WOOD } from './fence.ts'
import type { Ground } from './plan.ts'
import { RULE } from './rounds.ts'
import { yardsOf } from './words.ts'

const f = (v: number): string => String(Math.round(v * 10) / 10)

/** How far behind the fence's own line the hedge is. */
const BEHIND = 9
/** The hedge, so many yards long, a little to the left of where the fence goes. */
export function hedge(g: Ground, long: number): string {
  const [h, w] = [long * g.s, 24]
  const [x, y] = [g.x - BEHIND - w, g.foot - h]
  let right = ''
  let left = ''
  const n = Math.max(4, Math.round(h / 15))
  const u = h / n
  for (let i = 0; i < n; i++) right += `q9 ${f(u / 2)} 0 ${f(u)}`
  for (let i = 0; i < n; i++) left += `q-9 ${f(-u / 2)} 0 ${f(-u)}`
  let leaves = ''
  for (let i = 0; i < n * 2; i++) {
    const [a, b] = [x + 4 + ((i * 0.618) % 1) * (w - 10), y + 5 + (i / (n * 2)) * (h - 8)]
    leaves += `M${f(a)} ${f(b)}q3.4 -4.4 6.8 0`
  }
  let buds = ''
  for (let i = 0; i < n; i += 2)
    buds += oval(x + 5 + ((i * 0.37) % 1) * (w - 9), y + (i + 0.6) * u, 2.6, 2.6, {
      fill: '#ff8fb3',
      w: 1.2,
    })
  return (
    path(`M${f(x)} ${f(y)}q${f(w / 2)} -9 ${f(w)} 0${right}q${f(-w / 2)} 7 ${f(-w)} 0${left}Z`, {
      fill: '#2f8f3f',
      w: 3,
    }) +
    path(leaves, { ink: '#66c06a', w: 2.4 }) +
    buds
  )
}
/** Where its length stands. */
export function hedgeBox(g: Ground, long: number): Rect {
  const [w, h] = [widthOf('yards', 14, 700) + 12, 40]
  const right = Math.min(g.x - BEHIND - 8, g.x + g.s - 34)
  return { x: right - w, y: g.foot - (long * g.s) / 2 - h / 2, w, h }
}
/** Its length, in two rows at its left, clear of the grip even where that is nearest. */
export function hedgeTag(g: Ground, long: number): string {
  const r = hedgeBox(g, long)
  const [x, y] = [r.x + r.w / 2, r.y + r.h / 2]
  return (
    box(r.x, r.y, r.w, r.h, 8, { fill: '#fffef8', ink: '#235f2c', w: 2.4 }) +
    sign(x, y - 8.4, String(long), 17, GIVEN) +
    sign(x, y + 9, 'yards', 14, GIVEN)
  )
}
/** The grass between the hedge and the side that is pulled. All beyond it is only the lawn. */
export function bare(g: Ground, long: number, far: number): string {
  const [w, h] = [far * g.s, long * g.s]
  const y = g.foot - h
  let tufts = ''
  const many = Math.round(far * long * 0.32)
  for (let i = 0; i < many; i++) {
    const [a, b] = [
      ((i * 0.7548777 + 0.21) % 1) * (w - 12) + 6,
      ((i * 0.5698403 + 0.4) % 1) * (h - 16) + 13,
    ]
    tufts += `M${f(g.x + a)} ${f(y + b)}q-2.6 -2.6 -3.4 -6.4m3.4 6.4v-9m0 9q2.6 -2.6 3.4 -6.4`
  }
  return box(g.x, y, w, h, 0, { fill: '#5fba46', w: 0 }) + path(tufts, { ink: '#3c8f2c', w: 1.7 })
}
/** The rule from the hedge on, marked in yards. What it measures in is on an end of its own, before the 0. */
export function rule(g: Ground, far: number): string {
  const [y, h] = [g.foot + 7, 26]
  let small = ''
  let big = ''
  let names = ''
  for (let i = 0; i <= RULE; i++) {
    const x = g.x + i * g.s
    if (i % 5) small += `M${f(x)} ${f(y + 1)}v6`
    else {
      big += `M${f(x)} ${f(y + 1)}v9`
      names += sign(x, y + 17.4, String(i), 13.4, INK)
    }
  }
  const [from, end] = [g.x - 62, g.x - 11]
  const right = g.x + RULE * g.s + 11
  return (
    box(from, y, right - from, h, 5, { fill: '#ffe49a', w: 0 }) +
    path(`M${f(end)} ${f(y)}H${f(from + 5)}q-5 0 -5 5v${f(h - 10)}q0 5 5 5H${f(end)}Z`, {
      fill: '#8a5a10',
      w: 0,
    }) +
    box(g.x, y + 1.6, far * g.s, 5.4, 0, { fill: '#7cc1ff', w: 0 }) +
    box(from, y, right - from, h, 5, { ink: '#8a5a10', w: 2.6 }) +
    path(small + big, { ink: '#5a3a08', w: 1.8 }) +
    names +
    sign((from + end) / 2, y + h / 2, 'yards', 14, '#fff4d2')
  )
}
/**
 * The fence round the paddock from `a` to `b` yards of the way: down along the hedge first, along the rule, up the other side, and back
 * along the top. `back` is behind who is in it.
 */
export function stretch(
  g: Ground,
  long: number,
  far: number,
  a: number,
  b: number,
): { back: string; front: string } {
  const { x, foot, s } = g
  const [top, right] = [foot - long * s, x + far * s]
  const part = (from: number, most: number): readonly [number, number] => {
    const [p, q] = [a - from, b - from].map((v) => Math.max(0, Math.min(most, v)))
    return [p ?? 0, (q ?? 0) - (p ?? 0)]
  }
  const [p, q, u, v] = [
    part(0, long),
    part(long, far),
    part(long + far, long),
    part(2 * long + far, far),
  ]
  const at = (n: number): boolean => a <= n && b >= n && b > a
  return {
    back:
      (at(0) ? post(x, top, s) : '') +
      (at(2 * long + far) ? post(right, top, s) : '') +
      across(right - (v[0] + v[1]) * s, top, v[1], s),
    front:
      down(x, top + p[0] * s, p[1], s) +
      down(right, foot - (u[0] + u[1]) * s, u[1], s) +
      across(x + q[0] * s, foot, q[1], s) +
      (at(long) ? post(x, foot + 1, s) : '') +
      (at(long + far) ? post(right, foot + 1, s) : ''),
  }
}
/** The fence's own colors, much lighter. */
const LIGHT: Readonly<Record<string, string>> = {
  [WOOD.fill]: '#fff8e6',
  [WOOD.edge]: '#b39468',
  [WOOD.post]: '#f3e0bd',
  [WIRE]: '#bcc4c4',
  '#eab377': '#fffaf0',
}
/** What of the fence isn't there yet, in light pickets. `done`: how many yards of it are. */
export function pale(
  g: Ground,
  long: number,
  far: number,
  done = 0,
): { back: string; front: string } {
  const { back, front } = stretch(g, long, far, done, 2 * (long + far))
  const light = (s: string): string => s.replace(/#[0-9a-f]{6}/g, (c) => LIGHT[c] ?? c)
  return { back: light(back), front: light(front) }
}
/** The side that is pulled, as long as the hedge, and where it stands on the rule. */
export function farSide(g: Ground, long: number, far: number): string {
  const x = g.x + far * g.s
  const y = g.foot - long * g.s
  return (
    post(x, y, g.s) +
    down(x, y, long, g.s) +
    post(x, g.foot + 2, g.s) +
    path(`M${f(x)} ${f(g.foot + 3)}l-5 6h10Z`, { fill: MADE, ink: MADE, w: 1 })
  )
}
/** − and +, and the number between them. */
export function stepper(
  less: Rect,
  count: Rect,
  more: Rect,
  n: number,
  can: readonly [boolean, boolean],
): string {
  const press = (r: Rect, plus: boolean, on: boolean): string => {
    const [cx, cy] = [r.x + r.w / 2, r.y + r.h / 2 - 2]
    return (
      `<g opacity="${on ? '1' : '.42'}">` +
      box(r.x, r.y + 5, r.w, r.h - 5, 13, { fill: '#17558f', w: 0 }) +
      box(r.x, r.y, r.w, r.h - 5, 13, { fill: '#3f8fdc', w: 0 }) +
      path(`M${f(r.x + 11)} ${f(r.y + 5)}h${f(r.w - 22)}`, { ink: 'rgba(255,255,255,.5)', w: 3 }) +
      path(`M${f(cx - 9)} ${f(cy)}h18${plus ? `M${f(cx)} ${f(cy - 9)}v18` : ''}`, {
        ink: '#fff',
        w: 5.4,
      }) +
      '</g>'
    )
  }
  return (
    press(less, false, can[0]) +
    box(count.x, count.y, count.w, count.h - 4, 11, { fill: '#fffef8', ink: MADE, w: 3 }) +
    sign(count.x + count.w / 2, count.y + count.h / 2 - 2, yardsOf(n), 22, MADE) +
    press(more, true, can[1])
  )
}
