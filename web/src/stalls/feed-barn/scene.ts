// What Feed Barn looks like at any moment (specs/stalls/w04-feed-barn.md §2 and §3): a row for each animal, the bundles, and what a
// result shows. Nothing here changes anything: it is all worked out from the round, the player's work and how far the result is.
import { box, oval, path } from '../../town-games/draw.ts'
import { ease, lerp, type Point } from '../../town-games/stage.ts'
import type { Layout } from '../shop/kind.ts'
import { GIVEN, MADE, words } from '../shop/look.ts'
import { animal } from './animals.ts'
import { ASK, board, missed, ropes, slip, snore, stall, tag, tagWide, tick } from './barn.ts'
import { n, put, type Face } from './face.ts'
import {
  BOARD,
  HAY,
  heap,
  net,
  netted,
  row,
  string,
  stringOf,
  tied,
  troughBack,
  troughFront,
  wisps,
} from './hay.ts'
import { missGap, missOf, missSize, stack, type Bundle, type Plan } from './plan.ts'
import { TEN, wayTo, type Came, type Dinner } from './rounds.ts'

/** What the player put in a trough, thing by thing: the tens first (FE-04). */
export type Load = readonly number[]
export const total = (load: Load): number => load.reduce((a, b) => a + b, 0)
/** What a result shows, each from 0 to 1: the lists have one for every trough that was filled. */
export interface Show {
  ring: number
  eat: number[]
  look: number[]
  back: number[]
  burp: number[]
  sign: number[]
  hat: number[]
  slide: number[]
  sneeze: number[]
  move: number
  /** How many copies have come over. */
  copies: number
  under: number
  math: number
}
export interface Scene {
  readonly d: Dinner
  readonly q: Plan
  readonly show: Show
  readonly ended: boolean
  readonly got: readonly number[]
  readonly how: readonly Came[]
  /** Which eaters' troughs were to be filled. */
  readonly all: readonly number[]
  readonly hero: number
  /** How many bales each thing in each trough has, from the left. */
  readonly loads: readonly Load[]
  readonly snore: number
  /** Something is in the hand: they have all seen it. */
  readonly eager: boolean
  readonly blink: number
  /** Seconds since something was put in each trough, and which of the things there it is. */
  readonly land: readonly number[]
  readonly newest: readonly number[]
  readonly no: readonly number[]
  readonly hat: number
  readonly flower: number
  readonly layout: Layout
  readonly calm: boolean
}
const clamp = (v: number, a = 0, b = 1): number => Math.max(a, Math.min(b, v))
const pop = (t: number): number => (t <= 0 ? 0 : t >= 1 ? 1 : t * (1 + 0.5 * Math.sin(t * Math.PI)))

// ── what lies in a trough ──
/** FE-05: the player's own, each still tied up or in its net. */
export function hay(
  x: number,
  y: number,
  w: number,
  h: number,
  load: Load,
  newest = -1,
  land = 1,
): string {
  let [s, at] = ['', x]
  load.forEach((n, i) => {
    // What has just been put in comes down the last little way.
    const drop = i === newest && land < 0.3 ? -(1 - land / 0.3) * h * 0.9 : 0
    s += n === TEN ? netted(at, y + drop, w, h) : tied(at, y + drop, w, h, n)
    at += n * w
  })
  return s
}
/** FE-06: how many the player has put there, and nothing about what the sign means. */
export const written = (load: Load): string => (load.length > 0 ? String(total(load)) : '')

// ── a row ──
/** Whose sign is eaten when a trough comes out short: the one that says how much it should have had. */
const signOf = (s: Scene, k: number): number => s.d.signs.indexOf(wayTo(s.d, s.all[k] ?? 0).sign)
function faceOf(s: Scene, i: number, k: number): Face {
  const { show, how } = s
  if (!s.ended) {
    const shy = k >= 0 && (s.no[k] ?? 1) < 0.6
    return {
      eyes: shy ? 'squeeze' : s.blink === i ? 'shut' : s.eager ? 'look' : 'open',
      mouth: shy ? 'sad' : 'calm',
      ears: s.eager && !shy ? 0.45 : 0,
    }
  }
  if (k < 0) {
    // Its own dinner stays where it is, to compare with: it waits, and only nibbles.
    const done = show.move > 0 && how.every((h) => h === 'just')
    const jaw = Math.abs(Math.sin(show.eat.reduce((a, b) => a + b, 0) * 14))
    return done
      ? { eyes: 'shut', straw: true }
      : { eyes: 'open', mouth: show.move > 0 ? 'calm' : 'chew', jaw, straw: true }
  }
  const [eat, look, back, burp, slide, sneeze] = (
    ['eat', 'look', 'back', 'burp', 'slide', 'sneeze'] as const
  ).map((key) => show[key][k] ?? 0) as [number, number, number, number, number, number]
  const [sign, hat] = [show.sign[k] ?? 0, show.hat[k] ?? 0]
  if (eat < 1)
    return {
      eyes: eat > 0 ? 'glad' : 'wide',
      mouth: eat > 0 ? 'chew' : 'open',
      jaw: Math.abs(Math.sin(eat * 26)),
      ears: eat > 0 ? 0.2 : 0.7,
    }
  if (how[k] === 'just') {
    if (burp >= 0.75) return { eyes: 'shut', straw: true }
    return burp > 0 && burp < 0.55
      ? { eyes: 'squeeze', mouth: 'open', ears: 0.8 }
      : { eyes: 'glad', mouth: 'calm' }
  }
  if (how[k] === 'over') {
    if (slide > 0) return { eyes: 'wide', mouth: 'oh', ears: sneeze > 0 && sneeze < 1 ? 1 : 0.75 }
    return { eyes: back > 0 ? 'wide' : 'glad', mouth: 'sad' }
  }
  const chews = (t: number): boolean => t > 0.62 && t < 1
  if (chews(sign) || chews(hat) || (sign >= 1 && hat <= 0))
    return { eyes: 'glad', mouth: 'chew', jaw: Math.abs(Math.sin((sign + hat) * 30)), ears: 0.2 }
  if (sign > 0 && hat < 1) return { eyes: 'look', mouth: 'open', ears: 0.6 }
  return hat >= 1
    ? { eyes: 'look', mouth: 'sad' }
    : { eyes: 'wide', mouth: look > 0 ? 'sad' : 'oh', ears: 0.5 }
}
/** Where its head is: at its door, or along the trough with its mouth in the hay. */
function headAt(s: Scene, i: number, k: number): { x: number; y: number; k: number; turn: number } {
  const row = s.q.rows[i]
  if (!row) return { x: 0, y: 0, k: 1, turn: 0 }
  const home = { x: row.head.x, y: row.head.y, k: row.head.k, turn: 0 }
  if (k < 0) return home
  if (!s.ended) {
    const t = s.no[k] ?? 1
    return t < 0.6 ? { ...home, x: home.x + Math.sin(t * 32) * 7 * (1 - t / 0.6) } : home
  }
  const [eat, back] = [s.show.eat[k] ?? 0, s.show.back[k] ?? 0]
  if (eat <= 0 || back >= 1) {
    const sneeze = s.show.sneeze[k] ?? 0
    const burp = s.show.burp[k] ?? 0
    const up = burp > 0 && burp < 0.55 ? -Math.sin((burp / 0.55) * Math.PI) * 9 : 0
    const jump = sneeze > 0.3 && sneeze < 0.7 ? 5 : 0
    return { ...home, y: home.y + up + jump }
  }
  const eats = Math.min(s.got[k] ?? 0, s.d.eaters[i]?.n ?? 0)
  const look = s.show.look[k] ?? 0
  const there = {
    x:
      s.q.x +
      eats * s.q.bale.w * clamp((eat - 0.1) / 0.86) -
      10 * home.k +
      Math.sin(look * Math.PI * 4) * 16,
    y:
      row.y -
      s.q.bale.h * 0.35 +
      34 * home.k +
      Math.sin(eat * 40) * 3 -
      Math.sin(look * Math.PI) * 26,
  }
  const t = ease(clamp(eat / 0.12)) * (1 - ease(back))
  return {
    x: lerp(home.x, there.x, t),
    y: lerp(home.y, there.y, t),
    k: home.k,
    turn: t * 7,
  }
}
/** The parts of a row, from the back to the front. */
export function drawRow(s: Scene, i: number): string[] {
  const { d, q, show, ended, all } = s
  const at = q.rows[i]
  const e = d.eaters[i]
  if (!at || !e) return []
  const k = all.indexOf(i)
  const { bale, x, long } = q
  const z = ease(show.move)
  const name = Math.max(Math.min(at.half * 0.6, 26), 13.2 * q.dp)
  const [behind, front] = stall(at.door, at.half, e.who, name)
  const hero = i === s.hero
  const deep = hero ? q.extra * z : 0
  const eat = k < 0 ? 0 : (show.eat[k] ?? 0)

  let lies = ''
  if (k < 0) {
    // FE-05: a dinner that is given is loose.
    lies = z > 0 && hidden(s, i) ? '' : row(x, at.y, bale.w, bale.h, e.n)
  } else if (eat <= 0 || !ended)
    lies = hay(x, at.y, bale.w, bale.h, s.loads[k] ?? [], s.newest[k], s.land[k])
  else if (!(hero && z > 0)) {
    const [had, needs] = [s.got[k] ?? 0, e.n]
    const eats = Math.min(had, needs)
    const front = Math.min(eats, Math.round(eats * clamp((eat - 0.1) / 0.86)))
    const slide = show.slide[k] ?? 0
    if (eat < 1 || slide <= 0) lies = row(x + front * bale.w, at.y, bale.w, bale.h, had - front)
    if (eat > 0.1 && had > 0)
      lies += wisps(x + (eats * bale.w) / 2, at.y - 3, (eats * bale.w) / 2, 9, i, 1)
  }

  // ── what hangs there ──
  let hangs = ''
  for (const hung of at.signs) {
    const mine = all.findIndex((_, j) => signOf(s, j) === hung.sign)
    const eaten = ended && s.how[mine] === 'short' ? (show.sign[mine] ?? 0) : 0
    const r = hung.at
    // In the reason it is there again for the one it explains.
    const again = all[mine] === s.hero ? z : 0
    if (eaten > 0) hangs += ropes(r.x, r.y, r.w, 12, true)
    if (eaten <= 0) hangs += board(r.x, r.y, hung.says, q.how)
    else if (again > 0)
      hangs += `<g opacity="${again.toFixed(2)}">${board(r.x, r.y, hung.says, q.how)}</g>`
    if (ended && s.how[mine] === 'just' && (show.burp[mine] ?? 0) > 0.3)
      hangs += put(
        r.x + r.w - 6,
        r.y + 7,
        tick(Math.max(15, q.how.size * 0.66)),
        scaled(pop(clamp(((show.burp[mine] ?? 0) - 0.3) / 0.5))),
      )
  }
  if (e.given) hangs += tag(at.tag.x, at.tag.y, String(e.n), q.num)
  else if (!hero || show.math <= 0) {
    const text = written(s.loads[k] ?? [])
    hangs += text
      ? slip(at.tag.x, at.tag.y + 2, text, q.num)
      : tag(at.tag.x, at.tag.y, ASK, q.num, MADE)
    const said = ended && k >= 0 && !hero ? missOf(d, i, s.got[k] ?? 0) : ''
    if (said && show.under > 0)
      hangs +=
        `<g opacity="${ease(show.under).toFixed(2)}">` +
        missed(
          at.tag.x + tagWide(text, q.num) + missGap(q.how),
          at.tag.y + 2 + q.num * 0.65,
          said,
          missSize(q.how, q.dp),
        ) +
        '</g>'
  }

  // ── the animal ──
  const h = headAt(s, i, k)
  const slide = k < 0 ? 0 : (show.slide[k] ?? 0)
  const face = faceOf(s, i, k)
  const it = put(h.x, h.y, animal(e.who, face), ` rotate(${n(h.turn)}) scale(${h.k.toFixed(3)})`)
  // Behind the trough only as much of it is seen as looks over the front.
  const clip = `fb-${String(i)}`
  const low = h.turn > 0 ? at.y + BOARD : at.door.y + at.door.h - 4
  const beast =
    `<clipPath id="${clip}"><rect x="${n(at.door.x)}" y="${n(at.door.y - 200)}" width="${n(q.play.w + 200)}" height="${n(low - at.door.y + 200)}"/></clipPath>` +
    `<g clip-path="url(#${clip})">${it}</g>`
  let after = ''
  if (slide > 0 && k >= 0) after += buried(s, i, k, h, slide)
  if (ended && k >= 0 && eat > 0.1 && eat < 1)
    after += wisps(h.x + 16 * h.k, at.y - bale.h * 0.8, 22, 5, Math.floor(eat * 20))
  const burp = k < 0 ? 0 : (show.burp[k] ?? 0)
  if (burp > 0 && burp < 0.7) {
    const t = burp / 0.7
    after += [0, 1, 2]
      .map((j) =>
        oval(
          h.x + (24 + t * (26 + j * 15)) * h.k,
          h.y - (34 + j * 9 + t * 12) * h.k,
          5 + j * 2 + t * 4,
          4 + j * 2 + t * 3,
          {
            fill: '#eaf6d8',
            ink: '#6e8a4a',
            w: 3,
            more: `opacity="${(1 - t * t).toFixed(2)}"`,
          },
        ),
      )
      .join('')
  }

  // With something in the hand, every trough that is to be filled is marked, also one without room for it (FE-04).
  if (s.eager && k >= 0) {
    const rim = `x="${n(x - 17)}" y="${n(at.y - bale.h - 5)}" width="${n(long + 34)}" height="${n(bale.h + BOARD + 14)}" rx="13" fill="none"`
    after += `<rect ${rim} stroke="#fff" stroke-width="9"/><rect ${rim} stroke="${MADE}" stroke-width="4.6"/>`
  }
  const upper = at.y - deep
  const ten = d.tens ? bale.w * TEN : 0
  const trough = troughBack(x, at.y, long, bale.h + deep)
  // The door and the trough's back, then the hay and what hangs over it, then whoever looks out, and what is in front of them.
  return [
    behind + trough,
    (deep > 0 && z >= 1
      ? path(`M${n(x)} ${n(upper + 3.5)}h${n(long)}`, { ink: '#54301c', w: 3 })
      : '') + lies,
    hangs,
    beast + front,
    troughFront(x, at.y, long, bale.h + deep, ten) + after,
  ]
}
/** Sleep over everyone who is asleep: apart from the rest, because it goes on when nothing else does. */
export function drawSleep(s: Scene): string {
  if (!s.ended) return ''
  return s.q.rows
    .map((at, i) => {
      const face = faceOf(s, i, s.all.indexOf(i))
      return face.eyes === 'shut' && face.straw === true
        ? put(at.door.x + at.door.w * 0.74, at.door.y + at.door.h * 0.36, snore(s.snore + i * 0.4))
        : ''
    })
    .join('')
}
const scaled = (k: number): string => ` scale(${k.toFixed(3)})`
/** Whether the reason draws this trough's hay itself: it is cut, or it comes back after it was eaten. */
const hidden = (s: Scene, i: number): boolean => {
  const way = wayTo(s.d, s.hero)
  return way.from === i && way.cut
}
/** What was too much slides down the trough and over whoever sits at its end. */
function buried(
  s: Scene,
  i: number,
  k: number,
  h: { x: number; y: number; k: number },
  t: number,
): string {
  const at = s.q.rows[i]
  const e = s.d.eaters[i]
  if (!at || !e) return ''
  const { bale, x } = s.q
  const left = (s.got[k] ?? 0) - e.n
  const go = clamp(t / 0.62)
  let out = ''
  if (go < 1) {
    // In a few lumps, one behind the other.
    const lumps = Math.min(4, left)
    for (let j = 0; j < lumps; j++) {
      const share = Math.floor(left / lumps) + (j < left % lumps ? 1 : 0)
      const from = x + (e.n + (left / lumps) * j) * bale.w
      const u = clamp(go * 1.5 - j * 0.16)
      const tx = lerp(from, h.x - 20, ease(u))
      const lift = Math.sin(u * Math.PI) * 50 + u * 60 * h.k
      if (u < 1)
        out += put(tx, at.y - lift, row(0, 0, bale.w, bale.h, share), ` rotate(${n(-u * 70)})`)
    }
  }
  const rise = clamp((t - 0.3) / 0.6)
  const sneeze = s.show.sneeze[k] ?? 0
  const huff = sneeze > 0.3 && sneeze < 0.75 ? Math.sin(((sneeze - 0.3) / 0.45) * Math.PI) : 0
  if (rise > 0) {
    out += put(
      h.x,
      h.y,
      heap(pop(rise) * (1 + huff * 0.09) * (e.who === 'horse' || e.who === 'donkey' ? 1.15 : 1)),
      ` scale(${h.k.toFixed(3)})`,
    )
    if (huff > 0) {
      const u = (sneeze - 0.3) / 0.45
      out +=
        wisps(h.x + (30 + u * 70) * h.k, h.y - 40 * h.k, 26 + u * 40, 9, 2) +
        wisps(h.x, h.y - (100 + u * 50) * h.k, 40 + u * 20, 7, 5)
    }
  }
  return out
}

// ── the bundles ──
/** What they stand on. */
export const shelves = (q: Plan): string =>
  q.shelves
    .map(
      ({ x, y, w }) =>
        path(`M${n(x + 16)} ${n(y + 12)}v9M${n(x + w - 16)} ${n(y + 12)}v9`, { w: 9 }) +
        box(x, y, w, 13, 4, { fill: '#c98546', w: 4 }) +
        path(`M${n(x + 12)} ${n(y + 5)}h${n(w - 24)}`, { ink: '#e0a05c', w: 3 }),
    )
    .join('')
/** FE-03: one of them, on its foot at x, y: its bales on each other, tied up, with its number on a tag. */
function bundle(q: Plan, count: number, x: number, y: number): string {
  const w = q.heap
  let s = ''
  const lines = stack(count)
  const wide = (lines[0] ?? 1) * w
  const tint = { ...HAY, string: stringOf(count) }
  lines.forEach((of, j) => {
    const l = x - (of * w) / 2
    s += row(l, y - j * w, w, w, of, tint)
    if (count !== TEN) s += string(l, y - j * w, of * w, w, count)
  })
  if (count === TEN) s += net(x - wide / 2, y, wide, lines.length * w, lines.length)
  const size = q.label
  // What it counts is beside the number, as on every tag in the barn.
  const digits = size * 0.57 * (count > 9 ? 1.6 : 1)
  // Where they lie closer than a finger is wide, so do the number and its bale: no tag touches the next.
  const close = (q.bundles[0]?.at.w ?? 0) < 40 * q.dp
  const [b, by, edge] = (close ? [0.42, 0.1, 0.15] : [0.52, 0.2, 0.24]).map((k) => k * size) as [
    number,
    number,
    number,
  ]
  const [tw, th] = [digits + by + b + edge * 2, size * 1.16]
  // It hangs over the shelf's front, and hides no bale.
  const top = y - size * 0.06
  return (
    s +
    box(x - tw / 2, top, tw, th, size * 0.3, { fill: '#fffdf6', ink: stringOf(count), w: 4.4 }) +
    row(x + tw / 2 - edge - b, top + size * 0.84, b, b, 1) +
    words(x - tw / 2 + edge, top + size * 0.94, size, String(count), GIVEN)
  )
}
/** One to take from, and whether it is in hand. */
export function bundleAt(q: Plan, { n: count, at, x, y }: Bundle, lit: boolean): string {
  return (
    (lit
      ? box(at.x, at.y - 3, at.w, at.h + 6, 16, {
          fill: 'rgba(255,255,255,.72)',
          ink: MADE,
          w: 5,
        })
      : '') + bundle(q, count, x, y - (lit ? 5 : 0))
  )
}
/** What is in the hand, over the finger. */
export const thing = (q: Plan, count: number, at: Point): string =>
  `<g transform="rotate(-3 ${n(at.x)} ${n(at.y)})">${bundle(q, count, at.x, at.y - 16)}</g>`

/** SH-01: up from the row of bundles into a trough, until the player's first move: its tip at 0, 0. */
export const arrow = (long: number): string => {
  const d = `M0 0L24 25H10.5V${n(long)}h-21V25H-24Z`
  return path(d, { ink: '#fff', w: 11 }) + path(d, { fill: '#3f97ea', ink: MADE, w: 4.4 })
}

export { drawTop, drawWhy } from './why.ts'
