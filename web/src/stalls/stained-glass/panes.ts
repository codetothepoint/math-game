// What a pane of glass is, and what it becomes across a fold line (specs/stalls/w04-stained-glass.md §2). Nothing here draws.
/** How the line lies, in degrees from straight up, the way a clock goes: upright, leaning right, level, leaning left. */
export type Fold = 0 | 45 | 90 | 135
export const FOLDS: readonly Fold[] = [0, 45, 90, 135]
export const COLORS = ['r', 'o', 'y', 'g', 'b', 'v', 'p'] as const
export type Color = (typeof COLORS)[number]
/**
 * A place in the window: `.` has no glass, `r` is a pane of red, and `r2` half a pane of it. The number is the corner that the
 * half fills: 0 at the top left, and on round the way a clock goes.
 */
export type Pane = string
export const EMPTY: Pane = '.'
/** The window is this many panes each way. */
export const N = 6
export const CELLS = N * N

export const colorOf = (p: Pane): Color => p.charAt(0) as Color
/** Which corner a half pane fills, or null for a whole one. */
export const cornerOf = (p: Pane): number | null => (p.length > 1 ? Number(p.charAt(1)) : null)
export const half = (c: string, corner: number): Pane => `${c}${String(((corner % 4) + 4) % 4)}`

/** The place that lands on this one when the window is folded. */
export function twin(k: number, fold: Fold): number {
  const [x, y] = [k % N, Math.floor(k / N)]
  const last = N - 1
  const [a, b] =
    fold === 0
      ? [last - x, y]
      : fold === 90
        ? [x, last - y]
        : fold === 135
          ? [y, x]
          : [last - y, last - x]
  return b * N + a
}
/** What a pane looks like from the other side of the line: a half fills another corner there. */
export function flip(p: Pane, fold: Fold): Pane {
  const c = cornerOf(p)
  if (c === null) return p
  const to = fold === 0 ? c ^ 1 : fold === 90 ? 3 - c : fold === 135 ? 4 - c : 2 - c
  return half(colorOf(p), to)
}
export const matches = (w: readonly Pane[], k: number, fold: Fold): boolean =>
  w[k] === flip(w[twin(k, fold)] ?? EMPTY, fold)
/** The lines along which a window folds onto itself. */
export const foldsOf = (w: readonly Pane[]): Fold[] =>
  FOLDS.filter((f) => w.every((_, k) => matches(w, k, f)))
