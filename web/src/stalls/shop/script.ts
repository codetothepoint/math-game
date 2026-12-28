// A line of math as people write it (specs/stalls/w09-hollow-shops.md HS-02 to HS-04): numbers on chips in their colors, exponents
// clearly raised, fractions, roots, and what is crossed out.
import { widthOf } from '../bakery/view/writing.js'
import { chip, CHIP, chipWide, type Chip } from './board.ts'
import { f, path } from './pen.ts'
import { INK } from './world-09.ts'

export type Mark =
  | string
  | Chip
  /** An exponent of what stands before it. In parentheses where it is a fraction or has more than one number in it (HS-04). */
  | { readonly up: readonly Mark[]; readonly round?: boolean }
  | { readonly over: readonly Mark[]; readonly under: readonly Mark[] }
  | { readonly root: string }
  /** Crossed out. */
  | { readonly gone: readonly Mark[] }
  /** Nothing but room, in parts of the size. */
  | { readonly gap: number }
export type Script = readonly Mark[]
export interface Look {
  readonly ink?: string
  readonly edge?: string
  /** What crosses out. */
  readonly cross?: string
}
/** How much room it takes: from its left, and over and under the middle of its letters. */
export interface Size {
  readonly w: number
  readonly up: number
  readonly down: number
}

/** The letters of an exponent, and those over and under the line of a fraction, for those of its line. Never too small to read. */
export const RAISED = 0.64
const PART = 0.72
export const LEAST = 13
const small = (size: number, by: number): number => Math.max(Math.min(size, LEAST), size * by)
/** A letter's own half height. */
const HALF = 0.38
const ROUND = 0.3
const BAR = 0.1

const plain = (m: Mark): m is string => typeof m === 'string'
const letters = (t: string, size: number): number => widthOf(t, size, 700)
/** The foot of an exponent, over the middle of what it is on: always over the middle, as the owner asked. */
const foot = (size: number): number => size * 0.16

function sizeOf(m: Mark, size: number): Size {
  if (plain(m)) return { w: letters(m, size), up: size * HALF, down: size * HALF }
  if ('chip' in m)
    return { w: chipWide(m.chip, size), up: (size * CHIP) / 2, down: (size * CHIP) / 2 }
  if ('gap' in m) return { w: m.gap * size, up: 0, down: 0 }
  if ('gone' in m) return scriptSize(m.gone, size)
  if ('root' in m)
    return { w: size * 0.56 + letters(m.root, size), up: size * 0.56, down: size * HALF }
  if ('up' in m) {
    const s = small(size, RAISED)
    const inner = scriptSize(m.up, s)
    const round = m.round ? 2 * s * ROUND : 0
    const high = inner.up + inner.down
    return { w: inner.w + round + size * 0.06, up: foot(size) + high, down: 0 }
  }
  const s = small(size, PART)
  const [a, b] = [scriptSize(m.over, s), scriptSize(m.under, s)]
  const gap = size * BAR
  return { w: Math.max(a.w, b.w) + size * 0.2, up: gap + a.up + a.down, down: gap + b.up + b.down }
}
export function scriptSize(line: Script, size: number): Size {
  const all = line.map((m) => sizeOf(m, size))
  return {
    w: all.reduce((sum, s) => sum + s.w, 0),
    up: Math.max(0, ...all.map((s) => s.up)),
    down: Math.max(0, ...all.map((s) => s.down)),
  }
}
const bend = (x: number, y0: number, y1: number, w: number, s: -1 | 1): string =>
  `M${f(x + (s < 0 ? w * 0.75 : w * 0.25))} ${f(y0)}q${f(s * w * 0.9)} ${f((y1 - y0) / 2)} 0 ${f(y1 - y0)}`

/** The line from x, with the middle of its letters at y. */
export function script(line: Script, x: number, y: number, size: number, look: Look = {}): string {
  const { ink = INK, edge = INK, cross = '#d23b2f' } = look
  let at = x
  let out = ''
  for (const m of line) {
    const its = sizeOf(m, size)
    if (plain(m)) {
      // Spaces at its ends are room and nothing else.
      const lead = letters(m, size) - letters(m.trimStart(), size)
      if (m.trim())
        out += `<text x="${f(at + lead)}" y="${f(y + size * 0.355)}" text-anchor="start" font-size="${f(size)}" fill="${ink}">${m.trim()}</text>`
    } else if ('chip' in m) out += chip(at, y, size, m, edge)
    else if ('gone' in m) {
      out += script(m.gone, at, y, size, look)
      const [a, b] = [y + its.down * 0.72, y - its.up * 0.72]
      const d = `M${f(at - 1)} ${f(a)}L${f(at + its.w + 1)} ${f(b)}`
      out +=
        path(d, { ink: 'rgba(255,250,240,.9)', w: size * 0.3 }) +
        path(d, { ink: cross, w: Math.max(3, size * 0.16) })
    } else if ('root' in m) {
      const w = letters(m.root, size)
      const top = y - size * 0.5
      out +=
        `<text x="${f(at + size * 0.5)}" y="${f(y + size * 0.355)}" text-anchor="start" font-size="${f(size)}" fill="${ink}">${m.root}</text>` +
        path(
          `M${f(at + size * 0.04)} ${f(y + size * 0.06)}l${f(size * 0.11)} ${f(-size * 0.07)}L${f(at + size * 0.27)} ${f(y + size * 0.36)}L${f(at + size * 0.46)} ${f(top)}H${f(at + size * 0.52 + w)}`,
          { ink, w: Math.max(1.6, size * 0.095) },
        )
    } else if ('up' in m) {
      const s = small(size, RAISED)
      const inner = scriptSize(m.up, s)
      const base = y - foot(size)
      const top = base - inner.up - inner.down
      let ix = at + size * 0.03
      if (m.round) {
        const w = s * ROUND
        out += path(bend(ix, top, base, w, -1) + bend(ix + w + inner.w, top, base, w, 1), {
          ink,
          w: Math.max(1.7, s * 0.12),
        })
        ix += w
      }
      out += script(m.up, ix, top + inner.up, s, look)
    } else if ('over' in m) {
      const s = small(size, PART)
      const [a, b] = [scriptSize(m.over, s), scriptSize(m.under, s)]
      const [mid, gap] = [at + its.w / 2, size * BAR]
      out +=
        script(m.over, mid - a.w / 2, y - gap - a.down, s, look) +
        script(m.under, mid - b.w / 2, y + gap + b.up, s, look) +
        path(`M${f(at + size * 0.06)} ${f(y)}H${f(at + its.w - size * 0.06)}`, {
          ink,
          w: Math.max(1.6, size * 0.08),
        })
    }
    at += its.w
  }
  return out
}
/** The biggest size, from `most` down to `least`, at which a line fits. */
export function fitScript(
  lines: readonly Script[],
  { w, h = Infinity }: { readonly w: number; readonly h?: number },
  most: number,
  least = LEAST,
): number {
  let size = most
  const over = (s: number): boolean =>
    lines.some((line) => {
      const it = scriptSize(line, s)
      return it.w > w || it.up + it.down > h
    })
  while (size > least && over(size)) size = Math.max(least, size - 0.5)
  return size
}
