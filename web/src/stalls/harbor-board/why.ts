// Why a number fits, or doesn't (specs/stalls/w04-harbor-board.md HB-11): the numbers one under another with their places lined up,
// and the first place where they differ in a ring. Under them, the same as math.
import { box, oval, path } from '../../town-games/draw.ts'
import { widthOf } from '../bakery/view/writing.js'
import type { Rect } from '../shop/kind.ts'
import { GIVEN, LIT, MADE, move, plaque, sign, TERM } from '../shop/look.ts'
import { comma } from '../shop/tens.ts'
import { fitted, type Paint } from './ships.ts'

export interface Row {
  /** What is on the ship, with a zero in front if it was painted so. */
  readonly text: string
  readonly n: number
  /** The player's own, in the other ink (SH-03). */
  readonly mine: boolean
  readonly words: string | null
  readonly paint: Paint
}
/** A place that says nothing about which is more. */
const GRAY = '#b4a9b3'
const GOOD = '#1d8a48'

/** The first place, from the left, where two numbers written under each other differ: its zeros, or -1. */
export function differ(a: string, b: string): number {
  const [x, y] = [a, b].map((s) => s.replaceAll(',', ''))
  const long = Math.max(x?.length ?? 0, y?.length ?? 0)
  const [p, q] = [x?.padStart(long, '0') ?? '', y?.padStart(long, '0') ?? '']
  for (let i = 0; i < long; i++) if (p[i] !== q[i]) return long - 1 - i
  return -1
}

/** A little ship, so that a number is known by its colors. */
const mini = (p: Paint, w: number): string =>
  `<g transform="scale(${(w / 60).toFixed(3)})">` +
  box(-8, -26, 24, 16, 3, { fill: p.house, ink: p.ink, w: 3.6 }) +
  box(6, -36, 8, 12, 2, { fill: p.trim, ink: p.ink, w: 3.2 }) +
  path('M-28 -12H28L22 8H-18Z', { fill: p.hull, ink: p.ink, w: 4 }) +
  '</g>'

export function reason(r: Rect, rows: readonly Row[], dp: number): string {
  const pairs = rows.slice(1).map((b, i) => {
    const a = rows[i] as Row
    return { i, holds: a.n < b.n, at: differ(a.text, b.text) }
  })
  const missed = pairs.some((q) => !q.holds)
  const most = Math.max(...rows.map((q) => q.text.replaceAll(',', '').length))

  // ── the math, in one line ──
  const parts = rows.flatMap((q, i) => {
    const before = pairs[i - 1]
    return [
      ...(before
        ? [{ text: before.holds ? '<' : '>', sign: before.holds ? 1 : 2, mine: false }]
        : []),
      { text: comma(q.n), sign: 0, mine: q.mine },
    ]
  })
  const long = (size: number): number =>
    parts.reduce((w, q) => w + (q.sign ? size * 1.9 : widthOf(q.text, size, 700)), 0)
  let size = 44
  while (long(size) > r.w - 36 && size > 13 * dp) size -= 0.5
  const chain = long(size)

  // ── the rows ──
  const pad = 14
  const line = size * 1.75
  const pitch = Math.min(86, (r.h - line - pad * 2) / rows.length)
  // The words of a flag have to go beside its digits, so on a narrow board those give way.
  const beside = rows.some((q) => q.words !== null) ? 96 * dp : 0
  const icon = Math.min(76, pitch, beside ? r.w * 0.14 : Infinity)
  const f = Math.min(
    pitch * 0.86,
    (r.w - 110) / (most * 0.72 + 0.6),
    (r.w - 72 - icon - beside) / (most * 0.72 + 0.42),
  )
  const col = f * 0.72
  const gap = most > 3 ? f * 0.42 : 0
  const inRows = icon + 16 + most * col + gap
  const said = Math.max(13.2 * dp, Math.min(25, pitch * 0.36))
  const spare = r.w - 40 - inRows - 16
  const words = rows.map((q) =>
    q.words === null || spare < 60 * dp ? [] : fitted(q.words, spare, said),
  )
  const aside = Math.max(0, ...words.flat().map((t) => widthOf(t, said, 700)))
  const all = inRows + (aside ? aside + 18 : 0)
  const w = Math.min(r.w, Math.max(chain, all) + 40)
  const h = rows.length * pitch + line + pad * 2
  const x = r.x + (r.w - w) / 2
  const y = r.y + Math.max(0, (r.h - h) / 2)
  const left = x + (w - all) / 2
  /** The middle of a place, by its zeros. */
  const placeX = (zeros: number): number =>
    left + icon + 16 + (most - zeros - 0.5) * col + (zeros < 3 ? gap : 0)
  const rowY = (i: number): number => y + pad + (i + 0.5) * pitch

  let s = plaque(x, y, w, h)
  // Which places decided it. Two that meet in one place share a ring. After a miss only what doesn't hold has one.
  const rings = pairs.filter((q) => (missed ? !q.holds : true) && q.at >= 0)
  for (const [j, q] of rings.entries()) {
    if (rings[j - 1]?.at === q.at && rings[j - 1]?.i === q.i - 1) continue
    let last = q.i + 1
    for (let k = j + 1; rings[k]?.at === q.at && rings[k]?.i === last; k++) last += 1
    const top = rowY(q.i) - f * 0.52
    s += box(placeX(q.at) - col * 0.54, top, col * 1.08, rowY(last) + f * 0.52 - top, col * 0.5, {
      fill: missed ? '#fde3d8' : '#dff5e6',
      ink: missed ? TERM : LIT,
      w: 5,
    })
  }
  rows.forEach((q, i) => {
    const cy = rowY(i)
    const own = q.text.replaceAll(',', '')
    // After a miss it is the pair that doesn't hold that is looked at, up to where it differs.
    const near = pairs.filter((d) => d.i === i || d.i === i - 1)
    const off = near.filter((d) => !d.holds)
    const first = Math.max(...(off.length > 0 ? off : near).map((d) => d.at))
    s += move(left + icon / 2, cy + icon * 0.22, mini(q.paint, icon))
    ;[...own].forEach((c, j) => {
      const zeros = own.length - 1 - j
      const lead = Number(own.slice(0, j + 1)) === 0
      s += sign(
        placeX(zeros),
        cy,
        c,
        f,
        zeros > first || (lead && zeros !== first) ? GRAY : q.mine ? MADE : GIVEN,
      )
    })
    if (own.length > 3)
      s += sign((placeX(3) + placeX(2)) / 2, cy + f * 0.05, ',', f, q.mine ? MADE : GIVEN)
    const lines = words[i] ?? []
    lines.forEach((t, j) => {
      s += `<text x="${(left + inRows + 18).toFixed(1)}" y="${(cy + said * (0.35 + (j - (lines.length - 1) / 2) * 1.1)).toFixed(1)}" font-size="${said.toFixed(1)}" fill="#7a5a3a">${t}</text>`
    })
  })
  const my = y + pad + rows.length * pitch + line * 0.52
  s += path(`M${(x + 16).toFixed(1)} ${(my - line * 0.5).toFixed(1)}h${(w - 32).toFixed(1)}`, {
    ink: '#e6d3b3',
    w: 3,
  })
  let at = x + (w - chain) / 2
  for (const q of parts) {
    const wide = q.sign ? size * 1.9 : widthOf(q.text, size, 700)
    if (q.sign === 2)
      s += oval(at + wide / 2, my, size * 0.66, size * 0.66, { fill: '#fde3d8', ink: TERM, w: 4 })
    s += sign(
      at + wide / 2,
      my,
      q.text,
      size,
      q.sign === 1 ? GOOD : q.sign === 2 ? TERM : q.mine ? MADE : GIVEN,
    )
    at += wide
  }
  return s
}
