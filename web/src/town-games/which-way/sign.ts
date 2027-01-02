// The rules of "Which way to the sea?" (specs/games/w04-compass-point.md CO-801 to CO-805): a signpost that turns, and a flag.
/** Which way the arm points, from one quarter of a turn to the next. As the town is found it is the first, where the sea is. */
export const WAYS = ['east', 'south', 'west', 'north'] as const
export type Way = (typeof WAYS)[number]
/** The push that brings the flag out. The arm swings the last quarter back to the sea by itself. */
export const ENOUGH = 3
/** How long the flag is out at the most, in seconds. */
export const LONGEST = 90

export interface Sign {
  /** How many quarters it has been turned. */
  readonly turned: number
  readonly flag: boolean
}
export const NEW: Sign = { turned: 0, flag: false }

export const way = (s: Sign): Way => WAYS[s.turned % WAYS.length] ?? 'east'
/** One push turns it a quarter of the way round, to the right. It doesn't count while the flag is out. */
export const push = (s: Sign): Sign => (s.flag ? s : { ...s, turned: s.turned + 1 })
/** Elijah has seen enough: the flag comes out, and the arm goes on round until it points to the sea again. */
export const hand = (s: Sign): Sign =>
  s.flag || s.turned < ENOUGH
    ? s
    : { turned: Math.ceil(s.turned / WAYS.length) * WAYS.length, flag: true }
export type End = 'sea' | 'walk'
/** How the flag's outing ends: at the sea once they have caught up, or by the clock. Null while it goes on. */
export const ends = (s: Sign, atSea: boolean, secs: number): End | null =>
  !s.flag ? null : atSea ? 'sea' : secs >= LONGEST ? 'walk' : null

/** What one of them says on setting off, each time the arm has turned. */
export const OFF: Readonly<Record<Way, string>> = {
  east: 'The sea! Off we go.',
  south: 'Ah, the sea is that way!',
  west: 'Oh, it’s that way now!',
  north: 'This way, then!',
}
/** And where they stop, at what is really there. */
export const THERE: Readonly<Record<Way, string>> = {
  east: 'The sea!',
  south: 'No sea here. Lovely kites, though!',
  west: 'No sea here. Look at all the colors!',
  north: 'No sea here. Hello, cat!',
}
