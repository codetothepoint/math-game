// Level 4's paddock (specs/stalls/w04-paddock-builder.md PB-19): bare grass, a hedge for its near side, a rule along its foot, and a far side
// that is pulled along that.
import { box, INK, oval, path } from '../../town-games/draw.ts'
import { widthOf } from '../bakery/view/writing.js'
import type { Rect } from '../shop/kind.ts'
import { GIVEN, MADE, sign, words } from '../shop/look.ts'
import { at } from './beasts.ts'
import { down, post, tag, yards } from './fence.ts'
import type { Ground } from './plan.ts'
import { RULE } from './rounds.ts'
import { yardsOf } from './words.ts'

const f = (v: number): string => String(Math.round(v * 10) / 10)

/** The hedge, so many yards long, its right side at x. */
export function hedge(g: Ground, long: number): string {
  const [h, w] = [long * g.s, 24]
  const [x, y] = [g.x - w, g.foot - h]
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
/** Its length, on it. */
export function hedgeTag(g: Ground, long: number): string {
  const text = yardsOf(long)
  const w = widthOf(text, 14, 700) + 11
  const [x, y] = [g.x - 22, g.foot - (long * g.s) / 2]
  return (
    box(x - w / 2, y - 11, w, 22, 7, { fill: '#fffef8', ink: '#235f2c', w: 2.4 }) +
    sign(x, y, text, 14, GIVEN)
  )
}
/** The ground as far as the rule goes, and what of it is between the hedge and the far side. */
export function bare(g: Ground, long: number, far: number): string {
  const [w, h] = [far * g.s, long * g.s]
  const y = g.foot - h
  let tufts = ''
  const many = Math.round(far * long * 0.32)
  for (let i = 0; i < many; i++) {
    const [a, b] = [
      ((i * 0.6180339 + 0.21) % 1) * (w - 12) + 6,
      ((i * 0.7548777 + 0.4) % 1) * (h - 16) + 13,
    ]
    tufts += `M${f(g.x + a)} ${f(y + b)}q-2.6 -2.6 -3.4 -6.4m3.4 6.4v-9m0 9q2.6 -2.6 3.4 -6.4`
  }
  return (
    box(g.x, y, RULE * g.s, h, 2, { fill: '#b9e694', w: 0 }) +
    path(`M${f(g.x)} ${f(y)}h${f(RULE * g.s)}v${f(h)}h${f(-RULE * g.s)}`, {
      ink: '#fdfff6',
      w: 3,
      more: 'stroke-dasharray="9 8"',
    }) +
    box(g.x, y, w, h, 0, { fill: '#5fba46', w: 0 }) +
    path(tufts, { ink: '#3c8f2c', w: 1.7 }) +
    path(`M${f(g.x)} ${f(y)}h${f(w)}M${f(g.x)} ${f(g.foot)}h${f(w)}`, { ink: '#3f8a2d', w: 2.6 })
  )
}
/** The rule from the hedge on, marked in yards. */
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
  const left = g.x + 2.5 * g.s
  return (
    box(g.x - 9, y, RULE * g.s + 18, h, 5, { fill: '#ffe49a', ink: '#8a5a10', w: 2.6 }) +
    box(g.x, y + 1.6, far * g.s, 5.4, 0, { fill: '#7cc1ff', w: 0 }) +
    path(small + big, { ink: '#5a3a08', w: 1.8 }) +
    names +
    sign(left, y + 17.4, 'yards', 13.4, '#7a4a08')
  )
}
/** The far side: a fence as long as the hedge, with its number on it. */
export function farSide(g: Ground, long: number, far: number, n: number): string {
  const x = g.x + far * g.s
  const y = g.foot - long * g.s
  return (
    post(x, y, g.s) +
    down(x, y, long, g.s) +
    post(x, g.foot + 2, g.s) +
    path(`M${f(x)} ${f(g.foot + 3)}l-5 6h10Z`, { fill: MADE, ink: MADE, w: 1 }) +
    tag(x, y - 6, n, 14)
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
export { at, words, yards }
