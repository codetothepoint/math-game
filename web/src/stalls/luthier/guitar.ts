// The whole guitar of level 5 and the jumps along its string (specs/stalls/w09-luthier.md LU-25), as SVG text.
import { card, MEANS } from '../shop/hollow.ts'
import type { Rect } from '../shop/kind.ts'
import { box, dot, f, fitted, path, see, text, wide } from '../shop/pen.ts'
import { scriptSize } from '../shop/script.ts'
import { GOLD, INK, PAPER } from '../shop/world-09.ts'
import { noteAt, plate, plateWide, WOOD } from './draw.ts'
import { along } from './fit.ts'
import { power } from './lengths.ts'
import { centered, powerScript } from './line.ts'
import { PLATE, type FretPlan, type LensPlan } from './plan.ts'
import { SIGN } from './words.ts'

const BONE = '#d9d4c4'
/** How many frets a fingerboard has here: a real one has a few less. */
const FRETS = 24
export const fretX = (p: FretPlan, frets: number): number => p.x0 + (p.x1 - p.x0) * along(frets)

const SOFT = '#5d4d6b'
/** "÷ ≈ 1.33", where a card has no room for "about". */
function near(x: number, y: number, frets: number): string {
  const { text: words } = power(frets, 2)
  const by = wide('÷ ', 12.5)
  const w = by + 12 + wide(words, 12.5)
  const from = x - w / 2
  const wave = (dy: number): string => `M${f(from + by)} ${f(y + dy)}q2.2 -2.6 4.4 0t4.4 0`
  return (
    text(from, y, 12.5, '÷', { fill: SOFT, at: 'start' }) +
    path(wave(-1.8) + wave(2.2), { ink: SOFT, w: 1.7 }) +
    text(from + by + 12, y, 12.5, words, { fill: SOFT, at: 'start' })
  )
}
/** What a jump divides the string by, under it: "÷ about 1.33". */
function under(x: number, y: number, frets: number, w: number, most: number): string {
  const words = SIGN.by(frets)
  const size = fitted([words], most, 12.5, w - 6)
  return wide(words, size) > w - 6 ? near(x, y, frets) : text(x, y, size, words, { fill: SOFT })
}
/** A jump, with its top left corner at 0, 0. */
export function jumpCard(frets: number, w: number, h: number): string {
  const tall = h >= 66
  const words = SIGN.frets(frets)
  let s =
    box(0, 0, w, h, 8, { fill: '#fdf4e2', ink: INK, w: 2 }) +
    box(3.5, 3.5, w - 7, tall ? 20 : 0, 5, tall ? { fill: '#dbe5f2' } : {})
  const line = powerScript(frets)
  let size = tall ? Math.min(31, h * 0.36) : 19
  while (scriptSize(line, size).w > w - (w < 64 ? 5 : 10) && size > 12.5) size -= 0.5
  if (tall) {
    const it = scriptSize(line, size)
    s += text(w / 2, 13.8, 14, words, { fill: '#2d5286' })
    s += centered(line, w / 2, 26 + it.up + Math.max(0, (h - 45 - it.up - it.down) / 2), size)
    s += under(w / 2, h - 11.5, frets, w, h > 84 ? 14 : 12.5)
  } else {
    s += centered(line, w / 2, h * 0.41, size)
    s += under(w / 2, h - 10, frets, w, 12.5)
  }
  return s
}
/** An empty place for a jump, with which one it is. */
export const jumpPlace = ({ x, y, w, h }: Rect, k: number, glow: boolean): string =>
  box(x, y, w, h, 8, {
    fill: glow ? 'rgba(244,199,94,.4)' : 'rgba(255,250,240,.5)',
    ink: glow ? '#c4861d' : '#a58a72',
    w: glow ? 3 : 2,
    more: 'stroke-dasharray="7 6"',
  }) + text(x + w / 2, y + h / 2, Math.min(17, h * 0.3), SIGN.jumps[k] ?? '', { fill: '#7a5f4e' })

/** The bench with the guitar on it, from the nut to the bridge. */
export function guitarOf(p: FretPlan): string {
  const { neck: n, x0, x1, top, bottom } = p
  const id = 'luthierGuitar'
  const mid = (top + bottom) / 2
  const high = bottom - top
  const end = fretX(p, FRETS)
  let s =
    card(n, { fill: '#ead6b4' }) +
    `<clipPath id="${id}"><rect x="${f(n.x + 1.4)}" y="${f(n.y + 1.4)}" width="${f(n.w - 2.8)}" height="${f(n.h - 2.8)}" rx="11"/></clipPath><g clip-path="url(#${id})">`
  for (let k = 0; k < 4; k++)
    s += path(
      `M${f(n.x)} ${f(n.y + (n.h * (k + 0.6)) / 4)}q${f(n.w / 4)} ${k % 2 ? '-6' : '6'} ${f(n.w / 2)} 0t${f(n.w / 2)} 0`,
      {
        ink: 'rgba(120,80,40,.12)',
        w: 3,
      },
    )
  // The body: two rounds, the hole, and the bridge.
  const reach = x1 - x0
  const [a, r] = [x0 + reach * 0.66, reach * 0.3]
  const ry = Math.min(high * 1.6, n.h * 0.66)
  const bout = (up: 1 | -1): string => {
    const y = (k: number): string => f(mid - up * ry * k)
    const x = (k: number): string => f(a + r * k)
    return up > 0
      ? `C${x(-0.02)} ${y(0.75)} ${x(0.2)} ${y(0.86)} ${x(0.38)} ${y(0.84)}C${x(0.55)} ${y(0.82)} ${x(0.6)} ${y(0.72)} ${x(0.72)} ${y(0.76)}C${x(0.9)} ${y(0.82)} ${x(0.98)} ${y(1.12)} ${x(1.5)} ${y(1.12)}`
      : `C${x(0.98)} ${y(1.12)} ${x(0.9)} ${y(0.82)} ${x(0.72)} ${y(0.76)}C${x(0.6)} ${y(0.72)} ${x(0.55)} ${y(0.82)} ${x(0.38)} ${y(0.84)}C${x(0.2)} ${y(0.86)} ${x(-0.02)} ${y(0.75)} ${f(a)} ${f(mid)}`
  }
  s +=
    path(`M${f(a)} ${f(mid)}${bout(1)}V${f(mid + ry * 1.12)}${bout(-1)}z`, {
      fill: '#d08b4c',
      ink: INK,
      w: 2.6,
    }) + dot(end + high * 0.32, mid, high * 0.52, { fill: '#2a1a1c', ink: '#f4c75e', w: 4 })
  // The head with its pegs, and the neck.
  const hx = Math.max(n.x + 6, x0 - 66)
  for (let k = 0; k < 3; k++) {
    const x = hx + 9 + ((x0 - hx - 22) * k) / 2
    if (x0 - hx > 40)
      for (const y of [top - 9, bottom + 9])
        s += box(x - 5, y - 5, 10, 10, 4, { fill: PAPER, ink: INK, w: 1.6 })
  }
  s += path(`M${f(x0)} ${f(top)}L${f(hx)} ${f(top - 5)}V${f(bottom + 5)}L${f(x0)} ${f(bottom)}z`, {
    fill: '#7b4b3e',
    ink: INK,
    w: 2.2,
  })
  s += box(x0, top, end - x0, high, 2, { fill: WOOD, ink: INK, w: 2.2 })
  for (let k = 1; k <= FRETS; k++) {
    const x = fretX(p, k)
    s += path(`M${f(x)} ${f(top + 2)}V${f(bottom - 2)}`, {
      ink: BONE,
      w: fretX(p, k + 1) - x > 9 ? 3 : 1.6,
    })
  }
  s += box(x0 - 3, top - 2, 6, high + 4, 2, { fill: '#fffaf0', ink: INK, w: 1.6 })
  s += box(x1 - 5, mid - high * 0.62, 12, high * 1.24, 3, { fill: '#5d3a34', ink: INK, w: 2 })
  const strings = high > 40 ? 6 : 4
  for (let k = 0; k < strings; k++) {
    const y = top + (high * (k + 0.5)) / strings
    s += path(`M${f(hx + 8)} ${f(y)}H${f(x1)}`, { ink: '#e9e1cf', w: 1 + k * 0.15 })
  }
  return s + '</g>' + box(n.x, n.y, n.w, n.h, 12, { ink: INK, w: 2.8 })
}
/** The gold mark the jumps are to land on. */
export function markOf(p: FretPlan, goal: number, words: string, got: number): string {
  const x = fretX(p, goal)
  const half = plateWide(words, PLATE) / 2
  const at = Math.max(p.neck.x + half + 5, Math.min(p.neck.x + p.neck.w - half - 5, x))
  return (
    // What is left of the string from here on.
    box(x, p.top + 3, p.x1 - x - 6, p.bottom - p.top - 6, 5, {
      fill: 'rgba(255,214,110,.34)',
      ink: GOLD,
      w: 2.6,
      more: 'stroke-dasharray="9 6"',
    }) +
    (got > 0
      ? see(got * 0.7, path(`M${f(x)} ${f(p.top - 8)}V${f(p.bottom)}`, { ink: '#fff0b8', w: 11 }))
      : '') +
    path(`M${f(x)} ${f(p.top - 9)}V${f(p.plate - 6)}`, { ink: INK, w: 6.4 }) +
    path(`M${f(x)} ${f(p.top - 9)}V${f(p.plate - 6)}`, { ink: GOLD, w: 3.8 }) +
    plate(at, p.plate, words, PLATE)
  )
}
export interface Hops {
  /** The fret after each jump, from the first. */
  readonly stops: readonly number[]
  readonly jumps: readonly number[]
  /** How many of them have been made, and a part of the next. */
  readonly made: number
  readonly ends: 'right' | 'miss' | null
  readonly told: number
  /** The string sounding, up and down. */
  readonly shake: number
}
/** Each jump, from where the one before it landed. */
export function hopsOf(p: FretPlan, it: Hops): string {
  const y = p.top - 3
  let s = ''
  let chips = ''
  const gap = 4
  let lastRight = -Infinity
  it.stops.forEach((to, k) => {
    const part = Math.max(0, Math.min(1, it.made - k))
    if (part <= 0) return
    const from = it.stops[k - 1] ?? 0
    const [a, b] = [fretX(p, from), fretX(p, to)]
    const high = Math.min(p.top - p.neck.y - 26, 20 + (b - a) * 0.42)
    // A part of a bow, cut off where the finger is.
    const e = part
    const [mx, my] = [(a + b) / 2, y - 2 * high]
    const c: readonly [number, number] = [a + (mx - a) * e, y + (my - y) * e]
    const q: readonly [number, number] = [mx + (b - mx) * e, my + (y - my) * e]
    const end: readonly [number, number] = [c[0] + (q[0] - c[0]) * e, c[1] + (q[1] - c[1]) * e]
    const d = `M${f(a)} ${f(y)}Q${f(c[0])} ${f(c[1])} ${f(end[0])} ${f(end[1])}`
    s += path(d, { ink: PAPER, w: 7 }) + path(d, { ink: MEANS.times, w: 3.8 })
    s += dot(end[0], part < 1 ? end[1] : (p.top + p.bottom) / 2, part < 1 ? 8 : 6.5, {
      fill: MEANS.times,
      ink: part < 1 ? INK : '#fff',
      w: 2,
    })
    const words = String(it.jumps[k] ?? '')
    const w = wide(words, 15) + 13
    const x = Math.max(mx, lastRight + gap + w / 2)
    lastRight = x + w / 2
    const cy = Math.max(p.neck.y + 16, y - high - 1)
    chips += see(
      part,
      box(x - w / 2, cy - 11, w, 22, 6.5, { fill: MEANS.times, ink: INK, w: 1.8 }) +
        text(x, cy, 15, words, { fill: '#fff' }),
    )
  })
  const last = it.stops.at(-1) ?? 0
  if (it.made >= it.stops.length) {
    // What is left of the string sounds.
    const [x, mid] = [fretX(p, last), (p.top + p.bottom) / 2]
    const ink = it.ends === 'right' && it.told > 0.4 ? GOLD : '#fbe3a6'
    const by = it.shake * 9
    const half = (p.x1 - x) / 2
    s +=
      path(`M${f(x)} ${f(mid)}q${f(half)} ${f(by)} ${f(2 * half)} 0`, { ink: INK, w: 6.5 }) +
      path(`M${f(x)} ${f(mid)}q${f(half)} ${f(by)} ${f(2 * half)} 0`, { ink, w: 3.6 }) +
      dot(x, mid, 7.5, { fill: MEANS.times, ink: '#fff', w: 2.4 })
  }
  return s + chips
}
/** The frets round the mark, close up: where the last jump landed. */
export function fretLens(
  { x, y, r, note }: LensPlan,
  p: FretPlan,
  it: {
    readonly goal: number
    readonly at: number
    readonly seen: number
    readonly told: number
    readonly right: boolean
    readonly rows: readonly string[]
  },
): string {
  if (it.seen <= 0) return ''
  const id = 'luthierFrets'
  const from = { x: fretX(p, it.goal), y: (p.top + p.bottom) / 2 }
  const k = it.seen
  const [cx, cy, cr] = [from.x + (x - from.x) * k, from.y + (y - from.y) * k, 12 + (r - 12) * k]
  const off = it.at - it.goal
  // Far off, it is only known which way.
  const gap = Math.min(cr * 0.52, (cr * 0.8) / Math.max(1, Math.min(3, Math.abs(off))))
  let inside = box(cx - cr, cy - cr, 2 * cr, 2 * cr, 0, { fill: WOOD })
  for (const q of [0.3, 0.62])
    inside += path(`M${f(cx - cr)} ${f(cy + cr * (q * 2 - 1))}h${f(2 * cr)}`, {
      ink: '#e9e1cf',
      w: 2,
    })
  for (let q = -4; q <= 4; q++)
    inside += path(`M${f(cx + q * gap)} ${f(cy - cr)}v${f(2 * cr)}`, { ink: BONE, w: 5 })
  inside += path(`M${f(cx)} ${f(cy - cr)}v${f(2 * cr)}`, { ink: GOLD, w: 6 })
  const lx = cx + Math.max(-cr * 0.86, Math.min(cr * 0.86, off * gap))
  if (off && it.told > 0)
    inside += see(
      it.told,
      box(Math.min(cx, lx), cy - cr * 0.16, Math.abs(lx - cx), cr * 0.32, 0, {
        fill: 'rgba(225,60,45,.8)',
      }),
    )
  inside += dot(lx, cy, Math.max(6, cr * 0.17), { fill: MEANS.times, ink: '#fff', w: 2.6 })
  const [hx, hy] = [cx + cr * 0.75, cy + cr * 0.75]
  const long = cr * 0.4
  const way = Math.atan2(cy - from.y, cx - from.x)
  const far = Math.hypot(cx - from.x, cy - from.y)
  return (
    (far > cr + 20
      ? path(
          `M${f(from.x + Math.cos(way) * 13)} ${f(from.y + Math.sin(way) * 13)}L${f(cx - Math.cos(way) * (cr + 5))} ${f(cy - Math.sin(way) * (cr + 5))}`,
          { ink: INK, w: 2.4, more: 'stroke-dasharray="5 6"' },
        )
      : '') +
    path(`M${f(hx)} ${f(hy)}l${f(long)} ${f(long)}`, { ink: INK, w: 13 }) +
    path(`M${f(hx)} ${f(hy)}l${f(long)} ${f(long)}`, { ink: '#c5705a', w: 8 }) +
    `<clipPath id="${id}"><circle cx="${f(cx)}" cy="${f(cy)}" r="${f(cr)}"/></clipPath><g clip-path="url(#${id})">${inside}</g>` +
    dot(cx, cy, cr, { ink: it.right && it.told > 0.5 ? GOLD : '#f0d9a8', w: 7 }) +
    dot(cx, cy, cr + 3.6, { ink: INK, w: 2 }) +
    dot(cx, cy, cr - 3.6, { ink: INK, w: 2 }) +
    see(it.told, noteAt(note, it.rows, it.right))
  )
}
