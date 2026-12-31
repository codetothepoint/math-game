// The inside of Rayhan's tent (specs/stalls/w04-octus-shops.md SH-32): teal and cream canvas, with a scalloped edge along the top.
import { box, path } from '../../town-games/draw.ts'
import type { Layout } from '../shop/kind.ts'
import { move } from '../shop/look.ts'
import { n } from './ink.ts'
import { base } from './plan.ts'

export function room({ view: v, shape }: Layout): string {
  const [W, H] = [v.right - v.left, v.bottom - v.top]
  const { play } = base(v, shape).place
  const wide = shape === 'wide'
  const stripe = Math.max(46, Math.min(78, W / 15))
  let stripes = ''
  let folds = ''
  for (let x = -stripe * 0.4, i = 0; x < W; x += stripe, i++) {
    if (i % 2) stripes += `M${n(x)} 0h${n(stripe)}V${n(H)}h${n(-stripe)}Z`
    folds += `M${n(x)} 0V${n(H)}`
  }
  const deep = v.safe.top + 46
  let edge = `M-20 -20V${n(deep - 12)}`
  let drops = ''
  for (let x = -20, i = 0; x < W + 20; x += stripe, i++) {
    edge += `q${n(stripe / 2)} 26 ${n(stripe)} 0`
    if (i % 2) drops += `M${n(x)} -20V${n(deep - 12)}q${n(stripe / 2)} 26 ${n(stripe)} 0V-20Z`
  }
  edge += 'V-20Z'
  const ground = play.y + play.h - 4 - v.top
  let planks = ''
  for (let i = 0; i < 9; i++)
    planks += `M${n((W / 8) * i)} ${n(ground)}L${n((W / 8) * i + (i - 4) * 18)} ${n(H + 10)}`
  // All of it is from the corner of the window.
  return move(
    v.left,
    v.top,
    box(-10, -10, W + 20, H + 20, 0, { fill: '#fdf3dc', w: 0 }) +
      path(stripes, { fill: '#cdebe5', w: 0 }) +
      path(folds, { ink: 'rgba(60,120,112,.16)', w: 3 }) +
      path(edge, { fill: '#fff6e0', ink: '#1b6a63', w: 4 }) +
      path(drops, { fill: '#2f9c93', w: 0 }) +
      path(edge, { ink: '#1b6a63', w: 4 }) +
      (wide
        ? ''
        : box(-10, ground, W + 20, H - ground + 20, 0, { fill: '#e6bd84', ink: '#8a5426', w: 4 }) +
          path(planks, { ink: '#cf9f62', w: 4 })),
  )
}
