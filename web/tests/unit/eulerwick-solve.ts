// How Eulerwick's puzzles can be done, found by trying (specs/games/w04-compass-point.md, Proofs).
import * as lanes from '../../src/town-games/lamplighter/lanes.ts'
import * as light from '../../src/town-games/bouncing-light/light.ts'
import * as cart from '../../src/town-games/right-turns/cart.ts'
import * as paper from '../../src/town-games/fold-and-snip/paper.ts'

/** A walk over every lane that is left, from where he is: null where there is none. */
export function walked(w: lanes.Walk): lanes.Walk | null {
  if (lanes.isDone(w)) return w
  for (const lane of lanes.open(w)) {
    const on = walked(lanes.go(w, lane))
    if (on) return on
  }
  return null
}
/** The same from wherever he may set out. */
export function walkedFrom(map: number): { start: number; way: readonly number[] | null }[] {
  const w = lanes.fresh(map)
  const starts = w.start === null ? lanes.mapOf(w).corners.map((_, i) => i) : [w.start]
  return starts.map((start) => ({ start, way: walked(lanes.setOut(w, start))?.way ?? null }))
}

/**
 * Every way to bring the light home with the fewest mirrors, found by following it: at each place that it goes over, no mirror, or one
 * that leans either way. None where it takes more than `most`.
 */
export function lit(board: number, most: number): light.Play[] {
  const b = light.BOARDS[board] as light.Board
  const steps = [[1, 0], [0, 1], [-1, 0], [0, -1]] as const // prettier-ignore
  const key = (x: number, y: number): string => `${String(x)},${String(y)}`
  let found: (readonly light.Mirror[])[] = []
  let least = most
  const from = light.lampOf(b)
  const follow = (
    x: number,
    y: number,
    d: number,
    set: ReadonlyMap<string, light.Mirror>,
    bare: ReadonlySet<string>,
    gems: ReadonlySet<string>,
    left: number,
  ): void => {
    // prettier-ignore
    for (; left > 0; left--) {
      const [dx, dy] = steps[d] ?? [0, 0]
      ;[x, y] = [x + dx, y + dy]
      const k = key(x, y)
      if (x === b.cave[0] && y === b.cave[1]) {
        if (gems.size < b.crystals.length) return
        if (set.size < least) [least, found] = [set.size, []]
        if (set.size === least) found.push([...set.values()])
        return
      }
      if (x < 0 || y < 0 || x >= light.WIDE || y >= light.DEEP || b.rocks.some((r) => key(...r) === k)) return // prettier-ignore
      if (b.crystals.some((c) => key(...c) === k)) {
        gems = new Set([...gems, k])
        continue
      }
      const m = set.get(k)
      if (m) {
        d = m.back ? d ^ 1 : 3 - d
        continue
      }
      if (bare.has(k)) continue
      if (set.size < least)
        for (const back of [true, false]) follow(x, y, back ? d ^ 1 : 3 - d, new Map([...set, [k, { x, y, back }]]), bare, gems, left - 1) // prettier-ignore
      bare = new Set([...bare, k])
    }
  }
  follow(...from.p, from.way, new Map(), new Set(), new Set(), 120)
  return found.map((all) => ({ board, mirrors: light.fresh(board).mirrors.map((_, i) => all[i] ?? null) })) // prettier-ignore
}

/** The snips that make a picture with one of its folds, as few as that fold needs: null where it can't. */
export function snipped(picture: number, fold: paper.Fold): paper.Play | null {
  const want = paper.holes(paper.picture(picture))
  const cut = [...new Set(paper.ALL.filter((p) => want.has(paper.key(p))).map((p) => paper.key(paper.under(fold, p))))] // prettier-ignore
  const open = paper.opened(fold, cut)
  if (open.size !== want.size || [...open].some((k) => !want.has(k))) return null
  return { picture, fold, cut, open: true }
}
/** One that the player's snips are enough for. */
export function made(picture: number): paper.Play {
  for (const fold of paper.picture(picture).folds) {
    const p = snipped(picture, fold)
    if (p && p.cut.length <= paper.picture(picture).snips) return p
  }
  throw new Error(`no fold makes picture ${String(picture)}`)
}

/** The shortest ways to the child from where the cart sets out, found by trying every one: none where there is no way. */
export function shortest(order: number): cart.Trip[] {
  let all = [cart.fresh(order)]
  const seen = new Set<string>()
  while (all.length) {
    const there = all.filter(cart.isDone)
    if (there.length) return there
    all = all.filter((t) => !seen.has(cart.where(t).join()))
    for (const t of all) seen.add(cart.where(t).join())
    all = all.flatMap((t) => cart.ways(t).map((s) => cart.go(t, s)))
  }
  return []
}
export function delivered(order: number): cart.Trip {
  const [way] = shortest(order)
  if (!way) throw new Error(`no way for order ${String(order)}`)
  return way
}
