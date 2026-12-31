// How a paddock is shared out (specs/stalls/w04-paddock-builder.md §3): a patch of joined squares for every animal, as near to a block
// as it goes, and what is left over.
export type Cell = readonly [col: number, row: number]
export interface Shared {
  readonly patches: readonly (readonly Cell[])[]
  readonly spare: readonly Cell[]
}

const joined = (all: readonly Cell[]): boolean => {
  const open = new Set(all.map(String))
  const next = [all[0]]
  for (let c = next.pop(); c; c = next.pop()) {
    if (!open.delete(String(c))) continue
    const [x, y] = c
    next.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1])
  }
  return open.size === 0
}
/** The edges it has: the fewer the nearer to a block. */
const edges = (all: readonly Cell[]): number => {
  const has = new Set(all.map(String))
  return all.reduce(
    (sum, [x, y]) =>
      sum +
      [
        [x + 1, y],
        [x - 1, y],
        [x, y + 1],
        [x, y - 1],
      ].filter((c) => !has.has(String(c))).length,
    0,
  )
}
/** Every square once: in strips so many rows deep, to and fro, and within a strip up and down. */
function winding(w: number, h: number, deep: number): Cell[] {
  const all: Cell[] = []
  let back = false
  for (let top = 0; top < h; ) {
    // A last strip that would be thinner is part of the one before it.
    const rest = h - top
    const d = rest < deep * 2 && rest !== deep ? rest : Math.min(deep, rest)
    let up = false
    for (let i = 0; i < w; i++) {
      const x = back ? w - 1 - i : i
      for (let j = 0; j < d; j++) all.push([x, top + (up ? d - 1 - j : j)])
      up = !up
    }
    back = !back
    top += d
  }
  return all
}
const cut = (order: readonly Cell[], need: number, n: number): Cell[][] =>
  Array.from({ length: n }, (_, i) => order.slice(i * need, (i + 1) * need))

/** `n` animals that need so many squares each, in a paddock with room for that many or more. */
export function share(w: number, h: number, need: number, n: number): Shared {
  let best: Cell[] = []
  let least = Infinity
  for (const deep of [1, 2, 3, 4])
    for (const turned of [false, true]) {
      const order = turned
        ? winding(h, w, deep).map(([a, b]): Cell => [b, a])
        : winding(w, h, deep)
      const all = cut(order, need, n)
      if (!all.every((p) => p.length > 0 && joined(p))) continue
      const sum = all.reduce((s, p) => s + edges(p), 0)
      if (sum < least) [best, least] = [order, sum]
    }
  return { patches: cut(best, need, n), spare: best.slice(n * need) }
}
/** The middle of a patch, on the squares of its own that are nearest to it: in squares from the paddock's corner. */
export function middle(patch: readonly Cell[]): readonly [number, number] {
  const mid = [0, 1].map(
    (i) => patch.reduce((s, c) => s + (c[i as 0 | 1] ?? 0) + 0.5, 0) / Math.max(1, patch.length),
  )
  const [x = 0, y = 0] = mid
  const has = new Set(patch.map(String))
  if (has.has(String([Math.floor(x), Math.floor(y)]))) return [x, y]
  const near = patch.toSorted(
    (a, b) =>
      Math.hypot(a[0] + 0.5 - x, a[1] + 0.5 - y) - Math.hypot(b[0] + 0.5 - x, b[1] + 0.5 - y),
  )[0] ?? [0, 0]
  return [near[0] + 0.5, near[1] + 0.5]
}
