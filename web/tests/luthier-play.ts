// Playing the Luthier by its keys (specs/stalls/w09-luthier.md LU-41), for its two test files: what is right in a round, and ways to
// miss it, worked out from every set there is.
import { judge, type Work } from '../src/stalls/luthier/fit.ts'
import { setsAmong, type LuthierRound } from '../src/stalls/luthier/rounds.ts'
import { fresh, place, ready, turn } from '../src/stalls/luthier/work.ts'
import { SIGN } from '../src/stalls/luthier/words.ts'
import type { Stand } from './shop-stand.ts'

export interface Way {
  readonly square: number | null
  readonly placed: readonly number[]
  readonly cant?: boolean
}
/** Every way to fill a round that can be handed in, and what comes of it. */
export function waysOf(r: LuthierRound): { way: Way; verdict: string; out: number }[] {
  const n = r.kind === 'frets' ? r.cards.length : r.rack.length
  const from: Work[] =
    r.kind === 'tray' ? r.squares.map((_, i) => turn(r, fresh(r), i)) : [fresh(r)]
  return from.flatMap((start, square) =>
    setsAmong(n).flatMap((placed) => {
      const work = placed.reduce((w, i) => place(r, w, i), start)
      if (work.placed.length !== placed.length || !ready(r, work)) return []
      const end = judge(r, work)
      const out = end.kind === 'frets' ? end.off : end.out.a / 60 + (end.out.r / 60) * Math.SQRT2
      return [
        { way: { square: r.kind === 'tray' ? square : null, placed }, verdict: end.verdict, out },
      ]
    }),
  )
}
/** 0: what is right. 1, 2, 3: a near one, one with the most pieces, and one far too short. */
export function wayOf(r: LuthierRound, which: number): Way {
  const all = waysOf(r)
  const right = all.find((w) => w.verdict === 'exact' || w.verdict === 'lands')
  if (which === 0) return right?.way ?? { square: null, placed: [], cant: true }
  const misses = all
    .filter((w) => w.verdict !== 'exact' && w.verdict !== 'lands')
    .sort((a, b) =>
      which === 2
        ? b.way.placed.length - a.way.placed.length
        : which === 1
          ? Math.abs(a.out) - Math.abs(b.out)
          : Math.abs(b.out) - Math.abs(a.out),
    )
  const [first] = misses
  if (!first) throw new Error('every way is right')
  return first.way
}
export const pieceKeys = (g: Stand) => g.all(/^(Piece|Jump)/)
export const squareKeys = (g: Stand) => g.all(/^(Square|Diamond)/)
/** By keyboard. */
export function lay(g: Stand, _r: LuthierRound, way: Way): void {
  if (way.cant) {
    g.press(SIGN.cant)
    return
  }
  if (way.square !== null) squareKeys(g)[way.square]?.node.click()
  for (const i of way.placed) pieceKeys(g)[i]?.node.click()
}
