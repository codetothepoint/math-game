// The hilly road of specs/stalls/w04-weigh-station.md WS-01: a wave, with a dip at every whole step and a top exactly halfway
// between two. Everything here is drawn from one `Lie`, so that coming closer to a hill is only another one (WS-10).
import { box, INK, line, oval, path } from '../../town-games/draw.ts'
import { lerp } from '../../town-games/stage.ts'
import { sign } from '../shop/look.ts'
import { comma } from '../shop/tens.ts'

/** How a road lies on the screen. */
export interface Lie {
  /** Where the first dip is, how far it is from dip to dip, and the front edge of the road in the dips. */
  readonly x: number
  readonly u: number
  readonly base: number
  /** How high the hills are, and how deep the road is, seen from a little above. */
  readonly high: number
  readonly deep: number
  /** Units of the screen to one of a truck's. */
  readonly k: number
}
export const between = (a: Lie, b: Lie, t: number): Lie => ({
  x: lerp(a.x, b.x, t),
  u: lerp(a.u, b.u, t),
  base: lerp(a.base, b.base, t),
  high: lerp(a.high, b.high, t),
  deep: lerp(a.deep, b.deep, t),
  k: lerp(a.k, b.k, t),
})
const n = (v: number): string => String(Math.round(v * 10) / 10)

/** The hill at `d` dips from the first, from 0 to 1. Past the ends the road goes on level. */
export function rise(d: number, dips: number): number {
  const at = Math.max(-0.5, Math.min(dips - 0.5, d))
  return ((1 - Math.cos(2 * Math.PI * at)) / 2) ** 1.7
}
export const xAt = (l: Lie, d: number): number => l.x + d * l.u
export const yAt = (l: Lie, d: number, dips: number): number => l.base - l.high * rise(d, dips)
/** How a truck stands there, in degrees: over both its axles. */
export function leans(l: Lie, d: number, dips: number): number {
  const half = (26 * l.k) / l.u
  const up = yAt(l, d + half, dips) - yAt(l, d - half, dips)
  return (Math.atan2(up, 52 * l.k) * 180) / Math.PI
}

export interface Green {
  readonly back: string
  readonly front: string
  readonly tuft: string
}
/** The road over its hills, down to `bottom`, from `left` to `right`. */
export function hills(
  l: Lie,
  dips: number,
  left: number,
  right: number,
  bottom: number,
  c: Green,
): string {
  const top: [number, number][] = []
  const each = Math.max(7, l.u / 18)
  for (let x = left; x < right + each; x += each) top.push([x, yAt(l, (x - l.x) / l.u, dips)])
  const down = (by: number): [number, number][] => top.map(([x, y]) => [x, y + by])
  const fill = (from: [number, number][], to: number, colour: string, w = 3.5): string =>
    path(line([...from, [right + 20, to], [left - 20, to]]), { fill: colour, w })
  const verge = Math.max(5, l.deep * 0.2)
  let tufts = ''
  const gap = Math.max(46, l.u * 0.31)
  for (let i = Math.floor((left - l.x) / gap); l.x + i * gap < right; i++) {
    const x = l.x + (i + 0.37) * gap
    const y = yAt(l, (x - l.x) / l.u, dips) + 20 + ((i * 29) % 23) + l.high * 0.16
    if (y < bottom - 6 && Math.abs(((x - l.x) / l.u + 0.5) % 1) - 0.5 !== 0)
      tufts += `M${n(x - 6)} ${n(y - 7)}q3 1 4 7q0 -8 4 -10q-1 6 0 10q2 -5 6 -6`
  }
  return (
    fill(down(-l.deep - verge), bottom, c.back) +
    fill(down(-l.deep), bottom, '#767b8c', 3) +
    path(line(down(-l.deep * 0.52), false), {
      ink: '#f6e6b4',
      w: Math.max(2, l.deep * 0.08),
      more: `stroke-dasharray="${n(l.deep * 0.5)} ${n(l.deep * 0.5)}"`,
    }) +
    fill(top, bottom, c.front) +
    path(tufts, { ink: c.tuft, w: 3 })
  )
}
const tree = (x: number, y: number, k: number, kind: number): string =>
  `<g transform="translate(${n(x)} ${n(y)}) scale(${k.toFixed(2)})">` +
  (kind === 2
    ? // A bush with flowers.
      path('M-26 0Q-36 -20 -18 -24Q-8 -40 8 -30Q28 -32 26 -14Q34 0 22 0Z', {
        fill: '#5fae5a',
        ink: '#2f6b35',
        w: 3.5,
      }) +
      oval(-12, -14, 4, 4, { fill: '#ffb3c4', w: 0 }) +
      oval(4, -21, 4, 4, { fill: '#fff', w: 0 }) +
      oval(15, -9, 4, 4, { fill: '#ffb3c4', w: 0 })
    : path('M-5 0V-26H5V0Z', { fill: '#a86a3c', ink: '#5c3518', w: 3.5 }) +
      (kind
        ? path('M-26 -20L0 -84L26 -20Z', { fill: '#4a9a5c', ink: '#24573a', w: 3.5 }) +
          path('M-12 -34L-3 -56', { ink: '#79bd80', w: 5 })
        : path(
            'M-22 -22Q-38 -34 -26 -50Q-28 -74 -4 -74Q18 -82 24 -60Q40 -44 26 -28Q14 -16 -22 -22Z',
            { fill: '#66b65c', ink: '#2f6b35', w: 3.5 },
          ) + path('M-16 -46Q-18 -62 -4 -64', { ink: '#94d587', w: 5 }))) +
  '</g>'
/** Trees and bushes where a road's grass has room for them, between `top` and `bottom`. They go by with the hills. */
export function trees(
  l: Lie,
  dips: number,
  left: number,
  right: number,
  top: number,
  bottom: number,
  odd: number,
): string {
  const room = bottom - top
  if (room < 44) return ''
  let s = ''
  for (let i = -8; i < dips * 2 + 4; i++) {
    const hash = (((i + 40) * 53 + odd * 29) % 17) / 17
    const x = l.x + (i * 0.5 + 0.12 + hash * 0.3) * l.u
    if (x < left - 40 || x > right + 40 || hash < 0.3) continue
    const kind = Math.floor(hash * 23) % 3
    const tall = kind === 2 ? 40 : 88
    const k = Math.min(1, (room * 0.86) / tall)
    if (k < 0.45) continue
    s += tree(x, top + tall * k + (room - tall * k) * (0.15 + 0.7 * ((hash * 7) % 1)), k, kind)
  }
  return s
}
/** Guillermo's station, as it stands in the town: a long low shed with a roof like a wave, and a dial over its door. 162 high. */
export const station =
  box(-92, -74, 184, 74, 4, { fill: '#fff6e0', ink: '#6e4a2a', w: 4 }) +
  box(-92, -20, 184, 20, 3, { fill: '#2f9c93', ink: '#6e4a2a', w: 4 }) +
  box(-80, -58, 36, 26, 4, { fill: '#cdeefa', ink: '#6e4a2a', w: 3.5 }) +
  box(44, -58, 36, 26, 4, { fill: '#cdeefa', ink: '#6e4a2a', w: 3.5 }) +
  box(-26, -62, 52, 62, 4, { fill: '#8a5a34', ink: '#4c2d15', w: 4 }) +
  path('M0 -60V-2', { ink: '#4c2d15', w: 3 }) +
  path('M-104 -72V-86Q-78 -86 -65 -98T-26 -110T13 -98T52 -86T104 -98V-72Z', {
    fill: '#d95b45',
    ink: '#7a2a1a',
    w: 4,
  }) +
  oval(0, -118, 44, 44, { fill: '#fbc84a', ink: '#7d4a0c', w: 4 }) +
  oval(0, -118, 34, 34, { fill: '#fffdf6', ink: '#7d4a0c', w: 3 }) +
  path('M-26 -118h6M26 -118h-6M0 -144v6M-18 -136l4 4M18 -136l-4 4', { ink: '#7d4a0c', w: 3 }) +
  path('M0 -118L15 -134', { ink: '#d95b45', w: 5 }) +
  oval(0, -118, 4, 4, { fill: INK, w: 0 })
/** The puddle at the bottom of a dip. */
export function puddle(l: Lie, k: number, big = 0): string {
  const [x, y] = [xAt(l, k), l.base - l.deep * 0.44]
  const rx = Math.min(l.u * 0.27, l.k * 50) * (1 + big * 0.12)
  const ry = l.deep * (0.27 + big * 0.05)
  return (
    oval(x, y, rx, ry, { fill: '#6cc3ea', ink: '#2f7ea6', w: 2.6 }) +
    path(
      `M${n(x - rx * 0.55)} ${n(y - ry * 0.3)}h${n(rx * 0.6)}M${n(x + rx * 0.1)} ${n(y + ry * 0.35)}h${n(rx * 0.4)}`,
      {
        ink: '#d8f2fc',
        w: 2.4,
      },
    )
  )
}
export const signWide = (text: string, size: number): number =>
  text.length * size * 0.56 + size * 0.8
/** The sign in a dip, hanging under the road: its number, and whether a tow truck may be put there. */
export function dipSign(
  x: number,
  y: number,
  at: number,
  size: number,
  rim: string,
  lit = false,
  most = Infinity,
): string {
  const text = comma(at)
  const [w, h] = [Math.min(most, signWide(text, size)), size * 1.45]
  return (
    path(
      `M${n(x - w * 0.27)} ${n(y + h - 2)}v${n(size * 0.42)}M${n(x + w * 0.27)} ${n(y + h - 2)}v${n(size * 0.42)}`,
      {
        ink: '#7a4522',
        w: 5,
      },
    ) +
    box(x - w / 2, y, w, h, 8, { fill: lit ? '#fff2ae' : '#fffaf0', ink: rim, w: lit ? 5 : 4 }) +
    sign(x, y + h / 2, text, size)
  )
}
/** How wide the plate under a hilltop's sign is. */
export const topWide = (name: string, size: number): number =>
  name.length * size * 0.52 + size * 0.5
/**
 * WS-05: a road sign that shows a truck on the very top, and which way it goes from there. Its middle is at x, y, and it is s wide.
 * Under it a plate, `w` wide, says where that is, in letters of `size`; or `over` it, and then the sign is lower by as much.
 */
export function topSign(
  x: number,
  y: number,
  s: number,
  {
    name,
    size,
    w,
    over,
  }: {
    readonly name: string
    readonly size: number
    readonly w: number
    readonly over: boolean
  },
): string {
  const high = size * 1.24
  const top = over ? y - s * 0.33 : y + s * 0.34
  return (
    `<g transform="translate(${n(x)} ${n(over ? y + high : y)}) scale(${(s / 78).toFixed(3)})">` +
    path('M0 20V42', { ink: '#5b5563', w: 6 }) +
    box(-39, -26, 78, 50, 9, { fill: '#ffd23f', ink: INK, w: 4 }) +
    path('M-32 17Q-14 17 -7 6T7 6Q14 17 32 17', { ink: INK, w: 4.6 }) +
    path('M-13 -5v-9h13v-6h6.4l4 6.4h3v8.6Z', { fill: INK, w: 2 }) +
    oval(-7, -3.4, 4, 4, { fill: INK, ink: '#ffd23f', w: 1.8 }) +
    oval(8, -3.4, 4, 4, { fill: INK, ink: '#ffd23f', w: 1.8 }) +
    path('M18 -10Q29 -8 30 6M23.6 1L30.4 8L34.6 0', { ink: '#c23b14', w: 4.6 }) +
    '</g>' +
    box(x - w / 2, top, w, high, 5, { fill: '#ffd23f', ink: INK, w: 2.6 }) +
    sign(x, top + size * 0.6, name, size, INK)
  )
}
/** The sign beside a stuck truck, on a pole behind the road at x, y; `up` is how high its board is. */
export function marker(
  x: number,
  y: number,
  up: number,
  at: number,
  size: number,
  rim: string,
): string {
  const text = comma(at)
  const [w, h] = [signWide(text, size), size * 1.4]
  return (
    path(`M${n(x)} ${n(y)}V${n(y - up)}`, { w: 7 }) +
    path(`M${n(x)} ${n(y)}V${n(y - up)}`, { ink: '#fffaf0', w: 2.6 }) +
    box(x - w / 2, y - up - h, w, h, 8, { fill: '#fffaf0', ink: rim, w: 4 }) +
    sign(x, y - up - h / 2, text, size)
  )
}
const round = (x: number, y: number, rx: number, ry: number): string =>
  `M${n(x - rx)} ${n(y)}a${n(rx)} ${n(ry)} 0 1 1 ${n(rx * 2)} 0a${n(rx)} ${n(ry)} 0 1 1 ${n(-rx * 2)} 0Z`
/**
 * The fog on a road (WS-01): a cloud on every slope, so that only the tops and the dips look out. In two parts, the slopes that
 * go up to the right and those that go down, which drift apart as it lifts.
 */
export function fog(l: Lie, dips: number, seed: number): readonly [string, string] {
  // From the dip's end of a slope to the top's: how far along it, in dips, how high over the road, and how big.
  const puffs = [
    [0.115, 0.1, 0.062],
    [0.165, -0.06, 0.082],
    [0.2, 0.12, 0.088],
    [0.25, -0.02, 0.1],
    [0.295, 0.12, 0.088],
    [0.33, -0.06, 0.082],
    [0.385, 0.06, 0.06],
  ] as const
  const tall = Math.max(1, (l.deep * 0.98) / (l.u * 0.155))
  const part = (way: 1 | -1): string => {
    let [edge, low, high] = ['', '', '']
    // No slope goes down into the first dip.
    for (let k = way < 0 ? 1 : 0; k < dips; k++) {
      puffs.forEach(([along, over, big], j) => {
        const odd = (((k * 2 + (way + 1) / 2) * 37 + j * 17 + seed) % 7) / 7 - 0.5
        const x = xAt(l, k + way * (along + odd * 0.02))
        const y = yAt(l, k + way * along, dips) - l.deep * 0.5 - over * l.u * 0.36
        const [rx, ry] = [big * l.u * 1.24, big * l.u * (0.8 + odd * 0.12) * tall]
        edge += round(x, y, rx + 3, ry + 3)
        low += round(x, y, rx, ry)
        high += round(x - rx * 0.05, y - ry * 0.16, rx * 0.93, ry * 0.84)
      })
    }
    return (
      path(edge, { fill: '#9dbfd4', w: 0 }) +
      path(low, { fill: '#d5e4ef', w: 0 }) +
      path(high, { fill: '#fbfdfe', w: 0 })
    )
  }
  return [part(1), part(-1)]
}
/** Where a truck stopped, where its number is on every card already: a flag in its colour. */
export const pennant = (x: number, y: number, up: number, fill: string): string =>
  path(`M${n(x)} ${n(y)}V${n(y - up)}`, { w: 6 }) +
  path(`M${n(x)} ${n(y - up)}h22l-6 7l6 7h-22Z`, { fill, w: 3 })
/** Two waves for "is about": the game's letters don't have the sign. */
export const about = (x: number, y: number, size: number, ink: string): string => {
  const [w, h] = [size * 0.24, size * 0.15]
  const wave = (dy: number): string =>
    `M${n(x - w)} ${n(y + dy + h * 0.4)}q${n(w * 0.5)} ${n(-h * 1.7)} ${n(w)} ${n(-h * 0.4)}t${n(w)} ${n(-h * 0.4)}`
  return path(wave(-size * 0.11) + wave(size * 0.13), { ink, w: size * 0.115 })
}
