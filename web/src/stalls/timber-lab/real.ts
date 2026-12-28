// The three pictures of "For real?" (specs/stalls/w09-timber-lab.md TL-32), as SVG text, each 258 by 150.
import { C } from '../../places/world-09/colors.js'
import { seededRandom } from '../shared/random.ts'
import { box, dot, f, oval, path, put, text } from '../shop/pen.ts'
import { INK, PAPER } from '../shop/world-09.ts'

const EDGE = '#6a4326'
const wood = (x: number, y: number, w: number, h: number, fill = '#d9ae7a'): string => {
  let grain = ''
  const n = Math.max(2, Math.round(w / 11))
  for (let i = 1; i < n; i++)
    grain += `M${f(x + (i * w) / n)} ${f(y + 4)}q${i % 2 ? 3 : -3} ${f(h * 0.4)} 0 ${f(h - 8)}`
  return (
    box(x, y, w, h, 3, { fill, ink: EDGE, w: 2.2 }) +
    path(grain, { ink: 'rgba(140,88,46,.4)', w: 1.5 })
  )
}
const TONES = ['#4d6b52', '#5d7f5f', '#3f5a49'] as const
function mold(
  x: number,
  y: number,
  w: number,
  h: number,
  n: number,
  r: number,
  seed: number,
): string {
  const random = seededRandom(seed)
  return Array.from({ length: n }, (_, i) =>
    dot(
      x + r + random() * (w - 2 * r),
      y + r + random() * (h - 2 * r),
      r * (0.65 + random() * 0.45),
      {
        fill: TONES[i % 3] ?? TONES[0],
        ink: '#22372c',
        w: 0.9,
      },
    ),
  ).join('')
}
const drop = (x: number, y: number, k = 1): string =>
  put(
    x,
    y,
    k,
    path('M0 -7q6 7 6 10a6 6 0 0 1 -12 0q0 -3 6 -10z', { fill: '#8fd0d8', ink: '#33586c', w: 1.6 }),
  )

/** Boards on a rack in a damp room, and somebody's hand with a dropper over them. */
function rack(): string {
  let s =
    box(0, 0, 258, 150, 0, { fill: '#cfe0dc' }) +
    box(0, 118, 258, 32, 0, { fill: '#a9b9b4' }) +
    path('M0 118H258', { ink: '#5c7a78', w: 2.4 })
  // mist
  for (const [x, y, w] of [
    [14, 20, 56],
    [92, 12, 40],
    [196, 24, 50],
    [30, 104, 44],
    [178, 108, 60],
  ] as const)
    s += path(`M${String(x)} ${String(y)}q${f(w / 4)} -8 ${f(w / 2)} 0t${f(w / 2)} 0`, {
      ink: 'rgba(255,255,255,.85)',
      w: 4,
    })
  for (let i = 0; i < 5; i++) {
    const x = 34 + i * 40
    s += wood(x, 40, 25, 76)
    if (i < 3) s += mold(x + 2, 46, 21, 62, 5 + i * 3, 2.8, 20 + i)
  }
  s +=
    box(20, 112, 218, 10, 4, { fill: C.slate, ink: C.slateI, w: 2.2 }) +
    path('M34 122V146M224 122V146', { ink: C.slateI, w: 5 })
  // the dropper
  s += put(
    207,
    26,
    1,
    path('M-3 8L-3 -14H3V8L0 15z', { fill: '#eaf6f4', ink: INK, w: 2 }) +
      box(-6, -28, 12, 16, 5, { fill: C.clay, ink: C.clayI, w: 2 }) +
      path('M-2.4 -4H2.4V7L0 12L-2.4 7z', { fill: '#5d7f5f' }),
    24,
  )
  return s + drop(20, 52) + drop(246, 70, 0.8) + drop(16, 84, 0.7)
}
/** A bare board thick with mold beside one that was treated, a week on. */
function week(): string {
  const side = (x: number, clean: boolean): string =>
    wood(x, 34, 74, 92) +
    (clean ? mold(x + 6, 40, 62, 80, 3, 3.2, 5) : mold(x + 3, 37, 68, 86, 150, 4.6, 8))
  return (
    box(0, 0, 258, 150, 0, { fill: '#f0dfc3' }) +
    box(0, 124, 258, 26, 0, { fill: '#b98a62' }) +
    path('M0 124H258', { ink: EDGE, w: 2.4 }) +
    side(26, false) +
    side(158, true) +
    // a spray bottle in between
    put(
      129,
      98,
      0.92,
      box(-13, -14, 26, 42, 7, { fill: '#8fd0d8', ink: '#33586c', w: 2.2 }) +
        box(-6, -26, 12, 13, 2, { fill: PAPER, ink: INK, w: 2 }) +
        path('M-6 -26h-9v-8h22q5 0 5 5v3z', { fill: C.clay, ink: C.clayI, w: 2 }) +
        path('M8 -20q7 3 6 10', { ink: C.clayI, w: 2.6 }) +
        box(-9, -2, 18, 16, 2, { fill: PAPER }),
    ) +
    box(92, 8, 74, 24, 8, { fill: PAPER, ink: INK, w: 2 }) +
    text(129, 20, 15, '1 week')
  )
}
/** A beam with its rings, and a clock that counts in years. */
function beam(): string {
  let rings = ''
  for (const r of [27, 21, 15.5, 10, 5])
    rings += oval(66, 88, r * 1.02, r, { ink: '#6e4a30', w: 1.9 })
  const [cx, cy, R] = [194, 72, 46]
  let ticks = ''
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6
    const from = i % 3 ? 0.86 : 0.78
    ticks += `M${f(cx + Math.sin(a) * R * from)} ${f(cy - Math.cos(a) * R * from)}L${f(cx + Math.sin(a) * R * 0.93)} ${f(cy - Math.cos(a) * R * 0.93)}`
  }
  return (
    box(0, 0, 258, 150, 0, { fill: '#e2d3ea' }) +
    box(0, 122, 258, 28, 0, { fill: '#b9a3c4' }) +
    path('M0 122H258', { ink: '#5c4a5e', w: 2.4 }) +
    path('M66 58H132V118H66z', { fill: '#94735a', ink: '#4a3428', w: 2.4 }) +
    path('M78 70q26 5 52 -1M94 84q20 -4 36 0M92 100q18 5 38 0', {
      ink: 'rgba(60,38,26,.5)',
      w: 1.8,
    }) +
    path('M131 60v56', { ink: '#4a3428', w: 2.6 }) +
    oval(66, 88, 33, 32, { fill: '#c39a70', ink: '#4a3428', w: 2.6 }) +
    rings +
    dot(66, 88, 2.4, { fill: '#6e4a30' }) +
    path('M66 88L88 66', { ink: '#4a3428', w: 2.4 }) +
    dot(cx + 3, cy + 4, R, { fill: 'rgba(40,25,50,.2)' }) +
    dot(cx, cy, R, { fill: PAPER, ink: INK, w: 3 }) +
    path(
      `M${f(cx)} ${f(cy)}V${f(cy - R * 0.93)}A${f(R * 0.93)} ${f(R * 0.93)} 0 0 1 ${f(cx)} ${f(cy + R * 0.93)}z`,
      { fill: '#f7dc9a' },
    ) +
    path(ticks, { ink: INK, w: 2.2 }) +
    path(`M${f(cx)} ${f(cy)}V${f(cy - R * 0.62)}M${f(cx)} ${f(cy)}V${f(cy + R * 0.5)}`, {
      ink: INK,
      w: 4,
    }) +
    dot(cx, cy, 4, { fill: C.clay, ink: INK, w: 1.8 }) +
    box(cx - 51, 124, 102, 21, 8, { fill: PAPER, ink: INK, w: 2 }) +
    text(cx, 134.8, 14, '5,730 years')
  )
}
export const PICTURES = [rack(), week(), beam()] as const
