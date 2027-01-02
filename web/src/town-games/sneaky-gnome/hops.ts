// The rules of The sneaky gnome (specs/games/w04-compass-point.md CO-1001 to CO-1004): a gnome on his way to tea, who goes only when nobody
// is looking.
/** How many hops he goes each time. */
export const HOPS = [1, 2, 4, 8] as const
/** The stop where his friends are. */
export const TEA = HOPS.length
/** How many hops he has gone in all when he is at that stop. */
export const after = (stop: number): number => HOPS.slice(0, stop).reduce((n, h) => n + h, 0)
export const ALL = after(TEA)
/** For how long he has to have been on the screen before he goes when he is off it, and off it before he does, in seconds. */
export const SEEN = 0.6
export const AWAY = 1.4

export interface Gnome {
  /** How many times he has gone. */
  readonly stop: number
  /** How long he has been in view at this stop. */
  readonly seen: number
  /** And how long neither he nor any of his next way has been. */
  readonly away: number
}
export const NEW: Gnome = { stop: 0, seen: 0, away: 0 }
const at = (stop: number): Gnome => ({ stop, seen: 0, away: 0 })

/** He goes the next of his ways: AST-3R is looking at the sea. */
export const go = (g: Gnome): Gnome => (g.stop < TEA ? at(g.stop + 1) : g)
/**
 * Time goes by. here: he is on the screen. way: any of the way he goes next is, where he stands and where he would stop included.
 * He goes only if he has been seen where he is, and then nothing of it has been in view for a while.
 */
export function watch(
  g: Gnome,
  secs: number,
  { here, way }: { here: boolean; way: boolean },
): Gnome {
  if (g.stop >= TEA) return g
  if (here || way) return { ...g, seen: here ? g.seen + secs : g.seen, away: 0 }
  if (g.seen < SEEN) return g
  const away = g.away + secs
  return away < AWAY ? { ...g, away } : go(g)
}

/** What he says when he is tapped, and what is said at tea. */
export const WHALE = 'Ooh! Look, a whale!'
export const FOUND_US = 'You found us! Just in time for tea.'
export const MORE = 'More tea?'
export const CHEERS = 'Cheers!'
/** Where he stands still, as a screen reader is told. */
export const WHERE = [
  'by the door of the cottage',
  'at the corner of the cottage',
  'round the side of the cottage',
  'behind the garden fence',
  'at a tea party under a tree',
] as const
