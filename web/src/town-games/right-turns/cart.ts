// The rules of Right turns only (specs/games/w04-compass-point.md CO-901 to CO-908): a cart that goes straight on or turns right.
import { type Order, ORDERS, WAYS } from './orders.ts'

/** A step: straight on, or round to the right and on. */
export type Step = 'on' | 'right'
/** At a crossing, and which of the four ways the cart looks. */
export type Spot = readonly [x: number, y: number, way: number]
export interface Trip {
  readonly order: number
  readonly steps: readonly Step[]
}
export const fresh = (order: number): Trip => ({ order, steps: [] })
export const NEW: Trip = fresh(0)
export const orderOf = (t: Trip): Order => ORDERS[t.order] ?? (ORDERS[0] as Order)
/** CO-904: the next one, and after the last the first comes round again. */
export const next = (t: Trip): Trip => fresh((t.order + 1) % ORDERS.length)

/** Whether a lane goes from a crossing that way. */
export function lane(o: Order, x: number, y: number, way: number): boolean {
  const [dx, dy] = WAYS[way] ?? [0, 0]
  const [u, v] = [x + dx, y + dy]
  if (u < 0 || v < 0 || u >= o.w || v >= o.h) return false
  const [a, b] = dx + dy > 0 ? [[x, y], [u, v]] : [[u, v], [x, y]] // prettier-ignore
  return !o.shut.includes(`${a.join()}-${b.join()}`)
}
/** Where a step goes from a crossing, or null where there is no lane. */
export function step(o: Order, [x, y, way]: Spot, s: Step): Spot | null {
  const turned = s === 'right' ? (way + 1) % 4 : way
  const [dx, dy] = WAYS[turned] ?? [0, 0]
  return lane(o, x, y, turned) ? [x + dx, y + dy, turned] : null
}
/** Every crossing it has been at, from the first to where it is. */
export function spots(t: Trip): Spot[] {
  const all: Spot[] = [orderOf(t).from]
  for (const s of t.steps) all.push(step(orderOf(t), all.at(-1) as Spot, s) ?? (all.at(-1) as Spot))
  return all
}
export const where = (t: Trip): Spot => spots(t).at(-1) as Spot
export function isDone(t: Trip): boolean {
  const [x, y] = where(t)
  const [u, v] = orderOf(t).to
  return x === u && y === v
}
/** CO-902: the steps that are open from here. None once the ice cream is there. */
export const ways = (t: Trip): Step[] =>
  isDone(t) ? [] : (['on', 'right'] as const).filter((s) => step(orderOf(t), where(t), s))
export const isStuck = (t: Trip): boolean => !isDone(t) && ways(t).length === 0
export const go = (t: Trip, s: Step): Trip =>
  ways(t).includes(s) ? { ...t, steps: [...t.steps, s] } : t
/** CO-903: a step back, and all of them. */
export const back = (t: Trip): Trip => (t.steps.length ? { ...t, steps: t.steps.slice(0, -1) } : t)
export const over = (t: Trip): Trip => (t.steps.length ? fresh(t.order) : t)

/** Kept as `order:steps`, each step a letter: o for on, r for right (CO-908). */
export const write = (t: Trip): string => `${String(t.order)}:${t.steps.map((s) => s[0]).join('')}`
export function read(text: string): Trip | null {
  const [, order, steps = ''] = /^(\d{1,2}):([or]*)$/.exec(text) ?? []
  if (order === undefined || !ORDERS[Number(order)]) return null
  let t = fresh(Number(order))
  for (const s of steps) {
    const on = go(t, s === 'o' ? 'on' : 'right')
    if (on === t) return null
    t = on
  }
  return t
}
