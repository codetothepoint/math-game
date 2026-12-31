// specs/stalls/w04-paddock-builder.md §3 and §4: who is waiting, how much fence there is, and what comes of the paddock a player makes.
// Everything is a whole number of yards or of squares.
import type { Level } from '../shop/climb.ts'
import type { Rounds } from '../shop/state.ts'

export type Beast = 'goose' | 'pig' | 'goat' | 'sheep' | 'cow' | 'pony'
/** PB-15: how many squares of grass each kind needs. */
export const NEEDS: Readonly<Record<Beast, number>> = {
  goose: 2,
  pig: 3,
  goat: 4,
  sheep: 5,
  cow: 6,
  pony: 8,
}
export const BEASTS = Object.keys(NEEDS) as readonly Beast[]
export interface Herd {
  readonly who: Beast
  readonly n: number
}
export const needs = (h: Herd): number => h.n * NEEDS[h.who]

/** Where a paddock is made by its corner (levels 1 to 3), the same with a fence down its middle (5), or by its far side (4). */
export type Job = 'plain' | 'wall' | 'two' | 'sized'
export interface Pen {
  readonly id: string
  readonly job: Job
  readonly level: Level
  /** Yards on the roll. At level 4 it is the roll that is right. */
  readonly roll: number
  readonly herds: readonly Herd[]
  /** Level 4: the square yards wanted, the side that is there, the other one, and the rolls on the shelf. */
  readonly area: number
  readonly side: number
  readonly other: number
  readonly rolls: readonly number[]
}
/** PB-15: the most squares along and down. */
export const FIELD = { w: 12, h: 7 } as const
/** PB-19: the rule's end. */
export const RULE = 20

/** What a player has made: how wide and deep the paddock is, where its middle fence is, and at level 4 the far side and the roll. */
export interface Work {
  readonly w: number
  readonly h: number
  readonly mid: number
  readonly far: number
  readonly pick: number | null
}
export const START: Work = Object.freeze({ w: 2, h: 2, mid: 0, far: 0, pick: null })
/** PB-01, PB-20: a paddock for two starts twice as wide, so that each has a square to stand on. */
export const startOf = (p: Pen): Work =>
  p.job === 'two' ? { ...START, w: 4, mid: 2 } : p.job === 'sized' ? { ...START, far: NEAR } : START
/** PB-19: where the far side stands before it is pulled. */
export const NEAR = 2

/** Yards of fence it takes. */
export const cost = (job: Job, w: number, h: number): number =>
  job === 'wall' ? w + 2 * h : job === 'two' ? 2 * (w + h) + h : 2 * (w + h)
export const fits = (w: number, h: number): boolean =>
  w >= 1 && h >= 1 && w <= FIELD.w && h <= FIELD.h
/** PB-03. */
export const allowed = (p: Pen, w: number, h: number): boolean =>
  fits(w, h) && (p.job !== 'two' || w >= 2) && cost(p.job, w, h) <= p.roll
/** PB-03: the corner the fence allows that is nearest to where the player pulls. */
export function nearest(p: Pen, x: number, y: number): readonly [w: number, h: number] {
  let best: readonly [number, number] = [p.job === 'two' ? 2 : 1, 1]
  let least = Infinity
  for (let w = 1; w <= FIELD.w; w++)
    for (let h = 1; h <= FIELD.h; h++) {
      const far = Math.hypot(w - x, h - y)
      if (far < least - 1e-9 && allowed(p, w, h)) [best, least] = [[w, h], far]
    }
  return best
}

/** Yards still on the roll. */
export const left = (p: Pen, w: Work): number => p.roll - cost(p.job, w.w, w.h)
/** PB-05, PB-19: whether there is something to try. */
export const complete = (p: Pen, w: Work): boolean => {
  const s = startOf(p)
  return p.job === 'sized'
    ? w.far !== s.far && w.pick !== null
    : w.w !== s.w || w.h !== s.h || w.mid !== s.mid
}
export const areaOf = (w: Work): number => w.w * w.h
/** The squares each kind has: one number, or two for a paddock with a fence down its middle. */
export const shares = (p: Pen, w: Work): readonly number[] =>
  p.job === 'two' ? [w.mid * w.h, (w.w - w.mid) * w.h] : [w.w * w.h]
/** How many of each kind have a patch. */
export const fed = (p: Pen, w: Work): readonly number[] =>
  shares(p, w).map((s, i) => {
    const h = p.herds[i]
    return h ? Math.min(h.n, Math.floor(s / NEEDS[h.who])) : 0
  })

export type Kind =
  | 'right'
  /** Levels 1 to 3: all of them, some, or just one, without enough grass. */
  | 'none'
  | 'some'
  | 'one'
  /** Level 5: whose side is too small. */
  | 'first'
  | 'second'
  | 'both'
  /** Level 4: the paddock's size, and then the fence. */
  | 'small'
  | 'big'
  | 'short'
  | 'over'
export interface End {
  readonly kind: Kind
  readonly right: boolean
  /** PB-19: each part by itself. */
  readonly sized: boolean
  readonly closed: boolean
}
/** Yards round the paddock of level 4, as the player has made it. */
export const round = (p: Pen, w: Work): number => 2 * (p.side + w.far)
export const rollOf = (p: Pen, w: Work): number => (w.pick === null ? 0 : (p.rolls[w.pick] ?? 0))
export function judge(p: Pen, w: Work): End {
  if (p.job === 'sized') {
    const [area, roll, way] = [p.side * w.far, rollOf(p, w), round(p, w)]
    const [sized, closed] = [area === p.area, roll === way]
    const kind = !sized
      ? area < p.area
        ? 'small'
        : 'big'
      : closed
        ? 'right'
        : roll < way
          ? 'short'
          : 'over'
    return { kind, right: sized && closed, sized, closed }
  }
  const out = p.herds.map((h, i) => h.n - (fed(p, w)[i] ?? 0))
  const [a = 0, b = 0] = out
  const kind: Kind =
    a + b === 0
      ? 'right'
      : p.job === 'two'
        ? a > 0 && b > 0
          ? 'both'
          : a > 0
            ? 'first'
            : 'second'
        : a === p.herds[0]?.n
          ? 'none'
          : a === 1
            ? 'one'
            : 'some'
  return { kind, right: kind === 'right', sized: kind === 'right', closed: true }
}

// ── the rounds ──
type Shape = readonly [w: number, h: number]
const SHAPES: readonly Shape[] = Array.from({ length: FIELD.w }, (_, i) => i + 1).flatMap((w) =>
  Array.from({ length: FIELD.h }, (_, j): Shape => [w, j + 1]),
)
/** Every shape of levels 1 to 3 that is right. Where there is no wall, a shape and the same one turned are one. */
export function rightShapes(p: Pick<Pen, 'job' | 'roll' | 'herds'>): Shape[] {
  const want = p.herds.reduce((s, h) => s + needs(h), 0)
  return SHAPES.filter(
    ([w, h]) =>
      cost(p.job, w, h) <= p.roll && w * h >= want && (p.job === 'wall' || w >= h || !fits(h, w)),
  )
}
/** Level 5: every width, depth and place for the middle fence that is right. */
export function rightHalves(
  p: Pick<Pen, 'roll' | 'herds'>,
): (readonly [w: number, h: number, mid: number])[] {
  const [a = 0, b = 0] = p.herds.map(needs)
  return SHAPES.filter(([w, h]) => w > 1 && cost('two', w, h) <= p.roll).flatMap(([w, h]) =>
    Array.from({ length: w - 1 }, (_, i) => [w, h, i + 1] as const).filter(
      ([, , m]) => m * h >= a && (w - m) * h >= b,
    ),
  )
}
/** PB-20: how many depths can be right, how many ways there are in all, and whether halves of one size will do. */
export function ways(p: Pick<Pen, 'roll' | 'herds'>): {
  readonly depths: number
  readonly all: number
  readonly even: boolean
} {
  const [a = 0, b = 0] = p.herds.map(needs)
  let [depths, all, even] = [0, 0, false]
  for (let h = 1; h <= FIELD.h; h++) {
    const [left, right] = [Math.ceil(a / h), Math.ceil(b / h)]
    const most = Math.min(FIELD.w, Math.floor((p.roll - 3 * h) / 2))
    const spare = most - left - right
    if (spare < 0) continue
    depths++
    all += ((spare + 1) * (spare + 2)) / 2
    even ||= Math.max(left, right) * 2 <= most
  }
  return { depths, all, even }
}

/** PB-15, PB-26. */
const MOST = 14
const LESSON = { yards: 10, squares: 6 }
const NOTHING = { area: 0, side: 0, other: 0, rolls: [] } as const
const herd = (text: string): Herd => {
  const [n = '', who = ''] = text.split(' ')
  return { n: Number(n), who: who as Beast }
}
/** "20: 6 goat", and at level 5 "32: 4 goat, 4 sheep". */
function pen(level: Level, job: Job, id: string): Pen {
  const [roll = '', list = ''] = id.split(': ')
  const p: Pen = Object.freeze({
    ...NOTHING,
    id,
    job,
    level,
    roll: Number(roll),
    herds: list.split(', ').map(herd),
  })
  return p
}
/** Every herd of three animals or more that needs so many squares at the least, and no more than so many. */
const herdsOf = (lo: number, hi: number): Herd[] =>
  BEASTS.flatMap((who) =>
    Array.from({ length: MOST - 2 }, (_, i) => ({ who, n: i + 3 })).filter((h) => {
      const k = needs(h)
      return k >= lo && k <= hi && k !== LESSON.squares
    }),
  )
const name = (roll: number, ...all: readonly Herd[]): string =>
  `${String(roll)}: ${all.map((h) => `${String(h.n)} ${h.who}`).join(', ')}`

const even = (lo: number, hi: number): number[] =>
  Array.from({ length: (hi - lo) / 2 + 1 }, (_, i) => lo + i * 2)

/** PB-16. */
function level1(): string[] {
  return even(14, 28).flatMap((roll) =>
    herdsOf(8, 49)
      .filter((h) => {
        const right = rightShapes({ job: 'plain', roll, herds: [h] })
        // No more than three: a round that nearly anything does asks for nothing.
        return right.length >= 2 && right.length <= 3
      })
      .map((h) => name(roll, h)),
  )
}
/** PB-17: of those whose sides are one apart only as many as there are squares, or one more. */
const LEVEL_2 = [
  ...['16: 8 goose', '16: 4 goat', '20: 5 sheep', '24: 12 pig', '24: 9 goat', '24: 6 cow'],
  ...[
    '14: 4 pig',
    '18: 5 goat',
    '22: 10 pig',
    '22: 6 sheep',
    '26: 7 cow',
    '30: 14 goat',
    '30: 7 pony',
  ],
]
/** PB-18. */
function level3(): string[] {
  return even(12, 26).flatMap((roll) =>
    herdsOf(8, 84)
      .filter((h) => {
        const right = rightShapes({ job: 'wall', roll, herds: [h] })
        return right.length >= 1 && right.length <= 2 && right.every(([w, d]) => w !== d)
      })
      .map((h) => name(roll, h)),
  )
}
/** PB-19: "8 x 12: 40, 20, 96", the rolls as they stand on the shelf. */
function sized(id: string): Pen {
  const [sides = '', list = ''] = id.split(': ')
  const [side = 0, other = 0] = sides.split(' x ').map(Number)
  const who = BEASTS[(side * 5 + other) % BEASTS.length] ?? 'goat'
  const area = side * other
  const p: Pen = Object.freeze({
    id,
    job: 'sized',
    level: 4,
    roll: 2 * (side + other),
    // No more than the right paddock has grass for.
    herds: [{ who, n: Math.min(3 + ((side + other) % 3), Math.floor(area / NEEDS[who])) }],
    area,
    side,
    other,
    rolls: list.split(', ').map(Number),
  })
  return p
}
/** Where the right roll and the two wrong ones stand on the shelf. */
const ORDERS = [
  [0, 1, 2],
  [1, 0, 2],
  [1, 2, 0],
  [2, 0, 1],
  [0, 2, 1],
  [2, 1, 0],
] as const
function level4(): string[] {
  const all: string[] = []
  for (let a = 4; a <= 12; a++)
    for (let b = 5; b <= RULE; b++) {
      if (a === b || a * b > 240) continue
      const right = 2 * (a + b)
      const can = (...by: readonly number[]): number[] => by.filter((n) => n !== LESSON.yards)
      // Too short: two sides and one, or half the way round. Too long: the sides multiplied, or the way round counted twice.
      const three = [a + 2 * b, 2 * a + b]
      const short = can(a + b, ...(b % 2 ? three : three.toReversed()))
      const long = can(...new Set([a * b, 2 * right]))
      // By turns the right one is the shortest, the middle one and the longest, and in each place on the shelf.
      const turn = all.length
      const wrong = [long, [short[turn % 2], long[turn % 4 < 2 ? 0 : 1] ?? long[0]], short][
        turn % 3
      ]
      const [one, other] = wrong ?? []
      if (one === undefined || other === undefined) continue
      const rolls = [right, one, other]
      const order = ORDERS[Math.floor(turn / 3) % ORDERS.length] ?? ORDERS[0]
      all.push(`${String(a)} x ${String(b)}: ${order.map((i) => String(rolls[i])).join(', ')}`)
    }
  return all
}
/** PB-20. */
function level5(): string[] {
  const kinds = BEASTS.flatMap((a) => BEASTS.map((b) => [a, b] as const)).filter(
    ([a, b]) => a !== b,
  )
  const uneven: string[] = []
  const halves: string[] = []
  for (const roll of even(24, 42))
    for (const [a, b] of kinds)
      for (let n = 2; n <= 9; n++)
        for (let m = 2; m <= 9 && n + m <= MOST; m++) {
          const herds = [
            { who: a, n },
            { who: b, n: m },
          ] as const
          const want = herds.map(needs)
          if (want.includes(LESSON.squares)) continue
          const { depths, all, even: half } = ways({ roll, herds })
          if (depths < 1 || depths > 3 || all > 6) continue
          // With room to spare for a whole kind it would ask for nothing.
          ;(half ? halves : uneven).push(name(roll, ...herds))
        }
  const some = (all: readonly string[], many: number): string[] =>
    all.filter((_, i) => i % Math.ceil(all.length / many) === 0)
  return [...some(uneven, 90), ...some(halves, 28)]
}

const FIXED: Readonly<Record<Level, string>> = {
  1: '20: 6 goat',
  2: '24: 9 goat',
  3: '16: 8 goat',
  4: '8 x 12: 20, 96, 40',
  5: '32: 4 goat, 4 sheep',
}
function rounds(level: Level): readonly Pen[] {
  const with1 = (ids: readonly string[]): string[] => [...new Set([FIXED[level], ...ids])]
  if (level === 1) return with1(level1()).map((id) => pen(1, 'plain', id))
  if (level === 2) return with1(LEVEL_2).map((id) => pen(2, 'plain', id))
  if (level === 3) return with1(level3()).map((id) => pen(3, 'wall', id))
  if (level === 4)
    return with1(level4().filter((id) => !id.startsWith('8 x 12:'))).map((id) => sized(id))
  return with1(level5()).map((id) => pen(5, 'two', id))
}
const pools = new Map<Level, readonly Pen[]>()
export const ROUNDS: Rounds<Pen> = {
  fixed: FIXED,
  pool(level) {
    const kept = pools.get(level) ?? rounds(level)
    pools.set(level, kept)
    return kept
  },
}
/** The first round of all. */
export const FIRST: Pen = pen(1, 'plain', FIXED[1])
