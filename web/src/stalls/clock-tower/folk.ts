// The goose and the bear who live in the clock (specs/stalls/w04-clock-tower.md §3), about 100 high with their feet on 0, 0.
import { INK, oval, path } from '../../town-games/draw.ts'

const n = (v: number): string => String(Math.round(v * 10) / 10)
const turned = (a: number, x: number, y: number, inner: string): string =>
  `<g transform="rotate(${n(a)} ${n(x)} ${n(y)})">${inner}</g>`

export type Mood = 'proud' | 'glad' | 'dizzy' | 'wide' | 'sleepy'
export interface Folk {
  readonly mood: Mood
  /** Which foot is up, and how far: -1 for the left one, 1 for the right one. */
  readonly step?: number
  /** Arms or wings up. */
  readonly up?: number
  readonly bow?: number
}

/** An eye with its middle at x, y. */
function eye(x: number, y: number, r: number, mood: Mood, lid: string): string {
  if (mood === 'glad')
    return path(
      `M${n(x - r)} ${n(y + r * 0.4)}Q${n(x)} ${n(y - r * 1.5)} ${n(x + r)} ${n(y + r * 0.4)}`,
      {
        w: 3,
      },
    )
  if (mood === 'dizzy')
    return path(
      `M${n(x - r * 0.8)} ${n(y - r * 0.8)}l${n(r * 1.6)} ${n(r * 1.6)}m0 ${n(-r * 1.6)}l${n(-r * 1.6)} ${n(r * 1.6)}`,
      { w: 3 },
    )
  const wide = mood === 'wide' ? 1.25 : 1
  const down = { proud: 0.35, sleepy: 0.62, wide: 0 }[mood]
  const top = y - r * wide
  return (
    oval(x, y, r * wide, r * 1.1 * wide, { fill: '#fff', w: 2.4 }) +
    oval(x + 0.6, y + r * 0.2, r * 0.5, r * 0.62, { fill: INK, w: 0 }) +
    oval(x + 1.6, y - r * 0.1, r * 0.16, r * 0.18, { fill: '#fff', w: 0 }) +
    (down
      ? path(
          `M${n(x - r)} ${n(top + r * 2.2 * down)}A${n(r)} ${n(r * 1.1)} 0 0 1 ${n(x + r)} ${n(top + r * 2.2 * down)}Z`,
          { fill: lid, w: 2.4 },
        )
      : '')
  )
}

/** She faces right. */
export function goose({ mood, step = 0, up = 0, bow = 0 }: Folk): string {
  const leg = (x: number, lift: number): string =>
    path(`M${n(x)} -20V${n(-3 - lift)}`, { ink: INK, w: 8 }) +
    path(`M${n(x)} -20V${n(-3 - lift)}`, { ink: '#f49a2e', w: 3.6 }) +
    path(
      `M${n(x - 6)} ${n(-lift)}L${n(x)} ${n(-7 - lift)}L${n(x + 15)} ${n(-2 - lift)}L${n(x + 9)} ${n(1 - lift)}Z`,
      {
        fill: '#f49a2e',
        w: 2.8,
      },
    )
  const wing = (up: number): string =>
    turned(
      up * 74,
      4,
      -44,
      path(
        'M8 -50Q-6 -54 -22 -42Q-34 -34 -38 -24Q-28 -24 -24 -27Q-24 -21 -28 -17Q-16 -17 -12 -22Q-10 -17 -12 -13Q8 -16 13 -34Q14 -46 8 -50Z',
        {
          fill: '#eef3fb',
          w: 3,
        },
      ),
    )
  const head =
    // The neck, long and rather too upright.
    path('M4 -40Q8 -62 10 -78Q12 -98 27 -98Q42 -97 41 -83Q40 -75 32 -73Q28 -58 30 -38Z', {
      fill: '#fffdf8',
      w: 3.6,
    }) +
    path('M38 -88Q50 -92 62 -83Q52 -77 39 -78Z', { fill: '#f7a63a', w: 3 }) +
    path('M40 -82.5L60 -83', { ink: '#b9641a', w: 2.2 }) +
    oval(30, -80, 4.4, 3, { fill: '#ffb3b3', w: 0 }) +
    eye(31, -89, 5, mood, '#dfe6f2') +
    // A straw hat, tied under the chin.
    turned(
      -9,
      26,
      -98,
      path('M13 -99Q13 -114 26 -114T39 -99Z', { fill: '#f7d777', w: 3.2 }) +
        path('M14 -102.5H38', { ink: '#d9503a', w: 4.6 }) +
        path('M4 -96Q4 -101 26 -101T50 -96Q50 -93 26 -94T4 -96Z', { fill: '#f7d777', w: 3.2 }),
    ) +
    path('M13 -92Q14 -75 27 -71', { ink: '#d9503a', w: 3.4 }) +
    path('M27 -71l-9 -3l1 10ZM27 -71l9 -2l-2 9Z', { fill: '#e4573d', w: 2.4 })
  return (
    leg(-6, Math.max(0, -step) * 9) +
    leg(12, Math.max(0, step) * 9) +
    turned(
      bow * 16,
      4,
      -20,
      turned(
        up * 40,
        -4,
        -44,
        up > 0.1
          ? path('M-2 -46Q-22 -58 -34 -48Q-26 -46 -28 -40Q-14 -34 2 -36Z', {
              fill: '#dfe6f2',
              w: 3,
            })
          : '',
      ) +
        path('M-30 -44L-50 -58Q-50 -42 -40 -32Z', { fill: '#fffdf8', w: 3.6 }) +
        turned(bow * 62, 14, -44, head) +
        path('M-36 -44Q-38 -14 0 -13Q36 -14 34 -44Q32 -56 14 -54Q0 -54 -10 -48Q-24 -42 -36 -44Z', {
          fill: '#fffdf8',
          w: 3.6,
        }) +
        // An apron with a frill.
        path('M4 -14Q34 -16 34 -42Q26 -34 16 -34Q4 -34 4 -14Z', { fill: '#7fb2ea', w: 3 }) +
        path('M12 -26h.1M21 -29h.1M17 -20h.1M27 -34h.1M26 -23h.1', { ink: '#fff', w: 4 }) +
        wing(up),
    )
  )
}

const FUR = { body: '#a9713f', dark: '#7d4c25', pale: '#efd2a6' }
/** He faces us. `cap`: he has only just got up. */
export function bear({ mood, step = 0, up = 0, bow = 0 }: Folk, cap = false): string {
  const leg = (x: number, lift: number): string =>
    path(
      `M${n(x - 9)} -22V${n(-6 - lift)}Q${n(x - 10)} ${n(-lift)} ${n(x - 2)} ${n(-lift)}H${n(x + 6)}Q${n(x + 11)} ${n(-lift)} ${n(x + 9)} ${n(-7 - lift)}V-22Z`,
      {
        fill: FUR.body,
        w: 3.4,
      },
    )
  /** A side's arm: down beside him, or up. */
  const arm = (side: 1 | -1, lift: number): string =>
    turned(
      side * -lift * 128,
      side * 22,
      -56,
      path(
        `M${n(side * 16)} -60Q${n(side * 32)} -60 ${n(side * 38)} -40Q${n(side * 40)} -28 ${n(side * 31)} -27Q${n(side * 24)} -28 ${n(side * 23)} -36Z`,
        {
          fill: cap ? '#dfe9fb' : FUR.body,
          w: 3.4,
        },
      ) + oval(side * 32.5, -29, 6.5, 6, { fill: FUR.body, w: 3 }),
    )
  const shut = mood === 'sleepy'
  const face =
    oval(-20, -103, 8.5, 8.5, { fill: FUR.body, w: 3.4 }) +
    oval(20, -103, 8.5, 8.5, { fill: FUR.body, w: 3.4 }) +
    oval(-20, -103, 4, 4, { fill: FUR.pale, w: 0 }) +
    oval(20, -103, 4, 4, { fill: FUR.pale, w: 0 }) +
    oval(0, -86, 28, 24.5, { fill: FUR.body, w: 3.6 }) +
    oval(0, -77, 14, 11, { fill: FUR.pale, w: 0 }) +
    eye(-10.5, -91, 5.4, mood, FUR.body) +
    eye(10.5, -91, 5.4, mood, FUR.body) +
    oval(0, -82, 5, 3.8, { fill: INK, w: 0 }) +
    oval(-19, -82, 4.6, 3, { fill: '#e88b72', w: 0 }) +
    oval(19, -82, 4.6, 3, { fill: '#e88b72', w: 0 }) +
    (mood === 'glad'
      ? path('M-6 -77Q0 -66 6 -77Z', { fill: '#c23b3b', w: 2.6 })
      : mood === 'dizzy' || mood === 'wide'
        ? oval(0, -73.5, 3.4, 4, { fill: '#7a2a22', w: 2.4 })
        : shut
          ? oval(1, -73, 4.6, 5.4, { fill: '#7a2a22', w: 2.6 })
          : path('M-5 -76Q0 -72 5 -76', { w: 2.6 })) +
    (cap
      ? path('M-24 -100Q-20 -124 4 -124Q34 -122 42 -96Q30 -108 20 -101Q0 -108 -24 -100Z', {
          fill: '#6f9be0',
          w: 3.4,
        }) +
        path('M-8 -121Q-10 -110 -8 -104M10 -123Q13 -112 13 -104M27 -116L28 -104', {
          ink: '#fff',
          w: 4.4,
        }) +
        path('M-26 -98Q0 -111 23 -99', { ink: INK, w: 10 }) +
        path('M-26 -98Q0 -111 23 -99', { ink: '#fffdf4', w: 5 }) +
        oval(43, -91, 6.4, 6.4, { fill: '#fffdf4', w: 3 })
      : '')
  const hat =
    path('M-13 -108Q-13 -124 0 -121Q14 -124 13 -108Z', { fill: '#3e8e7a', w: 3.2 }) +
    path('M-20 -107Q0 -115 20 -107Q0 -101 -20 -107Z', { fill: '#3e8e7a', w: 3.2 }) +
    path('M-12 -111Q0 -116 12 -111', { ink: '#f2bd35', w: 3.4 }) +
    path('M9 -112Q12 -128 22 -131Q22 -118 12 -111Z', { fill: '#e4573d', w: 2.4 })
  return (
    leg(-12, Math.max(0, -step) * 9) +
    leg(12, Math.max(0, step) * 9) +
    (cap
      ? // A night shirt, and somebody to sleep with.
        path('M-26 -54Q-28 -10 -29 -9Q0 -3 29 -9Q28 -10 26 -54Q14 -66 0 -66T-26 -54Z', {
          fill: '#dfe9fb',
          w: 3.6,
        }) +
        path('M-14 -60L-17 -8M0 -64V-6M14 -60L17 -8', { ink: '#a9c2ee', w: 4 }) +
        arm(-1, up) +
        arm(1, 0) +
        `<g transform="translate(37 -29) rotate(20) scale(.44)">${path('M-30 0Q-30 -30 4 -28Q6 -50 22 -48Q34 -46 30 -32Q26 -26 24 0Q0 14 -30 0Z', { fill: '#fffdf8', w: 7 })}${path('M32 -42L50 -36L31 -31Z', { fill: '#f7a63a', w: 5 })}</g>`
      : path('M-27 -44Q-26 -66 0 -66T27 -44Q30 -12 0 -10T-27 -44Z', { fill: FUR.body, w: 3.6 }) +
        oval(0, -33, 15, 17, { fill: FUR.pale, w: 0 }) +
        // His waistcoat, which doesn't meet.
        path(
          'M-24 -58Q-31 -36 -25 -19L-12 -17Q-13 -44 -4 -63Q-18 -64 -24 -58ZM24 -58Q31 -36 25 -19L12 -17Q13 -44 4 -63Q18 -64 24 -58Z',
          {
            fill: '#d9503a',
            w: 3.2,
          },
        ) +
        path('M-17 -44h.1M-17.5 -33h.1M17 -44h.1M17.5 -33h.1', { ink: '#ffd766', w: 5 }) +
        arm(-1, up) +
        arm(1, Math.max(0, up - bow))) +
    `<g transform="translate(0 ${n(bow * 27)}) rotate(${n(bow * 8)} 0 -80)">${face}${cap || bow > 0.5 ? '' : hat}</g>` +
    // He takes it off to bow.
    (bow > 0.5 && !cap ? `<g transform="translate(38 76) rotate(18 0 -110)">${hat}</g>` : '')
  )
}
/** What goes round over somebody who has had a bump: t in turns. */
export const stars = (y: number, t: number): string =>
  [0, 1, 2, 3]
    .map((i) => {
      const a = (t + i / 4) * Math.PI * 2
      const [x, up, k] = [Math.cos(a) * 30, y + Math.sin(a) * 8, 0.8 + Math.sin(a) * 0.25]
      return `<g transform="translate(${n(x)} ${n(up)}) scale(${n(k)})">${path('M0 -8L2.4 -2.6L8 -2L4 2L5 8L0 5L-5 8L-4 2L-8 -2L-2.4 -2.6Z', { fill: '#ffd23f', w: 2.4 })}</g>`
    })
    .join('')
/** Feathers thrown up from 0, 0, and coming down: t runs from 0 to 1. */
export function feathers(t: number, fill = '#fffdf8', many = 9): string {
  if (t <= 0 || t >= 1) return ''
  return Array.from({ length: many }, (_, i) => {
    const way = (i / (many - 1) - 0.5) * 2
    const x = way * (26 + 74 * Math.sqrt(t)) + Math.sin(t * 9 + i * 2) * 8
    const y =
      -70 * Math.sin(Math.min(1, t * 2.4) * (Math.PI / 2)) +
      100 * Math.max(0, t - 0.25) -
      ((i * 37) % 24)
    return `<g transform="translate(${n(x)} ${n(y)}) rotate(${n(way * 70 + Math.sin(t * 8 + i) * 40)})" opacity="${n(Math.min(1, (1 - t) * 4))}">${path('M0 -11Q8 -2 1 11Q-8 0 0 -11Z', { fill, w: 2.2 })}${path('M0 -6L1 14', { w: 1.6 })}</g>`
  }).join('')
}
