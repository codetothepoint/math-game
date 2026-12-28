// The rules of leftovers for the cat (specs/games/w04-port-ledger.md PG-201 to PG-206).
export const FISH = [12, 40] as const
export const WANTS = [1, 5] as const
export const GULLS = [2, 9] as const

export interface Lunch {
  readonly fish: number
  readonly want: number
  readonly gulls: number
}
/** The crate the owner's sketch began with. */
export const NEW: Lunch = { fish: 23, want: 3, gulls: 2 }

export const each = ({ fish, gulls }: Lunch): number => Math.floor(fish / gulls)
export const left = ({ fish, gulls }: Lunch): number => fish % gulls
export const fed = (l: Lunch): boolean => left(l) === l.want
/** The numbers of gulls that leave the cat what it wants. */
export const flocks = (fish: number, want: number): number[] =>
  Array.from({ length: GULLS[1] - GULLS[0] + 1 }, (_, i) => GULLS[0] + i).filter(
    (n) => fish % n === want,
  )
/** One or two of them, and never two gulls, which are there to begin with. */
export const fair = (fish: number, want: number): boolean => {
  const n = flocks(fish, want)
  return n.length > 0 && n.length < 3 && !n.includes(2)
}
/** One gull more, or one fewer, where there is room. */
export const come = (l: Lunch, by: number): Lunch => ({
  ...l,
  gulls: Math.max(GULLS[0], Math.min(GULLS[1], l.gulls + by)),
})
const span = ([a, b]: readonly [number, number]): number[] =>
  Array.from({ length: b - a + 1 }, (_, i) => a + i)
export const CRATES = span(FISH).flatMap((fish) =>
  span(WANTS)
    .filter((want) => fair(fish, want))
    .map((want) => ({ fish, want })),
)
/** Another crate, with two gulls to begin with. */
export function next(random: () => number, not: Lunch): Lunch {
  const some = CRATES.filter((c) => c.fish !== not.fish)
  return { ...(some[Math.floor(random() * some.length)] ?? NEW), gulls: GULLS[0] }
}

export const write = (l: Lunch): string => `${String(l.fish)}:${String(l.want)}:${String(l.gulls)}`
export function read(text: string): Lunch | null {
  const m = /^(\d{2}):(\d):(\d)$/.exec(text)
  if (!m) return null
  const [fish, want, gulls] = [Number(m[1]), Number(m[2]), Number(m[3])]
  return CRATES.some((c) => c.fish === fish && c.want === want) && gulls >= GULLS[0]
    ? { fish, want, gulls }
    : null
}
