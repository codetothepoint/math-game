// The rules of Pen pals (specs/games/w04-port-ledger.md PG-901 to PG-906): for every letter that goes, three come.
export const EACH = 3
/** How many lie there at the end. */
export const MOST = 27
export interface Post {
  /** How many letters are on their way out; while there are, three times as many are on their way back. */
  readonly out: number
  /** How many lie about, waiting for an answer. */
  readonly here: number
  /** A tap came while the gulls were on their way, and counts when they are there. */
  readonly wanted: boolean
}
export const NEW: Post = { out: 0, here: 0, wanted: false }
export const over = (p: Post): boolean => p.here === MOST
/** A tap: everything that lies there is answered, or to begin with the one letter in the slot is posted. */
export const answer = (p: Post): Post =>
  over(p) || p.wanted
    ? p
    : p.out
      ? p.out * EACH < MOST
        ? { ...p, wanted: true }
        : p // the last lot is on its way, and has no answer
      : { out: p.here || 1, here: 0, wanted: false }
/** The gulls are back: three letters for each. */
export const arrive = (p: Post): Post =>
  p.out ? { out: 0, here: p.out * EACH, wanted: p.wanted } : p
/** Where a letter lies: on which house, or about the mailbox, and which of those that lie there. */
export interface Place {
  readonly on: 'gold' | 'rose' | 'lawn' | 'aster'
  readonly part: 'sill' | 'attic' | 'side' | 'step' | 'roof' | 'grass' | 'head'
  readonly n: number
}
const spread = (on: Place['on'], part: Place['part'], many: number): Place[] =>
  Array.from({ length: many }, (_, n) => ({ on, part, n }))
/** The first three on a sill each, the first nine at the nearer house, and all of them wherever there is room. */
export const PLACES: readonly Place[] = [
  { on: 'gold', part: 'sill', n: 1 },
  { on: 'gold', part: 'attic', n: 0 },
  { on: 'gold', part: 'side', n: 1 },
  { on: 'gold', part: 'sill', n: 0 },
  { on: 'gold', part: 'side', n: 0 },
  { on: 'gold', part: 'step', n: 0 },
  { on: 'gold', part: 'sill', n: 2 },
  { on: 'gold', part: 'side', n: 2 },
  { on: 'gold', part: 'step', n: 1 },
  ...spread('lawn', 'grass', 4),
  { on: 'aster', part: 'head', n: 0 },
  ...spread('rose', 'sill', 3),
  ...spread('rose', 'attic', 1),
  ...spread('rose', 'side', 3),
  ...spread('rose', 'step', 2),
  ...spread('rose', 'roof', 4),
]
