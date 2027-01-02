// What Right turns only is drawn with (specs/games/w04-compass-point.md CO-901 to CO-904): Eulerwick's green and its lanes of shell by
// day, its houses, and from above the ice cream cart with AST-3R pushing it.
import { box as rect, INK, oval, path } from '../draw.ts'
import { n } from '../fair.ts'
import { fill } from '../scene.ts'
import type { View } from '../stage.ts'
import type { At } from './lay.ts'

export const DAY = { edge: '#bd9f72', stone: '#ffffff', lane: '#f7e6c6' } as const
const some = (i: number, by = 0.618): number => (i * by) % 1

/** Short sea grass in the light, with tufts and daisies. */
export function green(v: View): string {
  const [x, y, w, h] = [v.left - 10, v.top - 10, v.right - v.left + 20, v.bottom - v.top + 20]
  return (
    fill(v, '#abdf95') +
    Array.from({ length: 14 }, (_, i) =>
      oval(x + some(i + 1) * w, y + some(i + 1, 0.7548) * h, 76 + (i % 4) * 26, 26 + (i % 3) * 9, {
        fill: i % 2 ? '#a2d78c' : '#b5e5a0',
        w: 0,
      }),
    ).join('') +
    Array.from({ length: 48 }, (_, i) => {
      const [a, b] = [x + some(i + 3, 0.5698) * w, y + some(i + 3, 0.7548) * h]
      return i % 4
        ? path(`M${n(a)} ${n(b)}l-5 -10M${n(a)} ${n(b)}v-13M${n(a)} ${n(b)}l6 -9`, { ink: '#8cc878', w: 3.5 }) // prettier-ignore
        : oval(a, b, 4, 4, { fill: '#ffffff', w: 0 }) + oval(a, b, 1.6, 1.6, { fill: '#f2bd35', w: 0 }) // prettier-ignore
    }).join('')
  )
}

const ROOFS = [
  ['#7391b0', '#5b7796'],
  ['#f0785a', '#d65c3e'],
  ['#4fa9d0', '#35839f'],
  ['#2f9c93', '#227e77'],
] as const
const SHADE = 'rgba(40,70,40,.2)'
/** A whitewashed cottage, its doorstep at x, y; about 88 wide and 72 high. */
function cottage(i: number): string {
  const [roof, dark] = ROOFS[i % ROOFS.length] ?? ROOFS[0]
  const pane = (x: number): string =>
    rect(x, -26, 14, 14, 2, { fill: '#bfe6f5', w: 3 }) +
    path(`M${n(x + 7)} -26v14`, { ink: '#fffdf6', w: 2 })
  return (
    oval(5, 1, 46, 8, { fill: SHADE, w: 0 }) +
    rect(18, -72, 11, 24, 1, { fill: '#f0785a', w: 4 }) +
    rect(-34, -38, 68, 39, 2, { fill: '#fffdf6', w: 4.5 }) +
    path('M-43 -36L-26 -66H26L43 -36Z', { fill: roof, w: 4.5 }) +
    path('M-32 -46H33M-27 -56H27', { ink: dark, w: 3 }) +
    path('M-7 1V-15a8.500 8.500 0 0 1 17 0V1Z', {
      fill: ['#f0785a', '#4fa9d0', '#fbc231'][i % 3] ?? '',
      w: 3.5,
    }) + // prettier-ignore
    pane(-28) +
    pane(16)
  )
}
/** A tree that leans with the wind, and a bush of gorse. */
const tree =
  oval(4, 1, 26, 6, { fill: SHADE, w: 0 }) +
  path('M-4 0Q-4 -22 4 -34H11Q5 -20 7 0Z', { fill: '#a8693a', w: 4 }) +
  path('M-18 -34Q-30 -58 -4 -64Q12 -82 30 -64Q50 -56 38 -38Q30 -26 14 -30Q-4 -22 -18 -34Z', {
    fill: '#5fb56a',
    w: 4.5,
  }) + // prettier-ignore
  path('M-4 -52q8 -9 18 -6', { ink: '#97d68c', w: 4.5 })
const bush =
  oval(2, 1, 26, 6, { fill: SHADE, w: 0 }) +
  path('M-24 0q-8 -14 6 -18q4 -13 18 -8q14 -6 18 8q14 4 6 18Z', { fill: '#5f9a4c', w: 4 }) +
  [[-12, -10], [0, -17], [12, -9], [3, -6]].map(([a = 0, b = 0]) => oval(a, b, 3.4, 3.4, { fill: '#ffd23f', w: 0 })).join('') // prettier-ignore
const put = (inner: string, x: number, y: number, k: number): string =>
  `<g transform="translate(${n(x)} ${n(y)}) scale(${k.toFixed(2)})">${inner}</g>`
export const plant = (x: number, y: number, tall: boolean, k = 1): string => put(tall ? tree : bush, x, y, k) // prettier-ignore

/** What stands on a block with w by h of room, its foot at x, y: a cottage, or trees. */
export function block([x, y]: At, w: number, h: number, i: number): string {
  const kind = (i * 5 + 2) % 7
  if (kind === 3) {
    const k = Math.min(w / 120, h / 78, 1.5)
    return put(tree, x - w * 0.2, y, k) + put(bush, x + w * 0.22, y + 1, k)
  }
  const k = Math.min(w / 92, h / 74, 1.55)
  const spare = w - 88 * k
  return put(cottage(i), x - (spare > 50 * k ? 22 * k : 0), y, k) + (spare > 50 * k ? put(bush, x + w / 2 - 28 * k, y + 1, k * 0.85) : '') // prettier-ignore
}

/** Dots of ice cream along where the cart has been. */
export const dots = (p: readonly At[], k: number): string =>
  p.length > 1
    ? path(`M${p.map(([x, y]) => `${n(x)} ${n(y)}`).join('L')}`, {
        ink: '#f0785a',
        w: 6.5 * k,
        more: `stroke-dasharray="0.1 ${n(13 * k)}"`,
      })
    : ''

/** A bent arrow that comes up and goes off to the right, and one that goes straight up; each about 30 across. */
const BENT = 'M-9 14V0Q-9 -7 -2 -7H10M2 -17L12 -7L2 3'
const STRAIGHT = 'M0 14V-11M-10 -3L0 -13L10 -3'
/** A round button with an arrow on it: `way` is how the cart looks now, in quarters. */
export function arrow([x, y]: At, r: number, way: number, right: boolean): string {
  const k = r / 27
  return `<g transform="translate(${n(x)} ${n(y)})" data-arrow="${right ? 'right' : 'on'}">${
    oval(0, 3, r, r, { fill: 'rgba(60,50,30,.28)', w: 0 }) +
    oval(0, 0, r, r, { fill: '#ffffff', w: 5 }) +
    `<g transform="rotate(${String(way * 90)}) scale(${k.toFixed(2)})">${path(right ? BENT : STRAIGHT, { ink: right ? '#e8603f' : '#2f8f86', w: 7.5 })}</g>`
  }</g>`
}
/**
 * The cart's road sign on its post, as it stands beside the cart in the town: straight on and to the right, white on a blue board. Its
 * post stands in the grass at x, y; 62 wide and 104 high. Square and on a post, it is nothing like the round arrows that are touched.
 */
export const sign = (x: number, y: number, k: number): string => {
  const white = { ink: '#ffffff', w: 5.5 }
  return put(
    oval(2, 0, 25, 6, { fill: '#8cc878', w: 0 }) +
      rect(-4, -48, 8, 48, 2, { fill: '#d8dde0', w: 3.5 }) +
      path('M-17 2l-4 -10M-15 2v-13M-13 2l4 -10M12 3l-3 -9M14 3v-12M16 3l4 -9', {
        ink: '#5f9a4c',
        w: 3,
      }) + // prettier-ignore
      rect(-31, -104, 62, 62, 9, { fill: '#3f7fcb', w: 4.5 }) +
      rect(-26, -99, 52, 52, 5, { ink: '#ffffff', w: 2.5 }) +
      path('M-9 -55V-88M-17 -82L-9 -91L-1 -82', { ...white, more: 'data-way="on"' }) +
      path('M-9 -58Q-9 -69 2 -69H15M9 -77L17 -69L9 -61', { ...white, more: 'data-way="right"' }),
    x,
    y,
    k,
  )
}

const CREAMS = ['#f9a8c0', '#fff1c9', '#a9e0c4', '#c79a74', '#a8cdf0', '#ffd45e'] as const
/**
 * The cart from above, with AST-3R behind it: about 42 across and 102 long, looking up when `turn` is 0 quarters. Its yellow nose comes
 * to a point, with two lamps on it, so that its front is plain. One wheel is coral, and has a cloth tied round it: that is the
 * one that is stuck.
 */
export function cart([x, y]: At, turn: number, k: number): string {
  const wheel = (a: number, b: number): string => rect(a - 4, b - 7.5, 8, 15, 3, { fill: '#5b7796', w: 3.5 }) // prettier-ignore
  const big = (a: number): string =>
    rect(a - 5.5, 12, 11, 27, 5, { fill: '#43bdb0', w: 4 }) +
    path(`M${n(a - 3)} 19h6M${n(a - 3)} 25.500h6M${n(a - 3)} 32h6`, { ink: '#15655e', w: 2.5 })
  const scoop = (a: number, b: number, i: number): string =>
    oval(a, b, 5.6, 5.6, { fill: CREAMS[i] ?? '', ink: '#8a5a4a', w: 1.7 }) +
    path(`M${n(a - 2.6)} ${n(b - 1)}q.6 -2 3 -2.200`, { ink: '#ffffff', w: 1.8 })
  return `<g transform="translate(${n(x)} ${n(y)}) rotate(${n(turn * 90)}) scale(${k.toFixed(3)}) translate(0 5)" data-cart="">${
    rect(-20, -38, 44, 80, 12, { fill: 'rgba(60,50,30,.2)', w: 0 }) +
    // AST-3R: two big wheels, a round back with its lamp, and its head over the handle
    big(-16) +
    big(16) +
    oval(0, 25, 11.5, 11.5, { fill: '#2f9c93', w: 4 }) +
    rect(-8, 21, 16, 5.5, 2.5, { fill: '#fffaf0', w: 2.5 }) +
    rect(-8, 28, 16, 5.5, 2.5, { fill: '#fffaf0', w: 2.5 }) +
    path('M4 33L6 37', { ink: '#5b6f84', w: 4 }) +
    oval(7, 38.5, 4, 4, { fill: '#fff3b8', w: 3 }) +
    path('M-11 8V2M11 8V2', { w: 7 }) +
    path('M-11 8V2M11 8V2', { ink: '#e8b23c', w: 3 }) +
    rect(-14, 6, 28, 12, 5.5, { fill: '#43bdb0', w: 4 }) +
    path('M-10 7.500H10', { ink: '#f2bd35', w: 4 }) +
    // the cart: a nose that comes to a point, with two lamps on it, four wheels, and six tubs in the box of it
    path(
      'M-18 -33V-41Q-18 -44 -15.500 -46L-3 -56.500Q0 -59 3 -56.500L15.500 -46Q18 -44 18 -41V-33Z',
      { fill: '#fbc231', w: 4 },
    ) + // prettier-ignore
    oval(-12, -44, 5, 5, { fill: '#fffdf0', w: 3 }) +
    oval(12, -44, 5, 5, { fill: '#fffdf0', w: 3 }) +
    wheel(19, -25) +
    wheel(19, -5) +
    wheel(-19, -5) +
    `<g transform="rotate(14 -18 -25)">${
      rect(-23.5, -33.5, 10, 17, 3.5, { fill: '#e4573d', w: 3.5 }) +
      path('M-23 -27.500L-14 -24M-23 -23L-14 -19.500', { ink: '#ffffff', w: 2.6 })
    }</g>` +
    rect(-17, -38, 34, 42, 7, { fill: '#f7889f', w: 4 }) +
    rect(-12.6, -33.5, 25.2, 33, 4, { fill: '#fffaf0', w: 0 }) +
    [0, 1, 2, 3, 4, 5]
      .map((i) => scoop(i % 2 ? 6 : -6, -27.5 + Math.floor(i / 2) * 10.5, i))
      .join('')
  }</g>`
}

/** A cone with so many scoops, its tip at x, y. `lean`: how far the top of it sways. */
export function cone(x: number, y: number, scoops: number, k: number, lean = 0): string {
  const all = Array.from({ length: Math.ceil(scoops) }, (_, i) => {
    const on = Math.min(1, scoops - i)
    const b = -33 - i * 11.5 - (1 - on) * 26
    return (
      oval(lean * i * i * 0.35, b, 11.5, 10.5, { fill: CREAMS[i % CREAMS.length] ?? '', w: 3.6 }) +
      path(`M${n(lean * i * i * 0.35 - 6)} ${n(b - 2)}q1 -4.500 5.500 -5`, { ink: '#ffffff', w: 2.6 }) // prettier-ignore
    )
  })
  return put(
    path('M-11 -27H11L0 0Z', { fill: '#e9b46a', w: 3.8 }) +
      path('M-5 -26L4 -10M5 -26L-4 -10', { ink: '#b97c34', w: 2.2 }) +
      all.join(''),
    x,
    y,
    k,
  )
}
/** Where the ice cream goes: a round mat on the crossing that the child waits at. */
export const mat = ([x, y]: At, r: number): string =>
  `<g transform="translate(${n(x)} ${n(y)})" data-mat="">${
    oval(0, 0, r, r, { fill: '#f9a8c0', ink: '#b5486c', w: 4 }) +
    oval(0, 0, r * 0.66, r * 0.66, { fill: '#fff6fa', ink: '#b5486c', w: 2.5 }) +
    put(cone(0, 0, 1, 1), 0, r * 0.5, r / 54)
  }</g>`
/** What the child thinks of meanwhile: a cloud with a cone in it. `side`: where the child is not. */
export function wish(x: number, y: number, k: number, side: 1 | -1): string {
  const cloud = { fill: '#ffffff', w: 3.8 }
  return put(
    oval(-side * 23, 15, 3.6, 3.2, { ...cloud, w: 3 }) +
      path(
        'M-17 15q-12 -3 -8 -14q-4 -13 9 -15q5 -11 17 -7q12 -3 15 8q12 3 8 15q2 13 -11 13q-9 7 -17 2q-8 3 -13 -2Z',
        cloud,
      ) + // prettier-ignore
      `<g transform="translate(0 15) scale(.64)">${cone(0, 0, 1, 1)}</g>`,
    x,
    y,
    k,
  )
}
export { INK }
