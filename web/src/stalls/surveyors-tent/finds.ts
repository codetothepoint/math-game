// What is in the ground of Radhanath's field (specs/stalls/w04-surveyors-tent.md §3): the chests, what jumps out of them, and what there
// is where no chest is. Each stands on y = 0 with its middle at x = 0, and is about 46 high.
import { box, INK, oval, path, word } from '../../town-games/draw.ts'
import { at, n, see } from './pen.ts'

const W = 2.6
const WOOD = { body: '#c98a4b', lid: '#b06f33', ink: '#4c2a10' }
const GOLD = { fill: '#ffd23f', ink: '#7a4b04' }
/** A chest 48 wide and 36 high. `open` lifts its lid. It has its number where there are two. */
export function chest(open = 0, no = ''): string {
  const lid = open * 13
  return (
    (open > 0
      ? path(`M-22 -19L-20 ${n(-21 - lid)}H20L22 -19Z`, { fill: '#5b3216', ink: WOOD.ink, w: W })
      : '') +
    path(
      `M-24 ${n(-18 - lid)}Q-24 ${n(-36 - lid * 0.7)} 0 ${n(-36 - lid * 0.7)}Q24 ${n(-36 - lid * 0.7)} 24 ${n(-18 - lid)}Z`,
      { fill: WOOD.lid, ink: WOOD.ink, w: W + 0.4 },
    ) +
    path(`M-16 ${n(-21 - lid)}Q-15 ${n(-31 - lid * 0.7)} -3 ${n(-32 - lid * 0.7)}`, {
      ink: '#dca469',
      w: 3,
    }) +
    box(-25, -19, 50, 20, 4, { fill: WOOD.body, ink: WOOD.ink, w: W + 0.4 }) +
    path('M-25 -9H25', { ink: '#a8672f', w: 2 }) +
    path('M-17 -19V1M17 -19V1', { ink: '#4c2a10', w: 6.4 }) +
    path('M-17 -19V1M17 -19V1', { ink: GOLD.fill, w: 2.8 }) +
    (no
      ? `<circle cy="-10" r="10.6" fill="#fffaf0" stroke="${INK}" stroke-width="2.6"/>${word(0, -4.6, 15.5, no)}`
      : box(-6, -18, 12, 12, 3, { ...GOLD, w: 2.4 }) + path('M0 -14V-10', { w: 3 }))
  )
}
/** The hole and the earth round it, 64 wide, its middle at 0, 0. */
export const hole = (t = 1): string =>
  see(
    t,
    `<ellipse cy="2" rx="${n(34 * t)}" ry="${n(13 * t)}" fill="#a9713f" stroke="#4c2a10" stroke-width="2.8"/>` +
      `<ellipse cy="3" rx="${n(25 * t)}" ry="${n(8.4 * t)}" fill="#4f2f18"/>` +
      path('M-31 -4q5 -6 10 -2M20 -7q6 -3 9 3M-22 10q4 4 9 2', { ink: '#d09a62', w: 2.6 }),
  )
/** Earth that flies out behind whoever digs, to the left. */
export const clods = (t: number): string =>
  Array.from({ length: 7 }, (_, i) => {
    const k = (t * 2.3 + i * 0.143) % 1
    const [x, y] = [
      -8 - k * (34 + i * 5),
      -10 - Math.sin(k * Math.PI) * (26 + (i % 3) * 11) + k * 12,
    ]
    return oval(x, y, 4.4 - k * 1.6, 3.8 - k * 1.4, {
      fill: i % 2 ? '#a9713f' : '#7c4d28',
      ink: '#4c2a10',
      w: 1.6,
    })
  }).join('')
/** Light that comes out of an open chest. */
export const shine = (t: number): string =>
  see(
    1 - t,
    Array.from({ length: 9 }, (_, i) => {
      const a = (-160 + i * 17.5) * (Math.PI / 180)
      const [c, s] = [Math.cos(a), Math.sin(a)]
      const [p, q] = [30 + t * 18, 42 + t * 26]
      return path(`M${n(c * p)} ${n(-22 + s * p)}L${n(c * q)} ${n(-22 + s * q)}`, {
        ink: '#ffb51f',
        w: 3.6,
      })
    }).join(''),
  )

const eyes = (x: number, y: number, r: number, gap: number): string =>
  [-gap, gap]
    .map(
      (d) =>
        oval(x + d, y, r, r * 1.1, { fill: '#fff', w: 1.9 }) +
        oval(x + d + r * 0.15, y + r * 0.1, r * 0.55, r * 0.66, { fill: INK, w: 0 }),
    )
    .join('')
export type Good = 'frog' | 'cake' | 'chest' | 'teapot' | 'jack' | 'duck' | 'snowman' | 'gold'
export const GOODS: Readonly<Record<Good, string>> = {
  frog:
    path('M-19 0Q-27 -8 -17 -15Q-10 -8 -8 0ZM19 0Q27 -8 17 -15Q10 -8 8 0Z', {
      fill: '#5fae3c',
      ink: '#1f4a16',
      w: W,
    }) +
    path('M-15 0Q-19 -22 0 -24Q19 -22 15 0Z', { fill: '#7ccb4f', ink: '#1f4a16', w: W }) +
    path('M-8 -1Q-9 -12 0 -12Q9 -12 8 -1Z', { fill: '#e6f6b4', w: 0 }) +
    oval(-8, -24, 6.4, 6.4, { fill: '#7ccb4f', ink: '#1f4a16', w: W }) +
    oval(8, -24, 6.4, 6.4, { fill: '#7ccb4f', ink: '#1f4a16', w: W }) +
    eyes(0, -25, 3.9, 8) +
    path('M-8 -15Q0 -9 8 -15', { ink: '#1f4a16', w: 2.3 }) +
    path('M-9 -31L-11 -43L-4 -37L0 -46L4 -37L11 -43L9 -31Z', { ...GOLD, w: 2.3 }) +
    oval(0, -35, 1.9, 1.9, { fill: '#e4573d', w: 0 }),
  cake:
    path('M-24 0H24', { ink: '#5b7796', w: 6 }) +
    path('M-20 -2V-20H20V-2Z', { fill: '#f7a8c0', ink: '#7e2c46', w: W }) +
    path('M-20 -11H20', { ink: '#fff6e6', w: 4 }) +
    path(
      'M-21 -20Q-21 -27 -14 -27H14Q21 -27 21 -20Q17 -13 13 -19Q9 -12 4 -19Q0 -12 -4 -19Q-9 -12 -13 -19Q-17 -13 -21 -20Z',
      { fill: '#fffaf0', ink: '#7e2c46', w: W },
    ) +
    [-11, 0, 11]
      .map(
        (x, i) =>
          box(x - 2.2, -38, 4.4, 11, 1.6, {
            fill: ['#4fa9d0', '#ffd23f', '#8d63c9'][i] ?? '',
            w: 2,
          }) +
          path(`M${String(x)} -47q4.6 5 0 8q-4.6 -3 0 -8z`, {
            fill: '#ff9a3c',
            ink: '#a8400c',
            w: 1.7,
          }),
      )
      .join(''),
  chest:
    at(0, 0, chest(0), 0.62) +
    path('M0 -25L-9 -33M0 -25L9 -33M0 -25q-8 -2 -10 -8q7 -1 10 8q3 -9 10 -8q-2 6 -10 8z', {
      fill: '#e4573d',
      ink: '#6b1c10',
      w: 2,
    }),
  teapot:
    path('M16 -14Q32 -26 31 -32L26 -33Q22 -24 14 -22Z', { fill: '#4fa9d0', ink: '#173f54', w: W }) +
    path('M-16 -22Q-31 -24 -29 -12Q-27 -3 -15 -6', { ink: '#173f54', w: 7.4 }) +
    path('M-16 -22Q-31 -24 -29 -12Q-27 -3 -15 -6', { ink: '#4fa9d0', w: 3 }) +
    at(
      0,
      -25,
      oval(-8, -11, 5.4, 5.8, { fill: '#c9c2d2', w: 2.2 }) +
        oval(8, -11, 5.4, 5.8, { fill: '#c9c2d2', w: 2.2 }) +
        oval(-8, -11, 2.6, 3, { fill: '#f3a9b5', w: 0 }) +
        oval(8, -11, 2.6, 3, { fill: '#f3a9b5', w: 0 }) +
        path('M-10 4Q-11 -12 0 -12Q11 -12 10 4Z', { fill: '#ded8e6', w: 2.4 }) +
        eyes(0, -4, 2.3, 4) +
        oval(0, 0.4, 2, 1.5, { fill: '#e8718a', w: 0 }) +
        path('M-3 1.4L-11 0M3 1.4L11 0', { w: 1.3 }),
    ) +
    path('M-18 -22Q-24 0 -10 0H10Q24 0 18 -22Z', { fill: '#4fa9d0', ink: '#173f54', w: W }) +
    path('M-13 -17Q-16 -8 -11 -5', { ink: '#bfe6f5', w: 3.4 }) +
    path('M-19 -23H19', { ink: '#173f54', w: 5.4 }) +
    oval(5, -10, 3.6, 3.6, { fill: '#fffaf0', w: 0 }) +
    oval(5, -10, 1.5, 1.5, { fill: '#ffc93c', w: 0 }),
  jack:
    path('M0 -16q-10 -3 0 -6t0 -6t0 -6', { ink: INK, w: 5.6 }) +
    path('M0 -16q-10 -3 0 -6t0 -6t0 -6', { ink: '#c7ccd6', w: 2.4 }) +
    box(-14, -17, 28, 18, 3, { fill: '#8d63c9', ink: '#38205f', w: W }) +
    path('M0 -14l2 4h4l-3 3l1 4l-4 -2l-4 2l1 -4l-3 -3h4z', { fill: '#ffd23f', w: 0 }) +
    path('M-11 -30L-15 -22L-6 -25L0 -19L6 -25L15 -22L11 -30Z', {
      fill: '#ffd23f',
      ink: '#7a4b04',
      w: 2,
    }) +
    oval(0, -38, 10.6, 10.4, { fill: '#ffe0c2', w: W }) +
    path(
      'M-11 -42Q-16 -56 -19 -49Q-14 -46 -11 -42M11 -42Q16 -56 19 -49Q14 -46 11 -42M-11 -42Q-8 -54 0 -52Q8 -54 11 -42Q0 -48 -11 -42Z',
      { fill: '#e4573d', ink: '#6b1c10', w: 2.2 },
    ) +
    oval(-19, -48, 2.4, 2.4, { fill: '#ffd23f', w: 1.6 }) +
    oval(19, -48, 2.4, 2.4, { fill: '#ffd23f', w: 1.6 }) +
    path('M-5.6 -40v2M5.6 -40v2', { w: 3 }) +
    oval(0, -37, 2.5, 2.3, { fill: '#e4573d', w: 0 }) +
    path('M-5 -34Q0 -29 5 -34', { w: 2 }),
  duck:
    path('M-22 -14Q-25 0 -8 0H8Q22 -2 20 -14Q18 -20 8 -16Q-6 -14 -22 -14Z', {
      fill: '#ffd23f',
      ink: '#7a4b04',
      w: W,
    }) +
    path('M-12 -9Q-4 -1 6 -8', { ink: '#dd9a12', w: 2.6 }) +
    oval(9, -25, 11.6, 11, { fill: '#ffd23f', ink: '#7a4b04', w: W }) +
    path('M18 -23Q29 -24 28 -19Q26 -16 17 -18Z', { fill: '#f28a35', ink: '#7a3a06', w: 2.2 }) +
    path('M-2 -28L21 -30', { ink: '#1d4d66', w: 4 }) +
    path('M4 -34H19Q22 -28 18 -23H6Q2 -28 4 -34Z', { fill: '#a9e1f5', ink: '#1d4d66', w: 2.6 }) +
    oval(13, -28, 2.3, 3, { fill: INK, w: 0 }) +
    path('M-3 -18V-40Q-3 -45 2 -45', { ink: '#6b1c10', w: 6.2 }) +
    path('M-3 -18V-40Q-3 -45 2 -45', { ink: '#e4573d', w: 2.8 }),
  snowman:
    oval(0, -11, 15, 11.6, { fill: '#fff', ink: '#5b7796', w: W }) +
    oval(0, -29, 10.6, 10, { fill: '#fff', ink: '#5b7796', w: W }) +
    path('M-10 -21Q0 -16 10 -21L11 -17Q0 -11 -11 -17Z', { fill: '#e4573d', ink: '#6b1c10', w: 2 }) +
    path('M6 -17L9 -6', { ink: '#6b1c10', w: 6 }) +
    path('M6 -17L9 -6', { ink: '#e4573d', w: 2.8 }) +
    path('M-14 -14L-25 -23M14 -14L25 -23', { ink: '#6e4a2a', w: 3 }) +
    path('M-4 -31v.6M4 -31v.6M0 -10v.5M0 -5v.5', { w: 3.4 }) +
    path('M0 -28L11 -26L0 -25Z', { fill: '#f28a35', ink: '#7a3a06', w: 1.6 }) +
    path('M-13 -37H13M-7.6 -38V-49H7.6V-38', { fill: '#4b4455', w: 3.2 }) +
    path('M-7 -41H7', { ink: '#ffc93c', w: 3 }),
  gold:
    path('M-24 0Q-20 -16 -6 -22Q2 -28 10 -20Q21 -14 24 0Z', { ...GOLD, w: W }) +
    [
      [-12, -6],
      [0, -6],
      [12, -6],
      [-6, -14],
      [7, -14],
      [1, -22],
      [-22, -2],
      [22, -2],
    ]
      .map(([x = 0, y = 0]) => oval(x, y, 6.6, 4.4, { fill: '#ffe27a', ink: '#a8700a', w: 2 }))
      .join('') +
    path('M12 -28l2.6 -6l2.6 6l6 2.6l-6 2.6l-2.6 6l-2.6 -6l-6 -2.6z', {
      fill: '#fff',
      ink: '#a8700a',
      w: 1.6,
    }),
}
export type Junk = 'boot' | 'turnip' | 'worm' | 'gnome'
export const JUNK: Readonly<Record<Junk, string>> = {
  boot:
    path('M-12 -38H6V-16Q22 -16 21 -2H-12Z', { fill: '#8a5a34', ink: '#3a2009', w: W }) +
    path('M-13 0H22', { ink: '#3a2009', w: 5.6 }) +
    path('M-13 -38H7', { ink: '#3a2009', w: 5 }) +
    path('M-4 -30H5M-4 -24H5M-3 -18H6', { ink: '#ffe0a8', w: 2.3 }) +
    path('M9 -12Q15 -13 17 -8', { ink: '#c58a58', w: 2.6 }) +
    path('M15 -3l4 -3M13 -5l-1 4', { ink: '#ffe0a8', w: 1.8 }),
  turnip:
    path('M-2 -28Q-14 -36 -12 -48Q-2 -44 0 -30Q0 -46 9 -50Q13 -38 3 -28Z', {
      fill: '#6fbf4a',
      ink: '#23521a',
      w: W,
    }) +
    path('M-17 -18Q-16 -30 0 -30Q16 -30 17 -18Q15 -6 4 -3L0 4L-4 -3Q-15 -6 -17 -18Z', {
      fill: '#fff6ee',
      ink: '#5b2148',
      w: W,
    }) +
    path('M-17 -18Q-16 -30 0 -30Q16 -30 17 -18Q0 -12 -17 -18Z', {
      fill: '#b85aa0',
      ink: '#5b2148',
      w: 2,
    }) +
    path('M-9 -16l5 1.6M9 -16l-5 1.6', { w: 2.2 }) +
    path('M-6 -12v.6M6 -12v.6', { w: 3.4 }) +
    path('M-4 -6Q0 -9 4 -6', { w: 2.1 }),
  worm:
    path('M4 2Q-6 -4 -4 -14Q-3 -22 2 -24', { ink: '#7e2c3a', w: 17 }) +
    path('M4 2Q-6 -4 -4 -14Q-3 -22 2 -24', { ink: '#f29aa4', w: 11.6 }) +
    path('M-9 -8l9 -1M-9 -15l10 1', { ink: '#d4717e', w: 2 }) +
    path('M-2 -23q2.6 2 5 0M5.4 -23q2.6 2 5 0', { w: 2.1 }) +
    path('M3 -18h4', { w: 2 }) +
    at(
      3,
      -30,
      path('M-13 0H13M-8 -1V-15H8V-1', { fill: '#4b4455', w: 3.4 }) +
        path('M-7 -4H7', { ink: '#e4573d', w: 3.2 }),
      1,
      7,
    ) +
    word(20, -32, 13, 'z', '#5b5164') +
    word(27, -41, 10, 'z', '#5b5164'),
  gnome:
    path('M-13 0Q-16 -22 0 -24Q16 -22 13 0Z', { fill: '#4fa9d0', ink: '#173f54', w: W }) +
    path('M-13 -6H13', { ink: '#4c2a10', w: 4.4 }) +
    box(-3.6, -8.6, 7.2, 5.6, 1, { ...GOLD, w: 1.8 }) +
    oval(0, -25, 9, 8, { fill: '#ffd3ae', w: 2.2 }) +
    path('M-11 -25Q-13 -8 0 -6Q13 -8 11 -25Q5 -19 0 -19Q-5 -19 -11 -25Z', {
      fill: '#fff',
      ink: '#6d7684',
      w: 2.2,
    }) +
    path('M-4.4 -26.4v1M4.4 -26.4v1', { w: 2.8 }) +
    oval(0, -22.4, 3, 2.6, { fill: '#ef8f7d', w: 1.8 }) +
    path('M-12 -29Q-6 -48 5 -52Q5 -40 12 -29Q0 -34 -12 -29Z', {
      fill: '#e4573d',
      ink: '#6b1c10',
      w: W,
    }),
}
/** The barn, `w` by `h`, its upper left corner at 0, 0. `crow` ruffles the rooster. */
export function barn(w: number, h: number, crow = 0): string {
  const roof = h * 0.3
  const size = Math.min(21, h * 0.28)
  const boards = [0.2, 0.4, 0.6, 0.8].map((k) => `M${n(w * k)} ${n(roof + 3)}V${n(h - 3)}`).join('')
  const wing = Math.sin(crow * Math.PI * 5) * crow * 22
  const cock =
    path('M-3 0V4M3 0V4', { ink: '#c9781a', w: 2 }) +
    path('M-7 -6Q-16 -16 -17 -6Q-14 -3 -9 -1Z', { fill: '#2f8f6b', ink: '#12402f', w: 1.9 }) +
    path('M-9 -3Q-9 -10 0 -9Q3 -16 7 -14Q12 -8 7 -1Q0 3 -9 -3Z', {
      fill: '#fff6e6',
      ink: '#5e3413',
      w: 2,
    }) +
    at(
      -1,
      -5,
      path('M0 0Q-8 -3 -8 4Q-3 6 1 3Z', { fill: '#f0c98d', ink: '#5e3413', w: 1.7 }),
      1,
      -wing,
    ) +
    path('M4 -14Q4 -19 7 -17Q9 -21 11 -16Q12 -13 9 -12Z', {
      fill: '#e4573d',
      ink: '#6b1c10',
      w: 1.5,
    }) +
    path(crow > 0 ? 'M10 -12L16 -15L12 -10L16 -7Z' : 'M10.4 -11L15.6 -9.6L10 -7.6Z', {
      fill: '#ffc93c',
      ink: '#7a4b04',
      w: 1.5,
    }) +
    path('M7.4 -11.4v.2', { w: 2.4 })
  return (
    box(2, roof * 0.9, w - 4, h - roof * 0.9, 2, { fill: '#d4523a', ink: '#5c170c', w: 2.8 }) +
    path(boards, { ink: '#b03a25', w: 2 }) +
    path(`M-4 ${n(roof + 2)}L${n(w * 0.14)} 0H${n(w * 0.86)}L${n(w + 4)} ${n(roof + 2)}Z`, {
      fill: '#8a93a6',
      ink: '#333a49',
      w: 2.8,
    }) +
    path(`M${n(w * 0.2)} ${n(roof * 0.45)}H${n(w * 0.66)}`, { ink: '#b7bfce', w: 2.6 }) +
    at(w * 0.62, -3 - Math.abs(wing) * 0.1, cock, Math.min(1.05, h / 56)) +
    (() => {
      const bw = size * 2.9
      return (
        box(w / 2 - bw / 2, (h + roof) / 2 - size * 0.66, bw, size * 1.36, 4, {
          fill: '#fffaf0',
          ink: '#5c170c',
          w: 2.2,
        }) + word(w / 2, (h + roof) / 2 + size * 0.38, size, 'Barn', '#4c170c')
      )
    })()
  )
}
/** SV-17, SV-18: the barn has a landmark's string stopped: 44 wide and 24 high, its middle at 0, 0. */
export const shut = (ink: string, dark: string): string =>
  path('M-22 2H-6', { ink: dark, w: 6 }) +
  path('M-22 2H-6', { ink, w: 3 }) +
  path('M1 -2H20V11H1Z', { fill: '#d4523a', ink: '#5c170c', w: 2.2 }) +
  path('M-1.5 -2L3.5 -11H17.5L22.5 -2Z', { fill: '#8a93a6', ink: '#333a49', w: 2.2 }) +
  path('M7.5 11V3H13.5V11', { fill: '#fffaf0', ink: '#5c170c', w: 1.8 }) +
  path('M-7 -8V12', { ink: '#fffaf0', w: 8.4 }) +
  path('M-7 -8V12', { ink: '#c8201a', w: 5 })
