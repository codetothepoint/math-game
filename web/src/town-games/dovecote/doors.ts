// The rules of the dovecote (specs/games/w04-cogsworth.md CG-301 to CG-305).
export const DOORS = 12
/** Some of the doors: the open ones, or those a dove waits at. The first is door 1. */
export type Set12 = readonly boolean[]
export const NONE: Set12 = Array.from({ length: DOORS }, () => false)

export interface Cote {
  readonly doves: Set12
  readonly open: Set12
  /** How many rounds have been done. */
  readonly done: number
}
/** Presses the perch under a door (1 to 12): it and every one that many further on swings. */
export const press = (open: Set12, perch: number): Set12 =>
  open.map((o, i) => ((i + 1) % perch === 0 ? !o : o))
export const same = (a: Set12, b: Set12): boolean => a.every((o, i) => o === b[i])
export const home = (c: Cote): boolean => same(c.open, c.doves)
/** The perches to press, from door 1 up, to get from these doors open to those (CG-304). */
export function way(from: Set12, to: Set12): number[] {
  const list: number[] = []
  let now = from
  for (let n = 1; n <= DOORS; n++)
    if (now[n - 1] !== to[n - 1]) {
      list.push(n)
      now = press(now, n)
    }
  return list
}

/** How many perches the next round takes: 1, 2, 2, 3, 3, 4, and then 3 to 5 (CG-303). */
export const takes = (done: number, random: () => number): number =>
  [1, 2, 2, 3, 3, 4][done] ?? 3 + Math.floor(random() * 3)
/** A new set of doves, with every door shut. There is only one way to choose perches for a set, so it takes just that many. */
export function another(random: () => number, { doves: last, done }: Cote): Cote {
  for (;;) {
    const many = takes(done, random)
    const some = new Set<number>()
    // alone, perch 1 has a dove at every door and the last six only at their own: neither is much to find out from
    while (some.size < many)
      some.add(many === 1 ? 2 + Math.floor(random() * 5) : 1 + Math.floor(random() * DOORS))
    const doves = [...some].reduce(press, NONE)
    const n = doves.filter(Boolean).length
    if (n > 1 && n < 9 && !same(doves, last)) return { doves, open: NONE, done }
  }
}
/** The doves are in: the round after this one. */
export const next = (random: () => number, c: Cote): Cote =>
  another(random, { ...c, done: Math.min(c.done + 1, 99) })

/** What someone new to it finds: doves at 4, 8 and 12. */
export const NEW: Cote = { doves: press(NONE, 4), open: NONE, done: 0 }
const bits = (s: Set12): string => s.map((o) => (o ? '1' : '0')).join('')
export const write = ({ doves, open, done }: Cote): string =>
  `${bits(doves)}:${bits(open)}:${String(done)}`
export function read(text: string): Cote | null {
  const [, doves, open, done] = /^([01]{12}):([01]{12}):(\d{1,2})$/.exec(text) ?? []
  if (!doves?.includes('1') || !open) return null
  const set = (s: string): Set12 => [...s].map((c) => c === '1')
  return { doves: set(doves), open: set(open), done: Number(done) }
}
