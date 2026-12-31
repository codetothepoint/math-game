// Everybody who came to see it (specs/stalls/w04-festival-planner.md §3): two rows of the town's people, with their hats on.
import { oval, path } from '../../town-games/draw.ts'
import { villager as anew } from '../town-hall-errands/folk.ts'
import type { Sprites } from '../town-hall-errands/sprites.ts'
import type { Rect } from '../shop/kind.ts'

/** A hat by itself, its brim's middle at 0, 0. */
const hat = (i: number): string => {
  const [fill, ribbon] = (
    [
      ['#f0cf7a', '#d9402f'],
      ['#4b8fdc', '#fff3d6'],
      ['#e8628f', '#fbc231'],
      ['#5da05a', '#fff3d6'],
    ] as const
  )[i % 4] ?? ['#f0cf7a', '#d9402f']
  return (
    path('M-11 0Q-11 -13 0 -13T11 0Z', { fill, w: 2.4 }) +
    path('M-11 -2.4H11', { ink: ribbon, w: 3.4 }) +
    oval(0, 0.6, 19, 4, { fill, w: 2.4 })
  )
}
/** There are only so many of them. */
const known = new Map<string, string>()
function villager(who: number, feel: Feel, kid: boolean): string {
  const key = [who, feel, kid].join()
  const svg =
    known.get(key) ?? anew(who, { pose: feel === 'glad' ? 'cheer' : 'stand', mood: feel, kid })
  known.set(key, svg)
  return svg
}
export type Feel = 'calm' | 'glad' | 'sad'
/** They stand along the bottom of a room; `up` is how far they have come, and `fling` how far their hats have flown and come down. */
export function crowd(
  to: Sprites,
  r: Rect,
  dp: number,
  {
    up,
    feel,
    beat,
    fling,
    seen,
  }: { up: number; feel: Feel; beat: number; fling: number; seen: number },
): void {
  if (up <= 0) return
  const k = Math.min(1.12 * dp, r.h / 86)
  const step = 37 * k
  const front = Math.max(2, Math.floor((r.w - 20 * k) / step))
  const foot = r.y + r.h
  const stand = (row: 0 | 1, i: number): void => {
    const many = row ? front : front - 1
    const id = row * 20 + i
    const x = r.x + r.w / 2 + (i - (many - 1) / 2) * step
    const sway = feel === 'glad' ? Math.abs(Math.sin(beat * 9 + id * 1.7)) * 7 : 0
    const y = foot - (row ? 0 : 23 * k) + (1 - up) * (r.h + 20 * k) - sway * k
    const kid = id % 3 === 1
    // Those with hats of their own keep them on: these have none.
    const who = [1, 2, 3, 0, 9, 8, 15, 7, 16, 10, 14, 17, 21, 22, 23, 24][(id * 5 + 3) % 16] ?? 1
    to.put(
      `folk${String(id)}`,
      x,
      y,
      villager(who, feel, kid),
      k,
      feel === 'sad' ? (id % 2 ? 4 : -4) : 0,
      seen,
    )
    if (id % 2) return
    const high = fling > 0 && fling < 1 ? 4 * fling * (1 - fling) * (92 + ((id * 37) % 60)) : 0
    const side = fling > 0 && fling < 1 ? Math.sin(fling * Math.PI) * (((id * 29) % 30) - 15) : 0
    to.put(
      `hat${String(id)}`,
      x + side * k,
      y - (kid ? 40 : 50) * k - high * k,
      hat(id / 2),
      k * (kid ? 0.84 : 1),
      fling > 0 && fling < 1
        ? fling * 360 * (id % 4 ? 1 : -1)
        : feel === 'sad'
          ? id % 4
            ? 8
            : -8
          : 0,
      seen,
    )
  }
  for (let i = 0; i < front - 1; i++) stand(0, i)
  for (let i = 0; i < front; i++) stand(1, i)
}
