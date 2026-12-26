// The one-sided belt's rules (specs/games/w04-hearthbake.md HG-401 to HG-403), with no screen. The belt runs over an upper and a
// lower wheel and is given a half twist on its way down the left side. u counts laps along its middle: one lap on, the same place
// is reached on the other side.

export const WHEEL = 0.27
/** From the middle of the belt's run to each wheel's middle. */
export const HALF = 0.52
export const LAP = 4 * HALF + 2 * Math.PI * WHEEL
/** Chalk dots to a lap. */
export const DOTS = 44
/** Four laps, and everything is as it was: chalk one side, chalk the other, wipe one, wipe the other. */
export const LAPS = 4

type V = readonly [number, number, number]
export interface Place {
  /** On the belt's middle line, seen from the middle between the wheels: x across, y up, z along the axles. */
  readonly at: V
  /** The way the lap goes, out from the side one is on, and across the belt. */
  readonly on: V
  readonly out: V
  readonly side: V
}
/** Halfway up the right side, going up, on the outside: that is where the ladybug lives, seen from in front on either side. */
export function place(u: number): Place {
  const lap = Math.floor(u)
  const s = (u - lap) * LAP
  const bend = Math.PI * WHEEL
  const turned = lap % 2 === 0 ? 1 : -1
  let at: V
  let a: number // the way out from the loop, as an angle from the right
  let twist = 0
  if (s < HALF) [at, a] = [[WHEEL, s, 0], 0]
  else if (s < HALF + bend) {
    a = (s - HALF) / WHEEL
    at = [Math.cos(a) * WHEEL, HALF + Math.sin(a) * WHEEL, 0]
  } else if (s < 3 * HALF + bend) {
    const t = (s - HALF - bend) / (2 * HALF)
    a = Math.PI
    at = [-WHEEL, HALF - t * 2 * HALF, 0]
    twist = Math.PI * t * t * (3 - 2 * t)
  } else if (s < 3 * HALF + 2 * bend) {
    a = Math.PI + (s - 3 * HALF - bend) / WHEEL
    at = [Math.cos(a) * WHEEL, -HALF + Math.sin(a) * WHEEL, 0]
    twist = Math.PI
  } else {
    a = 2 * Math.PI
    at = [WHEEL, s - LAP, 0]
    twist = Math.PI
  }
  const [c, n] = [Math.cos(twist) * turned, Math.sin(twist) * turned]
  const on: V = [-Math.sin(a), Math.cos(a), 0]
  const outward: V = [Math.cos(a), Math.sin(a), 0]
  // turned about the way it goes
  const out: V = [outward[0] * c, outward[1] * c, n]
  const side: V = [-outward[0] * n, -outward[1] * n, c]
  return { at, on, out, side }
}

/** The dots showing when the ladybug is `t` of the way round its lap: from which, and up to which, of both laps' worth. */
export function chalk(lap: number, t: number): readonly [from: number, to: number] {
  const n = Math.floor(t * DOTS)
  const at = [
    [0, n],
    [0, DOTS + n],
    [n, 2 * DOTS],
    [DOTS + n, 2 * DOTS],
  ] as const
  return at[lap % LAPS] ?? at[0]
}

export const write = String
export const read = (text: string): number | null => (/^[0-3]$/.test(text) ? Number(text) : null)
