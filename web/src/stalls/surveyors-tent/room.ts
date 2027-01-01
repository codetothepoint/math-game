// Radhanath's field with the edge of his tent over it (specs/stalls/w04-octus-shops.md SH-32, specs/design/world-04/compass-point/eulerwick.md §3):
// short sea grass, and honey-colored canvas with its fringe and brass rings.
import { box, path } from '../../town-games/draw.ts'
import type { Layout } from '../shop/kind.ts'
import { n } from './pen.ts'

export function room({ view: v }: Layout): string {
  const [l, r, t, b] = [v.left - 4, v.right + 4, v.top - 4, v.bottom + 4]
  const edge = v.top + (v.safe.top + 30) * v.dp
  let tufts = ''
  const w = r - l
  for (let i = 0; i < (w * (b - t)) / 11000; i++) {
    const x = l + ((i * 0.618034 + 0.2) % 1) * w
    const y = edge + 20 + ((i * 0.754878 + 0.5) % 1) * (b - edge - 24)
    tufts += `M${n(x)} ${n(y)}l-4 -8M${n(x)} ${n(y)}v-11M${n(x)} ${n(y)}l4 -7`
  }
  const step = 46
  const from = Math.floor(l / step) * step
  let scallops = `M${n(l)} ${n(t)}H${n(r)}V${n(edge)}`
  let shade = ''
  let rings = ''
  let seams = ''
  const many = Math.ceil((r - from) / step)
  for (let i = many; i >= 0; i--) {
    const x = from + i * step
    scallops += `L${n(x + step)} ${n(edge)}Q${n(x + step / 2)} ${n(edge + 19)} ${n(x)} ${n(edge)}`
    if (i % 2)
      shade += `M${n(x)} ${n(t)}H${n(x + step)}V${n(edge)}Q${n(x + step / 2)} ${n(edge + 19)} ${n(x)} ${n(edge)}Z`
    seams += `M${n(x)} ${n(t)}V${n(edge)}`
    rings += `<circle cx="${n(x + step / 2)}" cy="${n(edge - 1)}" r="3.4" fill="#ffe9a8" stroke="#8a5a06" stroke-width="2"/>`
  }
  return (
    box(l, t, w, b - t, 0, { fill: '#8fcf78', w: 0 }) +
    path(tufts, { ink: '#72b85c', w: 2.6 }) +
    box(l, edge, w, 26, 0, { fill: 'rgba(40,80,30,.16)', w: 0 }) +
    path(`${scallops}Z`, { fill: '#f3bd57', w: 0 }) +
    path(shade, { fill: '#ffd27c', w: 0 }) +
    path(seams, { ink: '#d4973a', w: 2 }) +
    path(`${scallops}Z`, { ink: '#8a5a1c', w: 3.4 }) +
    rings
  )
}
