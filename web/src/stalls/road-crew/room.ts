// The Road Crew's yard behind everything (specs/stalls/w04-octus-shops.md SH-32, specs/design/world-04/compass-point/eulerwick.md §3): the shed's orange and
// cream front along the top, and its floor of sand.
import { box, path } from '../../town-games/draw.ts'
import type { Layout } from '../shop/kind.ts'
import { n } from './pen.ts'

export function room({ view: v }: Layout): string {
  const [l, r, t, b] = [v.left - 4, v.right + 4, v.top - 4, v.bottom + 4]
  const edge = v.top + (v.safe.top + 42) * v.dp
  const w = r - l
  let specks = ''
  for (let i = 0; i < (w * (b - t)) / 5200; i++) {
    const x = l + ((i * 0.618034 + 0.2) % 1) * w
    const y = edge + 20 + ((i * 0.754878 + 0.5) % 1) * (b - edge - 24)
    specks += `M${n(x)} ${n(y)}h${n(2 + (i % 3) * 2)}`
  }
  let stripes = ''
  for (let x = Math.floor(l / 64) * 64; x < r; x += 64)
    stripes += `M${n(x)} ${n(t)}h32V${n(edge)}h-32Z`
  let hazard = ''
  for (let x = Math.floor(l / 34) * 34; x < r + 20; x += 34)
    hazard += `M${n(x)} ${n(edge + 9)}l9 -9h17l-9 9Z`
  return (
    box(l, t, w, b - t, 0, { fill: '#ecd6a4', w: 0 }) +
    path(specks, { ink: '#d6bb80', w: 3 }) +
    box(l, edge, w, 20, 0, { fill: 'rgba(90,60,20,.16)', w: 0 }) +
    box(l, t, w, edge - t, 0, { fill: '#ffeccb', w: 0 }) +
    path(stripes, { fill: '#ffa552', w: 0 }) +
    box(l, edge, w, 9, 0, { fill: '#ffd23f', w: 0 }) +
    path(hazard, { fill: '#3a3340', w: 0 }) +
    path(`M${n(l)} ${n(edge)}H${n(r)}M${n(l)} ${n(edge + 9)}H${n(r)}`, { ink: '#6b3a14', w: 3 })
  )
}
