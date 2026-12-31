// The rules of the three sticks (specs/games/w04-fairgrounds.md FF-201 to FF-206): sticks of 9, 3 and 1 feet, laid end to end or
// turned back.
export const STICKS = [9, 3, 1] as const
/** How long the vegetables are, one after another (FF-205). */
export const LENGTHS = [4, 2, 8, 7, 5, 10, 12, 6, 11, 13, 3, 9, 1] as const
/** A stick on the ground: which, and whether it goes on from where the last one ends, or back. */
export interface Laid {
  readonly stick: number
  readonly way: 1 | -1
}
export interface Row {
  /** Which vegetable. */
  readonly veg: number
  readonly laid: readonly Laid[]
}
export const NEW: Row = { veg: 0, laid: [] }
export const next = (r: Row): Row => ({ veg: (r.veg + 1) % LENGTHS.length, laid: [] })
export const lengthOf = (r: Row): number => LENGTHS[r.veg] ?? 1
export const longOf = (stick: number): number => STICKS[stick] ?? 0

/** Where each stick begins and ends, in feet from the start. */
export function spans(laid: readonly Laid[]): { readonly from: number; readonly to: number }[] {
  let at = 0
  return laid.map(({ stick, way }) => {
    const from = at
    at += longOf(stick) * way
    return { from, to: at }
  })
}
export const endOf = (laid: readonly Laid[]): number => spans(laid).at(-1)?.to ?? 0
export const isDone = (r: Row): boolean => r.laid.length > 0 && endOf(r.laid) === lengthOf(r)
/** None of it passes the start. */
export const isGood = (laid: readonly Laid[]): boolean => spans(laid).every((s) => s.to >= 0)
/** One that would pass the start turns round (FF-203). */
export function mend(laid: readonly Laid[]): Laid[] {
  let at = 0
  return laid.map((l) => {
    const way = at + longOf(l.stick) * l.way < 0 ? 1 : l.way
    at += longOf(l.stick) * way
    return { stick: l.stick, way }
  })
}

export const isLaid = (r: Row, stick: number): boolean => r.laid.some((l) => l.stick === stick)
/** Takes one off the ground; those after it close up. */
export const lift = (r: Row, stick: number): Row =>
  isLaid(r, stick) ? { ...r, laid: mend(r.laid.filter((l) => l.stick !== stick)) } : r
/** Which ways a lifted stick can go from where the last one ends (FF-202). */
export const ways = (r: Row, stick: number): (1 | -1)[] =>
  endOf(r.laid) >= longOf(stick) ? [1, -1] : [1]
/** Lays a stick at the end, wherever it was before. */
export function lay(r: Row, stick: number, way: 1 | -1): Row {
  const rest = lift(r, stick)
  const to = ways(rest, stick).includes(way) ? way : 1
  return { ...rest, laid: [...rest.laid, { stick, way: to }] }
}
/** A tap: from the rack it goes on; on the ground it turns round, or off to the rack where that would pass the start. */
export function tap(r: Row, stick: number): Row {
  if (!isLaid(r, stick)) return lay(r, stick, 1)
  const turned = r.laid.map((l): Laid => (l.stick === stick ? { stick, way: l.way === 1 ? -1 : 1 } : l)) // prettier-ignore
  return isGood(turned) ? { ...r, laid: turned } : lift(r, stick)
}

const feet = (n: number): string => `${String(n)} ${n === 1 ? 'foot' : 'feet'}`
/** What was laid, written once: `9 − 3 + 1 = 7 feet` (FF-204). One stick by itself is only named. */
export function sum(r: Row): string {
  const all = r.laid
    .map((l, i) => `${i ? (l.way > 0 ? ' + ' : ' − ') : ''}${String(longOf(l.stick))}`)
    .join('')
  return r.laid.length > 1 ? `${all} = ${feet(endOf(r.laid))}` : feet(endOf(r.laid))
}
export const saidLength = feet

/** Kept as `vegetable:sticks`, each its length with a sign (FF-206). */
export const write = (r: Row): string =>
  `${String(r.veg)}:${r.laid.map((l) => `${l.way > 0 ? '+' : '-'}${String(longOf(l.stick))}`).join('')}`
export function read(text: string): Row | null {
  const [, n, all = ''] = /^(\d{1,2}):((?:[+-][139]){0,3})$/.exec(text) ?? []
  if (n === undefined || !LENGTHS[Number(n)]) return null
  const laid = [...all.matchAll(/([+-])(\d)/g)].map(([, sign, long]): Laid => ({
    stick: STICKS.findIndex((s) => s === Number(long)),
    way: sign === '+' ? 1 : -1,
  }))
  if (new Set(laid.map((l) => l.stick)).size !== laid.length || !isGood(laid)) return null
  return { veg: Number(n), laid }
}
