// The rules of the Square crab (specs/games/w04-compass-point.md CO-501 to CO-503).
/** Half of its square's side. */
export const HALF = 1.05
export const SIDES = 4
type P2 = readonly [x: number, z: number]
/** Its corners, one after another: a quarter of a turn about the middle each time. */
export const CORNERS: readonly P2[] = [[-HALF, HALF], [HALF, HALF], [HALF, -HALF], [-HALF, -HALF]] // prettier-ignore
export interface At {
  readonly p: P2
  /** The way it looks: always out of its square, so that it goes along every side sideways. */
  readonly turn: number
}
/** So many sides along its way: between 0 and 4. At a whole number it is at a corner and has still to turn. */
export function along(sides: number, turned = 1): At {
  const side = Math.min(SIDES - 1, Math.floor(sides))
  const t = sides - side
  const [a, b] = [CORNERS[side] as P2, CORNERS[(side + 1) % SIDES] as P2]
  return {
    p: [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t],
    // it comes from the side before, and turns a square corner
    turn: (side - (1 - turned)) * (Math.PI / 2),
  }
}
export const isRead = (text: string): boolean => text === '1'
