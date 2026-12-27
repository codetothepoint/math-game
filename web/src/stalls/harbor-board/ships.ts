// The ships in Grace's line (specs/stalls/w04-harbor-board.md HB-01, HB-02), seen from the side with their bows to the left. Each
// lies with the middle of its waterline at 0, 0.
import { box, INK, line, oval, path } from '../../town-games/draw.ts'
import { GIVEN, move, sign } from '../shop/look.ts'
import { widthOf, wrap } from '../bakery/view/writing.js'

/** A ship's size, and what it carries on its side. */
export interface Build {
  readonly w: number
  /** From the water up to the deck. */
  readonly hull: number
  /** Units of the drawing to one of what stands on the deck. */
  readonly k: number
}
export type Mood = 'ok' | 'glad' | 'wow'
export interface Paint {
  readonly hull: string
  readonly low: string
  readonly trim: string
  readonly house: string
  readonly ink: string
}
/** Each given ship has one of these, and a new one is bare wood. */
export const PAINTS: readonly Paint[] = [
  { hull: '#d95b45', low: '#7d2a20', trim: '#ffd9a8', house: '#fff6e0', ink: '#4a1812' },
  { hull: '#2f9c93', low: '#17544f', trim: '#d8f3e6', house: '#fff1cf', ink: '#0f3733' },
  { hull: '#f6b73c', low: '#9a5a12', trim: '#fff3cf', house: '#e9f4fb', ink: '#5e3408' },
  { hull: '#4f86c6', low: '#27497a', trim: '#dcecff', house: '#ffe7d0', ink: '#182e50' },
  { hull: '#8d63c9', low: '#4b2f7c', trim: '#eadcff', house: '#fdf3d8', ink: '#2d1a52' },
  { hull: '#6aa84f', low: '#35612a', trim: '#e6f6d3', house: '#fff6e0', ink: '#1f3c18' },
]
export const BARE: Paint = {
  hull: '#ecd7ae',
  low: '#b99a69',
  trim: '#f8ecd0',
  house: '#f6e8c9',
  ink: '#6f5636',
}
export const KINDS = ['tug', 'freighter', 'sail', 'ferry', 'fishing'] as const
export type KindOf = (typeof KINDS)[number]
export const CREW = ['cat', 'frog', 'bear', 'duck', 'rabbit'] as const
export type Captain = (typeof CREW)[number]

const n = (v: number): string => String(Math.round(v * 10) / 10)

/** The captain, from the shoulders up, standing on y = 0: about 44 wide and 50 tall. */
function captain(who: Captain, mood: Mood): string {
  const [fur, dark] = {
    cat: ['#f0a04b', '#8a4a12'],
    frog: ['#7cc36a', '#2e6a2a'],
    bear: ['#a8744a', '#54331a'],
    duck: ['#ffe37a', '#96690a'],
    rabbit: ['#efe6e2', '#8a7a78'],
  }[who] as [string, string]
  const ears = {
    cat: path('M-16 -32L-18 -48L-5 -40ZM16 -32L18 -48L5 -40Z', { fill: fur, ink: dark, w: 3 }),
    frog: '',
    bear:
      oval(-14, -38, 6, 6, { fill: fur, ink: dark, w: 3 }) +
      oval(14, -38, 6, 6, { fill: fur, ink: dark, w: 3 }),
    duck: '',
    rabbit: path('M-14 -34Q-24 -58 -14 -58Q-6 -56 -6 -38ZM14 -34Q24 -58 14 -58Q6 -56 6 -38Z', {
      fill: fur,
      ink: dark,
      w: 3,
    }),
  }[who]
  const eye = (x: number): string =>
    mood === 'glad'
      ? path(`M${n(x - 4)} -22q4 -6 8 0`, { w: 2.6 })
      : oval(x, -23, mood === 'wow' ? 5.5 : 4.4, mood === 'wow' ? 6.5 : 5, { fill: '#fff', w: 2 }) +
        oval(x - (mood === 'wow' ? 0 : 1), -23, 2, 2.6, { fill: INK, w: 0 })
  const mouth =
    who === 'duck'
      ? path('M-9 -15Q0 -20 9 -15Q0 -8 -9 -15Z', { fill: '#f08a2c', ink: '#8a4408', w: 2 })
      : mood === 'wow'
        ? oval(0, -11, 3.6, 4.4, { fill: '#7a2a2a', w: 2 })
        : path(mood === 'glad' ? 'M-6 -14q6 8 12 0Z' : 'M-5 -13q5 4 10 0', {
            fill: mood === 'glad' ? '#c2453e' : 'none',
            w: 2.4,
          })
  return (
    ears +
    path('M-20 4Q-20 -8 0 -8T20 4Z', { fill: '#2f4674', ink: '#14233f', w: 3 }) +
    oval(0, -22, 20, 17, { fill: fur, ink: dark, w: 3 }) +
    (who === 'bear' || who === 'rabbit' ? oval(0, -14, 8, 6, { fill: '#f7ead8', w: 0 }) : '') +
    eye(-8) +
    eye(8) +
    mouth +
    // The cap, a little to one side.
    path('M-15 -35Q-14 -48 2 -47T16 -36Q0 -41 -15 -35Z', {
      fill: '#fffdf4',
      ink: '#2b2230',
      w: 3,
    }) +
    path('M-17 -34Q0 -41 18 -35L16 -31Q0 -36 -15 -30Z', { fill: '#2f4674', ink: '#14233f', w: 2.4 })
  )
}

const cabin = (x: number, y: number, w: number, h: number, p: Paint): string =>
  box(x, y, w, h, 6, { fill: p.house, ink: p.ink, w: 4 }) +
  box(x - 5, y - 6, w + 10, 11, 5, { fill: p.hull, ink: p.ink, w: 3.6 })
/** A window with the captain in it. */
const helm = (x: number, y: number, who: Captain, mood: Mood, p: Paint): string =>
  box(x - 24, y - 42, 48, 42, 8, { fill: '#7fb6cf', ink: p.ink, w: 3.6 }) +
  move(x, y, captain(who, mood), ' scale(.8)') +
  box(x - 27, y - 3, 54, 8, 4, { fill: p.trim, ink: p.ink, w: 3 })
const funnel = (x: number, y: number, w: number, h: number, p: Paint): string =>
  path(
    line([
      [x - w / 2, y],
      [x - w / 2 + 2, y - h],
      [x + w / 2 - 2, y - h],
      [x + w / 2, y],
    ]),
    { fill: p.hull, ink: p.ink, w: 4 },
  ) +
  box(x - w / 2 + 1, y - h * 0.74, w - 2, h * 0.2, 0, { fill: p.trim, w: 0 }) +
  box(x - w / 2 - 2, y - h - 3, w + 4, 10, 4, { fill: p.ink, w: 0 })

/** What stands on each deck, on y = 0, about 170 wide and 105 tall; and where its horn is. */
function deck(kind: KindOf, who: Captain, mood: Mood, p: Paint): string {
  if (kind === 'tug')
    return funnel(44, 0, 30, 92, p) + cabin(-42, -64, 66, 64, p) + helm(-9, -10, who, mood, p)
  if (kind === 'freighter')
    return (
      [
        [-82, 0, '#e2ac6c'],
        [-46, 0, '#c98d52'],
        [-64, -32, '#e2ac6c'],
      ]
        .map(([x, y, c]) =>
          move(
            Number(x),
            Number(y),
            box(0, -32, 34, 32, 3, { fill: String(c), ink: '#7a4522', w: 3.4 }) +
              path('M5 -11h24M5 -21h24', { ink: '#a8703a', w: 2.4 }),
          ),
        )
        .join('') +
      funnel(74, 0, 22, 84, p) +
      cabin(0, -62, 58, 62, p) +
      helm(29, -10, who, mood, p)
    )
  if (kind === 'sail')
    return (
      path('M-10 0V-112', { ink: '#7a4522', w: 7 }) +
      path('M-4 -108Q54 -76 62 -34L-4 -34Z', { fill: '#fffdf4', ink: p.ink, w: 4 }) +
      path('M-4 -84Q30 -68 45 -60M-4 -60Q30 -52 55 -50', { ink: p.hull, w: 7 }) +
      path('M-17 -104Q-56 -66 -74 -20L-17 -24Z', { fill: p.trim, ink: p.ink, w: 4 }) +
      move(34, 0, captain(who, mood), ' scale(.74)') +
      box(8, -6, 54, 8, 4, { fill: p.house, ink: p.ink, w: 3.4 })
    )
  if (kind === 'ferry')
    return (
      funnel(20, -58, 18, 32, p) +
      funnel(52, -58, 18, 32, p) +
      cabin(-76, -56, 156, 56, p) +
      [4, 32, 60].map((x) => oval(x, -26, 9, 9, { fill: '#a8dcef', ink: p.ink, w: 3.2 })).join('') +
      helm(-44, -8, who, mood, p)
    )
  return (
    path('M54 0L54 -96M54 -90L-4 -60', { ink: '#7a4522', w: 6 }) +
    path('M20 -72V-46', { ink: INK, w: 2.4 }) +
    // The day's catch.
    path('M20 -46Q9 -34 20 -18Q31 -34 20 -46ZM20 -20L12 -8H28Z', {
      fill: '#8fc7dd',
      ink: '#2c5a70',
      w: 3,
    }) +
    oval(18, -37, 2, 2, { fill: INK, w: 0 }) +
    cabin(-66, -60, 62, 60, p) +
    helm(-35, -9, who, mood, p) +
    oval(76, -12, 11, 12, { fill: '#e8628f', ink: '#7a2244', w: 3.4 })
  )
}
/** Where the steam comes out when it toots, from the middle of the deck. */
export const HORN: Readonly<Record<KindOf, readonly [number, number]>> = {
  tug: [44, -100],
  freighter: [74, -92],
  sail: [48, -44],
  ferry: [36, -98],
  fishing: [-35, -72],
}

/** How far the bow and the stern go past the panel with the number, in hulls. */
export const BOW = 0.38
export const STERN = 0.15

const hullShape = ({ w, hull: h }: Build): string => {
  const [l, r] = [-w / 2, w / 2]
  return (
    `M${n(l)} ${n(-h * 1.13)}Q${n(l + h * 0.5)} ${n(-h * 0.98)} ${n(l + h * 1.2)} ${n(-h)}H${n(r - h * 0.5)}` +
    `Q${n(r - h * 0.2)} ${n(-h)} ${n(r)} ${n(-h * 1.08)}L${n(r - h * 0.1)} ${n(-h * 0.1)}Q${n(r - h * 0.12)} ${n(h * 0.17)} ${n(r - h * 0.34)} ${n(h * 0.17)}` +
    `H${n(l + h * 0.62)}Q${n(l + h * 0.36)} ${n(h * 0.16)} ${n(l + h * 0.27)} ${n(-h * 0.2)}Z`
  )
}
/** Its hull, with nothing on its side yet: `side` goes over it. */
function hull(b: Build, p: Paint, bare: boolean, anchor: boolean): string {
  const { w, hull: h } = b
  const [l, r] = [-w / 2, w / 2]
  const planks = [0.72, 0.44, 0.16]
    .map((y, i) => `M${n(l + h * (0.13 + i * 0.06))} ${n(-h * y)}H${n(r - h * 0.07)}`)
    .join('')
  return (
    path(hullShape(b), { fill: p.hull, w: 0 }) +
    // Under the water it is another color, which shows once it lies on the sand.
    path(
      `M${n(l + h * 0.27)} ${n(-h * 0.16)}H${n(r - h * 0.1)}Q${n(r - h * 0.12)} ${n(h * 0.17)} ${n(r - h * 0.34)} ${n(h * 0.17)}H${n(l + h * 0.62)}Q${n(l + h * 0.36)} ${n(h * 0.16)} ${n(l + h * 0.27)} ${n(-h * 0.16)}Z`,
      { fill: p.low, w: 0 },
    ) +
    (bare ? path(planks, { ink: '#cfb27e', w: 2.6 }) : '') +
    path(hullShape(b), { ink: p.ink, w: 4.6 }) +
    path(
      `M${n(l + h * 0.08)} ${n(-h * 0.98)}Q${n(l + h * 0.5)} ${n(-h * 0.86)} ${n(l + h * 1.2)} ${n(-h * 0.88)}H${n(r - h * 0.5)}Q${n(r - h * 0.2)} ${n(-h * 0.88)} ${n(r - h * 0.03)} ${n(-h * 0.95)}`,
      { ink: p.trim, w: Math.max(3, h * 0.06) },
    ) +
    // The anchor, at the bow, where no flag hangs over it.
    (anchor
      ? move(
          l + h * 0.26,
          -h * 0.68,
          path('M0 -9V9M-6 -4H6M-8 3Q-7 10 0 10T8 3', { ink: p.ink, w: 2.8 }),
          ` scale(${n(Math.max(0.5, h / 110))})`,
        )
      : '')
  )
}
/** A flag on a short pole at the stern. `dip` lowers it, from 0 to 1. */
function ensign({ w, hull: h, k }: Build, p: Paint, dip: number): string {
  const x = w / 2 - h * 0.1
  const top = -h - 62 * k
  const y = top + dip * 36 * k
  const s = 24 * k
  return (
    path(`M${n(x)} ${n(-h * 1.02)}V${n(top)}`, { ink: '#7a4522', w: Math.max(2.4, 4.5 * k) }) +
    path(
      `M${n(x)} ${n(y)}q${n(s * 0.5)} ${n(-s * 0.3)} ${n(s)} 0v${n(s * 0.72)}q${n(-s * 0.5)} ${n(-s * 0.3)} ${n(-s)} 0Z`,
      { fill: p === BARE ? '#fffdf4' : p.hull, ink: p.ink, w: Math.max(2, 3 * k) },
    )
  )
}
export interface Looks {
  readonly kind: KindOf
  readonly who: Captain
  readonly paint: Paint
}
/** A ship and what is on its deck. `side` is what its hull says, and `words` its number on a flag, as lines. */
export function ship(
  b: Build,
  { kind, who, paint: p }: Looks,
  side: string,
  { mood = 'ok', dip = 0, words = null }: { mood?: Mood; dip?: number; words?: Words | null } = {},
): string {
  const { w, hull: h, k } = b
  const bare = p === BARE
  const up = words
    ? banner(b, words, who, mood, p)
    : move(h * 0.08, -h * 0.98, deck(kind, who, mood, p), ` scale(${k.toFixed(3)})`)
  const ports =
    words && words.foot > 0.6
      ? [0.3, 0.5, 0.7]
          .map((x) =>
            oval(-w / 2 + h * 0.3 + (w - h * 0.5) * x, -h * 0.4, h * 0.11, h * 0.11, {
              fill: '#a8dcef',
              ink: p.ink,
              w: 3,
            }),
          )
          .join('')
      : ''
  return (
    ensign(b, p, dip) +
    (words ? '' : up) +
    hull(b, p, bare, !words) +
    ports +
    side +
    (words ? up : '')
  )
}

export interface Words {
  readonly lines: readonly string[]
  readonly size: number
  /** How low the flag hangs over the hull, in hulls from the water. */
  readonly foot: number
}
/** HB §4: a number in words, on a flag of its own between two masts. It hangs down over the hull's edge, never over water. */
function banner(
  b: Build,
  { lines, size, foot: low }: Words,
  who: Captain,
  mood: Mood,
  p: Paint,
): string {
  const { hull: h } = b
  const lh = size * 1.12
  const high = lines.length * lh + size * 0.55
  const wide = bannerWide(lines, size)
  const foot = -h * low
  const top = foot - high
  const [l, r] = [-wide / 2, wide / 2]
  return (
    move(0, top + 3, captain(who, mood), ` scale(${Math.min(1, b.k * 0.95).toFixed(2)})`) +
    path(`M${n(l + 5)} ${n(foot + 4)}V${n(top - 8)}M${n(r - 5)} ${n(foot + 4)}V${n(top - 8)}`, {
      ink: '#7a4522',
      w: 6,
    }) +
    path(
      `M${n(l)} ${n(top)}Q${n(l / 2)} ${n(top + 7)} 0 ${n(top)}T${n(r)} ${n(top)}V${n(foot)}Q${n(r / 2)} ${n(foot - 7)} 0 ${n(foot)}T${n(l)} ${n(foot)}Z`,
      { fill: '#fffaf0', ink: p.ink, w: 4 },
    ) +
    lines.map((t, i) => sign(0, top + size * 0.28 + lh * (i + 0.5), t, size, GIVEN)).join('')
  )
}
export const bannerWide = (lines: readonly string[], size: number): number =>
  Math.max(...lines.map((t) => widthOf(t, size, 700))) + size * 1.1
/** Where a line of words breaks: after the comma, and after "hundred". */
export const broken = (text: string): string[] =>
  text.replace(/, | hundred /g, (m) => (m === ', ' ? ',|' : ' hundred|')).split('|')
/** A number in words on as few lines as fit: all of it, or broken at its comma, or after "hundred" too, or as it falls. */
export function fitted(text: string, wide: number, size: number): string[] {
  const ways = [[text], text.split(/(?<=,) /), broken(text)]
  return ways.find((r) => r.every((t) => widthOf(t, size, 700) <= wide)) ?? wrap(text, wide, size)
}
