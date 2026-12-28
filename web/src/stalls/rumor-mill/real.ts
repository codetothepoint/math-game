// The three pictures of "For real?" (specs/stalls/w09-rumor-mill.md RM-32), as SVG text, each 258 by 150.
import { INK } from '../shop/world-09.ts'
import { box, dot, f, oval, path, put } from '../shop/pen.ts'

const DARK = '#6b432e'
/** A bucket of ice over somebody's head, on a lawn. */
function bucket(): string {
  let s =
    box(0, 0, 258, 150, 0, { fill: '#bfe0ea' }) +
    dot(222, 28, 15, { fill: '#fbeecb' }) +
    path('M0 112Q60 96 130 106T258 100V150H0z', { fill: '#a9cf97', ink: '#5f8a5c', w: 2 })
  // Who is under it, shoulders up, with the hands on the bucket.
  s +=
    path('M78 150Q80 106 129 106T180 150z', { fill: '#4c7186', ink: INK, w: 2.6 }) +
    box(119, 92, 20, 20, 7, { fill: DARK, ink: INK, w: 2.4 }) +
    path('M88 126Q58 96 90 46', { ink: INK, w: 17 }) +
    path('M88 126Q58 96 90 46', { ink: DARK, w: 12 }) +
    path('M170 126Q200 96 168 46', { ink: INK, w: 17 }) +
    path('M170 126Q200 96 168 46', { ink: DARK, w: 12 })
  s +=
    oval(129, 78, 23, 25, { fill: DARK, ink: INK, w: 2.6 }) +
    path('M105 76Q104 50 129 51T153 76Q148 62 129 62T105 76z', {
      fill: '#2a1c28',
      ink: INK,
      w: 2,
    }) +
    path('M115 78q5 -5 9 0M134 78q5 -5 9 0', { ink: INK, w: 2.8 }) +
    path('M119 88q10 10 20 0z', { fill: '#fff', ink: INK, w: 2.2 })
  // The water and the ice, down past the face on either side.
  s +=
    path('M92 38Q88 62 97 92Q101 62 110 52Q129 40 148 52Q158 62 162 92Q170 62 166 38z', {
      fill: 'rgba(143,208,226,.85)',
      ink: '#3f86a3',
      w: 2,
    }) + path('M99 52Q97 66 99 78M159 52Q162 66 159 78', { ink: '#fff', w: 2.6 })
  for (const [x, y, turn] of [
    [98, 58, 20],
    [160, 62, -15],
    [104, 94, 40],
    [156, 98, 12],
    [84, 84, -20],
    [174, 86, 30],
    [128, 48, 8],
  ] as const)
    s += put(
      x,
      y,
      1,
      box(-6, -6, 12, 12, 2.5, { fill: '#f2fbff', ink: '#3f86a3', w: 1.8 }) +
        path('M-3 -2.5h4', { ink: '#bfe0ea', w: 1.8 }),
      turn,
    )
  // Upside down.
  s +=
    path('M88 40L98 6H160L170 40z', { fill: '#d9574a', ink: INK, w: 2.6 }) +
    path('M94 20H164', { ink: 'rgba(255,255,255,.5)', w: 4 }) +
    box(84, 35, 90, 9, 4, { fill: '#e8786c', ink: INK, w: 2.4 }) +
    dot(90, 42, 7.5, { fill: DARK, ink: INK, w: 2.2 }) +
    dot(168, 42, 7.5, { fill: DARK, ink: INK, w: 2.2 })
  return s
}
const FACES = ['#c08d68', '#e0b48c', '#8a5a3c', '#f0cba6', '#6b432e'] as const
const BACKS = ['#a9cbe0', '#f6d079', '#b0d1a7', '#f0b9cc', '#c2b1d8', '#eebba8'] as const
/** A phone, and all the little screens that came of one. */
function screens(): string {
  let s = box(0, 0, 258, 150, 0, { fill: '#5b4a72' })
  const one = (x: number, y: number, i: number, k: number): string =>
    put(
      x,
      y,
      k,
      box(-17, -13, 34, 26, 4, { fill: BACKS[i % 6] ?? BACKS[0], ink: INK, w: 2 }) +
        path('M-9 13Q-9 3 0 3T9 13z', { fill: '#4c7186', ink: INK, w: 1.5 }) +
        dot(0, -1, 5, { fill: FACES[i % 5] ?? FACES[0], ink: INK, w: 1.5 }) +
        path('M-6 -10H6L4.5 -5H-4.5z', { fill: '#d9574a', ink: INK, w: 1.4 }),
    )
  // From the phone out, more and more of them.
  const rows: readonly (readonly [x: number, n: number, k: number, apart: number])[] = [
    [108, 2, 1.15, 52],
    [156, 4, 0.92, 34],
    [198, 6, 0.72, 24.5],
    [235, 9, 0.54, 16.6],
  ]
  let i = 0
  rows.forEach(([x, n, , apart], r) => {
    const next = rows[r + 1]
    for (let j = 0; j < n; j++) {
      const y = 75 + (j - (n - 1) / 2) * apart
      if (r === 0) s += path(`M68 75L${f(x - 18)} ${f(y)}`, { ink: '#f2a58f', w: 2.4 })
      if (next)
        for (const m of [0, 1]) {
          const to = Math.min(next[1] - 1, Math.round(((j + m * 0.6) / n) * next[1]))
          s += path(
            `M${f(x + 15)} ${f(y)}L${f(next[0] - 12)} ${f(75 + (to - (next[1] - 1) / 2) * next[3])}`,
            { ink: 'rgba(242,165,143,.75)', w: 1.8 },
          )
        }
      i++
    }
  })
  i = 0
  for (const [x, n, k, apart] of rows)
    for (let j = 0; j < n; j++) s += one(x, 75 + (j - (n - 1) / 2) * apart, i++, k)
  return (
    s +
    box(16, 20, 58, 110, 11, { fill: INK, ink: '#1c1430', w: 2.4 }) +
    box(22, 31, 46, 86, 4, { fill: '#cfe6ea' }) +
    path('M30 117Q30 92 45 92T60 117z', { fill: '#c4705a', ink: INK, w: 2 }) +
    dot(45, 80, 11, { fill: FACES[2], ink: INK, w: 2 }) +
    path('M33 50H57L53 65H37z', { fill: '#d9574a', ink: INK, w: 2 }) +
    path('M34 72l-2 9M56 72l2 9M45 67v5', { ink: '#3f86a3', w: 3 }) +
    path('M41 124h8', { ink: '#8d83a3', w: 2.4 })
  )
}
/** A crowd in which every hand holds a phone already. */
function everyone(): string {
  let s =
    box(0, 0, 258, 150, 0, { fill: '#f3d9b0' }) +
    path('M0 0H258V40Q190 58 129 46T0 52z', { fill: '#f7e6c8' })
  const TOPS = ['#c4705a', '#4c7186', '#4f8272', '#7a5f86', '#d9925a'] as const
  const HAIR = ['#2a1c28', '#4a3028', '#8a6a3a', '#d8d2d8', '#6b3a2a'] as const
  const one = (x: number, y: number, k: number, i: number): string => {
    const skin = FACES[(i * 3 + 1) % 5] ?? FACES[0]
    const side = i % 2 ? 1 : -1
    const arm = `M${f(side * 11)} 20Q${f(side * 21)} 8 ${f(side * 16)} -14`
    return put(
      x,
      y,
      k,
      path(arm, { ink: INK, w: 9.4 }) +
        path(arm, { ink: skin, w: 5.6 }) +
        path('M-17 44Q-18 13 0 13T17 44z', { fill: TOPS[i % 5] ?? TOPS[0], ink: INK, w: 2 }) +
        dot(0, 1, 11, { fill: skin, ink: INK, w: 2 }) +
        path(
          i % 3 === 0
            ? 'M-12 5Q-15 -14 0 -13T12 5Q9 -5 0 -5T-12 5z'
            : i % 3 === 1
              ? 'M-11 -1Q-10 -13 0 -13T11 -1Q4 -7 -11 -1z'
              : 'M-13 12Q-17 -14 0 -14T13 12Q9 8 9 -2Q0 -8 -9 -2Q-9 8 -13 12z',
          { fill: HAIR[(i * 2 + (i % 3)) % 5] ?? HAIR[0], ink: INK, w: 1.7 },
        ) +
        path('M-4.5 2v1.5M4.5 2v1.5', { ink: INK, w: 2.4 }) +
        path('M-3 7.5q3 1.5 6 0', { ink: INK, w: 1.8 }) +
        put(
          side * 15.5,
          -21,
          1,
          box(-6, -10, 12, 20, 3, { fill: INK, ink: INK, w: 1.8 }) +
            box(-4, -7.5, 8, 14, 1, { fill: '#cfe6ea' }) +
            path('M0 2.5l-2.6 -2.5a1.7 1.7 0 0 1 2.6 -1.9a1.7 1.7 0 0 1 2.6 1.9z', {
              fill: '#d9574a',
            }),
          side * 8,
        ),
    )
  }
  let i = 0
  for (const [y, n, k, apart] of [
    [44, 7, 0.72, 39],
    [78, 6, 0.95, 48],
    [118, 5, 1.2, 58],
  ] as const)
    for (let j = 0; j < n; j++) s += one(129 + (j - (n - 1) / 2) * apart, y, k, i++)
  return s
}
export const PICTURES = [bucket(), screens(), everyone()] as const
