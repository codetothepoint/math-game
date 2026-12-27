// Who comes to Ramanujan for a scarf (specs/stalls/w04-fabric-shop.md FB-01): four animals with the same long neck and a head of
// their own. Each stands with its shoulders at y = 0 and its neck straight up, facing us.
import { INK, oval, path } from '../../town-games/draw.ts'
import { turn, type Cloth } from './cloth.ts'

/** calm: waiting. glad: it fits. cold: some neck is bare. puzzled: somebody has the same one. */
export type Mood = 'calm' | 'glad' | 'cold' | 'puzzled'
export interface Animal {
  /** What a screen reader calls it: "A giraffe", "the other giraffe". */
  readonly name: string
  readonly skin: string
  /** Its shoulders, what is on its neck between y = 0 and -tall, and its head, whose chin is at y = 26. */
  body(): string
  neck(tall: number): string
  head(face: string): string
  readonly mouth: Readonly<Record<Mood, string>>
}
const n = (v: number): string => v.toFixed(1)
/** Marks up the neck, one lot to every `step`, and none under the chin. */
const up = (tall: number, step: number, mark: (y: number, i: number) => string): string =>
  Array.from({ length: Math.max(1, Math.floor((tall - 6) / step)) }, (_, i) =>
    mark(-16 - i * step, i),
  ).join('')

const spot = (x: number, y: number, r: number): string =>
  path(
    `M${n(x - r)} ${n(y)}l${n(r * 0.6)} ${n(-r)}l${n(r)} ${n(r * 0.3)}l${n(r * 0.3)} ${n(r)}l${n(-r * 0.9)} ${n(r * 0.6)}Z`,
    { fill: '#d98a3d', w: 0 },
  )
const SHOULDERS = 'M-62 60Q-66 -6 -36 -14H36Q66 -6 62 60Z'
export const GIRAFFE: Animal = {
  name: 'giraffe',
  skin: '#ffd27a',
  body: () => path(SHOULDERS, { fill: '#ffd27a' }) + spot(-32, 34, 16) + spot(28, 26, 14),
  neck: (tall) =>
    up(
      tall,
      40,
      (y, i) =>
        spot(i % 2 ? 15 : -20, y, 12) + (i % 2 ? spot(-22, y - 14, 8) : spot(15, y - 16, 8)),
    ),
  head: (face) =>
    path('M-26 -60v-26M26 -60v-26', { w: 13 }) +
    path('M-26 -60v-26M26 -60v-26', { ink: '#ffd27a', w: 5 }) +
    oval(-26, -90, 9, 9, { fill: '#a5642f', w: 4 }) +
    oval(26, -90, 9, 9, { fill: '#a5642f', w: 4 }) +
    path('M-40 -44Q-78 -62 -74 -34Q-60 -22 -40 -30ZM40 -44Q78 -62 74 -34Q60 -22 40 -30Z', {
      fill: '#f6bf62',
      w: 4.5,
    }) +
    path('M-46 -40Q-46 -72 0 -72T46 -40Q46 -8 38 6Q30 26 0 26T-38 6Q-46 -8 -46 -40Z', {
      fill: '#ffd27a',
    }) +
    path('M-37 -2Q0 -20 37 -2Q36 25 0 25T-37 -2Z', { fill: '#fbe3b4', w: 4 }) +
    oval(-13, 2, 3.4, 4, { fill: INK, w: 0 }) +
    oval(13, 2, 3.4, 4, { fill: INK, w: 0 }) +
    face,
  mouth: {
    calm: path('M-10 12q10 7 20 0', { w: 3.5 }),
    glad: path('M-13 10q13 14 26 0Z', { fill: '#a8332c', w: 3.5 }),
    cold: path('M-11 16q4 -6 7.5 -1t7.5 0t7 0', { w: 3.5 }),
    puzzled: path('M-7 14h14', { w: 3.5 }),
  },
}
const PINK = '#f7c6b8'
const ostrich: Animal = {
  name: 'ostrich',
  skin: PINK,
  body: () =>
    path('M-74 62Q-84 14 -52 2Q-44 -18 -20 -12Q0 -24 20 -12Q44 -18 52 2Q84 14 74 62Z', {
      fill: '#51465c',
    }) +
    path('M-48 26q9 10 18 0M-10 14q10 11 20 0M30 26q9 10 18 0M-26 44q9 9 18 0M8 44q9 9 18 0', {
      ink: '#7d7089',
      w: 4,
    }),
  neck: (tall) =>
    up(tall, 34, (y, i) =>
      path(
        `M${i % 2 ? '-18' : '6'} ${n(y)}q5 5 10 0M${i % 2 ? '10' : '-24'} ${n(y - 15)}q5 5 10 0`,
        {
          ink: '#d8917f',
          w: 4,
        },
      ),
    ),
  head: (face) =>
    path('M-4 -66Q-16 -88 -30 -86M0 -68Q0 -94 -6 -102M4 -66Q14 -90 28 -90', { w: 9 }) +
    path('M-4 -66Q-16 -88 -30 -86M0 -68Q0 -94 -6 -102M4 -66Q14 -90 28 -90', {
      ink: '#7d7089',
      w: 3.5,
    }) +
    path('M-48 -34Q-48 -72 0 -72T48 -34Q46 -4 30 6Q16 14 0 14T-30 6Q-46 -4 -48 -34Z', {
      fill: PINK,
    }) +
    path('M-36 -52l-10 -8M-28 -57l-6 -10M36 -52l10 -8M28 -57l6 -10', { w: 4 }) +
    face,
  mouth: {
    calm:
      path('M-32 -4Q0 -26 32 -4Q22 26 0 26T-32 -4Z', { fill: '#f4a63a', w: 4.5 }) +
      path('M-28 2Q0 18 28 2M-6 -9v2M6 -9v2', { w: 3.5 }),
    glad:
      path('M-30 2Q0 40 30 2Z', { fill: '#a8332c', w: 4.5 }) +
      path('M-34 -1Q0 -28 34 -1Q14 12 0 12T-34 -1Z', { fill: '#f4a63a', w: 4.5 }) +
      path('M-6 -8v2M6 -8v2', { w: 3.5 }),
    cold:
      path('M-32 -4Q0 -26 32 -4Q22 26 0 26T-32 -4Z', { fill: '#f4a63a', w: 4.5 }) +
      path('M-26 7q6 -7 13 0t13 0t13 0t12 -1M-6 -9v2M6 -9v2', { w: 3.5 }),
    puzzled:
      path('M-32 -4Q0 -26 32 -4Q22 26 0 26T-32 -4Z', { fill: '#f4a63a', w: 4.5 }) +
      path('M-24 7H24M-6 -9v2M6 -9v2', { w: 3.5 }),
  },
}
const WOOL = '#fdf3e2'
const llama: Animal = {
  name: 'llama',
  skin: WOOL,
  body: () =>
    path(
      'M-70 62Q-86 34 -66 18Q-70 -8 -44 -8Q-30 -22 0 -16Q30 -22 44 -8Q70 -8 66 18Q86 34 70 62Z',
      {
        fill: WOOL,
      },
    ) + path('M-44 30q10 9 20 0M-8 22q10 9 20 0M26 34q10 9 20 0', { ink: '#d9c3a2', w: 4.5 }),
  neck: (tall) =>
    up(tall, 32, (y, i) =>
      path(
        `M${i % 2 ? '-26' : '-14'} ${n(y)}q8 8 16 0M${i % 2 ? '6' : '14'} ${n(y - 12)}q7 7 14 0`,
        {
          ink: '#d9c3a2',
          w: 4.5,
        },
      ),
    ),
  head: (face) =>
    path('M-36 -56Q-52 -92 -38 -106Q-22 -96 -18 -64ZM36 -56Q52 -92 38 -106Q22 -96 18 -64Z', {
      fill: WOOL,
    }) +
    path('M-34 -72Q-40 -88 -36 -94M34 -72Q40 -88 36 -94', { ink: '#f0b3a4', w: 7 }) +
    path('M-42 -40Q-46 -70 0 -70T42 -40Q42 -4 36 8Q28 26 0 26T-36 8Q-42 -4 -42 -40Z', {
      fill: WOOL,
    }) +
    path(
      'M-34 -54Q-42 -76 -20 -76Q-10 -92 4 -82Q22 -90 26 -74Q42 -70 34 -54Q24 -46 14 -54Q0 -46 -12 -54Q-24 -46 -34 -54Z',
      {
        fill: '#e3c79c',
        w: 4.5,
      },
    ) +
    path('M-28 -2Q-28 -18 0 -18T28 -2Q28 25 0 25T-28 -2Z', { fill: '#efd9b6', w: 4 }) +
    path('M-9 -9L0 -2L9 -9Z', { fill: '#8a5a4a', w: 3 }) +
    face,
  mouth: {
    calm: path('M0 -1v6M-11 8q5.500 6 11 -2q5.500 8 11 2', { w: 3.5 }),
    glad: path('M0 -1v5M-12 6q12 17 24 0Z', { fill: '#a8332c', w: 3.5 }),
    cold: path('M0 -1v5M-11 12q4 -6 7.500 -1t7.500 0t7 0', { w: 3.5 }),
    puzzled: path('M0 -1v5M-7 9h14', { w: 3.5 }),
  },
}
const GREEN = '#8ed08f'
const snake: Animal = {
  name: 'snake',
  skin: GREEN,
  body: () =>
    oval(0, 44, 92, 26, { fill: '#7cc07f' }) +
    path('M-60 40q8 -10 18 0q-10 10 -18 0M42 40q8 -10 18 0q-10 10 -18 0', {
      fill: '#e8c94c',
      ink: '#4f8f52',
      w: 3,
    }) +
    path('M-70 34Q-74 4 -36 -6H36Q74 4 70 34Q40 52 0 52T-70 34Z', { fill: GREEN }),
  neck: (tall) =>
    up(tall, 38, (y) =>
      path(`M0 ${n(y)}l15 -14l-15 -14l-15 14Z`, { fill: '#e8c94c', ink: '#4f8f52', w: 3 }),
    ),
  head: (face) =>
    path('M-58 -30Q-60 -74 0 -74T58 -30Q56 -2 36 12Q20 26 0 26T-36 12Q-56 -2 -58 -30Z', {
      fill: GREEN,
    }) +
    path('M-14 -62l14 -8l14 8l-14 7Z', { fill: '#e8c94c', ink: '#4f8f52', w: 3 }) +
    oval(-7, -8, 2.8, 3.6, { fill: INK, w: 0 }) +
    oval(7, -8, 2.8, 3.6, { fill: INK, w: 0 }) +
    face,
  mouth: {
    calm:
      path('M0 12v14l-7 8M0 26l7 8', { ink: '#d9384a', w: 5 }) + path('M-26 3Q0 20 26 3', { w: 4 }),
    glad:
      path('M-26 0Q0 34 26 0Z', { fill: '#a8332c', w: 4 }) +
      path('M0 12v18l-7 8M0 30l7 8', { ink: '#ff8a8a', w: 5 }),
    cold: path('M-22 9q6 -8 11 0t11 0t11 0t11 0', { w: 4 }),
    puzzled: path('M-14 9h28', { w: 4 }),
  },
}
export const ANIMALS: readonly Animal[] = [GIRAFFE, ostrich, llama, snake]

/** The eyes: `look` is where they look, from -1 (its right, our left) to 1. */
function eyes(mood: Mood, look: number): string {
  const [y, gap] = [-37, 20]
  if (mood === 'glad')
    return [-1, 1]
      .map((s) => path(`M${n(s * gap - 8)} ${n(y + 4)}q8 -12 16 0`, { w: 4.5 }))
      .join('')
  const brow =
    mood === 'cold'
      ? 'M-31 -51l14 -6M31 -51l-14 -6'
      : mood === 'puzzled'
        ? 'M-29 -57q8 -6 16 -1M29 -53q-8 -4 -16 1'
        : ''
  return (
    [-1, 1]
      .map(
        (s) =>
          oval(s * gap, y, 9.5, mood === 'calm' ? 10.5 : 11.5, { fill: '#fff', w: 3.5 }) +
          oval(s * gap + look * 5, y + (mood === 'cold' ? 3 : 1), 4.2, 5.2, { fill: INK, w: 0 }),
      )
      .join('') + (brow ? path(brow, { w: 4 }) : '')
  )
}
/** The first turn past the chin is deep enough to go from there to over both eyes, however thin the others are (§3). */
export const BLIND = 80
/** How high a neck is that needs `need` turns `b` deep, to the middle of the chin; and where its head ends. */
export const tallOf = (need: number, b: number): number => need * b + 20
export const topOf = (need: number, b: number): number => tallOf(need, b) + 112
/** Where the top of a scarf of `on` turns is, on a neck that needs `need`. */
export const woundTo = (on: number, need: number, b: number): number =>
  on <= need ? on * b + 20 : (on - 1) * b + 3 + Math.max(BLIND, b)

/**
 * Somebody with a scarf on: a cloth for each turn from the shoulders up, of which `wound` have gone round. The turns past the
 * chin go over the face.
 */
export function customer(
  animal: Animal,
  {
    need,
    b,
    scarf = [],
    wound = 0,
    mood = 'calm',
    look = 0,
  }: {
    readonly need: number
    readonly b: number
    readonly scarf?: readonly Cloth[]
    readonly wound?: number
    readonly mood?: Mood
    readonly look?: number
  },
): string {
  const tall = tallOf(need, b)
  // Nothing of a face shows under a scarf that covers it.
  const face = wound > need ? '' : eyes(mood, look) + animal.mouth[mood]
  let under = ''
  let over = ''
  scarf.forEach((c, i) => {
    const k = Math.min(1, wound - i)
    if (k <= 0) return
    const past = i >= need
    const h = i === need ? Math.max(BLIND, b) : b
    const y = i > need ? woundTo(i, need, b) : i === need ? 3 + i * b : 20 + i * b
    // Each turn comes round wide and pulls in.
    const wide = (0.5 + 0.5 * k + Math.sin(k * Math.PI) * 0.35) * (past ? 1.3 : 1)
    const t = `<g transform="translate(0 ${n(-y)}) scale(${wide.toFixed(3)} 1)">${turn(c, 45, h)}</g>`
    if (past) over += t
    else under += t
  })
  return (
    animal.body() +
    path(`M-36 4V${n(-tall)}H36V4`, { fill: animal.skin }) +
    animal.neck(tall) +
    under +
    `<g transform="translate(0 ${n(-tall - 6)})">${animal.head(face)}</g>` +
    over
  )
}
