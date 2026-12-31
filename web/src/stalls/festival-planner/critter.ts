// The animals of Festival Planner (specs/stalls/w04-festival-planner.md §3): every one stands on two feet, on 0, 0, about 115 high, and
// looks at the player. Which animal it is, is its head; what it does, is where its arms and feet are.
import { INK, oval, path } from '../../town-games/draw.ts'

export type Beast =
  | 'pig'
  | 'goat'
  | 'cow'
  | 'dog'
  | 'cat'
  | 'frog'
  | 'rabbit'
  | 'mouse'
  | 'sheep'
  | 'hen'
  | 'donkey'
  | 'bear'
  | 'tortoise'
export type Mood = 'calm' | 'glad' | 'sad' | 'shut' | 'wide'
export interface Stance {
  readonly mood?: Mood
  /** Each arm: 0 hangs down, 90 is straight out, 180 straight up. The left one is the player's left. */
  readonly arms?: readonly [number, number]
  /** How far each foot is off the ground. */
  readonly feet?: readonly [number, number]
  /** How far the mouth is open, from 0 to 1. */
  readonly open?: number
  /** How far the head is down, and turned, in degrees. */
  readonly nod?: number
  readonly tilt?: number
  /** What it wears: a shirt in this color, or nothing but its own coat. */
  readonly shirt?: string | null
  /** Drawn round its middle, over the body and under the arms. */
  readonly belt?: string
  /** On its head, whose middle is 0, 0, about 30 each way. */
  readonly hat?: string
}
const n = (v: number): string => String(Math.round(v * 10) / 10)
export const at = (x: number, y: number, inner: string, k = 1, turn = 0): string =>
  `<g transform="translate(${n(x)} ${n(y)})${turn ? ` rotate(${n(turn)})` : ''}${k === 1 ? '' : ` scale(${k.toFixed(3)})`}">${inner}</g>`
export const flipped = (inner: string): string => `<g transform="scale(-1 1)">${inner}</g>`

interface Coat {
  readonly fur: string
  readonly pale: string
  readonly foot: string
}
const COAT: Readonly<Record<Beast, Coat>> = {
  pig: { fur: '#fbaebc', pale: '#ffd3da', foot: '#c4586e' },
  goat: { fur: '#fffaf0', pale: '#ffffff', foot: '#5b4a44' },
  cow: { fur: '#fffaf2', pale: '#ffffff', foot: '#4a3b3a' },
  dog: { fur: '#e2a65c', pale: '#ffe9c4', foot: '#c5853c' },
  cat: { fur: '#f59a45', pale: '#fff0d8', foot: '#fff0d8' },
  frog: { fur: '#7cc458', pale: '#dcf2b4', foot: '#58a33a' },
  rabbit: { fur: '#cfc2ba', pale: '#fff8f0', foot: '#cfc2ba' },
  mouse: { fur: '#a9b2c3', pale: '#e8ecf3', foot: '#f2a3ae' },
  sheep: { fur: '#fff7ea', pale: '#ffffff', foot: '#4d4046' },
  hen: { fur: '#fff4df', pale: '#ffffff', foot: '#f0952f' },
  donkey: { fur: '#a39aa8', pale: '#ece4e4', foot: '#554c5a' },
  bear: { fur: '#a9713e', pale: '#edcf9f', foot: '#8b5a2e' },
  tortoise: { fur: '#a9c76a', pale: '#e6edb8', foot: '#8aac4b' },
}
export const furOf = (b: Beast): string => COAT[b].fur

const W = 3.6
/** Where the eyes are, how far apart, and how big. */
const EYES: Readonly<Partial<Record<Beast, readonly [y: number, gap: number, r: number]>>> = {
  goat: [-8, 12, 3.6],
  cow: [-9, 12, 3.8],
  donkey: [-9, 11, 3.8],
  hen: [-6, 11, 3.6],
  frog: [-25, 15, 4.4],
  tortoise: [-6, 11, 3.6],
}
function eyes(b: Beast, mood: Mood): string {
  const [y, gap, r] = EYES[b] ?? [-4, 12, 3.8]
  const each = (f: (x: number, side: 1 | -1) => string): string => f(-gap, -1) + f(gap, 1)
  if (mood === 'glad')
    return each((x) =>
      path(`M${n(x - r * 1.5)} ${n(y + 2)}q${n(r * 1.5)} ${n(-r * 2.3)} ${n(r * 3)} 0`, { w: 3.4 }),
    )
  if (mood === 'shut')
    return each((x) =>
      path(`M${n(x - r * 1.5)} ${n(y)}q${n(r * 1.5)} ${n(r * 1.7)} ${n(r * 3)} 0`, { w: 3.4 }),
    )
  if (mood === 'wide')
    return each(
      (x) =>
        oval(x, y, r * 2, r * 2.2, { fill: '#fff', w: 2.6 }) +
        oval(x, y, r * 0.8, r * 0.9, { fill: INK, w: 0 }),
    )
  return each(
    (x, s) =>
      oval(x, y, r, r * 1.3, { fill: INK, w: 0 }) +
      oval(x + 1.2, y - r * 0.5, r * 0.34, r * 0.4, { fill: '#fff', w: 0 }) +
      (mood === 'sad'
        ? path(`M${n(x - s * r * 1.6)} ${n(y - r * 2.6)}L${n(x + s * r * 1.7)} ${n(y - r * 1.7)}`, {
            w: 3,
          })
        : ''),
  )
}
/** A mouth with its middle at 0, y. */
function mouth(y: number, w: number, mood: Mood, open: number): string {
  if (open > 0.05) {
    const h = 3 + open * w * 0.95
    return (
      path(
        `M${n(-w)} ${n(y)}Q0 ${n(y + 2)} ${n(w)} ${n(y)}Q${n(w * 0.9)} ${n(y + h)} 0 ${n(y + h)}T${n(-w)} ${n(y)}Z`,
        { fill: '#a3302e', w: 2.8 },
      ) +
      (h > 8
        ? oval(0, y + h - 3.6, w * 0.5, Math.min(3.4, h * 0.3), { fill: '#f58a86', w: 0 })
        : '')
    )
  }
  return mood === 'sad'
    ? path(`M${n(-w * 0.8)} ${n(y + 4)}q${n(w * 0.8)} ${n(-w * 0.7)} ${n(w * 1.6)} 0`, { w: 2.8 })
    : path(`M${n(-w * 0.8)} ${n(y)}q${n(w * 0.8)} ${n(w * 0.7)} ${n(w * 1.6)} 0`, { w: 2.8 })
}
const cheeks = (y: number, gap: number): string =>
  oval(-gap, y, 4.6, 3, { fill: 'rgba(240,96,96,.42)', w: 0 }) +
  oval(gap, y, 4.6, 3, { fill: 'rgba(240,96,96,.42)', w: 0 })
const both = (inner: string): string => inner + flipped(inner)

/** A head by itself, its middle at 0, 0. */
export function head(b: Beast, mood: Mood = 'calm', open = 0): string {
  const { fur, pale } = COAT[b]
  const look = { fill: fur, w: W }
  const round = oval(0, 0, 29, 26, look)
  switch (b) {
    case 'pig':
      return (
        both(
          path('M-9 -23Q-14 -37 -30 -37Q-33 -22 -25 -11Z', look) +
            path('M-16 -25Q-20 -31 -26 -31Q-27 -23 -23 -17Z', { fill: '#f0879b', w: 0 }),
        ) +
        round +
        cheeks(5, 22) +
        eyes(b, mood) +
        mouth(15.5, 8, mood, open) +
        oval(0, 7, 12.4, 8.8, { fill: '#f7909f', w: 3 }) +
        oval(-4.2, 7, 1.9, 3, { fill: '#8f2f42', w: 0 }) +
        oval(4.2, 7, 1.9, 3, { fill: '#8f2f42', w: 0 })
      )
    case 'goat':
      return (
        both(
          path('M-7 -22Q-9 -44 -27 -50Q-22 -36 -19 -19Z', { fill: '#cdb48c', w: W }) +
            path('M-16 -30l6 -3M-19 -39l6 -3', { ink: '#8d7650', w: 2.4 }) +
            path('M-21 -11Q-44 -16 -47 -3Q-36 8 -22 1Z', look) +
            path('M-27 -7Q-39 -8 -41 -3Q-34 2 -26 -1Z', { fill: '#f7bfae', w: 0 }),
        ) +
        path('M-7 21Q-4 40 2 41Q7 34 7 21Z', { fill: '#e9ddc8', w: 3 }) +
        path('M-24 -9Q-22 -26 0 -26T24 -9Q22 4 16 13Q12 25 0 25T-16 13Q-22 4 -24 -9Z', look) +
        path('M-7 -25Q-12 -12 0 -14T7 -25Q0 -31 -7 -25Z', { fill: '#e9ddc8', w: 0 }) +
        eyes(b, mood) +
        cheeks(3, 16) +
        path('M-5 8Q0 5 5 8Q4 12 0 12.6Q-4 12 -5 8Z', { fill: '#e88f8f', w: 2.4 }) +
        mouth(15, 6, mood, open)
      )
    case 'cow':
      return (
        both(
          path('M-14 -22Q-30 -26 -28 -40Q-18 -36 -8 -25Z', { fill: '#f1e0b8', w: W }) +
            path('M-22 -14Q-44 -20 -47 -7Q-37 4 -22 -3Z', { fill: '#8f5a3c', w: W }) +
            path('M-27 -10Q-39 -13 -41 -7Q-34 -2 -26 -5Z', { fill: '#f7bfae', w: 0 }),
        ) +
        path('M-26 -8Q-24 -26 0 -26T26 -8Q26 8 22 14Q14 26 0 26T-22 14Q-26 8 -26 -8Z', look) +
        path('M4 -25.6Q22 -24 25.4 -8Q25 2 18 4Q4 2 3 -10Z', { fill: '#8f5a3c', w: 0 }) +
        path('M-26 -8Q-24 -26 0 -26T26 -8Q26 8 22 14Q14 26 0 26T-22 14Q-26 8 -26 -8Z', { w: W }) +
        path('M-8 -26Q-6 -34 2 -33Q8 -34 9 -25Q2 -17 -8 -26Z', { fill: '#8f5a3c', w: 2.8 }) +
        eyes(b, mood) +
        (mood === 'calm' ? path('M-17.4 -14l-3 -3M17.4 -14l3 -3', { w: 2.4 }) : '') +
        oval(0, 13, 21, 12.6, { fill: '#f9b9b4', w: 3 }) +
        oval(-8, 9, 2.2, 3, { fill: '#8f3f45', w: 0 }) +
        oval(8, 9, 2.2, 3, { fill: '#8f3f45', w: 0 }) +
        mouth(16, 8, mood, open)
      )
    case 'dog':
      return (
        round +
        both(
          path('M-16 -24Q-42 -26 -41 6Q-38 18 -29 12Q-21 4 -19 -12Z', { fill: '#b06f35', w: W }),
        ) +
        oval(-12, -4, 9.5, 10.5, { fill: '#b06f35', w: 0 }) +
        oval(0, 11, 15.5, 11.4, { fill: pale, w: 0 }) +
        eyes(b, mood) +
        path('M-6 4.6Q0 1.6 6 4.6Q5 10 0 10.4Q-5 10 -6 4.6Z', { fill: INK, w: 0 }) +
        path('M0 10v4', { w: 2.6 }) +
        mouth(14.4, 7.6, mood, open) +
        (mood === 'glad' && open < 0.05
          ? path('M1 18.4q-1 9 4.4 9t4 -10.4Z', { fill: '#f58a86', w: 2.4 })
          : '')
      )
    case 'cat':
      return (
        both(
          path('M-27 -8L-29 -40L-7 -24Z', look) +
            path('M-24 -18L-25 -32L-14 -24Z', { fill: '#f7b9a4', w: 0 }),
        ) +
        round +
        path('M-5 -25v9M3 -25.4v11M10 -24v8M-28 2h8M-27 8h7M28 2h-8M27 8h-7', {
          ink: '#cc6d1f',
          w: 3.6,
        }) +
        oval(-5.6, 10, 8, 6.4, { fill: pale, w: 0 }) +
        oval(5.6, 10, 8, 6.4, { fill: pale, w: 0 }) +
        eyes(b, mood) +
        path('M-3.6 4h7.2L0 8.4Z', { fill: '#e8787e', w: 2.2 }) +
        mouth(12, 5.6, mood, open) +
        both(path('M-15 9L-36 5M-15 13L-35 15', { w: 1.9 }))
      )
    case 'frog':
      return (
        both(oval(-15, -23, 12, 12, look)) +
        path('M-31 0Q-31 -23 0 -23T31 0Q31 24 0 24T-31 0Z', look) +
        both(oval(-15, -25, 8.6, 9, { fill: '#fff', w: 2.6 })) +
        eyes(b, mood === 'wide' ? 'calm' : mood) +
        oval(-3.6, -7, 1.3, 1.7, { fill: INK, w: 0 }) +
        oval(3.6, -7, 1.3, 1.7, { fill: INK, w: 0 }) +
        cheeks(3, 22) +
        mouth(4, open > 0.05 ? 14 : 19, mood, open * 0.8)
      )
    case 'rabbit':
      return (
        both(
          path('M-19 -19Q-30 -62 -16 -66Q-3 -64 -3 -23Z', look) +
            path('M-15 -27Q-21 -54 -15 -58Q-8 -56 -8 -27Z', { fill: '#f7b9b4', w: 0 }),
        ) +
        round +
        both(oval(-5.4, 9.4, 8, 6.6, { fill: pale, w: 0 })) +
        path('M-3.6 13h7.2v6.4q-3.6 2 -7.2 0Z', { fill: '#fff', w: 2.2 }) +
        path('M0 13v7', { w: 1.8 }) +
        eyes(b, mood) +
        cheeks(6, 20) +
        path('M-3.6 3.4h7.2L0 8Z', { fill: '#e8787e', w: 2.2 }) +
        path('M-8 11Q-4 15 0 11Q4 15 8 11', { w: 2.6 })
      )
    case 'mouse':
      return (
        both(oval(-26, -20, 17, 17, look) + oval(-26, -19, 10, 10, { fill: '#f5b8c0', w: 0 })) +
        path('M-27 -4Q-26 -25 0 -25T27 -4Q24 14 6 20Q0 24 -6 20Q-24 14 -27 -4Z', look) +
        oval(0, 12, 11, 8, { fill: pale, w: 0 }) +
        eyes(b, mood) +
        cheeks(5, 18) +
        oval(0, 8, 4.6, 3.8, { fill: '#e8687a', w: 2.4 }) +
        mouth(14, 5, mood, open) +
        both(path('M-10 10L-30 7M-10 13L-28 17', { w: 1.8 }))
      )
    case 'sheep':
      return (
        path(
          'M-28 4Q-40 -4 -31 -15Q-34 -29 -19 -29Q-12 -41 0 -35Q12 -41 19 -29Q34 -29 31 -15Q40 -4 28 4Q28 18 16 18H-16Q-28 18 -28 4Z',
          look,
        ) +
        both(path('M-19 -6Q-38 -8 -39 3Q-30 11 -19 5Z', { fill: '#6b5a62', w: W })) +
        path('M-20 -8Q-18 -20 0 -20T20 -8Q20 8 15 15Q9 25 0 25T-15 15Q-20 8 -20 -8Z', {
          fill: '#7d6a73',
          w: W,
        }) +
        path('M-17 -13Q-16 -28 -5 -24Q2 -31 8 -23Q18 -26 17 -13Q8 -6 3 -12Q-5 -5 -9 -12Z', {
          fill: fur,
          w: 3,
        }) +
        eyes(b, mood).replaceAll(INK, '#1a1218') +
        both(
          mood === 'calm' || mood === 'sad' ? oval(-10.6, -6, 1.6, 2, { fill: '#fff', w: 0 }) : '',
        ) +
        path('M-4.6 9Q0 6.6 4.6 9L0 13Z', { fill: '#f29aa4', w: 2.2 }) +
        mouth(15.6, 6, mood, open)
      )
    case 'hen':
      return (
        path('M-12 -22Q-20 -38 -8 -37Q-4 -47 3 -38Q12 -45 13 -33Q20 -30 11 -21Z', {
          fill: '#e2483a',
          w: W,
        }) +
        oval(0, 0, 25, 25, look) +
        path('M-6 11Q-12 26 -2 25Q3 22 1 12Z', { fill: '#e2483a', w: 2.8 }) +
        eyes(b, mood) +
        cheeks(5, 17) +
        (open > 0.05
          ? path(`M-10 3Q0 -6 10 3L0 ${n(8 - open * 3)}Z`, { fill: '#f7ae3a', w: 3 }) +
            path(`M-7 7L0 ${n(12 + open * 7)}L7 7Q0 3 -7 7Z`, { fill: '#e8912a', w: 2.8 })
          : path('M-10 3Q0 -6 10 3L0 14Z', { fill: '#f7ae3a', w: 3 }))
      )
    case 'donkey':
      return (
        both(
          path('M-18 -17Q-36 -56 -22 -62Q-6 -60 -4 -23Z', look) +
            path('M-15 -26Q-26 -50 -21 -54Q-11 -52 -9 -26Z', { fill: '#e9b7b7', w: 0 }),
        ) +
        path('M-24 -9Q-22 -26 0 -26T24 -9Q24 6 21 13Q14 27 0 27T-21 13Q-24 6 -24 -9Z', look) +
        path('M-9 -24Q-13 -40 -2 -38Q8 -44 9 -25Q6 -12 0 -13Q-6 -14 -9 -24Z', {
          fill: '#5b5063',
          w: 3,
        }) +
        path('M-20 12Q-18 2 0 2T20 12Q15 26 0 26T-20 12Z', { fill: pale, w: 0 }) +
        path('M-24 -9Q-22 -26 0 -26T24 -9Q24 6 21 13Q14 27 0 27T-21 13Q-24 6 -24 -9Z', { w: W }) +
        eyes(b, mood) +
        oval(-7, 9, 2.4, 3.2, { fill: '#5b5063', w: 0 }) +
        oval(7, 9, 2.4, 3.2, { fill: '#5b5063', w: 0 }) +
        mouth(16.6, 8, mood, open)
      )
    case 'bear':
      return (
        both(oval(-22, -20, 11, 11, look) + oval(-22, -20, 5.6, 5.6, { fill: pale, w: 0 })) +
        round +
        oval(0, 9, 14, 11, { fill: pale, w: 0 }) +
        eyes(b, mood) +
        cheeks(6, 20) +
        path('M-6 3.4Q0 0.4 6 3.4Q5 8.8 0 9Q-5 8.8 -6 3.4Z', { fill: INK, w: 0 }) +
        mouth(13, 6.6, mood, open)
      )
    case 'tortoise':
      return (
        path('M-22 -4Q-22 -27 0 -27T22 -4Q22 12 14 18Q8 24 0 24T-14 18Q-22 12 -22 -4Z', look) +
        both(oval(-13, 12, 3, 2.4, { fill: '#8aac4b', w: 0 })) +
        eyes(b, mood) +
        both(
          path('M-17 -15q5 -4 9 -1', { ink: '#fff7e0', w: 4.6 }) +
            path('M-17 -15q5 -4 9 -1', { ink: '#e9dfc4', w: 2.6 }),
        ) +
        path('M-1.8 5v1M3 5v1', { w: 2.2 }) +
        mouth(11, 9, mood, open)
      )
  }
}

/** Where a hand is, for something it holds: `side` is -1 for the player's left. */
export function handAt(side: 1 | -1, angle: number): { readonly x: number; readonly y: number } {
  const a = (angle * Math.PI) / 180
  return { x: side * (18 + Math.sin(a) * 27), y: -50 + Math.cos(a) * 27 }
}
function arm(side: 1 | -1, angle: number, sleeve: string, hand: string, wing: boolean): string {
  const { x, y } = handAt(side, angle)
  if (wing) {
    const a = (angle * Math.PI) / 180
    const [dx, dy] = [side * Math.sin(a), Math.cos(a)]
    const [px, py] = [-dy * 10, dx * 10]
    const s = { x: side * 17, y: -50 }
    return path(
      `M${n(s.x - px)} ${n(s.y - py)}Q${n(s.x + dx * 34 - px * 1.3)} ${n(s.y + dy * 34 - py * 1.3)} ${n(s.x + dx * 35)} ${n(s.y + dy * 35)}Q${n(s.x + dx * 26 + px * 1.6)} ${n(s.y + dy * 26 + py * 1.6)} ${n(s.x + px)} ${n(s.y + py)}Z`,
      { fill: sleeve, w: W },
    )
  }
  const a = (angle * Math.PI) / 180
  // The elbow is out a little.
  const [ex, ey] = [side * (22 + Math.sin(a) * 15), -48 + Math.cos(a) * 13]
  const d = `M${n(side * 17)} -51Q${n(ex)} ${n(ey)} ${n(x)} ${n(y)}`
  return (
    path(d, { w: 15 }) +
    path(d, { ink: sleeve, w: 8.4 }) +
    oval(x, y, 6.4, 6.4, { fill: hand, w: 3 })
  )
}

/** One of them, its feet on 0, 0. */
export function critter(b: Beast, s: Stance = {}): string {
  const { fur, pale, foot } = COAT[b]
  const {
    mood = 'calm',
    arms = [24, 24],
    feet = [0, 0],
    open = 0,
    nod = 0,
    tilt = 0,
    shirt = null,
    belt = '',
    hat = '',
  } = s
  const leg = (side: 1 | -1, up: number): string => {
    const x = side * 10
    const d = `M${n(x)} -22V${n(-6 - up)}`
    return b === 'hen'
      ? path(`M${n(x)} -18V${n(-3 - up)}M${n(x - 6)} ${n(-1.6 - up)}h12`, { ink: INK, w: 7.6 }) +
          path(`M${n(x)} -18V${n(-3 - up)}M${n(x - 6)} ${n(-1.6 - up)}h12`, { ink: foot, w: 3 })
      : path(d, { w: 16 }) +
          path(d, { ink: fur, w: 9.4 }) +
          path(`M${n(x - 9.6)} ${n(-up)}q-1 -9.6 9.6 -9.6t9.6 9.6Z`, { fill: foot, w: 3 })
  }
  const body = 'M-19 -58Q0 -66 19 -58Q28 -40 25 -20Q14 -11 0 -11T-25 -20Q-28 -40 -19 -58Z'
  const tail: Readonly<Partial<Record<Beast, string>>> = {
    pig:
      path('M22 -28q13 2 12 -7t-9 -2t6 9', { w: 7 }) +
      path('M22 -28q13 2 12 -7t-9 -2t6 9', { ink: fur, w: 2.8 }),
    cat:
      path('M20 -24Q42 -20 38 -40Q36 -52 44 -54', { w: 12 }) +
      path('M20 -24Q42 -20 38 -40Q36 -52 44 -54', { ink: fur, w: 5.4 }),
    dog:
      path('M20 -26Q36 -28 38 -46', { w: 12 }) +
      path('M20 -26Q36 -28 38 -46', { ink: fur, w: 5.4 }),
    mouse:
      path('M20 -20Q40 -10 44 -26Q46 -36 54 -34', { w: 7 }) +
      path('M20 -20Q40 -10 44 -26Q46 -36 54 -34', { ink: '#f2a3ae', w: 2.8 }),
    cow:
      path('M22 -26Q36 -22 38 -8', { w: 7 }) +
      path('M22 -26Q36 -22 38 -8', { ink: fur, w: 2.6 }) +
      oval(38, -6, 5, 6.4, { fill: '#8f5a3c', w: 3 }),
    hen: path('M20 -30Q40 -34 38 -52Q30 -52 27 -46Q26 -54 18 -54Z', { fill: fur, w: W }),
    rabbit: oval(26, -22, 8, 8, { fill: pale, w: 3 }),
    tortoise: path('M-30 -34Q-32 -64 0 -66T30 -34Q30 -12 0 -10T-30 -34Z', {
      fill: '#a9743f',
      w: W,
    }),
  }
  const wing = b === 'hen'
  const sleeve = shirt ?? fur
  return (
    (tail[b] ?? '') +
    leg(-1, feet[0]) +
    leg(1, feet[1]) +
    path(body, { fill: shirt ?? fur, w: W }) +
    (shirt
      ? path('M-8 -61L0 -50L8 -61', { ink: '#fffaf0', w: 4 })
      : oval(0, -34, 15, 18, { fill: b === 'tortoise' ? '#f3e3a4' : pale, w: 0 }) +
        (b === 'tortoise'
          ? path('M-12 -42H12M-14 -32H14M-11 -22H11', { ink: '#d8c377', w: 2.6 })
          : '') +
        (b === 'cow'
          ? path('M-23 -46Q-10 -48 -12 -34Q-16 -26 -25.6 -28Z', { fill: '#8f5a3c', w: 0 })
          : '')) +
    path(body, { w: W }) +
    belt +
    arm(-1, arms[0], sleeve, wing ? '' : shirt ? fur : foot === INK ? fur : fur, wing) +
    arm(1, arms[1], sleeve, wing ? '' : fur, wing) +
    at(0, -82 + nod, head(b, mood, open) + hat, 1, tilt)
  )
}
