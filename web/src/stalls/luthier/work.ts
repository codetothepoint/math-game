// What the player has made of a round at the Luthier, as it is kept (specs/stalls/w09-luthier.md LU-03, LU-05, LU-23 to LU-25,
// specs/stalls/w04-octus-shops.md SH-50): every move gives new work, or the same where the thing goes back. What is kept may be
// anything at all, so it is played again a piece at a time, and what doesn't fit the round gives a fresh one.
import { hasRoom, judge, type Work } from './fit.ts'
import { widthOf, type LuthierRound } from './rounds.ts'

export type { FretWork, SlotWork, TrayWork, Work } from './fit.ts'

export function fresh(r: LuthierRound): Work {
  const start = { id: r.id, placed: [] }
  if (r.kind === 'slot') return { ...start, kind: 'slot', cant: false }
  return r.kind === 'tray' ? { ...start, kind: 'tray', square: null } : { ...start, kind: 'frets' }
}

/** Whether a piece of the rack, or a card, would go in now (LU-03, LU-25). */
export function goesIn(r: LuthierRound, work: Work, i: number): boolean {
  if (work.placed.includes(i)) return false
  if (r.kind === 'frets') return r.cards[i] !== undefined && work.placed.length < r.jumps
  const piece = r.rack[i]
  return piece !== undefined && hasRoom(r, work, piece)
}
/** LU-03: after what is there. The same work where it goes back. A piece in the slot takes back "Can't be done" (LU-23). */
export function place(r: LuthierRound, work: Work, i: number): Work {
  if (!goesIn(r, work, i)) return work
  const placed = [...work.placed, i]
  return work.kind === 'slot' ? { ...work, placed, cant: false } : { ...work, placed }
}
/** LU-03: the rest close up. */
export const takeOut = (work: Work, i: number): Work =>
  work.placed.includes(i) ? { ...work, placed: work.placed.filter((k) => k !== i) } : work
/** A tap: in where it is out, and out where it is in. */
export const tap = (r: LuthierRound, work: Work, i: number): Work =>
  work.placed.includes(i) ? takeOut(work, i) : place(r, work, i)

/** LU-24: whether the square's diamond goes in, in place of the one there. */
export function turnsIn(r: LuthierRound, work: Work, i: number): boolean {
  const square = r.kind === 'tray' ? r.squares[i] : undefined
  if (!square || work.kind !== 'tray' || work.square === i) return false
  return hasRoom(r, { ...work, square: null }, widthOf(square))
}
/** LU-24: a tap on a square: its diamond goes in, or out where it is in. The same work where it goes back. */
export function turn(r: LuthierRound, work: Work, i: number): Work {
  if (work.kind !== 'tray') return work
  if (work.square === i) return { ...work, square: null }
  return turnsIn(r, work, i) ? { ...work, square: i } : work
}
/** LU-23: "Can't be done" empties the slot and lights up, and goes out again. Only level 3 has it. */
export const hasCant = (r: LuthierRound): boolean => r.level === 3
export const sayCant = (r: LuthierRound, work: Work): Work =>
  hasCant(r) && work.kind === 'slot' ? { ...work, placed: [], cant: !work.cant } : work

/** LU-05: a piece in the slot, or that it can't be done; a diamond with it at level 4; every jump at level 5. */
export function ready(r: LuthierRound, work: Work): boolean {
  if (r.kind === 'frets') return work.placed.length === r.jumps
  if (work.kind === 'tray' && work.square === null) return false
  return work.placed.length > 0 || (work.kind === 'slot' && work.cant)
}

/** HS-12: what Again starts with: the round as it was left after a miss, and from the start after a right one. */
export const again = (r: LuthierRound, work: Work): Work | null =>
  judge(r, work).right ? null : work

type Obj = Record<string, unknown>
const obj = (x: unknown): Obj | null =>
  typeof x === 'object' && x !== null && !Array.isArray(x) ? (x as Obj) : null
export function restore(r: LuthierRound, x: unknown): Work {
  const start = fresh(r)
  const o = obj(x)
  if (o?.['kind'] !== r.kind || o['id'] !== r.id || !Array.isArray(o['placed'])) return start
  const [square, cant] = [o['square'], o['cant']]
  let work = start
  if (r.kind === 'tray' && square !== null) {
    work = typeof square === 'number' ? turn(r, work, square) : work
    if (work === start) return start
  }
  if (cant === true) work = sayCant(r, work)
  const kept: readonly unknown[] = o['placed']
  for (const i of kept) {
    const next = typeof i === 'number' ? place(r, work, i) : work
    // What couldn't have been made isn't guessed at.
    if (next === work) return start
    work = next
  }
  return work
}
