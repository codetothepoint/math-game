// CH-03: how what is aboard lies in its hold, ten by ten: ten crates are a row, ten rows are a layer, ten layers are a block.
import { path } from '../../town-games/draw.ts'
import { move } from '../shop/look.ts'
import { load, type Size } from '../shop/tens.ts'
import type { Plan } from './plan.ts'

/** Where one of a hold's loads lies: its front's lower left corner, and a crate's side. */
export interface Slot {
  readonly x: number
  readonly y: number
  readonly u: number
}
/** Blocks stand in as many rows as make them biggest. They only change with these many of them, so that they don't at every lift. */
const STEPS = [1, 2, 4, 6, 9, 12] as const
export const stepOf = (stacks: number): number => STEPS.find((c) => c >= stacks) ?? 12

function block(p: Plan, s: Size, i: number, many: number): Slot {
  const r = p.hold(s)
  const [w, h] = [r.w - 4, r.h - 5]
  const size = (cols: number): number => {
    const rows = Math.ceil(many / cols)
    return Math.min(p.u, w / (10 * cols + 3.4), h / (10 * rows + 3))
  }
  const cols = Array.from({ length: many }, (_, c) => c + 1).reduce((best, c) =>
    size(c) > size(best) + 0.01 ? c : best,
  )
  const u = size(cols)
  const wide = (10 * Math.min(cols, many) + 3.4) * u
  return {
    x: r.x + r.w / 2 - wide / 2 + (i % cols) * 10 * u,
    y: r.y + r.h - 5 - Math.floor(i / cols) * 10 * u,
    u,
  }
}
/** The place of the i-th of a size, where its blocks stand as `many` do. */
export function slot(p: Plan, s: Size, i: number, many = stepOf(1)): Slot {
  const { u: same, cx, floor, col } = p
  const { h } = p.hold(s)
  const tens = Math.floor(i / 10)
  const one = i % 10
  const y = floor - 5
  // Small things are seen from nearer by. Only where there are very many of them do they need to be smaller.
  if (s === 0) {
    const u = Math.min((col * 0.9) / 10.34, same * 1.5, (h - 8) / (many > 1 ? 10.4 : 7.4))
    return { x: cx(0) - 5.17 * u + one * u, y: y - tens * u, u }
  }
  // The first at the front and each next one behind it, so that however many there are, they stand on the floor together.
  if (s === 1) {
    const u = Math.min((col * 0.92) / 13.4, (h - 6) / (many > 1 ? 13 : 9.2))
    return { x: cx(1) - 6.7 * u + one * 0.34 * u, y: y - tens * u - one * 0.3 * u, u }
  }
  if (s === 3) return block(p, 3, i, many)
  const at = block(p, 2, tens, many)
  return { ...at, y: at.y - one * at.u }
}
/** How many blocks' room so many of a size take. */
export const stacksOf = (s: Size, n: number): number =>
  s === 3 ? n : s === 2 ? Math.ceil(n / 10) : n > (s === 1 ? 60 : 70) ? 2 : 1

const mix = (a: Slot, b: Slot, t: number): Slot => ({
  x: a.x + (b.x - a.x) * t,
  y: a.y + (b.y - a.y) * t,
  u: a.u + (b.u - a.u) * t,
})
/** While the blocks move closer to make room, they are on their way from one arrangement to the next. */
export interface Room {
  readonly from: number
  readonly to: number
  readonly t: number
}
export const at = (p: Plan, s: Size, i: number, r: Room): Slot =>
  r.t >= 1 || r.from === r.to
    ? slot(p, s, i, r.to)
    : mix(slot(p, s, i, r.from), slot(p, s, i, r.to), r.t)

/** Drawn big and made small, so that the lines of small ones are fine enough to count by. */
const DRAWN = 28
export const fine = (s: Size, x: number, y: number, u: number): string =>
  s > 1 ? load(s, x, y, u) : move(x, y, load(s, 0, 0, DRAWN), ` scale(${(u / DRAWN).toFixed(4)})`)

/** All of a hold's loads. A full ten is drawn as the bigger load it makes. The last one is `hop` over its place. */
export function pile(p: Plan, s: Size, n: number, r: Room, hop = 0): string {
  let html = ''
  const put = (size: Size, i: number): void => {
    const q = at(p, s, i, r)
    html += fine(size, q.x, i === n - 1 ? q.y - hop : q.y, q.u)
  }
  if (s === 3) {
    for (let i = 0; i < n; i++) put(3, i)
    return html
  }
  // The tenth crate is seen to land before the ten are a row.
  const tens = Math.floor((s === 0 && hop > 0 ? n - 1 : n) / 10)
  for (let t = 0; t < tens; t++) put((s + 1) as Size, t * 10)
  const loose = Array.from({ length: n - tens * 10 }, (_, i) => tens * 10 + i)
  for (const i of s === 1 ? loose.toReversed() : loose) put(s, i)
  return html
}
/** The hold's floor, as deep as a layer is. */
export function planks(p: Plan, s: Size): string {
  const r = p.hold(s)
  const back = 3 * p.u + 8
  const y = r.y + r.h
  const f = (v: number): string => v.toFixed(1)
  return path(
    `M${f(r.x)} ${f(y)}L${f(r.x + 9)} ${f(y - back)}H${f(r.x + r.w - 9)}L${f(r.x + r.w)} ${f(y)}Z`,
    { fill: '#93adbf', w: 0 },
  )
}
