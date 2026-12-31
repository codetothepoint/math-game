// The glass itself (specs/stalls/w09-glass-studio.md GL-08, GL-10): seven pieces, from glowing to their own color, whole or in bits.
// Every piece stands on 0, 0.
import { box, dot, f, oval, path, put, see } from '../shop/pen.ts'
import { HOT, type Piece } from './rules.ts'

// ── color ──
const hex = (c: string): readonly [number, number, number] => {
  const n = parseInt(c.slice(1), 16)
  return [n >> 16, (n >> 8) & 255, n & 255]
}
export const mix = (a: string, b: string, k: number): string => {
  const [p, q] = [hex(a), hex(b)]
  return `#${p
    .map((v, i) =>
      Math.round(v + ((q[i] ?? 0) - v) * Math.max(0, Math.min(1, k)))
        .toString(16)
        .padStart(2, '0'),
    )
    .join('')}`
}
/** The color of glass at a heat, over whatever its own color is. */
const GLOW: readonly (readonly [number, string])[] = [
  [HOT, '#ffb83f'],
  [760, '#ff8a2c'],
  [620, '#ea5420'],
  [480, '#b93420'],
  [340, '#8d2c2a'],
]
export function glow(t: number, own: string, dark = 0): string {
  let c = GLOW[0]?.[1] ?? own
  for (let i = 1; i < GLOW.length; i++) {
    const [a, b] = [GLOW[i - 1], GLOW[i]]
    if (a && b && t <= a[0]) c = mix(b[1], a[1], (t - b[0]) / (a[0] - b[0]))
  }
  if (dark) c = mix(c, '#5a1420', dark)
  return mix(own, c, (t - 230) / 150)
}
/** 1 at the hottest, 0 when nothing glows any more. */
export const heat = (t: number): number => Math.max(0, Math.min(1, (t - 300) / 600))

// ── the shapes ──
export interface Paint {
  readonly own: string
  readonly deep: string
  readonly trim: string
  readonly line: string
}
export const PAINTS: readonly Paint[] = [
  { own: '#4db5b0', deep: '#2d8a90', trim: '#f7e3a0', line: '#17474f' },
  { own: '#6d8fe0', deep: '#4766bd', trim: '#ffd9e6', line: '#22305f' },
  { own: '#e58aa8', deep: '#bf5f86', trim: '#fff3c9', line: '#5b2145' },
  { own: '#7cbf74', deep: '#4c9458', trim: '#f4f7c2', line: '#1f4a34' },
  { own: '#eeb04a', deep: '#cc8328', trim: '#fff2cf', line: '#6b3a13' },
  { own: '#a58be0', deep: '#7a60ba', trim: '#d9f3ee', line: '#38275f' },
]
interface Shape {
  readonly body: string
  /** The opening seen from a little above: its middle, and how wide and deep. */
  readonly rim?: readonly [y: number, rx: number, ry: number]
  readonly handle?: string
  readonly high: number
  readonly wide: number
  trim(c: string, w: number): string
  readonly shine: string
}
const wavy = (y: number, w: number, a: number): string => {
  const n = 6
  return `M${f(-w)} ${f(y)}${Array.from({ length: n }, (_, i) => `q${f(w / n)} ${f(i % 2 ? a : -a)} ${f((2 * w) / n)} 0`).join('')}`
}
export const SHAPES: Readonly<Record<Piece, Shape>> = {
  cup: {
    body: 'M-24 -56L-19 -7Q-18 0 -10 0H10Q18 0 19 -7L24 -56z',
    rim: [-56, 24, 6],
    handle: 'M22 -44Q44 -46 41 -27Q38 -11 19.5 -13',
    high: 62,
    wide: 66,
    trim: (c, w) =>
      path(wavy(-36, 21.6, 7), { ink: c, w }) + path(wavy(-25, 20.4, 7), { ink: c, w }),
    shine: 'M-16 -46L-13 -16',
  },
  vase: {
    body: 'M-14 -88Q-15 -80 -9 -70Q-5 -60 -17 -48Q-28 -36 -24 -18Q-20 0 -10 0H10Q20 0 24 -18Q28 -36 17 -48Q5 -60 9 -70Q15 -80 14 -88z',
    rim: [-88, 14, 4],
    high: 92,
    wide: 54,
    trim: (c, w) =>
      path('M-17 -47Q0 -39 17 -47M-24.4 -33Q0 -23 24.4 -33M-23.4 -18Q0 -8 23.4 -18', { ink: c, w }),
    shine: 'M-17 -36Q-19 -26 -16 -15M-8.6 -79Q-6 -72 -4.6 -68',
  },
  bowl: {
    body: 'M-38 -38Q-35 -7 -14 -4L-15 0H15L14 -4Q35 -7 38 -38z',
    rim: [-38, 38, 9],
    high: 47,
    wide: 78,
    trim: (c, w) =>
      path('M-35 -24Q-30 -14 -23 -20Q-16 -10 -8 -18Q0 -8 8 -18Q16 -10 23 -20Q30 -14 35 -24', {
        ink: c,
        w,
      }),
    shine: 'M-29 -26Q-26 -15 -18 -10',
  },
  bottle: {
    body: 'M-7 -84V-62Q-7 -53 -17 -46Q-22 -42 -22 -34V-7Q-22 0 -14 0H14Q22 0 22 -7V-34Q22 -42 17 -46Q7 -53 7 -62V-84z',
    high: 98,
    wide: 46,
    trim: (c, w) =>
      path('M-22 -30H22M-22 -10H22', { ink: c, w }) +
      [-13, 0, 13].map((x) => dot(x, -20, w * 0.95, { fill: c })).join(''),
    shine: 'M-14 -37V-14M-3 -77V-61',
  },
  pitcher: {
    body: 'M-30 -78Q-16 -70 -13 -58Q-11 -48 -20 -36Q-27 -24 -21 -8Q-18 0 -10 0H10Q18 0 21 -8Q27 -24 20 -36Q11 -48 14 -60L16 -74Q-6 -67 -30 -78z',
    handle: 'M15 -66Q40 -68 37 -44Q34 -25 21.5 -24',
    high: 80,
    wide: 68,
    trim: (c, w) => path('M-22 -31Q-4 -20 22 -31M-23.6 -17Q0 -5 23.6 -17', { ink: c, w }),
    shine: 'M-14 -34Q-17 -26 -14 -13',
  },
  paperweight: {
    body: 'M-36 -8Q-40 -54 0 -54Q40 -54 36 -8Q34 0 24 0H-24Q-34 0 -36 -8z',
    high: 54,
    wide: 76,
    trim: (c, w) =>
      Array.from(
        { length: 7 },
        (_, i) =>
          `<ellipse cx="0" cy="-37" rx="${f(4.4 + w * 0.2)}" ry="9.5" fill="${c}" transform="rotate(${f((i * 360) / 7)} 0 -25)"/>`,
      ).join('') + dot(0, -25, 5.6, { fill: '#f4c75e', ink: '#a86d18', w: 1.4 }),
    shine: 'M-27 -20Q-26 -40 -11 -46',
  },
  plate: {
    body: 'M0 -80A38 38 0 1 1 -0.1 -80z',
    high: 80,
    wide: 78,
    trim: (c, w) =>
      dot(0, -42, 24, { ink: c, w }) +
      path('M0 -42q4 -14 14 -12M0 -42q14 4 12 14M0 -42q-4 14 -14 12M0 -42q-14 -4 -12 -14', {
        ink: c,
        w: w * 1.15,
      }),
    shine: 'M-30 -48Q-27 -65 -13 -71',
  },
}
/** How far a piece reaches to the left and the right of where it stands. */
export const reach = (p: Piece): readonly [number, number] =>
  p === 'cup' ? [-25, 45] : p === 'pitcher' ? [-31, 41] : [-SHAPES[p].wide / 2, SHAPES[p].wide / 2]
// A clip is named after its piece: two of a name are the same, so a picture that hasn't changed is the same text again.
/** A whole piece at a heat. `line`: how thick its edge is at the size it is drawn. */
export function glass(p: Piece, t: number, paint: Paint, line = 2.6): string {
  const s = SHAPES[p]
  const id = `whole-${p}`
  const h = heat(t)
  const face = glow(t, paint.own)
  const deep = glow(t, paint.deep, 0.32)
  const edge = mix(paint.line, '#8a2a10', (t - 230) / 150)
  const trim = mix(paint.trim, mix(face, '#fff3b0', 0.55), (t - 230) / 150)
  const pale = mix(face, '#ffffff', 0.42)
  const stand =
    p === 'plate'
      ? path('M-15 0L-10 -11M15 0L10 -11M-19 0H19', { ink: '#33294a', w: line * 1.7 }) +
        path('M-15 0L-10 -11M15 0L10 -11M-19 0H19', { ink: '#8c97a8', w: line * 0.7 })
      : ''
  const handle = s.handle
    ? path(s.handle, { ink: edge, w: 8 + line * 1.5 }) +
      path(s.handle, { ink: face, w: 8 - line * 0.3 }) +
      path(s.handle, { ink: pale, w: 1.8 })
    : ''
  const top = s.rim
    ? oval(0, s.rim[0], s.rim[1], s.rim[2], { fill: deep, ink: edge, w: line }) +
      path(
        `M${f(-s.rim[1] * 0.75)} ${f(s.rim[0] + s.rim[2] * 0.5)}Q0 ${f(s.rim[0] + s.rim[2] * 1.15)} ${f(s.rim[1] * 0.75)} ${f(s.rim[0] + s.rim[2] * 0.5)}`,
        { ink: pale, w: 1.6 },
      )
    : ''
  const stopper =
    p === 'bottle'
      ? box(-10, -88, 20, 6, 2.6, { fill: face, ink: edge, w: line }) +
        dot(0, -95, 7, { fill: trim, ink: edge, w: line }) +
        dot(-2.4, -97.4, 1.8, { fill: '#fff' })
      : ''
  return (
    handle +
    `<clipPath id="${id}"><path d="${s.body}"/></clipPath>` +
    path(s.body, { fill: face }) +
    `<g clip-path="url(#${id})">` +
    // Thicker glass at the foot and down one side is darker, or, glowing, redder.
    `<path d="${s.body}" fill="none" stroke="${deep}" stroke-width="15" transform="translate(5 3)" opacity=".62"/>` +
    s.trim(trim, 3.4) +
    see(
      h * 0.75,
      oval(-2, -s.high * 0.42, s.wide * 0.24, s.high * 0.3, {
        fill: '#fff0a6',
        more: 'fill-opacity=".55"',
      }),
    ) +
    '</g>' +
    path(s.shine, { ink: '#fff', w: 4.2, more: 'stroke-opacity=".82"' }) +
    path(s.body, { ink: edge, w: line }) +
    top +
    stopper +
    stand
  )
}

// ── broken ──
/** Where it goes, from top to bottom, in parts of its width and height. */
const ZIG = [
  [0.1, 1.12],
  [0.02, 0.86],
  [0.2, 0.7],
  [-0.1, 0.52],
  [0.12, 0.36],
  [-0.06, 0.2],
  [0.05, -0.08],
] as const
const SIDE = [
  [-0.1, 0.52],
  [0.16, 0.5],
  [0.3, 0.38],
  [0.62, 0.44],
] as const
const BACK = [
  [0.2, 0.7],
  [-0.14, 0.76],
  [-0.3, 0.64],
  [-0.62, 0.7],
] as const
const BITS = [
  [-0.62, 11, 20],
  [-0.36, 8, 70],
  [0.3, 9, 10],
  [0.52, 12, 40],
  [0.72, 8, 80],
  [-0.8, 7, 50],
  [0.05, 7, 30],
] as const
/** The piece as it breaks: `lines` as the cracks run through it, then `apart` as it falls. */
export function broken(p: Piece, t: number, paint: Paint, lines: number, apart: number): string {
  const { wide: w, high: h } = SHAPES[p]
  const pt = ([x, y]: readonly [number, number]): string => `${f(x * w)} ${f(-y * h)}`
  const zig = ZIG.map(pt)
  const [far, up, low] = [w * 1.4, -h * 1.5, h * 0.6]
  const id = `bits-${p}-`
  // Three bits: all of the left, the top of the right, and its foot.
  const left = `M${zig.join('L')}L${f(-far)} ${f(low)}V${f(up)}H${f(ZIG[0][0] * w)}z`
  const fork = SIDE.map(pt)
  const right1 = `M${zig.slice(0, 4).join('L')}L${fork.slice(1).join('L')}L${f(far)} ${f(-0.44 * h)}V${f(up)}H${f(ZIG[0][0] * w)}z`
  const right2 = `M${zig.slice(3).join('L')}L${f(far)} ${f(low)}V${f(-0.44 * h)}L${fork.slice().reverse().join('L')}z`
  const part = (len: number, k: number): number => Math.ceil(1 + (len - 1) * Math.min(1, k))
  const crack = (pts: readonly (readonly [number, number])[], k: number): string =>
    k <= 0
      ? ''
      : `M${pts
          .slice(0, Math.max(2, part(pts.length, k)))
          .map(pt)
          .join('L')}`
  const d = crack(ZIG, lines * 1.6) + crack(SIDE, lines * 2 - 0.7) + crack(BACK, lines * 2 - 0.9)
  const ink = mix(paint.line, '#5a1408', (t - 230) / 150)
  const cracks = (): string => path(d, { ink, w: 4.6 }) + path(d, { ink: '#fff8dc', w: 1.8 })
  const whole = glass(p, t, paint)
  if (apart <= 0)
    return `<clipPath id="${id}"><path d="${SHAPES[p].body}"/></clipPath>${whole}<g clip-path="url(#${id})">${cracks()}</g>`
  const k = apart
  const pale = mix(glow(t, paint.own), '#ffffff', 0.6)
  const bit = (n: number, shape: string, x: number, y: number, turn: number): string =>
    `<clipPath id="${id}${String(n)}"><path d="${shape}"/></clipPath><clipPath id="${id}"><path d="${SHAPES[p].body}"/></clipPath>` +
    put(
      x * k,
      y * k,
      1,
      `<g clip-path="url(#${id}${String(n)})">${whole}<g clip-path="url(#${id})">${path(shape, { ink, w: 6 })}${path(shape, { ink: pale, w: 2.2 })}</g></g>`,
      turn * k,
    )
  const face = glow(t, paint.own)
  return (
    bit(0, left, -w * 0.09, 0, -8) +
    bit(2, right2, w * 0.07, 0, 6) +
    bit(1, right1, w * 0.2, h * 0.1, 21) +
    BITS.map(([x, s, turn], i) => {
      const fall = Math.min(1, k * (1 + (i % 3) * 0.25))
      const y = -h * (0.5 - 0.06 * (i % 4)) * (1 - fall * fall)
      return put(
        x * w * (0.4 + 0.6 * fall),
        y,
        1,
        path(`M${f(-s * 0.6)} 0L${f(-s * 0.1)} ${f(-s)}L${f(s * 0.62)} 0z`, {
          fill: mix(face, '#ffffff', i % 2 ? 0.25 : 0),
          ink,
          w: 1.8,
        }),
        turn * (1 - fall) * 3,
      )
    }).join('')
  )
}
/** Little four-pointed lights round something fine. */
export const sparkles = (x: number, y: number, r: number, k: number): string =>
  k <= 0 || k >= 1
    ? ''
    : Array.from({ length: 7 }, (_, i) => {
        const a = (i / 7) * Math.PI * 2 + 0.4
        const d = r * (0.6 + 0.6 * k)
        const s = (i % 2 ? 5 : 8) * Math.sin(Math.PI * k)
        const [px, py] = [x + Math.cos(a) * d, y + Math.sin(a) * d]
        return path(
          `M${f(px)} ${f(py - s)}Q${f(px)} ${f(py)} ${f(px + s)} ${f(py)}Q${f(px)} ${f(py)} ${f(px)} ${f(py + s)}Q${f(px)} ${f(py)} ${f(px - s)} ${f(py)}Q${f(px)} ${f(py)} ${f(px)} ${f(py - s)}z`,
          { fill: '#ffe98a', ink: '#a86d18', w: 1.2 },
        )
      }).join('')
