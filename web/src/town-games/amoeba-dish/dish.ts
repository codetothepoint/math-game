// The rules of the amoeba dish (specs/games/w09-growth.md GG-101 to GG-107).
/** How many amoebas a dish has room for. */
export const ROOM = 48
export const WANTED = [5, 44] as const
/** The fewest moves a card is worth writing for. */
export const LEAST = 4

export interface Dish {
  readonly want: number
  /** How many there were at the start and after every move since. */
  readonly past: readonly number[]
}
/** The card the owner's sketch began with. */
export const NEW: Dish = { want: 11, past: [1] }

export type Move = 'split' | 'lift'
/** How many a move leaves, or null where there is no room to split, or only one left to lift. */
export const after = (n: number, move: Move): number | null =>
  move === 'split' ? (n * 2 <= ROOM ? n * 2 : null) : n > 1 ? n - 1 : null

/** The fewest moves from 1 to every number a dish can hold. */
export const BEST: readonly number[] = (() => {
  const best: number[] = []
  best[1] = 0
  const line = [1]
  for (const n of line)
    for (const move of ['split', 'lift'] as const) {
      const m = after(n, move)
      if (m === null || best[m] !== undefined) continue
      best[m] = (best[n] ?? 0) + 1
      line.push(m)
    }
  return best
})()
export const CARDS = Array.from(
  { length: WANTED[1] - WANTED[0] + 1 },
  (_, i) => WANTED[0] + i,
).filter((n) => (BEST[n] ?? 0) >= LEAST)

export const count = (d: Dish): number => d.past[d.past.length - 1] ?? 1
export const made = (d: Dish): boolean => count(d) === d.want
/** It was made, and no way there is shorter. */
export const shortest = (d: Dish): boolean =>
  made(d) && d.past[0] === 1 && d.past.length - 1 === BEST[d.want]
/** The dish after a move, or null where the move can't be made. */
export function move(d: Dish, how: Move): Dish | null {
  const n = after(count(d), how)
  return n === null ? null : { ...d, past: [...d.past, n] }
}
export const undo = (d: Dish): Dish => (d.past.length > 1 ? { ...d, past: d.past.slice(0, -1) } : d)
export const again = (d: Dish): Dish => ({ ...d, past: [1] })
export function next(random: () => number, not: number): Dish {
  const some = CARDS.filter((n) => n !== not)
  return { want: some[Math.floor(random() * some.length)] ?? NEW.want, past: [1] }
}

/** What is kept: the number wanted, then every move since one, as s and l. The oldest go where there are very many. */
const MOST = 400
export const write = ({ want, past }: Dish): string => {
  const kept = past.slice(-MOST - 1)
  return `${String(want)}:${String(kept[0] ?? 1)}:${kept
    .slice(1)
    .map((n, i) => (n > (kept[i] ?? 0) ? 's' : 'l'))
    .join('')}`
}
export function read(text: string): Dish | null {
  const m = /^(\d{1,2}):(\d{1,2}):([sl]*)$/.exec(text)
  if (!m) return null
  const [want, first] = [Number(m[1]), Number(m[2])]
  if (!CARDS.includes(want) || first < 1 || first > ROOM) return null
  let dish: Dish = { want, past: [first] }
  for (const c of m[3] ?? '') {
    const to = move(dish, c === 's' ? 'split' : 'lift')
    if (!to) return null
    dish = to
  }
  return dish
}
