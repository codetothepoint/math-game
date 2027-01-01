// Who is lost at sea (specs/stalls/w04-lighthouse.md LH-12), as SVG text. Each is about 80 wide with the waterline's middle at 0, 0, and
// what it does best goes round once as `j` runs from 0 to 1 (§3).
import { box, INK, oval, path } from '../../town-games/draw.ts'
import type { Kind } from './rounds.ts'

const f = (v: number): string => String(Math.round(v * 10) / 10)
export const at = (x: number, y: number, inner: string, k = 1, turn = 0): string =>
  `<g transform="translate(${f(x)} ${f(y)})${turn ? ` rotate(${f(turn)})` : ''}${k === 1 ? '' : ` scale(${String(Math.round(k * 1000) / 1000)})`}">${inner}</g>`
const W = 2.8
export const CREAM = '#fffaf0'
export const CORAL = '#f0785a'
const GLASS = '#a9dff2'
/** There and back again while `j` runs. */
const wag = (j: number, n = 2): number => Math.sin(j * Math.PI * 2 * n)
const lift = (j: number): number => Math.sin(Math.min(1, j) * Math.PI)
export const eye = (x: number, y: number, r = 2.5): string =>
  oval(x, y, r, r * 1.2, { fill: INK, w: 0 }) +
  oval(x + r * 0.35, y - r * 0.45, r * 0.38, r * 0.38, { fill: '#fff', w: 0 })
const blush = (x: number, y: number): string => oval(x, y, 3, 1.9, { fill: '#f2a08c', w: 0 })
const smile = (x: number, y: number, w = 5): string =>
  path(`M${f(x - w)} ${f(y)}q${f(w)} ${f(w * 0.9)} ${f(w * 2)} 0`, { w: 2.2 })
/** The water in front of a hull. */
export const ripple = (w = 40): string =>
  path(
    `M${f(-w)} 13q${f(w / 8)} -5 ${f(w / 4)} 0t${f(w / 4)} 0t${f(w / 4)} 0t${f(w / 4)} 0t${f(w / 4)} 0t${f(w / 4)} 0t${f(w / 4)} 0t${f(w / 4)} 0`,
    {
      ink: '#eefaff',
      w: 3.6,
    },
  )
const hull = (d: string, fill: string, band = ''): string =>
  path(d, { fill, w: W + 0.4 }) + (band ? path(band, { ink: '#fffaf0', w: 3.4 }) : '')

const tug = (j: number): string => {
  const puff = (k: number): string => {
    const t = (j * 2 + k / 3) % 1
    return j > 0 && j < 1
      ? oval(13 + t * 16, -56 - t * 22, 4 + t * 7, 3.6 + t * 6, {
          fill: '#fff',
          ink: '#8b97a3',
          w: 2,
          more: `opacity="${f(1 - t * 0.8)}"`,
        })
      : ''
  }
  return (
    [0, 1, 2].map(puff).join('') +
    box(7, -50, 12, 24, 2, { fill: '#e4573d', w: W }) +
    box(7, -50, 12, 7, 1, { fill: INK, w: W }) +
    box(-22, -36, 46, 33, 5, { fill: CREAM, w: W }) +
    box(-27, -40, 56, 7, 3, { fill: '#e4573d', w: W }) +
    box(-19, -33, 32, 26, 3, { fill: GLASS, w: W }) +
    // A bulldog at the wheel, all jowls.
    at(
      -3,
      -19,
      path('M-9 -6Q-16 -13 -6 -12ZM9 -6Q16 -13 6 -12Z', { fill: '#a8713f', w: 2 }) +
        oval(0, 0, 11.4, 11, { fill: '#e8c49a', w: 2.3 }) +
        path('M-1 -10Q-12 -11 -10.6 0Q-5 2 -2 -3Z', { fill: '#a8713f', w: 0 }) +
        oval(-5, 5, 6.4, 5.2, { fill: '#fff4e2', w: 2 }) +
        oval(5, 5, 6.4, 5.2, { fill: '#fff4e2', w: 2 }) +
        oval(0, 1.4, 3.6, 2.5, { fill: INK, w: 0 }) +
        eye(-5, -3.6, 2) +
        eye(5, -3.6, 2),
    ) +
    hull('M-38 -8Q-20 -3 38 -3L29 16H-29Q-36 8 -38 -8Z', '#2f9c93', 'M-34 1Q-16 5 34 5') +
    oval(26, 6, 6, 6, { fill: '#4d4a56', w: 2.4 }) +
    oval(26, 6, 2, 2, { fill: '#2f9c93', w: 1.6 })
  )
}
const duck = (j: number): string =>
  // A boat in the shape of a duck, with two small ones in it who pedal.
  path('M-37 -12Q-44 -26 -34 -24Q-22 -14 4 -15Q24 -16 31 -24Q42 12 10 15H-12Q-36 13 -37 -12Z', {
    fill: '#fbc231',
    w: W + 0.4,
  }) +
  at(-16, -18 - 4 * lift((j * 2) % 1), chick()) +
  at(0, -18 - 4 * lift((j * 2 + 0.5) % 1), chick()) +
  path('M-35 -14Q-20 -8 4 -9Q24 -10 32 -18Q40 12 10 15H-12Q-36 13 -35 -14Z', {
    fill: '#fbc231',
    w: W,
  }) +
  path('M14 -14Q10 -24 14 -34Q18 -50 32 -46Q44 -40 38 -28Q32 -18 34 -6', {
    fill: '#fbc231',
    w: W + 0.4,
  }) +
  path('M15 -14Q24 -8 33 -8L34 -14L26 -24Z', { fill: '#fbc231', w: 0 }) +
  path(
    `M38 -38L52 ${f(-36 - 2 * Math.abs(wag(j)))}L39 -31ZM39 -31L49 ${f(-29 + 3 * Math.abs(wag(j)))}L37 -27Z`,
    { fill: '#f08a24', w: 2.4 },
  ) +
  eye(31, -38, 3) +
  path('M-22 -2Q-10 8 4 -2', { ink: '#c98a10', w: 3 })
const chick = (): string =>
  oval(0, 0, 7, 8, { fill: '#ffe27a', w: 2.2 }) +
  oval(0, -9, 6, 5.6, { fill: '#ffe27a', w: 2.2 }) +
  path('M4.5 -9L10 -7.6L4.5 -6Z', { fill: '#f08a24', w: 1.8 }) +
  eye(1.6, -10, 1.3)
const sail = (j: number): string =>
  path('M4 0V-56', { ink: '#6e3c17', w: 4.4 }) +
  path(`M7 -54Q${f(34 + 5 * wag(j))} -32 33 -11H7Z`, { fill: CORAL, w: W }) +
  path('M8 -32Q24 -30 31 -22M8 -20H33', { ink: '#fff', w: 3 }) +
  path('M4 -56L16 -60L4 -64Z', { fill: '#4f86c6', w: 2 }) +
  // The cat, its tail over the stern.
  path(`M-30 -4Q-42 -12 ${f(-37 + 4 * wag(j))} -24`, { w: 7.4 }) +
  path(`M-30 -4Q-42 -12 ${f(-37 + 4 * wag(j))} -24`, { ink: '#8d8790', w: 3.4 }) +
  path('M-28 0Q-30 -18 -16 -18Q-4 -18 -6 0Z', { fill: '#a9a3ae', w: W }) +
  oval(-16, -25, 13, 11, { fill: '#a9a3ae', w: W }) +
  path('M-27 -30L-27 -41L-18 -35ZM-5 -30L-5 -41L-14 -35Z', { fill: '#a9a3ae', w: 2.4 }) +
  path('M-26 -36Q-16 -43 -6 -36L-8 -40Q-10 -47 -16 -47Q-22 -47 -24 -40Z', { fill: CREAM, w: 2.3 }) +
  eye(-20, -26, 2) +
  eye(-11, -26, 2) +
  path('M-17.4 -22h3.6l-1.8 2Z', { fill: '#e8628f', w: 0 }) +
  path('M-15.6 -20q-2 2.6 -4 .6m4 -.6q2 2.6 4 .6M-26 -22h-6M-26 -20l-5 2M-5 -22h5M-5 -20l4 2', {
    w: 1.6,
  }) +
  hull('M-38 -3H38Q32 15 18 15H-20Q-34 14 -38 -3Z', '#4f86c6', 'M-33 4H33')
const canoe = (j: number): string => {
  const dip = wag(j, 2) * 9
  return (
    path(`M-20 4Q-22 -22 -4 -23Q12 -22 10 4Z`, { fill: '#c98a4b', w: W }) +
    path(
      `M-18 -8Q-27 ${f(-12 - 4 * Math.abs(wag(j, 4)))} -28 ${f(-20 - 4 * Math.abs(wag(j, 4)))}`,
      { w: 6.6 },
    ) +
    path(
      `M-18 -8Q-27 ${f(-12 - 4 * Math.abs(wag(j, 4)))} -28 ${f(-20 - 4 * Math.abs(wag(j, 4)))}`,
      { ink: '#c98a4b', w: 3 },
    ) +
    path('M-14 -4Q-4 0 8 -4L9 -14Q-4 -9 -15 -14Z', { fill: '#e4573d', w: 2.4 }) +
    oval(0, -32, 14, 12, { fill: '#c98a4b', w: W }) +
    path('M-11 -40Q-22 -38 -19 -24Q-10 -22 -9 -36ZM9 -42Q21 -42 20 -28Q12 -24 10 -37Z', {
      fill: '#7a4a24',
      w: 2.5,
    }) +
    oval(4, -27, 8, 6, { fill: '#f3dcb8', w: 2.2 }) +
    oval(6, -30.4, 3.6, 2.6, { fill: INK, w: 0 }) +
    eye(-3.4, -35, 2.1) +
    eye(8, -36, 2.1) +
    (j > 0 && j < 1
      ? path('M2 -24q3 6 6 0Z', { fill: '#f27fa0', w: 1.8 })
      : path('M0 -25q4 3 8 0', { w: 1.8 })) +
    at(
      14,
      -6,
      path('M-3 -18L3 20', { w: 6.4 }) +
        path('M-3 -18L3 20', { ink: '#e8b46a', w: 2.8 }) +
        path('M1 14L9 14Q11 28 5 30Q-1 29 0 18Z', { fill: '#e8b46a', w: 2.3 }),
      1,
      -18 + dip,
    ) +
    hull(
      'M-44 -12Q-22 -1 0 -1T44 -12Q40 14 18 14H-18Q-40 14 -44 -12Z',
      '#3f9b57',
      'M-36 -1Q-18 6 0 6T36 -1',
    )
  )
}
const sub = (j: number): string => {
  const look = wag(j, 1) * 12
  return (
    path('M6 -28V-50', { w: 7.6 }) +
    path('M6 -28V-50', { ink: '#fbc231', w: 3.4 }) +
    at(
      6,
      -50,
      box(look >= 0 ? -5 : -13, -6, 18, 11, 4, { fill: '#fbc231', w: W }) +
        oval(look >= 0 ? 12 : -12, -0.5, 3, 4.4, { fill: GLASS, w: 2.2 }),
    ) +
    path('M-20 -14V-22Q-20 -30 -10 -30H10Q20 -30 20 -22V-14Z', { fill: '#fbc231', w: W }) +
    path('M-36 -6L-46 -16V16L-34 6Z', { fill: '#dd9a12', w: W }) +
    oval(2, 0, 40, 17, { fill: '#fbc231', w: W + 0.4 }) +
    path('M-32 7Q0 18 36 7', { ink: '#dd9a12', w: 3.4 }) +
    oval(17, -2, 12.4, 11.4, { fill: '#7a5206', w: 2.2 }) +
    oval(17, -2, 9.6, 8.8, { fill: GLASS, w: 2.2 }) +
    // A mole, its nose on the glass.
    path('M9 4Q8 -7 17 -7.6Q26 -7 25 4Q17 9 9 4Z', { fill: '#4d4357', w: 2 }) +
    oval(17, 0.6, 3.4, 2.5, { fill: '#f27fa0', w: 1.7 }) +
    path('M11.6 -3.4h4M18.6 -3.4h4', { ink: '#fff', w: 1.8 }) +
    [-22, -5].map((x) => oval(x, -2, 6.4, 6, { fill: GLASS, w: 2.4 })).join('')
  )
}
const ferry = (j: number): string => {
  const x = 15 + 3 * wag(j)
  return (
    // A giraffe has the best view of anybody.
    path(`M7 -18Q10 -36 ${f(x - 6)} -56L${f(x + 5)} -56Q22 -36 23 -18Z`, {
      fill: '#f6c65a',
      w: W,
    }) +
    path(`M12 -26l5 -3M14 -38l5 2M${f(x - 3)} -49l4 -2`, { ink: '#b8742a', w: 4.4 }) +
    path(`M${f(x - 5)} -66V-73M${f(x + 3)} -66V-73`, { w: 2.8 }) +
    oval(x - 5, -74, 2.2, 2.2, { fill: '#b8742a', w: 1.6 }) +
    oval(x + 3, -74, 2.2, 2.2, { fill: '#b8742a', w: 1.6 }) +
    path(`M${f(x - 10)} -62L${f(x - 17)} -66L${f(x - 11)} -57Z`, { fill: '#f6c65a', w: 2 }) +
    path(
      `M${f(x - 10)} -60Q${f(x - 8)} -68 ${f(x + 2)} -67Q${f(x + 10)} -65 ${f(x + 18)} -58Q${f(x + 20)} -51 ${f(x + 12)} -51Q${f(x - 8)} -50 ${f(x - 10)} -60Z`,
      { fill: '#f6c65a', w: 2.5 },
    ) +
    oval(x + 14, -55, 5, 4, { fill: '#fff0cf', w: 0 }) +
    eye(x + 2, -61, 2) +
    path(`M${f(x + 9)} -53.6q4 1.6 7 -.6`, { w: 1.7 }) +
    box(-30, -36, 24, 12, 3, { fill: '#e4573d', w: W }) +
    box(-25, -33, 14, 6, 1.5, { fill: GLASS, w: 1.8 }) +
    box(-34, -24, 66, 22, 4, { fill: CREAM, w: W }) +
    [-28, -13, 2, 17].map((a) => box(a, -19, 10, 9, 2, { fill: GLASS, w: 2.1 })).join('') +
    hull('M-40 -4H42L32 15H-31Z', '#4f86c6', 'M-34 3H35')
  )
}
const raft = (j: number): string => {
  const up = -3 * Math.abs(wag(j))
  return (
    // The bear's own umbrella is the sail.
    at(
      0,
      up,
      path('M14 -10L20 -42', { w: 3.4 }) +
        path(
          'M-8 -44Q-4 -62 20 -62Q46 -60 48 -38Q42 -43 36 -39Q28 -46 20 -41Q12 -47 4 -43Q-2 -47 -8 -44Z',
          { fill: CORAL, w: W },
        ) +
        path('M4 -43Q8 -58 20 -62Q24 -50 20 -41Q12 -47 4 -43Z', { fill: CREAM, w: 2.2 }) +
        path('M36 -39Q34 -56 20 -62Q40 -62 48 -38Q42 -43 36 -39Z', { fill: CREAM, w: 2.2 }),
    ) +
    path('M-26 2Q-30 -24 -10 -25Q10 -24 8 2Z', { fill: '#8a5a34', w: W }) +
    oval(-9, -7, 9, 9, { fill: '#c9975f', w: 0 }) +
    at(
      0,
      up,
      path('M4 -16Q12 -18 15 -12', { w: 8.6 }) +
        path('M4 -16Q12 -18 15 -12', { ink: '#8a5a34', w: 3.8 }),
    ) +
    oval(-20, -42, 5, 5, { fill: '#8a5a34', w: 2.4 }) +
    oval(0, -42, 5, 5, { fill: '#8a5a34', w: 2.4 }) +
    oval(-10, -33, 14, 12, { fill: '#8a5a34', w: W }) +
    oval(-10, -28.6, 7, 5.6, { fill: '#e2bd8a', w: 2 }) +
    oval(-10, -31, 3.2, 2.2, { fill: INK, w: 0 }) +
    eye(-15.4, -35, 2) +
    eye(-4.6, -35, 2) +
    smile(-10, -27, 3) +
    [-30, -15, 0, 15, 30]
      .map(
        (x) =>
          box(x - 8, -3, 16, 15, 7, { fill: '#d9a566', w: 2.6 }) +
          oval(x, 4.5, 3, 3, { ink: '#a8703a', w: 1.8 }),
      )
      .join('') +
    path('M-38 0H38', { ink: '#8a5a34', w: 2.6 })
  )
}
const whale = (j: number): string => {
  const s = j > 0 && j < 1 ? 1 + 0.9 * lift(j) : 0.55
  return (
    path(
      `M8 -25Q6 ${f(-25 - 14 * s)} ${f(-4 - 5 * s)} ${f(-28 - 9 * s)}M8 -25Q10 ${f(-25 - 14 * s)} ${f(20 + 5 * s)} ${f(-28 - 9 * s)}M8 -25V${f(-28 - 17 * s)}`,
      { ink: INK, w: 6.6 },
    ) +
    path(
      `M8 -25Q6 ${f(-25 - 14 * s)} ${f(-4 - 5 * s)} ${f(-28 - 9 * s)}M8 -25Q10 ${f(-25 - 14 * s)} ${f(20 + 5 * s)} ${f(-28 - 9 * s)}M8 -25V${f(-28 - 17 * s)}`,
      { ink: '#bfeaf8', w: 3.2 },
    ) +
    path(
      'M-24 -4Q-40 -6 -44 -24Q-34 -28 -28 -18Q-26 -30 -14 -30Q-13 -18 -19 -11Q-8 -24 10 -24Q38 -21 38 2Q38 15 24 15H-12Q-24 10 -24 -4Z',
      { fill: '#5b9bd5', w: W + 0.4 },
    ) +
    path('M4 15Q20 6 37 6Q34 15 24 15Z', { fill: '#dff1fb', w: 0 }) +
    path('M14 4Q26 10 37 2', { w: 2.4 }) +
    eye(23, -6, 2.7) +
    blush(17, 1) +
    path('M-4 3Q-2 13 9 12Q6 3 -4 3Z', { fill: '#4b84bd', w: 2.3 }) +
    at(-6, -20 - 5 * lift((j * 2) % 1), gull(0, j))
  )
}
/** Also the one that comes up after a flash that finds nobody (LH-07). Its feet are at 0, 0. */
export function gull(turn = 0, j = 0): string {
  return (
    path('M-3 0V-4M3 0V-4', { ink: '#e0852a', w: 2.4 }) +
    path('M-16 -11L-9 -14Q-3 -19 5 -16L10 -10Q6 -3 -2 -3Q-10 -4 -16 -11Z', {
      fill: '#fff',
      w: 2.4,
    }) +
    path(`M-13 -11Q-6 ${f(-15 - 9 * Math.abs(wag(j)))} 3 -11Q-4 -6 -13 -11Z`, {
      fill: '#a5b4c4',
      w: 2.2,
    }) +
    oval(7 + turn, -20, 6.4, 6, { fill: '#fff', w: 2.4 }) +
    path(
      turn < 0
        ? `M${f(2 + turn)} -20L${f(-6 + turn)} -17.6L${f(2 + turn)} -16.4Z`
        : `M${f(12 + turn)} -20.6L${f(20 + turn)} -17.8L${f(12 + turn)} -16.8Z`,
      { fill: '#f4a63a', w: 2 },
    ) +
    eye(8 + turn * 1.3, -21.4, 1.6)
  )
}
const paper = (j: number): string =>
  path('M0 -44L20 -8H-20Z', { fill: '#fff', w: W }) +
  path('M0 -44L2 -8H20Z', { fill: '#dde6ee', w: 0 }) +
  path('M0 -44L20 -8H-20Z', { w: W }) +
  // The mouse keeps hold of the fold, and waves.
  at(
    -17,
    -12 - 2 * Math.abs(wag(j)),
    oval(-7, -18, 6.4, 6.4, { fill: '#c9b8ae', w: 2.2 }) +
      oval(8, -18, 6.4, 6.4, { fill: '#c9b8ae', w: 2.2 }) +
      oval(-7, -18, 3.4, 3.4, { fill: '#f2b8bf', w: 0 }) +
      oval(8, -18, 3.4, 3.4, { fill: '#f2b8bf', w: 0 }) +
      oval(0, 0, 7, 9, { fill: '#e4573d', w: 2.2 }) +
      oval(0, -11, 9, 8, { fill: '#c9b8ae', w: 2.3 }) +
      eye(-3.4, -12, 1.7) +
      eye(3.4, -12, 1.7) +
      oval(0, -8, 2, 1.6, { fill: '#e8628f', w: 0 }) +
      path(`M-6 -2L-15 ${f(-8 - 7 * Math.abs(wag(j, 3)))}`, { w: 5.4 }) +
      path(`M-6 -2L-15 ${f(-8 - 7 * Math.abs(wag(j, 3)))}`, { ink: '#c9b8ae', w: 2.4 }),
  ) +
  path('M-42 -18L-20 14H20L42 -18L14 -5H-14Z', { fill: '#fff', w: W + 0.2 }) +
  path('M42 -18L14 -5L20 14Z', { fill: '#dde6ee', w: 2 }) +
  path('M-27 -4H-8M-22 3H6', { ink: '#b9c6d2', w: 2.4 })
const bath = (j: number): string =>
  path('M30 -2V-34Q30 -40 24 -40H18', { w: 7 }) +
  path('M30 -2V-34Q30 -40 24 -40H18', { ink: '#dd9a12', w: 3 }) +
  path('M12 -40L24 -40L26 -33H9Z', { fill: '#fbc231', w: 2.2 }) +
  (j > 0 && j < 1
    ? path(
        [0, 1, 2].map((i) => `M${f(13 + i * 5)} ${f(-30 + ((j * 40 + i * 5) % 16))}v5`).join(''),
        { ink: '#4fa9d0', w: 2.6 },
      )
    : '') +
  // The hippo, in a shower cap.
  path('M-26 -2Q-27 -18 -12 -19Q6 -18 6 -2Z', { fill: '#a493b8', w: W }) +
  oval(-21, -37, 4, 4.4, { fill: '#a493b8', w: 2.2 }) +
  oval(3, -37, 4, 4.4, { fill: '#a493b8', w: 2.2 }) +
  oval(-9, -31, 13, 11, { fill: '#a493b8', w: W }) +
  path('M-21 -35Q-24 -52 -9 -53Q6 -52 3 -35Q-9 -41 -21 -35Z', { fill: '#8fd0ea', w: 2.4 }) +
  [
    [-15, -44],
    [-7, -48],
    [-2, -42],
  ]
    .map(([x = 0, y = 0]) => oval(x, y, 1.9, 1.9, { fill: '#fff', w: 0 }))
    .join('') +
  oval(-9, -22, 15, 9, { fill: '#b9a9cb', w: 2.5 }) +
  oval(-14, -25, 1.9, 1.5, { fill: INK, w: 0 }) +
  oval(-4, -25, 1.9, 1.5, { fill: INK, w: 0 }) +
  eye(-14, -33, 2) +
  eye(-4, -33, 2) +
  path('M-18 -19Q-9 -14 0 -19', { w: 2 }) +
  box(-13, -18.4, 3, 4, 1, { fill: '#fff', w: 1.4 }) +
  path('M-38 -8H36Q40 -8 39 -4Q34 14 18 14H-20Q-36 14 -41 -4Q-42 -8 -38 -8Z', {
    fill: CREAM,
    w: W + 0.3,
  }) +
  path('M-36 -3H35', { ink: '#d6c9ae', w: 2.6 }) +
  [
    [-31, -10, 6],
    [-22, -13, 5],
    [13, -12, 6],
    [22, -10, 5],
  ]
    .map(([x = 0, y = 0, r = 0]) =>
      oval(x, y - 2 * Math.abs(wag(j)), r, r, { fill: '#fff', ink: '#9ccbdd', w: 1.9 }),
    )
    .join('')
const teacup = (j: number): string =>
  path('M28 -18Q46 -20 42 -6Q38 4 24 4', { w: 9 }) +
  path('M28 -18Q46 -20 42 -6Q38 4 24 4', { ink: CREAM, w: 4 }) +
  at(
    -2,
    -9 * lift((j * 2) % 1),
    path('M-20 -4Q-22 -36 -2 -36Q20 -36 18 -4Z', { fill: '#62b34c', w: W }) +
      oval(-12, -40, 7.4, 7.4, { fill: '#62b34c', w: 2.5 }) +
      oval(9, -40, 7.4, 7.4, { fill: '#62b34c', w: 2.5 }) +
      oval(-12, -40.6, 4.4, 4.6, { fill: '#fff', w: 1.7 }) +
      oval(9, -40.6, 4.4, 4.6, { fill: '#fff', w: 1.7 }) +
      eye(-11, -40, 2.2) +
      eye(10, -40, 2.2) +
      path('M-15 -27Q-2 -17 13 -27', { w: 2.5 }) +
      blush(-15, -23) +
      blush(13, -23),
  ) +
  // It rows with the spoon.
  at(
    -26,
    -12,
    path('M6 -14L-4 14', { w: 6 }) +
      path('M6 -14L-4 14', { ink: '#cfd6da', w: 2.6 }) +
      oval(-6, 19, 4.6, 7, { fill: '#cfd6da', w: 2.2 }),
    1,
    14 * wag(j),
  ) +
  path('M-32 -18H30Q32 -18 31 -14Q28 14 10 14H-12Q-30 14 -33 -14Q-34 -18 -32 -18Z', {
    fill: CREAM,
    w: W + 0.3,
  }) +
  path('M-29 -11H28', { ink: CORAL, w: 3.4 }) +
  [-16, 0, 15]
    .map(
      (x) =>
        oval(x, 0, 4, 4, { fill: CORAL, w: 0 }) + oval(x, 0, 1.5, 1.5, { fill: '#fbc231', w: 0 }),
    )
    .join('')
const ram = (x: number, y: number, up: number): string =>
  at(
    x,
    y,
    [
      [-7, -3],
      [0, -7],
      [7, -3],
      [-5, 4],
      [5, 4],
      [0, 2],
    ]
      .map(([a = 0, b = 0]) => oval(a, b, 6.4, 6, { fill: '#fff', w: 2.2 }))
      .join('') +
      oval(0, 0, 10, 8.4, { fill: '#fff', w: 0 }) +
      oval(0, -8, 6.4, 7.4, { fill: '#4d4357', w: 2 }) +
      path('M-2.8 -9h.2M2.8 -9h.2', { ink: '#fff', w: 3 }) +
      at(
        0,
        -12 - up,
        path('M-7 0Q-15 -3 -13 -11Q-9 -6 -5 -5ZM7 0Q15 -3 13 -11Q9 -6 5 -5Z', {
          fill: CREAM,
          w: 1.9,
        }) +
          path('M-8 1Q-8 -9 0 -9.6Q8 -9 8 1Z', { fill: '#c3ccd4', w: 2.1 }) +
          path('M-8 1H8M0 -9V1', { ink: '#dd9a12', w: 2.4 }),
      ),
  )
const longship = (j: number): string =>
  path('M2 -6V-60', { ink: '#6e3c17', w: 4 }) +
  path('M-21 -58H25Q29 -44 25 -31H-21Q-17 -44 -21 -58Z', { fill: CREAM, w: W }) +
  path('M-11 -57Q-7 -44 -11 -32M2 -57V-32M15 -57Q19 -44 15 -32', { ink: '#e4573d', w: 6 }) +
  path('M-21 -58H25Q29 -44 25 -31H-21Q-17 -44 -21 -58Z', { w: W }) +
  [-19, 2, 22].map((x, i) => ram(x, -11, 9 * lift((j * 2 + i * 0.3) % 1))).join('') +
  path('M-38 -2Q-46 -14 -42 -28Q-36 -34 -32 -28Q-37 -28 -36 -20Q-34 -10 -28 -4Z', {
    fill: '#a8672f',
    w: W,
  }) +
  path('M34 -4Q40 -12 37 -24Q34 -34 42 -38Q50 -38 52 -29L43 -27Q46 -12 42 -2Z', {
    fill: '#a8672f',
    w: W,
  }) +
  eye(43, -32.4, 1.8) +
  hull('M-40 -4Q0 4 42 -4Q36 15 16 15H-16Q-35 15 -40 -4Z', '#a8672f') +
  [-22, -7, 8, 23]
    .map(
      (x, i) =>
        oval(x, 4, 6.4, 6.4, { fill: i % 2 ? '#fbc231' : '#2f9c93', w: 2.3 }) +
        oval(x, 4, 1.8, 1.8, { fill: INK, w: 0 }),
    )
    .join('')

const DRAWN: Readonly<Record<Kind, (j: number) => string>> = {
  tug,
  duck,
  sail,
  canoe,
  sub,
  ferry,
  raft,
  whale,
  paper,
  bath,
  teacup,
  longship,
}
/** One of them afloat. `j`: how far along what it does best is, 0 when it only floats. */
export const boat = (who: Kind, j = 0): string => DRAWN[who](j) + ripple()

/** LH-05: nobody can tell who it is. */
export const unknown = (): string => {
  const gray = { ink: '#647886', w: 3 }
  return (
    path('M-2 -4V-54', { ...gray, w: 4.4 }) +
    path('M3 -52Q30 -34 31 -10H3Z', { fill: '#c3ced6', ...gray }) +
    path('M-7 -44Q-26 -28 -28 -10H-7Z', { fill: '#b2c0ca', ...gray }) +
    path('M-38 -5H38Q33 15 20 15H-20Q-33 15 -38 -5Z', { fill: '#dfe7ec', ...gray }) +
    `<text x="0" y="13" font-size="22" text-anchor="middle" fill="#3f5361">?</text>`
  )
}

// ── who comes up after a flash that finds nobody (LH-07) ──
const fish = (shake: number): string =>
  path('M-12 -14Q-26 -26 -28 -12Q-26 -2 -12 -12Z', { fill: '#e07a3c', w: 2.5 }) +
  path('M-16 -12Q-12 -30 6 -28Q22 -24 22 -12Q16 2 0 2Q-12 0 -16 -12Z', { fill: '#f6a04a', w: W }) +
  path('M-4 -26Q-8 -12 -4 1M4 -27Q0 -12 4 2', { ink: '#fff4e2', w: 3.6 }) +
  oval(12 + shake * 0.4, -16, 4.6, 5, { fill: '#fff', w: 2 }) +
  eye(13 + shake * 0.6, -15.6, 2.2) +
  oval(20 + shake * 0.3, -9, 2.4, 3, { fill: INK, w: 0 })
const octopus = (shake: number): string => {
  const arms =
    'M-17 2Q-28 10 -34 0Q-38 -10 -30 -13M17 2Q28 10 34 0Q38 -10 30 -13M-9 4Q-13 12 -20 11M9 4Q13 12 20 11M0 4V12'
  return (
    path(arms, { w: 9.4 }) +
    path(arms, { ink: '#ee86b2', w: 4.6 }) +
    path('M-15 2Q-27 -16 -21 -30Q-14 -44 0 -44Q14 -44 21 -30Q27 -16 15 2Q0 10 -15 2Z', {
      fill: '#ee86b2',
      w: W,
    }) +
    path('M-15 3Q0 9 15 3L13 -5Q0 0 -13 -5Z', { fill: '#ee86b2', w: 0 }) +
    oval(-13, -35, 3, 3.6, { fill: '#f7b6d2', w: 0 }) +
    oval(-6, -38, 2, 2.4, { fill: '#f7b6d2', w: 0 }) +
    oval(-7 + shake * 0.5, -20, 5.4, 6.2, { fill: '#fff', w: 2 }) +
    oval(8 + shake * 0.5, -20, 5.4, 6.2, { fill: '#fff', w: 2 }) +
    eye(-6.6 + shake * 0.8, -19.4, 2.5) +
    eye(8.4 + shake * 0.8, -19.4, 2.5) +
    path(`M${f(-3.4 + shake * 0.5)} -7.4q4 -3.4 8 0`, { w: 2.2 })
  )
}
export const VISITORS = ['gull', 'fish', 'octopus'] as const
/** A gull with its feet at 0, 0. */
export const perched = (shake: number): string => at(0, 0, gull(shake - 5), 1.5)
/** `shake`: how far its head is turned, from -6 to 6. */
export const visitor = (i: number, shake: number): string =>
  [at(0, 14, gull(shake - 5), 1.5), fish(shake), octopus(shake)][i % 3] + ripple(28)
