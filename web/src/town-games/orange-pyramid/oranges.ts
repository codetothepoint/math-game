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

const NEAR = 0.95
const REACH = 1.05
/**
 * Where the oranges come to rest, seen from the crate's middle. `free` says whether an orange may be at a place; its whole way
 * there has to be free too. One with nowhere to go gets null, and only jumps where it is.
 */
export function tumble(
  free: (x: number, z: number) => boolean,
  random: () => number = Math.random,
): (readonly [x: number, z: number] | null)[] {
  const rest: (readonly [number, number])[] = []
  return STACK.map((from) => {
    for (let tries = 0; tries < 90; tries++) {
      const a = random() * 2 * Math.PI
      const far = NEAR + REACH * random()
      const [x, z] = [Math.sin(a) * far, Math.cos(a) * far]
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

/** How high it is over the ground and how far along, t from 0 to 1: up and over the edge, three bounces, and a roll. */
export function fall(from: number, t: number): { readonly along: number; readonly y: number } {
  const along = 1 - (1 - t) ** 2.2
  const up = (v: number, high: number): number => 4 * high * v * (1 - v)
  let y = R
  if (t < 0.4) {
    const v = t / 0.4
    y = from + (R - from) * v * v + up(v, 0.28)
  } else if (t < 0.65) y = R + up((t - 0.4) / 0.25, 0.32)
  else if (t < 0.8) y = R + up((t - 0.65) / 0.15, 0.1)
  return { along, y }
}
