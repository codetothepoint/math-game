// What is under a stage or a track once it is known how long everything is (specs/stalls/w04-festival-planner.md FV-10): the time or the
// distance at each end, and a bracket for what is missing or too much.
import { path } from '../../town-games/draw.ts'
import { widthOf } from '../bakery/view/writing.js'
import type { BoardAt } from './plan.ts'
import { part, type Script } from './timing.ts'
import { tag } from './ticket.ts'
import { comma } from '../shop/tens.ts'
import { clock, offOf } from './words.ts'

const n = (v: number): string => String(Math.round(v * 10) / 10)
export interface Scale {
  /** Where nothing is, and units to one of the smaller unit. */
  readonly x: number
  readonly z: number
  readonly end: number
}
/** A board's tickets as wide as they are long. With too much on it, what fills it leaves room for that. */
const RUNUP = 25
export function scaleOf(s: Script, at: BoardAt, b: number, dp: number): Scale {
  const cap = s.j.boards[b]?.cap ?? 1
  const sum = s.v.sums[b] ?? 0
  // A track goes on a little past its finish.
  const race = s.j.kind === 'race'
  const x = race ? at.all.x + RUNUP * dp : at.in.x
  const w = race ? at.all.w - (RUNUP + 9) * dp - Math.max(34 * dp, at.in.h * 0.36) : at.in.w
  const z = sum > cap ? Math.min((w * 0.84) / cap, w / (sum * 1.02)) : w / cap
  return { x, z, end: x + cap * z }
}

interface Mark {
  readonly m: number
  readonly at: number
  readonly text: string
  readonly w: number
  readonly mid: number
  readonly x: number
  /** Under the others, where it would lie over the one before it. */
  readonly row: 0 | 1
}
function markers(s: Script, at: BoardAt, b: number, dp: number): readonly Mark[] {
  const { j } = s
  const { x, z } = scaleOf(s, at, b, dp)
  const { from = 0, cap = 0 } = j.boards[b] ?? {}
  const name = (m: number): string =>
    j.kind === 'race' ? (m === 0 ? 'Start' : `${comma(m)} m`) : clock(from + m)
  const early = s.curtain.at + 0.3
  const all = [
    { m: 0, at: early },
    ...s.turns.filter((q) => q.b === b).map((q) => ({ m: q.from + q.n, at: q.at + q.for * 0.8 })),
  ]
  if (!all.some((q) => q.m === cap)) all.push({ m: cap, at: early })
  // The ends come first. One in between that has no room in either row is left out.
  const ends = [cap, 0, s.v.sums[b] ?? 0]
  const rank = (m: number): number => (ends.includes(m) ? ends.indexOf(m) : 9)
  const taken: Mark[] = []
  return all
    .sort((a, c) => rank(a.m) - rank(c.m) || a.m - c.m)
    .flatMap((q) => {
      const text = name(q.m)
      const w = widthOf(text, SIZE * dp, 700) + SIZE * 0.8 * dp
      const out = (at.apart ? -1 : 4) * dp
      const [lo, hi] = [at.all.x - out + w / 2, at.all.x + at.all.w + out - w / 2]
      const mid = Math.max(lo, Math.min(hi, x + q.m * z))
      const free = (r: 0 | 1): boolean =>
        taken.every((o) => o.row !== r || Math.abs(o.mid - mid) > (o.w + w) / 2 + 2 * dp)
      const row = free(0) ? 0 : free(1) ? 1 : null
      if (row === null) return []
      const mark: Mark = { ...q, text, w, mid, x: x + q.m * z, row }
      taken.push(mark)
      return [mark]
    })
}
const SIZE = 14
/** How high all of this is under a board, in dp. */
export const under = (s: Script, at: BoardAt, b: number, dp: number): number =>
  24 + (markers(s, at, b, dp).some((m) => m.row) ? 21 : 0) + (s.v.ends[b] === 'just' ? 0 : 30)

export function marks(s: Script, at: BoardAt, b: number, t: number, dp: number): string {
  const { j, v } = s
  const { x, z, end } = scaleOf(s, at, b, dp)
  const cap = j.boards[b]?.cap ?? 0
  const sum = v.sums[b] ?? 0
  const y = at.all.y + at.all.h + 13 * dp
  const all = markers(s, at, b, dp)
  const seen = (m: Mark): number => Math.round(part(t, { at: m.at, for: 0.2 }) * 4) / 4
  const top = at.all.y + at.all.h - 2 * dp
  let [stems, tags] = ['', '']
  for (const m of all) {
    const k = seen(m)
    if (k <= 0) continue
    const my = y + m.row * 21 * dp
    const goal = m.m === cap
    stems += `<g opacity="${n(k)}">${path(`M${n(m.x)} ${n(top)}V${n(my - 6 * dp)}`, { ink: '#4a2318', w: 3 * dp })}</g>`
    const look =
      goal && sum === cap
        ? { fill: '#c9f0c4', edge: '#2f8f3e' }
        : goal
          ? { fill: '#ffe493', edge: '#a8720f' }
          : { fill: '#fffaf0', edge: '#4a2318' }
    tags += `<g opacity="${n(k)}">${tag(m.mid, my, SIZE * dp, m.text, look)}</g>`
  }
  let out = stems + tags
  const off = sum - cap
  const e = s.ends[b]
  const k = e ? Math.round(part(t, { at: e.at + 0.1, for: 0.35 }) * 5) / 5 : 0
  if (off !== 0 && k > 0) {
    const [a, c] = [Math.min(end, x + sum * z), Math.max(end, x + sum * z)]
    const by = y + (all.some((m) => m.row) ? 21 * dp : 0) + 17 * dp
    const size = 15 * dp
    const text = offOf(j, off)
    const w = widthOf(text, size, 700) + size
    const mid = Math.max(at.all.x + w / 2, Math.min(at.all.x + at.all.w - w / 2, (a + c) / 2))
    out +=
      `<g opacity="${n(k)}">` +
      path(`M${n(a + 2 * dp)} ${n(by - 4 * dp)}v${n(6 * dp)}H${n(c - 2 * dp)}v${n(-6 * dp)}`, {
        ink: '#c22f1c',
        w: 3.4 * dp,
      }) +
      tag(mid, by + 14 * dp, size, text, { fill: '#ffe3dc', ink: '#a32312', edge: '#c22f1c' }) +
      '</g>'
  }
  return out
}
