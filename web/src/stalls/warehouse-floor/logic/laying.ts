// specs/stalls/w04-warehouse-floor.md WF-08, WF-10: what the crew lays for a part: exactly the tiles the player wrote, in the
// biggest pieces that fit it. Pure, so that a test can count every tile.
import { areaOf, type Part } from './bay.ts'

/** A slab of a hundred, a strip of ten lying across the bay or down it, or a single tile. */
export type Kind = 'slab' | 'across' | 'down' | 'tile'
export interface Piece extends Part {
  readonly kind: Kind
}

const SIZE: Readonly<Record<Kind, readonly [w: number, h: number]>> = {
  slab: [10, 10],
  across: [10, 1],
  down: [1, 10],
  tile: [1, 1],
}

/** WF-08: a part's tint goes by its sides alone: what is the biggest piece it could take. */
export function kindOf({ w, h }: Part): Kind {
  return w >= 10 && h >= 10 ? 'slab' : w >= 10 ? 'across' : h >= 10 ? 'down' : 'tile'
}

function grid(kind: Kind, x: number, y: number, w: number, h: number): Piece[] {
  const [pw, ph] = SIZE[kind]
  const out: Piece[] = []
  for (let j = 0; j + ph <= h; j += ph)
    for (let i = 0; i + pw <= w; i += pw) out.push({ kind, x: x + i, y: y + j, w: pw, h: ph })
  return out
}

/** Where the pieces of a full part go: slabs, then strips in what is left at the side and below, then single tiles. */
function spots({ x, y, w, h }: Part): Piece[] {
  const W = w - (w % 10)
  const H = h - (h % 10)
  return [
    ...grid('slab', x, y, W, H),
    ...grid('down', x + W, y, w - W, H),
    ...grid('across', x, y + H, W, h - H),
    ...grid('tile', x + W, y + H, w - W, h - H),
  ]
}

/** The next smaller pieces that make one piece: the crew opens it. */
function opened({ kind, x, y, w, h }: Piece): Piece[] {
  return kind === 'slab' ? grid('across', x, y, w, h) : grid('tile', x, y, w, h)
}

/** `n` tiles for a part, never more than it holds. */
export function lay(part: Part, n: number): Piece[] {
  const out: Piece[] = []
  let left = Math.min(n, areaOf(part))
  const fill = (piece: Piece): void => {
    if (left <= 0) return
    if (left >= areaOf(piece)) {
      out.push(piece)
      left -= areaOf(piece)
    } else opened(piece).forEach(fill)
  }
  spots(part).forEach(fill)
  return out
}

/** The bare patch: the pieces that would still go in, for a part with too few. */
export function gap(part: Part, n: number): Piece[] {
  const laid = new Set(lay(part, n).flatMap(cells))
  return grid('tile', part.x, part.y, part.w, part.h).filter((c) => !laid.has(`${c.x},${c.y}`))
}

function cells({ x, y, w, h }: Piece): string[] {
  return grid('tile', x, y, w, h).map((c) => `${c.x},${c.y}`)
}
