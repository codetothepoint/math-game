// Where a board's spots lie (specs/stalls/w09-timber-lab.md TL-01, TL-41): exactly as many as there are, one to a cell and shaken
// a little. The spots of a smaller count are the first ones of a bigger one's, in the same places, so that mold grows by new spots
// coming up and fades by some of them going. Only looks: nothing here says how many there are.
import { seededRandom, type RandomSource } from '../shared/random.ts'

export interface Spot {
  readonly x: number
  readonly y: number
  readonly r: number
  /** Which of three greens. */
  readonly tone: 0 | 1 | 2
}
interface Box {
  readonly x: number
  readonly y: number
  readonly w: number
  readonly h: number
}
export interface Wood extends Box {
  /** The most spots it has at any time (mold.ts `mostOf`), or the same number for every board, for spots all of one size. */
  readonly most: number
  /** Where none may lie, because something hangs in front of the board: the "today" tag. */
  readonly behind?: Box
  readonly seed: number
}
/** Cells to a spot, so that a full board isn't a grid. */
const ROOM = 1.15
/** Every other row is so much of a cell farther on. */
const SHIFT = 0.45

const meet = (a: Box, b: Box): boolean =>
  a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h

/** The biggest cells, about as wide as they are high, of which there are enough. */
function cellsOf({ x, y, w, h, most, behind }: Wood): readonly Box[] {
  const need = Math.max(1, Math.ceil(most * ROOM))
  for (let size = Math.min(w, h, Math.sqrt((w * h) / need)); ; size *= 0.97) {
    const [cols, rows] = [Math.floor(w / size), Math.floor(h / size)]
    if (cols * rows < need) continue
    const [cw, ch] = [w / (cols + SHIFT), h / rows]
    const cells = Array.from({ length: cols * rows }, (_, i) => ({
      x: x + ((i % cols) + (Math.floor(i / cols) % 2) * SHIFT) * cw,
      y: y + Math.floor(i / cols) * ch,
      w: cw,
      h: ch,
    })).filter((c) => !behind || !meet(c, behind))
    if (cells.length >= need) return cells
    // Something that hangs in front of all of it is a mistake, not a smaller cell.
    if (size < Math.min(w, h) / 200) throw new Error('no room for the spots')
  }
}
/** The cells in the order they fill up, each far from those before it, so that any number of them is spread over the board. */
function spread(cells: readonly Box[], many: number, random: RandomSource): readonly Box[] {
  const far = cells.map(() => Infinity)
  const left = cells.map((_, i) => i)
  const out: Box[] = []
  while (out.length < many && left.length > 0) {
    let at = Math.floor(random() * left.length)
    // The farthest of a few: the farthest of all would be a pattern.
    for (let k = 0; k < 5; k++) {
      const other = Math.floor(random() * left.length)
      // By more than what the machine rounds, or whole parts of the board would fill up first.
      if ((far[left[other] ?? 0] ?? 0) > (far[left[at] ?? 0] ?? 0) * 1.001) at = other
    }
    const cell = cells[left[at] ?? 0]
    left.splice(at, 1)
    if (!cell) break
    out.push(cell)
    for (const i of left) {
      const c = cells[i]
      if (c) far[i] = Math.min(far[i] ?? 0, (c.x - cell.x) ** 2 + (c.y - cell.y) ** 2)
    }
  }
  return out
}

/** All the spots the wood ever has. For a count of n draw the first n. Worth keeping: it is the same every time. */
export function spotsFor(wood: Wood): readonly Spot[] {
  const random = seededRandom(wood.seed)
  return spread(cellsOf(wood), wood.most, random).map((c) => {
    const r = Math.min(c.w, c.h) * (0.34 + random() * 0.09)
    const shake = (room: number): number => (random() - 0.5) * 2 * (room / 2 - r) * 0.85
    return {
      x: c.x + c.w / 2 + shake(c.w),
      y: c.y + c.h / 2 + shake(c.h),
      r,
      tone: Math.floor(random() * 3) as Spot['tone'],
    }
  })
}
