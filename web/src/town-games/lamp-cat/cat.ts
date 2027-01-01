// The rules of Cat and the light (specs/games/w04-compass-point.md CO-401 to CO-403).
export type P2 = readonly [x: number, z: number]
/** How many times it pounces before the light comes to rest. */
export const POUNCES = 5
/** How far from the middle of its lawn the light goes, and how far round from one place to the next, in parts of a turn. */
export const FAR = 1.75
const STEP = 0.38
/**
 * Where the light goes in one chase, round the middle of the lawn, and home at the end, which is where the cat sits down on it. It keeps
 * clear of `me`, who may be on the lawn as well.
 */
export function places(home: P2, me: P2, first = 0): P2[] {
  const all: P2[] = []
  let a = first
  while (all.length < POUNCES - 1) {
    a += STEP
    const near = (b: number): P2 => {
      const r = FAR * (0.78 + 0.22 * Math.cos(b * 9))
      return [Math.sin(b * 2 * Math.PI) * r, Math.cos(b * 2 * Math.PI) * r]
    }
    let p = near(a)
    for (let i = 0; i < 8 && Math.hypot(p[0] - me[0], p[1] - me[1]) < 0.95; i++) p = near((a += 0.125)) // prettier-ignore
    all.push(p)
  }
  return [...all, home]
}
/** Kept: that it has been found. */
export const isRead = (text: string): boolean => text === '1'
