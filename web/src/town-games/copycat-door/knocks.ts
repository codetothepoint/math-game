// The rules of the copycat door (specs/games/w04-hearthbake.md HG-1801 to HG-1804): twice as many come back, until it is too much.
/** After the last knock, how long it waits before it answers, in seconds. */
export const WAIT = 0.8
/** So many knocks at once, or so many goes, and the one inside has had enough. */
export const TOO_MANY = 5
export const LAST_GO = 4
/** What goes on and on is this many, closer and closer. */
export const ON_AND_ON = 16
export interface Answer {
  readonly knocks: number
  /** Then the door opens. */
  readonly gives: boolean
}
/** What comes back for so many knocks, on the how manieth go (from 1). */
export const answer = (knocks: number, go: number): Answer =>
  knocks >= TOO_MANY || go >= LAST_GO
    ? { knocks: ON_AND_ON, gives: true }
    : { knocks: 2 * knocks, gives: false }
/** How long after the one before each of them comes, in seconds. */
export const gap = (i: number, { gives }: Answer): number =>
  gives ? Math.max(0.09, 0.3 - i * 0.018) : 0.27
