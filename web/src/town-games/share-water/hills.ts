// The eight hillsides of Share the water (specs/games/w09-growth.md GG-901, GG-904), from one fork to six.
/** Which way a gate sends its water: all to the left, half to each side, or all to the right. */
export type Way = 'l' | 's' | 'r'
/** Where a runnel goes: to another fork, by its number, or to a garden. */
export type To = number | 'A' | 'B' | 'C' | 'D'

export interface Hill {
  /** From the top down: how far down each fork is, and where its two runnels go. A runnel only ever goes to a row further down. */
  readonly forks: readonly {
    readonly row: 0 | 1 | 2
    readonly to: readonly [left: To, right: To]
  }[]
  /** What each garden needs, from left to right, in eighths of all the water. */
  readonly needs: readonly number[]
  /** How its gates stand at first. */
  readonly first: string
}
export const ALL: number = 8
const fork = (row: 0 | 1 | 2, left: To, right: To): Hill['forks'][number] => ({ row, to: [left, right] }) // prettier-ignore

const ONE = [fork(0, 'A', 'B')]
const TWO = [fork(0, 'A', 1), fork(1, 'B', 'C')]
const THREE = [fork(0, 1, 2), fork(1, 'A', 'B'), fork(1, 'B', 'C')]
const STAIRS = [fork(0, 'A', 1), fork(1, 'B', 2), fork(2, 'C', 'D')]
const FOUR = [fork(0, 1, 2), fork(1, 'A', 3), fork(1, 3, 'D'), fork(2, 'B', 'C')]
const FIVE = [fork(0, 1, 2), fork(1, 'A', 3), fork(1, 3, 4), fork(2, 'B', 'C'), fork(2, 'C', 'D')]
const SIX = [fork(0, 1, 2), fork(1, 3, 4), fork(1, 4, 5), fork(2, 'A', 'B'), fork(2, 'B', 'C'), fork(2, 'C', 'D')] // prettier-ignore

export const HILLS: readonly Hill[] = [
  { forks: ONE, needs: [4, 4], first: 'l' },
  { forks: TWO, needs: [4, 2, 2], first: 'rl' },
  { forks: THREE, needs: [2, 2, 4], first: 'lls' },
  { forks: STAIRS, needs: [4, 2, 1, 1], first: 'rlr' },
  { forks: FOUR, needs: [4, 1, 1, 2], first: 'rlsl' },
  { forks: FIVE, needs: [2, 1, 3, 2], first: 'lrsrl' },
  { forks: SIX, needs: [1, 3, 3, 1], first: 'rllrlr' },
  { forks: SIX, needs: [2, 3, 1, 2], first: 'lrsrll' },
]
