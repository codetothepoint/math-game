// The inside of the Science Fair's tent (specs/design/world-04/fairgrounds/fourfair.md §3): cream and ribbon blue canvas, bunting, and
// a table with a green cloth.
import { box, path } from '../../town-games/draw.ts'
import type { Layout } from '../shop/kind.ts'
import { n } from './pen.ts'
import { foot, frameOf } from './plan.ts'

const FLAGS = ['#e2513f', '#ffcf33', '#4db6a0', '#3d86d6', '#e8718f'] as const
export function room({ view: v }: Layout): string {
  const f = frameOf(v)
  const [l, r, t, b] = [v.left - 8, v.right + 8, v.top - 8, v.bottom + 8]
  const w = 74
  let stripes = ''
  for (let x = Math.floor(l / w) * w; x < r; x += w * 2)
    stripes += `M${n(x)} ${n(t)}h${n(w)}V${n(b)}h${n(-w)}Z`
  // The table everything stands on.
  const y = f.set === 'row' && !f.small ? foot(f.scene) - 40 : foot(f.scene) - 34
  let flags = ''
  const step = 34
  const line = v.top + 2
  for (let i = 0, x = l; x < r; i++, x += step)
    flags += path(`M${n(x + 3)} ${n(line)}h${n(step - 6)}L${n(x + step / 2)} ${n(line + 20)}Z`, {
      fill: FLAGS[i % FLAGS.length] ?? '',
      w: 0,
      more: 'opacity=".55"',
    })
  let folds = ''
  for (let x = l + 40; x < r; x += 92)
    folds += `M${n(x)} ${n(y + 26)}Q${n(x + 9)} ${n((y + b) / 2 + 14)} ${n(x)} ${n(b)}`
  // What the ribbons lie on, with Percy behind it.
  const p = f.prizes
  const desk =
    f.set === 'row' && !f.small
      ? box(p.x - 14, p.y - 5, p.w + 18, v.bottom - p.y + 20, 8, {
          fill: '#c98546',
          ink: '#6e3c17',
          w: 3.4,
        }) + box(p.x - 16, p.y - 8, p.w + 22, 13, 5, { fill: '#e6b87a', ink: '#6e3c17', w: 3.4 })
      : ''
  return (
    box(l, t, r - l, b - t, 0, { fill: '#fdf3dd', w: 0 }) +
    path(stripes, { fill: '#dcebf6', w: 0 }) +
    flags +
    path(`M${n(l)} ${n(line)}H${n(r)}`, { ink: '#a08a72', w: 2 }) +
    box(l, y, r - l, b - y, 0, { fill: '#8fcf9c', ink: '#3f7a50', w: 4 }) +
    box(l, y, r - l, 18, 0, { fill: '#a9dfb2', w: 0 }) +
    path(folds, { ink: '#7bbd8a', w: 5 }) +
    desk
  )
}
