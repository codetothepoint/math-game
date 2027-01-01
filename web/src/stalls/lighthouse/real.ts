// The three pictures of For real? (specs/stalls/w04-lighthouse.md LH-31), as SVG text, each 258 by 150.
import { box, INK, oval, path, word } from '../../town-games/draw.ts'
import { at, CORAL, CREAM, eye, gull } from './boats.ts'

const f = (v: number): string => String(Math.round(v * 10) / 10)
/** A lens of a lighthouse: a tall beehive of glass rings in brass, on a tray that it floats in. */
function lens(): string {
  let rings = ''
  for (const [y, w] of [
    [26, 20],
    [35, 29],
    [44, 36],
    [88, 36],
    [97, 29],
    [106, 20],
  ] as const)
    rings += path(
      `M${String(128 - w)} ${String(y + 7)}Q128 ${String(y - 2)} ${String(128 + w)} ${String(y + 7)}`,
      { ink: '#4b9dc0', w: 3 },
    )
  return (
    path('M112 18H144L170 46V96L144 120H112L86 96V46Z', { fill: '#bfeaf8', ink: '#7a5206', w: 7 }) +
    path('M112 18H144L170 46V96L144 120H112L86 96V46Z', { ink: '#f2bd35', w: 3 }) +
    rings +
    [26, 19, 11]
      .map((r, i) =>
        oval(128, 70, r, r, {
          fill: i === 2 ? '#fff3b0' : i ? '#e2f6fd' : '#cdeffa',
          ink: '#4b9dc0',
          w: 2.6,
        }),
      )
      .join('') +
    path('M98 52L106 42M152 104L160 94', { ink: '#fff', w: 4 }) +
    box(82, 118, 92, 9, 3, { fill: '#f2bd35', w: 3 }) +
    // The tray of liquid metal.
    path('M66 122H190L182 142H74Z', { fill: '#8a949e', w: 3 }) +
    oval(128, 124, 58, 6.4, { fill: '#dfe7ec', w: 2.4 }) +
    box(84, 113, 88, 9, 3, { fill: '#f2bd35', w: 2.8 })
  )
}
/** A keeper beside it, no taller than half of it. */
const keeper = (): string =>
  at(
    222,
    142,
    path('M-12 0V-34Q-12 -46 0 -46Q12 -46 12 -34V0Z', { fill: '#3f5f86', w: 2.8 }) +
      path('M-10 -38L-26 -52', { w: 8 }) +
      path('M-10 -38L-26 -52', { ink: '#3f5f86', w: 3.4 }) +
      oval(0, -56, 11, 11.4, { fill: '#8a5636', w: 2.6 }) +
      path('M-13 -60Q-12 -71 0 -71Q12 -71 13 -60Z', { fill: '#2c4666', w: 2.5 }) +
      path('M-14 -60H8', { w: 3.4 }) +
      eye(-5, -56, 1.7) +
      eye(3, -56, 1.7) +
      path('M-5 -50q3 2.6 6 0', { w: 1.9 }) +
      path('M0 -40V-14', { ink: '#f2bd35', w: 2.4, more: 'stroke-dasharray="0.1 8"' }),
  )
const turning =
  box(0, 0, 258, 150, 0, { fill: '#33466b', w: 0 }) +
  path('M0 128H258V150H0Z', { fill: '#a8713f', w: 0 }) +
  path('M0 128H258', { ink: '#5e3413', w: 3 }) +
  path('M84 62L0 30V112L84 78Z', { fill: 'rgba(255,236,150,.5)', w: 0 }) +
  path('M172 62L258 30V112L172 78Z', { fill: 'rgba(255,236,150,.5)', w: 0 }) +
  lens() +
  keeper() +
  path('M60 102A70 22 0 0 0 92 119', { ink: '#fff', w: 8 }) +
  path('M60 102A70 22 0 0 0 92 119', { ink: '#1463a8', w: 4 }) +
  path('M80 108L94 120L77 125', { ink: '#1463a8', w: 4 })

const tower = (x: number, y: number, k: number, band: string): string =>
  at(
    x,
    y,
    path('M-15 0L-10 -66H10L15 0Z', { fill: CREAM, w: 3 }) +
      path('M-13.6 -18L-12.2 -36H12.2L13.6 -18Z', { fill: band, w: 0 }) +
      path('M-11.2 -50L-10 -66H10L11.2 -50Z', { fill: band, w: 0 }) +
      path('M-15 0L-10 -66H10L15 0Z', { w: 3 }) +
      box(-13, -71, 26, 6, 2, { fill: '#4d4a56', w: 2.4 }) +
      box(-7, -85, 14, 14, 2, { fill: '#fff3b0', w: 2.6 }) +
      path('M-10 -85L0 -95L10 -85Z', { fill: '#4d4a56', w: 2.6 }),
    k,
  )
/** Flashes along a line of time: where each is, and how long it lasts. */
const flashes = (
  x: number,
  y: number,
  w: number,
  all: readonly (readonly [number, number])[],
): string =>
  box(x, y - 9, w, 18, 5, { fill: '#1d2947', ink: '#8fa3c8', w: 2 }) +
  all.map(([a, b]) => box(x + a * w, y - 5.4, b * w, 10.8, 3, { fill: '#ffe27a', w: 0 })).join('')
const names =
  box(0, 0, 258, 150, 0, { fill: '#2b3a63', w: 0 }) +
  [
    [24, 20],
    [118, 12],
    [146, 34],
    [230, 18],
    [96, 40],
  ]
    .map(([x = 0, y = 0]) => oval(x, y, 1.8, 1.8, { fill: '#fff', w: 0 }))
    .join('') +
  path('M64 27L0 6V58ZM66 27L128 2V56Z', { fill: 'rgba(255,236,150,.42)', w: 0 }) +
  path('M194 33L150 18V50ZM196 33L258 10V60Z', { fill: 'rgba(255,236,150,.42)', w: 0 }) +
  path('M0 104Q36 88 82 96Q110 100 128 108Q160 92 204 98Q236 98 258 106V150H0Z', {
    fill: '#3f7f5a',
    ink: '#1d3a2b',
    w: 3,
  }) +
  path('M0 116H258V150H0Z', { fill: '#31588c', w: 0 }) +
  tower(65, 103, 0.96, CORAL) +
  tower(195, 103, 0.9, '#4f86c6') +
  flashes(14, 132, 104, [
    [0.06, 0.1],
    [0.4, 0.1],
    [0.74, 0.1],
  ]) +
  flashes(142, 132, 104, [
    [0.05, 0.1],
    [0.2, 0.1],
    [0.55, 0.1],
    [0.7, 0.1],
  ])

/** The ship from above, its bow up, a dial round it, and what is off to its right. */
function lookout(): string {
  const [cx, cy, r] = [92, 80, 56]
  let marks = ''
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6
    const s = i % 3 ? 6 : 11
    marks += `M${f(cx + Math.sin(a) * (r - s))} ${f(cy - Math.cos(a) * (r - s))}L${f(cx + Math.sin(a) * r)} ${f(cy - Math.cos(a) * r)}`
  }
  return (
    box(0, 0, 258, 150, 0, { fill: '#5bb3d8', w: 0 }) +
    path(
      'M14 24q6 -5 12 0t12 0M196 128q6 -5 12 0t12 0M150 20q6 -5 12 0t12 0M10 132q6 -5 12 0t12 0',
      { ink: '#a5dcf1', w: 3.2 },
    ) +
    oval(cx, cy, r, r, { fill: 'rgba(255,253,246,.55)', ink: '#1463a8', w: 3 }) +
    path(
      `M${String(cx)} ${String(cy)}V${String(cy - r)}A${String(r)} ${String(r)} 0 0 1 ${String(cx + r)} ${String(cy)}Z`,
      { fill: '#bfe0f5', w: 0 },
    ) +
    path(marks, { ink: '#1463a8', w: 3 }) +
    path(
      `M${String(cx)} ${String(cy - r - 10)}Q${String(cx + 20)} ${String(cy - 26)} ${String(cx + 17)} ${String(cy + 34)}Q${String(cx)} ${String(cy + 44)} ${String(cx - 17)} ${String(cy + 34)}Q${String(cx - 20)} ${String(cy - 26)} ${String(cx)} ${String(cy - r - 10)}Z`,
      { fill: '#9aa8b5', w: 3.2 },
    ) +
    box(cx - 10, cy - 14, 20, 30, 4, { fill: '#dfe5ea', w: 2.6 }) +
    // The lookout, and where they point.
    path(`M${String(cx + 4)} ${String(cy)}H${String(cx + 76)}`, { ink: '#fff', w: 8 }) +
    path(
      `M${String(cx + 4)} ${String(cy)}H${String(cx + 76)}M${String(cx + 66)} ${String(cy - 8)}l11 8l-11 8`,
      { ink: '#c8322b', w: 4 },
    ) +
    oval(cx, cy, 9, 9, { fill: '#8a5636', w: 2.6 }) +
    oval(cx, cy, 6.4, 6.4, { fill: '#fff', w: 2 }) +
    at(206, 100, gull(-3), 1.7) +
    path('M184 106q5 -5 11 0t11 0t11 0t11 0', { ink: '#eefaff', w: 3.4 }) +
    path(
      'M176 10H242Q248 10 248 16V38Q248 44 242 44H218L208 55L206 44H176Q170 44 170 38V16Q170 10 176 10Z',
      { fill: '#fffdf6', w: 3 },
    ) +
    word(209, 35, 22, '0-9-0', INK)
  )
}
export const PICTURES: readonly string[] = [turning, names, lookout()]
