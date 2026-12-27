// specs/stalls/w04-harbor-board.md §4: which ships stand in the line, which digits are in the cans, and what comes of a number once
// it is painted. All of it is whole numbers.
import { pick, seededRandom } from '../shared/random.ts'
import type { Level } from '../shop/climb.ts'
import { shuffled } from '../shop/say.ts'
import type { Rounds } from '../shop/state.ts'

/** A ship in the line, from the way out: one with its number, or a new one with empty squares after what is painted already. */
export type Ship =
  | { readonly kind: 'given'; readonly n: number; readonly inWords: boolean }
  | { readonly kind: 'new'; readonly start: string; readonly blanks: number }
export interface Line {
  /** The line, a slash, and the cans: `3150 4318 ???? 4902/0247`. A `w` means that a number is on its flag in words. */
  readonly id: string
  readonly ships: readonly Ship[]
  readonly cans: readonly number[]
}

function line(id: string): Line {
  const [row = '', cans = ''] = id.split('/')
  const ships = row.split(' ').map((s): Ship => {
    const blanks = s.split('?').length - 1
    return Object.freeze(
      blanks > 0
        ? { kind: 'new', start: s.slice(0, -blanks), blanks }
        : { kind: 'given', n: parseInt(s, 10), inWords: s.endsWith('w') },
    )
  })
  return Object.freeze({
    id,
    ships: Object.freeze(ships),
    cans: Object.freeze([...cans].map(Number)),
  })
}

/** HB-02: how many squares there are to paint, over all the new ships. */
export const squares = (l: Line): number =>
  l.ships.reduce((sum, s) => sum + (s.kind === 'new' ? s.blanks : 0), 0)

/** What every ship says once the squares are painted with these digits, from the left (HB-04: 0,472 is 472). */
export function numbers(l: Line, digits: readonly number[]): number[] {
  let at = 0
  return l.ships.map((s) => {
    if (s.kind === 'given') return s.n
    const own = digits.slice(at, at + s.blanks).join('')
    at += s.blanks
    return Number(s.start + own)
  })
}

export interface Calls {
  /** The ships that get out in their turn, from the first called. */
  readonly out: readonly number[]
  /** The first one called too early: it bumps the one in front of it, and a new ship ends on the sand (HB §3). */
  readonly miss: {
    readonly called: number
    readonly bumped: number
    readonly aground: number
  } | null
}
/** HB §3: the numbers are called from the smallest, and a ship can only leave from the front of the line. */
export function call(l: Line, all: readonly number[]): Calls {
  const order = all.map((_, i) => i).sort((a, b) => (all[a] ?? 0) - (all[b] ?? 0) || a - b)
  const early = order.findIndex((ship, turn) => ship !== turn)
  if (early < 0) return { out: order, miss: null }
  const called = order[early] ?? 0
  // Everything still in front of the smallest that is left is bigger than it, so the next one is too.
  const bumped = called - 1
  return {
    out: order.slice(0, early),
    miss: { called, bumped, aground: l.ships[called]?.kind === 'new' ? called : bumped },
  }
}
export type Result = 'right' | 'big' | 'small'
export const result = ({ miss }: Calls): Result =>
  miss === null ? 'right' : miss.aground === miss.called ? 'small' : 'big'

/** Every different way to use all the cans. */
export function orders(cans: readonly number[]): number[][] {
  if (cans.length === 0) return [[]]
  return [...new Set(cans)].flatMap((d) => {
    const at = cans.indexOf(d)
    return orders([...cans.slice(0, at), ...cans.slice(at + 1)]).map((rest) => [d, ...rest])
  })
}
/** The first order of the cans that fits, for the hand that shows the first move. */
export const answer = (l: Line): number[] =>
  orders(l.cans).find((o) => call(l, numbers(l, o)).miss === null) ?? []

/** HB-23: what the lessons talk about, which no ship can be called. */
const LESSON = new Set([4635, 4652, 4006, 999, 1000])

/** HB-15: what every line has to be. */
export function fits(level: Level, l: Line): boolean {
  const given = l.ships.flatMap((s) => (s.kind === 'given' ? [s.n] : []))
  if (given.some((n, i) => n <= (given[i - 1] ?? 0) || LESSON.has(n))) return false
  const count = { right: 0, big: 0, small: 0 }
  const taken = new Set(given)
  for (const o of orders(l.cans)) {
    const all = numbers(l, o)
    if (
      l.ships.some(
        (s, i) => s.kind === 'new' && (taken.has(all[i] ?? 0) || LESSON.has(all[i] ?? 0)),
      )
    )
      return false
    const r = result(call(l, all))
    // A number that fits is a number nobody would write with a zero in front.
    if (r === 'right' && l.ships.some((s) => s.kind === 'new' && !s.start && o[0] === 0))
      return false
    count[r] += 1
  }
  const ways = count.right + count.big + count.small
  // Painting without looking has to miss more often than not.
  if (count.right === 0 || count.right * 3 > ways) return false
  // Two new ships can never be called the same.
  if (level === 5 && new Set(l.cans).size !== l.cans.length) return false
  // Two at once are harder to place, so there is always more than a handful of ways.
  return level === 5 ? count.right >= 12 : count.big > 0 && count.small > 0
}

type Draw = (from: number, to: number) => number
/** A line a level might have. Most don't keep the rules, and are drawn again. */
function some(level: Level, draw: Draw, random: () => number): string {
  const cans = (n: number, always: readonly number[] = []): number[] => {
    const rest = shuffled(
      Array.from({ length: 10 }, (_, d) => d).filter((d) => !always.includes(d)),
      random,
    )
    return [...always, ...rest].slice(0, n)
  }
  const say = (ships: readonly (number | string)[], digits: readonly number[]): string =>
    `${ships.join(' ')}/${digits.toSorted((a, b) => a - b).join('')}`
  if (level === 1) {
    const digits = cans(4)
      .filter((d) => d > 0)
      .slice(0, 3)
    const [low, high] = [draw(110, 799), draw(300, 989)]
    // The hundreds alone decide.
    return digits.includes(Math.floor(low / 100)) || digits.includes(Math.floor(high / 100))
      ? ''
      : say([low, '???', high], digits)
  }
  if (level === 2) {
    const t = draw(1, 9)
    const digits = cans(4, [t])
    const [low, high] = [t * 1000 + draw(101, 899), t * 1000 + draw(201, 989)]
    const next = (n: number): number => Math.floor(n / 100) % 10
    if (digits.includes(next(low)) || digits.includes(next(high))) return ''
    const first = random() < 0.5
    const other = first ? low - draw(150, 1600) : high + draw(150, 1600)
    if (other < 1001 || other > 9899) return ''
    return say(first ? [other, low, '????', high] : [low, '????', high, other], digits)
  }
  if (level === 3) {
    const t = draw(1, 4)
    const digits = [0, t, draw(1, 9), draw(1, 9)]
    // More than anything that starts with a zero, though its own first digit is more than the next one's.
    const low = draw(Math.max(500, t * 100 + 100), 999)
    const high = t * 1000 + draw(120, 890)
    const other = random() < 0.5 ? low - draw(9, 90) : high + draw(9, 90)
    return say(other < low ? [other, low, '????', high] : [low, '????', high, other], digits)
  }
  if (level === 4) {
    const t = draw(2, 9)
    const digits = cans(4, [0, t])
    // Numbers that are easy to write down wrongly, because a place in them is empty.
    const low =
      t * 1000 + pick(random, [draw(1, 9) * 10, draw(1, 9), draw(11, 99), draw(1, 4) * 100])
    const high =
      t * 1000 + pick(random, [draw(3, 9) * 100, draw(3, 9) * 100 + draw(1, 9), draw(2, 9) * 110])
    const first = random() < 0.4
    const other = first ? low - draw(150, 1400) : high + draw(150, 1400)
    if (other > 9899) return ''
    return say(
      first
        ? [other, `${String(low)}w`, '????', `${String(high)}w`]
        : [`${String(low)}w`, '????', `${String(high)}w`, other],
      digits,
    )
  }
  const start = String(random() < 0.6 ? draw(12, 98) : draw(120, 980))
  const at = (n: number): string => start + String(n)
  return say([at(draw(105, 450)), `${start}???`, `${start}???`, at(draw(550, 985))], cans(6))
}

/** How many lines a level has. */
const LINES = 120
const FIRST: Readonly<Record<Level, string>> = {
  1: '415 ??? 760/258',
  2: '3150 4318 ???? 4902/0247',
  3: '987 ???? 1204 1240/0119',
  4: '6050w ???? 6500w 7210/0167',
  5: '52180 52??? 52??? 52900/023568',
}
const pools = new Map<Level, readonly Line[]>()
export const ROUNDS: Rounds<Line> = {
  fixed: FIRST,
  pool(level) {
    let kept = pools.get(level)
    if (!kept) {
      const random = seededRandom(level * 7)
      const draw: Draw = (from, to) => from + Math.floor(random() * (to - from + 1))
      const all = new Map([[FIRST[level], line(FIRST[level])]])
      while (all.size < LINES) {
        const id = some(level, draw, random)
        const l = id && !all.has(id) ? line(id) : null
        if (l && fits(level, l)) all.set(id, l)
      }
      kept = [...all.values()]
      pools.set(level, kept)
    }
    return kept
  },
}
