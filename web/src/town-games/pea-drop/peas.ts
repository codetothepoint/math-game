// The pea drop's rules (specs/games/w04-hearthbake.md HG-1101 to HG-1104), with no screen.

export const ROWS = 8
export const JARS = ROWS + 1
export const FULL = 36
export interface Peas {
  /** The peas in each jar, those still in the air on their way to it included. */
  readonly jars: readonly number[]
  /** How high the last pile was, where the chalk line is. */
  readonly line: readonly number[] | null
}
const none: readonly number[] = Array.from({ length: JARS }, () => 0)
export const NEW: Peas = { jars: none, line: null }

/** One pea's way down: right or not at each row, by chance alone. */
export const way = (random: () => number = Math.random): readonly boolean[] =>
  Array.from({ length: ROWS }, () => random() < 0.5)
/** The jar it lands in, from the left: how often it went right. */
export const jarOf = (turns: readonly boolean[]): number => turns.filter(Boolean).length

/** One pea more in a jar. Where that fills it, the pile is over: its line is drawn and the jars are empty again. */
export function add(
  p: Peas,
  jar: number,
): { readonly peas: Peas; readonly pile: readonly number[] | null } {
  const jars = p.jars.map((n, i) => (i === jar ? n + 1 : n))
  return (jars[jar] ?? 0) < FULL
    ? { peas: { ...p, jars }, pile: null }
    : { peas: { jars: none, line: jars }, pile: jars }
}

export const write = (p: Peas): string => JSON.stringify({ v: 1, ...p })
export function read(text: string): Peas | null {
  try {
    const o = JSON.parse(text) as { v?: unknown; jars?: unknown; line?: unknown } | null
    const pile = (x: unknown, most: number): x is number[] =>
      Array.isArray(x) &&
      x.length === JARS &&
      x.every((n) => Number.isInteger(n) && n >= 0 && n <= most)
    if (o?.v !== 1 || !pile(o.jars, FULL - 1)) return null
    if (o.line !== null && !pile(o.line, FULL)) return null
    return { jars: o.jars, line: o.line }
  } catch {
    return null
  }
}
