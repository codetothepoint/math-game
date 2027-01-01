// Radhanath's field and the strings on it (specs/stalls/w04-surveyors-tent.md SV-01, SV-02, SV-04).
import { box, INK, path } from '../../town-games/draw.ts'
import type { Point } from '../../town-games/stage.ts'
import type { Rect } from '../shop/kind.ts'
import { along, apart, cross, hits, OUT, type Spot } from './lay.ts'
import { n, STRING, STRING_DARK } from './pen.ts'
import type { Plan } from './plan.ts'

export const GRIP = 19
/** How far inside the field's edge a string ends, so that wherever two of them cross there is room to dig. */
export const INSET = 8
/** The grass: two tones in bands, with tufts and daisies, and pegs at its corners. */
export function grass({ x, y, w, h }: Rect, clear: readonly Spot[], near: number): string {
  let bands = ''
  for (let i = 0; i * 54 < w; i += 2)
    bands += `M${n(x + i * 54)} ${n(y)}h${n(Math.min(54, w - i * 54))}v${n(h)}h${n(-Math.min(54, w - i * 54))}Z`
  let tufts = ''
  let flowers = ''
  const many = Math.round((w * h) / 9000)
  for (let i = 0; i < many; i++) {
    const p = {
      x: x + 14 + ((i * 0.618034 + 0.13) % 1) * (w - 28),
      y: y + 20 + ((i * 0.754878 + 0.31) % 1) * (h - 34),
    }
    if (clear.some((c) => apart(c, p) < near)) continue
    if (i % 6 === 2)
      flowers +=
        [0, 72, 144, 216, 288]
          .map((a) => {
            const q = along(p, a, 3.4)
            return `<circle cx="${n(q.x)}" cy="${n(q.y)}" r="2.5" fill="#fffdf6"/>`
          })
          .join('') + `<circle cx="${n(p.x)}" cy="${n(p.y)}" r="2.1" fill="#ffc93c"/>`
    else
      tufts += `M${n(p.x)} ${n(p.y)}l-3.4 -7M${n(p.x)} ${n(p.y)}v-9.4M${n(p.x)} ${n(p.y)}l3.6 -6.4`
  }
  return (
    box(x, y, w, h, 14, { fill: '#c9eda0', w: 0 }) +
    `<clipPath id="svf"><rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" rx="14"/></clipPath>` +
    `<g clip-path="url(#svf)">${path(bands, { fill: '#c0e694', w: 0 })}${path(tufts, { ink: '#97c968', w: 2.2 })}${flowers}</g>` +
    box(x, y, w, h, 14, { ink: '#4f8a35', w: 4 })
  )
}

/** How far it is from a place to the field's edge, that way. */
export function toEdge(p: Spot, deg: number, f: Rect, inset = 0): number {
  const u = along({ x: 0, y: 0 }, deg, 1)
  const room = (at: number, step: number, lo: number, hi: number): number =>
    Math.abs(step) < 1e-6 ? Infinity : (step > 0 ? hi - at : lo - at) / step
  return Math.max(
    0,
    Math.min(
      room(p.x, u.x, f.x + inset, f.x + f.w - inset),
      room(p.y, u.y, f.y + inset, f.y + f.h - inset),
    ),
  )
}
/** How far a string runs: almost to the field's edge, or to the barn's wall. */
export function reach(
  p: Plan,
  i: number,
  deg: number,
): { readonly far: number; readonly barn: boolean } {
  const from = p.marks[i] ?? { x: 0, y: 0 }
  const edge = toEdge(from, deg, p.field, INSET)
  const { barn: b } = p
  const stop = b ? hits(from, deg, { x: b.x + b.w / 2, y: b.y + b.h / 2 }, [b.w, b.h]) : null
  return stop !== null && stop < edge ? { far: stop, barn: true } : { far: edge, barn: false }
}

/** Where a string's handle is when nobody holds it: past the compass, and off everything else. */
export function gripAt(p: Plan, i: number, deg: number, others: readonly Spot[]): number {
  const from = p.marks[i] ?? { x: 0, y: 0 }
  const { far, barn } = reach(p, i, deg)
  const most = Math.min(barn ? far - GRIP - 8 : far, toEdge(from, deg, p.field, GRIP + 5))
  const first = p.r + OUT + GRIP + 7
  const free = (d: number, ring: boolean, close = 0): number => {
    const at = along(from, deg, d)
    return Math.min(
      ...p.marks.map((m, j) =>
        j === i ? 99 : apart(m, at) - (ring ? p.r + OUT + 2 : p.mark + 8 - close) - GRIP,
      ),
      ...others.map((o) => apart(o, at) - GRIP * 2 - 4 + close),
      ...p.chests.map((o) => apart({ x: o.x, y: o.y - 4 }, at) - GRIP - p.chest * 0.6),
      p.barn ? beside(p.barn, at) - GRIP - 8 + close : 99,
    )
  }
  // Off every place where a compass can lie, if there is such a place, and else off all that is there now.
  for (const ring of [true, false])
    for (let d = first; d <= most; d += 6) if (free(d, ring) >= 0) return d
  // Then right up against the next thing, and only then nearer than the compass reaches.
  for (let d = first - 4; d <= most; d += 4) if (free(d, false, 8) >= 0) return d
  for (let d = first - 6; d > p.mark + GRIP + 4; d -= 6)
    if (d <= most && free(d, false) >= 0) return d
  // Where nothing is free, as far from everything as it goes.
  let best = Math.max(p.mark + GRIP + 2, Math.min(first, most))
  for (let d = p.mark + GRIP + 2; d <= most; d += 4)
    if (free(d, false) > free(best, false) + 0.5) best = d
  return best
}
export const beside = (b: Rect, a: Point): number =>
  Math.hypot(Math.max(b.x - a.x, 0, a.x - b.x - b.w), Math.max(b.y - a.y, 0, a.y - b.y - b.h))
/** How far a place is from the line between two others. */
function offLine(a: Spot, b: Spot, p: Spot): number {
  const [x, y] = [b.x - a.x, b.y - a.y]
  const t = ((p.x - a.x) * x + (p.y - a.y) * y) / (x * x + y * y || 1)
  const k = Math.max(0, Math.min(1, t))
  return Math.hypot(p.x - a.x - x * k, p.y - a.y - y * k)
}
/** SV-02: the way a string lies before it is pulled: where its handle has most room. `taken`: where the other handles are. */
export function slack(p: Plan, i: number, taken: readonly Spot[] = []): number {
  const from = p.marks[i] ?? { x: 0, y: 0 }
  const need = p.r + OUT + GRIP * 2 + 12
  const ways = [0, 180, 90, 270, 45, 315, 135, 225, 20, 340, 160, 200, 70, 290, 110, 250]
  const room = (d: number): number => {
    const at = along(from, d, need - GRIP - 5)
    const clear = Math.min(
      ...p.marks.map((m, j) => (j === i ? 99 : apart(m, at) - p.r - OUT - GRIP - 3)),
      ...taken.map((o) => apart(o, at) - GRIP * 2 - 8),
      ...p.chests.map((o) => apart({ x: o.x, y: o.y - 4 }, at) - GRIP - p.chest * 0.8),
      ...p.laid.map(([a, b]) => offLine(a, b, at) - GRIP - 6),
      p.barn ? beside(p.barn, at) - GRIP - 8 : 99,
      p.mole.shown ? apart({ x: p.mole.x, y: p.mole.y - 30 }, at) - GRIP - 40 : 99,
    )
    return Math.min(toEdge(from, d, p.field) - need, clear, 12)
  }
  return ways.reduce((a, b) => (room(b) > room(a) + 0.5 ? b : a))
}

export const string = (a: Spot, deg: number, far: number, i: number): string => {
  const e = along(a, deg, far)
  const d = `M${n(a.x)} ${n(a.y)}L${n(e.x)} ${n(e.y)}`
  return path(d, { ink: STRING_DARK[i] ?? INK, w: 7 }) + path(d, { ink: STRING[i] ?? INK, w: 3.6 })
}
/** SV-02: a string that is laid already is thin, and no finger takes it. */
export const laid = (a: Spot, deg: number, far: number, i: number): string => {
  const e = along(a, deg, far)
  const d = `M${n(a.x)} ${n(a.y)}L${n(e.x)} ${n(e.y)}`
  return (
    path(d, { ink: STRING_DARK[i] ?? INK, w: 4.2 }) + path(d, { ink: STRING[i] ?? INK, w: 1.8 })
  )
}
/** The peg that it is tied to at the chest. */
export const peg = (x: number, y: number): string =>
  path(`M${n(x - 4)} ${n(y - 9)}h8l-1.4 15l-2.6 5l-2.6 -5Z`, {
    fill: '#d9a05f',
    ink: '#4c2a10',
    w: 2.4,
  }) + path(`M${n(x - 4.6)} ${n(y - 2)}h9.2`, { ink: '#4c2a10', w: 2.6 })
/** A row of dots from one place to another: a direction that was told, and no string (SV-18, SV-19). */
export const dots = (a: Spot, b: Spot, ink: string): string => {
  const line = `M${n(a.x)} ${n(a.y)}L${n(b.x)} ${n(b.y)}`
  return (
    path(line, { ink: '#fffdf4', w: 8, more: 'stroke-dasharray="2 13"' }) +
    path(line, { ink, w: 5, more: 'stroke-dasharray="2 13"' })
  )
}
/** The mole's own. */
export const MOLE = '#6b4524'
/** The round handle that a finger takes, its middle at 0, 0, for a string that runs that way: it says it can be turned. */
export const handle = (i: number, held = false, deg = 0): string =>
  `<circle cy="3" r="${String(GRIP)}" fill="#2b2230" fill-opacity=".22"/>` +
  `<circle r="${String(GRIP)}" fill="${STRING[i] ?? ''}" stroke="${INK}" stroke-width="${held ? '4.4' : '3.4'}"/>` +
  `<path d="M${String(-GRIP + 5)} -5A${String(GRIP - 5)} ${String(GRIP - 5)} 0 0 1 -5 ${String(-GRIP + 5)}" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="3" stroke-linecap="round"/>` +
  `<g transform="rotate(${n(deg)})">${path('M-5.5 -6L-12 0L-5.5 6ZM5.5 -6L12 0L5.5 6Z', { fill: '#fff', ink: '#fff', w: 2.4 })}${path('M0 -6V6', { ink: '#fff', w: 3.2 })}</g>`

export interface Crossing {
  readonly at: Spot
  readonly pair: readonly [number, number]
}
/** SV-04: wherever two strings that have been pulled cross in the field, before a wall stops either. */
export function crossings(p: Plan, at: readonly (number | null)[]): readonly Crossing[] {
  const out: Crossing[] = []
  at.forEach((a, i) => {
    at.forEach((b, j) => {
      const [from, to] = [p.marks[i], p.marks[j]]
      if (j <= i || a === null || b === null || !from || !to) return
      const x = cross(from, a, to, b)
      if (!x || x[0] < p.mark + 6 || x[1] < p.mark + 6) return
      if (x[0] > reach(p, i, a).far + 0.5 || x[1] > reach(p, j, b).far + 0.5) return
      const spot = along(from, a, x[0])
      if (!out.some((o) => apart(o.at, spot) < 4)) out.push({ at: spot, pair: [i, j] })
    })
  })
  return out
}
export const glow = (x: number, y: number, beat: number, wide = 15): string => {
  const r = wide + beat * 1.3
  return (
    `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r)}" fill="none" stroke="#fffdf4" stroke-width="9"/>` +
    `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r)}" fill="none" stroke="#d8412c" stroke-width="4.4"/>`
  )
}
