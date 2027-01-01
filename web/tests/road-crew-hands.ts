// Plays Road Crew (specs/stalls/w04-road-crew.md): finds every way to finish a round by trying all there are, with a geometry of its own, and
// makes one by keys or has it made already.
import * as part from '../src/stalls/road-crew/open.ts'
import type { Peg, Road } from '../src/stalls/road-crew/geo.ts'
import { stepped } from '../src/stalls/road-crew/hold.ts'
import { place, plan, type Plan } from '../src/stalls/road-crew/plan.ts'
import { ROUNDS, weight, type Job, type Work } from '../src/stalls/road-crew/rounds.ts'
import { NAME, type Turn } from '../src/stalls/road-crew/words.ts'
import type { Level } from '../src/stalls/shop/climb.ts'
import { shapeOf } from '../src/stalls/shop/shop.ts'
import { kept, open, run, WINDOWS, type Stand } from './shop-stand.ts'

export type Size = readonly [number, number]
/** FR-03: the five of every shop, and the unfolded phone both ways. */
export const ALL: Readonly<Record<string, Size>> = {
  ...WINDOWS,
  open: [1000, 900],
  upright: [900, 1000],
}
/** FR-07. */
export const LOW: readonly Size[] = [
  [320, 568],
  [568, 320],
  [360, 640],
  [640, 360],
]
const need = <T>(x: T | null | undefined): T => {
  if (x === null || x === undefined) throw new Error('nothing there')
  return x
}
const PEGS: Peg[] = []
for (let x = 0; x <= 12; x++) for (let y = 0; y <= 6; y++) PEGS.push([x, y])

// ── the math of it, worked out here and not as the game does it ──
/** A line as u x + v y = w, in whole numbers with nothing in common, and its first sign plus. */
const line = (a: Peg, b: Peg): readonly [number, number, number] => {
  let [u, v] = [b[1] - a[1], a[0] - b[0]]
  let g = Math.abs(u)
  for (let k = Math.abs(v); k;) [g, k] = [k, g % k]
  if (u < 0 || (u === 0 && v < 0)) g = -g
  u /= g
  v /= g
  return [u, v, u * a[0] + v * a[1]]
}
const onLine = (a: Peg, b: Peg, p: Peg): boolean => {
  const [u, v, w] = line(a, b)
  return u * p[0] + v * p[1] === w
}
export const angle = (r: Road): number =>
  (Math.atan2(r.b[1] - r.a[1], r.b[0] - r.a[0]) * 180) / Math.PI
/** From 0 to 180. */
export const between = (r: Road, s: Road): number => {
  const d = Math.abs(angle(r) - angle(s)) % 360
  return d > 180 ? 360 - d : d
}
export const long = (r: Pick<Road, 'a' | 'b'>): number =>
  Math.hypot(r.a[0] - r.b[0], r.a[1] - r.b[1])
export function over(r: Road, p: Peg): boolean {
  if (!onLine(r.a, r.b, p)) return false
  const t =
    ((p[0] - r.a[0]) * (r.b[0] - r.a[0]) + (p[1] - r.a[1]) * (r.b[1] - r.a[1])) / long(r) ** 2
  return r.sort === 'line' || (t > -1e-9 && (r.sort === 'ray' || t < 1 + 1e-9))
}
const offRiver = (job: Job, p: Peg): number => {
  if (!job.river) return 9
  const { a, b } = job.river
  return Math.abs((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0])) / long(job.river)
}
export const inWater = (job: Job, p: Peg): boolean => offRiver(job, p) < 0.62
/** Whether two roads cross, by walking along the first in small steps. */
export function crossAt(r: Road, s: Road): readonly [number, number] | null {
  const [u1, v1, w1] = line(r.a, r.b)
  const [u2, v2, w2] = line(s.a, s.b)
  const d = u1 * v2 - u2 * v1
  if (d === 0) return null
  const [x, y] = [(w1 * v2 - w2 * v1) / d, (u1 * w2 - u2 * w1) / d]
  const ahead = (q: Road): boolean =>
    q.sort !== 'ray' || (x - q.a[0]) * (q.b[0] - q.a[0]) + (y - q.a[1]) * (q.b[1] - q.a[1]) > -1e-9
  return ahead(r) && ahead(s) ? [x, y] : null
}
export function holds(job: Job, roads: readonly Road[], i: number): boolean {
  const rule = need(job.rules[i])
  const [r, s] = [need(roads[rule.who]), need(roads[rule.to])]
  const d = between(r, s)
  if (rule.is === 'beside') return Math.min(d, 180 - d) < 1e-6 && !onLine(r.a, r.b, s.a)
  if (rule.is === 'square') return Math.abs(d - 90) < 1e-6 && crossAt(r, s) !== null
  if (rule.is === 'narrow') return d > 1e-6 && d < 90 - 1e-6
  if (rule.is === 'wide') return d > 90 + 1e-6 && d < 180 - 1e-6
  const t = need(roads[need(rule.and)])
  return (over(s, r.a) && over(t, r.b)) || (over(t, r.a) && over(s, r.b))
}
/** Whether any of it is in the water: a spot every tenth of a space. */
export function swims(job: Job, r: Road): boolean {
  if (!job.river || r.sort === 'bridge') return false
  const u = [(r.b[0] - r.a[0]) / long(r), (r.b[1] - r.a[1]) / long(r)] as const
  for (let t = r.sort === 'ray' ? 0 : -60; t < 60; t += 0.1)
    if (offRiver(job, [r.a[0] + u[0] * t, r.a[1] + u[1] * t]) < 0.62) return true
  return false
}
export const isDone = (job: Job, roads: readonly Road[]): boolean =>
  job.homes.every((h) =>
    roads.some((r) => over(r, h) && (r.sort === 'bridge' || !inWater(job, h))),
  ) &&
  job.rules.every((_, i) => holds(job, roads, i)) &&
  !roads.some((r) => swims(job, r))

const LINES = new Map<string, readonly [Peg, Peg]>()
for (const a of PEGS) for (const b of PEGS) if (a !== b) LINES.set(line(a, b).join(), [a, b])
export const nameOf = (r: Road): string =>
  r.sort === 'bridge'
    ? [r.a, r.b].map(String).sort().join('_')
    : line(r.a, r.b).join() + (r.sort === 'ray' ? `>${String(Math.round(angle(r)))}` : '')

/** Every way to finish a round, each as its roads. */
export function ways(job: Job, stop = 9): Road[][] {
  const out: Road[][] = []
  const options = job.roads.map((r): Road[] => {
    if (r.built) return [r]
    if (r.sort === 'line') return [...LINES.values()].map(([a, b]) => ({ ...r, a, b }))
    if (r.sort === 'ray') {
      const all = PEGS.filter((b) => String(b) !== String(r.a)).map((b) => ({ ...r, b }))
      return [...new Map(all.map((q) => [nameOf(q), q])).values()]
    }
    return PEGS.flatMap((a, i) =>
      PEGS.slice(i + 1)
        .map((b) => ({ ...r, a, b }))
        .filter((q) => long(q) <= job.most && !inWater(job, q.a) && !inWater(job, q.b)),
    )
  })
  const most = Math.max(
    ...[...LINES.values()].map(([a, b]) => job.homes.filter((h) => onLine(a, b, h)).length),
  )
  const go = (i: number, so: Road[]): void => {
    if (out.length >= stop) return
    if (i === job.roads.length) {
      if (isDone(job, so)) out.push(so)
      return
    }
    for (const r of need(options[i])) {
      const next = [...so, r]
      const last = job.rules.every(
        (q, k) => Math.max(q.who, q.to, q.and ?? 0) !== i || holds(job, next, k),
      )
      if (!last) continue
      const open = job.homes.filter((h) => !next.some((q) => over(q, h))).length
      if (open <= (job.roads.length - 1 - i) * most) go(i + 1, next)
    }
  }
  go(0, [])
  return out
}
export function jobOf(level: Level, id: string = ROUNDS.fixed[level]): Job {
  const j = ROUNDS.pool(level).find((r) => r.id === id)
  if (!j) throw new Error(`no round ${id}`)
  return j
}
const found = new Map<string, Work>()
/** The same with its ends let go right on houses, where the roads have such. */
export function onHouses(job: Job): Work {
  return {
    at: need(ways(job, 1)[0]).flatMap((r): (readonly [Peg, Peg])[] => {
      if (r.built) return []
      if (r.sort === 'bridge') return [[r.a, r.b]]
      const on = job.homes.filter((h) => over(r, h) && String(h) !== String(r.a))
      if (r.sort === 'ray') return [[r.a, on[0] ?? r.b]]
      const a = on[0] ?? r.a
      const free = PEGS.find((p) => over(r, p) && String(p) !== String(a) && !inWater(job, p))
      return [[a, on[1] ?? free ?? r.b]]
    }),
  }
}
/** One way to finish it, its pegs off the houses where the road has such. */
export function answer(job: Job): Work {
  const known = found.get(job.id)
  if (known) return known
  const [way] = ways(job, 1)
  if (!way) throw new Error(`no way to finish ${job.id}`)
  const at = way.flatMap((r): (readonly [Peg, Peg])[] => {
    if (r.built) return []
    if (r.sort === 'bridge') return [[r.a, r.b]]
    const free = (p: Peg): boolean => !job.homes.some((h) => String(h) === String(p))
    const on = PEGS.filter((p) => over(r, p) && !inWater(job, p))
    const [a = r.a, b = r.b] = on.filter(free).length > 1 ? on.filter(free) : on
    if (r.sort === 'ray') return [[r.a, on.find((p) => long({ a: r.a, b: p }) > 1.5) ?? r.b]]
    return [[a, on.filter(free).find((p) => long({ a, b: p }) >= 2) ?? b]]
  })
  const work = { at }
  found.set(job.id, work)
  return work
}
export const made = (g: Stand): Work => {
  const w = g.work<Work>()
  if (!w) throw new Error('nothing is kept')
  return w
}
/** Where everything is, as the stall works it out. */
export function planOf(job: Job, [W, H]: Size): Plan {
  const none = { top: 0, right: 0, bottom: 0, left: 0 }
  const view = { left: 0, top: 0, right: W, bottom: H, dp: 1, tall: H > W, safe: none }
  return plan(view, shapeOf(W, H), weight(job))
}
export function placeOf([W, H]: Size): ReturnType<typeof place> {
  const none = { top: 0, right: 0, bottom: 0, left: 0 }
  return place(
    { left: 0, top: 0, right: W, bottom: H, dp: 1, tall: H > W, safe: none },
    shapeOf(W, H),
  )
}
type Two = readonly [Peg, Peg]
/** The fewest presses that take the bridge there: its planks are short, and there is a river. */
function crossing(job: Job, r: Road, from: Two, to: Two, turned: boolean): [0 | 1 | 'all', Turn][] {
  const WAYS = { left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] } as const
  const seen = new Map<string, [0 | 1 | 'all', Turn][]>([[String(from), []]])
  const queue: Two[] = [from]
  for (const two of queue) {
    const how = need(seen.get(String(two)))
    if (String(two) === String(to)) return how
    for (const end of [0, 1, 'all'] as const)
      for (const turn of ['left', 'right', 'up', 'down'] as const) {
        const [x, y] = WAYS[turn]
        const next = stepped(job, r, end, turned ? [y, 0 - x] : [x, y], two)
        if (!next || seen.has(String(next))) continue
        seen.set(String(next), [...how, [end, turn]])
        queue.push(next)
      }
  }
  throw new Error(`the bridge can't come to ${String(to)}`)
}
/** Picks the ends up by their keys and moves them, by turns, until each is where it should be. */
export function bring(g: Stand, job: Job, to: Work, window: Size): void {
  const { turned } = planOf(job, window)
  job.roads
    .filter((r) => !r.built)
    .forEach((r, i) => {
      const want = need(to.at[i])
      if (r.sort === 'bridge') {
        for (const [end, turn] of crossing(job, r, need(made(g).at[i]), want, turned)) {
          g.press(end === 'all' ? NAME.slide(r) : NAME.grip(r, end))
          g.press(NAME.move(turn))
          g.press(end === 'all' ? NAME.slide(r) : NAME.grip(r, end))
        }
        return
      }
      const now = (end: 0 | 1): Peg => need(made(g).at[i])[end]
      /** One step nearer, across or else down. */
      const nearer = (end: 0 | 1): boolean => {
        const was = now(end)
        const [dx, dy] = [want[end][0] - was[0], want[end][1] - was[1]]
        // On a field on its side, across is down.
        const ways = [
          ...(dx ? [turned ? (dx > 0 ? 'down' : 'up') : dx > 0 ? 'right' : 'left'] : []),
          ...(dy ? [turned ? (dy > 0 ? 'left' : 'right') : dy > 0 ? 'down' : 'up'] : []),
        ] as Turn[]
        for (const turn of ways) {
          g.press(NAME.move(turn))
          if (String(now(end)) !== String(was)) return true
        }
        return false
      }
      for (let n = 0; n < 60 && String(made(g).at[i]) !== String(want); n++)
        for (const end of [0, 1] as const) {
          if ((r.sort === 'ray' && end === 0) || String(now(end)) === String(want[end])) continue
          g.press(NAME.grip(r, end))
          while (nearer(end));
          g.press(NAME.grip(r, end))
        }
    })
}
export function play(g: Stand): void {
  const { level, id } = (g.state() as { unfinished: { level: Level; id: string } }).unfinished
  const job = jobOf(level, id)
  const box = need(g.root.getElementById('art')).getBoundingClientRect()
  bring(g, job, answer(job), [box.width, box.height])
}
export const stand = (
  level: Level,
  window: Size,
  work: Work | null = null,
  id?: string,
  calm = false,
): Stand => {
  const g = open(part, {
    window,
    calm,
    world: 4,
    kept: kept(level, id ?? ROUNDS.fixed[level], work ? { work } : {}),
  })
  run(0.5)
  return g
}
