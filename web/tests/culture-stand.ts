// What the Culture Room's two test files share (specs/stalls/w09-culture-room.md): its first rounds, what is right in one, worked
// out here and not as the game does it, and every way one can be set.
import { fit } from '../src/stalls/culture-room/plan.ts'
import type { Setting } from '../src/stalls/culture-room/growth.ts'
import { ROUNDS, type Night } from '../src/stalls/culture-room/rounds.ts'
import type { Level } from '../src/stalls/shop/climb.ts'
import { roundOf } from '../src/stalls/shop/state.ts'
import type { Edges, View } from '../src/town-games/stage.ts'

export type Size = readonly [w: number, h: number]

export function first(level: Level): Night {
  const n = roundOf(ROUNDS, { level, id: ROUNDS.fixed[level] })
  if (!n) throw new Error('no first round')
  return n
}
/** Halving back from what is needed, a step at a time. */
export function answer(n: Night): Setting {
  const { ladder } = n
  if (ladder) {
    let v = n.need
    for (let k = n.crewAt; k > 0; k -= n.cultures[0]?.double ?? 1) v /= 2
    const rungs = Array.from({ length: ladder.rungs }, (_, k) => n.need / 2 ** (ladder.first + k))
    return { at: [0], rung: rungs.indexOf(v) }
  }
  return {
    at: n.cultures.map((c) => {
      let at = n.crewAt
      for (let v = n.need; v > n.need / 2 ** c.halvings; v /= 2) at -= c.double
      return at - c.wait
    }),
    rung: 0,
  }
}
export function settings(n: Night): Setting[] {
  if (n.ladder) return Array.from({ length: n.ladder.rungs }, (_, rung) => ({ at: [0], rung }))
  const notches = Array.from({ length: n.crewAt + 1 }, (_, k) => k)
  return n.cultures.length === 1
    ? notches.map((k) => ({ at: [k], rung: 0 }))
    : notches.flatMap((a) => notches.map((b) => ({ at: [a, b], rung: 0 })))
}
export const NONE: Edges = { top: 0, right: 0, bottom: 0, left: 0 }
/** As the stage works it out (web/src/town-games/stage.ts). */
export function viewOf([w, h]: Size, safe: Edges = NONE): View {
  const [a, b] = fit(w, h, safe)
  const k = Math.min((w - safe.left - safe.right) / a, (h - safe.top - safe.bottom) / b)
  return {
    left: -safe.left / k,
    top: -safe.top / k,
    right: (w - safe.left) / k,
    bottom: (h - safe.top) / k,
    dp: 1 / k,
    tall: h > w,
    safe,
  }
}
