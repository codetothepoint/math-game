// The three pictures of "For real?" (specs/stalls/w09-culture-room.md CR-61), as SVG text, each 258 by 150.
import { C } from '../../places/world-09/colors.js'
import { box, dot, path, put } from './draw.ts'
import { INK } from './skin.ts'

const STONES = ['#e9dcc6', '#dccbb2', '#e3d3bb'] as const
const EDGE = '#a08d7c'
/** An old wall in the rain, with a crack down it. */
function wall(): string {
  let s = box(0, 0, 258, 150, 0, { fill: '#bcd3dc' })
  for (let row = 0; row < 5; row++)
    for (let i = -1; i < 6; i++)
      s += box(i * 56 + (row % 2) * 28, 34 + row * 26, 56, 26, 3, {
        fill: STONES[(row * 2 + i + 6) % 3] ?? STONES[0],
        ink: EDGE,
        w: 1.6,
      })
  const crack = 'M138 30L124 56L146 82L128 108L148 154'
  s += path(crack, { ink: INK, w: 8 }) + path(crack, { ink: '#6a4b57', w: 4 })
  for (const [x, y] of [
    [30, 8],
    [72, 16],
    [112, 6],
    [166, 14],
    [206, 7],
    [238, 20],
    [52, 24],
    [186, 26],
  ] as const)
    s += path(`M${String(x)} ${String(y)}l-5 13`, { ink: '#5c93b5', w: 3 })
  for (const [x, y] of [
    [96, 132],
    [172, 138],
    [108, 142],
  ] as const)
    s += box(x, y, 9, 6, 2, { fill: STONES[1], ink: EDGE, w: 1.2 })
  return s
}
/** Cells, most of them in a crust of limestone. */
function cells(): string {
  const one = (x: number, y: number, turn: number, crust: boolean): string => {
    let s = ''
    if (crust)
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * 2 * Math.PI
        s += put(
          Math.cos(a) * 30,
          Math.sin(a) * 17,
          1,
          box(-7, -7, 14, 14, 2, { fill: i % 2 ? '#fffdf6' : '#ece3d2', ink: '#8b7a72', w: 1.5 }),
          (a * 180) / Math.PI,
        )
      }
    return put(
      x,
      y,
      1,
      s +
        box(-22, -10, 44, 20, 10, { fill: '#d98f6b', ink: C.clayI, w: 2.2 }) +
        path('M-11 -3H4', { ink: 'rgba(255,255,255,.7)', w: 2.4 }),
      turn,
    )
  }
  return (
    box(0, 0, 258, 150, 0, { fill: '#f3e3b4' }) +
    one(52, 42, 20, false) +
    one(134, 34, -11, true) +
    one(212, 56, 29, true) +
    one(70, 108, -23, true) +
    one(160, 104, 9, true) +
    one(228, 124, -17, false)
  )
}
/** The cloister of a monastery, whole. */
function cloister(): string {
  let s =
    box(0, 0, 258, 150, 0, { fill: '#f6d9a8' }) +
    dot(214, 34, 17, { fill: '#fbeecb' }) +
    box(0, 128, 258, 22, 0, { fill: '#c9b58c' }) +
    box(22, 44, 214, 88, 2, { fill: '#efe2cc', ink: '#8b7560', w: 2.2 }) +
    box(14, 36, 230, 13, 3, { fill: C.clay, ink: C.clayI, w: 2.2 })
  for (let i = 0; i < 4; i++) {
    const x = 36 + i * 50
    s += path(`M${String(x)} 131V90a18 18 0 0 1 36 0V131z`, {
      fill: '#7d6272',
      ink: '#8b7560',
      w: 2,
    })
  }
  return s
}
export const PICTURES = [wall(), cells(), cloister()] as const
