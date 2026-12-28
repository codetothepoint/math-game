// The three pictures of "For real?" (specs/stalls/w09-vine-wall.md VW-32), as SVG text, each 258 by 150.
import { C } from '../../places/world-09/colors.js'
import { box, dot, f, oval, path, put } from '../shop/pen.ts'
import { STEM } from './draw.ts'

const G = String
/** A kudzu leaf has three lobes. Its stalk is at 0, 0 and it hangs down. */
const leaf = (x: number, y: number, k: number, turn: number, fill: string): string =>
  put(
    x,
    y,
    k,
    path('M0 0Q-9 -3 -14 5Q-15 12 -7 13Q-8 22 0 28Q8 22 7 13Q15 12 14 5Q9 -3 0 0z', {
      fill,
      ink: STEM.edge,
      w: 1.8,
    }) + path('M0 2V21M0 8L-8 8M0 8L8 8', { ink: 'rgba(47,90,58,.5)', w: 1.3 }),
    turn,
  )
const GREENS = ['#6aa35c', '#7fb56c', '#5b9450', '#8cc078'] as const
/** Leaves over all of a shape: `row`s of them, each from one x to another at a height, the higher ones on top of none. */
function drape(rows: readonly (readonly [x0: number, x1: number, y: number])[], k: number): string {
  let s = ''
  rows.forEach(([x0, x1, y], r) => {
    const many = Math.max(1, Math.round((x1 - x0) / (17 * k)))
    for (let i = 0; i <= many; i++) {
      const x = x0 + ((x1 - x0) * i) / many
      const n = i * 7 + r * 5
      s += leaf(
        x,
        y + ((n * 13) % 7) - 3,
        k * (0.86 + ((n * 11) % 5) * 0.06),
        ((n * 29) % 44) - 22,
        GREENS[n % 4] ?? GREENS[0],
      )
    }
  })
  return s
}
/** A shed and a fence, with kudzu over most of both. */
function kudzu(): string {
  let s =
    box(0, 0, 258, 150, 0, { fill: '#cfe6ee' }) +
    dot(226, 26, 13, { fill: '#fbeecb' }) +
    oval(60, 126, 120, 26, { fill: '#a9c791' }) +
    box(0, 120, 258, 30, 0, { fill: '#8fb377' })
  // The shed.
  s +=
    box(24, 58, 96, 74, 2, { fill: '#b5654f', ink: C.clayI, w: 2.4 }) +
    path('M40 60V130M56 60V130M104 60V130', { ink: 'rgba(84,38,58,.35)', w: 1.8 }) +
    box(66, 82, 30, 50, 2, { fill: '#7f4336', ink: C.clayI, w: 2.2 }) +
    dot(90, 108, 2, { fill: '#e9ae3c' }) +
    path('M14 62L72 24L130 62z', { fill: '#8c97a8', ink: C.steelI, w: 2.4 })
  // The fence.
  s += path('M118 98H258M118 116H258', { ink: '#8a5f3a', w: 6 })
  for (let i = 0; i < 6; i++)
    s += box(138 + i * 23, 84, 9, 48, 2, { fill: '#c89b6b', ink: '#6b4526', w: 1.8 })
  s += drape(
    [
      [16, 40, 52],
      [22, 74, 34],
      [40, 102, 22],
      [12, 52, 66],
      [12, 44, 84],
      [10, 40, 104],
    ],
    0.86,
  )
  s += drape(
    [
      [112, 176, 82],
      [116, 200, 96],
      [108, 214, 111],
    ],
    0.86,
  )
  // Its tip goes on along the fence.
  s +=
    path('M204 90Q222 72 236 80Q246 86 242 93Q237 97 234 91', { ink: STEM.edge, w: 5 }) +
    path('M204 90Q222 72 236 80Q246 86 242 93Q237 97 234 91', { ink: STEM.fill, w: 2.6 }) +
    leaf(218, 80, 0.6, -14, GREENS[1])
  return s
}
const pot = (x: number, y: number): string =>
  path(`M${G(x - 20)} ${G(y - 28)}h40l-5 28h-30z`, { fill: C.rust, ink: C.clayI, w: 2.4 }) +
  box(x - 23, y - 34, 46, 9, 3, { fill: '#e6956f', ink: C.clayI, w: 2.4 })
/** A sprout with its foot at x, y, and so many pairs of leaves. */
function sprout(x: number, y: number, high: number, k: number): string {
  const many = Math.max(1, Math.round(high / 17))
  let s = ''
  const stem = `M${f(x)} ${f(y)}Q${f(x + high * 0.09)} ${f(y - high * 0.5)} ${f(x)} ${f(y - high)}`
  s += path(stem, { ink: STEM.edge, w: 5.4 * k }) + path(stem, { ink: STEM.fill, w: 2.8 * k })
  for (let i = 1; i <= many; i++) {
    const at = i / many
    const [px, py] = [x + high * 0.18 * at * (1 - at), y - high * at]
    for (const t of [-1, 1])
      s += path(
        `M${f(px)} ${f(py)}q${f(t * 5 * k)} ${f(-10 * k)} ${f(t * 17 * k)} ${f(-7 * k)}q${f(t * -4 * k)} ${f(10 * k)} ${f(t * -17 * k)} ${f(7 * k)}z`,
        { fill: STEM.leaves[i % 2] ?? STEM.leaves[0], ink: STEM.edge, w: 1.7 * k },
      )
  }
  return s
}
/** A camera on its stand, under a lamp, before a plant in a pot. */
function camera(): string {
  return (
    box(0, 0, 258, 150, 0, { fill: '#e8dfcf' }) +
    box(0, 124, 258, 26, 0, { fill: '#b98a5e' }) +
    path('M0 124H258', { ink: '#7a5234', w: 2.4 }) +
    // What the lamp lights.
    path('M176 22L136 124H238L206 22z', { fill: 'rgba(255,246,205,.8)' }) +
    path('M191 0V12', { ink: INKY, w: 3 }) +
    path('M170 26Q172 10 191 10Q210 10 212 26z', { fill: C.slate, ink: INKY, w: 2.4 }) +
    pot(188, 126) +
    sprout(188, 94, 50, 0.95) +
    // The stand and the camera.
    path('M66 78L44 128M66 78L88 128M66 78V128', { ink: INKY, w: 7 }) +
    path('M66 78L44 128M66 78L88 128M66 78V128', { ink: '#8c97a8', w: 3 }) +
    box(34, 40, 60, 40, 6, { fill: '#4b5468', ink: INKY, w: 2.6 }) +
    box(46, 31, 24, 11, 3, { fill: '#343c55', ink: INKY, w: 2.4 }) +
    box(92, 46, 20, 28, 4, { fill: '#343c55', ink: INKY, w: 2.4 }) +
    box(110, 43, 7, 34, 3, { fill: '#8c97a8', ink: INKY, w: 2.2 }) +
    dot(46, 52, 3.4, { fill: '#d9534a' }) +
    path('M58 54H84M58 62H84M58 70H76', { ink: '#6c768c', w: 3 }) +
    // The wait between two pictures.
    dot(134, 34, 17, { fill: '#fffaf0', ink: INKY, w: 2.6 }) +
    path('M134 23V34L142 39', { ink: INKY, w: 3 }) +
    path('M134 20v1.5M148 34h-1.5M134 48v-1.5M120 34h1.5', { ink: INKY, w: 2.2 })
  )
}
const INKY = '#33294a'
/** A strip of film, a plant taller on every picture. */
function film(): string {
  let s =
    box(0, 0, 258, 150, 0, { fill: '#f1d9a6' }) + box(-6, 22, 270, 106, 0, { fill: '#33303f' })
  for (let i = 0; i < 14; i++)
    s +=
      box(i * 19.4 + 3, 28, 10, 8, 2, { fill: '#f1d9a6' }) +
      box(i * 19.4 + 3, 114, 10, 8, 2, { fill: '#f1d9a6' })
  ;[8, 17, 28, 40].forEach((high, i) => {
    const x = 6 + i * 63
    s +=
      box(x, 42, 57, 66, 3, { fill: ['#d6ebf1', '#cfe6ee', '#d6ebf1', '#cfe6ee'][i] ?? '' }) +
      box(x, 96, 57, 12, 0, { fill: '#a77b58' }) +
      sprout(x + 28, 97, high, 0.6 + i * 0.09)
  })
  return s
}
export const PICTURES = [kudzu(), camera(), film()] as const
