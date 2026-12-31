// The contestants of Science Fair (specs/stalls/w04-science-fair.md SN-01): five kinds of seedling, each upright with one plain tip,
// in pots of many sizes with a big letter and a pair of eyes. An inch is 96 here, and the rim's middle is at 0, 0.
import { box, INK, oval, path, word } from '../../town-games/draw.ts'

export const KINDS = ['bean', 'sunflower', 'corn', 'pea', 'tomato'] as const
export type Kind = (typeof KINDS)[number]
/** What a pot is made of: its color, its shade, its line and its rim. */
const CLAY = [
  ['#e2794a', '#c05c32', '#6b2a12', '#f0935f'],
  ['#4f9ed8', '#377fb6', '#163f63', '#74b8ea'],
  ['#f2bd35', '#d49a18', '#6f4a05', '#ffd45f'],
  ['#a57bd6', '#8459b8', '#3f2368', '#c09ae8'],
  ['#e8718f', '#c84f70', '#6e1c35', '#f893ab'],
  ['#4db6a0', '#33927e', '#11483d', '#74cdb9'],
] as const
/** How wide and how high each size of pot is. */
export const POTS = [
  [66, 50],
  [78, 60],
  [92, 72],
] as const
export type Size = 0 | 1 | 2

export interface Look {
  readonly kind: Kind
  readonly size: Size
  /** Which of the clays. */
  readonly clay: number
  readonly letter: string
}
/** What a plant is up to. All of them are 0 when it only stands there. */
export interface Pose {
  /** How far its tip bends over, in degrees, to the right. */
  readonly bend?: number
  /** Its leaves: 1 is up in the air, -1 down on the rim. */
  readonly arms?: number
  /** A shake of all its leaves, in degrees. */
  readonly shake?: number
  readonly mood?: 'calm' | 'glad' | 'sad' | 'look'
  readonly blink?: boolean
}
const n = (v: number): string => String(Math.round(v * 10) / 10)
const put = (x: number, y: number, turn: number, inner: string, k = 1): string =>
  `<g transform="translate(${n(x)} ${n(y)}) rotate(${n(turn)})${k === 1 ? '' : ` scale(${n(k * 100) === '0' ? '0' : String(Math.round(k * 1000) / 1000)})`}">${inner}</g>`

const LEAF = { fill: '#6cc24a', ink: '#205c1f', w: 3.6 }
const VEIN = { ink: '#3d8f35', w: 2.6 }
const STEM = { ink: '#205c1f', w: 12.5 }
const PITH = { ink: '#7ccf52', w: 6 }

/** A point on the stem, `t` of the way up, and which way it goes there. */
type Along = (t: number) => { readonly x: number; readonly y: number; readonly a: number }
function stemOf(h: number, bend: number): { at: Along; svg: string } {
  const b = (bend * Math.PI) / 180
  // It bends from half way up.
  const at: Along = (t) => {
    if (Math.abs(b) < 0.01 || t < 0.4) return { x: 0, y: -h * t, a: 0 }
    const u = t - 0.4
    const k = b / 0.6
    return {
      x: (h * (1 - Math.cos(k * u))) / k,
      y: -h * 0.4 - (h * Math.sin(k * u)) / k,
      a: (k * u * 180) / Math.PI,
    }
  }
  const d = Array.from({ length: 11 }, (_, i) => {
    const { x, y } = at((i / 10) * Math.max(0.6, 1 - 22 / h))
    return `${i ? 'L' : 'M'}${n(x)} ${n(i ? y : 4)}`
  }).join('')
  return { at, svg: path(d, STEM) + path(d, PITH) }
}

/** A leaf that points up from 0, 0. */
const heart = (w: number, h: number): string =>
  path(
    `M0 0C${n(-w)} ${n(-h * 0.3)} ${n(-w * 0.7)} ${n(-h * 0.86)} 0 ${n(-h)}C${n(w * 0.7)} ${n(-h * 0.86)} ${n(w)} ${n(-h * 0.3)} 0 0Z`,
    LEAF,
  ) + path(`M0 -3V${n(-h * 0.68)}`, VEIN)
const blade = (w: number, h: number): string =>
  path(`M0 0Q${n(-w)} ${n(-h * 0.5)} 0 ${n(-h)}Q${n(w)} ${n(-h * 0.5)} 0 0Z`, LEAF) +
  path(`M0 -4V${n(-h * 0.7)}`, VEIN)
const ragged = (w: number, h: number): string =>
  path(
    `M0 0L${n(-w * 0.8)} ${n(-h * 0.2)}L${n(-w * 0.55)} ${n(-h * 0.36)}L${n(-w)} ${n(-h * 0.56)}L${n(-w * 0.45)} ${n(-h * 0.68)}L0 ${n(-h)}L${n(w * 0.45)} ${n(-h * 0.68)}L${n(w)} ${n(-h * 0.56)}L${n(w * 0.55)} ${n(-h * 0.36)}L${n(w * 0.8)} ${n(-h * 0.2)}Z`,
    LEAF,
  ) + path(`M0 -3V${n(-h * 0.7)}`, VEIN)

/** Its leaves in pairs: how far up, how far they lean, and what one is. */
type Pair = readonly [t: number, lean: number, leaf: string]
interface Growth {
  readonly pairs: readonly Pair[]
  /** What it ends in: its tip is at 0, 0, and what is under that is under it. */
  readonly tip: string
  /** What else is on it. */
  readonly more?: (at: Along) => string
}
const pod =
  path('M0 0Q24 4 25 26Q24 44 12 48Q-4 34 -3 10Z', { ...LEAF, fill: '#8fd860' }) +
  [12, 23, 34]
    .map((y, i) => oval(7 + i * 3.4, y, 5.4, 5.4, { fill: '#c6f08e', ink: '#4f9b3a', w: 2 }))
    .join('')
const fruit = (x: number, y: number): string =>
  path(`M0 0Q${n(x * 0.7)} -3 ${n(x)} ${n(y - 11)}`, { ink: '#205c1f', w: 3.4 }) +
  oval(x, y, 11.5, 10.8, { fill: '#e8432f', ink: '#7c140b', w: 3.2 }) +
  oval(x - 4, y - 4, 3, 2.4, { fill: '#ffa292', w: 0 }) +
  path(`M${n(x - 6)} ${n(y - 10)}l6 2l6 -2l-3 5h-6Z`, { fill: '#4f9b3a', ink: '#205c1f', w: 1.6 })
const GROWS: Readonly<Record<Kind, Growth>> = {
  bean: {
    pairs: [
      [0.42, 62, heart(17, 32)],
      [0.74, 56, heart(24, 40)],
    ],
    tip:
      path('M0 0C-15 12 -12 26 0 32C12 26 15 12 0 0Z', { ...LEAF, fill: '#9be36a' }) +
      path('M0 12V28', VEIN),
  },
  sunflower: {
    pairs: [
      [0.3, 66, heart(19, 38)],
      [0.6, 60, heart(21, 39)],
    ],
    tip:
      path('M0 0Q-9 10 -13 15L-20 8L-20 26Q-12 40 0 40Q12 40 20 26L20 8L13 15Q9 10 0 0Z', {
        fill: '#ffcf33',
        ink: '#8a5a00',
        w: 3.6,
      }) +
      path('M-7 15Q0 26 7 15', { ink: '#d99a08', w: 2.6 }) +
      path('M-20 24Q-10 30 0 26Q10 30 20 24Q18 42 0 44Q-18 42 -20 24Z', LEAF),
  },
  corn: {
    pairs: [
      [0.16, 60, blade(15, 46)],
      [0.44, 50, blade(16, 52)],
      [0.7, 38, blade(14, 46)],
    ],
    tip: path('M0 0Q-10 20 -5 42H5Q10 20 0 0Z', { ...LEAF, fill: '#9be36a' }),
    more: (at) => {
      const { x, y, a } = at(0.36)
      return put(
        x,
        y,
        a + 18,
        path('M2 6Q-1 -26 12 -34Q25 -24 17 8Z', { fill: '#ffd23f', ink: '#8a5a00', w: 3.2 }) +
          path('M5 -14h14M4 -5h15M11 -30V4', { ink: '#d99a08', w: 2 }) +
          path('M1 10Q-6 -8 2 -16Q8 -4 19 -12Q23 2 16 12Z', LEAF),
      )
    },
  },
  pea: {
    pairs: [
      [0.36, 66, heart(16, 27)],
      [0.62, 60, heart(18, 30)],
      [0.84, 48, heart(14, 24)],
    ],
    tip: path('M0 0Q-11 11 -6 22Q0 27 6 22Q11 11 0 0Z', { ...LEAF, fill: '#c6f08e' }),
    more: (at) => {
      const { x, y } = at(0.5)
      return (
        path(`M${n(x)} ${n(y)}q-20 -4 -26 8q-3 11 7 11q8 -2 4 -8`, { ink: '#205c1f', w: 3.4 }) +
        put(x + 3, y + 2, -14, pod, 0.86)
      )
    },
  },
  tomato: {
    pairs: [
      [0.4, 72, ragged(17, 40)],
      [0.72, 58, ragged(17, 38)],
    ],
    tip: path('M0 0L-12 17L-7 19L-10 30H10L7 19L12 17Z', { ...LEAF, fill: '#9be36a' }),
    more: (at) => {
      const { x, y } = at(0.56)
      return put(x, y, 0, fruit(-20, 21) + fruit(21, 17))
    },
  },
}

/** A plant `h` high from the rim to its tip. */
export function growth(
  kind: Kind,
  h: number,
  { bend = 0, arms = 0, shake = 0 }: Pose = {},
): string {
  const { at, svg } = stemOf(h, bend)
  const g = GROWS[kind]
  // A short one's leaves are smaller, so that they have room.
  const k = Math.max(0.6, Math.min(1, h / 165))
  const leaves = g.pairs.map(([t, lean, leaf], i) => {
    const p = at(t)
    const wide = (side: -1 | 1): number => {
      const by = arms >= 0 ? lean * (1 - arms * 0.72) : lean + (118 - lean) * -arms
      return p.a + side * by + shake * (i % 2 ? -1 : 1)
    }
    return put(p.x, p.y, wide(-1), leaf, k) + put(p.x, p.y, wide(1), leaf, k)
  })
  const top = at(1)
  return (
    leaves[0] +
    svg +
    (g.more ? scaledMore(g.more, at, k) : '') +
    leaves.slice(1).join('') +
    put(top.x, top.y, top.a, g.tip, Math.min(1, k * 1.05))
  )
}
/** What hangs on it is as small as its leaves are. */
const scaledMore = (more: (at: Along) => string, at: Along, k: number): string =>
  k === 1
    ? more(at)
    : put(
        0,
        0,
        0,
        more((t) => ({ ...at(t), x: at(t).x / k, y: at(t).y / k })),
        k,
      )

function face(w: number, y: number, { mood = 'calm', blink = false }: Pose): string {
  const x = w * 0.33
  const eye = (s: -1 | 1): string => {
    if (blink || mood === 'glad')
      return path(
        `M${n(s * x - 5)} ${n(y + (mood === 'glad' ? 2 : 0))}q5 ${mood === 'glad' ? '-8' : '4'} 10 0`,
        { w: 3 },
      )
    const [dx, dy] = mood === 'look' ? [2, -2.4] : mood === 'sad' ? [0, 1.8] : [0.6, 0.4]
    return (
      oval(s * x, y, 6.4, 7, { fill: '#fff', w: 2.4 }) +
      oval(s * x + dx, y + dy, 3, 3.6, { fill: INK, w: 0 })
    )
  }
  const brow =
    mood === 'sad'
      ? path(`M${n(-x - 6)} ${n(y - 8)}l10 -4M${n(x + 6)} ${n(y - 8)}l-10 -4`, { w: 2.6 })
      : ''
  return eye(-1) + eye(1) + brow
}
/** Its pot, hanging from the rim, with its letter. SN-07: `big` makes the letter bigger where the pot is drawn small, over its rim if need be, or under its foot where a ring is round the rim (`ringed`). */
export function potOf(
  { size, clay, letter }: Look,
  pose: Pose = {},
  big = 1,
  ringed = false,
): string {
  const [w, h] = POTS[size]
  const [fill, shade, ink, rim] = CLAY[clay % CLAY.length] ?? CLAY[0]
  const [a, b] = [w / 2 - 3, w * 0.35]
  const lip = 15
  // The letter has a plate of its own, as big as the pot has room for.
  const own = Math.min(h - lip - 5, 34)
  const s = Math.max(own, 34 * big * Number(big > 1))
  const middle = lip + (h - lip) / 2 - 0.5
  const mid = ringed ? Math.max(middle, lip + 2 + s / 2) : Math.min(middle, h + 1 - s / 2)
  const plate = Math.max(s * 0.98, 22)
  const name =
    box(-plate / 2, mid - s / 2, plate, s, 6, { fill: '#fffdf4', ink, w: 2.6 }) +
    word(0, mid + s * 0.32, s * 0.9, letter, '#2b2230')
  return (
    path(
      `M${n(-a)} 8L${n(-b)} ${n(h - 6)}Q${n(-b)} ${n(h)} ${n(-b + 7)} ${n(h)}H${n(b - 7)}Q${n(b)} ${n(h)} ${n(b)} ${n(h - 6)}L${n(a)} 8Z`,
      { fill, ink, w: 4 },
    ) +
    path(`M${n(a * 0.62)} 12L${n(b * 0.62)} ${n(h - 3)}H${n(b - 6)}L${n(a - 3)} 12Z`, {
      fill: shade,
      w: 0,
    }) +
    (s > own ? '' : name) +
    box(-w / 2, 0, w, lip, 5, { fill: rim, ink, w: 4 }) +
    face(w, lip + 3, pose) +
    (s > own ? name : '')
  )
}
/** All of one, with an inch of `u`: `h` is in inches. */
export function contestant(
  look: Look,
  h: number,
  u: number,
  pose: Pose = {},
  big = 1,
  ringed = false,
): string {
  return `<g transform="scale(${String(Math.round((u / 96) * 1000) / 1000)})">${growth(look.kind, h * 96, pose)}${potOf(look, pose, big, ringed)}</g>`
}
/** Where a ribbon hangs on a pot, from the middle of its rim: at the right of its letter, but at the ruler on the side away from it. */
export function hookOf(size: Size, ruled: boolean): readonly [number, number] {
  const [w, h] = POTS[size]
  return [(w / 2 - 4) * (ruled ? -1 : 1), h * 0.42]
}
