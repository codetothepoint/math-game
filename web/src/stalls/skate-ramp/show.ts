// What comes of the jump (specs/stalls/w04-skate-ramp.md §3): each rider's way from the start to the roof, into the hay, or up and
// down again; and then why.
import type { Effect } from '../../sound/clips.ts'
import { oval, path } from '../../town-games/draw.ts'
import type { Step } from '../../town-games/stage.ts'
import { at, flipped } from '../festival-planner/critter.ts'
import { n } from '../rope-and-tailor/ink.ts'
import { clamp, landsAt, middle, right, type Plan, type Ramp } from './plan.ts'
import { dizzy, board, hen, HIGH, rider, straw, stuck, type Who } from './rider.ts'
import { offBy, steepOf, type Job, type Work } from './rounds.ts'

export interface Show {
  /** Each rider: to 1 up the ramp, to 2 through the air, to 3 what follows. */
  readonly go: number[]
  /** SK-15: the turn opening over the ramp, and what it comes to. */
  why: number
}
export const still = (job: Job): Show => ({ go: job.needs.map(() => 0), why: 0 })

const lerp = (a: number, b: number, t: number): number => a + (b - a) * t
const part = (t: number, a: number, b: number): number => clamp((t - a) / (b - a), 0, 1)
interface Spot {
  readonly x: number
  readonly y: number
  /** Which way it leans: above nothing, its front is up. */
  readonly lean: number
}
/** Whether there is room in the hay for the hen as well. */
const roomy = (p: Plan): boolean => p.hay.w > p.rider * 0.8
/** Where a rider comes down, and how. */
function endOf(p: Plan, ramp: Ramp, off: number): { x: number; y: number } {
  const { way } = ramp
  const k = p.rider
  const two = p.ramps.length > 1
  if (off === 0) {
    if (two) return { x: middle(p.roof) - way * k * 0.4, y: p.roof.y }
    return { x: landsAt(p.roof, k), y: p.roof.y }
  }
  // SK-24: with two of them each has a place of its own: back where it set off, or on its own side of the hay.
  if (two && off > 0) return { x: ramp.start, y: p.ground }
  // Head first into the hay, on the side it comes from.
  if (off < 0) return { x: middle(p.hay) - way * p.hay.w * (roomy(p) ? 0.24 : 0), y: p.hay.y + 4 }
  const front = way > 0 ? p.hay.x : right(p.hay)
  // Right before the hay, with its back to it.
  return { x: front - way * k * 0.1, y: p.ground }
}
/** Where a rider's wheels are, so far along. */
export function spotAt(p: Plan, ramp: Ramp, steep: number, off: number, go: number): Spot {
  const { x, y, R, way, start } = ramp
  const a = (steep * Math.PI) / 180
  const top = { x: x + way * R * Math.cos(a), y: y - R * Math.sin(a) }
  const end = endOf(p, ramp, off)
  if (go <= 0.5) {
    const t = go / 0.5
    return { x: lerp(start, x, t * t), y, lean: 0 }
  }
  if (go <= 1) {
    const t = (go - 0.5) / 0.5
    return { x: lerp(x, top.x, t), y: lerp(y, top.y, t), lean: steep * Math.min(1, t * 5) }
  }
  const t = part(go, 1, 2)
  if (off > 0) {
    // Out of the picture, and back a moment later.
    const over = p.ground - p.rider * 0.3 + 90
    if (t < 0.42) {
      const q = t / 0.42
      return { x: lerp(top.x, lerp(top.x, end.x, 0.3), q), y: top.y - over * q, lean: steep }
    }
    const q = part(t, 0.62, 1)
    return { x: end.x, y: lerp(top.y - over, end.y, q * q), lean: 0 }
  }
  const two = p.ramps.length > 1
  const high = off === 0 ? (two ? p.rider * 0.5 : R * 0.62) : R * 0.1
  // All of the rider stays in the picture.
  const mid = Math.max(p.top + p.rider * 1.02 - 50, Math.min(top.y, end.y) - high)
  // A curve through its highest point.
  const c = 2 * mid - (top.y + end.y) / 2
  const q = t
  return {
    x: lerp(top.x, end.x, q),
    y: (1 - q) * (1 - q) * top.y + 2 * q * (1 - q) * c + q * q * end.y,
    lean: off === 0 ? steep * (1 - Math.min(1, q * 1.5)) : lerp(steep, -150, q),
  }
}
/** The dots behind a rider in the air. */
function trail(p: Plan, ramp: Ramp, steep: number, off: number, go: number, fade: number): string {
  if (go <= 1 || fade <= 0) return ''
  let s = ''
  const upTo = Math.min(go, off > 0 ? 1.42 : 2)
  for (let t = 1.02; t < upTo - 0.02; t += off > 0 ? 0.03 : 0.055) {
    const q = spotAt(p, ramp, steep, off, t)
    s += oval(q.x, q.y - p.rider * 0.42, 4, 4, {
      fill: off === 0 ? '#2f9e44' : '#f0785a',
      ink: '#fff',
      w: 2,
    })
  }
  return `<g opacity="${n(fade)}">${s}</g>`
}
/** SK §3: one rider on the way. `bob`: a hop of its own on the ground (SK-10). `back`: what the hay has to lie over. */
export function riding(
  p: Plan,
  job: Job,
  work: Work,
  show: Show,
  k: number,
  who: Who,
  bob = 0,
): { front: string; back: string } {
  const ramp = p.ramps[k]
  if (!ramp) return { front: '', back: '' }
  const [steep, off] = [steepOf(job, work)[k] ?? 0, offBy(job, work)[k] ?? 0]
  const go = show.go[k] ?? 0
  const size = p.rider / HIGH
  const { way } = ramp
  const face = (inner: string): string => (way > 0 ? inner : flipped(inner))
  const put = (x: number, y: number, inner: string, lean = 0): string =>
    at(x, y, face(at(0, 0, inner, 1, -lean)), size)
  const dots = trail(p, ramp, steep, off, go, 1 - show.why)
  const end = endOf(p, ramp, off)
  const after = part(go, 2, 3)
  if (go < 2 || (go === 2 && off === 0)) {
    const s = spotAt(p, ramp, steep, off, go)
    const air = go > 1
    const falls = off > 0 && go > 1.5
    const hop = Math.sin(bob * Math.PI)
    const body = rider(who, {
      mood: go <= 0 ? (bob > 0 ? 'glad' : 'calm') : falls || (air && off < 0) ? 'wide' : 'glad',
      arms: falls
        ? [160, 160]
        : air
          ? [118, 112]
          : go > 0
            ? [84, 76]
            : bob > 0
              ? [140, 140]
              : [34, 34],
      open: air ? 0.8 : 0,
      roll: go * 14,
      feet: hop > 0 ? [hop * 3, hop * 3] : [0, 0],
      sit: falls,
    })
    return {
      back: '',
      front: dots + put(s.x, s.y - hop * p.rider * 0.16, body, s.lean),
    }
  }
  if (off === 0) {
    const cheer = Math.abs(Math.sin(after * Math.PI * 3)) * (1 - after * 0.6)
    const two = p.ramps.length > 1
    const body = rider(who, {
      mood: 'glad',
      // With two of them, the hand that is nearer to the other claps.
      arms: two ? [118, 128] : [150, 150],
      open: 0.7,
      roll: 14 + after * 4,
      feet: [cheer * 5, cheer * 5],
    })
    const roll = two ? k : Math.sin(Math.min(1, after * 1.6) * Math.PI) * 7
    return { back: '', front: dots + put(end.x + roll - (two ? k : 0), end.y, body) }
  }
  if (off < 0) {
    const lift = part(go, 2.2, 2.7)
    const under = `<clipPath id="inhay${String(k)}"><path d="M-400 -400H4000V${n(p.hay.y + 3)}H-400Z"/></clipPath>`
    return {
      back: roomy(p)
        ? put(middle(p.hay) + way * p.hay.w * 0.24, p.hay.y + 12 * size, hen(lift))
        : '',
      front:
        dots +
        under +
        `<g clip-path="url(#inhay${String(k)})">${put(end.x, end.y, stuck(who, after))}</g>` +
        at(end.x, end.y, straw(after * 1.5, size * 1.4)),
    }
  }
  // Down on the seat of its trousers, and the board after it.
  const lands = part(after, 0.1, 0.45)
  const bounce = part(after, 0.45, 1)
  const fall = lerp(-p.ground / size, -HIGH + 14, lands * lands)
  const over = HIGH * 0.5 + 8
  // SK-24: where there are two there is no room beside it, and the board stays on the helmet.
  const stays = p.ramps.length > 1
  return {
    back: '',
    front:
      dots +
      put(
        end.x,
        end.y,
        rider(who, {
          sit: true,
          mood: bounce > 0 ? 'shut' : 'wide',
          arms: bounce > 0 && bounce < 1 ? [70, 70] : [30, 30],
          tilt: bounce > 0 ? Math.sin(bounce * 9) * 9 * (1 - bounce) : 0,
        }) +
          (bounce <= 0
            ? at(0, fall, board(who.board), 1, 20)
            : stays
              ? at(
                  0,
                  -HIGH + 16 - Math.abs(Math.sin(bounce * Math.PI * 2)) * 16 * (1 - bounce),
                  board(who.board),
                  0.9,
                  Math.sin(bounce * 9) * 14 * (1 - bounce),
                )
              : bounce < 1
                ? at(
                    over * bounce,
                    lerp(-HIGH + 14, 0, bounce) - Math.sin(bounce * Math.PI) * 52,
                    board(who.board),
                    1,
                    20 + bounce * 70,
                  )
                : // It comes to rest on its wheels, leaning on its rider.
                  at(over * 0.92, -34, board(who.board), 0.9, 74)) +
          (bounce > 0 && show.why < 1 ? dizzy(after) : ''),
      ),
  }
}
/** What the two do when they meet (SK-24): a spark where their hands are. */
export const clap = (p: Plan, t: number): string => {
  if (t <= 0 || t >= 1) return ''
  const r = p.rider * 0.34 * (0.5 + t)
  let d = ''
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4
    d += `M${n(Math.cos(a) * r * 0.55)} ${n(Math.sin(a) * r * 0.55)}L${n(Math.cos(a) * r)} ${n(Math.sin(a) * r)}`
  }
  return at(
    middle(p.roof),
    p.roof.y - p.rider * 0.72,
    path(d, { ink: '#fbc231', w: 5, more: `opacity="${n(1 - t)}"` }),
  )
}

export function result(
  job: Job,
  work: Work,
  show: Show,
  who: readonly Who[],
  /** Something has moved: it is drawn with the next frame. */
  moved: () => void,
  play: (sound: Effect, step?: number) => void,
): Step[] {
  const off = offBy(job, work)
  const steps: Step[] = []
  const say = (t: number, sound: Effect, step?: number): void => {
    steps.push({ at: t, sound: () => play(sound, step) })
  }
  const move = (t: number, long: number, to: (k: number) => void): void => {
    steps.push({
      at: t,
      for: long,
      show: (k) => {
        to(k)
        moved()
      },
    })
  }
  const roll = 1
  let last = 0
  for (const t of [0.05, 0.3, 0.5]) say(t, 'clack')
  say(0.62, 'slide')
  say(roll, 'fling')
  off.forEach((by, k) => {
    const go = (to: number) => (t: number) => {
      show.go[k] = to + t
    }
    // What is shown next never begins before the last is through.
    move(0, roll, go(0))
    const air = by === 0 ? 1 : by < 0 ? 0.5 : 1.9
    const then = by === 0 ? 1 : by < 0 ? 1.2 : 1
    move(roll, air, go(1))
    move(roll + air, then, go(2))
    const down = roll + air
    last = Math.max(last, down + then)
    if (by === 0) {
      say(down - 0.02, 'bounce')
      if (job.needs.length < 2) say(down + 0.1, 'gull')
      say(down + 0.25, 'clap')
    } else if (by < 0) {
      say(down - 0.03, 'thump')
      say(down + 0.35, 'cluck')
    } else {
      say(down - 0.04, 'thump')
      say(down + 0.44, 'clack')
      say(down + 0.5, 'boing')
      const mine = who[k]
      if (mine) say(down + 0.7, mine.voice)
    }
  })
  move(last + 0.1, 0.9, (t) => (show.why = t))
  say(last + 0.15, 'chalk')
  say(last + 0.95, off.every((by) => by === 0) ? 'star' : 'peg')
  return steps
}
