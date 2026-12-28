// The goat, the sheep and the pig of Feed Barn (specs/stalls/w04-feed-barn.md FE-01): each a head on its neck, looking a little to
// the right, with 0, 0 where the neck comes over the half door. About 130 high.
import { oval, path } from '../../town-games/draw.ts'
import { eye, lips, n, put, type Face } from './face.ts'

/** A crescent of a horn, up from x, y and back. */
const horn = (x: number, y: number, k = 1): string =>
  put(
    x,
    y,
    path('M-9 4Q-16 -26 -40 -38Q-46 -41 -43 -45Q-8 -48 9 0Z', { fill: '#c9ab84' }) +
      path('M-11 -8l13 -7M-18 -20l12 -10M-28 -30l8 -10', { ink: '#8d6d49', w: 3.4 }),
    ` scale(${String(k)})`,
  )

export function goat(f: Face, body = true): string {
  const up = f.ears ?? 0
  const [coat, shade] = ['#fff4de', '#ead2a8']
  const drop = (f.jaw ?? 0) * 4
  const ear = (side: 1 | -1): string =>
    put(
      side * 27 + 3,
      -92,
      path('M-2 -9Q26 -20 45 2Q48 8 40 9Q16 16 -2 8Z', { fill: coat }) +
        path('M8 -3Q24 -8 36 3Q20 8 8 3Z', { fill: '#f3aeb0', w: 0 }),
      ` scale(${String(side)} 1) rotate(${n(24 - up * 50)})`,
    )
  return (
    (body
      ? path('M-40 44Q-34 0 -20 -46H32Q42 0 46 44Z', { fill: coat }) +
        path('M-28 40Q-24 6 -16 -20', { ink: shade, w: 8 }) +
        // A bell, so that everybody knows where it is.
        path('M-29 -6Q4 16 37 -6', { ink: '#c8452f', w: 11 }) +
        path('M-29 -6Q4 16 37 -6', { ink: '#ff8b6b', w: 3 }) +
        path('M-5 5Q-5 -4 5 -4T15 5L18 20H-8Z', { fill: '#ffd23f', w: 4 }) +
        oval(5, 22, 4.5, 4, { fill: '#8a5426', w: 3 })
      : '') +
    horn(-6, -112) +
    horn(20, -112, 0.94) +
    ear(-1) +
    ear(1) +
    // The beard, behind the chin.
    path(
      `M-3 ${n(-32 + drop)}Q-6 ${n(-8 + drop)} 6 ${n(2 + drop)}Q10 ${n(-6 + drop)} 14 ${n(-1 + drop)}Q22 ${n(-12 + drop)} 22 ${n(-32 + drop)}Z`,
      { fill: '#fffdf6' },
    ) +
    path(
      `M-29 -94Q-28 -118 3 -118Q34 -118 35 -94Q35 -68 30 -46Q26 ${n(-24 + drop)} 10 ${n(-24 + drop)}T-10 -46Q-26 -68 -29 -94Z`,
      { fill: coat },
    ) +
    path('M-22 -96Q-20 -72 -6 -50', { ink: shade, w: 7 }) +
    // A tuft between its horns.
    path('M-8 -117Q-6 -98 4 -94Q6 -102 12 -98Q20 -106 20 -117Q6 -124 -8 -117Z', {
      fill: '#e3bd84',
      w: 4,
    }) +
    path('M1 -53Q10 -57 19 -53Q17 -46 10 -45Q3 -46 1 -53Z', { fill: '#c9687a', w: 3.2 }) +
    path(`M10 -45V${n(-37 + drop * 0.6)}`, { w: 3.2 }) +
    lips(10, -37 + drop * 0.6, 10, f) +
    eye(-9, -76, 10, f.eyes, { flat: true, iris: '#ffc93c' }) +
    eye(23, -76, 10, f.eyes, { flat: true, iris: '#ffc93c' })
  )
}

/** Wool: a ring of curls. */
const wool = (x: number, y: number, rx: number, ry: number, count: number, turn = 0): string => {
  let d = ''
  for (let i = 0; i <= count; i++) {
    const a = turn + (i / count) * Math.PI * 2
    const [px, py] = [x + Math.cos(a) * rx, y + Math.sin(a) * ry]
    d += i === 0 ? `M${n(px)} ${n(py)}` : `A${n(rx * 0.34)} ${n(rx * 0.34)} 0 0 1 ${n(px)} ${n(py)}`
  }
  return `${d}Z`
}
export function sheep(f: Face, body = true): string {
  const up = f.ears ?? 0
  const [face, dark] = ['#6a5f78', '#51475e']
  const drop = (f.jaw ?? 0) * 4
  const ear = (side: 1 | -1): string =>
    put(
      side * 28 + 4,
      -84,
      path('M-2 -8Q22 -16 38 2Q42 9 34 11Q12 16 -2 8Z', { fill: face }) +
        path('M8 -2Q20 -6 29 4Q17 8 8 4Z', { fill: '#e8a0aa', w: 0 }),
      ` scale(${String(side)} 1) rotate(${n(28 - up * 56)})`,
    )
  return (
    (body
      ? path(wool(2, 6, 45, 42, 11, 0.3), { fill: '#fffdf6' }) +
        path('M-26 -4q7 8 14 0M2 6q7 8 14 0M-10 20q7 8 14 0M22 -8q6 7 12 0', {
          ink: '#d9cfbf',
          w: 4,
        })
      : '') +
    path(wool(4, -92, 38, 32, 10, 0.1), { fill: '#fffdf6' }) +
    ear(-1) +
    ear(1) +
    path(
      `M-22 -86Q-22 -108 5 -108Q32 -108 32 -86Q32 -60 27 -44Q22 ${n(-26 + drop)} 8 ${n(-26 + drop)}T-9 -44Q-22 -62 -22 -86Z`,
      { fill: face },
    ) +
    path('M-16 -84Q-15 -66 -5 -50', { ink: dark, w: 6 }) +
    path(wool(5, -108, 22, 12, 7, 0.2), { fill: '#fffdf6' }) +
    path('M-6 -110q6 7 12 0M10 -106q5 6 10 0', { ink: '#d9cfbf', w: 3.6 }) +
    eye(-7, -76, 10, f.eyes) +
    eye(21, -76, 10, f.eyes) +
    path('M1 -50Q8 -55 15 -50Q14 -43 8 -42Q2 -43 1 -50Z', { fill: '#2f2838', w: 0 }) +
    path(`M8 -42V${n(-37 + drop * 0.6)}`, { ink: '#2f2838', w: 3.4 }) +
    lips(8, -38 + drop * 0.6, 8, f)
  )
}

export function pig(f: Face, body = true): string {
  const up = f.ears ?? 0
  const [skin, shade, dark] = ['#ffb3c0', '#f58fa3', '#e06a84']
  const drop = (f.jaw ?? 0) * 4
  const ear = (side: 1 | -1): string =>
    put(
      side * 27 + 2,
      -101,
      path('M-15 6Q-14 -20 8 -34Q22 -16 18 12Q8 14 3 6Z', { fill: skin }) +
        path('M-5 2Q-3 -14 7 -22Q13 -10 12 6Z', { fill: dark, w: 0 }),
      ` scale(${String(side)} 1) rotate(${n(18 - up * 26)})`,
    )
  return (
    (body
      ? path('M-42 44Q-46 -24 -24 -44H34Q52 -24 48 44Z', { fill: skin }) +
        path('M-32 36Q-34 -4 -24 -22', { ink: shade, w: 8 }) +
        path('M-20 -18Q4 -2 32 -18', { ink: shade, w: 5 })
      : '') +
    ear(-1) +
    ear(1) +
    path(
      `M-43 -70Q-44 -110 3 -110Q50 -110 49 -70Q49 ${n(-26 + drop)} 4 ${n(-26 + drop)}T-43 -70Z`,
      { fill: skin },
    ) +
    path('M-34 -76Q-34 -46 -16 -37', { ink: shade, w: 7 }) +
    oval(-26, -58, 9, 6.5, { fill: '#ff8ea6', w: 0 }) +
    oval(41, -58, 6, 6, { fill: '#ff8ea6', w: 0 }) +
    lips(8, -39 + drop * 0.7, 14, f) +
    oval(9, -60, 21, 15.5, { fill: shade }) +
    oval(2, -60, 4, 6, { fill: '#8e2f4a', w: 0 }) +
    oval(17, -60, 4, 6, { fill: '#8e2f4a', w: 0 }) +
    path('M-4 -70q8 -5 17 -4', { ink: '#ffd0d8', w: 3.4 }) +
    eye(-14, -84, 9.5, f.eyes) +
    eye(26, -84, 9.5, f.eyes)
  )
}
