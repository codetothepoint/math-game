// The four pictures of the sliding picture (specs/games/w04-hearthbake.md HG-1604), each 400 by 400, as plain shapes: the close-up
// draws them as SVG and the town paints the same ones on its tiled wall.
import { INK } from '../draw.ts'

export interface Shape {
  readonly d: string
  readonly fill?: string
  readonly ink?: string
  /** How thick the line is; 0 for none. */
  readonly w: number
  /** What moves together when the mended picture comes alive. */
  readonly part?: Part
}
export type Part = 'eyes' | 'ears' | 'float' | 'petals' | 'heart' | 'loaf' | 'steam'
export const SIZE = 400
export const NAMES = ['AST-3R', 'a duck in a sailor hat', 'an aster', 'a loaf of bread'] as const

const at = (v: number): string => String(Math.round(v * 10) / 10)
const oval = (x: number, y: number, rx: number, ry = rx): string =>
  `M${at(x - rx)} ${at(y)}a${at(rx)} ${at(ry)} 0 1 0 ${at(2 * rx)} 0a${at(rx)} ${at(ry)} 0 1 0 ${at(-2 * rx)} 0Z`
const pill = (x: number, y: number, w: number, h: number): string => {
  const r = Math.min(w, h) / 2
  return `M${at(x - w / 2 + r)} ${at(y - h / 2)}H${at(x + w / 2 - r)}A${at(r)} ${at(r)} 0 0 1 ${at(x + w / 2 - r)} ${at(y + h / 2)}H${at(x - w / 2 + r)}A${at(r)} ${at(r)} 0 0 1 ${at(x - w / 2 + r)} ${at(y - h / 2)}Z`
}
const s = (d: string, fill?: string, w = 7, ink = INK): Shape => ({
  d,
  ...(fill && { fill }),
  w,
  ink,
})

const move = (part: Part, ...shapes: Shape[]): Shape[] => shapes.map((one) => ({ ...one, part }))

/** Rays from a point to every side, two colours by turns: so that every tile, a plain corner too, has a place of its own. */
function rays(n: number, one: string, two: string, y = 200): Shape[] {
  const wedge = (i: number): string => {
    const [a, b] = [i, i + 1].map((k) => (k * 2 * Math.PI) / n) as [number, number]
    return `M200 ${at(y)}L${at(200 + 420 * Math.sin(a))} ${at(y - 420 * Math.cos(a))}L${at(200 + 420 * Math.sin(b))} ${at(y - 420 * Math.cos(b))}Z`
  }
  return [
    s(`M0 0H${String(SIZE)}V${String(SIZE)}H0Z`, one, 0),
    s(Array.from({ length: n / 2 }, (_, i) => wedge(i * 2)).join(''), two, 0),
  ]
}

const TEAL = '#45bdb1'
const NIGHT = '#13212c'
const CHALK = '#fdf6e3'
const ear = (k: 1 | -1): string => {
  const x = (v: number): string => at(200 + k * v)
  return `M${x(128)} 118L${x(170)} 128Q${x(204)} 170 ${x(196)} 232Q${x(176)} 262 ${x(150)} 240Q${x(136)} 190 ${x(112)} 150Z`
}
const aster: readonly Shape[] = [
  ...rays(16, '#ffd98a', '#ffcf6b'),
  // something of its own in every corner, so that no two tiles look the same
  s('M52 24L61 44L83 46L66 60L72 82L52 70L32 82L38 60L21 46L43 44Z', '#fff6d8', 6),
  s('M356 22A34 34 0 1 0 380 76A28 28 0 1 1 356 22Z', '#fff6d8', 6),
  s(oval(56, 340, 25), '#7fb2ea', 6),
  s('M20 356Q56 366 94 322', undefined, 6),
  s('M306 306L334 334M330 302L350 322M304 332L322 350', undefined, 6),
  s(oval(356, 354, 21), '#ff7a5c', 6),
  // the neck, and the tank's straps
  s('M170 290H230L246 400H154Z', TEAL),
  s('M176 322H224M172 352H228M166 382H234', undefined, 6),
  s(pill(200, 196, 292, 176), '#fbc23f'),
  s(pill(200, 196, 262, 146), NIGHT),
  ...move('ears', s(ear(-1), '#268f87'), s(ear(1), '#268f87')),
  s(oval(80, 130, 17), '#fbc23f'),
  s(oval(320, 130, 17), '#fbc23f'),
  ...move('eyes', s(oval(150, 186, 26, 29) + oval(250, 186, 26, 29), CHALK, 0)),
  s('M176 232Q200 254 224 232', undefined, 9, CHALK),
  s('M200 108V72', undefined, 8),
  s(oval(200, 62, 15), '#ff7a5c'),
]

const YELLOW = '#ffd23f'
const duck: readonly Shape[] = [
  s('M0 0H400V400H0Z', '#bfe6f5', 0),
  s('M0 90Q50 70 100 90T200 90T300 90T400 90V0H0Z', '#d9f1fa', 0),
  s(oval(70, 66, 32), '#ffe27a', 6),
  // a cloud and two birds: no two tiles may look the same
  s('M316 62q-4 -26 20 -26q8 -20 28 -12q24 -2 20 20q12 18 -10 18Z', '#ffffff', 6),
  s('M126 44q12 -14 22 0q10 -14 22 0M40 132q10 -12 18 0q8 -12 18 0', undefined, 6),
  ...move(
    'float',
    s(
      'M112 232C60 236 40 206 24 196C24 290 78 326 190 326C296 326 330 286 322 236C290 214 250 230 230 214Z',
      YELLOW,
    ),
    s('M104 262Q150 300 204 258', undefined, 7),
    s(oval(262, 172, 76, 72), YELLOW),
    s('M330 160Q386 160 384 184Q360 204 322 196Z', '#f0883a'),
    s(oval(282, 160, 12, 15), INK, 0),
    s(oval(286, 154, 4), '#fff', 0),
    s(oval(246, 194, 13, 8), '#f9a94f', 0),
    // the hat
    s('M196 112Q190 58 262 56Q330 58 326 112Z', '#ffffff'),
    s('M180 122Q260 86 342 122Q338 142 322 138Q260 116 198 138Q184 140 180 122Z', '#ffffff'),
    s('M206 112Q262 88 318 112', undefined, 9, '#3b6fc4'),
    s('M196 130Q160 140 150 168Q176 172 200 146Z', '#3b6fc4', 6),
  ),
  s('M0 284Q50 262 100 284T200 284T300 284T400 284V400H0Z', '#5fb8e2'),
  s('M40 340q25 -14 50 0t50 0M250 356q25 -14 50 0t50 0', undefined, 7, '#c4e9f8'),
]

const petals = (n: number, r: number, long: number, wide: number, off: number): string =>
  Array.from({ length: n }, (_, i) => {
    const a = ((i + off) * 2 * Math.PI) / n
    const [c, q] = [Math.sin(a), -Math.cos(a)]
    const p = (along: number, side: number): string =>
      `${at(200 + c * along - q * side)} ${at(200 + q * along + c * side)}`
    return `M${p(r, -wide * 0.4)}Q${p(long * 0.7, -wide * 1.2)} ${p(long, 0)}Q${p(long * 0.7, wide * 1.2)} ${p(r, wide * 0.4)}Z`
  }).join('')
const flower: readonly Shape[] = [
  ...rays(24, '#a9dba0', '#9bd191'),
  // 21 petals, as many as the last of the counting flowers
  ...move('petals', s(petals(21, 40, 186, 21, 0.5), '#8f74d6')),
  ...move('heart', s(petals(13, 30, 128, 24, 0), '#b49bee')),
  s(oval(200, 200, 52), '#fbc23f'),
  s(
    Array.from({ length: 21 }, (_, i) => {
      const [a, r] = [i * 2.39996, 9.4 * Math.sqrt(i + 0.4)]
      return oval(200 + r * Math.cos(a), 200 + r * Math.sin(a), 4)
    }).join(''),
    '#a8641a',
    0,
  ),
]

const loaf: readonly Shape[] = [
  s('M0 0H400V400H0Z', '#f7c6b2', 0),
  s(
    Array.from({ length: 5 }, (_, i) => `M${String(i * 80 + 20)} 0h40v400h-40Z`).join(''),
    '#f3b79f',
    0,
  ),
  // wheat and a clock on the wall
  s('M46 130Q52 90 44 40', undefined, 6, '#a5642f'),
  s(
    'M44 40q-14 -10 -2 -26q14 10 2 26ZM46 62q-24 -2 -22 -22q22 2 22 22ZM48 62q22 -6 18 -24q-20 4 -18 24ZM47 88q-24 -2 -22 -22q22 2 22 22ZM50 88q22 -6 18 -24q-20 4 -18 24Z',
    '#fbc23f',
    5,
  ),
  s(oval(352, 58, 34), '#fff6ea', 6),
  s('M352 36V58L368 66', undefined, 6),
  s('M0 292H400V400H0Z', '#d39351'),
  s('M0 332H120M170 332H400M0 370H260M310 370H400', undefined, 6, '#b5743a'),
  s('M226 352H282V384H226ZM282 352L300 344V376L282 384M226 352L244 344H300', '#ffe27a', 5),
  s(pill(200, 312, 372, 44), '#a5642f'),
  ...move(
    'loaf',
    s('M44 306C8 288 14 172 84 148C150 120 262 120 322 150C390 178 390 288 356 306Z', '#e0a050'),
    s('M54 262C44 200 78 176 110 166', undefined, 12, '#f3c988'),
    s(
      'M112 146Q146 180 132 232Q104 206 112 146ZM188 134Q222 172 206 230Q178 200 188 134ZM264 140Q298 178 280 234Q254 204 264 140Z',
      '#f8deb0',
      6,
    ),
  ),
  ...move(
    'steam',
    s(
      'M118 88q-16 -20 0 -38t0 -36M200 80q-16 -20 0 -38t0 -36M282 88q-16 -20 0 -38t0 -36',
      undefined,
      11,
      '#fff6ea',
    ),
  ),
]

export const PICTURES: readonly (readonly Shape[])[] = [aster, duck, flower, loaf]

/** How a part has moved, so long after the picture was mended; it is back in its place after `LIVELY` seconds. */
export const LIVELY = 2.6
export function alive(part: Part, t: number): string {
  const by = Math.max(0, 1 - t / LIVELY)
  const wave = (speed: number): number => Math.sin(t * speed) * by
  const round = (x: number, y: number, how: string): string =>
    `translate(${String(x)} ${String(y)}) ${how} translate(${String(-x)} ${String(-y)})`
  switch (part) {
    case 'eyes': {
      const shut = Math.abs(((t * 1.6) % 1) - 0.5) < 0.07 && by > 0
      return round(200, 186, `scale(1 ${shut ? '.12' : '1'})`)
    }
    case 'ears':
      return round(200, 130, `translate(0 ${at(-Math.abs(wave(9)) * 16)})`)
    case 'float':
      return round(
        200,
        300,
        `translate(${at(wave(3) * 14)} ${at(wave(7) * 8)}) rotate(${at(wave(5) * 7)})`,
      )
    case 'petals':
      return round(200, 200, `rotate(${at((1 - by) ** 2 * (360 / 21) * 7)})`)
    case 'heart':
      return round(200, 200, `rotate(${at(-((1 - by) ** 2) * (360 / 13) * 4)})`)
    case 'loaf':
      return round(
        200,
        306,
        `translate(0 ${at(-Math.abs(wave(6)) * 26)}) scale(${at(1 + wave(12) * 0.06)} 1)`,
      )
    case 'steam':
      return `translate(${at(wave(5) * 7)} ${at(-Math.abs(wave(4)) * 12)})`
  }
}
