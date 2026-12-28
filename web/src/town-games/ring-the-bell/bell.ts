// The rules of ring the bell (specs/games/w09-growth.md GG-201 to GG-207). Every height is in centimeters.
/** How high the ball can be dropped from, and by how much one step moves it. */
export const DROP = [8, 200] as const
export const STEP = 4
/** Where it waits in front of a new bell. */
export const START = 60
export const BOUNCES = [2, 3, 4] as const
/** Low enough for a 4th bounce, and high enough for one that stays under it to be seen to. */
export const BELL = [8, 48] as const
/** The height that rings a bell is never lower than this. */
export const LOW = 64

export interface Bench {
  readonly bounce: number
  readonly bell: number
  readonly from: number
}
/** The bell the owner's sketch began with. */
export const NEW: Bench = { bounce: 3, bell: 20, from: START }

/** How high the nth bounce goes: half as high as the one before. */
export const height = (from: number, n: number): number => from / 2 ** n
/**
 * How high the nth bounce is drawn. The one the card asks for, where it misses the bell by less than `least`, is drawn that far off, so
 * that it is seen to miss (GG-205); those after it are half of that.
 */
export function seen(b: Bench, n: number, least: number): number {
  if (n > b.bounce) return seen(b, b.bounce, least) / 2 ** (n - b.bounce)
  const h = height(b.from, n)
  const off = h - b.bell
  if (n < b.bounce || off === 0 || Math.abs(off) >= least) return h
  return b.bell + Math.sign(off) * least
}
export const rings = (b: Bench): boolean => height(b.from, b.bounce) === b.bell
/** The one height that rings it. */
export const answer = (b: Pick<Bench, 'bounce' | 'bell'>): number => b.bell * 2 ** b.bounce

export const BELLS = BOUNCES.flatMap((bounce) =>
  Array.from({ length: BELL[1] - BELL[0] + 1 }, (_, i) => ({ bounce, bell: BELL[0] + i })),
).filter((b) => answer(b) >= LOW && answer(b) <= DROP[1])

/** The ball held as near to this height as it can be. */
export const hold = (b: Bench, from: number): Bench => ({
  ...b,
  from: Math.max(DROP[0], Math.min(DROP[1], Math.round(from / STEP) * STEP)),
})
export function next(random: () => number, not: Bench): Bench {
  const some = BELLS.filter((b) => b.bounce !== not.bounce || b.bell !== not.bell)
  return { ...(some[Math.floor(random() * some.length)] ?? NEW), from: START }
}

export const write = (b: Bench): string => [b.bounce, b.bell, b.from].join(':')
export function read(text: string): Bench | null {
  const m = /^(\d):(\d{1,2}):(\d{1,3})$/.exec(text)
  if (!m) return null
  const b = { bounce: Number(m[1]), bell: Number(m[2]), from: Number(m[3]) }
  return BELLS.some((o) => o.bounce === b.bounce && o.bell === b.bell) &&
    hold(b, b.from).from === b.from
    ? b
    : null
}
