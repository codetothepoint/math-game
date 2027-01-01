// The rules of Bouncing light (specs/games/w04-compass-point.md CO-201 to CO-206): a beam that goes straight on till something stops it,
// and mirrors that turn it a square corner.
import { DRAWN, type Side } from './boards.ts'

export type P2 = readonly [x: number, y: number]
export const WIDE = 9
export const DEEP = 5
export interface Board {
  readonly side: Side
  /** The row or the column that the lamp shines along. */
  readonly at: number
  readonly cave: P2
  readonly rocks: readonly P2[]
  readonly crystals: readonly P2[]
  readonly mirrors: number
}
const find = (rows: readonly string[], what: string): P2[] => rows.flatMap((r, y) => [...r].flatMap((c, x): P2[] => (c === what ? [[x, y]] : []))) // prettier-ignore
export const BOARDS: readonly Board[] = DRAWN.map(([side, at, mirrors, text]) => {
  const rows = text.split(' ')
  return { side, at, mirrors, cave: find(rows, '@')[0] ?? [0, 0], rocks: find(rows, '#'), crystals: find(rows, '*') } // prettier-ignore
})

/** A mirror on the board: where, and whether it leans like \ (true) or like / (false). */
export interface Mirror {
  readonly x: number
  readonly y: number
  readonly back: boolean
}
export interface Play {
  readonly board: number
  /** Each of its mirrors: on the board, or null in the tray. */
  readonly mirrors: readonly (Mirror | null)[]
}
export const boardOf = (p: Play): Board => BOARDS[p.board] ?? (BOARDS[0] as Board)
export const fresh = (board: number): Play => ({
  board,
  mirrors: Array.from({ length: BOARDS[board]?.mirrors ?? 0 }, () => null),
})
export const NEW: Play = fresh(0)
export const next = (p: Play): Play => fresh((p.board + 1) % BOARDS.length)

const STEPS: readonly P2[] = [
  [1, 0],
  [0, 1],
  [-1, 0],
  [0, -1],
]
/** Where the lamp stands, just off the board, and which of the four ways it shines. */
export function lampOf({ side, at }: Board): { readonly p: P2; readonly way: number } {
  if (side === 'L') return { p: [-1, at], way: 0 }
  if (side === 'T') return { p: [at, -1], way: 1 }
  return side === 'R' ? { p: [WIDE, at], way: 2 } : { p: [at, DEEP], way: 3 }
}
export interface Beam {
  /** Its corners, from the lamp to where it stops. */
  readonly path: readonly P2[]
  readonly stops: 'cave' | 'rock' | 'edge' | 'round'
  /** The crystals it passes through. */
  readonly lit: readonly number[]
}
const same = (a: P2, x: number, y: number): boolean => a[0] === x && a[1] === y
export function beam(p: Play): Beam {
  const b = boardOf(p)
  const { p: from, way } = lampOf(b)
  const path: P2[] = [from]
  const lit: number[] = []
  let [x, y, d] = [...from, way] as [number, number, number]
  for (let i = 0; i < 4 * WIDE * DEEP; i++) {
    const [dx, dy] = STEPS[d] as P2
    ;[x, y] = [x + dx, y + dy]
    const out = x < 0 || y < 0 || x >= WIDE || y >= DEEP
    if (out || b.rocks.some((r) => same(r, x, y))) {
      path.push([x - dx * 0.52, y - dy * 0.52])
      return { path, stops: out ? 'edge' : 'rock', lit }
    }
    if (same(b.cave, x, y)) {
      path.push([x, y])
      return { path, stops: 'cave', lit }
    }
    const gem = b.crystals.findIndex((c) => same(c, x, y))
    if (gem >= 0 && !lit.includes(gem)) lit.push(gem)
    const m = p.mirrors.find((q) => q?.x === x && q.y === y)
    if (m) {
      path.push([x, y])
      d = m.back ? d ^ 1 : 3 - d
    }
  }
  return { path, stops: 'round', lit }
}
/** The light is in the cave, and has been through every crystal. */
export function isDone(p: Play): boolean {
  const { stops, lit } = beam(p)
  return stops === 'cave' && lit.length === boardOf(p).crystals.length
}

/** Whether a mirror can stand there: nothing else does, but the one that is in hand. */
export const isFree = (p: Play, x: number, y: number, but = -1): boolean => {
  const b = boardOf(p)
  return x >= 0 && y >= 0 && x < WIDE && y < DEEP && ![b.cave, ...b.rocks, ...b.crystals].some((q) => same(q, x, y)) && !p.mirrors.some((m, i) => i !== but && m?.x === x && m.y === y) // prettier-ignore
}
const change = (p: Play, i: number, m: Mirror | null): Play => ({ ...p, mirrors: p.mirrors.map((q, j) => (j === i ? m : q)) }) // prettier-ignore
export const place = (p: Play, i: number, m: Mirror): Play =>
  i in p.mirrors && isFree(p, m.x, m.y, i) ? change(p, i, { x: m.x, y: m.y, back: m.back }) : p
export const turn = (p: Play, i: number): Play => {
  const m = p.mirrors[i]
  return m ? change(p, i, { ...m, back: !m.back }) : p
}
export const takeBack = (p: Play, i: number): Play => (p.mirrors[i] ? change(p, i, null) : p)

/** Kept as `board:` and for every mirror its place and how it leans, `34b`, `34f`, or `-` in the tray (CO-206). */
export const write = (p: Play): string =>
  `${String(p.board)}:${p.mirrors.map((m) => (m ? `${String(m.x)}${String(m.y)}${m.back ? 'b' : 'f'}` : '-')).join('.')}` // prettier-ignore
export function read(text: string): Play | null {
  const [, b, all] = /^(\d{1,2}):([\d.bf-]+)$/.exec(text) ?? []
  const board = Number(b)
  if (!all || !BOARDS[board]) return null
  const parts = all.split('.')
  let p = fresh(board)
  if (parts.length !== p.mirrors.length) return null
  for (const [i, s] of parts.entries()) {
    if (s === '-') continue
    const [, x, y, lean] = /^(\d)(\d)([bf])$/.exec(s) ?? []
    if (!lean) return null
    const on = place(p, i, { x: Number(x), y: Number(y), back: lean === 'b' })
    if (on === p) return null
    p = on
  }
  return p
}
