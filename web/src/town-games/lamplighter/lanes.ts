// The rules of Lamplighter (specs/games/w04-compass-point.md CO-101 to CO-107): lanes that are walked once each, and their lamps.
import { type Map, MAPS } from './maps.ts'

export interface Walk {
  readonly map: number
  /** Where Lewis set out from, or null while the player has still to pick it. */
  readonly start: number | null
  /** The lanes he has walked, one after another. */
  readonly way: readonly number[]
}
export const mapOf = (w: Walk): Map => MAPS[w.map] ?? (MAPS[0] as Map)
export const fresh = (map: number): Walk => ({ map, start: MAPS[map]?.home ?? null, way: [] })
export const NEW: Walk = fresh(0)
export const next = (w: Walk): Walk => fresh((w.map + 1) % MAPS.length)

/** The corner at the other end of a lane. */
export function over(m: Map, lane: number, corner: number): number | null {
  const l = m.lanes[lane]
  if (!l) return null
  return l.from === corner ? l.to : l.to === corner ? l.from : null
}
/** The corners he has been at, from the first to where he is. */
export function corners(w: Walk): number[] {
  if (w.start === null) return []
  const all = [w.start]
  for (const lane of w.way) all.push(over(mapOf(w), lane, all.at(-1) ?? 0) ?? 0)
  return all
}
export const where = (w: Walk): number | null => corners(w).at(-1) ?? null
/** The lanes he can still go by from where he is. */
export function open(w: Walk): number[] {
  const at = where(w)
  if (at === null) return []
  return mapOf(w).lanes.flatMap((_, i) => (!w.way.includes(i) && over(mapOf(w), i, at) !== null ? [i] : [])) // prettier-ignore
}
export const isDone = (w: Walk): boolean => w.way.length === mapOf(w).lanes.length
/** He has nowhere to go, and lamps are still dark. */
export const isStuck = (w: Walk): boolean => w.start !== null && !isDone(w) && open(w).length === 0

/** He sets out from a corner: only where the map leaves that to the player, and only before the first lane. */
export const setOut = (w: Walk, corner: number): Walk =>
  mapOf(w).home === null && !w.way.length && mapOf(w).corners[corner] ? { ...w, start: corner } : w
export const go = (w: Walk, lane: number): Walk =>
  open(w).includes(lane) ? { ...w, way: [...w.way, lane] } : w
/** CO-103: back by the lane he came, whose lamp goes out; from the first corner, where the player picked it, he is lifted off the map. */
export function back(w: Walk): Walk {
  if (w.way.length) return { ...w, way: w.way.slice(0, -1) }
  return mapOf(w).home === null ? { ...w, start: null } : w
}
export const canBack = (w: Walk): boolean => !isDone(w) && back(w) !== w && w.start !== null

/** Kept as `map:start:lane.lane.lane` (CO-107). */
export const write = (w: Walk): string => `${String(w.map)}:${w.start ?? ''}:${w.way.join('.')}`
export function read(text: string): Walk | null {
  const [, m, s, way] = /^(\d{1,2}):(\d{0,2}):([\d.]*)$/.exec(text) ?? []
  const map = MAPS[Number(m)]
  if (m === undefined || !map) return null
  let w = fresh(Number(m))
  if (map.home === null && s) w = setOut(w, Number(s))
  if ((w.start === null ? '' : String(w.start)) !== s) return null
  for (const lane of way ? way.split('.') : []) {
    const on = go(w, Number(lane))
    if (on === w) return null
    w = on
  }
  return w
}
