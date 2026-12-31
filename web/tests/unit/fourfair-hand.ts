// What the tests of Fourfair's puzzles up close share: the windows, and drags as a browser tells them.
import { type open, screen } from './up-close.ts'

export const SHAPES = [
  [927, 400],
  [830, 830],
  [400, 860],
  [360, 780],
  [1180, 820],
  [1000, 900],
  [900, 1000],
] as const
export const EACH = SHAPES.map((s) => [s] as const)
export const POINTERS = ['mouse', 'touch'] as const
export type Game = ReturnType<typeof open>
export type At = readonly [x: number, y: number]
export const middle = (k: { x: number; y: number }): [number, number] => [k.x, k.y]
/** A drag as a browser tells it: where it went, and how it ended. `flick`: only one movement is told, or none. */
export function pull(
  g: Game,
  from: At,
  to: At,
  how: { type?: string; flick?: 0 | 1; end?: 'up' | 'cancel' } = {},
): void {
  // prettier-ignore
  const more = { pointerType: how.type ?? 'touch' }
  const mid = (t: number): At => [from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t]
  g.send('down', ...from, more)
  if (how.flick === undefined) for (let i = 1; i <= 6; i++) g.send('move', ...mid(i / 6), more)
  if (how.flick === 1) g.send('move', ...mid(0.4), more)
  g.send(how.end ?? 'up', ...to, more)
}
export const turn = (w: number, h: number): void => {
  screen.size = [w, h]
  dispatchEvent(new Event('resize'))
}

/** Those of many that a window tries, so that all the windows together try them all. */
export const share = <T>(all: readonly T[], size: readonly number[]): T[] =>
  all.filter((_, i) => i % SHAPES.length === SHAPES.findIndex((s) => s.join() === size.join()))
/** Every way to put one from each list together. */
export const each = <A, B, C, D>(
  a: readonly A[],
  b: readonly B[],
  c: readonly C[],
  d: readonly D[],
): (readonly [A, B, C, D])[] =>
  a.flatMap((w) => b.flatMap((x) => c.flatMap((y) => d.map((z) => [w, x, y, z] as const))))
export const FLICKS = [undefined, 1, 0] as const
