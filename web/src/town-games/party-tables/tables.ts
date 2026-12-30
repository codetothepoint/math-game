// The rules of the party tables (specs/games/w04-cogsworth.md CG-801 to CG-805).
export type Cell = readonly [x: number, y: number]
/** The lawn has another shape where the window is tall. */
export type Lawn = 'wide' | 'tall'
export const LAWNS = { wide: { cols: 8, rows: 4 }, tall: { cols: 5, rows: 6 } } as const
/** How many tables, and how many guests. */
export const PARTIES: readonly (readonly [tables: number, guests: number])[] = [
  [2, 6],
  [4, 8],
  [4, 10],
  [6, 10],
  [5, 10],
  [7, 12],
  [6, 12],
  [9, 12],
  [8, 14],
  [8, 12],
]
/** Where the tables stand when a party comes: spread out. */
const SPREAD: Readonly<Record<Lawn, readonly Cell[]>> = {
  wide: [[1, 1], [5, 2], [3, 3], [7, 0], [3, 0], [7, 3], [1, 3], [5, 0], [0, 0]], // prettier-ignore
  tall: [[0, 0], [2, 2], [4, 0], [0, 4], [4, 4], [2, 4], [0, 2], [4, 2], [2, 0]], // prettier-ignore
}

export interface Party {
  readonly party: number
  readonly lawn: Lawn
  readonly tables: readonly Cell[]
}
export const fresh = (party: number, lawn: Lawn): Party => {
  const n = party % PARTIES.length
  return { party: n, lawn, tables: SPREAD[lawn].slice(0, PARTIES[n]?.[0]) }
}
export const guests = (p: Party): number => PARTIES[p.party]?.[1] ?? 0
export const at = (tables: readonly Cell[], x: number, y: number): number =>
  tables.findIndex(([a, b]) => a === x && b === y)

/** Up, right, down and left of a table. */
export const SIDES: readonly Cell[] = [[0, -1], [1, 0], [0, 1], [-1, 0]] // prettier-ignore
export interface Chair {
  readonly table: number
  /** Which of its sides. */
  readonly side: number
  /** Whether other tables have a chair in the same square. */
  readonly shares: boolean
  /** Which way along its side it is moved, to be clear of those: on as clocks go round its table (1), back (-1), or not at all. */
  readonly along: -1 | 0 | 1
}
/** A chair at every side of a table that has no other table (CG-801). */
export const chairs = (tables: readonly Cell[]): Chair[] =>
  tables.flatMap(([x, y], table) =>
    SIDES.flatMap(([u, v], side) => {
      const [a, b] = [x + u, y + v]
      if (at(tables, a, b) >= 0) return []
      // the square it stands in may have tables on its other sides too
      const [p, q] = SIDES[(side + 1) % 4] ?? [0, 0]
      const on = at(tables, a + p, b + q) >= 0
      const back = at(tables, a - p, b - q) >= 0
      const over = at(tables, a + u, b + v) >= 0
      // with a table on all four, they all move on round the square; between two, one stays in the middle
      const along = on === back ? (on && over ? 1 : 0) : on ? -1 : 1
      return [{ table, side, shares: on || back || over, along }]
    }),
  )
export function together(tables: readonly Cell[]): boolean {
  const seen = new Set([0])
  // a set goes on to what is added while it is gone through
  for (const i of seen)
    for (const [u, v] of SIDES) {
      const [x, y] = tables[i] ?? [0, 0]
      const j = at(tables, x + u, y + v)
      if (j >= 0) seen.add(j)
    }
  return seen.size === tables.length
}
export const isSeated = (p: Party): boolean =>
  together(p.tables) && chairs(p.tables).length === guests(p)

const onLawn = (lawn: Lawn, [x, y]: Cell): boolean =>
  x >= 0 && y >= 0 && x < LAWNS[lawn].cols && y < LAWNS[lawn].rows
/** Pushes a table to a square. On another table, or off the lawn, it can't stand. */
export const push = (p: Party, table: number, to: Cell): Party =>
  !onLawn(p.lawn, to) || at(p.tables, ...to) >= 0
    ? p
    : { ...p, tables: p.tables.map((t, i) => (i === table ? to : t)) }

/** A party on the lawn's other shape. One that is seated stays so, turned round if it has to be; the others start again. */
export function onOther(p: Party): Party {
  const lawn = p.lawn === 'wide' ? 'tall' : 'wide'
  if (isSeated(p))
    for (const turned of [p.tables, p.tables.map(([x, y]): Cell => [y, x])]) {
      const [x0, y0] = [0, 1].map((k) => Math.min(...turned.map((t) => t[k] ?? 0))) as [number, number] // prettier-ignore
      const [x1, y1] = [0, 1].map((k) => Math.max(...turned.map((t) => t[k] ?? 0))) as [number, number] // prettier-ignore
      const { cols, rows } = LAWNS[lawn]
      const [w, h] = [x1 - x0 + 1, y1 - y0 + 1]
      const [dx, dy] = [Math.floor((cols - w) / 2) - x0, Math.floor((rows - h) / 2) - y0]
      if (w <= cols && h <= rows)
        return { ...p, lawn, tables: turned.map(([x, y]) => [x + dx, y + dy]) }
    }
  return fresh(p.party, lawn)
}

export const write = ({ party, lawn, tables }: Party): string =>
  `${String(party)}:${lawn}:${tables.map((t) => t.join('')).join('.')}`
export function read(text: string): Party | null {
  const [, party = '', lawn = '', where = ''] =
    /^(\d):(wide|tall):(\d\d(?:\.\d\d)*)$/.exec(text) ?? []
  if (!where) return null
  const p: Party = {
    party: Number(party),
    lawn: lawn as Lawn,
    tables: where.split('.').map((t): Cell => [Number(t[0]), Number(t[1])]),
  }
  const right =
    p.tables.length === PARTIES[p.party]?.[0] &&
    p.tables.every((t, i) => onLawn(p.lawn, t) && at(p.tables, ...t) === i)
  return right ? p : null
}
