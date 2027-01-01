// The protractor (specs/stalls/w04-slide-repair.md SR-02, SR-04) and the lens beside it (SR-20).
import { oval, path, word } from '../../town-games/draw.ts'
import type { Point } from '../../town-games/stage.ts'
import type { Rect } from '../shop/kind.ts'
import { BAND, go, knobOf } from './ground.ts'
import { at, BLUE, GOLD, GREEN, INK, n, offLine, pt, RED, SLICE, wide } from './pen.ts'
import { START } from './words.ts'

export interface Laid {
  readonly x: number
  readonly y: number
  /** Where START points. */
  readonly turn: number
}
export interface Shows {
  /** 5, or a mark for every degree. */
  readonly marks: 1 | 5
  /** From START to the other side, where the numbers reach it. */
  readonly deg?: number | null
  /** How much of that slice is there. */
  readonly part?: number
  /** Its knob is in hand. */
  readonly held?: boolean
  /** Without its knob, where nobody turns it. */
  readonly still?: boolean
  /** The degrees whose rim the lens looks at. */
  readonly looked?: readonly [number, number] | null
  /** What lies in it, under its marks and its numbers: the pipe on the bench, and how far that comes under its edge. */
  readonly inside?: { readonly art: string; readonly deep: number }
}
const arc = (c: Point, r: number, a: number, b: number): string =>
  `${pt(go(c, a, r))}A${n(r)} ${n(r)} 0 ${b - a > 180 ? 1 : 0} 0 ${pt(go(c, b, r))}`
/** A piece of pie from one direction on to another. */
export const slice = (
  c: Point,
  r: number,
  a: number,
  deg: number,
  fill = SLICE,
  ink = BLUE,
): string =>
  deg < 0.5
    ? ''
    : path(`M${pt(c)}L${arc(c, r, a, a + deg)}Z`, { fill, w: 0 }) +
      path(`M${arc(c, r, a, a + deg)}`, { ink, w: 3.4 })
/** An arrow's head at the end of a turn. */
const head = (p: Point, dir: number, k: number, ink: string): string =>
  at(
    p.x,
    p.y,
    path(`M${n(-k)} ${n(-k * 0.9)}L0 0L${n(-k)} ${n(k * 0.9)}`, { ink, w: k * 0.58 }),
    1,
    -dir,
  )

export const knobAt = (t: Laid, r: number): Point => go(t, t.turn, r + knobOf(r).out)
/** How long the marks are, from the rim in. */
const LONG = { ten: 0.135, five: 0.082, one: 0.05 } as const

/** How big its numbers are, and how far from the dot they stand. */
const numbersOf = (r: number): { readonly big: number; readonly far: number } => {
  const big = r < 74 ? 10.5 : Math.max(12.5, Math.min(21, r * 0.145))
  return { big, far: r * (1 - LONG.ten) - big * (r < 74 ? 0.7 : 0.86) }
}
/** SR-02: how far a line from the dot goes in a direction before it comes to a number. */
export function clearTo(t: Laid, r: number, dir: number): number {
  const { big, far } = numbersOf(r)
  let least = r * 0.64
  for (let d = 20; d < 180; d += 20) {
    const p = go(t, t.turn + d, far)
    const [w, h] = [wide(String(d), big) / 2 + big * 0.35 + 8, big * 0.7 + 8]
    for (let k = 12; k < least; k += 2) {
      const q = go(t, dir, k)
      if (Math.abs(q.x - p.x) < w && Math.abs(q.y - p.y) < h) least = k
    }
  }
  return least
}

export function protractor(t: Laid, r: number, s: Shows): string {
  const { turn } = t
  const c: Point = t
  const { big, far: numbers } = numbersOf(r)
  const drop = s.inside?.deep ?? 0
  const down = turn - 90
  const low = (p: Point): Point => go(p, down, BAND + drop)
  const [e, g] = [go(c, turn, r), go(c, turn + 180, r)]
  const body = `M${arc(c, r, turn, turn + 180)}L${pt(low(g))}L${pt(low(e))}Z`
  // What is measured is seen through it: only where its marks and numbers are is it less clear.
  const inner = numbers - big * 0.95
  let out =
    path(body, { fill: 'rgba(255,255,255,.2)', w: 0 }) +
    path(
      `M${arc(c, r, turn, turn + 180)}L${pt(go(c, turn + 180, inner))}A${n(inner)} ${n(inner)} 0 0 1 ${pt(go(c, turn, inner))}Z`,
      { fill: 'rgba(255,255,255,.36)', w: 0 },
    ) +
    path(`M${pt(e)}L${pt(g)}L${pt(low(g))}L${pt(low(e))}Z`, {
      fill: 'rgba(214,236,250,.62)',
      w: 0,
    })
  const deg = s.deg ?? null
  const part = s.part ?? 1
  if (deg !== null) {
    // Within the gap, so that what is left of the slide is seen past it; on the bench, up to the pipe.
    const far = r * (s.inside ? 0.5 : 0.36)
    const to = deg * part - (s.inside ? ((drop + 5) / far) * 57 : 0)
    out += slice(c, far, turn, deg * part)
    if (to > 20) out += head(go(c, turn + to, far), turn + to + 74, r * 0.075, '#1f6fbc')
  }
  out += s.inside?.art ?? ''
  // The marks.
  const marks: Record<'ten' | 'five' | 'one', string> = { ten: '', five: '', one: '' }
  for (let d = s.marks === 1 ? 1 : 5; d < 180; d += s.marks) {
    const kind = d % 10 === 0 ? 'ten' : d % 5 === 0 ? 'five' : 'one'
    marks[kind] += `M${pt(go(c, turn + d, r - 1))}L${pt(go(c, turn + d, r * (1 - LONG[kind])))}`
  }
  out +=
    (marks.one ? path(marks.one, { w: 1.1 }) : '') +
    path(marks.five, { w: s.marks === 1 ? 1.7 : 2.4 }) +
    path(marks.ten, { w: 3.4 })
  // The lamp where the other side points.
  const lit = deg !== null && part >= 1 ? deg : null
  if (lit !== null) {
    const [a, b] = [go(c, turn + lit, r - 1), go(c, turn + lit, r * (1 - LONG.ten))]
    out += path(`M${pt(a)}L${pt(b)}`, { ink: GOLD, w: 8 })
    if (lit % 20 === 0 && lit < 180) {
      const p = go(c, turn + lit, numbers)
      const w = wide(String(lit), big) + big * 0.6
      out += `<rect x="${n(p.x - w / 2)}" y="${n(p.y - big * 0.68)}" width="${n(w)}" height="${n(big * 1.36)}" rx="${n(big * 0.5)}" fill="${GOLD}" stroke="#9a6a00" stroke-width="2"/>`
    }
  }
  for (let d = 20; d < 180; d += 20) {
    // On a small one in a lesson, every other number, and the first.
    if (r < 62 && d % 40 && d !== 20 && d !== lit) continue
    const p = go(c, turn + d, numbers)
    if (lit !== d)
      out += oval(p.x, p.y, big * 0.95, big * 0.66, { fill: 'rgba(255,255,255,.9)', w: 0 })
    out += word(p.x, p.y + big * 0.355, big, String(d))
  }
  if (s.looked) {
    const [a, b] = s.looked
    const [p, q] = [go(c, turn + a, r * 0.84), go(c, turn + b, r * 0.84)]
    out += path(`M${arc(c, r + 4, turn + a, turn + b)}L${pt(q)}L${pt(p)}Z`, { ink: BLUE, w: 3.2 })
  }
  out += path(body, { w: 4 })
  // The START edge, with its name on the band under it, and the way the numbers go.
  out +=
    path(`M${pt(c)}L${pt(g)}`, { ink: '#7f93a8', w: 2.6 }) +
    path(`M${pt(c)}L${pt(e)}`, { ink: '#12521f', w: 8.4 })
  out += path(`M${pt(c)}L${pt(e)}`, { ink: '#3fc158', w: 4.6 })
  const way = r * 0.3
  if (deg === null)
    out +=
      path(`M${arc(c, way, turn + 12, turn + 66)}`, { ink: GREEN, w: r * 0.045 }) +
      head(go(c, turn + 68, way), turn + 68 + 82, r * 0.08, GREEN)
  // Between the red dot and the knob.
  const [from, to] = [12, r + knobOf(r).out - knobOf(r).r - 2]
  const name = Math.min(15.5, BAND * 0.68, (to - from) * 0.235)
  // A small one in a lesson has no room for the word, and says just what it counts from.
  const [said, tall] = name < 9 ? ['0', Math.min(15.5, BAND * 0.68)] : [START, name]
  const plate = go(go(c, turn, (from + to) / 2), down, drop + BAND / 2)
  // It stands on its head when START points to the left, so it is written the other way up there.
  const flip = Math.cos((turn * Math.PI) / 180) < -0.01 ? 180 : 0
  out += at(
    plate.x,
    plate.y,
    `<rect x="${n((from - to) / 2)}" y="${n(-BAND / 2)}" width="${n(to - from)}" height="${n(BAND)}" rx="5" fill="${GREEN}" stroke="#12521f" stroke-width="2.4"/>` +
      word(0, tall * 0.355, tall, said, '#fff'),
    1,
    -turn + flip,
  )
  out +=
    oval(c.x, c.y, 8.4, 8.4, { fill: '#fff', ink: INK, w: 3.4 }) +
    oval(c.x, c.y, 4.6, 4.6, { fill: RED, w: 0 })
  if (!s.still) out += knob(knobAt(t, r), knobOf(r).r, s.held === true)
  return out
}
function knob(k: Point, r: number, held: boolean): string {
  return (
    oval(k.x, k.y + 3, r, r, { fill: '#8a5a00', w: 0 }) +
    oval(k.x, k.y, r, r, { fill: held ? '#ffe9a0' : GOLD, ink: INK, w: 3.6 }) +
    // It goes round either way.
    path(
      `M${n(k.x - r * 0.56)} ${n(k.y - r * 0.24)}Q${n(k.x)} ${n(k.y - r * 1.02)} ${n(k.x + r * 0.56)} ${n(k.y - r * 0.24)}`,
      { ink: '#7a4d00', w: 2.8 },
    ) +
    [-1, 1]
      .map((s) =>
        path(
          `M${n(k.x + s * r * 0.64)} ${n(k.y - r * 0.68)}L${n(k.x + s * r * 0.58)} ${n(k.y - r * 0.2)}L${n(k.x + s * r * 0.14)} ${n(k.y - r * 0.34)}`,
          { ink: '#7a4d00', w: 2.8 },
        ),
      )
      .join('') +
    word(k.x, k.y + r * 0.5, 15, 'Turn')
  )
}

// ── where it is, for a finger and for what must keep off it ──
/** How far a point is from the protractor's body: 0 on it. */
export function offBody(t: Laid, r: number, p: Point): number {
  const a = (t.turn * Math.PI) / 180
  const [dx, dy] = [p.x - t.x, t.y - p.y]
  // Along START, and away from its edge the way the numbers are.
  const [x, y] = [dx * Math.cos(a) + dy * Math.sin(a), -dx * Math.sin(a) + dy * Math.cos(a)]
  if (y >= 0) return Math.max(0, Math.hypot(x, y) - r)
  return Math.hypot(Math.max(0, Math.abs(x) - r), Math.max(0, -y - BAND))
}
/** The same with its knob. */
export const offTool = (t: Laid, r: number, p: Point): number => {
  const k = knobAt(t, r)
  return Math.min(offBody(t, r, p), Math.max(0, Math.hypot(p.x - k.x, p.y - k.y) - knobOf(r).r))
}
/** How near a box comes to it. */
export function offBox(t: Laid, r: number, b: Rect): number {
  let least = Infinity
  const [cols, rows] = [Math.max(2, Math.ceil(b.w / 14)), Math.max(2, Math.ceil(b.h / 12))]
  for (let i = 0; i <= cols; i++)
    for (let j = 0; j <= rows; j++)
      least = Math.min(
        least,
        offTool(t, r, { x: b.x + (b.w * i) / cols, y: b.y + (b.h * j) / rows }),
      )
  return least
}
/** The box round all of it, knob and all. */
export function boxOf(t: Laid, r: number): Rect {
  const down = t.turn - 90
  const ends = [go(t, t.turn, r), go(t, t.turn + 180, r)]
  const pts = [...ends, ...ends.map((p) => go(p, down, BAND))]
  for (const d of [0, 90, 180, 270])
    if ((((d - t.turn) % 360) + 360) % 360 <= 180) pts.push(go(t, d, r))
  const k = knobAt(t, r)
  const kr = knobOf(r).r
  const all = [...pts, { x: k.x - kr, y: k.y - kr }, { x: k.x + kr, y: k.y + kr }]
  const [x, y] = [Math.min(...all.map((p) => p.x)), Math.min(...all.map((p) => p.y))]
  return {
    x,
    y,
    w: Math.max(...all.map((p) => p.x)) - x,
    h: Math.max(...all.map((p) => p.y)) - y,
  }
}
/** SR-08: as near to where it is pulled as all of it stays in the scene. */
export function keep(t: Laid, r: number, scene: Rect): Laid {
  const b = boxOf(t, r)
  const [l, rr] = [scene.x + 3 - b.x, scene.x + scene.w - 3 - b.x - b.w]
  const [u, d] = [scene.y + 3 - b.y, scene.y + scene.h - 3 - b.y - b.h]
  const by = (a: number, z: number): number => (a > z ? (a + z) / 2 : Math.max(a, Math.min(z, 0)))
  return { ...t, x: t.x + by(l, rr), y: t.y + by(u, d) }
}

// ── the lens ──
/** How much of its width the ten degrees take. */
const SPREAD = 1.12
/**
 * Where the number of a ten is in the glass, from the outer end of its mark: all of it past the rim's line, however the rim is turned,
 * and all of it in the glass.
 */
function lensNumber(
  at0: Point,
  rl: number,
  rim: Point,
  dir: number,
  d: number,
): { readonly x: number; readonly y: number; readonly size: number } {
  const [cos, sin] = [
    Math.abs(Math.cos((dir * Math.PI) / 180)),
    Math.abs(Math.sin((dir * Math.PI) / 180)),
  ]
  let best = { ...rim, size: 11 }
  let least = Infinity
  for (let size = Math.max(15, rl * 0.27); size >= 11; size -= 0.5) {
    const [w, h] = [wide(String(d), size) / 2, size * 0.36]
    const out = w * cos + h * sin + 4.5
    // Along the rim toward the middle of the glass, as far as it has to go.
    const along = { x: -Math.sin((dir * Math.PI) / 180), y: -Math.cos((dir * Math.PI) / 180) }
    const p = go(rim, dir, out)
    const to = Math.sign((at0.x - p.x) * along.x + (at0.y - p.y) * along.y) || 1
    for (let by = 0; by <= rl * 0.3; by += 1) {
      const q = { x: p.x + along.x * to * by, y: p.y + along.y * to * by }
      const over = Math.max(
        0,
        Math.hypot(Math.abs(q.x - at0.x) + w, Math.abs(q.y - at0.y) + h) - (rl - 4.5),
      )
      const cost = over * 20 + by * 0.3 + (rl * 0.27 - size) * 0.6
      if (cost < least) [best, least] = [{ ...q, size }, cost]
    }
  }
  return best
}
/** The rim as the glass shows it: its middle, which is far off, and how far that is. */
export function rimIn(at0: Point, rl: number, t: Laid, deg: number): readonly [Point, number] {
  const R = (SPREAD * rl) / Math.sin(Math.PI / 18)
  // It goes through the glass a little nearer to its outer edge.
  return [go(at0, t.turn + tenOf(deg)[0] + 5, -R + rl * 0.1), R]
}
/** The two tens in the glass, each with the middle of its number and how big that is. */
export function lensTens(at0: Point, rl: number, t: Laid, deg: number) {
  const [c, R] = rimIn(at0, rl, t, deg)
  return tenOf(deg).map((d) => ({
    d,
    ...lensNumber(at0, rl, go(c, t.turn + d, R), t.turn + d, d),
  }))
}
/** SR-20: the ten degrees round where the side points, large, as they lie on the rim. */
export function lens(at0: Point, rl: number, t: Laid, deg: number, id: string): string {
  const ten = Math.min(170, Math.floor(deg / 10) * 10)
  const [c, R] = rimIn(at0, rl, t, deg)
  let ticks = ''
  let five = ''
  let tens = ''
  for (let d = Math.max(0, ten - 4); d <= Math.min(180, ten + 14); d++) {
    const long = d % 10 === 0 ? 0.52 : d % 5 === 0 ? 0.42 : 0.24
    const line = `M${pt(go(c, t.turn + d, R))}L${pt(go(c, t.turn + d, R - rl * long))}`
    if (d % 10 === 0) tens += line
    else if (d % 5 === 0) five += line
    else ticks += line
  }
  const names = lensTens(at0, rl, t, deg)
    .map((q) => word(q.x, q.y + q.size * 0.355, q.size, String(q.d)))
    .join('')
  const [a, b] = [go(c, t.turn + deg, R - rl * 1.4), go(c, t.turn + deg, R + rl * 0.06)]
  return (
    oval(at0.x + 2, at0.y + 5, rl + 2, rl + 2, { fill: 'rgba(30,50,80,.25)', w: 0 }) +
    `<clipPath id="${id}"><circle cx="${n(at0.x)}" cy="${n(at0.y)}" r="${n(rl)}"/></clipPath>` +
    `<g clip-path="url(#${id})">` +
    oval(at0.x, at0.y, rl, rl, { fill: '#eaf6ff', w: 0 }) +
    oval(c.x, c.y, R, R, { fill: '#fff', w: 4 }) +
    path(ticks, { w: 2.4 }) +
    path(five, { w: 3.6 }) +
    path(tens, { w: 5 }) +
    path(`M${pt(a)}L${pt(b)}`, { ink: '#fff', w: 6.4 }) +
    path(`M${pt(a)}L${pt(b)}`, { ink: RED, w: 3.2 }) +
    names +
    '</g>' +
    oval(at0.x, at0.y, rl, rl, { ink: '#15466b', w: 8 }) +
    oval(at0.x, at0.y, rl, rl, { ink: '#62b6f0', w: 4 })
  )
}
/** The two lines that join the glass to the blue frame on the rim. */
export function beams(at0: Point, rl: number, t: Laid, r: number, deg: number): string {
  const ten = Math.min(170, Math.floor(deg / 10) * 10)
  const f = go(t, t.turn + ten + 5, r - 4)
  const d = Math.hypot(at0.x - f.x, at0.y - f.y)
  const a = (Math.atan2(at0.y - f.y, at0.x - f.x) * 180) / Math.PI
  const by = Math.min(70, (Math.acos(Math.min(1, rl / Math.max(d, rl + 1))) * 180) / Math.PI)
  const on = (s: number): Point => go(at0, -(a + 180 + s * by), rl)
  const p = [go(t, t.turn + ten, r + 2), go(t, t.turn + ten + 10, r + 2)] as const
  const [u, v] = [on(1), on(-1)]
  const plain = offLine(u, p[0], v) + offLine(v, p[1], u) > 0 && !crosses(p[0], u, p[1], v)
  const [x, y] = plain ? [u, v] : [v, u]
  return (
    path(`M${pt(p[0])}L${pt(x)}L${pt(y)}L${pt(p[1])}Z`, { fill: 'rgba(98,182,240,.24)', w: 0 }) +
    path(`M${pt(p[0])}L${pt(x)}M${pt(p[1])}L${pt(y)}`, { ink: BLUE, w: 2.6 })
  )
}
const crosses = (a: Point, b: Point, c: Point, d: Point): boolean => {
  const side = (p: Point, q: Point, r: Point): number =>
    Math.sign((q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x))
  return side(a, b, c) !== side(a, b, d) && side(c, d, a) !== side(c, d, b)
}
/** The lowest of the ten degrees the lens shows. */
export const tenOf = (deg: number): readonly [number, number] => {
  const ten = Math.min(170, Math.floor(deg / 10) * 10)
  return [ten, ten + 10]
}
