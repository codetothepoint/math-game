// The studio (specs/stalls/w09-glass-studio.md GL-07, GL-08, GL-40): a brick kiln with a round window, its clock and its heat, the
// place where the keeper stands, and the shelf that fills up. How much of it there is hangs on the room there is; the window with the
// glass in it, the hour and the heat are always there.
import type { Point } from '../../town-games/stage.ts'
import { card } from '../shop/hollow.ts'
import type { Rect } from '../shop/kind.ts'
import { box, dot, f, oval, path, put, see, text, wide } from '../shop/pen.ts'
import { INK } from '../shop/world-09.ts'
import { flame } from './draw.ts'
import { clamp } from './graph.ts'
import { broken, glass, heat, mix, reach, SHAPES, type Paint } from './pieces.ts'
import type { Piece } from './rules.ts'
import { SIGN } from './words.ts'

interface Plaque extends Point {
  readonly words: string
  readonly size: number
}
export interface Studio {
  readonly all: Rect
  readonly kiln: Rect
  /** Its window. */
  readonly eye: Point & { readonly r: number }
  /** The clock on the kiln, whose face goes where there is no room for it. */
  readonly dial: Point & { readonly r: number }
  /** The hour and the heat in numbers: the middle of each, and their size. */
  readonly hour: Point
  readonly heat: Point
  readonly size: number
  readonly plaques: readonly Plaque[]
  readonly shelf: {
    readonly x: number
    readonly y: number
    readonly w: number
    readonly k: number
  } | null
  /** The keeper's feet, and how big they are. */
  readonly maker: (Point & { readonly k: number }) | null
  /** Where the blowpipes hang. */
  readonly rack: Rect | null
}
const numbers = (dial: Point & { readonly r: number }): Pick<Studio, 'hour' | 'heat' | 'size'> => {
  const size = clamp(dial.r * 0.62, 13, 19)
  const y = dial.y + dial.r + size * 0.98
  return { hour: { x: dial.x, y }, heat: { x: dial.x, y: y + size * 1.62 }, size }
}
const plaqueWide = (words: string, size: number): number => wide(words, size) + size * 1.5
/** The plaque of the shelf is where the first finished piece lands. */
const shelfSign = (shelf: { readonly x: number }, size: number, y: number): Plaque => ({
  ...{ words: SIGN.shelf, size, y },
  x: shelf.x + plaqueWide(SIGN.shelf, size) / 2 + 3,
})
export function studioOf(s: Rect): Studio {
  if (s.h < 150 && s.w > s.h * 1.6) return along(s)
  if (s.w < 210) return narrow(s)
  return s.w > s.h * 2 ? low(s) : full(s)
}
/** Wide and low: the shelf goes beside the kiln, and the keeper stands between them. */
function low(s: Rect): Studio {
  const kiln = {
    x: s.x + s.w * 0.035,
    y: s.y + 14,
    w: Math.min(s.w * 0.38, s.h * 1.36),
    h: s.h - 21,
  }
  const r = Math.min(kiln.h * 0.36, kiln.w * 0.27)
  const eye = { x: kiln.x + r + 20, y: kiln.y + r + 16, r }
  const k = (s.h * 0.76) / 124
  const mx = kiln.x + kiln.w + 26 * k
  const sx = mx + 33 * k
  const shelf = {
    ...{ x: sx, y: s.y + s.h * 0.43, w: s.x + s.w - 14 - sx },
    k: Math.min((s.h * 0.43 - 12) / 100, (s.x + s.w - sx - 30) / SLOTS / 74),
  }
  const dx = (eye.x + r + kiln.x + kiln.w) / 2 + 6
  const R = clamp(s.h * 0.12, 22, 32)
  const dial = { x: dx, y: kiln.y + R + 26, r: R }
  return {
    ...{ all: s, kiln, eye, shelf, dial, ...numbers(dial) },
    plaques: [
      { words: SIGN.kiln, size: 15, x: dx, y: kiln.y + 7 },
      shelfSign(shelf, 15, shelf.y + 15),
    ],
    maker: { x: mx, y: s.y + s.h - 19, k },
    rack: { x: sx, y: shelf.y + 33, w: shelf.w, h: s.y + s.h - 41 - shelf.y },
  }
}
/** Higher: the shelf runs over all of it, and the keeper stands beside the kiln. */
function full(s: Rect): Studio {
  const floor = s.y + s.h - 7
  /** Where the keeper stands: behind the plaque with their name. */
  const feet = s.y + s.h - 19
  const deep = clamp(s.h * 0.19, 27, 60)
  const shelf = {
    ...{ x: s.x + 9, y: s.y + deep, w: s.w - 18 },
    k: Math.min((deep - 7) / 100, (s.w - 24) / SLOTS / 74),
  }
  const kiln = { x: s.x + 8, y: shelf.y + 11, w: s.w * 0.64, h: floor - shelf.y - 11 }
  // The hearth is under its window.
  const top = s.y + s.h - clamp(s.h * 0.27, 58, 84)
  const face = top - kiln.y > 84
  const size = face ? 13 : 12
  const r = Math.min((top - kiln.y - 17) / 2, kiln.w * 0.28)
  const eye = { x: kiln.x + r + Math.min(16, 8 + r * 0.2), y: kiln.y + r + 12, r }
  // Their head is well under the shelf.
  const k = Math.min((feet - shelf.y - 11 - size * 1.5) / 128, (s.w * 0.36) / 52)
  const mx = s.x + s.w - Math.max(24 * k, (s.w * 0.36 - 8) / 2) - 2
  const dx = (eye.x + r + kiln.x + kiln.w) / 2 + 5
  const plaque = kiln.y + size * 0.42
  // Clear of the latch of the window at its left.
  const beside = (kiln.x + kiln.w - eye.x - r - 24) / 2
  const R = clamp((top - plaque - size * 0.75 - 52) / 2, 14, Math.min(30, Math.max(16, beside)))
  const y = plaque + size * 0.75
  const dial = face ? { x: dx, y: y + R + 4, r: R } : { x: dx, y: y - 3, r: 0 }
  return {
    ...{ all: s, kiln, eye, shelf, dial, ...numbers(dial), rack: null },
    plaques: [
      { words: SIGN.kiln, size, x: dx, y: plaque },
      // On the edge of the board, since the kiln stands right under it.
      shelfSign(shelf, size, shelf.y + 6.5),
    ],
    maker: { x: mx, y: feet, k },
  }
}
/** Hardly any room: the kiln alone, with its numbers under its window. */
function narrow(s: Rect): Studio {
  const kiln = { x: s.x + 6, y: s.y + 12, w: s.w - 12, h: s.h - 19 }
  const r = Math.min(kiln.w / 2 - 11, (kiln.h - 76) / 2)
  const mid = kiln.x + kiln.w / 2
  const eye = { x: mid, y: kiln.y + r + 18, r }
  const y = eye.y + r + 21
  return {
    ...{ all: s, kiln, eye, dial: { x: mid, y, r: 0 } },
    ...{ hour: { x: mid, y }, heat: { x: mid, y: y + 22 }, size: 13 },
    plaques: [{ words: SIGN.kiln, size: 12, x: mid, y: kiln.y + 1 }],
    ...{ shelf: null, maker: null, rack: null },
  }
}
/** A low strip: the kiln, its numbers beside its window, and the shelf. */
function along(s: Rect): Studio {
  const kiln = { x: s.x + 7, y: s.y + 7, w: Math.min(s.w * 0.52, s.h * 1.9), h: s.h - 13 }
  const r = Math.min(kiln.h / 2 - 9, kiln.w * 0.27)
  const eye = { x: kiln.x + r + 13, y: kiln.y + kiln.h / 2, r }
  const x = (eye.x + r + 10 + kiln.x + kiln.w) / 2
  const high = Math.min(23, (kiln.h - 8) / 3)
  const from = kiln.x + kiln.w + 8
  const shelf = {
    ...{ x: from, y: s.y + s.h * 0.62, w: s.x + s.w - 9 - from },
    k: Math.min((s.h * 0.62 - 9) / 100, (s.x + s.w - from - 12) / SLOTS / 66),
  }
  return {
    ...{ all: s, kiln, eye, dial: { x, y: eye.y, r: 0 } },
    ...{ hour: { x, y: eye.y }, heat: { x, y: eye.y + high }, size: 12.5 },
    plaques: [
      { words: SIGN.kiln, size: 12, x, y: eye.y - high },
      shelfSign(shelf, 12, shelf.y + 14),
    ],
    ...{ shelf, maker: null, rack: null },
  }
}
/** A small sign of brass on two screws. */
export function plaque({ x, y, size, words }: Plaque): string {
  const w = plaqueWide(words, size)
  const h = size * 1.42
  return (
    box(x - w / 2 + 1.5, y - h / 2 + 2, w, h, 5, { fill: 'rgba(40,20,30,.35)' }) +
    box(x - w / 2, y - h / 2, w, h, 5, { fill: '#f7e2a6', ink: INK, w: 2 }) +
    text(x, y + 0.3, size, words) +
    [-1, 1].map((d) => dot(x + d * (w / 2 - size * 0.36), y, 1.3, { fill: '#8a6420' })).join('')
  )
}

/** Everything that stays as it is, behind the keeper. */
export function room(s: Studio): string {
  const { all, kiln, shelf, eye, rack, maker } = s
  const id = 'studio'
  const row = clamp(kiln.h / 13, 11, 17)
  const colors = ['#c97a5f', '#c06f55', '#d08669', '#b9674f']
  let bricks = ''
  for (let y = kiln.y, i = 0; y < kiln.y + kiln.h; y += row, i++)
    for (let x = kiln.x - (i % 2 ? row : 0), j = 0; x < kiln.x + kiln.w; x += row * 2.1, j++)
      bricks += box(x + 1, y + 1, row * 2.1 - 2, row - 2, 2.5, {
        fill: colors[(i * 7 + j * 3) % 4] ?? '',
      })
  const bracket = (x: number, y: number): string =>
    path(`M${f(x)} ${f(y + 7)}v11q0 5 -5 5h-4`, { ink: '#5b3324', w: 3.2 })
  return (
    card(all, { fill: '#f6e3cd', r: 14 }) +
    `<clipPath id="${id}">${box(all.x, all.y, all.w, all.h, 14, { fill: '#000' })}</clipPath><g clip-path="url(#${id})">` +
    // The wall in two colors, and the floor.
    box(all.x, all.y + all.h * 0.6, all.w, all.h, 0, { fill: '#efd3b8' }) +
    box(all.x, all.y + all.h - Math.min(27, all.h * 0.13), all.w, 40, 0, {
      fill: '#b98a62',
      ink: '#7b563b',
      w: 2,
    }) +
    (rack ? pipes(rack) : '') +
    (shelf ? bracket(shelf.x + 22, shelf.y) : '') +
    (shelf && rack ? bracket(shelf.x + shelf.w - 14, shelf.y) : '') +
    (maker ? oval(maker.x, maker.y - 1, 22 * maker.k, 5, { fill: 'rgba(60,35,40,.28)' }) : '') +
    // The kiln.
    box(kiln.x + 4, kiln.y + 5, kiln.w, kiln.h, 16, { fill: 'rgba(60,35,40,.26)' }) +
    `<clipPath id="kiln">${box(kiln.x, kiln.y, kiln.w, kiln.h + 20, 16, { fill: '#000' })}</clipPath><g clip-path="url(#kiln)">` +
    box(kiln.x, kiln.y, kiln.w, kiln.h + 20, 0, { fill: '#8f4f43' }) +
    bricks +
    box(kiln.x, kiln.y, kiln.w, 5, 0, { fill: '#fff', more: 'fill-opacity=".2"' }) +
    '</g>' +
    box(kiln.x, kiln.y, kiln.w, kiln.h + 30, 16, { ink: INK, w: 2.8 }) +
    dot(eye.x, eye.y, eye.r + 7, { fill: '#6d4038', ink: INK, w: 2.4 }) +
    '</g>' +
    box(all.x, all.y, all.w, all.h, 14, { ink: INK, w: 2.8 }) +
    (shelf
      ? box(shelf.x + 2, shelf.y + 3, shelf.w, 9, 3, { fill: 'rgba(60,35,40,.25)' }) +
        box(shelf.x, shelf.y, shelf.w, 8.5, 3, { fill: '#c08a5a', ink: '#5b3324', w: 2.2 })
      : '')
  )
}
/** Blowpipes on their rack, one with a bit of glass still on it. */
function pipes(r: Rect): string {
  const peg = (k: number): string =>
    box(r.x + r.w * k, r.y + r.h * 0.3 - 14, 9, 66, 4, { fill: '#c08a5a', ink: '#5b3324', w: 2.2 })
  const pipe = (i: number): string => {
    const [x0, x1, y] = [
      r.x + r.w * (0.14 + 0.05 * (i % 2)),
      r.x + r.w * (0.8 - 0.07 * i),
      r.y + r.h * 0.3 + i * 19,
    ]
    const d = `M${f(x0)} ${f(y)}H${f(x1)}`
    return (
      path(d, { ink: INK, w: 8 }) +
      path(d, { ink: '#a9b4c2', w: 4 }) +
      path(`M${f(x0)} ${f(y)}h26`, { ink: '#7a4a2c', w: 8 }) +
      (i === 1
        ? oval(x1 + 11, y, 14, 9, { fill: '#6d8fe0', ink: '#22305f', w: 2.4 }) +
          path(`M${f(x1 + 3)} ${f(y - 3)}h9`, { ink: '#fff', w: 2.6 })
        : '')
    )
  }
  return peg(0.28) + peg(0.58) + [0, 1, 2].map(pipe).join('')
}

export interface Done {
  readonly piece: Piece
  readonly paint: Paint
}
/** GL-08: how many the shelf holds. */
export const SLOTS = 6
export const slotAt = (
  shelf: NonNullable<Studio['shelf']>,
  i: number,
): { readonly x: number; readonly y: number } => ({
  x: shelf.x + (shelf.w * (i + 0.5)) / SLOTS,
  y: shelf.y,
})
export const shelfArt = ({ shelf }: Studio, done: readonly Done[]): string =>
  shelf
    ? done
        .map((d, i) => {
          const { x, y } = slotAt(shelf, i)
          const { k } = shelf
          const off = d.piece === 'cup' || d.piece === 'pitcher' ? 7 * k : 0
          return put(x - off, y, k, glass(d.piece, 100, d.paint, 3.4))
        })
        .join('')
    : ''

export interface Inside {
  /** What stands in it, and whether it has come out. */
  readonly pieces: readonly {
    readonly piece: Piece
    readonly paint: Paint
    readonly there: boolean
    readonly breaks: boolean
  }[]
  readonly t: number
  readonly hour: number
  /** The day after: what cooled by itself is taken out. */
  readonly next: boolean
  readonly shake: number
  readonly lines: number
  readonly apart: number
  /** The door, from shut to open. */
  readonly door: number
  readonly fire: boolean
  /** How far they have come out of the blowpipe. */
  readonly grown: number
}
/** Where a piece stands in the kiln, and how big: alone in the middle, or one of two side by side. */
export function standAt(
  { eye }: Studio,
  pieces: readonly Piece[],
  i: number,
): Point & { readonly k: number } {
  const p = pieces[i] ?? 'vase'
  if (pieces.length < 2) {
    const { high, wide: w } = SHAPES[p]
    const k = Math.min((eye.r * 1.42) / high, (eye.r * 1.42) / w, eye.r / 44)
    const off = p === 'cup' ? 7 * k : p === 'pitcher' ? 2 * k : 0
    return { x: eye.x - off, y: eye.y + eye.r * 0.64, k }
  }
  const gap = 7
  const across = pieces.map(reach)
  const all = across.reduce((a, [from, to]) => a + to - from, gap * (pieces.length - 1))
  const k = Math.min(
    (eye.r * 1.7) / all,
    (eye.r * 1.36) / Math.max(...pieces.map((q) => SHAPES[q].high)),
  )
  const before = across.slice(0, i).reduce((a, [from, to]) => a + to - from + gap, 0)
  return {
    x: eye.x + (before - all / 2 - (across[i]?.[0] ?? 0)) * k,
    y: eye.y + eye.r * 0.54,
    k,
  }
}
export function kilnArt(s: Studio, v: Inside): string {
  const { eye, dial, kiln } = s
  const { r } = eye
  const warm = clamp((v.t - 100) / 800, 0, 1)
  const names = v.pieces.map((p) => p.piece)
  const floor = standAt(s, names, 0).y
  const dx = v.shake > 0 ? Math.sin(v.shake * 40) * 3.4 * (1 - v.shake) : 0
  const stands = v.pieces.map(({ piece, paint, there, breaks }, i) => {
    const at = standAt(s, names, i)
    const cracked = breaks && v.lines > 0
    const art = cracked
      ? broken(piece, v.t, paint, v.lines, v.apart)
      : glass(piece, v.t, paint, 2.4 / Math.max(0.6, at.k))
    return {
      art: there && v.grown > 0 ? put(at.x + (breaks ? dx : 0), at.y + 1, at.k * v.grown, art) : '',
      cracked,
    }
  })
  const back = mix('#3d2c40', '#6b2720', warm)
  const swing = 1 - v.door * 1.16
  const bolts = Array.from({ length: 8 }, (_, i) => {
    const a = (i / 8) * Math.PI * 2 + 0.39
    return dot(eye.x + Math.cos(a) * (r + 3.4), eye.y + Math.sin(a) * (r + 3.4), 1.7, {
      fill: '#eef2f6',
    })
  }).join('')
  const hinge = eye.x - r - 6
  // Shut, the door is a ring of steel with glass in it; open, it stands out to the side.
  const door =
    `<g transform="translate(${f(hinge)} 0) scale(${String(Math.round(swing * 1000) / 1000)} 1) translate(${f(-hinge)} 0)">` +
    dot(eye.x, eye.y, r + 3.4, { ink: INK, w: 11 }) +
    dot(eye.x, eye.y, r + 3.4, { ink: '#8c97a8', w: 6.6 }) +
    bolts +
    path(
      `M${f(eye.x - r * 0.72)} ${f(eye.y - r * 0.1)}A${f(r * 0.74)} ${f(r * 0.74)} 0 0 1 ${f(eye.x - r * 0.14)} ${f(eye.y - r * 0.72)}`,
      { ink: '#fff', w: r * 0.1, more: 'stroke-opacity=".34"' },
    ) +
    box(eye.x + r - 1, eye.y - 7, 12, 14, 4, { fill: '#c9d2dd', ink: INK, w: 2 }) +
    '</g>'
  const plate = (at: Point, words: string, size: number, fill: string, ink: string): string => {
    const w = Math.max(wide('900°', size) + size * 0.8, wide(words, size) + size * 0.7)
    return (
      box(at.x - w / 2, at.y - size * 0.72, w, size * 1.44, 6, { fill, ink: INK, w: 2.2 }) +
      text(at.x, at.y, size, words, { fill: ink })
    )
  }
  // To the nearest half hour, as the ticks of the plan have it.
  const hour = Math.round(v.hour * 2) / 2
  const base = Math.max(eye.y + r + 18, s.heat.y + s.size)
  const fires = kiln.y + kiln.h - base > 22 && kiln.w > 90 ? hearth(kiln, base, v.fire) : ''
  const whole = stands.filter((q) => !q.cracked)
  return (
    `<radialGradient id="hot" cx="50%" cy="60%" r="62%"><stop offset="0" stop-color="${mix(back, '#e8772e', warm)}"/><stop offset="1" stop-color="${back}"/></radialGradient>` +
    `<clipPath id="eye">${dot(eye.x, eye.y, r + 1, { fill: '#000' })}</clipPath>` +
    dot(eye.x, eye.y, r + 1, { fill: 'url(#hot)' }) +
    `<g clip-path="url(#eye)">` +
    box(eye.x - r, floor, r * 2, r, 0, {
      fill: mix('#6a4a52', '#9c4026', warm),
      ink: mix('#33294a', '#4e1a14', warm),
      w: 2,
    }) +
    see(
      heat(v.t) * 0.9,
      oval(names.length > 1 ? eye.x : standAt(s, names, 0).x, floor - r * 0.6, r * 0.92, r * 0.86, {
        fill: '#ffd36a',
        more: 'fill-opacity=".3"',
      }),
    ) +
    // What is whole stands in front of what flies apart.
    [...stands.filter((q) => q.cracked), ...whole].map((q) => q.art).join('') +
    '</g>' +
    door +
    (dial.r > 0 ? clock(dial, v.hour) : '') +
    plate(
      s.hour,
      v.next ? SIGN.next : SIGN.hour(hour),
      Math.max(12.2, s.size * 0.86),
      '#fffaf0',
      INK,
    ) +
    plate(
      s.heat,
      `${String(Math.round(v.t))}°`,
      s.size,
      '#33294a',
      mix('#bfe6ee', '#ffb84d', warm),
    ) +
    fires
  )
}
/** It has one hand, for the hours. */
function clock({ x, y, r }: Studio['dial'], hour: number): string {
  const a = ((hour % 12) / 12) * Math.PI * 2 - Math.PI / 2
  const ticks = Array.from({ length: 12 }, (_, i) => {
    const b = (i / 12) * Math.PI * 2
    const from = i % 3 ? 0.84 : 0.72
    const at = (k: number): string => `${f(x + Math.cos(b) * r * k)} ${f(y + Math.sin(b) * r * k)}`
    return `M${at(from)}L${at(0.88)}`
  }).join('')
  return (
    dot(x + 1.5, y + 2.5, r, { fill: 'rgba(40,20,30,.3)' }) +
    dot(x, y, r, { fill: '#fffaf0', ink: INK, w: 2.6 }) +
    path(ticks, { ink: INK, w: 1.7 }) +
    path(`M${f(x)} ${f(y)}L${f(x + Math.cos(a) * r * 0.62)} ${f(y + Math.sin(a) * r * 0.62)}`, {
      ink: '#b9472f',
      w: 3.2,
    }) +
    dot(x, y, 2.6, { fill: INK })
  )
}
/** The burner under the kiln: a dark arch with a row of flames, or none once the gas is off. */
function hearth(kiln: Rect, top: number, on: boolean): string {
  const h = Math.min(46, kiln.y + kiln.h - top - 2)
  const y = kiln.y + kiln.h - 1
  const [x, w] = [kiln.x + kiln.w * 0.14, kiln.w * 0.72]
  const n = Math.max(3, Math.round(w / 26))
  const q = h * 0.6
  return (
    path(
      `M${f(x)} ${f(y)}v${f(-h * 0.5)}q0 ${f(-h * 0.5)} ${f(q)} ${f(-h * 0.5)}H${f(x + w - q)}q${f(q)} 0 ${f(q)} ${f(h * 0.5)}V${f(y)}z`,
      { fill: '#33202c', ink: INK, w: 2.4 },
    ) +
    box(x + 9, y - 6, w - 18, 4.4, 2, { fill: '#8c97a8' }) +
    (on
      ? Array.from({ length: n }, (_, i) =>
          flame(x + (w * (i + 0.5)) / n, y - 6, (h / 34) * (i % 2 ? 0.82 : 1)),
        ).join('')
      : '')
  )
}
