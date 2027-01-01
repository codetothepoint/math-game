// What the Kite Shop looks like at any moment (specs/stalls/w04-kite-shop.md §2), as SVG text: each of its layers by itself.
import { box, INK, path } from '../../town-games/draw.ts'
import type { Point } from '../../town-games/stage.ts'
import type { Rect } from '../shop/kind.ts'
import { questions } from './asks.ts'
import { child, grip, type Doing, type Who } from './child.ts'
import {
  at,
  block,
  bubble,
  clamp,
  fitted,
  foot,
  middle,
  n,
  PAPER,
  plate,
  right,
  text,
  wide,
  WOOD,
} from './pen.ts'
import type { Card, Plan } from './plan.ts'
import { facing, hung, left, type Job, type Work } from './rounds.ts'
import { COLORS, ghost, laid, peg, sail, squares, type Color, type Mood } from './sail.ts'
import type { Ask } from './shapes.ts'
import { asksLeft, childSays, counted, LABELS } from './words.ts'

/** The looks of a round: who the child is, and each kite's color and face. */
export interface Looks {
  readonly who: Who
  readonly colors: readonly Color[]
  readonly faces: readonly number[]
}
export interface Scene {
  readonly plan: Plan
  readonly job: Job
  readonly work: Work
  readonly looks: Looks
  /** How far each card is turned: 0 is its front and 1 its back. */
  readonly turned: readonly number[]
  /** How far each question's answer has come up. */
  readonly told: Readonly<Partial<Record<Ask, number>>>
  /** What a finger is on. */
  readonly press: { readonly kind: 'card' | 'ask'; readonly i: number } | null
  /** The one that has left its peg. */
  readonly gone: number | null
  readonly ended: boolean
}
export const colorOf = (s: Pick<Scene, 'looks'>, i: number): Color =>
  s.looks.colors[i] ?? (COLORS[0] as Color)
export const sailOf = (
  s: Scene,
  i: number,
  w: number,
  h: number,
  tail: number,
  mood?: Mood,
  t = 0,
): string =>
  sail(laid(hung(s.job, i), w, h), {
    color: colorOf(s, i),
    face: s.looks.faces[i] ?? 0,
    tail,
    t,
    tucked: true,
    ...(mood ? { mood } : {}),
  })

/** A board, and what stands up from it and says what is on it, in one outline. */
function tabbed(b: Rect, t: Rect, fill: string, ink: string, w: number): string {
  const [q, z] = [13, 9]
  const flush = right(t) > right(b) - 24
  const end = flush ? right(b) : right(t)
  const d =
    `M${n(b.x)} ${n(b.y + q)}` +
    (t.x < b.x + 24
      ? `V${n(t.y + q)}q0 ${-q} ${q} ${-q}`
      : `q0 ${-q} ${q} ${-q}H${n(t.x - z)}q${z} 0 ${z} ${-z}V${n(t.y + q)}q0 ${-q} ${q} ${-q}`) +
    `H${n(end - q)}q${q} 0 ${q} ${q}` +
    (flush ? '' : `V${n(b.y - z)}q0 ${z} ${z} ${z}H${n(right(b) - q)}q${q} 0 ${q} ${q}`) +
    `V${n(foot(b) - q)}q0 ${q} ${-q} ${q}H${n(b.x + q)}q${-q} 0 ${-q} ${-q}Z`
  return (
    path(d, { fill: 'rgba(50,30,20,.22)', w: 0, more: 'transform="translate(2 5)"' }) +
    path(d, { fill, ink, w })
  )
}

// ── the wall ──
export function wall(s: Scene): string {
  const { wall: w, sign, cards, small } = s.plan
  const count = counted(LABELS.wall, facing(s.job, s.work).length)
  const y = sign.y + sign.h / 2 + 1
  const lines = [...new Set(cards.map((c) => n(c.line)))]
  const edge = s.plan.over ? 12 : 4
  // On the smallest phones the count has the tab to itself.
  const one = !s.plan.over || sign.w > 230
  const most = clamp(sign.h * (s.plan.over ? 0.46 : 0.64), 14, 24)
  const size = one
    ? Math.min(
        most,
        (most * (sign.w - 2 * edge - 18)) / (wide(count, most) + wide(LABELS.one, most * 0.9)),
      )
    : most
  return (
    (s.plan.over
      ? tabbed(w, sign, '#2f8f86', '#0f4f48', small ? 3 : 4)
      : plate(w, '#2f8f86', '#0f4f48', small ? 3 : 4, 14)) +
    (one
      ? text(sign.x + edge, y, size, count, '#fff', 'start') +
        text(right(sign) - edge, y, size * 0.9, LABELS.one, '#ffe9a8', 'end')
      : text(sign.x + sign.w / 2, y, fitted(count, size, sign.w - 9, 10), count, '#fff')) +
    lines
      .map(
        (l) =>
          path(`M${n(w.x + 3)} ${l}H${n(right(w) - 3)}`, { ink: '#0f4f48', w: 4 }) +
          path(`M${n(w.x + 3)} ${l}H${n(right(w) - 3)}`, { ink: '#f6e3b8', w: 1.8 }),
      )
      .join('')
  )
}
/** KS-09: where a name breaks that has no room in one row. */
const BROKEN: Readonly<Record<string, readonly string[]>> = {
  parallelogram: ['parallelo-', 'gram'],
}
/** Each side of a card is drawn once: its middle is at 0, 0. */
const drawn = new WeakMap<Card, { readonly looks: Looks; readonly sides: Map<string, string> }>()
function side(s: Scene, c: Card, i: number, back: boolean): string {
  let was = drawn.get(c)
  if (was?.looks !== s.looks) {
    was = { looks: s.looks, sides: new Map() }
    drawn.set(c, was)
  }
  const key = back ? 'back' : s.gone === i ? 'bare' : 'front'
  const made = was.sides.get(key) ?? sideOf(s, c, i, back)
  was.sides.set(key, made)
  return made
}
function sideOf(s: Scene, c: Card, i: number, back: boolean): string {
  const { r, kite, tail, name } = c
  const m = middle(r)
  const spot = { x: kite.x + kite.w / 2 - m.x, y: kite.y + kite.h / 2 - m.y }
  const own = { x: r.x - m.x, y: r.y - m.y, w: r.w, h: r.h }
  const sheet = (fill: string, ink: string): string =>
    box(own.x + 2, own.y + 4, r.w, r.h, 9, { fill: 'rgba(10,50,45,.4)', w: 0 }) +
    box(own.x, own.y, r.w, r.h, 9, { fill, ink, w: 3 })
  // A corner that stands up a little: it can be turned.
  const f = name ? clamp(r.w * 0.055, 6, 13) : clamp(r.w * 0.13, 8, 17)
  const fold = at(
    own.x + r.w,
    own.y + r.h,
    path(`M${n(-f - 2)} 2L2 ${n(-f - 2)}V2Z`, { fill: '#2f8f86', w: 0 }) +
      path(`M${n(-f)} 0L${n(-f + 1)} ${n(-f + 1)}L0 ${n(-f)}Z`, {
        fill: back ? PAPER : '#dcb27c',
        ink: WOOD,
        w: 2.4,
      }),
  )
  const size = { w: kite.w, h: kite.h }
  const p = laid(hung(s.job, i), size.w, size.h)
  // The squares end over the name.
  const lined = {
    ...{ x: own.x + 3 - spot.x, y: own.y + 3 - spot.y, w: r.w - 6 },
    h: (name ? name.y - m.y - name.size * 0.62 : own.y + r.h - 3) - own.y - 3,
  }
  const art = back
    ? sheet('#d9b384', '#7a5127') + at(spot.x, spot.y, ghost(p))
    : sheet(PAPER, WOOD) +
      at(
        spot.x,
        spot.y,
        squares(hung(s.job, i), size.w, size.h, lined, clamp(Math.min(r.w, r.h) * 0.1, 8, 19)),
      ) +
      (s.gone === i ? '' : at(spot.x, spot.y, sailOf(s, i, size.w, size.h, tail * 1.04)))
  const called = hung(s.job, i).shape.name
  const rows = name && wide(called, 9) > name.w ? [...(BROKEN[called] ?? [called])] : [called]
  const label = name
    ? block(
        name.x - m.x,
        name.y - m.y,
        Math.min(...rows.map((t) => fitted(t, name.size, name.w, 8))),
        rows,
        back ? '#7a5127' : INK,
      )
    : ''
  return art + fold + label
}
function card(s: Scene, c: Card, i: number): string {
  const { r } = c
  const t = s.turned[i] ?? 0
  const back = t > 0.5
  const k = Math.max(0.04, Math.abs(Math.cos(t * Math.PI)))
  const down = s.press?.kind === 'card' && s.press.i === i
  const m = middle(r)
  return (
    `<g transform="translate(${n(m.x)} ${n(m.y + (down ? 2 : 0))}) scale(${k.toFixed(3)} 1)">${side(s, c, i, back)}</g>` +
    peg(m.x, r.y - (s.plan.small ? 4 : 6.5), s.plan.small ? 0.8 : 1.1)
  )
}
export const cards = (s: Scene): string => s.plan.cards.map((c, i) => card(s, c, i)).join('')

// ── the board with the questions ──
export function board(s: Scene): string {
  const { board: b, head, small } = s.plan
  const up = s.plan.over
  const title = asksLeft(s.job, s.work)
  const size = fitted(title, clamp(head.h * (up ? 0.5 : 0.68), 14, 22), head.w - 14, 11)
  return (
    (up
      ? tabbed(b, head, '#c98849', '#6b3c14', small ? 3 : 4)
      : plate(b, '#c98849', '#6b3c14', small ? 3 : 4, 14)) +
    text(
      head.x + head.w / 2,
      head.y + head.h / 2,
      size,
      title,
      left(s.job, s.work) > 0 ? '#fff' : '#ffe9a8',
    ) +
    questions(s)
  )
}

// ── the child ──
export function customer(s: Scene, d: Doing, off: Point = { x: 0, y: 0 }, lean = 0): string {
  const { child: c } = s.plan
  return at(c.x + off.x, c.y + off.y, child(s.looks.who, d), c.k, lean)
}
export const speaks = (s: Scene): string => {
  const { says, child: c, u, small } = s.plan
  const wideOne = s.plan.shape === 'wide'
  const to = wideOne ? { x: c.x, y: c.y - 118 * c.k } : { x: c.x + 30 * c.k, y: c.y - 84 * c.k }
  return bubble(says, to, childSays(s.job, s.work), clamp(15.5 * u, 14, 21), small ? 10.5 : 13)
}
/** Where the child's hand is in the window. */
export function handOf(s: Scene, up: boolean, off: Point = { x: 0, y: 0 }): Point {
  const { child: c } = s.plan
  const g = grip(up)
  return { x: c.x + off.x + g.x * c.k, y: c.y + off.y + g.y * c.k }
}
/** What is under a pointer, where the cards and the questions are. */
export const cardFoot = (r: Rect): number => foot(r)
