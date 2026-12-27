// What comes of a price in Price Tags (specs/stalls/w04-price-tags.md §3): exact money on the shelf, a stampede and its dust, or a
// web. And the sign that turns when the shop opens.
import { box, INK, oval, path } from '../../town-games/draw.ts'
import { ease, lerp } from '../../town-games/stage.ts'
import { move, sign } from '../shop/look.ts'
import { SHOWN } from './words.ts'

const s1 = (v: number): string => v.toFixed(1)

/** The sign on its string, with its nail at 0, 0. `turn` goes from Closed, 0, to Open, 1. */
export function shopSign(turn: number, swing: number): string {
  const wide = Math.max(0.05, Math.abs(Math.cos(turn * Math.PI)))
  const on = turn > 0.5
  return (
    `<g transform="rotate(${s1(swing)})">` +
    path('M-66 52L0 0L66 52', { ink: '#6e3c17', w: 4.5 }) +
    `<g transform="translate(0 82) scale(${wide.toFixed(3)} 1)">` +
    box(-98, -36, 196, 76, 16, { fill: 'rgba(60,30,20,.25)', w: 0 }) +
    box(-98, -40, 196, 76, 16, { fill: on ? '#3fae6b' : '#fffaf0', ink: '#6e3c17', w: 6 }) +
    sign(0, -2, on ? SHOWN.open : SHOWN.closed, 46, on ? '#ffffff' : '#a3552b') +
    '</g></g>' +
    oval(0, 0, 6, 6, { fill: '#fbc84a', ink: '#6e3c17', w: 3 })
  )
}

/** The dust of a crowd in a hurry: feet and eyes going by in a cloud. */
export function dust(w: number, h: number, t: number): string {
  let s = ''
  for (let i = 0; i < 7; i++) {
    const a = t * 34 + i * 0.9
    s +=
      `<g transform="translate(${s1(-w * 0.36 + (i * w) / 8)} ${s1(h * 0.3)}) rotate(${s1(Math.sin(a) * 42)})">` +
      path('M0 0V20', { w: 13 }) +
      path('M0 0V20', { ink: ['#3f7f94', '#b2563f', '#6d5aa8'][i % 3] ?? '', w: 6 }) +
      path('M-8 18h18q6 0 6 8H-8Z', {
        fill: ['#e0564a', '#fbc84a', '#5b9bd5'][i % 3] ?? '',
        w: 3.5,
      }) +
      '</g>'
  }
  const puffs = [
    [-0.4, 0.02, 0.2],
    [-0.22, -0.2, 0.22],
    [0.02, -0.3, 0.24],
    [0.26, -0.16, 0.22],
    [0.42, 0.04, 0.19],
    [0.2, 0.16, 0.2],
    [-0.1, 0.18, 0.22],
  ] as const
  const blob = (grow: number, look: Parameters<typeof oval>[4]): string =>
    puffs
      .map(([x, y, r], i) => {
        const by = 1 + Math.sin(t * 20 + i * 2) * 0.07
        return oval(x * w, y * h, r * w * by + grow, r * h * 1.25 * by + grow, look)
      })
      .join('')
  s += blob(2.5, { fill: '#8a6a4a', w: 0 }) + blob(-2.5, { fill: '#ead2ae', w: 0 })
  for (const [x, y, k] of [
    [-0.2, -0.16, 1],
    [0.08, -0.24, 1.2],
    [0.3, -0.06, 0.9],
  ] as const)
    s += move(
      x * w,
      y * h + Math.sin(t * 26 + x * 9) * 5,
      oval(-9, 0, 9, 11, { fill: '#fff', w: 3.5 }) +
        oval(9, 0, 9, 11, { fill: '#fff', w: 3.5 }) +
        oval(-5, 1, 3.5, 4.5, { fill: INK, w: 0 }) +
        oval(13, 1, 3.5, 4.5, { fill: INK, w: 0 }),
      ` scale(${String(k)})`,
    )
  return s
}
/** What is left once they have gone by: settling dust, the word for it, and somebody's shoe. Stands on y = 0, about 110 wide; the word is `size` high. */
export function gone(t: number, size: number): string {
  const k = 0.55 + 0.45 * ease(Math.min(1, t))
  const puff = [
    [-32, -34, 24],
    [-6, -56, 27],
    [26, -46, 25],
    [0, -26, 26],
    [36, -22, 19],
    [-40, -14, 15],
  ] as const
  const blob = (grow: number, fill: string): string =>
    puff
      .map(([x, y, r]) => oval(x * k, y * k - 4, r * k + grow, r * 0.86 * k + grow, { fill, w: 0 }))
      .join('')
  // The shoe comes down last, and rocks.
  const down = Math.min(1, Math.max(0, (t - 0.25) / 0.45))
  const rock = Math.sin(t * 26) * 16 * (1 - Math.min(1, t))
  return (
    blob(3.5, '#8a6a4a') +
    blob(0, '#ead2ae') +
    sign(-2, -42 * k, SHOWN.gone, size, '#6e4a2a') +
    move(
      30,
      -7 - (1 - down) * (1 - down) * 90,
      path('M-20 -14q2 11 14 11h20q11 0 11 10h-47q-6 -10 2 -21Z', { fill: '#e0564a', w: 4 }) +
        path('M-6 -4l4 -6M2 -2l4 -6', { ink: '#fff', w: 3 }),
      ` rotate(${s1(rock)})`,
    )
  )
}

/** A web over a thing, and the spider that spun it, hanging from `drop` above. Round 0, 0; about 130 across. */
export function web(t: number, drop: number): string {
  const spun = Math.min(1, t * 1.25)
  const spokes = 9
  const at = (i: number, r: number): string => {
    const a = (i / spokes) * Math.PI * 2 - Math.PI / 2
    const by = r * (i % 2 ? 1.05 : 0.95)
    return `${s1(Math.cos(a) * by * 1.08)} ${s1(Math.sin(a) * by * 0.92)}`
  }
  let d = ''
  for (let i = 0; i < spokes; i++) d += `M0 0L${at(i, 66 * Math.min(1, spun * 3))}`
  const total = spokes * 4
  for (let i = 0; i < Math.floor(total * spun); i++) {
    const r = 15 + Math.floor(i / spokes) * 15
    const j = i % spokes
    d += `M${at(j, r)}Q${at(j + 0.5, r * 0.78)} ${at(j + 1, r)}`
  }
  const sway = Math.sin(t * 9) * 5 * (1 - t)
  // On the side away from what the thing is worth.
  const [x, y] = [-38 + sway, lerp(-drop, 6, ease(Math.min(1, t * 1.6)))]
  const legs = [-1, 1]
    .map((side) =>
      [0, 1, 2, 3]
        .map(
          (i) => `M0 0L${String(side * (17 + i * 2))} ${String(-13 + i * 7)}l${String(side * 5)} 9`,
        )
        .join(''),
    )
    .join('')
  return (
    path(d, { ink: 'rgba(70,70,95,.45)', w: 5 }) +
    path(d, { ink: '#ffffff', w: 2.6 }) +
    path(`M${s1(x)} ${s1(y)}V${s1(-drop)}`, { ink: 'rgba(70,70,95,.45)', w: 5 }) +
    path(`M${s1(x)} ${s1(y)}V${s1(-drop)}`, { ink: '#ffffff', w: 3 }) +
    move(
      x,
      y,
      path(legs, { w: 4 }) +
        oval(0, 0, 14, 13, { fill: '#6d5aa8', w: 4 }) +
        oval(-5, -2, 4.5, 5.5, { fill: '#fff', w: 2 }) +
        oval(5, -2, 4.5, 5.5, { fill: '#fff', w: 2 }) +
        oval(-4, -1, 2, 2.6, { fill: INK, w: 0 }) +
        oval(4, -1, 2, 2.6, { fill: INK, w: 0 }) +
        path('M-4 6q4 3 8 0', { w: 2.4 }),
    )
  )
}

/** Exactly the price, dropped on the shelf: a note for a dollar, dimes and pennies in stacks of five. Stands on y = 0. */
export function money(n: number, t: number): string {
  const [notes, dimes, pennies] = [Math.floor(n / 100), Math.floor((n % 100) / 10), n % 10]
  const stacks: { kind: 'note' | 'dime' | 'penny'; many: number }[] = []
  if (notes) stacks.push({ kind: 'note', many: notes })
  for (const [kind, all] of [
    ['dime', dimes],
    ['penny', pennies],
  ] as const)
    for (let i = 0; i < all; i += 5) stacks.push({ kind, many: Math.min(5, all - i) })
  const wide = (k: string): number => (k === 'note' ? 46 : 29)
  let x = -stacks.reduce((w, s) => w + wide(s.kind), 0) / 2
  let html = ''
  stacks.forEach(({ kind, many }, i) => {
    const sx = x + wide(kind) / 2
    x += wide(kind)
    const k = Math.min(1, Math.max(0, t * 1.6 - i * 0.12))
    if (k <= 0) return
    const fall = (1 - k) * (1 - k) * 60
    for (let j = 0; j < many; j++)
      html +=
        kind === 'note'
          ? move(
              sx,
              -12 - fall,
              box(-21, -11, 42, 22, 4, { fill: '#a9d3a0', ink: '#2f6d36', w: 3 }) +
                oval(0, 0, 6.5, 6.5, { fill: '#e4f3da', ink: '#2f6d36', w: 2.4 }),
            )
          : oval(sx, -6 - j * 6 - fall, 13, 5.5, {
              fill: kind === 'dime' ? '#dfe7ee' : '#e09a63',
              ink: kind === 'dime' ? '#40505f' : '#6b3112',
              w: 2.8,
            })
  })
  return html
}
