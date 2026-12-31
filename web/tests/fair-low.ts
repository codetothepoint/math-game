// Fourfair's four shops on the smallest phones (specs/stalls/w04-fair-shops.md FR-06): each open at a round, and played to a right
// one and to a miss.
import * as planner from '../src/stalls/festival-planner/open.ts'
import { answers, jobOf } from '../src/stalls/festival-planner/job.ts'
import { ROUNDS as DAYS } from '../src/stalls/festival-planner/rounds.ts'
import * as paddock from '../src/stalls/paddock-builder/open.ts'
import { ROUNDS as PENS, START } from '../src/stalls/paddock-builder/rounds.ts'
import * as rope from '../src/stalls/rope-and-tailor/open.ts'
import { ROUNDS as ROPES } from '../src/stalls/rope-and-tailor/rounds.ts'
import * as fair from '../src/stalls/science-fair/open.ts'
import { ROUNDS as FAIRS, winners } from '../src/stalls/science-fair/rounds.ts'
import type { Level } from '../src/stalls/shop/climb.ts'
import type { StallModule } from '../src/stalls/types.ts'
import { fairOf, solve } from './fair-judge.ts'
import { answer, penOf } from './paddock-hands.ts'
import { job } from './rope-stand.ts'
import { kept, open, run, type Stand } from './shop-stand.ts'

export type Size = readonly [w: number, h: number]
export const LOW: readonly Size[] = [
  [320, 568],
  [568, 320],
  [360, 640],
  [640, 360],
]
/** `half`: something is made, and more could be. */
export type How = 'first' | 'half' | 'right' | 'miss'
interface One {
  readonly part: StallModule
  readonly fixed: Readonly<Record<Level, string>>
  readonly ids: (level: Level) => readonly string[]
  /** What the player has made. */
  readonly work?: (level: Level, id: string, how: How) => unknown
  /** Or the way to make it. */
  readonly play?: (g: Stand, id: string, how: How) => void
}
const idsOf =
  (rounds: { pool(level: Level): readonly { readonly id: string }[] }) =>
  (level: Level): readonly string[] =>
    rounds.pool(level).map((r) => r.id)

export const SHOPS: Readonly<Record<string, One>> = {
  'paddock-builder': {
    part: paddock,
    fixed: PENS.fixed,
    ids: idsOf(PENS),
    work(level, id, how) {
      const p = penOf(level, id)
      const right = answer(p)
      if (how === 'right') return right
      if (p.job === 'sized')
        return { ...right, pick: how === 'half' ? null : ((right.pick ?? 0) + 1) % 3 }
      return { ...START, w: 2, h: how === 'half' ? 3 : 2, mid: 1 }
    },
  },
  'rope-and-tailor': {
    part: rope,
    fixed: ROPES.fixed,
    ids: idsOf(ROPES),
    work(level, id, how) {
      const j = job(level, id)
      const long = j.orders.map((o) => o.long)
      const [first = 0] = long
      if (j.kind === 'roll') {
        const off = how === 'miss' ? 2 : 0
        const cuts = long.map((v, i) =>
          how === 'half' && i ? null : v + (i ? (i > 1 ? 0 : off) : -off),
        )
        return { out: how === 'half' ? 20 : 0, cuts, held: [] }
      }
      const all = how === 'miss' ? first - 3 : first
      if (j.kind === 'one') return { out: how === 'half' ? 9 : all, cuts: [], held: [] }
      const held: number[] = []
      let rest = all
      for (; rest > 72; rest -= 72) held.push(72)
      return { out: how === 'half' ? 12 : rest, cuts: [], held }
    },
  },
  'science-fair': {
    part: fair,
    fixed: FAIRS.fixed,
    ids: idsOf(FAIRS),
    play(g, id, how) {
      const f = fairOf(id)
      if (how === 'half') {
        solve(g, { pins: [] })
        return
      }
      const [best = 0] = winners(f)
      solve(
        g,
        how === 'right'
          ? {}
          : {
              pins: winners(f)
                .map((v, r, all) => all[(r + 1) % all.length] ?? v)
                .map((v) =>
                  winners(f).length > 1 ? v : (best + 1) % (f.level === 5 ? 2 : f.heights.length),
                ),
            },
      )
    },
  },
  'festival-planner': {
    part: planner,
    fixed: DAYS.fixed,
    ids: idsOf(DAYS),
    work(_, id, how) {
      const j = jobOf(id)
      const right = answers(j)[0] ?? []
      // The most that can be on: every ticket, or as many as the boards take.
      const on =
        how === 'right'
          ? right
          : how === 'half'
            ? right.map((b, i) => (i ? [] : b.slice(0, 1)))
            : right.map((b, i) =>
                i ? b : [...b, j.tickets.findIndex((_, k) => !right.flat().includes(k))],
              )
      return {
        on,
        before: j.pin?.at === 'middle' ? 1 : j.pin?.at === 'end' ? (on[0]?.length ?? 0) : 0,
      }
    },
  },
}
/** `work`: as it was left before, in place of what `how` says. */
export function stand(
  shop: string,
  level: Level,
  window: Size,
  how: How,
  more: { readonly id?: string; readonly calm?: boolean; readonly work?: unknown } = {},
): Stand {
  const one = SHOPS[shop]
  if (!one) throw new Error(`no shop ${shop}`)
  const { part, fixed, work, play } = one
  const id = more.id ?? fixed[level]
  const was = more.work ?? (how === 'first' ? null : (work?.(level, id, how) ?? null))
  const g = open(part, {
    window,
    world: 4,
    calm: more.calm ?? true,
    kept: kept(level, id, was ? { work: was, begun: true } : {}),
  })
  if (how !== 'first' && !more.work) play?.(g, id, how)
  run(0.6)
  return g
}
/** To the end of the result. */
export function settle(g: Stand, [w, h]: Size): void {
  g.press('Submit')
  run(0.7)
  g.tap([w / 2, h / 2])
  run(0.3)
}
