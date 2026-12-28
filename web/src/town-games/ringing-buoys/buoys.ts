// The rules of the ringing buoys (specs/games/w04-port-ledger.md PG-501 to PG-504).
/** How many beats go by from one ring of each to the next. */
export const BEATS = [3, 4] as const
/** The first beat both ring on, which brings the whale. */
export const TOGETHER = 12
/** Whether the nearer buoy, and the farther one, ring on this beat. */
export const rings = (beat: number): readonly [boolean, boolean] => [
  beat > 0 && beat % BEATS[0] === 0,
  beat > 0 && beat % BEATS[1] === 0,
]
/** Found is all there is to keep. */
export const read = (text: string): true | null => (text === '1' ? true : null)
