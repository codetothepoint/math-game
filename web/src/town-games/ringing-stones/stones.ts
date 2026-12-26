// The ringing stones' rules (specs/games/w04-hearthbake.md HG-101 to HG-103), with no screen.

export const STONES = 16
/** The scale every note in town is from (TG-42), two octaves of it: C D E G A. */
export const SCALE = ['C4', 'D4', 'E4', 'G4', 'A4', 'C5', 'D5', 'E5', 'G5', 'A5'] as const
const OCTAVE = 5
const TUNE = [0, 1, 2, 3, 4, 3, 2, 1] as const // C D E G A G E D

/** The step of the scale a stone rings: the tune, then the same an octave higher (HG-102). */
export function noteOf(stone: number): number {
  const half = Math.floor(stone / TUNE.length)
  return (TUNE[stone % TUNE.length] ?? 0) + half * OCTAVE
}
/** The stone under a place seen from the fountain's middle, x east and z south: clockwise from north. */
export function stoneAt(x: number, z: number, inner: number, outer: number): number | null {
  const far = Math.hypot(x, z)
  if (far < inner || far > outer) return null
  const turn = (Math.atan2(x, -z) / (2 * Math.PI) + 1) % 1
  return Math.floor(turn * STONES) % STONES
}
