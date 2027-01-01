// The compass (specs/stalls/w04-surveyors-tent.md SV-03): a ring of numbers round a landmark, 0 at North and on the way a clock goes, with
// how far a string has turned as a pale slice. Nothing on it says what the string points to.
import { INK, path } from '../../town-games/draw.ts'
import { n, SLICE } from './pen.ts'
import { OUT, way } from './lay.ts'

const pt = (x: number, y: number, r: number, deg: number): string => {
  const u = way(deg)
  return `${n(x + u.x * r)} ${n(y + u.y * r)}`
}
/** How big its numbers are, and how far from the middle. */
export const figures = (
  r: number,
): { readonly size: number; readonly at: number; readonly mark: number } => {
  const size = r < 58 ? Math.max(10.2, r * 0.2) : Math.min(32, Math.max(14, r * 0.185))
  const mark = Math.max(5, r * 0.1)
  return { size, mark, at: r - mark - size * 0.74 - 1.5 }
}
export const BADGES = ['N', 'E', 'S', 'W'] as const
/** How big a letter's round badge is, from its middle on the rim. */
export const badge = (r: number): number => Math.min(OUT - 1, r * 0.17)

/** What lies under the strings: its face, and the slice. */
export function dial(x: number, y: number, r: number, deg: number | null): string {
  const face = `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r)}" fill="#fffdf4" fill-opacity=".94" stroke="${INK}" stroke-width="3.4"/>`
  if (deg === null || deg < 0.4) return face
  const s = r - 1.7
  const slice =
    path(
      `M${n(x)} ${n(y)}L${pt(x, y, s, 0)}A${n(s)} ${n(s)} 0 ${deg > 180 ? '1' : '0'} 1 ${pt(x, y, s, Math.min(deg, 359.9))}Z`,
      { fill: SLICE.fill, w: 0 },
    ) +
    path(`M${n(x)} ${n(y)}L${pt(x, y, s, 0)}`, {
      ink: SLICE.edge,
      w: 2,
      more: 'stroke-dasharray="2 5"',
    })
  return face + slice
}
/** The arrow round its rim, from North to the string, outside the marks. */
export function sweep(x: number, y: number, r: number, deg: number | null): string {
  if (deg === null || deg < 12) return ''
  const q = r - figures(r).mark - 0.5
  const back = Math.min(deg * 0.4, (9 / q) * 57.3)
  const end = deg - 1.5
  return (
    path(
      `M${pt(x, y, r, 0)}A${n(r)} ${n(r)} 0 ${end > 180 ? '1' : '0'} 1 ${pt(x, y, r, Math.min(end, 359))}`,
      { ink: SLICE.edge, w: 4.4 },
    ) +
    path(`M${pt(x, y, r - 6, end - back)}L${pt(x, y, r, end)}L${pt(x, y, r + 6, end - back)}`, {
      ink: SLICE.edge,
      w: 4.4,
    })
  )
}
/** What lies over the strings: marks, numbers and badges. `lit`: the mark the string is at. */
export function marks(x: number, y: number, r: number, step: 5 | 10, lit: number | null): string {
  const { size, at, mark } = figures(r)
  const at1 = (d: number, long: number): string =>
    `M${pt(x, y, r - 1.5, d)}L${pt(x, y, r - long, d)}`
  let [fives, tens, longs] = ['', '', '']
  for (let d = 0; d < 360; d += step) {
    if (d % 90 === 0) continue
    if (d % 30 === 0) longs += at1(d, mark + 1.5)
    else if (d % 10 === 0) tens += at1(d, mark)
    else fives += at1(d, mark * 0.56)
  }
  let s =
    path(fives, { ink: '#6d6478', w: 1.5 }) +
    path(tens, { w: r < 60 ? 1.6 : 2 }) +
    path(longs, { w: r < 60 ? 2.8 : 3.6 })
  if (lit !== null && lit % 90)
    s +=
      path(at1(lit, mark + 1.5), { ink: '#ffb51f', w: 7 }) + path(at1(lit, mark + 1.5), { w: 3.2 })
  for (let d = 0; d < 360; d += 30) {
    const u = way(d)
    // A badge comes further in than the marks do. In a small one 270 and 90 stand halfway from it to the landmark's plate.
    const side = d === 270 || d === 90
    const in1 =
      side && r < 76
        ? at - (r * 1.38 + 4 - badge(r)) / 2
        : d === 270
          ? size * 0.28
          : d === 90
            ? size * 0.16
            : d % 90 === 0
              ? 1.5
              : 0
    const text = (more: string): string =>
      `<text x="${n(x + u.x * (at - in1))}" y="${n(y + u.y * (at - in1) + size * 0.35)}" font-size="${n(size)}" text-anchor="middle" ${more}>${String(d)}</text>`
    // An edge of the face's own color, so that it can be read where a string runs under it.
    s +=
      text(
        `fill="#fffdf4" stroke="#fffdf4" stroke-width="${n(size * 0.3)}" stroke-linejoin="round" aria-hidden="true"`,
      ) + text(`fill="${d % 90 === 0 ? '#1463a8' : '#3f3447'}"`)
  }
  BADGES.forEach((c, i) => {
    const u = way(i * 90)
    const [bx, by] = [x + u.x * (r + 1), y + u.y * (r + 1)]
    const q = badge(r)
    s +=
      `<circle cx="${n(bx)}" cy="${n(by)}" r="${n(q)}" fill="${i ? '#fffdf4' : '#d8412c'}" stroke="${INK}" stroke-width="2.4"/>` +
      `<text x="${n(bx)}" y="${n(by + q * 0.5)}" font-size="${n(q * 1.42)}" text-anchor="middle" fill="${i ? INK : '#fff'}">${c}</text>`
  })
  return s
}
/** A small one with an arrow, for the card's foot. */
export function little(x: number, y: number, r: number): string {
  return (
    `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r)}" fill="#e3f1fb" stroke="${SLICE.edge}" stroke-width="2.6"/>` +
    path(`M${pt(x, y, r * 0.5, 30)}A${n(r * 0.5)} ${n(r * 0.5)} 0 1 1 ${pt(x, y, r * 0.5, 292)}`, {
      ink: SLICE.edge,
      w: 2.8,
    }) +
    path(
      `M${n(x - r * 0.84)} ${n(y - r * 0.02)}L${pt(x, y, r * 0.52, 298)}L${n(x - r * 0.1)} ${n(y - r * 0.1)}`,
      { ink: SLICE.edge, w: 2.8 },
    ) +
    `<circle cx="${n(x)}" cy="${n(y - r)}" r="${n(r * 0.5)}" fill="#d8412c" stroke="${INK}" stroke-width="2.1"/>` +
    `<text x="${n(x)}" y="${n(y - r + r * 0.26)}" font-size="${n(r * 0.72)}" text-anchor="middle" fill="#fff">N</text>`
  )
}
