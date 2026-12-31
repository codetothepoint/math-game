// The two short notes at the bay itself while it is being cut (specs/stalls/w04-warehouse-floor.md WF-02, WF-18): that a string can
// be pulled, on the frame it is pulled from, and that a break stands for tiles left out. Where they go; ./paint.js draws them. Pure.
import { inside, over } from '../../shared/bench.js'
import { LABEL } from '../logic/index.ts'

const grown = ({ x, y, w, h }, by) => ({ x: x - by, y: y - by, w: w + by * 2, h: h + by * 2 })
/** Where the wavy lines of a stretch's break are along the bay: in the last gap between two marks, or past the middle. */
export const breakAt = ({ count, x, w }) => x + (count > 2 ? w - w / count / 2 : w * 0.8)

/** The first of `spots` that is on the floor and touches nothing of `keep`. */
const free = ({ scene: s, top, floor }, spots, keep) =>
  spots.find(
    (b) =>
      inside(b, s, -3) &&
      b.x + b.w <= s.x + s.w - 3 &&
      b.y >= top + 58 &&
      b.y + b.h <= floor - 1 &&
      !keep.some((q) => over(b, grown(q, 2))),
  ) ?? null
/** Places from `from` to `to`, the nearest to `middle` first. */
const between = (from, to, middle) =>
  [middle, ...Array.from({ length: 41 }, (_, i) => from + ((to - from) * i) / 40)]
    .filter((v) => v >= from && v <= to)
    .sort((a, b) => Math.abs(a - middle) - Math.abs(b - middle))

/** How big the notes are written, bigger on a bigger window, and how much room the string has that stands before the first. */
export const noteOf = ({ tag }) => {
  const size = Math.max(13, tag * 0.56)
  return { size, peg: size + 2 }
}
/**
 * WF-02: "pull a string to split it", on the frame's lower edge, where there are no marks to cover; on two lines, hanging from it,
 * where one is longer than the bay. `keep`: what it stays off. Null where there is no room at all.
 */
export function pullNote(M, width, keep) {
  const { size, peg } = noteOf(M),
    { frame: f, rail } = M,
    low = f.y + f.h,
    words = LABEL.pull.split(' '),
    set = (lines) => {
      const w = Math.max(...lines.map((l) => width(l, size, false))) + peg + 16,
        h = lines.length * size * 1.2 + 6,
        [from, to] = [f.x, f.x + f.w - w]
      const spots = [
        ...[lines.length > 1 ? low - rail : low - (rail + h) / 2, low + 5, low + 37].flatMap((y) =>
          between(Math.min(from, to), Math.max(from, to), (from + to) / 2).map((x) => [x, y]),
        ),
        // Under a bay as deep as the floor there is no room: there it hangs from the frame's right edge.
        ...between(f.y, low - h, f.y + (f.h - h) / 2).map((y) => [f.x + f.w - rail, y]),
      ]
      return spots.map(([x, y]) => ({ x, y, w, h, lines }))
    },
    one = set([LABEL.pull]),
    start = words.slice(0, 3).join(' '),
    two = set([start, words.slice(3).join(' ')])
  // On the smallest phone held sideways a deep bay leaves room for the start of it alone.
  return free(
    M,
    [...(one[0].w <= f.w ? [...one, ...two] : [...two, ...one]), ...set([start])],
    keep,
  )
}
/** WF-18: "drawn shorter", under a break: `x` is that break's. Null on a floor, and where there is no room for it. */
export function shorterNote(M, width, keep) {
  if (!M.stretches) return null
  const { size } = noteOf(M),
    { frame: f } = M,
    w = width(LABEL.shorter, size, false),
    h = size * 1.2
  for (const stretch of M.stretches.filter((q) => q.unit > 1)) {
    const x = breakAt(stretch),
      // Lower down where the other note is in the way.
      spots = [6, 24, 34].flatMap((under) =>
        between(x - w + 6, x - 6, x - w / 2).map((left) => ({
          x: left,
          y: f.y + f.h + under,
          w,
          h,
        })),
      ),
      at = free(M, spots, keep)
    if (at) return { ...at, at: x }
  }
  return null
}
