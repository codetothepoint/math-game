// The rules of the mouse and the clock (specs/games/w04-cogsworth.md CG-401 to CG-403).
export const HOURS = 12
/** How many it strikes at the next tap, after this many: one more each time, and after twelve one again. */
export const strike = (last: number): number => (last % HOURS) + 1
export const write = (last: number): string => String(last)
export const read = (text: string): number | null =>
  /^([1-9]|1[0-2])$/.test(text) ? Number(text) : null
