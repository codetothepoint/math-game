// The mole of Surveyor's Tent after Dig there (specs/stalls/w04-surveyors-tent.md SV-18, SV-19): where it was told to go, and how it gets there.
import { lerp } from '../../town-games/stage.ts'
import { INSET } from './field.ts'
import { chest, JUNK, type Junk } from './finds.ts'
import { along, apart, cross, type Spot } from './lay.ts'
import { mole, mound } from './mole.ts'
import { at } from './pen.ts'
import type { Plan } from './plan.ts'
import { writes, written, type Find, type Work } from './rounds.ts'

/** Where the two directions that were written cross, or null where they don't, in the field (SV-18). */
export function told(p: Plan, f: Find, w: Work): Spot | null {
  const all = f.marks.flatMap((_, i) => {
    const d = writes(f, i) ? w.wrote[i] : f.job === 'mixed' && i === 0 ? written(f, i) : null
    return typeof d === 'number' ? [[i, d] as const] : []
  })
  const [a, b] = all
  const [from, to] = [p.marks[a?.[0] ?? -1], p.marks[b?.[0] ?? -1]]
  if (!a || !b || !from || !to) return null
  const x = cross(from, a[1], to, b[1])
  if (!x || x[0] < p.mark || x[1] < p.mark) return null
  const spot = along(from, a[1], x[0])
  const { field: q } = p
  return spot.x < q.x + INSET ||
    spot.x > q.x + q.w - INSET ||
    spot.y < q.y + INSET ||
    spot.y > q.y + q.h - INSET
    ? null
    : spot
}

/** The mole on its way under the grass, and where it comes up. */
export interface Digger {
  /** From 0 to 1: gone down, along, up again, and how much of what was written is drawn. */
  sunk: number
  way: number
  up: number
  dash: number
}
export function moleNow(
  p: Plan,
  t: number,
  how: {
    readonly digger: Digger
    /** Which chest is in sight, and the number on it. */
    readonly seen: number
    readonly no: string
    readonly to: Spot | null
    /** It is right. */
    readonly well: boolean
    readonly old: Junk
    readonly calm: boolean
  },
): string {
  const { digger, seen, no, to, well, old, calm } = how
  if (seen < 0) return ''
  const k = Math.max(0.8, Math.min(1.25, p.r / 76))
  const { mole: hill } = p
  const c = p.chests[seen]
  let s = ''
  // The chest that is in sight stands where it is until the mole lifts it.
  if (c && !(well && digger.up > 0)) s += at(c.x, c.y + p.chest * 0.42, chest(0, no), p.chest / 30)
  if (to) {
    const far = apart(hill, to)
    const many = Math.max(2, Math.floor(far / 30))
    for (let i = 1; i < many; i++)
      if (digger.way * many > i)
        s += at(lerp(hill.x, to.x, i / many), lerp(hill.y, to.y + 8, i / many), mound(0.34), k)
    if (hill.shown)
      s += at(hill.x, hill.y, digger.sunk < 1 ? mole('ask', 1 - digger.sunk) : mound(0.8), k)
    if (digger.up > 0) {
      const up = digger.up + Math.sin(digger.up * Math.PI) * 0.16
      const bob = calm || digger.up < 1 ? 0 : Math.sin(t * 5) * 0.03
      s += at(
        Math.max(p.field.x + 34 * k, Math.min(p.field.x + p.field.w - 34 * k, to.x)),
        Math.min(p.field.y + p.field.h - 6, Math.max(to.y + 20 * k, p.field.y + 90 * k)),
        mole('hold', up + bob, well ? chest(0, no) : JUNK[old], well),
        k,
      )
    }
    return s
  }
  const up = digger.up > 0 ? digger.up : 1 - digger.sunk
  if (hill.shown || digger.up > 0)
    s += at(hill.x, hill.y, mole(digger.up > 0 ? 'shrug' : 'ask', up), k)
  return s
}
