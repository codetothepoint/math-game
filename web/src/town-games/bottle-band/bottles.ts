// The bottle band's rules (specs/games/w04-hearthbake.md HG-1001 to HG-1004), with no screen.

export const BOTTLES = 8
export const MARKS = 8
/** How full each bottle is, in eighths, from the left: a rising row, fullest first. */
export const NEW: readonly number[] = Array.from({ length: BOTTLES }, (_, i) => MARKS - i)

/** The step of the scale (C4 D4 E4 G4 A4 C5 D5 E5) a bottle sounds: the fuller, the lower. */
export const noteOf = (mark: number): number => MARKS - mark
/** One bottle filled to a mark, or as near to it as there is one. */
export const fill = (all: readonly number[], bottle: number, mark: number): readonly number[] =>
  all.map((was, i) => (i === bottle ? Math.max(1, Math.min(MARKS, Math.round(mark))) : was))

export const write = (all: readonly number[]): string => all.join('')
export const read = (text: string): readonly number[] | null =>
  /^[1-8]{8}$/.test(text) ? Array.from(text, Number) : null
