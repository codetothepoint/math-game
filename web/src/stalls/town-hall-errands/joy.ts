// A number that is just enough (specs/stalls/w04-town-hall-errands.md §3): the band on the Town Hall's balcony, paper in the air,
// and Maryam's plan with it.
import { box, path } from '../../town-games/draw.ts'
import { ease } from '../../town-games/stage.ts'
import type { Layout } from '../shop/kind.ts'
import { confetti } from '../shop/look.ts'
import { drum, horn } from './bits.ts'
import { goat, goose, turned } from './folk.ts'
import { note } from './goods.ts'
import { balcony } from './hall.ts'
import type { Sprites } from './sprites.ts'

const clamp = (v: number): number => Math.max(0, Math.min(1, v))
const PAGE =
  box(-26, -19, 52, 38, 3, { fill: '#fffdf4', w: 3 }) +
  path('M-16 -8h20M-16 1h30M-16 9h14', { ink: '#7fa9cf', w: 3.4 })

/** `t` runs from 0 to 1, and the band goes on standing there. */
export function joy(l: Layout, t: number, band: Sprites, front: Sprites): void {
  const { play, view } = l
  const { x, y, k } = balcony(l)
  const up = ease(clamp(t * 5))
  const beat = (i: number): number => -Math.abs(Math.sin(t * 28 + i)) * 5 * k
  const on = (name: string, dx: number, dy: number, svg: string, size: number): void => {
    band.put(name, x + dx * k, y + dy, svg, size * k, 0, up)
  }
  on('left', -78, beat(0), goose(false, 'glad', true) + horn, 0.86)
  on('right', 82, beat(2.6), turned(goose(true, 'glad', true) + horn), 0.86)
  on('drum', -10, beat(1.4), goat('glad') + drum, 0.9)
  on('rail', 0, 0, box(-104, -8, 208, 14, 4, { fill: '#fffaf0', ink: '#7a6a5a', w: 4 }), 1)
  if (t >= 1) return
  for (let i = 0; i < 6; i++) {
    const u = (t * 1.4 + i / 6) % 1
    front.put(
      `note${String(i)}`,
      x + (i - 2.5) * 44 + Math.sin(u * 9 + i) * 14,
      y - 16 * k - u * 90,
      note(0, 0, ['#e4573d', '#fbc231', '#4b8fdc'][i % 3] ?? '', i % 2 === 0),
      1.3,
      0,
      1 - u,
    )
  }
  front.put('paper', play.x + play.w / 2, play.y + play.h, confetti(t, play.w, play.h))
  // All of her plan's sheets, from where she stands.
  const [mx, my] =
    l.shape === 'wide' ? [view.left + 190, view.bottom - 250] : [view.left + 150, view.bottom - 190]
  for (let i = 0; i < 5; i++) {
    const u = clamp(t * 1.15 - i * 0.03)
    front.put(
      `page${String(i)}`,
      mx + (i - 1.2) * 74 * u,
      my - 430 * u * (1 - u) * 2.1 + 120 * u * u,
      PAGE,
      1.1,
      Math.sin(u * 9 + i) * 60,
    )
  }
}
