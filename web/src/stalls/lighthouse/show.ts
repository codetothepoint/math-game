// What comes of a flash (specs/stalls/w04-lighthouse.md LH-07, LH-08), and how all three sail home (§3). Everything here is drawn from how
// many seconds have gone by, so that a result that is hurried or still is the same one.
import type { Effect } from '../../sound/clips.ts'
import { ease, lerp, type Point } from '../../town-games/stage.ts'
import { confetti } from '../shop/look.ts'
import { at, boat, visitor } from './boats.ts'
import { tick } from './card.ts'
import { DIAL, KNOB, out, risesAt, SHORE, waits, type Plan } from './plan.ts'
import type { Job, Kind } from './rounds.ts'

const clamp = (v: number): number => Math.max(0, Math.min(1, v))
/** How far along a part is that goes from `a` to `b`. */
export const part = (t: number, a: number, b: number): number => clamp((t - a) / (b - a))

/**
 * Somebody on the sea. What they look like is only drawn again when it is different: where they are, how big and how clear are set
 * on what is there.
 */
export interface Sprite {
  readonly key: string
  readonly svg: () => string
  readonly x: number
  readonly y: number
  readonly k: number
  readonly turn?: number
  readonly shows?: number
}
/** What a boat does goes by in so many pictures. */
const FRAMES = 24
const afloat = (
  who: Kind,
  j: number,
  more: Omit<Sprite, 'key' | 'svg'>,
  ticked = false,
): Sprite => {
  const n = j >= 1 ? 0 : Math.round(j * FRAMES)
  return {
    key: `${who} ${String(n)} ${String(ticked)}`,
    svg: () => boat(who, n / FRAMES) + (ticked ? tick(37, 3, 10) : ''),
    ...more,
  }
}

/** What each does best, as it sounds. */
export const VOICE: Readonly<Record<Kind, Effect>> = {
  tug: 'steam',
  duck: 'quack',
  sail: 'meow',
  canoe: 'splash',
  sub: 'ding',
  ferry: 'bell',
  raft: 'yawn',
  whale: 'whale',
  paper: 'squeak',
  bath: 'glug',
  teacup: 'ribbit',
  longship: 'baa',
}
export const VISITS: readonly Effect[] = ['gull', 'fish', 'splash']

/** In seconds: the lamp stands still after a flash, the boat is up, has done what it does, and has got to where it waits. */
export const TIMES = { hold: 0.25, up: 0.3, risen: 0.65, joy: 1.5, home: 2.3, call: 0.9 } as const
export const VISIT = 1.75

/** How bright the lamp flashes, over its usual light. */
export const flashAt = (t: number): number => (t < 0.06 ? 1 : 1 - part(t, 0.12, 0.5))

/** LH-07: somebody else comes up beside the knob, shakes its head and is gone. */
export function visit(q: Plan, place: number, who: number, t: number): readonly Sprite[] {
  const r = ease(part(t, 0.25, 0.5)) - ease(part(t, 1.45, VISIT))
  if (r <= 0) return []
  const k = q.k * 0.92
  const p = risesAt(q, place)
  // The knob is where the lamp points, so it is a little to the side with more room.
  const knob = out(q, q.ring, place)
  const side = p.x >= q.x ? 1 : -1
  const apart = KNOB + 30 * k
  const dy = Math.abs(p.y - knob.y)
  const dx = dy >= apart ? 0 : Math.sqrt(apart * apart - dy * dy)
  const { sea } = q
  const room = (x: number): boolean => x > sea.x + 30 * k && x < sea.x + sea.w - 30 * k
  const x =
    Math.abs(p.x - knob.x) >= dx
      ? p.x
      : room(knob.x + side * dx)
        ? knob.x + side * dx
        : knob.x - side * dx
  const shake = Math.round(Math.sin(part(t, 0.55, 1.35) * Math.PI * 5) * 6)
  return [
    {
      key: `visit ${String(who)} ${String(shake)}`,
      svg: () => visitor(who, shake),
      x,
      y: p.y + (1 - r) * 22,
      k: k * (0.7 + 0.3 * r),
      shows: r,
    },
  ]
}

const along = (a: Point, b: Point, t: number): { x: number; y: number } => ({
  x: lerp(a.x, b.x, ease(t)),
  y: lerp(a.y, b.y, ease(t)),
})
/** LH-08: the boat that has been found comes up, and goes to where it waits. */
export function rescue(q: Plan, job: Job, i: number, t: number): readonly Sprite[] {
  const call = job.calls[i]
  const r = part(t, TIMES.up, TIMES.risen)
  if (!call || r <= 0) return []
  const from = risesAt(q, call.at)
  const go = part(t, TIMES.joy, TIMES.home)
  const spots = waits(
    q,
    job.calls.slice(0, i + 1).map((c) => c.at),
  )
  const stays = q.berths.length > 0
  // In the smallest windows nobody waits on the sea: it goes off to the card.
  const to = stays ? spots[i] : { x: from.x + (q.x - from.x) * 0.2, y: from.y }
  const p = along(from, to ?? from, go)
  const spring = r < 1 ? 1 + Math.sin(r * Math.PI) * 0.16 : 1
  return [
    afloat(
      call.who,
      part(t, TIMES.risen, TIMES.joy),
      {
        x: p.x,
        y: p.y + (1 - ease(r)) * 16,
        k: lerp(q.k, q.rest, ease(go)) * (0.5 + 0.5 * ease(r)) * spring,
        shows: Math.min(1, r * 2.4) * (stays ? 1 : 1 - go),
      },
      go > 0.5,
    ),
  ]
}
/** Those who have been found already, where they wait. */
export function waiting(q: Plan, job: Job, found: number): readonly Sprite[] {
  if (!q.berths.length) return []
  return waits(
    q,
    job.calls.slice(0, found).map((c) => c.at),
  ).map((p, i) => afloat(job.calls[i]?.who ?? 'tug', 0, { x: p.x, y: p.y, k: q.rest }, true))
}

// ── everybody is home (§3) ──
const SAIL = { from: 1.6, to: 3.1 } as const
const TURN = 0.8
export const PARADE = SAIL.to + 0.2 + 3 * TURN
export const joyAt = (i: number): number => SAIL.to + 0.2 + i * TURN
/** How much of the fog is left, and of the dial. */
export const fogAt = (t: number): number => 1 - part(t, SAIL.from - 0.1, SAIL.from + 0.7)
/**
 * How big the boats are at the pier, and where: one at each side of it, and one at its end, or where the lighthouse is too near for that,
 * beside the others.
 */
export function docks(q: Plan): { readonly k: number; readonly at: readonly Point[] } {
  const end = q.y - DIAL.rim * q.u + 6
  const top = q.y - DIAL.lamp * q.u
  const pier = 22 + 3 * Math.min(q.u, 2)
  const most = q.k * 1.4
  const under = Math.min(most, (top - 8 - SHORE) / 178, (q.sea.w / 2 - pier) / 100)
  const beside = Math.min(most, (q.sea.w / 2 - pier) / 200, (q.sea.h - 20) / 130)
  const k = Math.max(under, beside)
  const y = SHORE + 78 * k
  const wide = pier + 50 * k
  return {
    k,
    at: [
      { x: q.x - wide, y },
      { x: q.x + wide, y },
      beside > under
        ? { x: q.x + wide + 98 * k, y: y + 14 * k }
        : { x: q.x, y: Math.max(y + 80 * k, Math.min(end + 66 * k, top - 20 * k)) },
    ],
  }
}
/** The place at the pier that each goes to: the one most to the left goes to the left. */
function order(q: Plan, from: readonly Point[]): readonly number[] {
  const by = [0, 1, 2].toSorted((m, n) => (from[m]?.x ?? 0) - (from[n]?.x ?? 0))
  const end = docks(q).at[2]
  // At the end of the pier is the one that comes from furthest down, and beside the others the one from furthest right.
  const last =
    end && end.x > q.x
      ? (by[2] ?? 2)
      : from.reduce((m, p, i) => (p.y > (from[m]?.y ?? 0) ? i : m), 0)
  const rest = by.filter((i) => i !== last)
  return [0, 1, 2].map((i) => (i === last ? 2 : rest.indexOf(i)))
}
/** Where each of them starts from, when the last is found. */
const starts = (q: Plan, job: Job): readonly Point[] => {
  const spots = waits(
    q,
    job.calls.slice(0, 2).map((c) => c.at),
  )
  // In the smallest windows they come back from where they were found.
  return job.calls.map(
    (c, i) => (i < 2 && q.berths.length ? spots[i] : undefined) ?? risesAt(q, c.at),
  )
}
export function parade(
  q: Plan,
  job: Job,
  t: number,
  again: readonly [i: number, j: number] | null,
): readonly Sprite[] {
  const go = part(t, SAIL.from, SAIL.to)
  if (go <= 0) return [...waiting(q, job, 2), ...rescue(q, job, 2, Math.min(t, TIMES.joy))]
  const from = starts(q, job)
  const { k, at: to } = docks(q)
  const place = order(q, from)
  return job.calls
    .flatMap((c, i): Sprite[] => {
      const [a, b] = [from[i], to[place[i] ?? i]]
      if (!a || !b) return []
      const p = along(a, b, go)
      // Round the lighthouse, not over it.
      const [dx, dy] = [p.x - q.x, p.y - q.y]
      const near = DIAL.lamp * q.u + 46 * q.k
      if (Math.hypot(dx, dy) < near && go < 1)
        p.x = q.x + (dx >= 0 ? 1 : -1) * Math.sqrt(Math.max(0, near * near - dy * dy))
      const j = again?.[0] === i ? again[1] : part(t, joyAt(i), joyAt(i) + TURN)
      return [
        afloat(c.who, j, {
          x: p.x,
          y: p.y,
          k: lerp(q.k, k, ease(go)),
          turn: go < 1 ? Math.sin(go * Math.PI * 6) * 2.4 : 0,
          shows: i < 2 && !q.berths.length ? part(go, 0, 0.3) : 1,
        }),
      ]
    })
    .toSorted((a, b) => a.y - b.y)
}
/** Bits of paper over the harbor. */
export const party = (q: Plan, t: number): string => {
  const fall = part(t, SAIL.to, PARADE)
  const [w, h] = [Math.min(q.sea.w, 620) * 0.96, Math.min(q.sea.h, 330)]
  return fall > 0 ? at(q.x, SHORE + h, confetti(0.15 + fall * 1.2, w, h)) : ''
}
/** Which of them is under a finger, once they are home. */
export function boatAt(q: Plan, job: Job, p: Point): number | null {
  const { k, at: to } = docks(q)
  const place = order(q, starts(q, job))
  const i = [2, 1, 0].find((i) => {
    const b = to[place[i] ?? i]
    return b && Math.abs(p.x - b.x) < 44 * k && p.y > b.y - 60 * k && p.y < b.y + 18 * k
  })
  return i ?? null
}
