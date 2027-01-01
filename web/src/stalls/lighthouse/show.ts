// What comes of a flash (specs/stalls/w04-lighthouse.md LH-07, LH-08), and how all three sail home (§3). Everything here is drawn from how
// many seconds have gone by, so that a result that is hurried or still is the same one.
import type { Effect } from '../../sound/clips.ts'
import { ease, lerp, type Point } from '../../town-games/stage.ts'
import { confetti } from '../shop/look.ts'
import type { Rect } from '../shop/kind.ts'
import { at, boat, perched, visitor } from './boats.ts'
import { tick } from './card.ts'
import { buoyBoxes, KNOB, meet, off, out, risesAt, SHORE, waits, type Plan } from './plan.ts'
import type { Job, Kind } from './rounds.ts'
import { pierHalf } from './sea.ts'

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
/** Who comes up after a flash that finds nobody, and the gull that sits on the knob. */
export const VISITS: readonly Effect[] = ['gull', 'fish', 'splash']
const PERCHED = VISITS.length
export const visitSound = (who: number): Effect => VISITS[who] ?? 'gull'

/** In seconds: the lamp stands still after a flash, the boat is up, has done what it does, and has got to where it waits. */
export const TIMES = { hold: 0.25, up: 0.3, risen: 0.65, joy: 1.5, home: 2.3, call: 0.9 } as const
export const VISIT = 1.75

/** How bright the lamp flashes, over its usual light. */
export const flashAt = (t: number): number => (t < 0.06 ? 1 : 1 - part(t, 0.12, 0.5))

/** How far out of its middle each of them is, at size 1, and where that is over the waterline. */
const GUEST = { x: 31, y: 29, mid: 16 } as const
/** LH-07: in the middle of the lit place, beyond the knob; where the sea ends before that, a gull sits on the knob itself. */
export function guest(q: Plan, place: number, who: number): Point & { who: number; k: number } {
  const k = q.k * 0.92
  const { sea } = q
  const box = (p: Point): Rect => ({
    x: p.x - GUEST.x * k,
    y: p.y - GUEST.y * k,
    w: GUEST.x * 2 * k,
    h: GUEST.y * 2 * k,
  })
  const fits = ({ x, y, w, h }: Rect): boolean =>
    x >= sea.x && y >= sea.y + 2 && x + w <= sea.x + sea.w && y + h <= sea.y + sea.h
  for (let r = q.ring + KNOB; r < q.ring + KNOB + 130; r += 4) {
    const p = out(q, r, place)
    const b = box(p)
    if (!fits(b)) continue
    if (off(out(q, q.ring, place), b) < KNOB + 2) continue
    if (buoyBoxes(q.buoy).some((o) => meet(b, o, 3))) continue
    return { x: p.x, y: p.y + GUEST.mid * k, who, k }
  }
  const p = out(q, q.ring, place)
  return { x: p.x, y: p.y - KNOB, who: PERCHED, k: Math.min(k, 0.9) }
}
/** LH-07: somebody else comes up where the lamp shines, shakes its head and is gone. */
export function visit(q: Plan, place: number, i: number, t: number): readonly Sprite[] {
  const r = ease(part(t, 0.25, 0.5)) - ease(part(t, 1.45, VISIT))
  if (r <= 0) return []
  const { x, y, who, k } = guest(q, place, i)
  const shake = Math.round(Math.sin(part(t, 0.55, 1.35) * Math.PI * 5) * 6)
  const sits = who === PERCHED
  return [
    {
      key: `visit ${String(who)} ${String(shake)}`,
      svg: () => (sits ? perched(shake) : visitor(who, shake)),
      x,
      // It comes up out of the water, or down out of the sky.
      y: y + (1 - r) * (sits ? -34 : 22),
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
/** A boat at size 1, with what it does best: half its width, and how far it goes up and down from its waterline. */
const HULL = { x: 50, up: 74, down: 18 } as const
/**
 * Where the boats are at home, as large as the sea has room for, all across it: one at each side of the pier, and one before the end
 * of it (§3).
 */
export function docks(q: Plan): { readonly k: number; readonly at: readonly Point[] } {
  const { sea } = q
  const [l, r] = [sea.x + 4, sea.x + sea.w - 4]
  const [top, low] = [SHORE + 6, sea.y + sea.h - 4]
  const pier = pierHalf(q.u) + 6
  const half = Math.min(q.x - pier - l, r - q.x - pier)
  const high = HULL.up + HULL.down
  const k = Math.min(2.6, half / (HULL.x * 2), (low - top) / 2 / high)
  // What is left over is over, between and under them.
  const spare = (low - top - 2 * high * k) / 3
  const y = top + spare * 0.8 + HULL.up * k
  const wide = pier + half / 2
  return {
    k,
    at: [
      { x: q.x - wide, y },
      { x: q.x + wide, y },
      { x: q.x, y: y + spare + high * k },
    ],
  }
}
/** The place that each goes to: the one that comes from furthest down is before the lighthouse, and the others go left and right. */
function order(from: readonly Point[]): readonly number[] {
  const by = [0, 1, 2].toSorted((m, n) => (from[m]?.x ?? 0) - (from[n]?.x ?? 0))
  const last = from.reduce((m, p, i) => (p.y > (from[m]?.y ?? 0) ? i : m), 0)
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
  const place = order(from)
  return job.calls
    .flatMap((c, i): Sprite[] => {
      const [a, b] = [from[i], to[place[i] ?? i]]
      if (!a || !b) return []
      const p = along(a, b, go)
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
  const place = order(starts(q, job))
  const i = [2, 1, 0].find((i) => {
    const b = to[place[i] ?? i]
    return b && Math.abs(p.x - b.x) < 46 * k && p.y > b.y - 64 * k && p.y < b.y + 18 * k
  })
  return i ?? null
}
