// The silly seesaw's rules (specs/games/w04-hearthbake.md HG-1501 to HG-1506), with no screen.

/** The hen, the cat, the pumpkin and the goat, and what each weighs. */
export const WHO = ['hen', 'cat', 'pumpkin', 'goat'] as const
export const WEIGHS = [1, 2, 4, 8] as const
export const LOOKS = ['trunk', 'snowman', 'tuba', 'cow'] as const
/** The first loads weigh this much at most (HG-1504). */
const EASY = [3, 7]
export const HEAVIEST = 15
/** From this far over the load flies up (HG-1503). */
export const FLING = 4

export interface Seesaw {
  readonly load: number
  /** How the load looks, which says nothing of its weight. */
  readonly look: number
  readonly on: readonly boolean[]
  /** How many of the first three loads have been balanced. */
  readonly first: number
}

export const weightOf = (on: readonly boolean[]): number =>
  WEIGHS.reduce((sum, w, i) => sum + (on[i] ? w : 0), 0)
/** How much heavier the four's end is. */
export const over = (s: Seesaw): number => weightOf(s.on) - s.load

const none = WHO.map(() => false)
const pick = (n: number, not: number, random: () => number): number => {
  const all = Array.from({ length: n }, (_, i) => i).filter((i) => i !== not)
  return all[Math.min(all.length - 1, Math.floor(random() * all.length))] ?? 0
}
export const fresh = (random: () => number = Math.random): Seesaw => ({
  load: 1 + pick(EASY[0] ?? 3, -1, random),
  look: pick(LOOKS.length, -1, random),
  on: none,
  first: 0,
})
/** The load that comes after one that has been balanced; the four are off again. */
export function after(s: Seesaw, random: () => number = Math.random): Seesaw {
  const first = Math.min(3, s.first + 1)
  return {
    load: 1 + pick(EASY[first] ?? HEAVIEST, s.load - 1, random),
    look: pick(LOOKS.length, s.look, random),
    on: none,
    first,
  }
}

/** One of the four gets on, or off. */
export function step(
  s: Seesaw,
  who: number,
): { readonly seesaw: Seesaw; readonly came: 'tilt' | 'fling' | 'balance' } {
  const seesaw = { ...s, on: s.on.map((on, i) => (i === who ? !on : on)) }
  const by = over(seesaw)
  if (by === 0) return { seesaw, came: 'balance' }
  return { seesaw, came: seesaw.on[who] && by >= FLING ? 'fling' : 'tilt' }
}

export const write = (s: Seesaw): string => JSON.stringify({ v: 1, ...s })
export function read(text: string): Seesaw | null {
  try {
    const o = JSON.parse(text) as Record<string, unknown> | null
    const whole = (x: unknown, from: number, to: number): x is number =>
      Number.isInteger(x) && (x as number) >= from && (x as number) <= to
    if (o?.v !== 1 || !whole(o.load, 1, HEAVIEST) || !whole(o.look, 0, LOOKS.length - 1))
      return null
    const on = o.on
    if (!whole(o.first, 0, 3) || !Array.isArray(on) || on.length !== WHO.length) return null
    if (!on.every((v) => typeof v === 'boolean')) return null
    const s = { load: o.load, look: o.look, on: on as boolean[], first: o.first }
    return over(s) === 0 ? null : s // balanced, the next load has come already
  } catch {
    return null
  }
}
