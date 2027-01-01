// Who waits in the cave (specs/games/w04-compass-point.md CO-203): somebody else on every board. Each sits with its feet at 0, 0 and is
// about 70 high; in the dark only its eyes are seen.
import { INK, oval, path } from '../draw.ts'

export interface Critter {
  /** What comes out, for a screen reader: "An owl". */
  readonly name: string
  /** Its eyes in the dark: how far apart, how high, how big, and their color. */
  readonly eyes: readonly [apart: number, high: number, size: number, colour: string]
  readonly art: string
}
const ink = (w = 4) => ({ w })
const at = (x: number, y: number, k: number, s: string, turn = 0): string =>
  `<g transform="translate(${String(x)} ${String(y)}) rotate(${String(turn)}) scale(${String(k)})">${s}</g>`
const eye = (x: number, y: number, r = 4): string =>
  oval(x, y, r, r * 1.2, { fill: INK, w: 0 }) + oval(x + r * 0.3, y - r * 0.45, r * 0.36, r * 0.36, { fill: '#fff', w: 0 }) // prettier-ignore
const smile = (x: number, y: number, w = 7): string => path(`M${String(x - w)} ${String(y)}q${String(w)} ${String(w * 0.9)} ${String(w * 2)} 0`, { w: 3 }) // prettier-ignore
const cheeks = (y: number, x = 15): string => oval(-x, y, 4, 2.6, { fill: '#f7a59a', w: 0 }) + oval(x, y, 4, 2.6, { fill: '#f7a59a', w: 0 }) // prettier-ignore

interface Furry {
  readonly fur: string
  readonly pale: string
  readonly ears: 'round' | 'point' | 'long' | 'small' | 'none'
  readonly inner?: string
  /** Over the face, under the eyes: a mask, stripes. */
  readonly face?: string
  /** Behind everything: a tail. */
  readonly tail?: string
  /** Over everything: whiskers, a nose of its own. */
  readonly over?: string
  readonly nose?: string
  readonly wide?: number
}
/** Something furry, sitting up. */
function furry({
  fur,
  pale,
  ears,
  inner = pale,
  face = '',
  tail = '',
  over = '',
  nose = INK,
  wide = 1,
}: Furry): string {
  // prettier-ignore
  const look = { fill: fur, w: 4 }
  const both = (d: string, l: Parameters<typeof path>[1]): string => path(d, l) + `<g transform="scale(-1 1)">${path(d, l)}</g>` // prettier-ignore
  const ear = {
    round: both('M10 -58a11 11 0 1 1 14 12Z', look) + both('M15 -57a5.500 5.500 0 1 1 6 6Z', { fill: inner, w: 0 }), // prettier-ignore
    point: both('M5 -60L21 -76L25 -48Z', look) + both('M12 -61L19 -68L21 -54Z', { fill: inner, w: 0 }), // prettier-ignore
    long: both('M4 -60Q2 -92 12 -94Q22 -92 18 -56Z', look) + both('M9 -62Q8 -84 12 -86Q16 -84 14 -60Z', { fill: inner, w: 0 }), // prettier-ignore
    small: both('M13 -57a7 7 0 1 1 9 8Z', look),
    none: '',
  }[ears]
  return (
    tail +
    path(
      `M${String(-19 * wide)} -2Q${String(-25 * wide)} -36 0 -40Q${String(25 * wide)} -36 ${String(19 * wide)} -2Z`,
      look,
    ) + // prettier-ignore
    oval(0, -14, 11 * wide, 13, { fill: pale, w: 0 }) +
    oval(-11 * wide, -2, 9, 5, look) +
    oval(11 * wide, -2, 9, 5, look) +
    ear +
    oval(0, -46, 25 * wide, 20, look) +
    face +
    oval(0, -38, 10, 7.5, { fill: pale, w: 0 }) +
    cheeks(-39, 17 * wide) +
    eye(-10, -48) +
    eye(10, -48) +
    oval(0, -42.5, 4, 3, { fill: nose, w: 0 }) +
    smile(0, -37.5, 5) +
    over
  )
}
const whiskers = path('M-16 -40l-15 -3M-16 -37l-14 3M16 -40l15 -3M16 -37l14 3', { w: 2.4 })

/** In the order of the boards. */
export const CRITTERS: readonly Critter[] = [
  {
    name: 'A mouse',
    eyes: [16, 26, 4.5, '#fff'],
    art: at(0, 0, 0.94, furry({ fur: '#b9b3c9', pale: '#efe9f2', ears: 'round', inner: '#f5b3bd', nose: '#f08d9a', tail: path('M16 -6Q44 -2 40 -24Q37 -36 46 -38', { w: 9 }) + path('M16 -6Q44 -2 40 -24Q37 -36 46 -38', { ink: '#f5b3bd', w: 3.5 }), over: whiskers })), // prettier-ignore
  },
  {
    name: 'An owl',
    eyes: [24, 34, 9, '#ffd94f'],
    art:
      path('M-26 -62L-20 -44ZM26 -62L20 -44Z', ink()) +
      path('M-27 -66Q-18 -56 0 -58Q18 -56 27 -66Q32 -8 0 -2Q-32 -8 -27 -66Z', {
        fill: '#a8764a',
        w: 4,
      }) + // prettier-ignore
      path('M-16 -34Q0 -44 16 -34Q20 -8 0 -5Q-20 -8 -16 -34Z', { fill: '#f3dcb6', w: 0 }) +
      path('M-8 -27l4 4l4 -4M0 -27l4 4l4 -4M-4 -18l4 4l4 -4', { ink: '#a8764a', w: 2.6 }) +
      path('M-27 -40Q-38 -22 -24 -10ZM27 -40Q38 -22 24 -10Z', { fill: '#7f5433', w: 4 }) +
      oval(-12, -46, 12, 12, { fill: '#fff6dc', w: 3.5 }) +
      oval(12, -46, 12, 12, { fill: '#fff6dc', w: 3.5 }) +
      eye(-11, -46, 6) +
      eye(11, -46, 6) +
      path('M-4 -40H4L0 -31Z', { fill: '#f5a93a', w: 3 }) +
      path('M-10 -2v3M-4 -2v3M4 -2v3M10 -2v3', { ink: '#f5a93a', w: 4 }),
  },
  {
    name: 'A fox',
    eyes: [20, 30, 5, '#ffb84a'],
    art: furry({ fur: '#ef8a3c', pale: '#fff4e2', ears: 'point', inner: '#5a3040', tail: path('M14 -4Q50 2 48 -30Q46 -46 34 -50Q40 -26 16 -18Z', { fill: '#ef8a3c', w: 4 }) + path('M48 -32Q46 -46 34 -50Q36 -42 36 -36Z', { fill: '#fff4e2', w: 3 }), face: path('M-24 -44Q-14 -40 -9 -36L0 -31L9 -36Q14 -40 24 -44Q20 -28 0 -27Q-20 -28 -24 -44Z', { fill: '#fff4e2', w: 0 }) }), // prettier-ignore
  },
  {
    name: 'A hedgehog',
    eyes: [13, 20, 4.5, '#fff'],
    art:
      path('M-34 -6L-42 -14L-34 -18L-44 -28L-33 -30L-38 -42L-26 -41L-27 -54L-15 -48L-10 -61L-1 -50L8 -60L12 -48L24 -54L24 -41L36 -42L31 -30L42 -28L33 -18L41 -14L33 -6Q0 4 -34 -6Z', { fill: '#7c5a48', w: 4 }) + // prettier-ignore
      path('M-20 -36l-4 -7M-6 -42l-2 -8M8 -42l3 -8M22 -35l5 -6', { ink: '#c49a7c', w: 3 }) +
      path('M-22 -6Q-26 -34 0 -36Q26 -34 22 -6Q0 2 -22 -6Z', { fill: '#f2d6b0', w: 4 }) +
      cheeks(-15, 14) +
      eye(-9, -23) +
      eye(9, -23) +
      oval(0, -16, 5, 4, { fill: INK, w: 0 }) +
      smile(0, -11, 5) +
      oval(-10, -1, 7, 4, { fill: '#f2d6b0', w: 3.5 }) +
      oval(10, -1, 7, 4, { fill: '#f2d6b0', w: 3.5 }),
  },
  {
    name: 'A lobster',
    eyes: [15, 42, 4.5, '#fff'],
    art:
      path('M-20 -14l-16 8M-20 -8l-13 11M20 -14l16 8M20 -8l13 11', { w: 8 }) +
      path('M-20 -14l-16 8M-20 -8l-13 11M20 -14l16 8M20 -8l13 11', { ink: '#e4573d', w: 3 }) +
      path('M-18 -30Q-34 -34 -32 -48M18 -30Q34 -34 32 -48', { w: 11 }) +
      path('M-18 -30Q-34 -34 -32 -48M18 -30Q34 -34 32 -48', { ink: '#e4573d', w: 5 }) +
      path(
        'M-34 -46Q-52 -60 -40 -78L-34 -64L-25 -76Q-16 -58 -34 -46ZM34 -46Q52 -60 40 -78L34 -64L25 -76Q16 -58 34 -46Z',
        { fill: '#f0745c', w: 4 },
      ) + // prettier-ignore
      path('M-7 -50L-8 -60M7 -50L8 -60', { w: 5 }) +
      path('M-12 -54Q-24 -70 -14 -88M12 -54Q24 -70 14 -88', { ink: '#b8351f', w: 3 }) +
      path('M-20 -26Q-22 -52 0 -52Q22 -52 20 -26Q18 -2 0 0Q-18 -2 -20 -26Z', {
        fill: '#e4573d',
        w: 4,
      }) + // prettier-ignore
      path('M-17 -18Q0 -12 17 -18M-14 -9Q0 -4 14 -9', { ink: '#a82f1a', w: 3 }) +
      oval(-8, -61, 6.5, 6.5, { fill: '#fff', w: 3.5 }) +
      oval(8, -61, 6.5, 6.5, { fill: '#fff', w: 3.5 }) +
      eye(-7.5, -61, 3) +
      eye(8.5, -61, 3) +
      smile(0, -35, 7),
  },
  {
    name: 'A bat',
    eyes: [14, 44, 5, '#ff9a5c'],
    art:
      path('M-10 -44Q-34 -74 -56 -52Q-48 -48 -50 -36Q-40 -42 -36 -28Q-26 -36 -12 -24ZM10 -44Q34 -74 56 -52Q48 -48 50 -36Q40 -42 36 -28Q26 -36 12 -24Z', { fill: '#7a5f9c', w: 4 }) + // prettier-ignore
      path('M-14 -42L-38 -52M-14 -36L-36 -36M14 -42L38 -52M14 -36L36 -36', {
        ink: '#563f78',
        w: 3,
      }) + // prettier-ignore
      path('M-15 -50L-17 -72L-4 -60H4L17 -72L15 -50Z', { fill: '#8d72b0', w: 4 }) +
      path('M-17 -42Q-18 -62 0 -62Q18 -62 17 -42Q16 -14 0 -12Q-16 -14 -17 -42Z', {
        fill: '#8d72b0',
        w: 4,
      }) + // prettier-ignore
      oval(0, -28, 9, 11, { fill: '#c9b4e0', w: 0 }) +
      cheeks(-43, 12) +
      eye(-7, -50) +
      eye(7, -50) +
      smile(0, -43, 6) +
      path('M-4 -41L-2.500 -36L-1 -41ZM1 -41L2.500 -36L4 -41Z', { fill: '#fff', w: 1.6 }) +
      path('M-6 -12v6M6 -12v6', { w: 4 }),
  },
  {
    name: 'A rabbit',
    eyes: [19, 29, 5, '#ffc9d0'],
    art: furry({ fur: '#f4ead9', pale: '#ffffff', ears: 'long', inner: '#f6b6bd', nose: '#f08d9a', tail: oval(22, -12, 11, 11, { fill: '#ffffff', w: 4 }), over: path('M-3 -33.500V-28.500H3V-33.500Z', { fill: '#fff', w: 2 }) }), // prettier-ignore
  },
  {
    name: 'An octopus',
    eyes: [20, 38, 6, '#fff'],
    art:
      ['M-16 -20Q-40 -18 -42 -2Q-44 8 -34 2', 'M-10 -16Q-22 -2 -18 3', 'M10 -16Q22 -2 18 3', 'M16 -20Q40 -18 42 -2Q44 8 34 2', 'M0 -16V2'].map((d) => path(d, { w: 15 }) + path(d, { ink: '#f0789a', w: 8 })).join('') + // prettier-ignore
      path('M-26 -40Q-28 -76 0 -76Q28 -76 26 -40Q24 -14 0 -14Q-24 -14 -26 -40Z', {
        fill: '#f0789a',
        w: 4,
      }) + // prettier-ignore
      path('M-22 -19Q0 -12 22 -19L18 -12H-18Z', { fill: '#f0789a', w: 0 }) +
      oval(-14, -64, 5, 3.6, { fill: '#ffb3c6', w: 0 }) +
      oval(-3, -69, 3.4, 2.6, { fill: '#ffb3c6', w: 0 }) +
      cheeks(-35, 17) +
      oval(-10, -46, 8, 9, { fill: '#fff', w: 3 }) +
      oval(10, -46, 8, 9, { fill: '#fff', w: 3 }) +
      eye(-9, -45, 4.4) +
      eye(11, -45, 4.4) +
      smile(0, -32, 7),
  },
  {
    name: 'A badger',
    eyes: [20, 28, 4.5, '#fff'],
    art: furry({ fur: '#8b8c9a', pale: '#ffffff', ears: 'small', wide: 1.1, face: path('M-26 -46Q-26 -66 0 -66Q26 -66 26 -46Q26 -27 0 -26Q-26 -27 -26 -46Z', { fill: '#ffffff', w: 0 }) + path('M-17 -62Q-4 -56 -6 -40Q-12 -34 -18 -38Q-22 -50 -17 -62ZM17 -62Q4 -56 6 -40Q12 -34 18 -38Q22 -50 17 -62Z', { fill: '#3b3440', w: 0 }) + oval(0, -46, 27.5, 20, { w: 4 }) + oval(-10, -48, 5.6, 6.4, { fill: '#fff', w: 0 }) + oval(10, -48, 5.6, 6.4, { fill: '#fff', w: 0 }) }), // prettier-ignore
  },
  {
    name: 'A frog',
    eyes: [26, 32, 7, '#d7ff8a'],
    art:
      path('M-26 -6Q-44 -8 -38 -24Q-32 -34 -22 -24ZM26 -6Q44 -8 38 -24Q32 -34 22 -24Z', { fill: '#57ab52', w: 4 }) + // prettier-ignore
      path('M-30 -26Q-30 -50 0 -50Q30 -50 30 -26Q30 -2 0 -2Q-30 -2 -30 -26Z', {
        fill: '#6cc263',
        w: 4,
      }) + // prettier-ignore
      oval(0, -14, 17, 11, { fill: '#dff2b4', w: 0 }) +
      oval(-15, -51, 11, 11, { fill: '#6cc263', w: 4 }) +
      oval(15, -51, 11, 11, { fill: '#6cc263', w: 4 }) +
      oval(-15, -52, 7, 7, { fill: '#fff', w: 0 }) +
      oval(15, -52, 7, 7, { fill: '#fff', w: 0 }) +
      eye(-14, -52, 4.2) +
      eye(16, -52, 4.2) +
      cheeks(-32, 22) +
      path('M-19 -33Q0 -18 19 -33', { w: 3.5 }) +
      path('M-34 0l6 -6l5 6M34 0l-6 -6l-5 6M-14 1l5 -6l5 6M14 1l-5 -6l-5 6', { ink: INK, w: 4 }),
  },
  {
    name: 'A sleepy bear',
    eyes: [22, 32, 4, '#fff'],
    art: at(0, 0, 1.14, furry({ fur: '#9a6a48', pale: '#e6c49c', ears: 'round', inner: '#e6c49c', wide: 1.12, over: path('M-26 -58Q-4 -86 30 -70Q40 -66 42 -54Q34 -62 26 -56Z', { fill: '#4f97de', w: 4 }) + path('M-28 -58Q0 -68 27 -56', { w: 10 }) + path('M-28 -58Q0 -68 27 -56', { ink: '#fff6e0', w: 5 }) + oval(43, -51, 6, 6, { fill: '#fff6e0', w: 3.5 }) + oval(0, -33.5, 5, 4.500, { fill: '#6b2d2a', w: 3 }) })), // prettier-ignore
  },
  {
    name: 'A snail',
    eyes: [14, 44, 4, '#fff'],
    art:
      path('M-40 0Q-44 -10 -32 -12H6Q16 -14 16 -34Q18 -48 30 -46Q42 -42 38 -20Q36 -2 16 0Z', { fill: '#f0cf8e', w: 4 }) + // prettier-ignore
      path('M24 -44L20 -62M34 -43L40 -60', { w: 6 }) +
      oval(-10, -30, 27, 25, { fill: '#c9638d', w: 4 }) +
      path('M-10 -30m0 0q6 -6 9 1q1 11 -10 11q-14 -2 -13 -15q3 -15 18 -14q16 3 16 18', {
        ink: '#8d3559',
        w: 4,
      }) + // prettier-ignore
      oval(20, -65, 6, 6, { fill: '#fff', w: 3.5 }) +
      oval(41, -63, 6, 6, { fill: '#fff', w: 3.5 }) +
      eye(20.5, -65, 2.8) +
      eye(41.5, -63, 2.8) +
      oval(31, -32, 3.6, 2.4, { fill: '#f7a59a', w: 0 }) +
      smile(25, -27, 5),
  },
  {
    name: 'A seal pup',
    eyes: [20, 26, 6, '#fff'],
    art:
      path('M22 -10Q46 -6 50 -24Q56 -12 48 -4Q56 0 46 4Q32 4 20 0Z', { fill: '#d5dde6', w: 4 }) +
      path('M-26 -4Q-34 -62 0 -62Q34 -62 28 -4Q0 4 -26 -4Z', { fill: '#eef3f7', w: 4 }) +
      path('M-24 -18Q-42 -10 -36 2Q-26 2 -16 -8ZM24 -18Q40 -10 36 2Q26 2 16 -8Z', {
        fill: '#d5dde6',
        w: 4,
      }) + // prettier-ignore
      cheeks(-32, 17) +
      eye(-10, -42, 5.6) +
      eye(10, -42, 5.6) +
      oval(0, -33, 9, 6, { fill: '#ffffff', w: 0 }) +
      path('M-4.500 -37H4.500L0 -32Z', { w: 3 }) +
      path('M0 -32q-5 6 -9 1M0 -32q5 6 9 1', { w: 2.8 }) +
      path('M-10 -32l-13 -2M-10 -29l-12 4M10 -32l13 -2M10 -29l12 4', { ink: '#8fa0b0', w: 2.2 }),
  },
  {
    name: 'A puffin',
    eyes: [17, 36, 4.5, '#ffb84a'],
    art:
      path('M-12 -4v4M12 -4v4', { ink: '#f28a35', w: 7 }) +
      path('M-20 1H-5M5 1H20', { ink: '#f28a35', w: 6 }) +
      path('M-22 -44Q-34 -20 -22 -6M22 -44Q34 -20 22 -6', { ink: INK, w: 15 }) +
      path('M-22 -44Q-34 -20 -22 -6M22 -44Q34 -20 22 -6', { ink: '#3b3440', w: 8 }) +
      path('M-22 -44Q-24 -74 0 -74Q24 -74 22 -44Q28 -4 0 -3Q-28 -4 -22 -44Z', {
        fill: '#3b3440',
        w: 4,
      }) + // prettier-ignore
      path('M-14 -36Q0 -44 14 -36Q20 -7 0 -6Q-20 -7 -14 -36Z', { fill: '#fffdf6', w: 0 }) +
      oval(-9, -55, 10.5, 11, { fill: '#fffdf6', w: 0 }) +
      oval(9, -55, 10.5, 11, { fill: '#fffdf6', w: 0 }) +
      path('M-9 -51Q0 -62 9 -51Q6 -36 0 -33Q-6 -36 -9 -51Z', { fill: '#f28a35', w: 3.5 }) +
      path('M-8 -47Q0 -52 8 -47', { ink: '#fbd36b', w: 3.5 }) +
      eye(-11, -58, 3.4) +
      eye(11, -58, 3.4),
  },
  {
    name: 'A mole',
    eyes: [12, 24, 3, '#fff'],
    art:
      path('M-40 0Q-30 -14 -18 -10Q0 -18 18 -10Q32 -14 40 0Z', { fill: '#9a7552', w: 4 }) +
      path('M-22 -8Q-28 -56 0 -56Q28 -56 22 -8Z', { fill: '#5f5870', w: 4 }) +
      oval(-9, -39, 7.5, 7.5, { fill: '#cfe9f5', w: 3.5 }) +
      oval(9, -39, 7.5, 7.5, { fill: '#cfe9f5', w: 3.5 }) +
      path('M-16 -41L-24 -44M16 -41L24 -44', { w: 3.5 }) +
      eye(-8, -39, 2.8) +
      eye(9, -39, 2.8) +
      oval(0, -28, 8.5, 6.5, { fill: '#f5a9b3', w: 3.5 }) +
      smile(0, -19, 5) +
      path('M-26 -4q-10 -10 -4 -16q12 -4 16 8ZM26 -4q10 -10 4 -16q-12 -4 -16 8Z', { fill: '#f5a9b3', w: 4 }), // prettier-ignore
  },
  {
    name: 'A kitten',
    eyes: [20, 30, 6, '#b9f27a'],
    art: furry({ fur: '#f2b45c', pale: '#fff4e2', ears: 'point', inner: '#f5b3bd', nose: '#f08d9a', tail: path('M16 -6Q42 -4 38 -30Q36 -44 46 -46', { w: 14 }) + path('M16 -6Q42 -4 38 -30Q36 -44 46 -46', { ink: '#f2b45c', w: 7 }), face: path('M-5 -65v9M0 -66v11M5 -65v9M-25 -47h7M25 -47h-7', { ink: '#c9832c', w: 3.5 }), over: whiskers }), // prettier-ignore
  },
  {
    name: 'A tortoise',
    eyes: [13, 20, 4.5, '#fff'],
    art:
      path('M-38 -2v-8h14v8ZM12 -2v-8h14v8Z', { fill: '#9cc46a', w: 4 }) +
      path('M22 -14Q32 -18 32 -32Q34 -46 46 -44Q58 -40 54 -28Q50 -16 30 -6Z', {
        fill: '#b5d884',
        w: 4,
      }) + // prettier-ignore
      path('M-44 -8Q-42 -50 -6 -50Q30 -50 32 -8Z', { fill: '#b57b45', w: 4 }) +
      path(
        'M-18 -46L-26 -28L-12 -16H2L16 -28L8 -46M-26 -28L-42 -22M16 -28L31 -22M-12 -16L-16 -9M2 -16L6 -9',
        { ink: '#7d4f26', w: 3.5 },
      ) + // prettier-ignore
      path('M-46 -9H34', { w: 10 }) +
      path('M-46 -9H34', { ink: '#e0b070', w: 4.5 }) +
      eye(43, -35, 3.2) +
      eye(52, -34, 2.8) +
      smile(47, -27, 4),
  },
  {
    name: 'A clockwork robot',
    eyes: [20, 32, 6, '#8ff0e0'],
    art:
      path('M26 -26H38M38 -36a8 8 0 1 1 0 16a8 8 0 1 1 0 -16', { ink: INK, w: 9 }) +
      path('M26 -26H36M38 -36a8 8 0 1 1 0 16a8 8 0 1 1 0 -16', { ink: '#e8b23c', w: 4 }) +
      path('M-10 -4v4M10 -4v4', { w: 11 }) +
      path('M-22 -34H22V-4H-22Z', { fill: '#63b8ae', w: 4 }) +
      oval(0, -19, 9, 9, { fill: '#fffaf0', w: 3.5 }) +
      path('M0 -19v-5M0 -19l4 3', { w: 2.8 }) +
      path('M0 -66V-76', { w: 5 }) +
      oval(0, -79, 5, 5, { fill: '#f0785a', w: 3.5 }) +
      path('M-25 -66H25V-36H-25Z', { fill: '#8ad3c9', w: 4 }) +
      oval(-10, -53, 7, 7, { fill: '#fffaf0', w: 3.5 }) +
      oval(10, -53, 7, 7, { fill: '#fffaf0', w: 3.5 }) +
      eye(-9.5, -53, 3.4) +
      eye(10.5, -53, 3.4) +
      path('M-10 -42H10', { w: 4 }) +
      path('M-5 -44v4M0 -44v4M5 -44v4', { w: 2 }),
  },
  {
    name: 'A raccoon',
    eyes: [20, 30, 5, '#fff'],
    art: furry({ fur: '#a3a6b4', pale: '#f4f1ee', ears: 'point', inner: '#4d4a5c', tail: path('M16 -6Q48 -4 44 -34', { w: 19 }) + path('M16 -6Q48 -4 44 -34', { ink: '#a3a6b4', w: 11 }) + `<path d="M16 -6Q48 -4 44 -34" fill="none" stroke="#4d4a5c" stroke-width="11" stroke-dasharray="6 9"/>`, face: path('M-23 -50Q-12 -58 0 -49Q12 -58 23 -50Q22 -38 12 -39Q5 -39 0 -44Q-5 -39 -12 -39Q-22 -38 -23 -50Z', { fill: '#4d4a5c', w: 0 }) + oval(-10, -48, 5.8, 6.6, { fill: '#fff', w: 0 }) + oval(10, -48, 5.8, 6.6, { fill: '#fff', w: 0 }) }), // prettier-ignore
  },
  {
    name: 'A duck with two ducklings',
    eyes: [15, 40, 4.5, '#fff'],
    art:
      path('M-26 -10Q-36 -36 -14 -34Q-4 -40 -4 -54Q-4 -72 12 -72Q28 -70 26 -54Q24 -42 28 -32Q32 -4 2 -2Q-20 -2 -26 -10Z', { fill: '#fffdf6', w: 4 }) + // prettier-ignore
      path('M-16 -26Q4 -32 12 -16Q0 -6 -14 -12Z', { fill: '#e4e9ee', w: 3.5 }) +
      path('M20 -62Q36 -66 40 -57Q34 -50 21 -52Z', { fill: '#f5a93a', w: 3.5 }) +
      eye(12, -61, 3.8) +
      [-36, 40]
        .map(
          (x, i) =>
            `<g transform="translate(${String(x)} 0) scale(${i ? 1 : -1} 1)">${oval(0, -9, 12, 9, { fill: '#ffd95c', w: 3.5 }) + oval(4, -23, 9.5, 9, { fill: '#ffd95c', w: 3.5 }) + path('M12 -25L21 -22L12 -19Z', { fill: '#f28a35', w: 2.6 }) + eye(6, -25, 2.4)}</g>`, // prettier-ignore
        )
        .join(''),
  },
  {
    name: 'A gecko',
    eyes: [24, 26, 6.5, '#fff2a0'],
    art:
      path('M10 -12Q46 -8 44 -34Q42 -50 54 -48', { w: 15 }) +
      path('M10 -12Q46 -8 44 -34Q42 -50 54 -48', { ink: '#35b59a', w: 8 }) +
      path('M-18 -16L-34 -2M18 -16L32 0M-16 -32L-36 -34', { w: 11 }) +
      path('M-18 -16L-34 -2M18 -16L32 0M-16 -32L-36 -34', { ink: '#35b59a', w: 5 }) +
      path('M-18 -8Q-22 -40 0 -40Q22 -40 18 -8Q0 0 -18 -8Z', { fill: '#35b59a', w: 4 }) +
      path('M-30 -46Q-30 -66 0 -66Q30 -66 30 -46Q28 -28 0 -28Q-28 -28 -30 -46Z', {
        fill: '#4cc9ae',
        w: 4,
      }) + // prettier-ignore
      [
        [-8, -18],
        [6, -24],
        [3, -12],
      ]
        .map(([a = 0, b = 0]) => oval(a, b, 3.4, 3.4, { fill: '#f0785a', w: 0 }))
        .join('') + // prettier-ignore
      oval(-17, -56, 9.5, 9.5, { fill: '#fff6c9', w: 3.5 }) +
      oval(17, -56, 9.5, 9.5, { fill: '#fff6c9', w: 3.5 }) +
      path('M-17 -62v12M17 -62v12', { w: 4 }) +
      path('M-18 -41Q0 -29 18 -41', { w: 3.5 }),
  },
  {
    name: 'A penguin with a scarf',
    eyes: [15, 38, 4.5, '#fff'],
    art:
      path('M-20 1H-5M5 1H20', { w: 11 }) +
      path('M-20 1H-5M5 1H20', { ink: '#f5a93a', w: 5 }) +
      path('M-22 -44L-36 -18L-22 -22ZM22 -44L36 -18L22 -22Z', { fill: '#35507e', w: 4 }) +
      path('M-24 -40Q-24 -76 0 -76Q24 -76 24 -40Q28 -3 0 -2Q-28 -3 -24 -40Z', {
        fill: '#3f5f94',
        w: 4,
      }) + // prettier-ignore
      path(
        'M-15 -52Q-16 -66 -7 -65Q0 -64 0 -58Q0 -64 7 -65Q16 -66 15 -52Q20 -7 0 -6Q-20 -7 -15 -52Z',
        { fill: '#fffdf6', w: 0 },
      ) + // prettier-ignore
      path('M-22 -40Q0 -30 22 -40L22 -31Q0 -21 -22 -31Z', { fill: '#e4573d', w: 4 }) +
      path('M8 -30L16 -8L5 -10L2 -28Z', { fill: '#e4573d', w: 4 }) +
      eye(-7, -56, 3.6) +
      eye(7, -56, 3.6) +
      path('M-5 -51H5L0 -44Z', { fill: '#f5a93a', w: 3 }),
  },
  {
    name: 'An otter with a shell',
    eyes: [17, 31, 4.5, '#fff'],
    art: furry({ fur: '#a5744f', pale: '#f0d9b8', ears: 'small', tail: path('M14 -4Q40 4 52 -10', { w: 18 }) + path('M14 -4Q40 4 52 -10', { ink: '#a5744f', w: 10 }), over: whiskers + path('M-13 -14Q-14 -28 0 -28Q14 -28 13 -14Q0 -6 -13 -14Z', { fill: '#f7a59a', w: 3.5 }) + path('M0 -27V-11M-6 -26L-7 -12M6 -26L7 -12', { ink: '#c0604f', w: 2.6 }) + oval(-15, -16, 5.5, 4.500, { fill: '#a5744f', w: 3.5 }) + oval(15, -16, 5.500, 4.500, { fill: '#a5744f', w: 3.5 }) }), // prettier-ignore
  },
  {
    name: 'Three glow-worms',
    eyes: [13, 18, 3.5, '#eaff9a'],
    art: [[-26, 0, 0.86, '#9ee06a'], [26, 0, 0.86, '#7fd6c9'], [0, 2, 1.2, '#ffd95c']] // prettier-ignore
      .map(
        ([x, y, k, c]) =>
        at(Number(x), Number(y), Number(k), oval(0, -16, 27, 25, { fill: 'rgba(255,250,170,.35)', w: 0 }) + path('M-14 0Q-20 -10 -12 -14Q-16 -24 -8 -27Q-10 -44 4 -44Q18 -43 15 -28Q20 -20 14 -14Q20 -6 12 0Z', { fill: String(c), w: 4 }) + path('M-10 -14H10M-7 -27H12', { ink: 'rgba(60,40,20,.45)', w: 3 }) + path('M0 -43L-4 -54M8 -43L13 -53', { w: 3 }) + oval(-4, -55, 3, 3, { fill: '#fff6a8', w: 2.6 }) + oval(13, -54, 3, 3, { fill: '#fff6a8', w: 2.6 }) + eye(-1, -36, 3) + eye(9, -36, 3) + smile(4, -31, 3.5)), // prettier-ignore
      )
      .join(''),
  },
]
