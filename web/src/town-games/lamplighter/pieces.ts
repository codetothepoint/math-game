// What Lamplighter is drawn with (specs/games/w04-compass-point.md CO-101 to CO-106): the green at dusk, shell lanes with white stones
// along them, lamps, cottages, and Eulerwick's six shops as they look from the cart.
import { box as rect, INK, oval, path } from '../draw.ts'
import { n } from '../fair.ts'
import { fill } from '../scene.ts'
import type { View } from '../stage.ts'

export type Spot = readonly [x: number, y: number]
/** Half as wide as a lane, in the drawing's units. */
export const WIDE = 15
export const DUSK = {
  grass: '#4b8a7c',
  deep: '#3f786d',
  pale: '#5b9c88',
  edge: '#24504f',
  lane: '#c2b6a2',
  stone: '#efe9dd',
  lit: '#ffdf85',
  glow: '#fff3c0',
  water: '#4f86ad',
} as const

const some = (i: number, by = 0.618): number => (i * by) % 1
/** The grass of the green when the light goes, with gorse at its edges. */
export function green(v: View): string {
  const [x, y, w, h] = [v.left - 10, v.top - 10, v.right - v.left + 20, v.bottom - v.top + 20]
  const all: string[] = [fill(v, DUSK.grass)]
  for (let i = 0; i < 16; i++) {
    const [cx, cy] = [x + some(i + 1, 0.618) * w, y + some(i + 1, 0.7548) * h]
    all.push(oval(cx, cy, 70 + (i % 4) * 26, 24 + (i % 3) * 9, { fill: i % 2 ? '#478475' : '#529380', w: 0 })) // prettier-ignore
  }
  for (let i = 0; i < 54; i++) {
    const [tx, ty] = [x + some(i + 3, 0.5698) * w, y + some(i + 3, 0.7548) * h]
    all.push(
      i % 4
        ? path(`M${n(tx)} ${n(ty)}l-5 -10M${n(tx)} ${n(ty)}v-13M${n(tx)} ${n(ty)}l6 -9`, { ink: i % 3 ? DUSK.deep : DUSK.pale, w: 3.5 }) // prettier-ignore
        : oval(tx, ty, 3.5, 3.5, { fill: '#c9e0d2', w: 0 }),
    )
  }
  return all.join('')
}

const d = (line: readonly Spot[]): string => `M${line.map(([x, y]) => `${n(x)} ${n(y)}`).join('L')}`
/** The two sides of a line, so far off it. */
function sides(line: readonly Spot[], by: number): Spot[][] {
  return [1, -1].map((s) =>
    line.map(([x, y], i): Spot => {
      const [a, b] = [line[Math.max(0, i - 1)] as Spot, line[Math.min(line.length - 1, i + 1)] as Spot] // prettier-ignore
      const long = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1
      return [x - ((b[1] - a[1]) / long) * by * s, y + ((b[0] - a[0]) / long) * by * s]
    }),
  )
}
/** Places along a line, each so far from the next. */
function paced(line: readonly Spot[], step: number): Spot[] {
  const all: Spot[] = []
  let left = step / 2
  line.slice(1).forEach(([x, y], i) => {
    const [a, b] = line[i] as Spot
    const long = Math.hypot(x - a, y - b)
    for (; left <= long; left += step)
      all.push([a + ((x - a) * left) / long, b + ((y - b) * left) / long])
    left -= long
  })
  return all
}
const ring = (x: number, y: number, r: number): Spot[] =>
  Array.from({ length: Math.round((r * 2 * Math.PI) / 11) }, (_, i, all = Math.round((r * 2 * Math.PI) / 11)) => [x + Math.cos((i / all) * 2 * Math.PI) * r, y + Math.sin((i / all) * 2 * Math.PI) * r]) // prettier-ignore
/** Whether a place is nearer to a line than so much. */
function within(line: readonly Spot[], x: number, y: number, far: number): boolean {
  for (let i = 1; i < line.length; i++) {
    const [a, b] = line[i - 1] as Spot
    const [c, e] = line[i] as Spot
    if (x < Math.min(a, c) - far || x > Math.max(a, c) + far || y < Math.min(b, e) - far || y > Math.max(b, e) + far) continue // prettier-ignore
    const t = Math.max(0, Math.min(1, ((x - a) * (c - a) + (y - b) * (e - b)) / ((c - a) ** 2 + (e - b) ** 2 || 1))) // prettier-ignore
    if ((a + (c - a) * t - x) ** 2 + (b + (e - b) * t - y) ** 2 < far * far) return true
  }
  return false
}
/** How far out of its lane's edge a lamp stands, and how wide the bay is that it stands on. */
export const BAY = 3
const ROUND = 11
/**
 * Lanes of crushed shell, all in one shape: round its outside, and nowhere in it, goes one row of white stones. Each lamp has a bay of
 * its lane to stand on. `look`: its colors, where it isn't dusk.
 */
export function lanes(
  lines: readonly (readonly Spot[])[],
  rounds: readonly Spot[],
  r: number,
  lamps: readonly Spot[],
  look: { readonly edge: string; readonly stone: string; readonly lane: string } = DUSK,
): string {
  // prettier-ignore
  const all = lines.map(d).join('')
  const discs = (by: number, colour: string): string => rounds.map(([x, y]) => oval(x, y, r + by, r + by, { fill: colour, w: 0 })).join('') + lamps.map(([x, y]) => oval(x, y, ROUND + by, ROUND + by, { fill: colour, w: 0 })).join('') // prettier-ignore
  const stones: Spot[] = []
  const inside = (x: number, y: number): boolean =>
    rounds.some(([a, b]) => Math.hypot(a - x, b - y) < r) ||
    lamps.some(([a, b]) => Math.hypot(a - x, b - y) < ROUND) ||
    lines.some((l) => within(l, x, y, WIDE))
  for (const p of [
    ...lines.flatMap((l) => sides(l, WIDE + 1)).flatMap((l) => paced(l, 11)),
    ...rounds.flatMap(([x, y]) => ring(x, y, r + 1)),
    ...lamps.flatMap(([x, y]) => ring(x, y, ROUND + 1)),
  ])
    if (!inside(...p) && !stones.some(([a, b]) => Math.hypot(a - p[0], b - p[1]) < 8.5)) stones.push(p) // prettier-ignore
  return (
    path(all, { ink: look.edge, w: 2 * WIDE + 15 }) +
    discs(7.5, look.edge) +
    path(stones.map(([x, y]) => `M${n(x)} ${n(y)}h.1`).join(''), { ink: look.stone, w: 7 }) +
    path(all, { ink: look.lane, w: 2 * WIDE - 4 }) +
    discs(-3, look.lane)
  )
}
/** Flat stones from a circle to the door of the shop beside it, where no lane is. */
export function steps(from: Spot, to: Spot, lines: readonly (readonly Spot[])[]): string {
  const long = Math.hypot(to[0] - from[0], to[1] - from[1])
  const many = Math.floor(long / 15)
  return Array.from({ length: many }, (_, i): Spot => [
    to[0] + ((from[0] - to[0]) * (i + 0.5)) / many,
    to[1] + 5 + ((from[1] - to[1] - 5) * (i + 0.5)) / many,
  ]) // prettier-ignore
    .filter(([x, y]) => !lines.some((l) => within(l, x, y, WIDE + 10)))
    .map(([x, y]) => oval(x, y, 6, 4.2, { fill: '#d8cfbd', ink: DUSK.edge, w: 3 }))
    .join('')
}
/** A lane whose lamp is lit, or as much of it as he has walked. */
export const litLane = (line: readonly Spot[], lamp: Spot | null = null): string =>
  (lamp ? oval(...lamp, ROUND - 3, ROUND - 3, { fill: DUSK.lit, w: 0 }) : '') +
  (line.length > 1 ? path(d(line), { ink: DUSK.lit, w: 2 * WIDE - 4 }) + path(d(line), { ink: DUSK.glow, w: 9 }) : '') // prettier-ignore

/** An arm of the river, and the planks of every lane that goes over it. */
export function river(line: readonly Spot[], wide: number): string {
  const ripple = (at: number): string => {
    const [x, y] = line[Math.floor(at * (line.length - 1))] as Spot
    return path(`M${n(x - 16)} ${n(y)}q8 -7 16 0t16 0`, { ink: '#86b6d2', w: 3.5 })
  }
  return (
    path(d(line), { ink: '#2b5570', w: wide + 9 }) +
    path(d(line), { ink: DUSK.water, w: wide }) +
    [0.14, 0.3, 0.44, 0.58, 0.72, 0.9].map(ripple).join('')
  )
}
/** Where a lamp stands beside a bridge: a round landing of planks. */
export const pier = (x: number, y: number): string =>
  oval(x, y, 15, 15, { fill: '#a7794f', ink: '#3b2a3a', w: 5 }) +
  path(`M${n(x - 11)} ${n(y - 4)}h22M${n(x - 11)} ${n(y + 4)}h22`, { ink: '#7d5536', w: 3 })
export function bridge(line: readonly Spot[]): string {
  if (line.length < 2) return ''
  return (
    `<path d="${d(line)}" fill="none" stroke="#3b2a3a" stroke-width="${String(2 * WIDE + 17)}"/>` +
    `<path d="${d(line)}" fill="none" stroke="#a7794f" stroke-width="${String(2 * WIDE + 8)}"/>` +
    `<path d="${d(line)}" fill="none" stroke="#7d5536" stroke-width="${String(2 * WIDE + 8)}" stroke-dasharray="3 9"/>` +
    sides(line, WIDE + 3)
      .map((s) => path(d(s), { ink: '#d9a873', w: 6 }))
      .join('')
  )
}

/** A lamp on its post, the foot at x, y; about 62 high. */
export function lamp(x: number, y: number, lit: boolean, k = 1): string {
  const glass = lit ? '#ffe27a' : '#7f9bb0'
  return `<g data-lamp="${lit ? 'lit' : 'dark'}" transform="translate(${n(x)} ${n(y)}) scale(${k.toFixed(2)})">${
    (lit ? oval(0, -40, 44, 42, { fill: 'rgba(255,226,120,.22)', w: 0 }) + oval(0, -41, 28, 27, { fill: 'rgba(255,236,160,.42)', w: 0 }) : '') + // prettier-ignore
    oval(3, 1, 13, 5, { fill: 'rgba(15,35,45,.35)', w: 0 }) +
    path('M0 0V-26', { w: 9 }) +
    path('M0 -1V-26', { ink: '#5b7796', w: 3 }) +
    rect(-8, -4, 16, 7, 3, { fill: '#5b7796', w: 3.5 }) +
    path('M-8 -27H8L12 -50H-12Z', { fill: glass, w: 4 }) +
    (lit
      ? path('M0 -31C-6 -35 -4 -41 0 -46C4 -41 6 -35 0 -31Z', { fill: '#ff9d3a', w: 0 })
      : path('M-5 -44l-2 11', { ink: '#b9d0dd', w: 3 })) + // prettier-ignore
    path('M-16 -50H16L8 -59H-8Z', { fill: '#5b7796', w: 4 }) +
    oval(0, -61, 3.5, 3.5, { fill: '#e8b23c', w: 3 })
  }</g>`
}

const pane = (x: number, y: number, w: number, h: number, lit: boolean): string =>
  rect(x, y, w, h, 2, { fill: lit ? '#ffe27a' : '#3e5675', w: 3 })
/** A whitewashed cottage, its doorstep at x, y. Somebody in it puts a light on when the lamps nearest to it burn. */
export function cottage(x: number, y: number, lit: boolean, k = 1, turned = false): string {
  return `<g transform="translate(${n(x)} ${n(y)}) scale(${(turned ? -k : k).toFixed(2)} ${k.toFixed(2)})">${
    oval(4, 2, 46, 9, { fill: 'rgba(15,35,45,.3)', w: 0 }) +
    rect(18, -72, 11, 24, 1, { fill: '#c2604f', w: 4 }) +
    rect(-34, -38, 68, 40, 2, { fill: '#d6dde4', w: 4.5 }) +
    path('M-43 -36L-26 -66H26L43 -36Z', { fill: '#4d6787', w: 4.5 }) +
    path('M-32 -46H33M-27 -56H27', { ink: '#3d546f', w: 3 }) +
    rect(-6, -24, 16, 26, 3, { fill: '#a8563f', w: 3.5 }) +
    pane(-27, -25, 13, 13, lit) +
    pane(17, -25, 12, 13, lit)
  }</g>`
}
/** A bush of gorse, or a tree that leans with the wind. */
export const bush = (x: number, y: number, k = 1): string =>
  `<g transform="translate(${n(x)} ${n(y)}) scale(${k.toFixed(2)})">${
    oval(2, 1, 26, 6, { fill: 'rgba(15,35,45,.28)', w: 0 }) +
    path('M-24 0q-8 -14 6 -18q4 -13 18 -8q14 -6 18 8q14 4 6 18Z', { fill: '#3d7f5b', w: 4 }) +
    [[-12, -10], [0, -17], [12, -9], [3, -6]].map(([a = 0, b = 0]) => oval(a, b, 3.2, 3.2, { fill: '#e9bf4a', w: 0 })).join('') // prettier-ignore
  }</g>`
export const tree = (x: number, y: number, k = 1): string =>
  `<g transform="translate(${n(x)} ${n(y)}) scale(${k.toFixed(2)})">${
    oval(4, 1, 24, 6, { fill: 'rgba(15,35,45,.28)', w: 0 }) +
    path('M-4 0Q-4 -22 4 -34H11Q5 -20 7 0Z', { fill: '#7c563e', w: 4 }) +
    path('M-18 -34Q-30 -58 -4 -64Q12 -82 30 -64Q50 -56 38 -38Q30 -26 14 -30Q-4 -22 -18 -34Z', {
      fill: '#3f8a63',
      w: 4.5,
    }) + // prettier-ignore
    path('M-4 -52q8 -9 18 -6', { ink: '#64ab7f', w: 4.5 })
  }</g>`

/** The six shops, small, each standing on its corner: x, y is the middle of its doorstep. Its windows light once he has been there. */
export function shop(id: string, x: number, y: number, lit: boolean, k = 1): string {
  const glass = lit ? '#ffe27a' : '#3e5675'
  const white = { fill: '#dfe3e6', w: 4.5 }
  const door = (c: string, at = 0): string => path(`M${n(at - 8)} 0V-15a8 8 0 0 1 16 0V0Z`, { fill: c, w: 3.5 }) // prettier-ignore
  const art: Record<string, string> = {
    light:
      (lit ? path('M-4 -97L-150 -128V-62ZM4 -97L150 -128V-62Z', { fill: 'rgba(255,232,140,.3)', w: 0 }) : '') + // prettier-ignore
      rect(14, -30, 40, 30, 2, white) +
      path('M10 -28L22 -46H50L58 -28Z', { fill: '#4d6787', w: 4 }) +
      rect(28, -19, 11, 11, 1, { fill: glass, w: 3 }) +
      path('M-18 0L-11 -84H11L18 0Z', white) +
      path('M-16.500 -18L-15 -36H15L16.500 -18ZM-13.500 -54L-12 -71H12L13.500 -54Z', {
        fill: '#e0684c',
        w: 0,
      }) + // prettier-ignore
      path('M-18 0L-11 -84H11L18 0Z', { w: 4.5 }) +
      rect(-15, -90, 30, 7, 2, { fill: '#e8b23c', w: 3.5 }) +
      rect(-9, -105, 18, 15, 2, { fill: glass, w: 3.5 }) +
      path('M-13 -105Q0 -122 13 -105Z', { fill: '#e0684c', w: 4 }) +
      door('#4fa9d0'),
    glass:
      rect(-26, -38, 52, 38, 2, white) +
      path('M-34 -36L0 -86L34 -36Z', { fill: '#4d6787', w: 4.5 }) +
      path('M-11 -24V-45Q-11 -58 0 -66Q11 -58 11 -45V-24Z', {
        fill: lit ? '#ffd257' : '#7a5aa8',
        w: 3.5,
      }) + // prettier-ignore
      path('M-11 -24V-45Q-11 -52 -6 -58L0 -45L6 -58Q11 -52 11 -45V-24L0 -45Z', {
        fill: lit ? '#ff8f6b' : '#57709c',
        w: 2.5,
      }) + // prettier-ignore
      door('#8d63c9'),
    roads:
      rect(-46, -42, 92, 42, 2, { fill: '#e8853a', w: 4.5 }) +
      rect(-51, -54, 102, 15, 4, { fill: '#4d6787', w: 4.5 }) +
      rect(12, -28, 26, 28, 2, { fill: lit ? '#ffe27a' : '#5b3a2c', w: 3.5 }) +
      path('M12 -20H38M12 -12H38', { ink: '#8a4a1c', w: 2.5 }) +
      rect(-38, -28, 13, 12, 1, { fill: glass, w: 3 }) +
      door('#fff0cf', -9),
    kites:
      path('M18 -80L38 -104', { ink: '#dfe3e6', w: 2.5 }) +
      path('M38 -122L50 -105L38 -88L28 -105Z', { fill: '#fbc231', w: 3.5 }) +
      path('M38 -122V-88M28 -105H50', { w: 2.5 }) +
      rect(-22, -72, 44, 72, 2, { fill: '#379a92', w: 4.5 }) +
      path('M-29 -70L0 -94L29 -70Z', { fill: '#4d6787', w: 4.5 }) +
      rect(-15, -60, 11, 12, 1, { fill: glass, w: 3 }) +
      rect(4, -60, 11, 12, 1, { fill: glass, w: 3 }) +
      rect(-15, -40, 11, 12, 1, { fill: glass, w: 3 }) +
      rect(4, -40, 11, 12, 1, { fill: glass, w: 3 }) +
      door('#f0785a'),
    tent:
      path('M0 -72V-88', { w: 4 }) +
      path('M-12 -86H8V-91L18 -84L8 -77V-82H-12Z', { fill: '#e8b23c', w: 3 }) +
      path('M-38 0L-32 -32H32L38 0Z', { fill: '#e6bd66', w: 4.5 }) +
      path('M-22 0L-19 -32H-7L-8 0ZM22 0L19 -32H7L8 0Z', { fill: '#f6ead0', w: 0 }) +
      path('M-38 0L-32 -32H32L38 0Z', { w: 4.5 }) +
      path('M-42 -31Q-14 -42 0 -74Q14 -42 42 -31Z', { fill: '#e6bd66', w: 4.5 }) +
      path('M-16 -36Q-4 -50 0 -72Q4 -50 16 -36Z', { fill: '#f6ead0', w: 0 }) +
      path('M-42 -31H42', { w: 6 }) +
      path('M-42 -31H42', { ink: '#4fa9d0', w: 2.5 }) +
      path('M-9 0Q-3 -12 0 -27Q3 -12 9 0Z', { fill: lit ? '#ffe27a' : '#6e4a1c', w: 3 }),
    ramp:
      path('M-50 -44Q-46 -4 -12 -4H24Q56 -4 60 -44L68 -44V0H-58V-44Z', {
        fill: '#d6a468',
        w: 4.5,
      }) +
      path('M-43 -24Q-36 -10 -12 -9H24Q46 -10 53 -24', { ink: '#a87440', w: 3 }) +
      path('M-60 -46H-48M58 -46H70', { ink: INK, w: 9 }) +
      path('M-60 -46H-48M58 -46H70', { ink: '#f0785a', w: 4 }) +
      rect(-17, -36, 34, 36, 2, { fill: '#f0785a', w: 4.5 }) +
      path('M-22 -34L-14 -50H14L22 -34Z', { fill: '#4d6787', w: 4.5 }) +
      rect(-12, -28, 24, 9, 1, { fill: glass, w: 3 }) +
      door('#4fa9d0'),
  }
  return `<g data-shop="${id}" transform="translate(${n(x)} ${n(y)}) scale(${k.toFixed(2)})">${oval(6, 1, id === 'ramp' || id === 'roads' ? 60 : 38, 8, { fill: 'rgba(15,35,45,.3)', w: 0 })}${art[id] ?? ''}</g>` // prettier-ignore
}

/** Lewis's cart, its wheels at x, y: lanterns on it, lit as his are. About 130 wide and 120 high. */
export function cart(x: number, y: number, k = 1): string {
  const lantern = (a: number, b: number): string =>
    oval(a, b + 9, 15, 15, { fill: 'rgba(255,226,120,.35)', w: 0 }) +
    path(`M${n(a)} ${n(b - 5)}v5`, { w: 3 }) +
    rect(a - 7, b, 14, 17, 4, { fill: '#ffe27a', w: 3.5 }) +
    path(`M${n(a - 8)} ${n(b)}h16`, { ink: '#e8b23c', w: 4 })
  const wheel = (a: number): string =>
    oval(a, -18, 19, 19, { fill: '#a7794f', w: 5 }) +
    path(
      `M${n(a)} -34V-2M${n(a - 16)} -18H${n(a + 16)}M${n(a - 11)} -29l22 22M${n(a + 11)} -29l-22 22`,
      { ink: '#5a3724', w: 3 },
    ) + // prettier-ignore
    oval(a, -18, 5, 5, { fill: '#e8b23c', w: 3 })
  return `<g transform="translate(${n(x)} ${n(y)}) scale(${k.toFixed(2)})">${
    oval(0, 1, 68, 9, { fill: 'rgba(15,35,45,.35)', w: 0 }) +
    path('M-44 -46V-104M44 -46V-104', { w: 9 }) +
    path('M-44 -46V-104M44 -46V-104', { ink: '#c98d4c', w: 4 }) +
    path('M-60 -100Q0 -128 60 -100L54 -88H-54Z', { fill: '#4fa9d0', w: 4.5 }) +
    path('M-30 -110L-26 -89H-8L-10 -115ZM10 -115L8 -89H26L30 -110Z', { fill: '#fffaf0', w: 0 }) +
    path('M-60 -100Q0 -128 60 -100L54 -88H-54Z', { w: 4.5 }) +
    path('M58 -44L82 -62', { w: 10 }) +
    path('M58 -44L82 -62', { ink: '#c98d4c', w: 4 }) +
    lantern(-28, -82) + lantern(0, -80) + lantern(28, -82) +
    rect(-58, -52, 116, 26, 4, { fill: '#c98d4c', w: 5 }) +
    path('M-52 -39H52', { ink: '#9a6434', w: 3 }) +
    wheel(-32) + wheel(32)
  }</g>` // prettier-ignore
}
