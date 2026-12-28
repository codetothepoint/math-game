// The lawn in front of Evenwheel's Town Hall, where Maryam plans and where the festival is held
// (specs/stalls/w04-town-hall-errands.md §1, specs/design/world-04/cogsworth/evenwheel.md §3).
import { box, line, oval, path } from '../../town-games/draw.ts'
import type { Layout, Rect } from '../shop/kind.ts'
import { at } from './folk.ts'

const n = (v: number): string => String(Math.round(v * 10) / 10)
const FLAGS = ['#e4573d', '#fbc231', '#4b8fdc', '#5da05a', '#e8628f'] as const

/** A string of bunting from one point to another, hanging down `sag` in the middle. */
export function bunting(
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  sag: number,
  size = 15,
): string {
  const m = Math.max(3, Math.round((x1 - x0) / (size * 2.3)))
  const on = (t: number): readonly [number, number] => [
    x0 + (x1 - x0) * t,
    y0 + (y1 - y0) * t + 4 * sag * t * (1 - t),
  ]
  const curve = Array.from({ length: 25 }, (_, i) => on(i / 24))
  let flags = ''
  for (let i = 0; i < m; i++) {
    const [x, y] = on((i + 0.5) / m)
    flags += path(
      `M${n(x - size * 0.72)} ${n(y)}h${n(size * 1.44)}L${n(x)} ${n(y + size * 1.3)}Z`,
      {
        fill: FLAGS[i % FLAGS.length] ?? '#fff',
        w: 2.6,
      },
    )
  }
  return flags + path(line(curve, false), { w: 3 })
}
/** The Town Hall: red brick, a white portico, a balcony with bunting and a sheaf of wheat in its gable. 440 wide, 300 high. */
const hall = ((): string => {
  const brick = '#c9604a'
  const edge = '#6e2a1c'
  const window = (x: number, y: number): string =>
    box(x - 17, y - 25, 34, 50, 6, { fill: '#fff7e6', ink: edge, w: 4 }) +
    box(x - 11, y - 19, 22, 38, 3, { fill: '#9fd3e8', w: 0 }) +
    path(`M${n(x)} ${n(y - 19)}v38M${n(x - 11)} ${n(y)}h22`, { ink: '#fff7e6', w: 4 })
  let bricks = ''
  for (let r = 0; r < 9; r++)
    for (let c = 0; c < 6; c++)
      if ((r * 5 + c * 3) % 4 === 0)
        bricks += `M${n(-196 + c * 74 + (r % 2) * 24)} ${n(-176 + r * 20)}h17`
  const pillar = (x: number): string =>
    box(x - 9, -112, 18, 112, 3, { fill: '#fffaf0', ink: '#7a6a5a', w: 3.6 }) +
    box(x - 13, -118, 26, 10, 3, { fill: '#fffaf0', ink: '#7a6a5a', w: 3.6 }) +
    path(`M${n(x - 3)} -102V-8`, { ink: '#d8cdbb', w: 3 })
  return (
    box(-216, -196, 432, 196, 5, { fill: brick, ink: edge, w: 5 }) +
    path(bricks, { ink: '#a8462f', w: 4 }) +
    [-180, -128, 128, 180].map((x) => window(x, -142) + window(x, -52)).join('') +
    // The gable.
    path('M-228 -192L-96 -196L0 -292L96 -196L228 -192V-206L104 -210L0 -312L-104 -210L-228 -206Z', {
      fill: '#3e8e7a',
      ink: '#1d4b3f',
      w: 5,
    }) +
    path('M-88 -199L0 -286L88 -199Z', { fill: '#fff3d6', ink: '#1d4b3f', w: 4.6 }) +
    path(
      'M0 -208V-252M0 -218Q-14 -236 -15 -254M0 -218Q14 -236 15 -254M0 -220Q-24 -228 -28 -242M0 -220Q24 -228 28 -242',
      { ink: '#d9a02a', w: 6 },
    ) +
    path('M-10 -220H10', { ink: '#c8452f', w: 6 }) +
    // The portico, its door and the balcony.
    box(-74, -112, 148, 112, 0, { fill: '#8f3d2b', ink: edge, w: 4 }) +
    path('M-32 0V-70Q-32 -98 0 -98T32 -70V0Z', { fill: '#2f7a6d', ink: '#12382f', w: 4.6 }) +
    path('M0 -96V0', { ink: '#12382f', w: 4 }) +
    oval(-8, -42, 3.4, 3.4, { fill: '#ffd23f', w: 0 }) +
    oval(8, -42, 3.4, 3.4, { fill: '#ffd23f', w: 0 }) +
    [-72, -44, 44, 72].map(pillar).join('') +
    box(-90, -134, 180, 20, 3, { fill: '#fffaf0', ink: '#7a6a5a', w: 4 }) +
    path('M-84 -136V-160H84V-136M-56 -136v-22M-28 -136v-22M0 -136v-22M28 -136v-22M56 -136v-22', {
      ink: '#7a6a5a',
      w: 7,
    }) +
    path('M-84 -136V-160H84V-136M-56 -136v-22M-28 -136v-22M0 -136v-22M28 -136v-22M56 -136v-22', {
      ink: '#fffaf0',
      w: 3,
    }) +
    bunting(-84, -158, 84, -158, 11, 11)
  )
})()
const tree = (x: number, y: number, k: number): string =>
  at(
    x,
    y,
    path('M-6 0L-4 -34H4L6 0Z', { fill: '#8a5a34', w: 3.6 }) +
      path(
        'M-34 -46Q-44 -72 -20 -80Q-14 -104 8 -98Q34 -100 34 -76Q50 -62 34 -44Q18 -30 0 -36Q-22 -28 -34 -46Z',
        { fill: '#6cb35b', ink: '#2f6b2a', w: 4 },
      ) +
      path('M-18 -66q6 -12 18 -13M8 -84q12 0 15 9', { ink: '#93d07f', w: 4 }),
    k,
  )

/** Maryam's plan of it all, on the grass: a sheet as big as a bed, seen from above and a little in front. */
const chart = (w: number, h: number): string => {
  const on = (u: number, v: number): string => n((u - 0.5) * w * (0.82 + 0.18 * v)) + ' ' + n(v * h)
  const many = (all: readonly (readonly [number, number])[], r: number, fill: string): string =>
    all
      .map(([u, v]) => {
        const [x = 0, y = 0] = on(u, v).split(' ').map(Number)
        return oval(x, y, r, r * 0.5, { fill, ink: '#3d6d96', w: 2.6 })
      })
      .join('')
  return (
    path(`M${on(0, 0)}L${on(1, 0)}L${on(1, 1)}L${on(0, 1)}Z`, {
      fill: 'rgba(40,70,30,.25)',
      w: 0,
      more: 'transform="translate(6 9)"',
    }) +
    path(`M${on(0, 0)}L${on(1, 0)}L${on(1, 1)}L${on(0, 1)}Z`, {
      fill: '#fffdf4',
      ink: '#8a7a66',
      w: 4,
    }) +
    // Two and two make one, and again: her plan is a tree.
    path(
      `M${on(0.14, 0.2)}L${on(0.3, 0.46)}L${on(0.44, 0.2)}M${on(0.3, 0.46)}L${on(0.5, 0.74)}L${on(0.68, 0.46)}M${on(0.5, 0.74)}L${on(0.84, 0.76)}`,
      { ink: '#7fa9cf', w: 4 },
    ) +
    many(
      [
        [0.14, 0.2],
        [0.44, 0.2],
        [0.68, 0.46],
      ],
      16,
      '#ffe07a',
    ) +
    many(
      [
        [0.3, 0.46],
        [0.5, 0.74],
      ],
      16,
      '#a9d0fb',
    ) +
    many([[0.84, 0.76]], 20, '#f7b0a0') +
    path(`M${on(0.76, 0.14)}L${on(0.93, 0.14)}M${on(0.78, 0.26)}L${on(0.9, 0.26)}`, {
      ink: '#b8a98f',
      w: 4,
    })
  )
}

/** Where the grass begins. */
export const horizon = ({ play, shape }: Layout): number =>
  play.y + play.h * (shape === 'wide' ? 0.27 : shape === 'square' ? 0.24 : 0.16)

/** How big the hall is, where its middle stands, and its balcony's floor. */
const hallAt = (l: Layout): { x: number; y: number; k: number } => ({
  x: l.play.x + l.play.w * (l.shape === 'tall' ? 0.5 : 0.36),
  y: horizon(l) + 6,
  k: Math.min(l.shape === 'tall' ? 0.9 : 1.1, (horizon(l) - l.view.top - 6) / 300),
})
export const balcony = (l: Layout): { x: number; y: number; k: number } => {
  const at = hallAt(l)
  return { ...at, y: at.y - 134 * at.k }
}

export function room(l: Layout): string {
  const { view: v, play, shape } = l
  const [x0, x1] = [v.left - 10, v.right + 10]
  const w = x1 - x0
  const y = horizon(l)
  const cloud = (x: number, cy: number, k: number): string =>
    at(
      x,
      cy,
      path('M-46 12Q-60 -8 -34 -12Q-30 -34 -6 -28Q12 -42 28 -22Q56 -22 50 12Z', {
        fill: '#fdfeff',
        ink: '#a9cfe2',
        w: 4,
      }),
      k,
    )
  const { x: mid, k } = hallAt(l)
  let mow = ''
  const deep = v.bottom - y
  for (let i = 0; i < 6; i++) {
    const a = x0 + (w * (i + 0.15)) / 6
    const c = mid + (a - mid) * 1.9
    mow += `M${n(a)} ${n(y)}h${n(w / 12)}L${n(c + (w / 12) * 1.9)} ${n(y + deep)}h${n((-w / 12) * 1.9)}Z`
  }
  return (
    box(x0, v.top - 10, w, y - v.top + 30, 0, { fill: '#bfe6f7', w: 0 }) +
    cloud(play.x + play.w * 0.08, v.top + (y - v.top) * 0.35, 0.9) +
    cloud(play.x + play.w * 0.86, v.top + (y - v.top) * 0.4, 0.8) +
    path(
      `M${n(x0)} ${n(y + 10)}V${n(y - 46)}Q${n(x0 + w * 0.12)} ${n(y - 84)} ${n(x0 + w * 0.26)} ${n(y - 44)}T${n(x0 + w * 0.55)} ${n(y - 40)}T${n(x0 + w * 0.8)} ${n(y - 52)}T${n(x1)} ${n(y - 44)}V${n(y + 10)}Z`,
      { fill: '#a5d4a6', ink: '#7fb385', w: 4 },
    ) +
    box(x0, y, w, v.bottom - y + 20, 0, { fill: '#8fce72', ink: '#5d9f49', w: 5 }) +
    path(mow, { fill: '#9bd77f', w: 0 }) +
    tree(mid - 290 * k, y + 8, 1.05 * k) +
    tree(mid + 292 * k, y + 8, 1.2 * k) +
    tree(mid + 370 * k, y + 14, 0.85 * k) +
    at(mid, y + 6, hall, k) +
    (shape === 'wide'
      ? ''
      : at(
          play.x + play.w * (shape === 'tall' ? 0.62 : 0.56),
          v.bottom - (shape === 'tall' ? 176 : 150),
          chart(play.w * (shape === 'tall' ? 0.46 : 0.42), shape === 'tall' ? 84 : 116),
        ))
  )
}
/** The desk that the machine stands on, over the whole of `r`'s width. */
export function desk(r: Rect, bottom: number): string {
  return (
    path(
      `M${n(r.x + 26)} ${n(r.y + 20)}V${n(bottom + 30)}M${n(r.x + r.w - 26)} ${n(r.y + 20)}V${n(bottom + 30)}`,
      { w: 26 },
    ) +
    path(
      `M${n(r.x + 26)} ${n(r.y + 20)}V${n(bottom + 30)}M${n(r.x + r.w - 26)} ${n(r.y + 20)}V${n(bottom + 30)}`,
      { ink: '#c98546', w: 16 },
    ) +
    box(r.x, r.y, r.w, r.h, 9, { fill: '#e2a868', ink: '#5d3312', w: 5 }) +
    path(`M${n(r.x + 16)} ${n(r.y + 8)}h${n(r.w - 32)}`, { ink: '#f7d3a0', w: 4 })
  )
}
