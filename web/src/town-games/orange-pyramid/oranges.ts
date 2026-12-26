// The orange pyramid's rules (specs/games/w04-hearthbake.md HG-301, HG-302), with no screen: where each orange sits, where it may
// roll, and how it gets there and back.

export const R = 0.15
/** Squares of 9, 4 and 1. */
export const SIDES = [3, 2, 1] as const
export interface Spot {
  readonly x: number
  readonly y: number
  readonly z: number
}
/** Each orange's place in the stack, its middle seen from the middle of the crate's top; the bottom layer first. */
export const STACK: readonly (Spot & { readonly layer: number })[] = SIDES.flatMap((side, layer) =>
  Array.from({ length: side * side }, (_, i) => ({
    x: ((i % side) - (side - 1) / 2) * 2 * R,
    y: R + layer * R * Math.SQRT2, // in the hollows of the four below
    z: (Math.floor(i / side) - (side - 1) / 2) * 2 * R,
    layer,
  })),
)

/** The crate it stands on: half its width, and how high its top is. */
export const CRATE = { half: 0.52, high: 0.32 } as const
const NEAR = 0.95
const REACH = 1.05
const CLEAR = CRATE.half + R + 0.01

/**
 * Where the oranges come to rest, seen from the crate's middle. `free` says whether an orange may be at a place; its whole way
 * there has to be free too. Each goes off the side it is nearest. One with nowhere to go gets null, and only jumps where it is.
 */
export function tumble(
  free: (x: number, z: number) => boolean,
  random: () => number = Math.random,
): (readonly [x: number, z: number] | null)[] {
  const rest: (readonly [number, number])[] = []
  return STACK.map((from) => {
    const out = Math.hypot(from.x, from.z) > 0.1 ? Math.atan2(from.x, from.z) : null
    for (let tries = 0; tries < 160; tries++) {
      // its own way first, and if that is full, any
      const wide = out === null || tries > 60 ? 2 : 0.8
      const a = (out ?? 0) + (random() - 0.5) * Math.PI * wide
      const far = NEAR + REACH * random()
      const [x, z] = [Math.sin(a) * far, Math.cos(a) * far]
      if (Math.max(Math.abs(x), Math.abs(z)) < CLEAR + 0.1) continue
      if (rest.some(([u, v]) => Math.hypot(u - x, v - z) < R * 2.1)) continue
      let clear = free(x, z)
      for (let t = 0.3; clear && t < 1; t += 0.05)
        clear = free(from.x + (x - from.x) * t, from.z + (z - from.z) * t)
      if (!clear) continue
      rest.push([x, z])
      return [x, z] as const
    }
    return null
  })
}

const EASE = 2.2
/** When it has come far enough out to be past the crate's edge, as a part of its fall. */
export function past(from: Spot, to: readonly [x: number, z: number]): number {
  const [dx, dz] = [to[0] - from.x, to[1] - from.z]
  const reach = (a: number, d: number): number => (d === 0 ? 1 : (Math.sign(d) * CLEAR - a) / d)
  const along = Math.max(0, Math.min(1, reach(from.x, dx), reach(from.z, dz)))
  return 1 - (1 - along) ** (1 / EASE)
}
/**
 * How high its middle is over the ground and how far along it is, t from 0 to 1: up, over the edge (which it is past at `edge`),
 * three bounces and a roll.
 */
export function fall(
  from: number,
  t: number,
  edge = 0,
): { readonly along: number; readonly y: number } {
  const along = 1 - (1 - t) ** EASE
  const up = (v: number, high: number): number => 4 * high * v * (1 - v)
  const land = Math.max(0.4, edge / 0.76)
  const [one, two] = [land + (1 - land) * 0.42, land + (1 - land) * 0.67]
  let y = R
  if (t < land) {
    const v = t / land
    y = from + (R - from) * v * v + up(v, 0.3)
  } else if (t < one) y = R + up((t - land) / (one - land), 0.3)
  else if (t < two) y = R + up((t - one) / (two - one), 0.1)
  return { along, y }
}
