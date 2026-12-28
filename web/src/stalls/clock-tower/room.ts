// The inside of the tower (SH-32): boards, beams, and the great wheels turning behind it all.
import { box, oval, path } from '../../town-games/draw.ts'
import type { Layout } from '../shop/kind.ts'
import { teethPath } from './gear.ts'
import { plan } from './plan.ts'
import { ROUNDS } from './rounds.ts'

const n = (v: number): string => String(Math.round(v * 10) / 10)

const great = (
  x: number,
  y: number,
  r: number,
  teeth: number,
  turn: number,
  fill: string,
  ink: string,
): string => {
  let holes = ''
  for (let i = 0; i < 5; i++) {
    const a = ((i + turn) / 5) * Math.PI * 2
    holes += oval(Math.sin(a) * r * 0.5, Math.cos(a) * r * 0.5, r * 0.17, r * 0.17, {
      fill: '#cbe5dc',
      ink,
      w: 4,
    })
  }
  return (
    `<g transform="translate(${n(x)} ${n(y)}) rotate(${n(turn * 20)})">` +
    path(teethPath(teeth, r, r * 0.13), { fill, ink, w: 5 }) +
    oval(0, 0, r * 0.76, r * 0.76, { ink, w: 4 }) +
    holes +
    oval(0, 0, r * 0.15, r * 0.15, { fill: '#cbe5dc', ink, w: 4 }) +
    '</g>'
  )
}
/** A round window high in the wall. */
const pane = (x: number, y: number, r: number): string =>
  oval(x, y, r, r, { fill: '#bfe6f7', ink: '#8a5426', w: 8 }) +
  path(
    `M${n(x - r * 0.62)} ${n(y + r * 0.3)}q${n(r * 0.06)} ${n(-r * 0.3)} ${n(r * 0.36)} ${n(-r * 0.24)}q${n(r * 0.24)} ${n(-r * 0.36)} ${n(r * 0.5)} ${n(-r * 0.04)}q${n(r * 0.36)} ${n(-r * 0.04)} ${n(r * 0.32)} ${n(r * 0.28)}Z`,
    {
      fill: '#fff',
      w: 0,
    },
  ) +
  path(`M${n(x)} ${n(y - r)}v${n(r * 2)}M${n(x - r)} ${n(y)}h${n(r * 2)}`, { ink: '#8a5426', w: 6 })

export function room(at: Layout): string {
  const { view: v, play, shape } = at
  const first = ROUNDS.pool(1)[0]
  const { x, y, r } = first ? plan(at, first).pane : { x: 0, y: 0, r: 1 }
  const [l, w] = [v.left - 10, v.right - v.left + 20]
  const floor = shape === 'wide' ? v.bottom - 74 : play.y + play.h - 30
  let boards = ''
  for (let x = Math.floor(l / 88) * 88; x < v.right; x += 88)
    boards += `M${n(x)} ${n(v.top - 10)}V${n(floor)}`
  let planks = ''
  for (let i = 0; i < Math.ceil(w / 120) + 1; i++)
    planks += `M${n(l + i * 120)} ${n(floor + 6)}l-40 ${n(v.bottom - floor + 6)}`
  const [fill, ink] = ['#b4d8cb', '#9cc6b7']
  return (
    box(l, v.top - 10, w, v.bottom - v.top + 20, 0, { fill: '#cbe5dc', w: 0 }) +
    path(boards, { ink: '#b9d9ce', w: 4 }) +
    great(v.left + w * (shape === 'tall' ? 0.05 : 0.17), floor - 60, 150, 16, 0.2, fill, ink) +
    great(v.left + w * 0.62, v.top + (floor - v.top) * 0.42, 190, 20, 0.7, fill, ink) +
    great(v.right - 30, floor - 40, 140, 15, 0.4, fill, ink) +
    pane(x, y, r) +
    box(l, v.top - 10, w, 26, 0, { fill: '#c98546', ink: '#8a5426', w: 4 }) +
    box(l, floor, w, v.bottom - floor + 20, 0, { fill: '#e6bd84', ink: '#8a5426', w: 4 }) +
    path(planks, { ink: '#cf9f62', w: 4 })
  )
}
