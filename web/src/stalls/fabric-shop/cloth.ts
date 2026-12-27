// The cloth in the Fabric Shop (specs/stalls/w04-fabric-shop.md FB-03): flat on the table, and wound round a neck.
import { box, oval, path } from '../../town-games/draw.ts'
import { frac, move } from '../shop/look.ts'

/** Its ground, its pattern and its edge, and what the pattern is, so that no two are told apart by color alone. */
export interface Cloth {
  readonly base: string
  readonly mark: string
  readonly edge: string
  readonly pattern: 'dots' | 'lines' | 'stripes' | 'plain' | 'checks' | 'zigzag'
}
export const CLOTHS: readonly Cloth[] = [
  { base: '#f58fa5', mark: '#fff1f4', edge: '#8a2f48', pattern: 'dots' },
  { base: '#7cc7e8', mark: '#ffffff', edge: '#1f4a6b', pattern: 'lines' },
  { base: '#fbd05a', mark: '#e8892f', edge: '#7d4a0c', pattern: 'stripes' },
  { base: '#8fd08a', mark: '#fdf6c9', edge: '#2f6a2f', pattern: 'zigzag' },
  { base: '#b590e4', mark: '#e2d0fa', edge: '#4a2a78', pattern: 'checks' },
  { base: '#f2905a', mark: '#ffd9b8', edge: '#7a360b', pattern: 'plain' },
]
const n = (v: number): string => v.toFixed(1)

function pattern({ mark, pattern: p }: Cloth, w: number, h: number): string {
  let d = ''
  if (p === 'dots') {
    let dots = ''
    for (let i = 0; i * 13 < w - 18; i++)
      dots += oval(11 + i * 13, h * (i % 2 ? 0.5 : 0.22), 4, 4, { fill: mark, w: 0 })
    for (let i = 0; i * 26 < w - 18; i++)
      dots += oval(11 + i * 26, h * 0.78, 4, 4, { fill: mark, w: 0 })
    return dots
  }
  if (p === 'lines') {
    for (const k of [0.22, 0.5, 0.78]) d += `M5 ${n(h * k)}H${n(w - 5)}`
    return path(d, { ink: mark, w: 6 })
  }
  if (p === 'stripes') {
    for (let x = 12; x < w - 6; x += 20) d += `M${n(x)} 5V${n(h - 5)}`
    return path(d, { ink: mark, w: 6 })
  }
  if (p === 'zigzag') {
    const step = (w - 12) / Math.max(1, Math.round((w - 12) / 26))
    for (const k of [0.3, 0.74]) {
      d += `M6 ${n(h * k)}`
      for (let x = 6; x < w - 7; x += step) d += `l${n(step / 2)} -11l${n(step / 2)} 11`
    }
    return path(d, { ink: mark, w: 4.5 })
  }
  if (p === 'checks') {
    for (let x = 16; x < w - 8; x += 24) d += `M${n(x)} 4V${n(h - 4)}`
    for (const k of [0.28, 0.72]) d += `M4 ${n(h * k)}H${n(w - 4)}`
    return path(d, { ink: mark, w: 7, more: 'opacity=".8"' })
  }
  return path(`M8 10H${n(w - 8)}M8 ${n(h - 10)}H${n(w - 8)}`, {
    ink: mark,
    w: 3.5,
    more: 'stroke-dasharray="9 8"',
  })
}
/** How big a scrap's label is for its number. */
export const label = (size: number) => ({ w: size * 1.35 + 12, h: size * 2.2 + 12 })
/** The label, from its own top left corner. */
export function tab(c: Cloth, length: readonly [number, number], size: number): string {
  const l = label(size)
  return (
    box(0, 0, l.w, l.h, 8, { fill: '#fffdf6', ink: c.edge, w: 3 }) +
    frac(l.w / 2, l.h / 2, length, size)
  )
}
/** A scrap from its top left corner, with its length written on it. */
export function scrap(
  c: Cloth,
  w: number,
  h: number,
  length: readonly [number, number],
  size: number,
): string {
  const l = label(size)
  return (
    box(0, 0, w, h, 6, { fill: c.base, w: 0 }) +
    pattern(c, w, h) +
    box(0, 0, w, h, 6, { ink: c.edge, w: 4 }) +
    move((w - l.w) / 2, (h - l.h) / 2, tab(c, length, size))
  )
}
/** One turn of it round a neck: `half` its width, its lower edge at y = 0. */
export function turn(c: Cloth, half: number, h: number): string {
  const t = h - 5
  const mid = -t / 2
  const across = `M${n(-half + 10)} ${n(mid)}Q0 ${n(mid + 11)} ${n(half - 10)} ${n(mid - 2)}`
  const dash: Readonly<Record<Cloth['pattern'], readonly [w: number, dash: string]>> = {
    dots: [7, '0.1 14'],
    lines: [6, 'none'],
    stripes: [t * 0.62, '6 13'],
    zigzag: [9, '5 8'],
    checks: [t * 0.5, '9 9'],
    plain: [3.5, '9 8'],
  }
  const [w, dashes] = dash[c.pattern]
  const flat = c.pattern === 'stripes' || c.pattern === 'checks' || c.pattern === 'zigzag'
  return (
    path(
      `M${n(-half + 1)} ${n(-t)}Q0 ${n(-t + 12)} ${n(half - 1)} ${n(-t - 2)}L${n(half)} 0Q0 12 ${n(-half)} 0Z`,
      { fill: c.base, ink: c.edge, w: 4 },
    ) +
    `<path d="${across}" fill="none" stroke="${c.mark}" stroke-width="${n(w)}" stroke-linecap="${flat ? 'butt' : 'round'}" stroke-dasharray="${dashes}"/>`
  )
}
