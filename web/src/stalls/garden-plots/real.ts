// The drawings of Garden Plots' For real? page (specs/stalls/w04-garden-plots.md GP-24), one for each of its cards.
import { box, INK, oval, path } from '../../town-games/draw.ts'
import type { LessonArt } from '../bakery/view/lesson.js'
import { stepper } from '../shop/lesson.ts'
import { MADE } from '../shop/look.ts'
import { tag } from './garden.ts'
import { at, planted } from './plants.ts'

const f = (v: number): string => v.toFixed(1)

/** A seed tray with 6 rows of 12 cells, a sprout in each. */
const tray: LessonArt = (_book, _page, a, t, calm) => {
  const step = stepper(t, calm)
  const label = Math.max(15, Math.min(24, a.w * 0.05))
  const c = Math.min((a.w - 40 - label * 1.6) / 12.6, (a.h - 30 - label * 1.6) / 6.6)
  const [w, h] = [c * 12, c * 6]
  const [x, y] = [a.x + (a.w - w + label * 1.5) / 2, a.y + (a.h - h + label * 1.5) / 2]
  const e = c * 0.28
  let cells = ''
  let sprouts = ''
  for (let r = 0; r < 6; r++)
    for (let i = 0; i < 12; i++) {
      const [px, py] = [x + (i + 0.5) * c, y + (r + 0.5) * c]
      cells += box(px - c * 0.43, py - c * 0.43, c * 0.86, c * 0.86, c * 0.16, {
        fill: '#6b4023',
        ink: '#1f2a33',
        w: Math.max(1.4, c * 0.07),
      })
      const k = calm ? 1 : Math.max(0, Math.min(1, (t - 300 - (r + i) * 70) / 350))
      if (k > 0) sprouts += at(px, py + c * 0.06, (c / 46) * k, sprout(r * 12 + i))
    }
  return (
    box(x - e + 3, y - e + 6, w + e * 2, h + e * 2, 12, { fill: 'rgba(30,50,40,.25)', w: 0 }) +
    box(x - e, y - e, w + e * 2, h + e * 2, 12, { fill: '#3f4d59', ink: '#1f2a33', w: 4 }) +
    path(`M${f(x)} ${f(y - e * 0.45)}h${f(w)}`, { ink: '#71838f', w: Math.max(2, e * 0.3) }) +
    cells +
    sprouts +
    `<g opacity="${step(2).toFixed(2)}">` +
    path(`M${f(x)} ${f(y - e - label * 0.9)}h${f(w)}M${f(x - e - label * 0.9)} ${f(y)}v${f(h)}`, {
      ink: MADE,
      w: 3,
    }) +
    tag(x + w / 2, y - e - label * 0.9, '12', label) +
    tag(x - e - label * 0.9, y + h / 2, '6', label) +
    '</g>'
  )
}
/** Only the leaves: the cell is its soil. */
const sprout = (i: number): string => {
  const [fill, ink] = [
    ['#6fd04f', '#2c6b22'],
    ['#54c46a', '#1c6433'],
    ['#93d63f', '#46701a'],
  ][i % 3] ?? ['', '']
  return path(
    'M0 8V-3M0 -2C-3 -14 -15 -15 -18 -8C-14 1 -5 2 0 -2ZM0 -2C3 -15 14 -18 18 -11C15 -2 6 1 0 -2Z',
    {
      fill: fill ?? '',
      ink: ink ?? '',
      w: 2.8,
    },
  )
}

/** Beds in straight rows, and somebody's hoe on the path between two of them. */
const paths: LessonArt = (_book, _page, a, t, calm) => {
  const rows = 3
  const c = Math.min(46, (a.h - 24) / (rows * 2.1))
  const many = Math.max(4, Math.floor((a.w - 44) / c))
  const [w, x] = [many * c, a.x + (a.w - many * c) / 2]
  const gap = (a.h - rows * c - 20) / (rows - 1 + 0.6)
  let s = ''
  for (let r = 0; r < rows; r++) {
    const y = a.y + 10 + gap * 0.3 + r * (c + gap)
    s +=
      box(x - 8, y - 4, w + 16, c + 14, 12, { fill: '#7c4a28', ink: '#5d3417', w: 4 }) +
      box(x - 8, y - 8, w + 16, c + 12, 12, { fill: '#a46a3e', ink: '#5d3417', w: 4 })
    for (let i = 0; i < many; i++) s += at(x + (i + 0.5) * c, y + c * 0.5, c / 46, planted(r + i))
    if (r < rows - 1) {
      // The path, with somebody's boots.
      const py = y + c + gap / 2 + 2
      for (let i = 0; i < many * 0.5; i++)
        s += oval(x + 22 + i * c * 1.9, py + (i % 2 ? 7 : -5), 9, 5, {
          fill: 'rgba(90,60,30,.22)',
          w: 0,
        })
    }
  }
  const k = calm ? 0 : Math.sin(Math.min(1, t / 2200) * Math.PI * 5) * 14
  const hy = a.y + 10 + gap * 0.3 + c + gap / 2
  const hx = x + w * 0.62 + k
  const len = Math.min(190, w * 0.46)
  s +=
    path(`M${f(hx)} ${f(hy + 4)}L${f(hx - len)} ${f(hy - 22)}`, { ink: '#5d3417', w: 11 }) +
    path(`M${f(hx)} ${f(hy + 4)}L${f(hx - len)} ${f(hy - 22)}`, { ink: '#e2a763', w: 5.6 }) +
    path(
      `M${f(hx - 4)} ${f(hy - 6)}Q${f(hx + 14)} ${f(hy - 4)} ${f(hx + 13)} ${f(hy + 12)}H${f(hx - 13)}V${f(hy + 4)}Z`,
      {
        fill: '#dfe8ef',
        ink: INK,
        w: 3.4,
      },
    )
  return s
}

/** A cicada that has come up out of its hole after all those years, and looks about. */
const cicada: LessonArt = (_book, _page, a, t, calm) => {
  const k = calm ? 1 : Math.min(1, Math.max(0, (t - 300) / 900))
  const up = k * k * (3 - 2 * k)
  const u = Math.min(a.w / 330, a.h / 250)
  const [cx, ground] = [a.x + a.w / 2, a.y + a.h * 0.62]
  const [l, r, b] = [a.x + 6, a.x + a.w - 6, a.y + a.h - 6]
  const ghosts = [-1, 1]
    .map((s) =>
      at(
        cx + s * 104 * u,
        ground + 56 * u,
        u * 0.62,
        oval(0, 0, 30, 21, { fill: '#5d3417', ink: '#46250f', w: 4 }) +
          oval(0, 2, 12, 9, { fill: '#c9a06a', ink: '#5e3d1a', w: 3 }) +
          path('M-5 1q2 2 4 0M2 1q2 2 4 0', { w: 2 }) +
          path('M18 -20h8l-8 8h8M31 -31h6l-6 6h6', { ink: '#ffe9c4', w: 2.8 }),
      ),
    )
    .join('')
  const wing = (s: 1 | -1): string =>
    `<g transform="scale(${String(s)} 1)">` +
    path('M6 -30C44 -44 74 -12 70 34C48 32 18 16 6 -6Z', {
      fill: 'rgba(236,248,255,.9)',
      ink: '#c2622c',
      w: 3.6,
    }) +
    path('M8 -26Q42 -18 66 28M10 -16Q36 -4 54 26M34 -32Q50 -10 60 6', { ink: '#d98a52', w: 2.2 }) +
    '</g>'
  const legs = path(
    'M-15 -14L-34 -4L-38 12M15 -14L34 -4L38 12M-14 -30L-30 -38L-38 -30M14 -30L30 -38L38 -30',
    {
      ink: '#2a2730',
      w: 5,
    },
  )
  const bug =
    wing(1) +
    wing(-1) +
    legs +
    path('M-17 -34Q-20 24 0 38Q20 24 17 -34Z', { fill: '#4a4653', ink: '#1c1922', w: 3.6 }) +
    path('M-15 -4Q0 3 15 -4M-15 8Q0 15 15 8M-12 20Q0 26 12 20', { ink: '#e08a3c', w: 3 }) +
    path('M-24 -44Q-22 -64 0 -65Q22 -64 24 -44Q18 -30 0 -30Q-18 -30 -24 -44Z', {
      fill: '#5a5566',
      ink: '#1c1922',
      w: 3.6,
    }) +
    oval(-23, -50, 9, 10, { fill: '#e8432f', ink: '#6b1509', w: 3 }) +
    oval(23, -50, 9, 10, { fill: '#e8432f', ink: '#6b1509', w: 3 }) +
    oval(-25, -53, 2.6, 3, { fill: '#fff', w: 0 }) +
    oval(21, -53, 2.6, 3, { fill: '#fff', w: 0 }) +
    path('M-6 -40q6 5 12 0', { ink: '#ffd9a8', w: 2.6 }) +
    path('M-8 -64q-4 -12 -12 -14M8 -64q4 -12 12 -14', { ink: '#1c1922', w: 3 })
  const years = (s: -1 | 1, text: string): string =>
    tag(cx + s * 104 * u, ground - 60 * u, text, Math.max(17, 25 * u))
  return (
    // Under the ground, where the others are still asleep.
    path(
      `M${f(l)} ${f(ground)}Q${f(cx)} ${f(ground - 12)} ${f(r)} ${f(ground)}V${f(b - 12)}q0 12 -12 12H${f(l + 12)}q-12 0 -12 -12Z`,
      {
        fill: '#a46a3e',
        ink: '#5d3417',
        w: 4,
      },
    ) +
    path(`M${f(l)} ${f(ground)}Q${f(cx)} ${f(ground - 12)} ${f(r)} ${f(ground)}`, {
      ink: '#4a7d33',
      w: 14,
    }) +
    path(`M${f(l)} ${f(ground - 1)}Q${f(cx)} ${f(ground - 13)} ${f(r)} ${f(ground - 1)}`, {
      ink: '#8bcb66',
      w: 7,
    }) +
    ghosts +
    // Its way up, and its hole.
    path(
      `M${f(cx - 17 * u)} ${f(ground)}V${f(b - 34 * u)}q0 ${f(20 * u)} ${f(17 * u)} ${f(20 * u)}t${f(17 * u)} ${f(-20 * u)}V${f(ground)}Z`,
      {
        fill: '#46250f',
        ink: '#2f1809',
        w: 3,
      },
    ) +
    oval(cx, ground - 5 * u, 30 * u, 10 * u, { fill: '#38200f', ink: '#23130a', w: 3 }) +
    at(
      cx,
      ground - (18 + up * 28) * u,
      u * (0.62 + up * 0.5),
      `<g opacity="${Math.min(1, up * 3).toFixed(2)}">${bug}</g>`,
    ) +
    years(-1, '13') +
    years(1, '17')
  )
}

/** In the order of `REAL.cards` (words.ts). */
export const REAL_ART: readonly LessonArt[] = [tray, paths, cicada]
