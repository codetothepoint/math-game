// Who tries the slide (specs/stalls/w04-slide-repair.md §3). Each sits on 0, 0 with its feet to the right, about 60 high, and can also
// be seen standing with its arms up, or head first in the sand.
import { box, INK, oval, path } from '../../town-games/draw.ts'
import { at, n } from './pen.ts'

export type Mood = 'calm' | 'glad' | 'wow' | 'dizzy'
export type Pose = 'sit' | 'stand'
export interface How {
  readonly mood?: Mood
  /** Arms up: 0 to 1. */
  readonly up?: number
  readonly pose?: Pose
}
export const RIDERS = ['mina', 'otto', 'dog', 'penguin', 'goat', 'hippo', 'hedgehog'] as const
export type Rider = (typeof RIDERS)[number]
/** What a screen reader calls each. */
export const CALLED: Readonly<Record<Rider, string>> = {
  mina: 'A girl',
  otto: 'A boy',
  dog: 'A sausage dog',
  penguin: 'A penguin',
  goat: 'A goat',
  hippo: 'A hippo',
  hedgehog: 'A hedgehog',
}

/** Two eyes, looking to the right. */
function eyes(x: number, y: number, gap: number, mood: Mood, r = 3.4): string {
  return [-1, 1]
    .map((s) => {
      const ex = x + s * gap
      if (mood === 'glad')
        return path(`M${n(ex - r)} ${n(y + 1)}q${n(r)} ${n(-r * 1.7)} ${n(r * 2)} 0`, { w: 2.4 })
      if (mood === 'dizzy')
        return path(
          `M${n(ex - r * 0.8)} ${n(y - r * 0.8)}l${n(r * 1.6)} ${n(r * 1.6)}m0 ${n(-r * 1.6)}l${n(-r * 1.6)} ${n(r * 1.6)}`,
          { w: 2.3 },
        )
      const big = mood === 'wow' ? 1.32 : 1
      return (
        oval(ex, y, r * big, r * 1.12 * big, { fill: '#fff', w: 1.9 }) +
        oval(ex + r * 0.3, y + r * 0.1, r * 0.5, r * 0.6, { fill: INK, w: 0 })
      )
    })
    .join('')
}
function mouth(x: number, y: number, mood: Mood, w = 5): string {
  if (mood === 'glad')
    return path(`M${n(x - w)} ${n(y)}Q${n(x)} ${n(y + w * 1.5)} ${n(x + w)} ${n(y)}Z`, {
      fill: '#a8322a',
      w: 2,
    })
  if (mood === 'wow') return oval(x, y + w * 0.5, w * 0.55, w * 0.75, { fill: '#a8322a', w: 2 })
  if (mood === 'dizzy')
    return path(`M${n(x - w)} ${n(y + 2)}q${n(w * 0.5)} -4 ${n(w)} 0t${n(w)} 0`, { w: 2.2 })
  return path(`M${n(x - w * 0.8)} ${n(y)}q${n(w * 0.8)} ${n(w * 0.7)} ${n(w * 1.6)} 0`, { w: 2.2 })
}
const limb = (d: string, ink: string, w = 9): string =>
  path(d, { w }) + path(d, { ink, w: w - 4.6 })
const paw = (x: number, y: number, fill: string, r = 4.2): string =>
  oval(x, y, r, r, { fill, w: 2.2 })
/** From a shoulder: along the side, or up. */
function arm(x: number, y: number, side: 1 | -1, up: number, coat: string, skin: string): string {
  const a = ((side === 1 ? -36 + up * 86 : 216 - up * 86) * Math.PI) / 180
  const long = 16 + up * 8
  const [ex, ey] = [x + Math.cos(a) * long, y - Math.sin(a) * long]
  return limb(`M${n(x)} ${n(y)}L${n(ex)} ${n(ey)}`, coat, 8.6) + paw(ex, ey, skin, 3.9)
}
const blush = (x: number, y: number, gap: number): string =>
  [-1, 1].map((s) => oval(x + s * gap, y, 3.4, 2.2, { fill: 'rgba(232,90,90,.4)', w: 0 })).join('')

interface Kid {
  readonly skin: string
  readonly coat: string
  readonly legs: string
  readonly shoe: string
  readonly behind: string
  readonly over: string
}
function kid(k: Kid, { mood = 'calm', up = 0, pose = 'sit' }: How): string {
  const sit = pose === 'sit'
  const legs = sit
    ? limb('M2 -6Q16 -12 27 -6', k.legs) +
      box(24, -14, 8, 14, 4, { fill: k.shoe, w: 2.4 }) +
      limb('M0 -5Q12 -8 23 -3', k.legs) +
      box(20, -11, 8, 14, 4, { fill: k.shoe, w: 2.4 })
    : limb('M-4 -2V16M5 -2V16', k.legs) +
      box(-10, 15, 11, 7, 3.4, { fill: k.shoe, w: 2.4 }) +
      box(2, 15, 11, 7, 3.4, { fill: k.shoe, w: 2.4 })
  return (
    arm(-8, -24, -1, up, k.coat, k.skin) +
    legs +
    path('M-9 -29Q0 -33 9 -29L11 -2Q0 2 -11 -2Z', { fill: k.coat, w: 2.8 }) +
    arm(8, -24, 1, up, k.coat, k.skin) +
    at(
      1,
      -42,
      k.behind +
        oval(0, 0, 14, 13.2, { fill: k.skin, w: 2.7 }) +
        blush(1, 4.6, 8.6) +
        eyes(1.4, -0.6, 5, mood) +
        mouth(1.6, 5.6, mood, 4) +
        k.over,
    )
  )
}
const HAIR = '#2a1813'
const mina = (h: How): string =>
  kid(
    {
      skin: '#a35d3f',
      coat: '#fbc231',
      legs: '#3f8fdc',
      shoe: '#e4573d',
      behind:
        oval(-13, -11, 7.6, 7.6, { fill: HAIR, w: 2.4 }) +
        oval(13, -11, 7.6, 7.6, { fill: HAIR, w: 2.4 }),
      over:
        path(
          'M-14.4 0C-16 -10 -9 -16.4 0 -16.4S16 -10 14.4 0C12 -6 7 -8.4 0 -8.2S-12 -6 -14.4 0Z',
          {
            fill: HAIR,
            w: 2.4,
          },
        ) + path('M-10 -7.4l-3 -3M10 -7.4l3 -3', { ink: '#f0788f', w: 3.4 }),
    },
    h,
  )
const otto = (h: How): string =>
  kid(
    {
      skin: '#f4cfae',
      coat: '#3fb6a8',
      legs: '#6b5aa8',
      shoe: '#fffaf0',
      behind: '',
      over:
        path('M-14 -2Q-16 -4 -13.6 -8M14 -2Q16 -4 13.6 -8', { ink: '#b5542a', w: 4 }) +
        path('M-14.6 -4C-15 -14 -8 -18 0 -18S15 -14 14.6 -4Q0 -9 -14.6 -4Z', {
          fill: '#e4573d',
          w: 2.6,
        }) +
        // The peak of his cap is at the back.
        path('M-13.6 -5Q-22 -6 -24 -1Q-18 1 -13 -2Z', { fill: '#b93a24', w: 2.4 }) +
        oval(0, -18, 2.4, 2.4, { fill: '#ffc93c', w: 1.8 }),
    },
    h,
  )

function dog({ mood = 'calm', up = 0, pose = 'sit' }: How): string {
  const C = '#a9652f'
  const D = '#7a431a'
  const standing = pose === 'stand'
  const head = at(
    standing ? 4 : 22,
    standing ? -45 : -28,
    path('M-9 -6Q-20 -4 -18 12Q-12 16 -7 7Z', { fill: D, w: 2.6 }) +
      path('M-11 -3Q-11 -14 1 -14Q11 -14 13 -5L25 -1Q29 2 26 6Q22 10 12 9Q-9 13 -11 -3Z', {
        fill: C,
        w: 2.8,
      }) +
      oval(26, 0.6, 3.8, 3.2, { fill: INK, w: 0 }) +
      eyes(5, -5, 4, mood, 3.1) +
      (mood === 'glad'
        ? path('M10 7Q17 12 21 7Q20 15 15 15.4Q11 14 10 7Z', { fill: '#f0788f', w: 2 })
        : mood === 'wow'
          ? oval(17, 8, 2.8, 3.6, { fill: '#a8322a', w: 2 })
          : path('M12 7.4Q18 9 23 5.6', { w: 2 })),
  )
  if (standing)
    return (
      path('M-10 -2Q-22 -4 -24 -16', { w: 7.6 }) +
      path('M-10 -2Q-22 -4 -24 -16', { ink: C, w: 3.2 }) +
      limb('M-5 6V18M6 6V18', D) +
      path('M-10 -36Q0 -42 10 -36L12 8Q0 14 -12 8Z', { fill: C, w: 2.8 }) +
      path('M-4 -32Q1 -34 5 -31L6 4Q0 7 -5 4Z', { fill: '#e6b27c', w: 0 }) +
      arm(-9, -28, -1, up, C, D) +
      arm(9, -28, 1, up, C, D) +
      head
    )
  // All along the slide, as a sausage dog is.
  return (
    path('M-34 -10Q-44 -14 -46 -24', { w: 7.6 }) +
    path('M-34 -10Q-44 -14 -46 -24', { ink: C, w: 3.2 }) +
    limb('M-28 -6l-4 5M-20 -5l-4 5', D, 8) +
    path('M-36 -12Q-34 -22 -20 -21L18 -25Q28 -22 26 -10Q24 0 12 -1H-26Q-36 -1 -36 -12Z', {
      fill: C,
      w: 2.8,
    }) +
    path('M-28 -4Q0 -8 20 -5', { ink: '#e6b27c', w: 4 }) +
    box(-16, -23, 14, 21, 4, { fill: '#e4573d', w: 2.4 }) +
    path('M-9 -18v11M-14.4 -12.6h11', { ink: '#fffaf0', w: 3.2 }) +
    limb(up > 0.3 ? 'M16 -8L30 -14M10 -6L24 -10' : 'M16 -6L30 -2M10 -4L22 1', D, 8) +
    head
  )
}
function penguin({ mood = 'calm', up = 0, pose = 'sit' }: How): string {
  const B = '#33405a'
  const face = (x: number, y: number): string =>
    at(
      x,
      y,
      oval(0, 0, 13.4, 13, { fill: B, w: 2.8 }) +
        path('M-5 -7Q2 -12 9 -6Q14 2 8 8Q0 12 -5 5Q-9 -1 -5 -7Z', { fill: '#fffdf6', w: 0 }) +
        eyes(3, -2.4, 4.2, mood, 3) +
        (mood === 'glad' || mood === 'wow'
          ? path('M5 2L19 1L8 5.4L17 9L5 7.4Z', { fill: '#f59a3c', w: 2.2 })
          : path('M5 2Q16 1.4 19 4.4Q14 7.4 5 6.6Z', { fill: '#f59a3c', w: 2.2 })) +
        path('M-12 -7Q0 -19 12 -7', { ink: '#e4573d', w: 4.4 }) +
        oval(-12.6, -1, 4.6, 5.4, { fill: '#ffc93c', w: 2.4 }),
    )
  if (pose === 'stand')
    return (
      oval(-6, 20, 7, 3.6, { fill: '#f59a3c', w: 2.4 }) +
      oval(8, 20, 7, 3.6, { fill: '#f59a3c', w: 2.4 }) +
      arm(-11, -18, -1, up, B, B) +
      path('M-14 -12Q-15 -34 0 -34T14 -12Q16 18 0 18T-14 -12Z', { fill: B, w: 2.8 }) +
      path('M-6 -22Q2 -28 8 -22Q12 12 2 13.6Q-8 12 -6 -22Z', { fill: '#fffdf6', w: 0 }) +
      arm(11, -18, 1, up, B, B) +
      face(1, -42)
    )
  // On its belly, of course.
  return (
    path('M-32 -12l-12 -7l1 9l-7 4l17 3Z', { fill: '#f59a3c', w: 2.4 }) +
    path('M-36 -12Q-30 -27 -4 -27Q20 -26 22 -12Q20 -1 -4 0Q-32 0 -36 -12Z', { fill: B, w: 2.8 }) +
    path('M-32 -7Q-10 -12 20 -9Q16 -1.6 -4 -1.8Q-26 -2 -32 -7Z', { fill: '#fffdf6', w: 0 }) +
    at(
      -6,
      -19,
      path('M4 0Q-8 -4 -20 2Q-10 9 4 7Z', { fill: '#4a5a7a', w: 2.6 }),
      1,
      up > 0.3 ? 46 : 8,
    ) +
    face(22, -25)
  )
}
function goat({ mood = 'calm', up = 0, pose = 'sit' }: How): string {
  const W = '#fffaf0'
  const head = at(
    1,
    -41,
    path('M-5 -11Q-12 -24 -20 -23Q-15 -18 -10 -7ZM5 -12Q2 -26 -6 -29Q-5 -22 -2 -10Z', {
      fill: '#c9a877',
      w: 2.5,
    }) +
      path('M-9 -5Q-22 -8 -25 0Q-18 5 -8 2Z', { fill: '#f0d3b8', w: 2.5 }) +
      path('M-11 -4Q-10 -13 1 -13Q11 -13 13 -4L20 4Q22 10 15 12Q7 13 2 10Q-12 9 -11 -4Z', {
        fill: W,
        w: 2.8,
      }) +
      path('M7 12Q9 20 5 24Q2 18 2 10Z', { fill: '#e8dcc4', w: 2.4 }) +
      eyes(3.4, -4, 4.6, mood, 3.2) +
      path('M17 4.4h2', { w: 2.8 }) +
      (mood === 'calm'
        ? path('M10 9Q14 10 17 8', { w: 2 })
        : path('M8 8.4Q13 10 18 8Q16 14.6 12 14Q9 13 8 8.4Z', { fill: '#a8322a', w: 2 })),
  )
  const sit = pose === 'sit'
  const legs = sit
    ? limb('M2 -6Q14 -11 24 -6', W) +
      box(22, -12, 8, 10, 2.4, { fill: '#6b5140', w: 2.4 }) +
      limb('M0 -4Q10 -7 20 -2', W) +
      box(18, -8, 8, 10, 2.4, { fill: '#6b5140', w: 2.4 })
    : limb('M-5 -2V14M6 -2V14', W) +
      box(-10, 13, 10, 8, 2.4, { fill: '#6b5140', w: 2.4 }) +
      box(2, 13, 10, 8, 2.4, { fill: '#6b5140', w: 2.4 })
  return (
    path('M-11 -12Q-21 -18 -20 -26Q-14 -24 -9 -18Z', { fill: W, w: 2.5 }) +
    arm(-9, -23, -1, up, W, '#6b5140') +
    legs +
    path('M-10 -29Q0 -34 10 -29Q15 -12 11 -1Q0 3 -11 -1Q-15 -14 -10 -29Z', { fill: W, w: 2.8 }) +
    path('M-10 -27Q0 -21 11 -27L10 -19Q0 -14 -11 -19Z', { fill: '#3f8fdc', w: 2.5 }) +
    arm(9, -23, 1, up, W, '#6b5140') +
    head
  )
}
function hippo({ mood = 'calm', up = 0, pose = 'sit' }: How): string {
  const H = '#a79ac8'
  const head = at(
    4,
    -40,
    oval(-11, -12, 4.4, 4.8, { fill: H, w: 2.5 }) +
      oval(7, -14, 4.4, 4.8, { fill: H, w: 2.5 }) +
      path(
        'M-15 -2Q-15 -14 -2 -14Q10 -14 13 -6Q27 -6 27 5Q27 15 12 14.6Q-2 16 -9 11Q-15 7 -15 -2Z',
        {
          fill: H,
          w: 2.9,
        },
      ) +
      path('M16 -1.6h.1M22 -1h.1', { w: 4 }) +
      eyes(-1, -6, 5, mood, 3.3) +
      (mood === 'glad' || mood === 'wow'
        ? path('M3 6Q14 9 25 5Q24 15 13 15Q4 14.6 3 6Z', { fill: '#a8322a', w: 2.3 }) +
          box(18, 5.6, 4.4, 4.6, 1, { fill: '#fff', w: 1.7 })
        : path('M4 8Q14 11 24 7.6', { w: 2.3 }) +
          box(18, 8.6, 4.2, 4, 1, { fill: '#fff', w: 1.7 })) +
      oval(-5, 4, 3.6, 2.4, { fill: 'rgba(240,120,150,.5)', w: 0 }),
  )
  const sit = pose === 'sit'
  const legs = sit
    ? oval(20, -8, 8.6, 9, { fill: H, w: 2.8 }) +
      oval(25, -8, 5, 7, { fill: '#cfc4e6', w: 2.2 }) +
      oval(15, -5, 8.6, 8.4, { fill: H, w: 2.8 }) +
      oval(19, -5, 5, 6.6, { fill: '#cfc4e6', w: 2.2 })
    : limb('M-9 0V16M9 0V16', H, 15) + path('M-16 20h13M3 20h13', { w: 5.4 })
  return (
    arm(-15, -20, -1, up, H, H) +
    path('M-15 -24Q0 -34 15 -24Q24 -8 16 1Q0 7 -16 1Q-24 -10 -15 -24Z', { fill: H, w: 2.9 }) +
    // Trunks with spots: only just big enough.
    path('M-19 -9Q0 -3 19 -9Q20 -2 16 2Q0 7 -16 2Q-20 -2 -19 -9Z', { fill: '#e4573d', w: 2.6 }) +
    path('M-11 -2h.1M-2 0h.1M8 -2h.1', { ink: '#fff', w: 4.4 }) +
    legs +
    arm(15, -20, 1, up, H, H) +
    head
  )
}
function hedgehog({ mood = 'calm', up = 0, pose = 'sit' }: How): string {
  const spikes = Array.from({ length: 13 }, (_, i) => {
    const a = ((60 + i * 17.5) * Math.PI) / 180
    const b = ((68.7 + i * 17.5) * Math.PI) / 180
    return `${i ? 'L' : 'M'}${n(Math.cos(a) * 20)} ${n(-22 - Math.sin(a) * 22)}L${n(Math.cos(b) * 29)} ${n(-22 - Math.sin(b) * 31)}`
  }).join('')
  const S = '#edc9a0'
  const sit = pose === 'sit'
  const feet = sit
    ? oval(15, -5, 6, 4.6, { fill: S, w: 2.4 }) + oval(10, -1, 6, 4.4, { fill: S, w: 2.4 })
    : limb('M-5 -2V16M6 -2V16', S, 8.4) + path('M-9 19h9M3 19h9', { w: 5.4 })
  return (
    path(`${spikes}L8 -2L-4 0Z`, { fill: '#7a5638', w: 2.8 }) +
    path('M-13 -34l-4 -4M-19 -24l-5 -2M-17 -13l-5 2M-4 -42l-2 -5', { ink: '#c29a6e', w: 2.4 }) +
    arm(-4, -18, -1, up, S, S) +
    feet +
    path('M-2 -2Q-8 -20 2 -28Q8 -34 16 -30L30 -24Q34 -21 30 -18Q24 -15 18 -14Q18 -4 10 0Z', {
      fill: S,
      w: 2.7,
    }) +
    oval(31, -22, 3.8, 3.4, { fill: INK, w: 0 }) +
    eyes(13, -24, 4, mood, 3.1) +
    (mood === 'calm'
      ? path('M17 -16.4Q22 -15.6 25 -18', { w: 2 })
      : path('M15 -17Q21 -16 26 -18.4Q24 -11 19 -11.6Q15 -12.4 15 -17Z', {
          fill: '#a8322a',
          w: 2,
        })) +
    oval(10, -17, 3.2, 2, { fill: 'rgba(232,90,90,.45)', w: 0 }) +
    arm(14, -9, 1, up * 0.5, S, S) +
    // Armbands: it can't be too careful.
    oval(20, -9.6 + (up > 0.5 ? 1 : 3), 5.4, 5, { fill: '#ff8a3c', w: 2.4 })
  )
}
const WHO: Readonly<Record<Rider, (h: How) => string>> = {
  mina,
  otto,
  dog,
  penguin,
  goat,
  hippo,
  hedgehog,
}
export const rider = (who: Rider, how: How = {}): string => WHO[who](how)

/** What is to be seen of each when its head is in the sand: the legs' color, the feet's, and its behind. */
const LEGS: Readonly<Record<Rider, readonly [leg: string, foot: string, seat: string]>> = {
  mina: ['#3f8fdc', '#e4573d', '#fbc231'],
  otto: ['#6b5aa8', '#fffaf0', '#3fb6a8'],
  dog: ['#a9652f', '#7a431a', '#a9652f'],
  penguin: ['#f59a3c', '#f59a3c', '#33405a'],
  goat: ['#fffaf0', '#6b5140', '#fffaf0'],
  hippo: ['#a79ac8', '#cfc4e6', '#e4573d'],
  hedgehog: ['#edc9a0', '#edc9a0', '#7a5638'],
}
/** Head first in a heap, its foot on 0, 0, with the legs that are still out of it waving. `t` in seconds. */
export function stuck(who: Rider, t: number): string {
  const [leg, foot, seat] = LEGS[who]
  const w = Math.sin(t * 9) * 7
  const big = who === 'hippo' ? 1.35 : 1
  const one = (x: number, to: number): string =>
    limb(`M${n(x)} -24Q${n(x + to * 0.2)} -36 ${n(x + to)} -47`, leg, 10 * big) +
    at(x + to, -50, box(-6.5 * big, -6, 13 * big, 9, 4, { fill: foot, w: 2.5 }), 1, to * 2.2)
  const tail =
    who === 'dog'
      ? path(`M0 -32Q${n(w)} -42 ${n(w * 1.7)} -56`, { w: 7.6 }) +
        path(`M0 -32Q${n(w)} -42 ${n(w * 1.7)} -56`, { ink: leg, w: 3.2 })
      : ''
  return (
    one(-7 * big, -9 + w) +
    one(7 * big, 9 + w * 0.7) +
    tail +
    path(
      `M${n(-15 * big)} -6Q${n(-16 * big)} -30 0 ${n(-31 * (big > 1 ? 1.1 : 1))}T${n(15 * big)} -6Z`,
      { fill: seat, w: 2.8 },
    ) +
    (who === 'hippo' ? path('M-9 -20h.1M3 -24h.1M11 -14h.1', { ink: '#fff', w: 4.4 }) : '') +
    (who === 'hedgehog'
      ? path('M-12 -14l-6 -4M-9 -24l-5 -6M12 -14l6 -4M9 -24l5 -6M0 -30v-7', {
          ink: '#4f3620',
          w: 3.4,
        })
      : '')
  )
}
/** Plowing along under the sand: only what sticks out of the top of somebody, its head at 0, 0. */
export function plow(who: Rider, t: number): string {
  const top: Readonly<Record<Rider, string>> = {
    mina: oval(-10, -8, 8, 8, { fill: HAIR, w: 2.5 }) + oval(10, -8, 8, 8, { fill: HAIR, w: 2.5 }),
    otto:
      path('M-15 2C-15 -10 -8 -14 0 -14S15 -10 15 2Z', { fill: '#e4573d', w: 2.7 }) +
      oval(0, -14, 2.6, 2.6, { fill: '#ffc93c', w: 2 }),
    dog: path('M-14 2Q-24 -8 -18 -18Q-8 -12 -6 2ZM6 2Q8 -12 18 -18Q24 -8 14 2Z', {
      fill: '#7a431a',
      w: 2.7,
    }),
    penguin:
      path('M-14 2C-14 -10 -8 -14 0 -14S14 -10 14 2Z', { fill: '#33405a', w: 2.7 }) +
      path('M-13 -3Q0 -24 13 -3', { ink: '#e4573d', w: 4.6 }) +
      oval(-13, -1, 4.8, 5.6, { fill: '#ffc93c', w: 2.4 }) +
      oval(13, -1, 4.8, 5.6, { fill: '#ffc93c', w: 2.4 }),
    goat: path('M-6 2Q-10 -16 -20 -19Q-18 -8 -12 2ZM6 2Q10 -16 20 -19Q18 -8 12 2Z', {
      fill: '#c9a877',
      w: 2.6,
    }),
    hippo:
      oval(-9, -5, 5, 6, { fill: '#a79ac8', w: 2.6 }) +
      oval(9, -5, 5, 6, { fill: '#a79ac8', w: 2.6 }),
    hedgehog: path('M-18 2l3 -11l5 6l3 -12l6 10l4 -11l5 9l5 -6l4 15Z', { fill: '#7a5638', w: 2.7 }),
  }
  return at(0, Math.sin(t * 20) * 1.4, top[who])
}
/** The gull that lives on the tower. `up`: its wings, 0 to 1. */
export function gull(up: number, mood: Mood = 'calm'): string {
  const wing = (s: 1 | -1): string =>
    at(
      s * 6,
      -17,
      path('M0 0Q10 -4 21 6Q12 11 2 9Z', { fill: '#b9c6d6', w: 2.3 }),
      1,
      s === 1 ? 32 - up * 84 : 148 + up * 84,
    )
  return (
    path('M-3 -4V4M4 -4V4', { ink: '#f59a3c', w: 3 }) +
    (up > 0 ? wing(-1) : '') +
    path('M-20 -8Q-14 -22 2 -22Q12 -22 12 -12Q10 -2 -4 -2Q-14 -3 -20 -8Z', {
      fill: '#fff',
      w: 2.5,
    }) +
    (up > 0 ? wing(1) : path('M-19 -9Q-8 -18 4 -15Q0 -6 -19 -9Z', { fill: '#b9c6d6', w: 2.3 })) +
    oval(9, -25, 8.2, 7.8, { fill: '#fff', w: 2.5 }) +
    path('M16 -26Q24 -25 25 -21Q20 -21 15 -22Z', { fill: '#ffc93c', w: 2.1 }) +
    (mood === 'glad'
      ? path('M8 -26q2.4 -4 5 0', { w: 2 })
      : oval(11, -26.6, mood === 'wow' ? 2.6 : 1.9, mood === 'wow' ? 3 : 2.2, { fill: INK, w: 0 }))
  )
}
