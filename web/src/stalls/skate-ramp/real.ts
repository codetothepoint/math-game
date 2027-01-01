// The three pictures of For real? (specs/stalls/w04-skate-ramp.md SK-34, EW-04), as SVG text, each 258 by 150.
import { box, INK, oval, path } from '../../town-games/draw.ts'
import { at, n, text } from '../rope-and-tailor/ink.ts'
import { board } from './rider.ts'

/** A ramp that rises 1 for every 12, to the door of a house, and somebody going up it. */
function gentle(): string {
  // To scale: 192 along, and 16 up.
  const [x0, y0, along] = [14, 124, 192]
  const up = along / 12
  const slope = (x: number): number => y0 - ((x - x0) * up) / along
  let rail = ''
  for (let i = 0; i <= 6; i++) rail += `M${n(x0 + 14 + i * 29)} ${n(slope(x0 + 14 + i * 29))}v-24`
  const cx = 92
  const chair =
    oval(0, -15, 14, 14, { fill: 'rgba(255,255,255,.6)', w: 3.4 }) +
    oval(0, -15, 3, 3, { fill: INK, w: 0 }) +
    oval(19, -5, 5, 5, { fill: '#fffdf4', w: 3 }) +
    path('M-13 -46V-22H12L20 -8', { ink: '#8c2413', w: 6 }) +
    path('M-13 -46V-22H12L20 -8', { ink: '#e4573d', w: 2.6 }) +
    path('M-8 -24H11L17 -8', { w: 11 }) +
    path('M-8 -24H11L17 -8', { ink: '#4b8fdc', w: 5.4 }) +
    path('M-11 -50Q-1 -58 7 -50L9 -24H-10Z', { fill: '#fbc231', w: 3 }) +
    path('M0 -44L9 -32L4 -24', { w: 8.4 }) +
    path('M0 -44L9 -32L4 -24', { ink: '#a35d3f', w: 3.8 }) +
    oval(1, -65, 12, 12, { fill: '#a35d3f', w: 3 }) +
    path('M-12 -62Q-14 -80 2 -79Q14 -78 13 -68Q4 -73 -3 -69Q-4 -60 -12 -62Z', {
      fill: '#2a1a16',
      w: 2.8,
    }) +
    oval(7, -64, 1.7, 2.3, { fill: INK, w: 0 }) +
    path('M3 -58q3 3 6 0', { w: 2 })
  return (
    box(0, 0, 258, 150, 0, { fill: '#cdebf7', w: 0 }) +
    path('M0 92Q60 76 130 90T258 84V150H0Z', { fill: '#a8d98c', w: 0 }) +
    box(0, 122, 258, 30, 0, { fill: '#dcd8cf', ink: '#6f6a72', w: 3 }) +
    box(206, 26, 60, 100, 3, { fill: '#fff3dc', ink: '#6e3c17', w: 3.6 }) +
    path('M194 30L232 4L270 30Z', { fill: '#5b7796', ink: '#26384c', w: 3.6 }) +
    box(218, 52, 30, 56, 3, { fill: '#2f9c93', ink: '#14514b', w: 3.4 }) +
    oval(242, 82, 2.6, 2.6, { fill: '#fbc231', w: 1.6 }) +
    path(`M${x0} ${y0}L${x0 + along} ${y0 - up}H258V${y0}Z`, {
      fill: '#e9b876',
      ink: '#6e3c17',
      w: 3.6,
    }) +
    path(rail, { ink: '#6e7f8e', w: 3.4 }) +
    path(
      `M${n(x0 + 14)} ${n(slope(x0 + 14) - 24)}L${n(x0 + along - 4)} ${n(slope(x0 + along - 4) - 24)}`,
      { ink: '#6e7f8e', w: 4.4 },
    ) +
    at(cx, slope(cx) - 1, chair, 1.2, -4.8) +
    text(x0 + along / 2, 138, 14, '12 feet along, 1 foot up')
  )
}

/** Three balls from one cannon, in the curves that they fly in. */
function cannon(): string {
  const [x0, y0] = [30, 126]
  // At 45° it goes this far. Every curve is to the same scale.
  const far = 186
  const curve = (deg: number, ink: string): string => {
    const a = (deg * Math.PI) / 180
    const range = far * Math.sin(2 * a)
    const high = (far * Math.sin(a) ** 2) / 2
    const [x1, top] = [x0 + range, y0 - 2 * high]
    return (
      path(`M${x0} ${y0}Q${n(x0 + range / 2)} ${n(top)} ${n(x1)} ${y0}`, {
        ink,
        w: 4,
        more: 'stroke-dasharray="1 8"',
      }) +
      // The ball at its highest.
      oval(x0 + range / 2, y0 - high, 6.4, 6.4, { fill: ink, w: 2.6 })
    )
  }
  return (
    box(0, 0, 258, 150, 0, { fill: '#d8effa', w: 0 }) +
    box(0, 126, 258, 30, 0, { fill: '#9ad67c', ink: '#4f8f3a', w: 3 }) +
    curve(30, '#4b8fdc') +
    curve(60, '#8d63c9') +
    curve(45, '#e4573d') +
    path(`M${x0 + far} 126v-26`, { w: 3.4 }) +
    path(`M${x0 + far + 1} 100l17 6l-17 7Z`, { fill: '#e4573d', w: 2.6 }) +
    at(
      x0,
      y0 - 4,
      box(-13, -9, 38, 18, 7, { fill: '#5b6674', w: 3.2 }) +
        box(20, -11, 8, 22, 3, { fill: '#3f4854', w: 3 }),
      0.9,
      -45,
    ) +
    oval(x0 - 2, y0 + 3, 11, 11, { fill: '#c98546', ink: '#6e3c17', w: 3.2 }) +
    path(`M${x0 - 2} ${y0 - 6}v18M${x0 - 11} ${y0 + 3}h18`, { ink: '#6e3c17', w: 2.4 }) +
    text(112, 32, 16, '60°', '#5f3d94') +
    text(162, 62, 16, '45°', '#a8341f') +
    text(111, 117, 14, '30°', '#22598f')
  )
}

/** A bulldog on a skateboard, under a row of legs. */
function otto(): string {
  const pairs = [
    ['#4b8fdc', '#22598f', '#e4573d'],
    ['#5da05a', '#2b5c29', '#fffdf4'],
    ['#fbc231', '#8f6204', '#4b8fdc'],
    ['#e8628f', '#99304f', '#fffdf4'],
  ] as const
  const legs = pairs
    .map(([c, ink, shoe], i) => {
      const x = 104 + i * 42
      const y = 124 - i * 3
      const s = 1 - i * 0.06
      return at(
        x,
        y,
        path('M-24 -4L-12 -130H12L24 -4', { ink, w: 20 }) +
          path('M-24 -4L-12 -130H12L24 -4', { ink: c, w: 13.4 }) +
          oval(-26, 0, 13, 7, { fill: shoe, w: 3 }) +
          oval(26, 0, 13, 7, { fill: shoe, w: 3 }),
        s,
      )
    })
    .reverse()
    .join('')
  const dog =
    path('M-30 -34q-9 -3 -9 -11', { w: 9 }) +
    path('M-30 -34q-9 -3 -9 -11', { ink: '#fff6e6', w: 4 }) +
    // A broad low body, white with a brown patch, on four short legs.
    path('M-24 -24V-13M-12 -22V-13M14 -22V-13M25 -24V-13', { w: 13.5 }) +
    path('M-24 -24V-13M-12 -22V-13M14 -22V-13M25 -24V-13', { ink: '#fff6e6', w: 7 }) +
    path('M-33 -34Q-34 -50 -14 -48L14 -52Q34 -52 33 -32Q30 -18 8 -19H-16Q-32 -18 -33 -34Z', {
      fill: '#fff6e6',
      w: 3.4,
    }) +
    path('M-26 -46Q-8 -50 -4 -47Q-4 -34 -17 -33Q-28 -34 -26 -46Z', { fill: '#c98a4e', w: 0 }) +
    // A wide head with hanging cheeks, and two small teeth that stand up.
    at(
      32,
      -50,
      path('M-20 -13Q-26 -26 -12 -22ZM20 -13Q26 -26 12 -22Z', { fill: '#a86a34', w: 3 }) +
        path('M-22 -6Q-22 -22 0 -22T22 -6Q27 8 18 14Q9 20 0 15Q-9 20 -18 14Q-27 8 -22 -6Z', {
          fill: '#fff6e6',
          w: 3.4,
        }) +
        path('M-20 -8Q-20 -20 -4 -21Q-1 -10 -7 -2Q-16 2 -20 -8Z', { fill: '#c98a4e', w: 0 }) +
        oval(-10, -6, 3, 3.6, { fill: INK, w: 0 }) +
        oval(10, -6, 3, 3.6, { fill: INK, w: 0 }) +
        path('M-7 -14q-4 -2 -8 1M7 -14q4 -2 8 1', { w: 2.4 }) +
        path('M-6 0Q0 -4 6 0Q4 5 0 5T-6 0Z', { fill: INK, w: 0 }) +
        path('M0 5V8M-16 8Q-8 14 0 8Q8 14 16 8', { w: 2.6 }) +
        path('M-9 10l2 -5l3 5M9 10l-2 -5l-3 5', { fill: '#fff', w: 1.8 }),
      1.02,
    )
  return (
    box(0, 0, 258, 150, 0, { fill: '#fbe6bf', w: 0 }) +
    box(0, 108, 258, 50, 0, { fill: '#d5d1c8', ink: '#8a847b', w: 3 }) +
    legs +
    path('M6 92h22M2 104h18M10 116h14', { ink: '#b79c6c', w: 4 }) +
    at(70, 140, board('#4fa9d0', 0.4) + at(0, 0, dog), 0.98)
  )
}

export const PICTURES = [gentle(), cannon(), otto()] as const
