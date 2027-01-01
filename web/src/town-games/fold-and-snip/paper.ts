// The rules of Fold and snip (specs/games/w04-compass-point.md CO-301 to CO-306): paper that is folded, snipped through every layer, and
// opened.
import { PICTURES, type Picture } from './pictures.ts'

/** Like a book; top down; over its corner; twice; three times. */
export type Fold = 'book' | 'down' | 'corner' | 'twice' | 'thrice'
export const FOLDS: readonly Fold[] = ['book', 'down', 'corner', 'twice', 'thrice']
export type P2 = readonly [x: number, y: number]
/** How many squares the paper is wide and high. */
export const N = 8
const LAST = N - 1

/** A crease, as what it does: the place that comes to lie on another one when the paper is folded there. */
export type Crease = 'side' | 'low' | 'across'
/** Each fold's creases, in the order they are made. */
export const CREASES: Readonly<Record<Fold, readonly Crease[]>> = {
  book: ['side'],
  down: ['low'],
  corner: ['across'],
  twice: ['side', 'low'],
  thrice: ['side', 'low', 'across'],
}
/** Where a place goes at a crease: what lies right of the middle, under it, or under the slant from corner to corner, goes over. */
export function over(c: Crease, [x, y]: P2): P2 {
  if (c === 'side') return [Math.min(x, LAST - x), y]
  if (c === 'low') return [x, Math.min(y, LAST - y)]
  return y > x ? [y, x] : [x, y]
}
/** Which place of the folded paper a place of the open paper lies in. */
export const under = (f: Fold, p: P2): P2 => CREASES[f].reduce((q, c) => over(c, q), p)
export const ALL: readonly P2[] = Array.from({ length: N * N }, (_, i): P2 => [i % N, Math.floor(i / N)]) // prettier-ignore
export const key = ([x, y]: P2): string => `${String(x)}${String(y)}`
/** The places that the folded paper has. */
export const folded = (f: Fold): readonly P2[] => ALL.filter((p) => key(under(f, p)) === key(p))
/** What is cut out of the paper when it is opened again. */
export const opened = (f: Fold, cut: readonly string[]): ReadonlySet<string> =>
  new Set(ALL.filter((p) => cut.includes(key(under(f, p)))).map(key))
/** Only so many of the creases undone, the last one first. */
export const partly = (f: Fold, cut: readonly string[], undone: number): ReadonlySet<string> => {
  const left = CREASES[f].slice(0, CREASES[f].length - undone)
  const all = CREASES[f].slice(CREASES[f].length - undone)
  return new Set(
    ALL.filter((p) => key(left.reduce((q, c) => over(c, q), p)) === key(p))
      .filter((p) => cut.includes(key(all.reduce((q, c) => over(c, q), p))))
      .map(key),
  )
}

export const picture = (i: number): Picture => PICTURES[i] ?? (PICTURES[0] as Picture)
/** What the picture has cut out. */
export const holes = (p: Picture): ReadonlySet<string> => new Set(p.rows.split(' ').flatMap((row, y) => [...row].flatMap((c, x) => (c === '#' ? [key([x, y])] : [])))) // prettier-ignore

export interface Play {
  readonly picture: number
  /** How the paper is folded, or null while the player has still to choose. */
  readonly fold: Fold | null
  readonly cut: readonly string[]
  /** It lies open: done, if it is the picture. */
  readonly open: boolean
}
export const fresh = (i: number): Play => {
  const { folds } = picture(i)
  return { picture: i, fold: folds.length === 1 ? (folds[0] ?? null) : null, cut: [], open: false }
}
export const NEW: Play = fresh(0)
export const next = (p: Play): Play => fresh((p.picture + 1) % PICTURES.length)
export const left = (p: Play): number => picture(p.picture).snips - p.cut.length

export const choose = (p: Play, fold: Fold): Play =>
  picture(p.picture).folds.includes(fold) && (fold !== p.fold || p.open)
    ? { ...p, fold, cut: fold === p.fold ? p.cut : [], open: false }
    : p
/** Snips a square out, or puts it back. */
export function snip(p: Play, at: string): Play {
  if (!p.fold || p.open || !folded(p.fold).some((q) => key(q) === at)) return p
  if (p.cut.includes(at)) return { ...p, cut: p.cut.filter((c) => c !== at) }
  return left(p) > 0 ? { ...p, cut: [...p.cut, at] } : p
}
export const unfold = (p: Play): Play => (p.fold && p.cut.length ? { ...p, open: true } : p)
/** Folds it up again as it was, its snips still in it. */
export const refold = (p: Play): Play => ({ ...p, open: false })
/** The squares that aren't as in the picture. */
export function wrong(p: Play): readonly string[] {
  if (!p.fold) return []
  const [is, want] = [opened(p.fold, p.cut), holes(picture(p.picture))]
  return ALL.map(key).filter((k) => is.has(k) !== want.has(k))
}
export const isDone = (p: Play): boolean => p.open && wrong(p).length === 0

/** Kept as `picture:fold:snips`, with a ! after it where it lies open (CO-306). */
export const write = (p: Play): string =>
  `${String(p.picture)}:${p.fold ?? ''}:${p.cut.join('.')}${p.open ? '!' : ''}`
export function read(text: string): Play | null {
  const [, i, fold, cut, open] = /^(\d{1,2}):([a-z]*):([\d.]*)(!?)$/.exec(text) ?? []
  const pic = PICTURES[Number(i)]
  if (i === undefined || !pic) return null
  let p = fresh(Number(i))
  if (fold) {
    if (!pic.folds.includes(fold as Fold)) return null
    p = { ...p, fold: fold as Fold }
  } else if (p.fold) return null
  for (const c of cut ? cut.split('.') : []) {
    const on = snip(p, c)
    if (on.cut.length !== p.cut.length + 1) return null
    p = on
  }
  if (!open) return p
  const all = unfold(p)
  return all.open ? all : null
}
