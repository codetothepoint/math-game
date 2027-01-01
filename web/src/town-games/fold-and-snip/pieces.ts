// What Fold and snip is drawn with (specs/games/w04-compass-point.md CO-301 to CO-305): Margherita's table, paper that is folded, snipped
// and opened, and what she draws on a picture once it is right.
import { box as rect, INK, oval, path } from '../draw.ts'
import { lawn, n } from '../fair.ts'
import { awning, fill } from '../scene.ts'
import type { View } from '../stage.ts'
import { ALL, type Crease, CREASES, type Fold, key, N, over, type P2, partly } from './paper.ts'

const LINE = '#7a3f5c'
/** A color so much darker, or lighter where `by` is less than nothing. */
export function shade(c: string, by: number): string {
  const to = by > 0 ? [70, 35, 60] : [255, 255, 255]
  const t = Math.abs(by)
  return `#${[1, 3, 5].map((i, k) => Math.round(parseInt(c.slice(i, i + 2), 16) * (1 - t) + (to[k] ?? 0) * t).toString(16).padStart(2, '0')).join('')}` // prettier-ignore
}

interface Room {
  readonly x: number
  readonly y: number
  readonly w: number
  readonly h: number
}
/** Her table on the green, under its parasol: its far edge at `y`. No scrap of paper lies where something stands (`keep`). */
export function table(v: View, y: number, keep: readonly Room[]): string {
  const [x, w] = [v.left - 10, v.right - v.left + 20]
  const many = Math.ceil((v.bottom - y) / 64) + 1
  const boards = Array.from({ length: many }, (_, i) => path(`M${n(x)} ${n(y + 30 + i * 64)}h${n(w)}`, { ink: '#dba668', w: 4 })).join('') // prettier-ignore
  const grain = Array.from({ length: 24 }, (_, i) => {
    const [gx, gy] = [x + ((i * 0.618) % 1) * w, y + 44 + ((i * 0.7548) % 1) * (v.bottom - y)]
    return path(`M${n(gx)} ${n(gy)}q${n(18 + (i % 3) * 9)} ${n(i % 2 ? 5 : -5)} ${n(44 + (i % 3) * 16)} 0`, { ink: '#e0b077', w: 3.5 }) // prettier-ignore
  }).join('')
  const scraps = Array.from({ length: 16 }, (_, i) => {
    const [sx, sy] = [x + ((i * 0.5698 + 0.07) % 1) * w, y + 40 + ((i * 0.7321) % 1) * (v.bottom - y - 50)] // prettier-ignore
    if (keep.some((q) => sx > q.x - 14 && sx < q.x + q.w + 14 && sy > q.y - 14 && sy < q.y + q.h + 18)) return '' // prettier-ignore
    const c = ['#f6c3d2', '#bfe0f5', '#fbe3a2', '#c3e6bd', '#dccbee'][i % 5] ?? ''
    return `<g transform="translate(${n(sx)} ${n(sy)}) rotate(${n(i * 47)})">${i % 3 ? rect(-7, -7, 14, 14, 2, { fill: c, w: 0 }) : path('M-8 7L0 -8L9 6Z', { fill: c, w: 0 })}</g>` // prettier-ignore
  }).join('')
  return (
    lawn(v, v.top - 10) +
    fill(v, '#eec48c', y) +
    boards +
    grain +
    scraps +
    rect(x, y - 7, w, 14, 0, { fill: '#c98d4c', w: 0 }) +
    rect(x, y - 7, w, 5, 0, { fill: '#f5d6a4', w: 0 }) +
    awning(v, Math.min(y - 30, v.top + 26), '#f5a8bd')
  )
}

/** The outline of some squares, each k wide, as one path: an edge wherever a square has none beside it. */
export function outline(squares: ReadonlySet<string>, k: number, r = k * 0.1): string {
  const has = (x: number, y: number): boolean => squares.has(`${String(x)}${String(y)}`) && x >= 0 && y >= 0 && x < N && y < N // prettier-ignore
  // every edge goes round with its square on the right
  const edges = new Map<string, P2[]>()
  const add = (a: P2, b: P2): void => void edges.set(a.join(), [...(edges.get(a.join()) ?? []), b])
  for (const [x, y] of ALL) {
    if (!has(x, y)) continue
    if (!has(x, y - 1)) add([x, y], [x + 1, y])
    if (!has(x + 1, y)) add([x + 1, y], [x + 1, y + 1])
    if (!has(x, y + 1)) add([x + 1, y + 1], [x, y + 1])
    if (!has(x - 1, y)) add([x, y + 1], [x, y])
  }
  let d = ''
  while (edges.size) {
    const [start] = edges.keys()
    const first = (start ?? '').split(',').map(Number) as unknown as P2
    const loop: P2[] = [first]
    let [at, came]: [P2, P2] = [first, [0, 0]]
    for (;;) {
      const out = edges.get(at.join()) ?? []
      // where two squares meet at a corner, each keeps to itself
      const i = Math.max(0, out.findIndex(([x, y]) => out.length > 1 && (x - at[0]) * -came[1] + (y - at[1]) * came[0] < 0)) // prettier-ignore
      const to = out[i]
      if (!to) break
      if (out.length > 1)
        edges.set(at.join(), out.filter((_, j) => j !== i)) // prettier-ignore
      else edges.delete(at.join())
      came = [to[0] - at[0], to[1] - at[1]]
      at = to
      if (at[0] === first[0] && at[1] === first[1]) break
      loop.push(at)
    }
    const turns = loop.filter((p, i) => {
      const [a, b] = [loop[(i + loop.length - 1) % loop.length] as P2, loop[(i + 1) % loop.length] as P2] // prettier-ignore
      return (b[0] - p[0]) * (p[1] - a[1]) !== (b[1] - p[1]) * (p[0] - a[0])
    })
    turns.forEach((p, i) => {
      const [a, b] = [turns[(i + turns.length - 1) % turns.length] as P2, turns[(i + 1) % turns.length] as P2] // prettier-ignore
      const near = (q: P2): string => {
        const l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1
        return `${n(p[0] * k + ((q[0] - p[0]) / l) * r)} ${n(p[1] * k + ((q[1] - p[1]) / l) * r)}`
      }
      d += `${i ? 'L' : 'M'}${near(a)}Q${n(p[0] * k)} ${n(p[1] * k)} ${near(b)}`
    })
    d += 'Z'
  }
  return d
}

const CORNERS = (creases: readonly Crease[]): readonly P2[] => {
  const [w, h] = [creases.includes('side') ? N / 2 : N, creases.includes('low') ? N / 2 : N]
  return creases.includes('across') ? [[0, 0], [w, 0], [w, h]] : [[0, 0], [w, 0], [w, h], [0, h]] // prettier-ignore
}
/** The shape of the paper after some creases, each square k wide. */
export const shapeOf = (creases: readonly Crease[], k: number): string =>
  `M${CORNERS(creases)
    .map(([x, y]) => `${n(x * k)} ${n(y * k)}`)
    .join('L')}Z`
/** The edges where the paper is folded, but for what is snipped out of them. */
export function creaseOf(creases: readonly Crease[], cut: ReadonlySet<string>, k: number): string {
  const [w, h] = [creases.includes('side') ? N / 2 : N, creases.includes('low') ? N / 2 : N]
  const slant = creases.includes('across')
  const part = (x: number, y: number, d: string): string => (cut.has(key([x, y])) ? '' : d)
  const each = (many: number, f: (i: number) => string): string => Array.from({ length: many }, (_, i) => f(i)).join('') // prettier-ignore
  return creases
    .map((c) =>
      c === 'side'
        ? each(h, (i) => part(w - 1, i, `M${n(w * k)} ${n(i * k)}v${n(k)}`))
        : c === 'low'
          ? slant
            ? ''
            : each(w, (i) => part(i, h - 1, `M${n(i * k)} ${n(h * k)}h${n(k)}`))
          : each(w, (i) => part(i, i, `M${n(i * k)} ${n(i * k)}l${n(k)} ${n(k)}`)),
    )
    .join('')
}

/** Where it has been folded, on the paper lying open, but for its holes. */
export const creasesOn = (f: Fold, cut: ReadonlySet<string>, k: number): string => {
  const has = CREASES[f]
  return ALL.filter((p) => !cut.has(key(p)))
    .map(([x, y]) => {
      const [a, b] = [x * k, y * k]
      return (
        (has.includes('side') && x === N / 2 ? `M${n(a)} ${n(b)}v${n(k)}` : '') +
        (has.includes('low') && y === N / 2 ? `M${n(a)} ${n(b)}h${n(k)}` : '') +
        (has.includes('across') && x === y ? `M${n(a)} ${n(b)}l${n(k)} ${n(k)}` : '') +
        (f === 'thrice' && x === N - 1 - y ? `M${n(a + k)} ${n(b)}l${n(-k)} ${n(k)}` : '')
      )
    })
    .join('')
}

let clips = 0
interface Look {
  readonly colour: string
  /** The squares on it, for snipping: how strong. */
  readonly grid?: boolean
  readonly ink?: number
}
/** A piece of paper, as it is after some creases, with what is cut out of it left out. */
function piece(
  creases: readonly Crease[],
  cut: ReadonlySet<string>,
  k: number,
  { colour, grid = false, ink = 4.5 }: Look,
): string {
  // prettier-ignore
  const on = new Set(ALL.filter((p) => key(creases.reduce((q, c) => over(c, q), p)) === key(p) && !cut.has(key(p))).map(key)) // prettier-ignore
  const id = `fold${String(clips++ % 400)}`
  const d = outline(on, k)
  const lines = grid
    ? [...on].map((s) => {
        const [x, y] = [Number(s[0]) * k, Number(s[1]) * k]
        return rect(x + 3.5, y + 3.5, k - 7, k - 7, k * 0.14, { ink: shade(colour, 0.16), w: 2.5 })
      })
    : []
  const slant = creases.includes('across')
  return (
    (slant ? `<clipPath id="${id}"><path d="${shapeOf(creases, k)}"/></clipPath><g clip-path="url(#${id})">` : '<g>') + // prettier-ignore
    path(d, { fill: colour, ink: LINE, w: ink }) +
    lines.join('') +
    '</g>'
  )
}
/** How a flap lies that turns over its crease: `t` from 0, folded over, to 1, flat beside it. */
function flap(c: Crease, t: number, k: number): string {
  const turn = Math.cos(t * Math.PI)
  const lift = 1 + 0.1 * Math.sin(t * Math.PI)
  const mid = (N / 2) * k
  if (c === 'side') return `matrix(${turn.toFixed(4)} 0 0 ${lift.toFixed(4)} ${n(mid * (1 - turn))} ${n(mid * (1 - lift))})` // prettier-ignore
  if (c === 'low') return `matrix(${lift.toFixed(4)} 0 0 ${turn.toFixed(4)} ${n(mid * (1 - lift))} ${n(mid * (1 - turn))})` // prettier-ignore
  // over the slant y = x
  const [a, b] = [(1 + turn) / 2, (1 - turn) / 2]
  return `matrix(${a.toFixed(4)} ${b.toFixed(4)} ${b.toFixed(4)} ${a.toFixed(4)} 0 0)`
}

/**
 * The paper on the table, its corner at 0, 0, each square k wide. `t`: how far it is opened, in creases: 0 is folded all up, and every
 * whole number has one crease more undone.
 */
export function paper(
  fold: Fold,
  cut: readonly string[],
  t: number,
  k: number,
  colour: string,
  grid = false,
): string {
  // prettier-ignore
  const creases = CREASES[fold]
  const done = Math.min(creases.length, Math.floor(t + 1e-6))
  const part = t - done
  const left = creases.slice(0, creases.length - done)
  const now = partly(fold, cut, done)
  const c = left.at(-1)
  const deep = Math.min(4, 2 ** left.length / 2)
  // the layers under it show a little at its edges
  const under = left.length
    ? Array.from({ length: deep }, (_, i) => {
        const o = (deep - i) * 3.2
        return `<g transform="translate(${n(-o)} ${n(o)})">${piece(left, now, k, { colour: shade(colour, 0.14 + 0.05 * i), ink: 3.5 })}</g>` // prettier-ignore
      }).join('')
    : ''
  const shadow = `<g transform="translate(5 12)" opacity="0.28">${piece(left, now, k, { colour: '#5a3214', ink: 0 })}</g>`
  const top = piece(left, now, k, { colour, grid: grid && part < 0.01 })
  const moving =
    c && part > 0.01
      ? `<g transform="${flap(c, part, k)}">${piece(left, now, k, { colour: part < 0.5 ? shade(shade(colour, -0.4), 0.3 * Math.sin(part * Math.PI)) : shade(colour, 0.3 * Math.sin(part * Math.PI)) })}</g>` // prettier-ignore
      : ''
  return shadow + (part > 0.01 ? '' : under) + top + moving
}
/** The paper opened out flat. */
export const flat = (cut: ReadonlySet<string>, k: number, colour: string, creases = ''): string =>
  `<g transform="translate(${n(k * 0.08)} ${n(k * 0.16)})" opacity="0.28">${path(outline(new Set(ALL.map(key).filter((s) => !cut.has(s))), k), { fill: '#5a3214', w: 0 })}</g>` + // prettier-ignore
  piece([], cut, k, { colour, ink: Math.max(3, k * 0.085) }) +
  creases

/** A small picture of a fold: paper with its creases, and an arrow for the way it goes over. least: how big a number on it has to be. */
export function foldIcon(f: Fold, colour: string, least = 0): string {
  const size = Math.max(19, least)
  const [side, low, across] = (['side', 'low', 'across'] as const).map((c) =>
    CREASES[f].includes(c),
  )
  const crease = (d: string): string => `<path d="${d}" fill="none" stroke="#2f6fb5" stroke-width="4" stroke-linecap="round" stroke-dasharray="6 7"/>` // prettier-ignore
  const arrow = (d: string, tip: string): string => path(d, { w: 9 }) + path(tip, { w: 9 }) + path(d, { ink: '#ffffff', w: 4 }) + path(tip, { ink: '#ffffff', w: 4 }) // prettier-ignore
  const both = f === 'twice' || f === 'thrice'
  return (
    rect(-26, -26, 52, 52, 3, { fill: colour, ink: LINE, w: 4 }) +
    path(
      f === 'book'
        ? 'M-24 -24H0V24H-24Z'
        : f === 'up'
          ? 'M-24 -24H24V0H-24Z'
          : f === 'corner'
            ? 'M-24 -24H24V24Z'
            : f === 'twice'
              ? 'M-24 -24H0V0H-24Z'
              : 'M-24 -24H0V0Z',
      { fill: shade(colour, 0.22), w: 0 },
    ) +
    (side ? crease('M0 -25V25') : '') +
    (low ? crease('M-25 0H25') : '') +
    (across ? crease(both ? 'M-25 -25L0 0' : 'M-25 -25L25 25') : '') +
    (f === 'book'
      ? arrow('M17 4Q0 -18 -15 2', 'M-16 -8L-15 2L-5 1')
      : f === 'up'
        ? arrow('M-4 17Q18 0 -2 -15', 'M8 -16L-2 -15L-1 -5')
        : f === 'corner'
          ? arrow('M-12 14Q-12 -10 12 -12', 'M4 -18L12 -12L6 -4')
          : '') +
    (both
      ? oval(12, 12, size * 0.69, size * 0.69, { fill: '#fffdf6', w: 3.5 }) +
        `<text x="12" y="${n(12 + size * 0.34)}" font-size="${n(size)}" text-anchor="middle" fill="${INK}">${f === 'twice' ? '2' : '3'}</text>`
      : '')
  )
}

/** Scissors, their blades' tips at 0, 0, pointing up to the left. `open`: how far apart, 0 to 1. */
export const scissors = (open = 1): string =>
  [-1, 1]
    .map(
      (s) =>
      `<g transform="translate(24 24) rotate(${n(s * open * 15)}) translate(-24 -24)">${
        path(s < 0 ? 'M0 0L29 20L23 28Z' : 'M0 0L20 29L28 23Z', { fill: '#dfe7ee', w: 4 }) +
        path(s < 0 ? 'M26 24Q34 40 42 44' : 'M24 26Q40 34 44 42', { w: 10 }) +
        path(s < 0 ? 'M26 24Q34 40 42 44' : 'M24 26Q40 34 44 42', { ink: '#e4573d', w: 4.5 }) +
        oval(s < 0 ? 46 : 54, s < 0 ? 54 : 46, 10, 10, { w: 11 }) +
        oval(s < 0 ? 46 : 54, s < 0 ? 54 : 46, 10, 10, { ink: '#e4573d', w: 5 })
      }</g>`, // prettier-ignore
    )
    .join('') + oval(24, 24, 3.4, 3.4, { fill: '#fbc231', w: 3 })

const P = '#6b3550'
const pen = (d: string, w = 1.7): string => path(d, { ink: P, w })
const dot = (x: number, y: number, r = 2, c = P): string => oval(x, y, r, r, { fill: c, w: 0 })
const blush = (y: number, x = 15): string => oval(x, y, 4.5, 2.8, { fill: 'rgba(240,90,110,.45)', w: 0 }) + oval(80 - x, y, 4.5, 2.8, { fill: 'rgba(240,90,110,.45)', w: 0 }) // prettier-ignore
const spark = (x: number, y: number, r = 5, c = '#fff'): string => path(`M${n(x)} ${n(y - r)}Q${n(x)} ${n(y)} ${n(x + r)} ${n(y)}Q${n(x)} ${n(y)} ${n(x)} ${n(y + r)}Q${n(x)} ${n(y)} ${n(x - r)} ${n(y)}Q${n(x)} ${n(y)} ${n(x)} ${n(y - r)}Z`, { fill: c, ink: P, w: 1.2 }) // prettier-ignore
/** What she draws on each picture when it is right, over paper 80 by 80 (CO-303). */
export const DRAWN: Readonly<Record<string, string>> = {
  Face: blush(46, 13) + pen('M18 14q7 -5 14 -1M48 13q7 -4 14 1'),
  Arrow: pen('M58 54l8 8M64 48l7 7M52 60l7 7', 2.4),
  Snowflake: spark(12, 12) + spark(68, 12, 4) + spark(12, 68, 4) + spark(68, 68),
  Cat: pen('M21 52L4 49M21 57L4 60M59 52L76 49M59 57L76 60') + blush(43, 13) + path('M5 5L12 12L5 13ZM75 5L68 12L75 13Z', { fill: '#f5a3bb', w: 0 }) + pen('M34 64q6 6 6 0q0 6 6 0'), // prettier-ignore
  Butterfly: path('M40 19Q46 40 40 61Q34 40 40 19Z', { fill: P, w: 0 }) + pen('M39 20Q36 8 28 3M41 20Q44 8 52 3', 2) + dot(28, 3) + dot(52, 3) + pen('M8 8q6 2 6 8M72 8q-6 2 -6 8M8 72q6 -2 6 -8M72 72q-6 -2 -6 -8'), // prettier-ignore
  House: pen('M10 38h10M60 38h10M15 41v9M65 41v9') + dot(46, 70, 1.6) + pen('M61 18q-4 -4 1 -7t0 -7', 2.2) + pen('M24 28h32M30 20h20', 1.4), // prettier-ignore
  Clover: pen('M16 16Q22 24 27 27M64 16Q58 24 53 27M16 64Q22 56 27 53M64 64Q58 56 53 53', 2) + pen('M40 52q-4 14 3 26', 3), // prettier-ignore
  Fish: pen('M33 24q6 6 0 12M33 44q6 6 0 12M43 24q6 6 0 12M43 44q6 6 0 12M26 34q5 6 0 12') + pen('M62 12l8 5M62 68l8 -5') + oval(13, 5, 3.2, 3.2, { ink: '#2f7ba0', w: 1.6 }) + oval(4, 13, 2.4, 2.4, { ink: '#2f7ba0', w: 1.6 }), // prettier-ignore
  Star: dot(34, 37, 2.4) + dot(46, 37, 2.4) + pen('M34 43q6 6 12 0', 2) + blush(43, 28) + spark(10, 14, 5, '#fff3b0') + spark(70, 66, 5, '#fff3b0'), // prettier-ignore
  Ghost: blush(46, 15) + pen('M20 24q5 -4 9 0M51 24q5 -4 9 0'),
  Crab: pen('M30 58q10 8 20 0', 2) + blush(54, 15) + pen('M10 2v12M70 2v12M14 32q26 -6 52 0'),
  'Bow tie': rect(31, 30, 18, 20, 4, { fill: '#e0a938', ink: P, w: 2 }) + pen('M28 34Q16 30 6 22M28 46Q16 50 6 58M52 34Q64 30 74 22M52 46Q64 50 74 58'), // prettier-ignore
  Heart: path('M14 22Q15 14 24 14', { ink: '#ffffff', w: 4 }) + dot(13, 30, 2.4, '#ffffff') + dot(31, 31, 2.2) + dot(49, 31, 2.2) + pen('M34 37q6 6 12 0', 2) + blush(37, 25), // prettier-ignore
  Rabbit: pen('M28 58L8 54M28 62L8 66M52 58L72 54M52 62L72 66') + path('M15 4v14M65 4v14', { ink: '#f5a3bb', w: 4.5 }) + blush(47, 14) + path('M36 62h8v7h-8Z', { fill: '#fff', ink: P, w: 1.5 }) + pen('M40 62v7', 1.2), // prettier-ignore
  Leaf: pen('M6 6Q40 38 79 79', 2.4) + pen('M20 20l14 -5M20 20l-4 13M58 58l4 -14M58 58l-13 5'),
  Flower: dot(40, 40, 7, '#fbc231') + pen('M40 4v18M40 58v18M4 40h18M58 40h18'),
  Owl: oval(20, 30, 6.5, 6.5, { fill: '#ffe27a', ink: P, w: 2 }) + oval(60, 30, 6.5, 6.5, { fill: '#ffe27a', ink: P, w: 2 }) + dot(21, 30, 3) + dot(59, 30, 3) + pen('M6 52q4 5 8 0M14 58q4 5 8 0M66 52q4 5 8 0M58 58q4 5 8 0M6 62q4 5 8 0M66 62q4 5 8 0'), // prettier-ignore
  Rocket: path('M19 31Q6 34 1 40Q6 46 19 49Q15 40 19 31Z', { fill: '#fbc231', ink: P, w: 2 }) + path('M17 36Q10 38 7 40Q10 42 17 44Q15.500 40 17 36Z', { fill: '#f0785a', w: 0 }) + pen('M38 12V68M25 4V76'), // prettier-ignore
  Crown: dot(15, 55, 4.2, '#e4573d') + oval(40, 55, 8, 4.2, { fill: '#4f97de', w: 0 }) + dot(65, 55, 4.2, '#e4573d') + pen('M2 42H78M2 68H78') + spark(40, 6, 5, '#fff3b0') + spark(5, 4, 4, '#fff3b0') + spark(75, 4, 4, '#fff3b0'), // prettier-ignore
  'T-shirt': pen('M30 2q10 14 20 0', 2) + pen('M2 25H19M61 25H78') + path('M40 32v26M33 38h14M28 48q3 11 12 11q9 0 12 -11', { ink: '#ffffff', w: 3.5 }) + oval(40, 29, 3.5, 3.5, { ink: '#ffffff', w: 2.6 }), // prettier-ignore
  Turtle: dot(36, 5, 1.8) + dot(44, 5, 1.8) + pen('M30 20L30 60M50 20V60M12 30H68M12 50H68M30 20q10 -6 20 0') + pen('M34 12q6 3 12 0', 1.3), // prettier-ignore
  'Ice star':
    spark(40, 40, 8) + spark(5, 40, 4) + spark(75, 40, 4) + spark(40, 5, 4) + spark(40, 75, 4),
  Robot: pen('M40 20V9', 2.4) + dot(40, 6, 4, '#e4573d') + pen('M4.500 31v12M75.500 31v12', 2.6) + dot(8, 62, 1.6) + dot(72, 62, 1.6) + pen('M26 22h28', 1.5), // prettier-ignore
  Frog:
    blush(42, 10) +
    pen('M36 36v3M44 36v3', 2) +
    pen('M14 8q5 -5 10 -2M66 8q-5 -5 -10 -2') +
    pen('M22 66q18 8 36 0', 1.5),
  Mushroom: pen('M20 60H60', 2.2) + pen('M30 64v12M40 64v12M50 64v12', 1.3) + pen('M8 82q4 -10 6 0q2 -14 6 0M62 82q4 -12 6 0q3 -9 6 0', 2), // prettier-ignore
}
