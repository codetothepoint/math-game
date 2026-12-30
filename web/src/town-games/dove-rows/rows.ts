// The rules of the dove rows (specs/games/w04-cogsworth.md CG-301 to CG-306).
export interface House {
  readonly rows: number
  readonly cols: number
  /** The holes that an owl sleeps in, counted along the rows from the first one. */
  readonly owls: readonly number[]
  /** How many doves there are in each flock. */
  readonly flocks: readonly number[]
}
/** The first hole a flock sleeps in, counted as the owls' are; null while it waits outside. */
export type Place = number | null
export interface Evening {
  /** The first is 0. */
  readonly evening: number
  readonly house: House
  readonly at: readonly Place[]
}

/** The first three evenings are the same for everybody. */
export const SET: readonly House[] = [
  { rows: 2, cols: 8, owls: [], flocks: [5, 4, 4, 3] },
  { rows: 3, cols: 9, owls: [], flocks: [5, 4, 6, 3, 2, 3, 4] },
  { rows: 3, cols: 10, owls: [14], flocks: [6, 4, 2, 2, 3, 2, 5, 5] },
]
/** What the others are like. */
export const LATER = { rows: 4, cols: 10, owls: 3, flocks: [8, 10], doves: [2, 6] } as const

export const holes = (h: House): number => h.rows * h.cols - h.owls.length
/** The stretches of holes with no owl in them, each in one row: the first hole of each, and how many. */
export function stretches({ rows, cols, owls }: House): { from: number; many: number }[] {
  const all: { from: number; many: number }[] = []
  for (let r = 0; r < rows; r++) {
    let many = 0
    for (let c = 0; c <= cols; c++) {
      const hole = r * cols + c
      if (c < cols && !owls.includes(hole)) many++
      else {
        if (many) all.push({ from: hole - many, many })
        many = 0
      }
    }
  }
  return all
}
/** Whether it comes out with the biggest flocks first, each wherever it first fits: then there is nothing to find out (CG-304). */
export function comesOutBiggestFirst(h: House): boolean {
  const room = stretches(h).map((s) => s.many)
  return h.flocks
    .toSorted((a, b) => b - a)
    .every((size) => {
      const i = room.findIndex((many) => many >= size)
      if (i < 0) return false
      room[i] = (room[i] ?? 0) - size
      return true
    })
}

/** Whether there is a way in for all of them: every stretch of holes filled by whole flocks, with none left over. */
export function comesOut(h: House): boolean {
  const room = stretches(h).map((s) => s.many)
  /** How many flocks there are of each size. */
  const many = new Map<number, number>()
  for (const f of h.flocks) many.set(f, (many.get(f) ?? 0) + 1)
  /** What has been tried from here in vain: the flocks left settle all that matters of how it came to this. */
  const vain = new Set<string>()
  const fill = (i: number, left: number): boolean => {
    if (!left)
      return i + 1 < room.length
        ? fill(i + 1, room[i + 1] ?? 0)
        : [...many.values()].every((k) => !k)
    const key = `${String(i)},${String(left)},${[...many.values()].join()}`
    if (vain.has(key)) return false
    for (const [size, k] of many) {
      if (!k || size > left) continue
      many.set(size, k - 1)
      const out = fill(i, left - size)
      many.set(size, k)
      if (out) return true
    }
    vain.add(key)
    return false
  }
  return fill(0, room[0] ?? 0)
}

const shuffled = <T>(random: () => number, list: readonly T[]): T[] =>
  list
    .map((it) => ({ it, by: random() }))
    .sort((a, b) => a.by - b.by)
    .map(({ it }) => it)
/** A new house for one of the later evenings. Its rows are cut up into flocks, so it always comes out (CG-305). */
export function make(random: () => number): House {
  const { rows, cols } = LATER
  const [least, most] = LATER.doves
  for (;;) {
    const owls = shuffled(random, [...Array(rows * cols).keys()])
      .slice(0, LATER.owls)
      .sort((a, b) => a - b)
    const flocks: number[] = []
    for (const { many } of stretches({ rows, cols, owls, flocks }))
      for (let left = many; left > 0;) {
        // never so many that a single dove would be left
        const sizes = [...Array(most + 1).keys()].filter((k) => k >= least && (k === left || k <= left - least)) // prettier-ignore
        const size = sizes[Math.floor(random() * sizes.length)] ?? left
        flocks.push(size)
        left -= size
      }
    const house = { rows, cols, owls, flocks: shuffled(random, flocks) }
    if (
      flocks.length >= LATER.flocks[0] &&
      flocks.length <= LATER.flocks[1] &&
      !flocks.includes(1) &&
      !comesOutBiggestFirst(house)
    )
      return house
  }
}
export const start = (evening: number, house: House): Evening => ({
  evening,
  house,
  at: house.flocks.map(() => null),
})
export const NEW = start(0, SET[0] as House)
export function next(random: () => number, { evening }: Evening): Evening {
  // far on they are all alike, so the count needn't run away
  const to = Math.min(99, evening + 1)
  return start(to, SET[to] ?? make(random))
}

/** Whether a flock can sleep from this hole on: side by side in one row, over no owl and over no other flock (CG-301). */
export function fits({ house, at }: Evening, flock: number, from: number): boolean {
  const { rows, cols, owls, flocks } = house
  const size = flocks[flock] ?? 0
  if (from < 0 || from >= rows * cols || (from % cols) + size > cols) return false
  const apart = (a: number, many: number): boolean => a + many <= from || a >= from + size
  return (
    owls.every((o) => apart(o, 1)) &&
    at.every((a, i) => i === flock || a === null || apart(a, flocks[i] ?? 0))
  )
}
export const put = (e: Evening, flock: number, to: Place): Evening =>
  to !== null && !fits(e, flock, to) ? e : { ...e, at: e.at.map((a, i) => (i === flock ? to : a)) }
export const isFull = (e: Evening): boolean => e.at.every((a) => a !== null)
/** Which flock sleeps in a hole. */
export const sleeper = ({ house, at }: Evening, hole: number): number =>
  at.findIndex((a, i) => a !== null && hole >= a && hole < a + (house.flocks[i] ?? 0))
/** Every hole that has the wall, an owl or another flock to its left, and how many are free from there on: where a flock could go first. */
export function gaps(e: Evening): { from: number; many: number }[] {
  const { rows, cols, owls } = e.house
  const taken = Array.from({ length: rows * cols }, (_, i) => i).filter((i) => sleeper(e, i) >= 0)
  return stretches({ ...e.house, owls: [...owls, ...taken] })
}

/** The evening, the rows and columns, the owls, the flocks, and where each is. */
export const write = ({ evening, house, at }: Evening): string =>
  [
    evening,
    `${String(house.rows)}x${String(house.cols)}`,
    house.owls.join('.'),
    house.flocks.join(''),
    at.map((a) => a ?? '-').join('.'),
  ].join(':')
export function read(text: string): Evening | null {
  const m = /^(\d{1,2}):(\d)x(\d{1,2}):([\d.]*):([2-6]+):([\d.-]+)$/.exec(text)
  if (!m) return null
  const [, evening = '', rows = '', cols = '', owls = '', flocks = '', at = ''] = m
  const house: House = {
    rows: Number(rows),
    cols: Number(cols),
    owls: owls ? owls.split('.').map(Number) : [],
    flocks: [...flocks].map(Number),
  }
  const set = SET[Number(evening)]
  const like = set ?? LATER
  const right =
    house.rows === like.rows &&
    house.cols === like.cols &&
    house.flocks.reduce((a, b) => a + b, 0) === holes(house) &&
    (set
      ? house.owls.join() === set.owls.join() && house.flocks.join() === set.flocks.join()
      : house.owls.length === LATER.owls &&
        house.owls.every((o, i) => o < like.rows * like.cols && o > (house.owls[i - 1] ?? -1)) &&
        house.flocks.length >= LATER.flocks[0] &&
        house.flocks.length <= LATER.flocks[1] &&
        comesOut(house))
  const where = at.split('.').map((a) => (a === '-' ? null : Number(a)))
  if (!right || where.length !== house.flocks.length) return null
  let e = start(Number(evening), house)
  for (const [i, a] of where.entries()) {
    if (a !== null && !fits(e, i, a)) return null
    e = put(e, i, a)
  }
  return write(e) === text ? e : null
}
