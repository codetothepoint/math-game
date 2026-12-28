// What the player's work at the Luthier comes to (specs/stalls/w09-luthier.md §3, LU-03, LU-04, LU-10, LU-23 to LU-25): what lies
// where in the slot, what the paper writes, and whether it is exact, all from the whole numbers of lengths.ts. Everything a
// result shows is in `judge`'s answer.
import {
  CM,
  compare,
  inSum,
  marksOf,
  minus,
  NONE,
  plain,
  plus,
  power,
  powerMark,
  reading,
  rootMark,
  said,
  sign,
  signMark,
  size,
  total,
  type Length,
  type Mark,
  type Reading,
} from './lengths.ts'
import {
  exactOf,
  goalFrets,
  NEAR,
  OVER,
  WHOLE,
  widthOf,
  type FretRound,
  type LuthierRound,
  type SlotRound,
  type TrayRound,
} from './rounds.ts'

// ── what the player has made ──
interface Placed {
  /** The round it was made for. */
  readonly id: string
  /** Which pieces of the rack, or which cards, in the order they lie. */
  readonly placed: readonly number[]
}
export interface SlotWork extends Placed {
  readonly kind: 'slot'
  /** LU-23: "Can't be done" is what they say. */
  readonly cant: boolean
}
export interface TrayWork extends Placed {
  readonly kind: 'tray'
  /** Which square was picked. */
  readonly square: number | null
}
export interface FretWork extends Placed {
  readonly kind: 'frets'
}
export type Work = SlotWork | TrayWork | FretWork

// ── the slot ──
/** How wide the diamond in the slot is: nothing where none is picked yet, or where there is no slot. */
export function diamondOf(r: LuthierRound, work: Work): Length | null {
  if (r.kind === 'slot') return r.pearl
  const picked =
    r.kind === 'tray' && work.kind === 'tray' && work.square !== null && r.squares[work.square]
  return picked ? widthOf(picked) : null
}
const piecesOf = (r: LuthierRound, work: Work): Length[] =>
  r.kind === 'frets' ? [] : work.placed.map((i) => r.rack[i] ?? NONE)
/** How far what is in the slot reaches. */
export const reachOf = (r: LuthierRound, work: Work): Length =>
  total([diamondOf(r, work) ?? NONE, ...piecesOf(r, work)])
/** LU-03: whether something so long still goes in after what is there. */
export const hasRoom = (r: LuthierRound, work: Work, more: Length): boolean =>
  r.kind !== 'frets' && compare(plus(reachOf(r, work), more), plus(plain(r.slot * CM), OVER)) <= 0

/** Something in the slot and from where to where it lies: the diamond first, and a piece by its place on the rack. */
export interface Lying {
  readonly piece: number | null
  readonly from: Length
  readonly to: Length
}
export function lying(r: LuthierRound, work: Work): readonly Lying[] {
  if (r.kind === 'frets') return []
  const diamond = diamondOf(r, work)
  const all: Lying[] = diamond ? [{ piece: null, from: NONE, to: diamond }] : []
  for (const piece of work.placed) {
    const from = all.at(-1)?.to ?? NONE
    all.push({ piece, from, to: plus(from, r.rack[piece] ?? NONE) })
  }
  return all
}

// ── the string ──
export const fretsOf = (r: FretRound, work: Work): number =>
  work.placed.reduce((sum, i) => sum + (r.cards[i] ?? 0), 0)
/** Where a fret is along the string, from the nut: 0 to 1, for drawing it. Never for judging. */
export const along = (frets: number): number => 1 - 2 ** (-frets / WHOLE)
/** LU-25: which fret the player is at after each jump. */
export const stops = (r: FretRound, work: Work): readonly number[] =>
  work.placed.map((_, i) => fretsOf(r, { ...work, placed: work.placed.slice(0, i + 1) }))
/** LU-25: what the string is divided by where the jumps are to land. */
export const divisor = (r: FretRound): number => 2 ** (goalFrets(r) / WHOLE)

// ── the paper ──
/** LU-04: the work as it stands, up to the equals sign. `gone`: the roots crossed out. */
export function paper(r: LuthierRound, work: Work, gone = false): readonly Mark[] {
  if (r.kind === 'frets') {
    const jumps = Array.from({ length: r.jumps }, (_, i): Mark => {
      const card = r.cards[work.placed[i] ?? -1]
      return card === undefined ? { kind: 'space', of: 'jump' } : powerMark(card)
    })
    return jumps.flatMap((m, i) => (i ? [signMark('×'), m] : [m]))
  }
  const pieces = piecesOf(r, work).flatMap((p) => [signMark('+'), ...inSum(p, gone)])
  if (r.kind === 'slot') return [...marksOf(r.pearl, gone), ...pieces]
  const picked = work.kind === 'tray' && work.square !== null ? r.squares[work.square] : undefined
  if (!picked) return [{ kind: 'space', of: 'diamond' }, ...pieces]
  const side: Mark = picked.root
    ? { kind: 'root', share: null, of: picked.n, gone: false }
    : { kind: 'number', whole: picked.n, part: null }
  return [side, signMark('×'), rootMark(CM), ...pieces]
}
/** What stands after the equals sign (HS-03). */
export const goalOf = (r: LuthierRound): number => (r.kind === 'frets' ? divisor(r) : r.slot)

// ── the result ──
export type Verdict =
  /** The slot, §3. */
  | 'exact'
  | 'near'
  | 'long'
  | 'short'
  /** LU-23: said that it can't be done, and it can't; or it can. */
  | 'cant'
  | 'can'
  /** LU-25. */
  | 'lands'
  | 'before'
  | 'past'
interface Came {
  readonly right: boolean
  /** The paper up to the equals sign, with the √2s crossed out where they cancel and it fits. */
  readonly marks: readonly Mark[]
  /** HS-03: what it really comes to, after the equals sign after a miss. Null where nothing was made. */
  readonly came: Reading | null
}
export interface SlotOutcome extends Came {
  readonly kind: 'slot'
  readonly verdict: 'exact' | 'near' | 'long' | 'short' | 'cant' | 'can'
  /** The same as `came`, as a whole number and a fraction, where no root is left in it. */
  readonly cameMarks: readonly Mark[] | null
  /** How far past the end it reaches; less than nothing where it falls short. */
  readonly out: Length
  /** LU-10: "about 0.014 cm too long", at the lens. Null where it fits, or nothing was made. */
  readonly note: string | null
}
export interface FretOutcome extends Came {
  readonly kind: 'frets'
  readonly verdict: 'lands' | 'before' | 'past'
  /** Frets past the mark, or short of it where less than nothing. */
  readonly off: number
  /** Why: the jumps as one, 2^(12/12). */
  readonly added: Mark
  readonly stops: readonly number[]
}
export type Outcome = SlotOutcome | FretOutcome

/** LU-23: whether any set is exact. */
export const canBeDone = (r: SlotRound | TrayRound): boolean => exactOf(r).length > 0

function judgeSlot(r: SlotRound | TrayRound, work: Work): SlotOutcome {
  if (work.kind === 'slot' && work.cant) {
    const right = !canBeDone(r)
    return {
      kind: 'slot',
      verdict: right ? 'cant' : 'can',
      right,
      marks: paper(r, work),
      came: null,
      cameMarks: null,
      out: NONE,
      note: null,
    }
  }
  const sum = reachOf(r, work)
  const out = minus(sum, plain(r.slot * CM))
  const way = sign(out)
  const verdict =
    way === 0 ? 'exact' : compare(size(out), NEAR) < 0 ? 'near' : way > 0 ? 'long' : 'short'
  return {
    kind: 'slot',
    verdict,
    right: way === 0,
    marks: paper(r, work, way === 0),
    came: reading(sum),
    cameMarks: sum.r === 0 ? marksOf(sum) : null,
    out,
    note: way === 0 ? null : `${said(reading(size(out)))} cm too ${way > 0 ? 'long' : 'short'}`,
  }
}
export function judge(r: LuthierRound, work: Work): Outcome {
  if (r.kind !== 'frets') return judgeSlot(r, work)
  const frets = fretsOf(r, work)
  const off = frets - goalFrets(r)
  return {
    kind: 'frets',
    verdict: off === 0 ? 'lands' : off < 0 ? 'before' : 'past',
    right: off === 0,
    marks: paper(r, work),
    came: power(frets, 3),
    off,
    added: powerMark(frets),
    stops: stops(r, work),
  }
}
