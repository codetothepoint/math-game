// The workshop (specs/stalls/w04-stained-glass.md SW-01), as SVG text: a whitewashed hall with tall pointed windows onto the sea.
import { box, path } from '../../town-games/draw.ts'
import type { Layout } from '../shop/kind.ts'
import { n } from '../rope-and-tailor/ink.ts'
import { clamp, frameOf } from './plan.ts'

/** A tall pointed window in the wall, with the sky and the sea in it. */
function lancet(x: number, y: number, w: number, h: number): string {
  const arch = (i: number): string =>
    `M${n(x + i)} ${n(y + h - i)}V${n(y + w * 0.8)}Q${n(x + i)} ${n(y + w * 0.3)} ${n(x + w / 2)} ${n(y + i)}Q${n(x + w - i)} ${n(y + w * 0.3)} ${n(x + w - i)} ${n(y + w * 0.8)}V${n(y + h - i)}Z`
  const e = w * 0.1
  const sea = y + h * 0.74
  return (
    path(arch(0), { fill: '#e6dccd', ink: '#b3a48f', w: 3.4 }) +
    path(arch(e), { fill: '#dff0f8', ink: '#b3a48f', w: 3 }) +
    path(`M${n(x + e + 1)} ${n(sea)}H${n(x + w - e - 1)}V${n(y + h - e - 1)}H${n(x + e + 1)}Z`, {
      fill: '#b5dcec',
      w: 0,
    }) +
    path(
      `M${n(x + w / 2)} ${n(y + e)}V${n(y + h - e)}M${n(x + e)} ${n(y + h * 0.42)}H${n(x + w - e)}M${n(x + e)} ${n(y + h * 0.7)}H${n(x + w - e)}`,
      { ink: '#b3a48f', w: 3 },
    )
  )
}
export function room({ view: v, shape }: Layout): string {
  const f = frameOf(v, shape)
  const [l, r] = [v.left - 10, v.right + 10]
  const high = f.floor - v.top
  // Courses of stone under the whitewash, here and there.
  let stones = ''
  for (let i = 0; i * 46 < r - l; i++) {
    const [x, y] = [l + i * 46 + ((i * 29) % 17), v.top + ((i * 71) % 100) * 0.01 * high]
    stones += `M${n(x)} ${n(y)}h30v13`
  }
  const w = clamp(high * 0.42, 62, 190)
  const tall = high - clamp(high * 0.14, 18, 60)
  const many = Math.max(2, Math.round((r - l) / (w * 2.5)))
  let glass = ''
  for (let i = 0; i < many; i++)
    glass += lancet(l + ((i + 0.5) * (r - l)) / many - w / 2, v.top + high * 0.05, w, tall)
  let boards = ''
  const deep = v.bottom - f.floor
  for (let i = 1; i < 5; i++) {
    const y = f.floor + deep * (i / 5) ** 1.35
    boards += `M${n(l)} ${n(y)}H${n(r)}`
  }
  let joints = ''
  for (let i = 0; i < 16; i++) {
    const [a, b] = [(i % 5) / 5, ((i % 5) + 1) / 5]
    const x = l + (((i * 137) % 100) / 100) * (r - l)
    joints += `M${n(x)} ${n(f.floor + deep * a ** 1.35)}V${n(f.floor + deep * b ** 1.35)}`
  }
  return (
    box(l, v.top - 10, r - l, f.floor - v.top + 10, 0, { fill: '#f6efe3', w: 0 }) +
    path(stones, { ink: '#e6dac8', w: 4 }) +
    glass +
    box(l, f.floor - 10, r - l, 14, 0, { fill: '#e3d5c0', ink: '#a8957d', w: 3 }) +
    box(l, f.floor + 3, r - l, deep + 10, 0, { fill: '#d9b184', w: 0 }) +
    path(boards + joints, { ink: '#c0956a', w: 3 })
  )
}
