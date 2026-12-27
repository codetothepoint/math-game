// The harbor of Counting House (specs/design/world-04/port-ledger/port-myriad.md §2): the sky, the water, the quay, the mud under it
// all, and the yellow crane.
import { box, INK, oval, path } from '../../town-games/draw.ts'
import type { Layout } from '../shop/kind.ts'
import { move } from '../shop/look.ts'
import { span, type Size } from '../shop/tens.ts'
import { plan, type Plan } from './plan.ts'

const n = (v: number): string => v.toFixed(1)
export const SEA = '#6fc3ea'
const CREST = '#a9dff6'
const YELLOW = '#fbc84a'
const AMBER = '#d99a08'
const EDGE = '#7d4a0c'

/** Small strokes of light over a stretch of water, further apart nearer to us. */
function crests(l: number, r: number, t: number, b: number): string {
  let d = ''
  for (let y = t + 14, i = 0; y < b; y += 20 + i * 1.5, i++)
    for (let x = l + ((i * 97) % 150); x < r; x += 150 + ((i * 53) % 60))
      d += `M${n(x)} ${n(y)}h${n(16 + ((i * 31) % 26))}`
  return path(d, { ink: CREST, w: 3.5 })
}
const cloud = (x: number, y: number, k: number): string =>
  move(
    x,
    y,
    path(
      'M-46 14Q-62 12 -58 -2Q-54 -14 -38 -12Q-32 -34 -8 -30Q8 -44 26 -28Q46 -30 48 -10Q62 -6 56 14Z',
      {
        fill: '#fff',
        w: 0,
      },
    ),
    ` scale(${n(k)})`,
  )

/** SH-32: what is behind everything. */
export function room(at: Layout): string {
  const { view } = at
  const { horizon } = plan(at)
  const [l, r] = [view.left - 10, view.right + 10]
  let hills = `M${n(l)} ${n(horizon)}`
  for (let x = l, i = 0; x < r; x += 170, i++) hills += `q85 ${n(-26 - ((i * 13) % 22))} 170 0`
  let trees = ''
  for (let x = l + 40, i = 0; x < r; x += 93 + ((i * 37) % 60), i++)
    trees += oval(x, horizon - 7, 17 + ((i * 7) % 9), 13, { fill: '#6fb35c', ink: '#3f7a3c', w: 3 })
  return (
    box(l, view.top - 10, r - l, horizon - view.top + 20, 0, { fill: '#cdeefb', w: 0 }) +
    cloud(view.left + 190, horizon - 74, 0.9) +
    cloud(view.right - 170, horizon - 92, 1.1) +
    path(`${hills}Z`, { fill: '#a5d683', ink: '#5f9a4c', w: 3.5 }) +
    trees +
    box(l, horizon, r - l, view.bottom - horizon + 10, 0, { fill: SEA, w: 0 }) +
    path(`M${n(l)} ${n(horizon)}H${n(r)}`, { ink: '#4b9cc4', w: 4 }) +
    crests(l, r, horizon, view.bottom)
  )
}

/** What the tide leaves behind, from the far edge of what is dry down to us. `out` is how far it has gone. */
export function mud(p: Plan, from: number, out: number): string {
  if (out <= 0) return ''
  const { view, horizon } = p
  const [l, r] = [view.left - 10, view.right + 10]
  const top = from + (horizon + 16 - from) * out
  let wave = `M${n(l)} ${n(top)}`
  for (let x = l, i = 0; x < r; x += 60, i++) wave += `q15 ${i % 2 ? '7' : '-7'} 30 0t30 0`
  let puddles = ''
  let ripples = ''
  for (let i = 0; i < 26; i++) {
    const y = horizon + 40 + i * ((view.bottom - horizon) / 24)
    if (y < top + 14) continue
    const x = l + ((i * 263) % 1000) * ((r - l) / 1000)
    if (i % 3 === 0)
      puddles += oval(x, y, 40 + (i % 4) * 9, 9, { fill: '#8fcbe2', ink: '#6d5038', w: 3 })
    else ripples += `M${n(x)} ${n(y)}q14 -8 28 0t28 0`
  }
  return (
    path(`${wave}V${n(view.bottom + 10)}H${n(l)}Z`, { fill: '#a88562', ink: '#e8f6fb', w: 6 }) +
    path(ripples, { ink: '#8a6a4a', w: 4 }) +
    puddles
  )
}

/** The quay, from its edge at y down. */
export function quay(p: Plan, y: number, clear = true): string {
  const { view, end, tall } = p
  const [l, r] = [view.left - 10, view.right + 10]
  let slabs = ''
  for (let i = 1, gy = y + 46; gy < view.bottom; i++, gy += 40 + i * 12) {
    slabs += `M${n(l)} ${n(gy)}H${n(r)}`
  }
  for (let x = l + 60; x < r; x += 150)
    slabs += `M${n(x)} ${n(y + 16)}l${n((x - (l + r) / 2) * 0.12)} ${n(view.bottom - y)}`
  const bollard = (x: number): string =>
    move(
      x,
      y + 10,
      box(-9, -20, 18, 24, 4, { fill: '#d95b45', ink: '#64170f', w: 4 }) +
        box(-14, -27, 28, 11, 5, { fill: '#ef7a62', ink: '#64170f', w: 4 }),
    )
  return (
    box(l, y, r - l, view.bottom - y + 200, 0, { fill: '#f0dfc0', w: 0 }) +
    path(slabs, { ink: '#dcc6a0', w: 3.5 }) +
    box(l, y, r - l, 16, 0, { fill: '#fdf3de', ink: '#7a5a3a', w: 4 }) +
    (clear || tall ? bollard(tall ? end + 46 : end + 40) : '') +
    (p.wide ? bollard(view.left + 30) : '')
  )
}

/** The marked place a load stands on, and its number. */
export function stand(p: Plan, s: Size, name: string, lit: boolean, dull = false): string {
  const { tag, note } = p
  const { x, y: base, u, cell } = p.spot(s)
  const half = Math.min(cell.w * 0.47, 7.2 * Math.max(p.spot(3).u, u) + 6)
  const back = Math.max(16, 3 * p.spot(3).u)
  const mark = `M${n(x - half)} ${n(base + 7)}H${n(x + half - back * 0.5)}L${n(x + half + 2)} ${n(base - back)}H${n(x - half + back * 0.5)}Z`
  const w = Math.max(64, name.length * note * 0.62 + 30)
  const y = base + 5
  return (
    path(mark, { fill: lit ? '#ffe9a8' : '#e6d0a6', ink: dull ? '#c9b189' : '#e0a92a', w: 5 }) +
    `<g opacity="${dull ? '.5' : '1'}">` +
    box(x - w / 2, y + 4, w, tag - 4, 10, { fill: 'rgba(90,60,30,.35)', w: 0 }) +
    box(x - w / 2, y, w, tag - 4, 10, { fill: lit ? '#fff1b8' : '#fffaf0', ink: '#8a5426', w: 4 }) +
    `<text x="${n(x)}" y="${n(y + (tag - 4) / 2 + note * 0.42)}" font-size="${n(note * 1.18)}" text-anchor="middle" fill="#3a2c3f">${name}</text></g>`
  )
}

/** CH-05: a load nobody can lift, under a sheet. */
export function sheet(p: Plan, s: Size): string {
  const { x, y: base, u } = p.spot(s)
  const { w, h } = span(s, u)
  const [l, r, t] = [x - w / 2 - 5, x + w / 2 + 5, base - h - 6]
  const dx = s === 1 ? u * 0.34 : 3.4 * u
  const dy = s === 1 ? u * 0.3 : 3 * u
  const f = base + 4
  const wide = r - l
  const hem = Array.from(
    { length: 6 },
    (_, i) => `q${n(-wide / 24)} ${i % 2 ? 7 : -7} ${n((-wide + dx) / 6)} 0`,
  ).join('')
  return (
    path(
      `M${n(l)} ${n(f)}V${n(t + dy + 4)}Q${n(l + 2)} ${n(t + dy)} ${n(l + 8)} ${n(t + dy - 6)}L${n(l + dx)} ${n(t)}H${n(r - 4)}Q${n(r)} ${n(t)} ${n(r)} ${n(t + 6)}V${n(f - dy)}L${n(r - dx)} ${n(f)}${hem}Z`,
      { fill: '#7f93ad', ink: '#36465e' },
    ) +
    path(
      `M${n(l + 4)} ${n(t + dy + 2)}H${n(r - dx)}L${n(r - 3)} ${n(t + 4)}M${n(r - dx)} ${n(t + dy + 2)}V${n(f - 2)}`,
      {
        ink: '#5a6d88',
        w: 4,
      },
    ) +
    path(
      `M${n(l + wide * 0.24)} ${n(t + dy + 6)}q6 ${n((f - t - dy) * 0.4)} -3 ${n(Math.max(4, (f - t - dy) * 0.75))}M${n(l + wide * 0.5)} ${n(t + dy + 6)}q-7 ${n((f - t - dy) * 0.3)} 2 ${n(Math.max(4, (f - t - dy) * 0.6))}`,
      { ink: '#a7b8cc', w: 4 },
    )
  )
}

/** A hook at the end of its rope, its rope's end at 0, 0. */
export const hook = (k = 1): string =>
  `<g transform="scale(${n(k)})">` +
  box(-9, -3, 18, 13, 4, { fill: '#d95b45', ink: '#64170f', w: 3.5 }) +
  path('M0 10V17Q12 19 11 27Q9 37 -1 36Q-9 35 -10 27', { ink: '#2b2230', w: 9 }) +
  path('M0 10V17Q12 19 11 27Q9 37 -1 36Q-9 35 -10 27', { ink: '#aab6c4', w: 4 }) +
  '</g>'
/** CH-05: the broken one, bent out of shape, with a knot in its rope and a bird on it. */
export const bent = (k = 1): string =>
  `<g transform="scale(${n(k)})">` +
  path('M0 -34Q-9 -26 -2 -20Q9 -14 4 -6L0 0', { w: 7 }) +
  path('M0 -34Q-9 -26 -2 -20Q9 -14 4 -6L0 0', { ink: '#c9a878', w: 3 }) +
  oval(1, -20, 8, 6.5, { fill: '#c9a878', w: 3.5 }) +
  `<g transform="rotate(28)">` +
  box(-9, -3, 18, 13, 4, { fill: '#a9857c', ink: '#64170f', w: 3.5 }) +
  path('M0 10L3 18L-8 24L6 31L-12 38', { ink: '#2b2230', w: 9 }) +
  path('M0 10L3 18L-8 24L6 31L-12 38', { ink: '#aab6c4', w: 4 }) +
  '</g>' +
  move(
    -24,
    16,
    path('M-14 -12L-30 -16L-24 -5Z', { fill: '#3f7fc4', w: 3 }) +
      path('M-18 -10Q-16 -26 2 -26Q18 -26 17 -10Q15 2 0 2Q-15 1 -18 -10Z', {
        fill: '#5b9bd5',
        w: 3.5,
      }) +
      path('M-4 -4Q8 4 14 -6Q10 1 0 1Z', { fill: '#ffd9a0', w: 0 }) +
      path('M16 -16L27 -12L16 -8Z', { fill: '#f4a63a', w: 3 }) +
      oval(8, -16, 2.8, 3.4, { fill: INK, w: 0 }) +
      path('M-10 -12q6 8 12 0', { ink: '#2c5f9b', w: 3 }) +
      path('M-3 2v5M5 2v5', { ink: '#e08a24', w: 3 }),
  ) +
  '</g>'

/** The crane: two legs and a beam across, and the board on it. */
export function crane(p: Plan): string {
  const { left, end, beam, edge, board, tall } = p
  const legs = [left + (tall ? 5 : 12), end + (tall ? 6 : 8)]
  const leg = (x: number): string => {
    let rungs = ''
    for (let y = beam + 30; y < edge + 8; y += 26) rungs += `M${n(x - 6)} ${n(y)}l12 -14`
    return (
      box(x - 8, beam, 16, edge + 22 - beam, 2, { fill: YELLOW, ink: EDGE, w: 4 }) +
      path(rungs, { ink: AMBER, w: 3.5 }) +
      box(x - 14, edge + 18, 28, 12, 4, { fill: '#5a6a7c', ink: '#2b3340', w: 4 })
    )
  }
  return (
    legs.map(leg).join('') +
    box(left - 2, beam, end - left + 20, 15, 4, { fill: YELLOW, ink: EDGE, w: 4 }) +
    path(`M${n(left + 6)} ${n(beam + 5)}H${n(end + 8)}`, { ink: '#ffe39a', w: 3 }) +
    box(board.x + 4, board.y + 5, board.w, board.h - 5, 12, { fill: 'rgba(80,40,30,.22)', w: 0 }) +
    box(board.x, board.y, board.w, board.h - 3, 12, { fill: '#fffaf0', ink: '#8a5426' })
  )
}
export const rope = (x: number, y0: number, x1: number, y1: number): string =>
  path(`M${n(x)} ${n(y0)}L${n(x1)} ${n(y1)}`, { ink: '#5a4030', w: 4 })
/** What a hook runs along the beam on. */
export const trolley = (x: number, y: number): string =>
  box(x - 13, y + 8, 26, 12, 4, { fill: '#5a6a7c', ink: '#2b3340', w: 3.5 })
