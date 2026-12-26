// specs/stalls/w04-fabric-shop.md §4: the strips, what hangs on the wall already, and what the card asks for.
import type { Level } from '../shop/climb.ts'
import type { Rounds } from '../shop/state.ts'

/** The pieces of a strip in its parts, longest first: the same banner whichever flag comes first (FB §3). */
export type Way = readonly number[]
export type Card =
  | { readonly kind: 'flags'; readonly many: number }
  | { readonly kind: 'longest'; readonly most: number }
  | { readonly kind: 'yard' }
export interface Strip {
  readonly id: string
  /** `parts` parts of a yard cut in `yard`. */
  readonly parts: number
  readonly yard: number
  readonly card: Card | null
  readonly wall: readonly Way[]
}

export const inOrder = (pieces: readonly number[]): Way => [...pieces].sort((a, b) => b - a)
const text = (w: Way): string => w.join('+')
export const same = (a: Way, b: Way): boolean => text(a) === text(b)

/** Every way to break up a strip of `n` parts, but for leaving it whole (FB-15). */
export function ways(n: number, most = n - 1): Way[] {
  const out: Way[] = []
  for (let first = Math.min(most, n); first >= 1; first--) {
    if (first === n) out.push([n])
    else for (const rest of ways(n - first, first)) out.push([first, ...rest])
  }
  return out
}
/** The pieces that don't do what the card says. */
export function against(card: Card | null, pieces: readonly number[], yard: number): number[] {
  const all = pieces.map((_, i) => i)
  if (card === null) return []
  if (card.kind === 'flags') return pieces.length === card.many ? [] : all
  if (card.kind === 'longest') return all.filter((i) => (pieces[i] ?? 0) > card.most)
  return pieces.includes(yard) ? [] : all
}
const cardText = (c: Card | null): string =>
  c === null
    ? ''
    : c.kind === 'flags'
      ? `f${String(c.many)}`
      : c.kind === 'longest'
        ? `m${String(c.most)}`
        : 'y'
const strip = (parts: number, yard: number, card: Card | null, wall: readonly Way[]): Strip =>
  Object.freeze({
    id: `${String(parts)}/${String(yard)};${cardText(card)};${wall.map(text).join(',')}`,
    parts,
    yard,
    card,
    wall,
  })
/** The ways that do what the card says. */
export const fitting = (parts: number, yard: number, card: Card | null): Way[] =>
  ways(parts).filter((w) => against(card, w, yard).length === 0)

function choose<T>(list: readonly T[], k: number): T[][] {
  if (k === 0) return [[]]
  return list.flatMap((x, i) => choose(list.slice(i + 1), k - 1).map((r) => [x, ...r]))
}
/** A strip's most parts: each is a finger wide on a narrow phone (SH-31). */
const LONGEST = 7
/** Whether a banner's sum can be read under it on the wall (SH-31): the longest ones only fit with short numbers. */
const legible = (w: Way, yard: number): boolean => w.length <= (yard > 9 ? 5 : 7)
/** Every wall of `from` to `to` banners that leaves a way to go. */
const walls = (all: readonly Way[], from: number, to: number): Way[][] => {
  const out: Way[][] = []
  for (let k = from; k <= Math.min(to, all.length - 1); k++) out.push(...choose(all, k))
  return out
}
/** Longer than any other way there is: a card nobody could break asks for nothing. */
const cards = (parts: number, yard: number): Card[] =>
  [
    ...[2, 3, 4].map((many): Card => ({ kind: 'flags', many })),
    ...[2, 3].map((most): Card => ({ kind: 'longest', most })),
  ].filter((c) => {
    const n = fitting(parts, yard, c).length
    return n >= 2 && n < ways(parts).length
  })

function rounds(level: Level): Strip[] {
  const from = (ns: readonly number[], ds: readonly number[]): [number, number][] =>
    ns.flatMap((n) => ds.filter((d) => d > n).map((d): [number, number] => [n, d]))
  if (level === 1)
    return from([3, 4], [4, 5, 6, 8]).flatMap(([n, d]) =>
      walls(ways(n), 0, 1).map((w) => strip(n, d, null, w)),
    )
  if (level === 2)
    return from([4, 5], [6, 8, 10]).flatMap(([n, d]) =>
      walls(ways(n), 2, 3).map((w) => strip(n, d, null, w)),
    )
  if (level === 3)
    return from([5, 6, 7], [8, 10, 12]).flatMap(([n, d]) =>
      cards(n, d)
        .filter((c) => c.kind === 'flags')
        .flatMap((c) => walls(fitting(n, d, c), 1, 2).map((w) => strip(n, d, c, w))),
    )
  if (level === 4)
    return [3, 4, 5].flatMap((d) =>
      [d + 1, d + 2, d + 3, d + 4]
        .filter((n) => n < 2 * d && n <= LONGEST)
        .flatMap((n) => {
          const long: Card[] = [
            { kind: 'yard' },
            ...cards(n, d).filter((c) => c.kind === 'longest'),
          ]
          return long.flatMap((c) => walls(fitting(n, d, c), 0, 2).map((w) => strip(n, d, c, w)))
        }),
    )
  const last = (n: number, d: number, c: Card | null): Strip[] => {
    const all = fitting(n, d, c)
    return all.length > 6
      ? []
      : walls(all, all.length - 1, all.length - 1).map((w) => strip(n, d, c, w))
  }
  return [
    ...from([5], [6, 8, 10]).flatMap(([n, d]) => last(n, d, null)),
    ...from([6, 7], [8, 10, 12]).flatMap(([n, d]) =>
      cards(n, d)
        .filter((c) => fitting(n, d, c).length >= 3)
        .flatMap((c) => last(n, d, c)),
    ),
  ]
}

const pools = new Map<Level, readonly Strip[]>()
export const ROUNDS: Rounds<Strip> = {
  fixed: {
    1: '3/4;;',
    2: '4/6;;3+1,2+2',
    3: '5/8;f3;3+1+1',
    4: '6/4;y;',
    5: '5/6;;4+1,3+2,3+1+1,2+2+1,1+1+1+1+1',
  },
  pool(level) {
    const kept =
      pools.get(level) ?? rounds(level).filter((s) => s.wall.every((w) => legible(w, s.yard)))
    pools.set(level, kept)
    return kept
  },
}

export type Verdict = 'right' | 'taken' | 'card'
/** What came of a cut strip: which pieces the card turns away, or which banner on the wall it is the twin of. */
export function judge(
  s: Strip,
  pieces: readonly number[],
): { verdict: Verdict; hop: readonly number[]; twin: number | null } {
  const hop = against(s.card, pieces, s.yard)
  if (hop.length > 0) return { verdict: 'card', hop, twin: null }
  const twin = s.wall.findIndex((w) => same(w, inOrder(pieces)))
  return twin < 0 ? { verdict: 'right', hop: [], twin: null } : { verdict: 'taken', hop: [], twin }
}
/** The pieces of a strip cut after each of `cuts`, left to right. */
export function pieces(parts: number, cuts: readonly number[]): number[] {
  const at = [0, ...[...cuts].sort((a, b) => a - b), parts]
  return at.slice(1).map((c, i) => c - (at[i] ?? 0))
}
