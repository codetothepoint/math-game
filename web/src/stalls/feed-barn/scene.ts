// What Feed Barn looks like at any moment (specs/stalls/w04-feed-barn.md §2 and §3): a row for each animal, the piles, and what a
// result shows. Nothing here changes anything: it is all worked out from the round, the player's work and how far the result is.
import { oval, path } from '../../town-games/draw.ts'
import { ease, lerp, type Point } from '../../town-games/stage.ts'
import type { Layout } from '../shop/kind.ts'
import { MADE } from '../shop/look.ts'
import { animal } from './animals.ts'
import { ASK, board, ropes, slip, snore, stall, tag, tick } from './barn.ts'
import { n, put, type Face } from './face.ts'
import {
  badge,
  BOARD,
  heap,
  netted,
  row,
  strapped,
  ten,
  troughBack,
  troughFront,
  wisps,
} from './hay.ts'
import type { Plan } from './plan.ts'
import { wayTo, type Came, type Dinner } from './rounds.ts'

/** The bigger pile, or the single bales. */
export type What = 'big' | 'one'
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
  readonly loads: readonly (readonly [number, number])[]
  readonly snore: number
  /** Something is in the hand: they have all seen it. */
  readonly eager: boolean
  readonly blink: number
  readonly land: readonly number[]
  readonly no: readonly number[]
  readonly hat: number
  readonly flower: number
  readonly layout: Layout
  readonly calm: boolean
}
const clamp = (v: number, a = 0, b = 1): number => Math.max(a, Math.min(b, v))
const pop = (t: number): number => (t <= 0 ? 0 : t >= 1 ? 1 : t * (1 + 0.5 * Math.sin(t * Math.PI)))

// ── what lies in a trough ──
/** The player's own: dinners or tens first, each still in its strap or its net, and then the single ones. */
export function hay(
  d: Dinner,
  x: number,
  y: number,
  w: number,
  h: number,
  [big, one]: readonly [number, number],
  land = 1,
): string {
  let s = ''
  const last = big + one - 1
  // What has just been put in comes down the last little way.
  const drop = (i: number): number => (i === last && land < 0.3 ? -(1 - land / 0.3) * h * 0.9 : 0)
  for (let i = 0; i < big; i++) {
    const at = x + i * d.many * w
    s += d.pile === 'ten' ? netted(at, y + drop(i), w, h) : strapped(at, y + drop(i), w, h, d.many)
  }
  const rest = x + big * d.many * w
  if (one > 0 && land < 0.3 && last >= big)
    return s + row(rest, y, w, h, one - 1) + row(rest + (one - 1) * w, y + drop(last), w, h, 1)
  return s + row(rest, y, w, h, one)
}
/** The tags of the dinners in a trough, which hang over its front. */
const tags = (d: Dinner, q: Plan, y: number, big: number): string =>
  Array.from({ length: big }, (_, i) =>
    label(d, q, q.x + i * d.many * q.bale.w, y, q.bale.w, q.bale.h),
  ).join('')
/** What a dinner's or a ten's tag says. */
const label = (d: Dinner, q: Plan, x: number, y: number, w: number, h: number): string =>
  d.pile === 'ten'
    ? ten(x, y, w, h, 13.2 * q.dp)
    : badge(x, y, w, h, d.many, d.eaters[0]?.who ?? 'goat')
/** FE-06: the player's work as math. */
export function written(d: Dinner, [big, one]: readonly [number, number]): string {
  if (big + one === 0) return ''
  if (d.pile === 'ten') return String(big * 10 + one)
  const parts: string[] = []
  if (big > 0) parts.push(big === 1 ? String(d.many) : `${String(big)} × ${String(d.many)}`)
  if (one > 0) parts.push(String(one))
  return parts.join(' + ')
}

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
    // FE-01: a dinner that is given has the strap its copies on the pile have.
    lies =
      z > 0 && hidden(s, i)
        ? ''
        : d.pile === 'dinner'
          ? strapped(x, at.y, bale.w, bale.h, d.many)
          : row(x, at.y, bale.w, bale.h, e.n)
  } else if (eat <= 0 || !ended)
    lies = hay(d, x, at.y, bale.w, bale.h, s.loads[k] ?? [0, 0], s.land[k])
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
    const text = written(d, s.loads[k] ?? [0, 0])
    hangs += text
      ? slip(at.tag.x, at.tag.y + 2, text, q.num)
      : tag(at.tag.x, at.tag.y, ASK, q.num, MADE)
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

  // With something in the hand, every trough it could go to is marked, whichever is right.
  if (s.eager && k >= 0) {
    const rim = `x="${n(x - 17)}" y="${n(at.y - bale.h - 5)}" width="${n(long + 34)}" height="${n(bale.h + BOARD + 14)}" rx="13" fill="none"`
    after += `<rect ${rim} stroke="#fff" stroke-width="9"/><rect ${rim} stroke="${MADE}" stroke-width="4.6"/>`
  }
  const upper = at.y - deep
  const bigs =
    k < 0
      ? d.pile === 'ten' || (z > 0 && hidden(s, i))
        ? 0
        : 1
      : eat > 0
        ? 0
        : (s.loads[k]?.[0] ?? 0)
  const ten = d.pile === 'ten' ? bale.w * 10 : 0
  const trough = troughBack(x, at.y, long, bale.h + deep)
  // The door and the trough's back, then the hay and what hangs over it, then whoever looks out, and what is in front of them.
  return [
    behind + trough,
    (deep > 0 && z >= 1
      ? path(`M${n(x)} ${n(upper + 3.5)}h${n(long)}`, { ink: '#54301c', w: 3 })
      : '') + lies,
    hangs,
    beast + front,
    troughFront(x, at.y, long, bale.h + deep, ten) + tags(d, q, at.y, bigs) + after,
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

// ── the piles ──
/** FE-03: a few of them on each other, so that nobody thinks they will run out. */
export function pile(d: Dinner, q: Plan, what: What, lit: boolean): string {
  const r = q.piles[what === 'big' ? 0 : 1]
  const { w, h } = q.heap
  const y = r.y + r.h - 9
  const wide = what === 'big' ? w * d.many : w * 2.4
  const x = r.x + (r.w - wide) / 2
  const plank =
    path(`M${n(x - 12)} ${n(y)}h${n(wide + 24)}v9h${n(-wide - 24)}Z`, { fill: '#c98546', w: 4 }) +
    path(`M${n(x)} ${n(y + 9)}v5M${n(x + wide)} ${n(y + 9)}v5`, { w: 6 })
  let s = lit
    ? `<rect x="${n(x - 20)}" y="${n(r.y - 12)}" width="${n(wide + 40)}" height="${n(r.h + 24)}" rx="18" fill="rgba(255,255,255,.6)" stroke="${MADE}" stroke-width="5"/>`
    : ''
  s += plank
  if (what === 'one') {
    const l = x + wide / 2 - w * 1.1
    s += row(l, y, w, h, 1) + row(l + w * 1.18, y, w, h, 1)
    return (
      s +
      (lit
        ? put(l + w * 0.6, y - h - 9, row(0, 0, w, h, 1), ' rotate(-6)')
        : row(l + w * 0.6, y - h, w, h, 1))
    )
  }
  const layers = d.pile === 'ten' ? 3 : 2
  let named = ''
  for (let j = 0; j < layers; j++) {
    const up = lit && j === layers - 1 ? 9 : 0
    const off = (j % 2) * Math.min(8, w * 0.2)
    s +=
      d.pile === 'ten'
        ? netted(x + off, y - j * h - up, w, h)
        : strapped(x + off, y - j * h - up, w, h, d.many)
    named += label(d, q, x + off, y - j * h - up, w, h)
  }
  return s + named
}
/** What is in the hand, over the finger. */
export function thing(d: Dinner, q: Plan, what: What, at: Point): string {
  const w = Math.max(q.bale.w, 15)
  const h = Math.max(q.bale.h, 20)
  const count = what === 'big' ? d.many : 1
  const x = at.x - (w * count) / 2
  const y = at.y - 16
  const s =
    what === 'one'
      ? row(x, y, w, h, 1)
      : d.pile === 'ten'
        ? netted(x, y, w, h) + label(d, q, x, y, w, h)
        : strapped(x, y, w, h, count) + label(d, q, x, y, w, h)
  return `<g transform="rotate(-3 ${n(at.x)} ${n(at.y)})">${s}</g>`
}

/** SH-01: up from a pile into a trough, until the player's first move: its tip at 0, 0. */
export const arrow = (long: number): string => {
  const d = `M0 0L24 25H10.5V${n(long)}h-21V25H-24Z`
  return path(d, { ink: '#fff', w: 11 }) + path(d, { fill: '#3f97ea', ink: MADE, w: 4.4 })
}

export { drawTop, drawWhy } from './why.ts'
