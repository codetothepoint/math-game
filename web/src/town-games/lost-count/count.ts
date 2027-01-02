// The rules of Lost count (specs/games/w04-port-ledger.md PG-801 to PG-806): Zu counts a thousand crates one by one, loses count
// twice, and then lets AST-3R count them by the hundred.
export const ALL = 1000
/** How many crates one ring of the bell stands for: a layer of them. */
export const HUNDRED = 100
/** Where Zu has got to when AST-3R comes by: from this on, so many different places. */
export const FROM = 641
export const PLACES = 18
/** The last one Zu ever says alone. */
export const UNSURE = 699
export interface Count {
  /** The last crate counted. */
  readonly n: number
  /** How often the count has been lost. */
  readonly lost: number
  /** Whose turn it is to count: Zu's, AST-3R's with the bell, or nobody's, since it is done. */
  readonly who: 'zu' | 'bell' | 'done'
}
/** at: 0 to 1, as Math.random() gives it. */
export const begin = (at: number): Count => ({
  n: FROM + Math.min(PLACES - 1, Math.floor(at * PLACES)),
  lost: 0,
  who: 'zu',
})
const back = (n: number, to: number) => n - (n % to)
/** The next crate. Short of seven hundred Zu isn't sure of one, and goes back to the ten. */
export const next = (c: Count): Count =>
  c.who === 'zu' ? { ...c, n: c.n >= UNSURE ? back(c.n, 10) : c.n + 1 } : c
/** A beep in the middle of it: back to the last ten, then to the last hundred, and then it is the bell's turn. */
export const lose = (c: Count): Count => {
  if (c.who !== 'zu') return c
  const lost = c.lost + 1
  return { n: back(c.n, lost === 1 ? 10 : HUNDRED), lost, who: lost < 3 ? 'zu' : 'bell' }
}
/** A ring of the bell is a hundred more. */
export const ring = (c: Count): Count => {
  if (c.who !== 'bell') return c
  const n = c.n + HUNDRED
  return { ...c, n, who: n < ALL ? 'bell' : 'done' }
}
/** How many layers of the crates are lit: none while Zu counts one by one. */
export const layers = (c: Count): number => (c.who === 'zu' ? 0 : c.n / HUNDRED)
