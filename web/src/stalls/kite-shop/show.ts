// What comes of handing a kite over (specs/stalls/w04-kite-shop.md §3): it sails to the child, and lifts it off its feet, or pulls
// loose and sails back; and then why.
import type { Effect } from '../../sound/clips.ts'
import type { Point, Step } from '../../town-games/stage.ts'
import { at, ease, lerp, middle, part } from './pen.ts'
import { hung, type Job } from './rounds.ts'
import { laid, lowest, sail } from './sail.ts'
import { colorOf, customer, type Scene } from './scene.ts'

export interface Show {
  /** The kite on its way to the child. */
  go: number
  /** Up in the air and down again, or the child's look at it and no. */
  then: number
  /** A wrong one on its way back to its peg. */
  back: number
  why: number
}
export const still = (): Show => ({ go: 0, then: 0, back: 0, why: 0 })

interface Spot extends Point {
  /** How wide and high its place is. */
  readonly w: number
  readonly h: number
  readonly turn: number
}
/** Where it hangs on the wall, and where it is once the child has it. */
function ends(s: Scene, i: number): { readonly from: Spot; readonly to: Spot } {
  const c = s.plan.cards[i]
  const says = s.plan.says
  if (!c) throw new Error('no card')
  const [m, q] = [middle(c.kite), middle(says)]
  const size = Math.min(says.h * 0.92, says.w * 0.94, 110 * s.plan.child.k)
  const wide = s.plan.shape === 'wide'
  return {
    from: { ...m, w: c.kite.w, h: c.kite.h, turn: 0 },
    to: {
      // Beside the wall, so that the card that comes down over that covers nothing of it.
      x: wide
        ? Math.min(s.plan.child.x + 24 * s.plan.child.k, s.plan.wall.x - size / 2 - 5)
        : says.x + size * 0.62,
      y: wide ? says.y + says.h * 0.46 : q.y - size * 0.08,
      w: size,
      h: size * 0.86,
      turn: 0,
    },
  }
}
/** KS §3: how far the two are from where the child stood, so far into the swing. */
export function swung({ plan: p }: Scene, t: number): Point & { readonly lean: number } {
  const wide = p.shape === 'wide'
  const far = wide ? p.wall.x + p.wall.w * 0.62 - p.child.x : p.wall.w * 0.42
  const up = wide ? Math.max(20, p.says.y - p.wall.y + 24) : p.wall.h * 0.74
  return {
    x: far * Math.sin(Math.PI * t) ** 1.2,
    y: (-up * (1 - Math.cos(2 * Math.PI * t))) / 2 - Math.sin(Math.PI * t) * 24,
    lean: Math.cos(Math.PI * t) * 16 * Math.sin(Math.PI * Math.min(1, t * 1.6)) ** 0.5,
  }
}
/** The child and the kite, at any moment of it. */
export function handing(
  s: Scene,
  i: number,
  show: Show,
): { readonly who: string; readonly kite: string } {
  const won = i === s.job.lost
  const { from, to } = ends(s, i)
  const k = show.back > 0 ? 1 - ease(show.back) : ease(show.go)
  const has = show.go >= 1 && show.back <= 0
  const air = won && show.then > 0 && show.then < 1
  const off = air ? swung(s, show.then) : { x: 0, y: 0, lean: 0 }
  // It flies in a curve, and wags.
  const wag = show.go < 1 || show.back > 0 ? Math.sin(k * Math.PI * 5) * 9 : 0
  const pull = !won && has ? Math.sin(show.then * Math.PI * 7) * 5 * show.then : 0
  // In the air it is over the child, wherever it is held on the ground.
  const c = s.plan.child
  const high = air ? Math.min(1, Math.sin(Math.PI * show.then) * 2.2) : 0
  const held = {
    x: lerp(to.x, c.x + 24 * c.k, high),
    y: lerp(to.y, c.y - 122 * c.k - to.h * 0.72, high),
  }
  const x = lerp(from.x, held.x, k) + off.x + pull
  const y =
    lerp(from.y, held.y, k) - Math.sin(k * Math.PI) * 36 * s.plan.u + off.y - Math.abs(pull) * 0.6
  const [w, h] = [lerp(from.w, to.w, k), lerp(from.h, to.h, k)]
  const p = laid(hung(s.job, i), w, h)
  const turn = wag + off.lean * 0.7 + pull * 1.6
  const wave = show.go * 2 + show.then * 9 + show.back * 2
  const mood = won ? (has ? 'glad' : 'calm') : show.then > 0.45 || show.back > 0 ? 'rude' : 'calm'
  const kite =
    show.back >= 1
      ? ''
      : at(
          x,
          y,
          sail(p, {
            color: colorOf(s, i),
            face: s.looks.faces[i] ?? 0,
            mood,
            tail: Math.max(10, h * 0.34),
            t: wave,
          }),
          1,
          turn,
        )
  // The string goes from its hand to the lowest corner.
  const low = lowest(p)
  const a = (turn * Math.PI) / 180
  const tip = {
    x: x + low.x * Math.cos(a) - low.y * Math.sin(a),
    y: y + low.x * Math.sin(a) + low.y * Math.cos(a),
  }
  const own = { x: (tip.x - c.x - off.x) / c.k, y: (tip.y - c.y - off.y) / c.k }
  const no = !won && has ? part(show.then, 0.1, 0.9) : 0
  const sad = !won && (show.then > 0.1 || show.back > 0)
  const who = customer(
    s,
    {
      mood: sad ? 'sad' : show.go > 0 ? (won && has ? 'glad' : 'wide') : 'calm',
      to: has ? own : null,
      cheer: won ? show.go > 0 : show.go > 0.4 && show.back <= 0,
      open: won && has ? 0.8 : 0,
      shake: no < 1 ? no : 0,
      fly: air ? show.then : 0,
    },
    off,
  )
  return { who, kite }
}

export function result(
  job: Job,
  i: number,
  show: Show,
  voice: Effect,
  /** Something has moved: it is drawn with the next frame. */
  moved: () => void,
  play: (sound: Effect, step?: number) => void,
): Step[] {
  const won = i === job.lost
  const steps: Step[] = []
  const say = (t: number, sound: Effect): void => {
    steps.push({ at: t, sound: () => play(sound) })
  }
  const move = (t: number, long: number, key: keyof Show): void => {
    steps.push({
      at: t,
      for: long,
      show: (k) => {
        show[key] = k
        moved()
      },
    })
  }
  say(0.02, 'peg')
  say(0.1, 'flap')
  move(0, 1, 'go')
  if (won) {
    say(0.95, voice)
    move(1.1, 2.2, 'then')
    say(1.1, 'fling')
    say(1.9, 'flap')
    say(3.25, 'bounce')
    move(3.5, 1.1, 'why')
    say(3.5, 'creak')
    say(4.5, 'star')
  } else {
    move(1.05, 1.3, 'then')
    say(1.15, 'wobble')
    say(1.75, 'boing')
    move(2.45, 0.9, 'back')
    say(2.45, 'flap')
    say(3.3, 'peg')
    move(3.5, 1.1, 'why')
    say(3.5, 'creak')
    say(4.5, 'chalk')
  }
  return steps
}
