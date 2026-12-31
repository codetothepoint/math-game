// The ship at Counting House's quay, the small one that came before it, and who turns up when it goes well or doesn't
// (specs/stalls/w04-counting-house.md §3).
import { box, INK, oval, path } from '../../town-games/draw.ts'
import type { Rect } from '../shop/kind.ts'
import { GIVEN, move, sign } from '../shop/look.ts'
import { comma, SIZES, type Size } from '../shop/tens.ts'
import type { Plan } from './plan.ts'
import { SEA } from './port.ts'
import { fine, planks } from './piles.ts'
import type { Loads } from './rounds.ts'
import { wideOf } from './chart.ts'
import { LABEL } from './words.ts'

const n = (v: number): string => v.toFixed(1)
const TEAL = '#2f9c93'
const DEEP = '#0f4f4a'
const RED = '#d95b45'

/** How far left the bow comes in at a height. */
const bowAt = (p: Plan, y: number): number => {
  const top = p.deck - 26
  const t = Math.max(0, (y - top) / (p.keel - top))
  return p.right - (p.tall ? 44 : 84) * (0.35 * t + 0.65 * t * t)
}
function side(p: Plan, from: number): string {
  const { left, keel } = p
  const [a, b] = [bowAt(p, from), bowAt(p, (from + keel) / 2)]
  const foot = bowAt(p, keel)
  return `L${n(a)} ${n(from)}Q${n(b)} ${n((from + keel) / 2)} ${n(foot)} ${n(keel)}H${n(left + 52)}Q${n(left + 40)} ${n(keel - 22)} ${n(left + 6)} ${n(keel - 34)}`
}
/** Where the propeller is. */
export const propAt = (p: Plan): readonly [number, number] => [p.left + 14, p.keel - 12]
export function propeller(p: Plan, turn: number): string {
  const [x, y] = propAt(p)
  const wide = Math.abs(Math.cos(turn)) * 15 + 3
  return (
    path(`M${n(x)} ${n(y)}h34`, { ink: '#4a5668', w: 9 }) +
    oval(x, y - 12, wide * 0.62, 12, { fill: '#f1c04a', ink: '#6e4a0c', w: 4 }) +
    oval(x, y + 12, wide * 0.62, 12, { fill: '#f1c04a', ink: '#6e4a0c', w: 4 }) +
    oval(x, y, 6, 6, { fill: '#fff1c4', ink: '#6e4a0c', w: 3.5 })
  )
}

/** The hull with its holds open, the cabin and the flag, but nothing that is in them. */
export function hull(p: Plan, broken: Size | null, down = 0): string {
  const { left, end, rail, floor, water, deck, keel, right, flag, tall, hold } = p
  const top = rail - 10
  const shell = `M${n(left)} ${n(top)}H${n(end + 6)}V${n(deck)}H${n(right - 34)}Q${n(right - 12)} ${n(deck - 4)} ${n(right)} ${n(deck - 26)}${side(p, deck - 26)}L${n(left)} ${n(top + 20)}Z`
  const boot = water - 2
  const under = `M${n(left + 5)} ${n(boot)}H${n(bowAt(p, boot))}${side(p, boot)}Z`
  // The cabin on the fore deck, its funnel behind it, and the mast the flag is on.
  const cw = tall ? 58 : Math.min(112, (right - end) * 0.5)
  const ch = tall ? 62 : 66
  const cx = end + (tall ? 8 : 14)
  const cy = deck - ch
  const fx = cx + cw + (tall ? 2 : 14)
  const mast = tall ? cx + 20 : flag.x + 5
  const funnel =
    box(fx, cy - 14, tall ? 20 : 30, ch + 14, 3, { fill: RED, ink: '#64170f' }) +
    box(fx - 3, cy - 22, tall ? 26 : 36, 15, 4, { fill: '#3a3540' }) +
    path(`M${n(fx + 3)} ${n(cy + 8)}h${tall ? 14 : 24}`, { ink: '#fff6e0', w: 7 })
  const window = (x: number, r: number): string =>
    oval(x, cy + ch * 0.48, r, r, { fill: '#cdeefb', ink: DEEP, w: 4 }) +
    path(`M${n(x - r * 0.4)} ${n(cy + ch * 0.48)}l${n(r * 0.6)} ${n(-r * 0.6)}`, {
      ink: '#fff',
      w: 3,
    })
  const holds = SIZES.map((s) => {
    const r = hold(s)
    const open =
      box(r.x, top - 2, r.w, floor - top + 2, 0, { fill: '#cbdce6', w: 0 }) +
      box(r.x, top - 2, r.w, 12, 0, { fill: '#a9c0cf', w: 0 }) +
      planks(p, s) +
      path(`M${n(r.x)} ${n(top - 2)}V${n(floor)}H${n(r.x + r.w)}V${n(top - 2)}`, {
        ink: DEEP,
        w: 5,
      })
    if (s !== broken) return open
    // CH-05: nothing goes in here today.
    let boards = ''
    const h = (floor - top) / 5
    for (let i = 0; i < 5; i++)
      boards += box(r.x - 3, top + i * h, r.w + 6, h - 2, 3, {
        fill: i % 2 ? '#b98a5a' : '#c79a68',
        ink: '#6e4322',
        w: 4,
      })
    return (
      boards +
      path(
        `M${n(r.x + 9)} ${n(top + h / 2)}h.1M${n(r.x + r.w - 9)} ${n(top + h / 2)}h.1M${n(r.x + 9)} ${n(floor - h / 2)}h.1M${n(r.x + r.w - 9)} ${n(floor - h / 2)}h.1`,
        {
          ink: '#4a2810',
          w: 7,
        },
      )
    )
  }).join('')
  return (
    funnel +
    path(`M${n(mast)} ${n(deck)}V${n(flag.y + down - 2)}`, { ink: '#6e4322', w: 9 }) +
    box(cx, cy, cw, ch + 4, 6, { fill: '#fff6e0', ink: DEEP }) +
    box(cx - 6, cy - 8, cw + 12, 14, 5, { fill: '#fbc84a', ink: '#7d4a0c', w: 4 }) +
    (tall ? window(cx + cw / 2, 14) : window(cx + cw * 0.28, 15) + window(cx + cw * 0.72, 15)) +
    path(shell, { fill: TEAL, ink: DEEP, w: 0 }) +
    path(under, { fill: RED, w: 0 }) +
    path(`M${n(left + 4)} ${n(boot)}H${n(bowAt(p, boot))}`, { ink: '#fff6e0', w: 6 }) +
    path(`M${n(end + 24)} ${n(deck + 16)}H${n(right - 30)}`, { ink: '#6cc5bc', w: 5 }) +
    holds +
    path(shell, { ink: DEEP }) +
    path(`M${n(left + 52)} ${n(keel)}H${n(bowAt(p, keel))}`, { ink: '#64170f', w: 5 })
  )
}

/** The water in front of a hull, so that it stands in it. */
export function wash(p: Plan, sunk = false): string {
  const { left, right, water, keel, rail } = p
  const [l, r] = [left - 34, right + 26]
  const low = sunk ? water - rail : 0
  let top = `M${n(l)} ${n(water + 8)}`
  const step = (r - l) / 16
  for (let i = 0; i < 16; i++) top += `q${n(step / 2)} ${i % 2 ? 9 : -9} ${n(step)} 0`
  return (
    path(`${top}L${n(r - 20)} ${n(keel + 26 + low)}H${n(l + 20)}Z`, {
      fill: SEA,
      w: 0,
      // What went down with a ship can still be made out.
      more: `opacity="${sunk ? '.62' : '.86'}"`,
    }) + path(top, { ink: '#e2f6fd', w: 5 })
  )
}

/** A flag on the mast, with what is written on it. */
export function flag(r: Rect, lines: readonly (readonly [text: string, size: number])[]): string {
  const { x, y, w, h } = r
  const wave = `M${n(x)} ${n(y + 4)}Q${n(x + w * 0.3)} ${n(y - 5)} ${n(x + w * 0.55)} ${n(y + 4)}T${n(x + w)} ${n(y + 3)}L${n(x + w - 9)} ${n(y + h / 2)}L${n(x + w)} ${n(y + h - 3)}Q${n(x + w * 0.8)} ${n(y + h + 4)} ${n(x + w * 0.55)} ${n(y + h - 3)}T${n(x)} ${n(y + h - 3)}Z`
  const all = lines.reduce((sum, [, s]) => sum + s * 1.08, 0)
  let at = y + (h - all) / 2
  return (
    path(wave, { fill: '#fffaf0', ink: '#a83a18' }) +
    lines
      .map(([text, size]) => {
        const row = sign(x + w / 2 - 3, at + size * 0.52, text, size, GIVEN)
        at += size * 1.08
        return row
      })
      .join('')
  )
}

/** CH-17: the small ship, with what it took in it and how many that was. */
export function boat(p: Plan, small: number): string {
  const { boat: r, note } = p
  const digits: Loads = [small % 10, Math.floor(small / 10) % 10, Math.floor(small / 100) % 10, 0]
  const size = Math.max(note * 1.25, 24)
  const low = r.y + r.h
  const deck = low - Math.max(30, Math.min(46, r.h * 0.36))
  const says = `${comma(small)} ${LABEL.crates}`
  const letters = Math.min(size, low - deck - 10, (r.w - 60) / wideOf(says, 1))
  const plate = wideOf(says, letters) + 18
  const each = (r.w - 40) / 3
  const high = deck - r.y - 2
  let piles = ''
  const put = (s: Size, i: number, u: number): void => {
    const x = r.x + 20 + (2 - s) * each + (each - (s === 0 ? 9.3 : 13.4) * u) / 2
    if (s === 2) piles += fine(2, x, deck - i * u, u)
    if (s === 1) piles = fine(1, x + i * 0.34 * u, deck - i * 0.3 * u, u) + piles
    if (s === 0) piles += fine(0, x + i * u, deck, u)
  }
  const sides = [each / 9.8, Math.min(each / 14, high / 4), Math.min(each / 14, high / 12)] as const
  for (const s of [2, 1, 0] as const) for (let i = 0; i < digits[s]; i++) put(s, i, sides[s])
  const hull = `M${n(r.x)} ${n(deck - 12)}Q${n(r.x + 6)} ${n(deck)} ${n(r.x + 18)} ${n(deck)}H${n(r.x + r.w - 26)}Q${n(r.x + r.w - 8)} ${n(deck - 2)} ${n(r.x + r.w)} ${n(deck - 18)}Q${n(r.x + r.w - 6)} ${n(low - 8)} ${n(r.x + r.w - 40)} ${n(low)}H${n(r.x + 26)}Q${n(r.x + 4)} ${n(low - 6)} ${n(r.x)} ${n(deck - 12)}Z`
  return (
    piles +
    path(hull, { fill: '#fbc84a', ink: '#7d4a0c' }) +
    box(r.x + r.w / 2 - plate / 2, deck + 5, plate, low - deck - 9, 8, {
      fill: '#fffaf0',
      ink: '#7d4a0c',
      w: 3.5,
    }) +
    sign(r.x + r.w / 2, (deck + low) / 2 + 1, says, letters, GIVEN) +
    path(
      `M${n(r.x - 12)} ${n(low - 2)}q12 -8 24 0t24 0t24 0t24 0${'t24 0'.repeat(Math.max(0, Math.floor((r.w - 80) / 24)))}`,
      { ink: '#e2f6fd', w: 5 },
    )
  )
}

// ── who turns up ──
/** Standing on 0, 0, about 44 tall, looking right. */
export const gull = (flap = 0): string =>
  path('M-5 -9V0M5 -9V0M-9 0h7M1 0h8', { ink: '#e08a24', w: 3.5 }) +
  path('M-26 -20L-40 -24L-30 -13Z', { fill: '#9aa8b8', w: 3.5 }) +
  path('M-28 -19Q-20 -34 2 -30Q18 -28 18 -18Q14 -7 -4 -8Q-20 -9 -28 -19Z', { fill: '#fff', w: 4 }) +
  (flap > 0
    ? path(`M-14 -24Q-22 ${n(-24 - 34 * flap)} -44 ${n(-26 - 30 * flap)}Q-30 -12 4 -20Z`, {
        fill: '#c3ced9',
        w: 3.5,
      })
    : path('M-26 -19Q-12 -30 6 -22Q-6 -10 -26 -19Z', { fill: '#c3ced9', w: 3.5 })) +
  oval(15, -34, 11, 10.5, { fill: '#fff', w: 4 }) +
  path('M25 -36L40 -31L25 -28Z', { fill: '#f4b63f', w: 3 }) +
  oval(18, -36, 2.6, 3.4, { fill: INK, w: 0 })

/** Standing on 0, 0. `wave` lifts its big claw. */
export function crab(wave: number): string {
  const claw = (k: number, up: number): string =>
    `<g transform="scale(${String(k)} 1)">` +
    path(`M24 -20Q40 -22 ${n(42)} ${n(-30 - up * 20)}`, { w: 11 }) +
    path(`M24 -20Q40 -22 ${n(42)} ${n(-30 - up * 20)}`, { ink: '#ef6a4c', w: 4 }) +
    move(
      42,
      -34 - up * 20,
      path('M-11 2Q-16 -20 -2 -25L1 -12L8 -24Q18 -14 9 4Q-2 10 -11 2Z', { fill: '#ef6a4c', w: 4 }),
      ` rotate(${n(up * 16)})`,
    ) +
    '</g>'
  return (
    path('M-20 -10L-34 0M-14 -7L-24 4M20 -10L34 0M14 -7L24 4', { w: 5 }) +
    claw(-1, 0.1) +
    claw(1, wave) +
    path('M-10 -28V-40M10 -28V-40', { w: 4.5 }) +
    path('M-30 -18Q-26 -34 0 -34Q26 -34 30 -18Q22 -2 0 -2Q-22 -2 -30 -18Z', {
      fill: '#ef6a4c',
      w: 4.5,
    }) +
    oval(-10, -44, 7.5, 8, { fill: '#fff', w: 3.5 }) +
    oval(10, -44, 7.5, 8, { fill: '#fff', w: 3.5 }) +
    oval(-8, -44, 3, 4, { fill: INK, w: 0 }) +
    oval(12, -44, 3, 4, { fill: INK, w: 0 }) +
    path('M-9 -17q9 9 18 0', { w: 3.5 })
  )
}
/** A fish that has been left in a puddle, 0, 0 its middle. */
export const fish = (): string =>
  oval(0, 12, 46, 12, { fill: '#8fcbe2', ink: '#5f7f90', w: 3.5 }) +
  path('M-20 2L-38 -10L-34 14Z', { fill: '#f2a93b', w: 4 }) +
  path('M-24 2Q-6 -24 22 -10Q32 -2 28 8Q8 18 -24 2Z', { fill: '#ffc65c', w: 4 }) +
  oval(12, -5, 6, 6.5, { fill: '#fff', w: 3 }) +
  oval(13, -7, 2.6, 3.2, { fill: INK, w: 0 }) +
  path('M4 -15l14 4M20 5q4 -4 8 0', { w: 3.5 }) +
  path('M-30 14q30 9 60 0', { ink: '#d6f1fb', w: 3.5 })

export const drop = (x: number, y: number, r: number): string =>
  path(
    `M${n(x)} ${n(y - r * 1.7)}Q${n(x + r * 1.2)} ${n(y)} ${n(x)} ${n(y + r)}Q${n(x - r * 1.2)} ${n(y)} ${n(x)} ${n(y - r * 1.7)}Z`,
    {
      fill: '#bfe9fa',
      ink: '#3f8fb8',
      w: 3,
    },
  )
/** A ring of smoke, k of the way to where it is widest. */
export const ringOf = (x: number, y: number, k: number): string =>
  oval(x, y, 9 + 15 * k, 5 + 8 * k, { ink: '#8d97a8', w: 10 }) +
  oval(x, y, 9 + 15 * k, 5 + 8 * k, { ink: '#fff', w: 5.5 })
/** The mark on what went well (PT-04). */
export const tick = (x: number, y: number, k: number, r = 22): string =>
  k <= 0
    ? ''
    : move(
        x,
        y,
        oval(0, 0, r, r, { fill: '#2f9e44', ink: '#fff', w: 4 }) +
          path(
            `M${n(-r * 0.45)} ${n(r * 0.02)}L${n(-r * 0.1)} ${n(r * 0.38)}L${n(r * 0.5)} ${n(-r * 0.36)}`,
            { ink: '#fff', w: r * 0.26 },
          ),
        ` scale(${(k < 1 ? 1 + 0.5 * Math.sin(k * Math.PI) : 1).toFixed(2)})`,
      )
/** The funnel's top, and the bow's. */
export function spots(p: Plan): {
  funnel: readonly [number, number]
  bow: readonly [number, number]
} {
  const cw = p.tall ? 58 : Math.min(112, (p.right - p.end) * 0.5)
  const ch = p.tall ? 62 : 66
  const fx = p.end + (p.tall ? 8 : 14) + cw + (p.tall ? 12 : 29)
  return { funnel: [fx, p.deck - ch - 24], bow: [p.right - 14, p.deck - 26] }
}
