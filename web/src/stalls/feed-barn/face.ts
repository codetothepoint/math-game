// What the animals of Feed Barn's faces share (specs/stalls/w04-feed-barn.md FE-01): eyes, mouths, and a straw to sleep on.
import { INK, oval, path } from '../../town-games/draw.ts'

/** The small ones first, each smaller than the next; the last three are big (FE-16). */
export type Animal = 'goat' | 'sheep' | 'pig' | 'donkey' | 'horse' | 'cow' | 'ox'
export type Eyes = 'open' | 'look' | 'wide' | 'glad' | 'shut' | 'squeeze'
export type Mouth = 'calm' | 'open' | 'chew' | 'oh' | 'sad'
export interface Face {
  readonly eyes?: Eyes
  readonly mouth?: Mouth
  /** How far down the jaw is while it chews, from 0 to 1. */
  readonly jaw?: number
  /** A straw in the corner of its mouth. */
  readonly straw?: boolean
  /** Its ears: 0 as they are, 1 all the way up. */
  readonly ears?: number
}
export const n = (v: number): string => String(Math.round(v * 10) / 10)
export const put = (x: number, y: number, inner: string, more = ''): string =>
  `<g transform="translate(${n(x)} ${n(y)})${more}">${inner}</g>`

/** One eye. `iris` colors what is round the pupil; a goat's pupil lies flat. */
export function eye(
  x: number,
  y: number,
  r: number,
  how: Eyes = 'open',
  { lash = false, flat = false, iris = '', lid = '' } = {},
): string {
  if (how === 'shut')
    return (
      path(`M${n(x - r)} ${n(y)}q${n(r)} ${n(r * 0.95)} ${n(r * 2)} 0`, { w: 4 }) +
      (lash
        ? path(
            `M${n(x - r * 0.7)} ${n(y + r * 0.4)}l${n(-r * 0.35)} ${n(r * 0.5)}M${n(x)} ${n(y + r * 0.55)}v${n(r * 0.55)}M${n(x + r * 0.7)} ${n(y + r * 0.4)}l${n(r * 0.35)} ${n(r * 0.5)}`,
            { w: 3 },
          )
        : '')
    )
  if (how === 'glad')
    return path(`M${n(x - r)} ${n(y + r * 0.4)}q${n(r)} ${n(-r * 1.5)} ${n(r * 2)} 0`, { w: 4.4 })
  if (how === 'squeeze')
    return path(
      `M${n(x - r * 0.9)} ${n(y - r * 0.7)}l${n(r * 1.5)} ${n(r * 0.7)}l${n(-r * 1.5)} ${n(r * 0.7)}`,
      { w: 4 },
    )
  const big = how === 'wide' ? 1.22 : 1
  const [dx, dy] = how === 'look' ? [r * 0.42, r * 0.3] : [r * 0.2, r * 0.08]
  const p = how === 'wide' ? 0.46 : 0.62
  return (
    oval(x, y, r * big, r * 1.18 * big, { fill: '#fff', w: 3.4 }) +
    (iris ? oval(x + dx * 0.7, y + dy, r * 0.74, r * 0.86, { fill: iris, w: 0 }) : '') +
    (flat
      ? `<rect x="${n(x + dx * 0.7 - r * 0.56)}" y="${n(y + dy - r * 0.3)}" width="${n(r * 1.12)}" height="${n(r * 0.62)}" rx="${n(r * 0.28)}" fill="${INK}"/>`
      : oval(x + dx, y + dy, r * p, r * p * 1.22, { fill: INK, w: 0 })) +
    oval(x + dx - r * 0.2, y + dy - r * 0.38, r * 0.22, r * 0.26, { fill: '#fff', w: 0 }) +
    (lid
      ? path(`M${n(x - r * 1.05)} ${n(y - r * 0.5)}q${n(r)} ${n(-r)} ${n(r * 2.1)} 0Z`, {
          fill: lid,
          w: 3.2,
        })
      : '') +
    (lash
      ? path(
          `M${n(x - r * 0.9)} ${n(y - r * 0.8)}l${n(-r * 0.5)} ${n(-r * 0.45)}M${n(x - r * 0.3)} ${n(y - r * 1.15)}l${n(-r * 0.2)} ${n(-r * 0.6)}`,
          { w: 3 },
        )
      : '')
  )
}
/** A mouth, its middle at x, y and about 2r wide. */
export function lips(x: number, y: number, r: number, f: Face): string {
  const { mouth = 'calm', jaw = 0 } = f
  const s =
    {
      calm: path(`M${n(x - r)} ${n(y)}q${n(r)} ${n(r * 0.8)} ${n(r * 2)} 0`, { w: 3.6 }),
      sad: path(
        `M${n(x - r * 0.8)} ${n(y + r * 0.4)}q${n(r * 0.8)} ${n(-r * 0.8)} ${n(r * 1.6)} 0`,
        {
          w: 3.6,
        },
      ),
      chew: path(
        `M${n(x - r)} ${n(y + jaw * 3)}q${n(r * 0.5)} ${n(r * (0.9 - jaw * 1.4))} ${n(r)} ${n(r * 0.1)}t${n(r)} ${n(-r * 0.1)}`,
        { w: 3.6 },
      ),
      open:
        path(
          `M${n(x - r)} ${n(y)}q${n(r)} ${n(-r * 0.3)} ${n(r * 2)} 0q${n(-r * 0.1)} ${n(r * 1.5)} ${n(-r)} ${n(r * 1.5)}t${n(-r)} ${n(-r * 1.5)}Z`,
          { fill: '#8e2f3c', w: 3.6 },
        ) + oval(x, y + r * 1.05, r * 0.52, r * 0.32, { fill: '#f28d97', w: 0 }),
      oh: oval(x, y + r * 0.5, r * 0.42, r * 0.5, { fill: '#8e2f3c', w: 3.6 }),
    }[mouth] ?? ''
  return s + (f.straw ? straw(x + r * 0.7, y + 1) : '')
}
const straw = (x: number, y: number): string =>
  path(`M${n(x)} ${n(y)}q16 3 27 -9`, { w: 6.4 }) +
  path(`M${n(x)} ${n(y)}q16 3 27 -9`, { ink: '#f6cf4f', w: 3 }) +
  path(`M${n(x + 26)} ${n(y - 8)}l9 -9M${n(x + 26)} ${n(y - 8)}l11 -2`, { w: 5.6 }) +
  path(`M${n(x + 26)} ${n(y - 8)}l9 -9M${n(x + 26)} ${n(y - 8)}l11 -2`, { ink: '#f6cf4f', w: 2.6 })
