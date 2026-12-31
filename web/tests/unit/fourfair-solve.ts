// Ways to do Fourfair's puzzles, found by trying, for its tests (specs/games/w04-fairgrounds.md, Proofs).
import * as colors from '../../src/town-games/four-colors/field.ts'
import * as pens from '../../src/town-games/pig-pens/pens.ts'
import type { Laid } from '../../src/town-games/three-sticks/sticks.ts'

/** A field painted with so many colors, its bare tents only, or all of them where `anew`. */
export function painted(f: colors.Fair, many: number, anew = false): colors.Fair | null {
  const seams = colors.seamsOf(f)
  const fits = (paint: colors.Paint, i: number, c: number): boolean =>
    !seams.some((s) => (s.i === i && paint[s.j] === c) || (s.j === i && paint[s.i] === c))
  const go = (paint: colors.Paint): colors.Paint | null => {
    const i = paint.indexOf(null)
    if (i < 0) return paint
    for (let c = 0; c < many; c++) {
      const done = fits(paint, i, c) ? go(paint.map((v, k) => (k === i ? c : v))) : null
      if (done) return done
    }
    return null
  }
  const paint = go(anew ? f.paint.map(() => null) : f.paint)
  return paint && { ...f, paint }
}
/** Whether tents that don't touch share no more than a corner. */
export function tentsApart(
  roofs: readonly (readonly colors.P2[])[],
  seams: readonly colors.Seam[],
): boolean {
  // prettier-ignore
  return roofs.every((a, i) =>
    roofs.every((b, j) => {
      if (j <= i || seams.some((s) => s.i === i && s.j === j)) return true
      return a.filter((p) => b.some((q) => Math.hypot(p[0] - q[0], p[1] - q[1]) < 1)).length < 2
    }),
  )
}

/** Every way of laying sticks that never passes the start, none at all left out. */
export function ways(): Laid[][] {
  const long = [9, 3, 1]
  const go = (laid: Laid[], at: number): Laid[][] =>
    [0, 1, 2]
      .filter((i) => !laid.some((l) => l.stick === i))
      .flatMap((stick) =>
        ([1, -1] as const).flatMap((way) => {
          const end = at + (long[stick] ?? 0) * way
          return end < 0 ? [] : [[...laid, { stick, way }], ...go([...laid, { stick, way }], end)]
        }),
      )
  return go([], 0)
}

/** The ways to lay the ropes so that every pig is alone, one for each that parts the pigs differently. Only ropes that stay as good
 *  with either post a finger's shake off count. */
export function allAlone(ring: number): pens.Pens[] {
  const pigs = pens.RINGS[ring] ?? []
  const spots = 88
  const step = pens.ROUND / spots
  const all = new Map<string, pens.Rope>()
  for (let i = 0; i < spots; i++)
    for (let j = i + 4; j < spots; j++) {
      const sides = [[0, 0], [1.6, 1.6], [-1.6, -1.6], [1.6, -1.6], [-1.6, 1.6]].map(([a = 0, b = 0]) =>
        pigs.map((p) => pens.off([i * step + a, j * step + b], p)),
      ) // prettier-ignore
      if (sides.some((s) => s.some((d) => Math.abs(d) < pens.UNDER))) continue
      const keys = sides.map((s) => s.map((d) => (d > 0 ? 1 : 0)).join(''))
      if (new Set(keys).size > 1) continue
      const [key = ''] = keys
      // the same parting whichever way round the rope is laid
      const same = key.startsWith('1') ? [...key].map((c) => (c === '1' ? 0 : 1)).join('') : key
      if (same.includes('1') && !all.has(same)) all.set(same, [i * step, j * step])
    }
  const keys = [...all.keys()]
  const found: pens.Pens[] = []
  for (const [a, x] of keys.entries())
    for (const [b, y] of keys.entries())
      for (const [c, z] of keys.entries()) {
        if (b <= a || c <= b) continue
        if (new Set(pigs.map((_, i) => `${x[i] ?? ''}${y[i] ?? ''}${z[i] ?? ''}`)).size < pigs.length) continue // prettier-ignore
        found.push({ ring, ropes: [x, y, z].map((k) => all.get(k) as pens.Rope) })
      }
  return found
}

/** Of all the ways, the one with the least to slide from where the ropes are at first: which rope is which doesn't matter. */
export function nearestWay(ring: number): pens.Pens {
  const far = (a: number, b: number): number => Math.abs(a - b)
  let [best, least]: [pens.Pens, number] = [pens.fresh(ring), Infinity]
  for (const { ropes } of allAlone(ring))
    for (const order of [
      [0, 1, 2],
      [0, 2, 1],
      [1, 0, 2],
      [1, 2, 0],
      [2, 0, 1],
      [2, 1, 0],
    ]) {
      let sum = 0
      const mine = order.map((k, i): pens.Rope => {
        const [[a, b], [p, q]] = [ropes[k] as pens.Rope, pens.STARTS[ring]?.[i] as pens.Rope]
        const [as, turned] = [far(a, p) + far(b, q), far(b, p) + far(a, q)]
        sum += Math.min(as, turned)
        return as <= turned ? [a, b] : [b, a]
      })
      if (sum < least) [best, least] = [{ ring, ropes: mine }, sum]
    }
  return best
}
