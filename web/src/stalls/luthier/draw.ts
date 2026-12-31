// What lies in the Luthier's shop, as SVG text (specs/stalls/w09-luthier.md §2, §3, LU-40): a guitar's neck with its slot, pieces of
// wood, pearl diamonds and the squares they are made from, a ruler, a lens. Ported from
// specs/design/world-09/growth/reference/luthier-*.png.
import { card, tick } from '../shop/hollow.ts'
import type { Rect } from '../shop/kind.ts'
import { box, dot, f, path, put, see, text, wide } from '../shop/pen.ts'
import { script, scriptSize } from '../shop/script.ts'
import { GOLD, INK, MISS, PAPER, SKIN } from '../shop/world-09.ts'
import { reading, said, type Length } from './lengths.ts'
import { centered, labelOf, ROOT, sideScript, sizeOn } from './line.ts'
import type { LensPlan, SlotPlan, TrayPlan } from './plan.ts'
import type { Square } from './rounds.ts'
import { SIGN } from './words.ts'

export const WOOD = '#5d3a34'
const DARK = '#1f1214'
const BONE = '#f0d9a8'
export const PEARL = '#eef4f2'
const RULE = '#6d4a16'
/** By where a piece lies on the rack, so that a color never says anything about it (HS-15). */
const WOODS = ['#d0806a', '#e9cf9a', '#c1935f', '#e2b56d', '#cf8f5a', '#8fc3c0', '#c3b6d6'] as const
export const woodOf = (i: number): string => WOODS[i % WOODS.length] ?? WOODS[0]
/** What it is about is written smaller than its length. */
const little = (size: number): number => Math.max(12.5, Math.min(15, size * 0.66))
const about = (x: Length): string => said(reading(x, 2))

// ── a piece ──
/** A piece with its top left corner at 0, 0. */
export function plank(w: number, h: number, i: number): string {
  let s = box(0, 0, w, h, 1.5, { fill: woodOf(i), ink: INK, w: 1.8 })
  if (w > 9)
    for (let k = 0; k < 4; k++) {
      const y = h * (0.18 + k * 0.215)
      const by = (k % 2 ? -1 : 1) * Math.min(4, h * 0.09)
      s += path(`M2 ${f(y)}q${f((w - 4) / 4)} ${f(by)} ${f((w - 4) / 2)} 0t${f((w - 4) / 2)} 0`, {
        ink: 'rgba(90,50,30,.17)',
        w: 1.6,
      })
    }
  return s
}
/** Its length on it, in the middle: what it is about under it, where it has a root and there is room (LU-02). */
export function onPlank(p: Length, w: number, h: number, size: number, more: boolean): string {
  const s = sizeOn(p, w, size)
  if (!more || !p.r) return centered(labelOf(p), w / 2, h / 2, s)
  return (
    centered(labelOf(p), w / 2, h * 0.34, s) +
    text(w / 2, h * 0.78, little(size), about(p), { fill: INK })
  )
}
export function roomFor(p: Length, w: number, h: number, size: number): 'both' | 'one' | 'none' {
  if (sizeOn(p, w, size) === 0) return 'none'
  return p.r && h >= 40 && w >= wide(about(p), little(size)) + 6 ? 'both' : 'one'
}

/** A plate over a piece in the slot: its length, where that has no room on it, and what it is about (LU-02), with a stem. */
export interface Flag {
  readonly i: number
  readonly at: number
  readonly of: Length
  /** Its length isn't on the piece itself. */
  readonly named: boolean
  w: number
  x: number
}
const saysOf = (it: Flag, more: boolean): { name: boolean; under: boolean } => ({
  name: it.named,
  under: it.of.r !== 0 && (more || !it.named),
})
export function flagWide(it: Flag, size: number, more: boolean): number {
  const { name, under } = saysOf(it, more)
  return (
    Math.max(
      name ? scriptSize(labelOf(it.of), size).w : 0,
      under ? wide(about(it.of), little(size)) : 0,
    ) + 10
  )
}
export function flagHigh(it: Flag, size: number, more: boolean): number {
  const { name, under } = saysOf(it, more)
  const line = scriptSize(labelOf(it.of), size)
  return (
    (name ? line.up + line.down : 0) +
    (under ? little(size) * 0.95 : 0) +
    (name && under ? 3 : 0) +
    6
  )
}
export function flag(it: Flag, foot: number, size: number, more: boolean, ink = INK): string {
  const { name, under } = saysOf(it, more)
  const line = scriptSize(labelOf(it.of), size)
  const h = flagHigh(it, size, more)
  const [x, y] = [it.x - it.w / 2, foot - h]
  return (
    path(
      `M${f(it.at - 4)} ${f(foot - 1)}L${f(it.at)} ${f(foot + 7)}L${f(it.at + 4)} ${f(foot - 1)}z`,
      { fill: PAPER, ink: INK, w: 1.8 },
    ) +
    box(x, y, it.w, h, 6, { fill: PAPER, ink: INK, w: 1.8 }) +
    (name ? centered(labelOf(it.of), it.x, y + 3 + line.up, size, ink) : '') +
    (under
      ? text(it.x, foot - 3 - little(size) * 0.47, little(size), about(it.of), { fill: ink })
      : '')
  )
}
/** Side by side between two ends, each as near to its piece as the others let it be. */
export function spread(flags: Flag[], from: number, to: number): boolean {
  flags.sort((a, b) => a.at - b.at)
  const all = flags.reduce((s, q) => s + q.w + 3, -3)
  let at = from
  for (const q of flags) {
    q.x = Math.max(at + q.w / 2, q.at)
    at = q.x + q.w / 2 + 3
  }
  let end = to
  for (const q of flags.toReversed()) {
    q.x = Math.min(end - q.w / 2, q.x)
    end = q.x - q.w / 2 - 3
  }
  return all <= to - from + 0.5
}

// ── pearl ──
/** So much of a diamond, from its left corner, which is at 0, 0: all of it is `d` wide. */
export function pearl(d: number, part: number): string {
  const [r, w] = [d / 2, d * part]
  const h = part <= 0.5 ? w : d - w
  const shape =
    part >= 1
      ? `M0 0L${f(r)} ${f(-r)}L${f(d)} 0L${f(r)} ${f(r)}z`
      : part <= 0.5
        ? `M0 0L${f(w)} ${f(-h)}V${f(h)}z`
        : `M0 0L${f(r)} ${f(-r)}L${f(w)} ${f(-h)}V${f(h)}L${f(r)} ${f(r)}z`
  const top = Math.min(r, w)
  return (
    path(shape, { fill: PEARL, ink: INK, w: 2 }) +
    path(
      `M${f(d * 0.1)} ${f(-d * 0.02)}L${f(top * 0.96)} ${f(-top * 0.96 + d * 0.1)}${part > 0.5 ? `L${f(Math.min(w - 4, d * 0.88))} ${f(-Math.min(r - 0, d - Math.min(w - 4, d * 0.88)) + d * 0.1)}` : ''}`,
      { ink: '#fff', w: 3 },
    )
  )
}
/** The square itself with its middle at 0, 0, turned by so much. */
export const pearlSquare = (side: number, turn: number): string =>
  put(
    0,
    0,
    1,
    box(-side / 2, -side / 2, side, side, 1, { fill: PEARL, ink: INK, w: 2 }) +
      (side > 24
        ? path(`M${f(-side / 2 + 5)} ${f(side / 2 - 7)}V${f(-side / 2 + 5)}H${f(side / 2 - 7)}`, {
            ink: '#fff',
            w: 3,
          })
        : ''),
    turn,
  )
/** What a diamond says of itself: how wide it is, across it. */
export function across(
  x: number,
  y: number,
  w: number,
  [line, under]: readonly [ReturnType<typeof labelOf>, string | null],
  size: number,
  { gold = false, ring = 0 } = {},
): string {
  const bw = Math.max(scriptSize(line, size).w, under ? wide(under, little(size)) : 0) + 9
  const h = under ? size * 1.24 + little(size) + 5 : size * 1.6
  const mid = x + w / 2
  return (
    (w > bw + 14
      ? path(`M${f(x + 4)} ${f(y)}H${f(mid - bw / 2)}M${f(mid + bw / 2)} ${f(y)}H${f(x + w - 4)}`, {
          ink: ROOT,
          w: 2,
          more: 'stroke-dasharray="5 4"',
        })
      : '') +
    (ring
      ? see(ring, box(mid - bw / 2 - 4, y - h / 2 - 4, bw + 8, h + 8, 10, { ink: '#f08f6d', w: 4 }))
      : '') +
    box(mid - bw / 2, y - h / 2, bw, h, 7, { fill: gold ? GOLD : PAPER, ink: INK, w: 1.8 }) +
    centered(line, mid, under ? y - h * 0.18 : y, size, gold ? INK : ROOT) +
    (under ? text(mid, y + h * 0.27, little(size), under, { fill: gold ? INK : ROOT }) : '')
  )
}
export const acrossWide = (
  line: ReturnType<typeof labelOf>,
  under: string | null,
  size: number,
): number => Math.max(scriptSize(line, size).w, under ? wide(under, little(size)) : 0) + 9

// ── the guitar ──
/** The neck over its whole width, with its strings and the body where there is room beside the slot. */
export function neckOf(p: SlotPlan, wood: boolean): string {
  const { neck: n, side, x1, u } = p
  const id = 'luthierNeck'
  let s =
    card(n, { fill: WOOD }) +
    `<clipPath id="${id}"><rect x="${f(n.x + 1.4)}" y="${f(n.y + 1.4)}" width="${f(n.w - 2.8)}" height="${f(n.h - 2.8)}" rx="11"/></clipPath><g clip-path="url(#${id})">`
  const waves = Math.max(4, Math.round(n.h / 22))
  for (let i = 0; i < waves; i++)
    s += path(
      `M${f(n.x)} ${f(n.y + 12 + (i * (n.h - 12)) / waves)}q${f(n.w / 4)} ${String(i % 2 ? -9 : 9)} ${f(n.w / 2)} 0t${f(n.w / 2)} 0`,
      { ink: 'rgba(255,220,190,.07)', w: 3 },
    )
  const fret = (x: number, y: number, h: number): string =>
    box(x - 3, y, 6, h, 0, { fill: '#d9d4c4' }) +
    path(`M${f(x - 3)} ${f(y)}v${f(h)}M${f(x + 3)} ${f(y)}v${f(h)}`, { ink: '#6b5a58', w: 1 })
  if (wood && side.x > x1) {
    // Beside the slot: the strings, three frets and the body.
    const from = Math.min(x1 + u * 0.4 + 14, side.x + 6)
    const right = n.x + n.w
    const bx = right - side.w * 0.36
    const mid = n.y + n.h / 2
    const hole = n.h * 0.43
    s +=
      path(
        `M${f(bx)} ${f(n.y - 20)}Q${f(bx - 34)} ${f(mid)} ${f(bx)} ${f(n.y + n.h + 20)}H${f(right + 9)}V${f(n.y - 20)}z`,
        { fill: '#d08b4c', ink: INK, w: 2.6 },
      ) +
      dot(right + 12, mid, hole + 10, { ink: '#f4c75e', w: 5 }) +
      dot(right + 12, mid, hole, { fill: '#2a1a1c', ink: INK, w: 2.4 })
    const strings = 6
    const gap = Math.min(23, (n.h - 40) / 5)
    for (let i = 0; i < strings; i++) {
      const y = mid + (i - 2.5) * gap
      s +=
        path(`M${f(from)} ${f(y + 1.4)}H${f(right)}`, { ink: 'rgba(20,10,12,.45)', w: 3 }) +
        path(`M${f(from)} ${f(y)}H${f(right)}`, { ink: '#e4dccb', w: 1.5 + i * 0.2 })
    }
    for (const k of [0.16, 0.45, 0.68]) {
      const x = side.x + side.w * k * 0.94
      if (x > from + 14) s += fret(x, n.y, n.h)
    }
  } else if (wood && side.y < p.flags - 40 && side.y < p.rack.y - 20) {
    // Over it: the strings alone, as high as the lens needs.
    const gap = Math.min(18, (side.h - 18) / 5)
    const y0 = side.y + side.h / 2 - 2.5 * gap
    for (let i = 0; i < 6; i++)
      s +=
        path(`M${f(n.x)} ${f(y0 + i * gap + 1.2)}h${f(n.w)}`, {
          ink: 'rgba(20,10,12,.4)',
          w: 2.6,
        }) + path(`M${f(n.x)} ${f(y0 + i * gap)}h${f(n.w)}`, { ink: '#e4dccb', w: 1.4 + i * 0.18 })
    for (const k of [0.24, 0.55, 0.84]) s += fret(n.x + n.w * k, n.y, side.y + side.h - n.y + 3)
    s += box(n.x, side.y + side.h + 3, n.w, 4, 0, { fill: '#6b5a58' })
  }
  if (p.x0 - n.x > 30) s += fret(n.x + (p.x0 - n.x) * 0.42, n.y, n.h)
  return s + '</g>' + box(n.x, n.y, n.w, n.h, 12, { ink: INK, w: 2.8 })
}
/** What has been cut out of the neck, as far as the pearl leaves it to be seen. */
export const slotOf = ({ x0, x1, y, ph }: SlotPlan): string =>
  box(x0, y - ph / 2, x1 - x0, ph, 1, { fill: DARK, ink: BONE, w: 2 })
/** Where the next one goes: it shows when one is held that has room there. */
export const glowOf = (x: number, y: number, w: number, h: number): string =>
  box(x + 1, y - h / 2, w - 2, h, 3, {
    fill: 'rgba(244,199,94,.3)',
    ink: GOLD,
    w: 3,
    more: 'stroke-dasharray="8 6"',
  })
/** LU-03: the place that something needs which has just gone back: over the end of the slot, and out of the neck where it is that long. */
export function noRoom(p: SlotPlan, x: number, w: number, k: number): string {
  const { neck: n, y, ph, x1 } = p
  const to = Math.min(x + w, n.x + n.w - 5)
  const [top, from] = [y - ph / 2 + 2, Math.max(x, x1)]
  return see(
    k,
    box(x + 1, top, to - x - 2, ph - 4, 3, {
      fill: 'rgba(255,157,133,.22)',
      ink: '#ff9d85',
      w: 3,
      more: 'stroke-dasharray="8 6"',
    }) +
      (to - from > 6
        ? box(from, top, to - from - 1, ph - 4, 3, { fill: 'rgba(210,59,47,.6)' })
        : ''),
  )
}
export function rulerOf(p: SlotPlan, slot: number): string {
  const { x0, x1, u, ruler: y, rh } = p
  const size = rh > 23 ? 13.5 : 12.5
  // What it is in, after its last number.
  const unit = Math.max(13, size)
  const more = wide(String(slot), size) / 2 + 5
  const long = x1 - x0 + 12 + more + wide(SIGN.unit, unit) + 6
  let s = box(x0 - 12, y - 1, long, rh, 3, { fill: '#fff6da', ink: '#8a5a12', w: 1.8 })
  let small = ''
  let big = ''
  // A tick for every millimeter, or every half centimeter where they would run together.
  const by = u >= 42 ? 1 : 5
  for (let k = 0; k <= slot * 10; k += by) {
    const x = x0 + (k * u) / 10
    if (k % 10) small += `M${f(x)} ${f(y)}v${k % 5 ? '4' : '7'}`
    else big += `M${f(x)} ${f(y)}v8`
  }
  s += path(small, { ink: RULE, w: 1 }) + path(big, { ink: RULE, w: 1.8 })
  for (let k = 0; k <= slot; k++)
    s += text(x0 + k * u, y + rh - 8.2, size, String(k), { fill: k === slot ? '#b9472f' : RULE })
  return s + text(x1 + more, y + rh - 8.2, unit, SIGN.unit, { fill: RULE, at: 'start' })
}
/** The gold marks at both ends. */
export function marksAt(p: SlotPlan, slot: number, got: number, plates: boolean): string {
  const { x0, x1, y, ph, ruler } = p
  const top = plates ? y - ph / 2 - 28 : y - ph / 2 - 9
  let s = path(`M${f(x0)} ${f(top)}V${f(ruler)}M${f(x1)} ${f(top)}V${f(ruler)}`, {
    ink: GOLD,
    w: 3,
  })
  if (got > 0) s += see(got, path(`M${f(x1)} ${f(top)}V${f(ruler)}`, { ink: '#fff0b8', w: 6 }))
  if (plates)
    for (const [x, n] of [
      [x0, 0],
      [x1, slot],
    ] as const)
      s += plate(x, top, String(n))
  return s
}
export const plateWide = (words: string, size = 16): number => wide(words, size) + 15
export function plate(x: number, y: number, words: string, size = 16): string {
  const w = plateWide(words, size)
  return (
    box(x - w / 2, y - size * 0.72, w, size * 1.44, 6.5, { fill: GOLD, ink: INK, w: 2 }) +
    text(x, y, size, words)
  )
}
/** Glass with a brass edge, over so much of the slot. */
export function coverOf(p: SlotPlan, w: number): string {
  if (w <= 1) return ''
  const { x0, y, ph } = p
  const h = ph + 12
  return (
    box(x0, y - h / 2, w, h, 3, { fill: 'rgba(214,238,240,.09)', ink: '#c9efe9', w: 2.2 }) +
    path(`M${f(x0 + 8)} ${f(y - h / 2 + 4)}h${f(Math.max(0, w - 22))}`, {
      ink: 'rgba(255,255,255,.75)',
      w: 2.4,
    }) +
    box(x0 + w - 6, y - h / 2 - 2, 6, h + 4, 2, { fill: '#e9ae3c', ink: '#7a4a18', w: 1.6 })
  )
}
/** What sticks out, or the gap, in stripes: round a piece only over and under it, so that its length can still be read. */
export function outOf(p: SlotPlan, to: number, k: number): string {
  const { x1, y, ph } = p
  const [a, b] = to > x1 ? [x1, to] : [to, x1]
  const w = Math.max(2.5, b - a)
  const stripes = (top: number, h: number): string => {
    let d = ''
    for (let x = a + 5; x < a + w + h; x += 9) {
      const [x2, x3] = [Math.min(x, a + w), Math.max(a, x - h)]
      if (x2 > a) d += `M${f(x2)} ${f(top + (x - x2))}L${f(x3)} ${f(top + (x - x3))}`
    }
    return path(d, { ink: 'rgba(255,214,200,.75)', w: 2 })
  }
  const [top, edge] = [y - ph / 2, 6]
  const over = to > x1
  return see(
    k,
    box(a, top, w, ph, 0, {
      fill: `rgba(210,59,47,${over ? '.2' : '.42'})`,
      ink: '#ff9d85',
      w: 2.4,
    }) +
      (over
        ? [top - edge, top + ph]
            .map((t) => box(a, t, w, edge, 0, { fill: 'rgba(210,59,47,.75)' }) + stripes(t, edge))
            .join('')
        : w > 8
          ? stripes(top, ph)
          : ''),
  )
}

// ── the lens ──
export interface Look {
  /** Centimeters past the end, less than nothing for a gap. */
  readonly out: number
  /** Units to a centimeter in the glass. */
  readonly z: number
  readonly fill: string
  readonly from: { readonly x: number; readonly y: number }
  /** How far it has come, how far what it finds is told, and whether it fits. */
  readonly seen: number
  readonly told: number
  readonly fits: boolean
  readonly note: readonly string[]
}
/** From the end of the slot to the lens, which goes under what is read. */
export function linkOf({ x, y, r }: LensPlan, from: Look['from'], k: number): string {
  const [cx, cy, cr] = [from.x + (x - from.x) * k, from.y + (y - from.y) * k, 11 + (r - 11) * k]
  const way = Math.atan2(cy - from.y, cx - from.x)
  const off = Math.hypot(cx - from.x, cy - from.y)
  return off > cr + 20
    ? path(
        `M${f(from.x + Math.cos(way) * 13)} ${f(from.y + Math.sin(way) * 13)}L${f(cx - Math.cos(way) * (cr + 5))} ${f(cy - Math.sin(way) * (cr + 5))}`,
        { ink: PAPER, w: 2.4, more: 'stroke-dasharray="5 6"' },
      )
    : ''
}
export function lensAt({ x, y, r, note }: LensPlan, it: Look): string {
  if (it.seen <= 0) return ''
  const k = it.seen
  const [cx, cy, cr] = [
    it.from.x + (x - it.from.x) * k,
    it.from.y + (y - it.from.y) * k,
    11 + (r - 11) * k,
  ]
  const id = 'luthierLens'
  const h = cr * 1.0
  const edge = Math.max(cx - cr - 4, Math.min(cx + cr + 4, cx + it.out * it.z))
  const left = cx - cr - 4
  let inside =
    box(cx - cr, cy - cr, 2 * cr, 2 * cr, 0, { fill: WOOD }) +
    box(left, cy - h / 2, cx - left, h, 0, { fill: DARK }) +
    (edge > left
      ? box(left - 6, cy - h / 2, edge - left + 6, h, 0, { fill: it.fill, ink: INK, w: 2 }) +
        path(
          [0.22, 0.47, 0.74]
            .map((q) => `M${f(left)} ${f(cy - h / 2 + h * q)}H${f(edge - 3)}`)
            .join(''),
          { ink: 'rgba(90,50,30,.2)', w: 2 },
        )
      : '')
  const wide1 = Math.abs(edge - cx)
  if (!it.fits && it.told > 0)
    inside += see(
      it.told,
      box(Math.min(edge, cx), cy - h / 2, Math.max(1.5, wide1), h, 0, {
        fill: 'rgba(225,60,45,.8)',
      }),
    )
  // The ruler's marks draw apart as it looks closer.
  let step = 1
  while (step * it.z > 26) step /= 10
  while (step * it.z < 7) step *= 10
  let ticks = ''
  for (let q = -Math.ceil(cr / (step * it.z)); q * step * it.z < cr; q++)
    ticks += `M${f(cx + q * step * it.z)} ${f(cy + cr * 0.66)}v${q % 10 ? '5' : '9'}`
  inside +=
    box(cx - cr, cy + cr * 0.66, 2 * cr, cr, 0, { fill: '#fff6da' }) +
    path(ticks, { ink: RULE, w: 1.6 }) +
    path(`M${f(cx)} ${f(cy - cr)}V${f(cy + cr)}`, { ink: GOLD, w: 3.6 })
  const glass =
    `<clipPath id="${id}"><circle cx="${f(cx)}" cy="${f(cy)}" r="${f(cr)}"/></clipPath><g clip-path="url(#${id})">${inside}</g>` +
    path(
      `M${f(cx - cr * 0.62)} ${f(cy - cr * 0.42)}Q${f(cx - cr * 0.42)} ${f(cy - cr * 0.7)} ${f(cx - cr * 0.1)} ${f(cy - cr * 0.76)}`,
      { ink: 'rgba(255,255,255,.55)', w: 4 },
    )
  const [hx, hy] = [cx + cr * 0.75, cy + cr * 0.75]
  const long = cr * 0.4
  const handle =
    path(`M${f(hx)} ${f(hy)}l${f(long)} ${f(long)}`, { ink: INK, w: 13 }) +
    path(`M${f(hx)} ${f(hy)}l${f(long)} ${f(long)}`, { ink: '#c5705a', w: 8 })
  const won = it.fits ? it.told : 0
  return (
    dot(it.from.x, it.from.y, 11, { ink: PAPER, w: 2.6 }) +
    handle +
    glass +
    dot(cx, cy, cr, { ink: won > 0.5 ? GOLD : BONE, w: 7 }) +
    dot(cx, cy, cr + 3.6, { ink: INK, w: 2 }) +
    dot(cx, cy, cr - 3.6, { ink: INK, w: 2 }) +
    see(it.told, noteAt(note, it.note, it.fits))
  )
}
/** What it finds, beside it, in as many rows as it is given. */
export function noteAt(at: Rect, lines: readonly string[], fits: boolean): string {
  const rows = at.h < 34 ? [lines.join(' ')] : lines
  const size = Math.max(
    12.5,
    Math.min(16, ...rows.map((t) => (15 * (at.w - 14)) / Math.max(1, wide(t, 15)))),
  )
  const w = Math.min(at.w, Math.max(...rows.map((t) => wide(t, size))) + 16)
  const h = rows.length * size * 1.22 + (at.h < 34 ? 8 : 11)
  const [x, y] = [at.x + (at.w - w) / 2, at.y + at.h / 2 - h / 2]
  return (
    box(x, y, w, h, 8, { fill: fits ? GOLD : PAPER, ink: INK, w: 2 }) +
    rows
      .map((t, i) =>
        text(x + w / 2, y + h / 2 + size * 1.22 * (i + 0.5 - rows.length / 2), size, t, {
          fill: fits ? INK : MISS,
        }),
      )
      .join('')
  )
}

// ── the rack ──
export const rackOf = (at: Rect): string =>
  card(at, { fill: '#8a6a58' }) +
  path(`M${f(at.x + 12)} ${f(at.y + 4)}h${f(at.w - 24)}`, { ink: 'rgba(255,235,210,.22)', w: 2 })
/** The place of what has been taken from it. */
export const placeOf = ({ x, y, w, h }: Rect, r = 2): string =>
  box(x, y, w, h, r, { ink: 'rgba(255,240,210,.5)', w: 1.8, more: 'stroke-dasharray="5 5"' })
/** `gone`: whether a square is out of the tray, in the slot or in the air. `under`: the lens is over it, and its words are not read. */
export function trayCard(
  t: TrayPlan,
  squares: readonly Square[],
  gone: (i: number) => boolean,
  under: boolean,
): string {
  let s = card(t.box, { fill: '#e7d6b8', r: 10, line: 2.2 })
  t.cells.forEach((c, i) => {
    const q = squares[i]
    if (!q) return
    const side = (q.root ? Math.sqrt(q.n) : q.n) * t.v
    if (gone(i))
      s += box(c.x - side / 2, c.y - side / 2, side, side, 2, {
        ink: 'rgba(80,50,40,.55)',
        w: 1.8,
        more: 'stroke-dasharray="4 4"',
      })
    if (t.label === 'beside') {
      s += script(sideScript(q), c.x + side / 2 + 5, c.y, t.size, { ink: INK })
      return
    }
    // How long a side is, under it.
    const foot = c.y + side / 2 + 5
    s += path(
      `M${f(c.x - side / 2)} ${f(foot)}h${f(side)}m0 -3v6M${f(c.x - side / 2)} ${f(foot - 3)}v6`,
      { ink: '#8a5a48', w: 1.8 },
    )
    const name = scriptSize(sideScript(q), t.size).w
    const first = wide(SIGN.side, 13)
    const y = foot + 4 + t.size * 0.66
    if (t.label === 'row') {
      const from = c.x - (first + 4 + name) / 2
      s +=
        text(from, y + (t.size - 13) * 0.3, 13, SIGN.side, { at: 'start' }) +
        script(sideScript(q), from + first + 4, y, t.size, { ink: INK })
    } else if (t.label === 'alone') s += centered(sideScript(q), c.x, y, t.size)
    else
      s += text(c.x, foot + 10, 13, SIGN.side) + centered(sideScript(q), c.x, y + 13 * 1.05, t.size)
  })
  return under ? s : s + t.says.map((it) => text(it.x, it.y, it.size, it.words)).join('')
}
/**
 * "Can't be done" (LU-23), a button like the shop's others: pressed in and lit as what is said, with a tick where that is right, and
 * grey as those are that do nothing where it isn't.
 */
export function cantOf(at: Rect, words: string, on: boolean, end: 'right' | 'miss' | null): string {
  if (!on || end === 'miss') return SKIN.button(at, 'forReal', words, end !== 'miss')
  const right = end === 'right'
  const size = Math.min(19, (at.w - 48) / wide(words, 1))
  const x = at.x + at.w / 2 + (right ? 13 : 0)
  // As far down as the edge under it was.
  const y = at.y + 5
  return (
    box(at.x - 4, y - 4, at.w + 8, at.h + 8, 20, {
      fill: 'rgba(244,199,94,.35)',
      ink: GOLD,
      w: 3,
    }) +
    box(at.x, y, at.w, at.h, Math.min(17, at.h * 0.32), {
      fill: right ? GOLD : '#fbe3a6',
      ink: INK,
      w: 2.6,
    }) +
    text(x, y + at.h / 2, size, words) +
    (right ? tick(at.x + 22, y + at.h / 2, 11) : '')
  )
}
/** What has a root in it, lit (LU-23). */
export const glowRoot = (w: number, h: number): string =>
  box(-5, -5, w + 10, h + 10, 7, { fill: 'rgba(240,143,109,.5)', ink: '#f9b59b', w: 3 })
/** Its length on a plate over it, which may be wider than it is. */
export const tagged = (p: Length, w: number, h: number, size: number): string => {
  const it = scriptSize(labelOf(p), size)
  const [bw, bh] = [it.w + 7, it.up + it.down + 4]
  return (
    box(w / 2 - bw / 2, h / 2 - bh / 2, bw, bh, 5, { fill: PAPER, ink: INK, w: 1.6 }) +
    centered(labelOf(p), w / 2, h / 2 - (it.down - it.up) / 2, size)
  )
}
/** A length beside its piece, on the rack. */
export const beside = (p: Length, x: number, y: number, size: number): string =>
  script(labelOf(p), x, y, size, { ink: PAPER })
