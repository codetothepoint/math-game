// Everybody at the festival of specs/stalls/w04-town-hall-errands.md: a villager for every one the story counts, and the animals
// who come for what is left. Each stands with its feet on 0, 0; a grown-up is about 62 high.
import { INK, oval, path } from '../../town-games/draw.ts'

const n = (v: number): string => String(Math.round(v * 10) / 10)
export const at = (x: number, y: number, inner: string, k = 1, turn = 0): string =>
  `<g transform="translate(${n(x)} ${n(y)})${turn ? ` rotate(${n(turn)})` : ''}${k === 1 ? '' : ` scale(${k.toFixed(3)})`}">${inner}</g>`
/** The other way round. */
export const turned = (inner: string): string => `<g transform="scale(-1 1)">${inner}</g>`

const SKIN = ['#7b4a33', '#f4cfae', '#c98a5e', '#a35d3f', '#edc396', '#e0ae80'] as const
/** For each skin. */
const HAIR = [
  ['#1d1413', '#2a2024'],
  ['#a34f2a', '#d9b25c'],
  ['#2a2024', '#4a3226'],
  ['#1d1413', '#3a2820'],
  ['#231a1c', '#5a4030'],
  ['#2a2024', '#6b4a30'],
] as const
const COAT = [
  ['#e4573d', '#a8341f'],
  ['#2f9c93', '#1b6a63'],
  ['#fbc231', '#c98706'],
  ['#4b8fdc', '#2a62a6'],
  ['#e8628f', '#a83560'],
  ['#8d63c9', '#5f3d94'],
  ['#5da05a', '#397036'],
] as const

const skinOf = (i: number): number => (i * 7 + 1) % SKIN.length
const coatOf = (i: number): number => (i * 3 + Math.floor(i / 7) * 2) % COAT.length

export type Mood = 'calm' | 'glad' | 'sad'
export type Pose = 'stand' | 'sit' | 'walk' | 'cheer' | 'hold' | 'fork' | 'wave'

const eyes = (x: number, y: number, gap: number, mood: Mood, r = 1.7): string =>
  mood === 'glad'
    ? path(
        [-1, 1]
          .map(
            (s) => `M${n(x + s * gap - r * 1.4)} ${n(y + 0.8)}q${n(r * 1.4)} -3.6 ${n(r * 2.8)} 0`,
          )
          .join(''),
        { w: 1.9 },
      )
    : [-1, 1].map((s) => oval(x + s * gap, y, r, r * 1.3, { fill: INK, w: 0 })).join('') +
      (mood === 'sad'
        ? path(`M${n(x - gap - 2.6)} ${n(y - 4)}l4 -1.8M${n(x + gap + 2.6)} ${n(y - 4)}l-4 -1.8`, {
            w: 1.6,
          })
        : '')

/** What is on somebody's head: behind it, and over it. The head is 13 wide each way, its middle at 0, 0. */
function hair(i: number, style: number): readonly [back: string, front: string] {
  const c = HAIR[skinOf(i)]?.[Math.floor(i / 6) % 2] ?? INK
  const cap = `M-13.6 1C-15.4 -9 -9 -15.6 0 -15.6S15.4 -9 13.6 1C11.6 -5 7 -7.6 0 -7.4S-11.6 -5 -13.6 1Z`
  const w = 2.2
  return (
    [
      ['', path(cap, { fill: c, w })],
      [
        path('M-14 -3C-16 -16 16 -16 14 -3L15.4 9Q8 12.6 0 12T-15.4 9Z', { fill: c, w }),
        path(cap, { fill: c, w }),
      ],
      [
        oval(-13, -10.6, 7, 7, { fill: c, w }) + oval(13, -10.6, 7, 7, { fill: c, w }),
        path(cap, { fill: c, w }),
      ],
      [oval(0, -17.4, 6, 5.4, { fill: c, w }), path(cap, { fill: c, w })],
      // A straw hat.
      [
        '',
        path('M-10 -6Q-10 -17 0 -17T10 -6Z', { fill: '#f0cf7a', w }) +
          path('M-10 -9.4H10', { ink: '#c8452f', w: 3 }) +
          oval(0, -6, 18.6, 3.6, { fill: '#f0cf7a', w }),
      ],
      // Gone gray, with a beard.
      [
        '',
        path('M-12.6 1Q-12.4 13.6 0 14.4T12.6 1Q9 4.4 4 3.6T-4 3.6T-12.6 1Z', {
          fill: '#efebe6',
          w,
        }) + path('M-13 -2Q-15 -8 -11 -10M13 -2Q15 -8 11 -10', { ink: '#efebe6', w: 3 }),
      ],
      // A headscarf.
      [
        path('M-15 2C-16 -18 16 -18 15 2Q16 13 7 14H-7Q-16 13 -15 2Z', {
          fill: COAT[(coatOf(i) + 2) % COAT.length]?.[0] ?? '#fff',
          w,
        }),
        path(cap, { fill: COAT[(coatOf(i) + 2) % COAT.length]?.[0] ?? '#fff', w }),
      ],
    ] as const
  )[style] as readonly [string, string]
}

/** Somebody from the town: `i` settles who. `kid`s are smaller. */
export function villager(
  i: number,
  { pose = 'stand', mood = 'calm', kid = false }: { pose?: Pose; mood?: Mood; kid?: boolean } = {},
): string {
  const skin = SKIN[skinOf(i)] ?? '#c98a5e'
  const [coat, dark] = COAT[coatOf(i)] ?? ['#e4573d', '#a8341f']
  // Children have hair and hats, but no beards.
  const look = kid && i % 7 === 5 ? 2 : i % 7
  const [back, front] = hair(i, look)
  const sit = pose === 'sit'
  const limb = (d: string, c: string): string => path(d, { w: 8.4 }) + path(d, { ink: c, w: 4 })
  const legs = sit
    ? ''
    : pose === 'walk'
      ? limb('M-3 -12L-7 -2M3 -12L7 -3', dark) + path('M-10 -1h6M5 -2l5 1', { w: 5.4 })
      : limb('M-4.4 -12V-3M4.4 -12V-3', dark) + path('M-8 -1h5M3 -1h5', { w: 5.4 })
  const arm = (d: string): string => path(d, { w: 8.2 }) + path(d, { ink: coat, w: 4.2 })
  const hand = (x: number, y: number): string => oval(x, y, 3.2, 3.2, { fill: skin, w: 1.8 })
  const arms: Readonly<Record<Pose, string>> = {
    stand:
      arm('M-10 -26Q-14 -21 -12.6 -14M10 -26Q14 -21 12.6 -14') + hand(-12.6, -13) + hand(12.6, -13),
    walk: arm('M-10 -26Q-15 -22 -16 -16M10 -26Q13 -21 9 -16') + hand(-16, -15) + hand(9, -15),
    sit: arm('M-10 -26Q-15 -20 -11 -13M10 -26Q15 -20 11 -13') + hand(-10.4, -12) + hand(10.4, -12),
    cheer:
      arm('M-10 -26Q-17 -31 -18 -42M10 -26Q17 -31 18 -42') + hand(-18.4, -44) + hand(18.4, -44),
    hold: '',
    fork: arm('M-10 -26Q-14 -21 -11 -15M10 -26Q16 -24 17 -30') + hand(-10.4, -14) + hand(17, -31),
    wave:
      arm('M-10 -26Q-14 -21 -12.6 -14M10 -26Q17 -29 18 -39') + hand(-12.6, -13) + hand(18.4, -41),
  }
  const over =
    pose === 'hold'
      ? arm('M-10 -26Q-15 -20 -8 -16M10 -26Q15 -20 8 -16') + hand(-9, -15.6) + hand(9, -15.6)
      : pose === 'fork'
        ? path('M17 -30V-46M13.6 -53v5q0 3 3.4 3t3.4 -3v-5M17 -53v6', { ink: '#5b6470', w: 2.2 })
        : ''
  const mouth =
    mood === 'glad'
      ? path('M-4.4 4.4Q0 11 4.4 4.4Z', { fill: '#a8322a', w: 1.7 })
      : mood === 'sad'
        ? path('M-3.4 7.4q3.4 -4 6.8 0', { w: 1.8 })
        : path('M-3.4 5q3.4 2.8 6.8 0', { w: 1.8 })
  const body =
    path('M-10 -30Q0 -33 10 -30L13 -9Q0 -6 -13 -9Z', { fill: coat, w: 2.6 }) +
    path('M-4 -31L0 -25L4 -31', { ink: '#fff6e0', w: 2.4 })
  const head = at(
    0,
    -42,
    back +
      oval(0, 0, 13, 12.4, { fill: skin, w: 2.4 }) +
      oval(-7.6, 3.4, 2.8, 1.8, { fill: 'rgba(226,90,80,.42)', w: 0 }) +
      oval(7.6, 3.4, 2.8, 1.8, { fill: 'rgba(226,90,80,.42)', w: 0 }) +
      eyes(0, 0, 4.8, mood) +
      front +
      mouth,
  )
  const all = legs + arms[pose] + body + head + over
  return kid ? `<g transform="scale(.8)">${all}</g>` : all
}
/** A head by itself, for a small count of people: about 12 each way from its middle. */
export function face(i: number, mood: Mood = 'calm', kid = false): string {
  const skin = SKIN[skinOf(i)] ?? '#c98a5e'
  const [back, front] = hair(i, kid && i % 7 === 5 ? 2 : i % 7)
  return back + oval(0, 0, 13, 12.4, { fill: skin, w: 2.6 }) + eyes(0, 0.6, 4.8, mood, 2) + front
}

// ── the animals ──
/** A goose facing right, about 74 high. `bib`: it has tucked its napkin in. */
export function goose(bib = true, mood: Mood = 'calm', open = false): string {
  const leg = (x: number): string =>
    path(`M${n(x)} -14V-3M${n(x - 4)} -1h11`, { ink: '#e8862a', w: 4 })
  return (
    leg(-5) +
    leg(6) +
    path(
      'M-24 -28Q-40 -34 -38 -42Q-30 -40 -22 -38C-10 -44 8 -42 14 -34C18 -20 8 -10 -4 -10S-22 -16 -24 -28Z',
      {
        fill: '#fffdf6',
        w: 3,
      },
    ) +
    path('M-20 -30Q-6 -16 8 -28', { ink: '#cfc8ba', w: 2.6 }) +
    // The neck and the head.
    path(
      'M2 -32C6 -44 4 -52 6 -62Q8 -72 17 -72Q27 -71 27 -62Q26 -55 20 -53C19 -44 21 -36 15 -28Q6 -24 2 -32Z',
      {
        fill: '#fffdf6',
        w: 3,
      },
    ) +
    path('M4 -34Q10 -29 16 -33', { ink: '#fffdf6', w: 5 }) +
    (open
      ? path('M25 -66L40 -70L30 -62L38 -56L25 -57Z', { fill: '#f4a63a', w: 2.6 })
      : path('M25 -66Q37 -65 40 -60Q34 -57 25 -57Z', { fill: '#f4a63a', w: 2.6 })) +
    (mood === 'glad'
      ? path('M15 -63q3 -4 6 0', { w: 2.2 })
      : oval(18, -64, 2, 2.6, { fill: INK, w: 0 })) +
    (bib
      ? path('M3 -46Q12 -42 21 -46L25 -26Q13 -18 2 -27Z', { fill: '#e4573d', w: 2.6 }) +
        path('M8 -38h4M15 -34h4M8 -29h4', { ink: '#fff', w: 2.4 })
      : '')
  )
}
/** A goat facing right, about 66 high: who has it all planned. */
export function goat(mood: Mood = 'glad', chew: string | null = null): string {
  const leg = (x: number): string =>
    path(`M${n(x)} -20V-2`, { w: 8.4 }) +
    path(`M${n(x)} -20V-6`, { ink: '#e9e2d3', w: 4 }) +
    path(`M${n(x - 1)} -2h2`, { w: 7 })
  return (
    path('M-29 -38Q-38 -46 -34 -52Q-28 -48 -25 -42', { fill: '#fffdf6', w: 2.8 }) +
    leg(-20) +
    leg(12) +
    path('M-28 -40Q-14 -46 10 -42Q22 -38 20 -26Q12 -16 -14 -17Q-32 -18 -28 -40Z', {
      fill: '#fffdf6',
      w: 3,
    }) +
    path('M-16 -42Q-20 -28 -8 -26Q0 -30 -2 -43', { fill: '#c9a57a', w: 0 }) +
    path('M-28 -40Q-14 -46 10 -42Q22 -38 20 -26Q12 -16 -14 -17Q-32 -18 -28 -40Z', { w: 3 }) +
    leg(-12) +
    leg(19) +
    path('M17 -60Q8 -74 -1 -72Q3 -64 9 -58M23 -61Q18 -76 9 -78Q12 -68 16 -60', {
      fill: '#cbb592',
      w: 2.6,
    }) +
    path(
      'M8 -34C6 -48 8 -60 20 -62C32 -62 42 -52 45 -44Q44 -36 34 -36Q28 -36 25 -30Q14 -26 8 -34Z',
      {
        fill: '#fffdf6',
        w: 3,
      },
    ) +
    path('M13 -56Q0 -56 -3 -49Q6 -45 14 -50Z', { fill: '#eec3b2', w: 2.6 }) +
    path('M30 -36Q31 -26 26 -22Q23 -28 25 -34', { fill: '#efe7d8', w: 2.4 }) +
    (mood === 'glad'
      ? path('M23 -52q3.4 -4.6 6.8 0', { w: 2.4 })
      : oval(26, -52, 2.2, 2.8, { fill: INK, w: 0 })) +
    path('M34 -41q5 1.6 9 -2', { w: 2 }) +
    oval(41, -47, 1, 1.4, { fill: INK, w: 0 }) +
    (chew ? at(48, -40, chew) : '')
  )
}
/** A pig facing right, about 50 high. `fat` is 1 for a hungry one. */
export function pig(fat = 1, mood: Mood = 'calm'): string {
  const [rx, ry] = [30 * fat, 18 + 14 * (fat - 1)]
  const y = -14 - ry
  const leg = (x: number): string =>
    path(`M${n(x)} -16V-3`, { w: 11 }) + path(`M${n(x)} -16V-5`, { ink: '#f08fa0', w: 6 })
  const hx = rx * 0.82
  return (
    path(`M${n(-rx + 2)} ${n(y - 4)}q-10 -2 -9 -9t8 -3t-2 8`, { ink: INK, w: 6 }) +
    path(`M${n(-rx + 2)} ${n(y - 4)}q-10 -2 -9 -9t8 -3t-2 8`, { ink: '#fbb4bf', w: 2.4 }) +
    leg(-rx * 0.5) +
    leg(rx * 0.42) +
    oval(0, y, rx, ry, { fill: '#fbb4bf', w: 3 }) +
    path(`M${n(-rx * 0.6)} ${n(y - ry * 0.45)}q${n(rx * 0.3)} -8 ${n(rx * 0.7)} -6`, {
      ink: '#ffdbe0',
      w: 4,
    }) +
    leg(-rx * 0.2) +
    leg(rx * 0.7) +
    at(
      hx,
      y - 6,
      path('M-13 -9L-14 -23L-3 -15ZM9 -11L15 -23L18 -9Z', { fill: '#f08fa0', w: 2.8 }) +
        oval(2, 0, 17, 15.4, { fill: '#fbb4bf', w: 3 }) +
        eyes(4, -4, 6, mood, 2) +
        oval(9, 4, 7.4, 5.4, { fill: '#f08fa0', w: 2.4 }) +
        oval(6.6, 4, 1.3, 1.9, { fill: INK, w: 0 }) +
        oval(11.4, 4, 1.3, 1.9, { fill: INK, w: 0 }) +
        (mood === 'glad' ? path('M0 10.6q6 5 12 0', { w: 2.2 }) : path('M4 11.6h5', { w: 2 })),
    )
  )
}
/** A pony facing right, in harness, about 70 high: its breast is where a wagon ends. `step` runs from 0 to 1. */
export function pony(step = 0, coat = '#c98a4e', mane = '#6b3f1f'): string {
  const swing = Math.sin(step * Math.PI * 2) * 5
  const leg = (x: number, d: number, far = false): string =>
    path(`M${n(x)} -26L${n(x + d)} -4`, { w: 10.4 }) +
    path(`M${n(x)} -26L${n(x + d)} -7`, { ink: far ? '#a56c38' : coat, w: 5.4 }) +
    path(`M${n(x + d - 1.6)} -2.6h4`, { w: 7.4 })
  return (
    path('M-29 -42Q-44 -40 -42 -18Q-36 -18 -34 -24Q-32 -34 -25 -36Z', { fill: mane, w: 2.6 }) +
    leg(-16, -swing, true) +
    leg(16, swing, true) +
    path(
      'M-30 -40Q-28 -48 -16 -46Q0 -42 12 -47Q26 -46 25 -32Q22 -21 8 -21Q-6 -19 -18 -21Q-31 -24 -30 -40Z',
      {
        fill: coat,
        w: 3,
      },
    ) +
    leg(-22, swing) +
    leg(21, -swing) +
    // The neck, the head and its ears.
    path(
      'M8 -42Q14 -62 24 -70L29 -80L34 -70Q42 -68 47 -58L55 -48Q55 -40 47 -40L36 -46Q32 -38 25 -32Q12 -30 8 -42Z',
      {
        fill: coat,
        w: 3,
      },
    ) +
    path('M47 -58L55 -48Q55 -40 47 -40L42 -43Q44 -52 47 -58Z', { fill: '#f3dcb8', w: 2.6 }) +
    path(
      'M29 -80Q20 -78 16 -66Q8 -56 6 -40Q14 -42 16 -50Q22 -52 21 -60Q30 -62 30 -70Q38 -66 38 -72Q36 -78 29 -80Z',
      {
        fill: mane,
        w: 2.6,
      },
    ) +
    path('M31 -70L35 -82L40 -68Z', { fill: coat, w: 2.6 }) +
    oval(38, -60, 2.2, 3, { fill: INK, w: 0 }) +
    oval(51, -47, 1.2, 1.6, { fill: INK, w: 0 }) +
    path('M46 -43q3 1 5 -.4', { w: 1.8 }) +
    path('M17 -50Q26 -44 25 -30', { ink: '#c8452f', w: 5 })
  )
}
