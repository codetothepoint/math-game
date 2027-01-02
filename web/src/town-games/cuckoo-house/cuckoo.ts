// The rules of the cuckoo house (specs/games/w04-cogsworth.md CG-1201 to CG-1204): one more window opens every time.
/** So many windows, and so many times until it starts again. */
export const ALL = 4
export interface House {
  /** Which time this is, or was last: 0 before the first. */
  readonly time: number
  readonly going: boolean
  /** Taps that came while it was going, and come after. */
  readonly waiting: number
}
export const NEW: House = { time: 0, going: false, waiting: 0 }
const begin = (time: number, waiting: number): House => ({
  time: (time % ALL) + 1,
  going: true,
  waiting,
})
/** No more wait than there are times to come until the fourth, or after that than one. */
export const room = (time: number): number => (time < ALL ? ALL - time : 1)
export const tap = (h: House): House =>
  h.going ? { ...h, waiting: Math.min(room(h.time), h.waiting + 1) } : begin(h.time, h.waiting)
/** Everything has closed: the next time, if a tap waits for it, or else it is still. */
export const closed = (h: House): House =>
  h.waiting ? begin(h.time, h.waiting - 1) : h.time === ALL ? NEW : { ...h, going: false }
/** Who comes out this time, by window, one after another: three are birds', and the last is whose house it is. */
export const WHOSE = ['bird', 'bird', 'bird', 'theirs'] as const
export const opens = (time: number): readonly number[] => Array.from({ length: time }, (_, i) => i)
/** For a screen reader. */
export const say = (time: number): string =>
  time === 1
    ? 'A pair of shutters opens, and out pops a wooden cuckoo. Cuckoo!'
    : time < ALL
      ? `${time === 2 ? 'Two' : 'Three'} wooden cuckoos pop out, one after another. Cuckoo!`
      : 'Three wooden cuckoos pop out, one after another, and then the window under the roof opens.'
