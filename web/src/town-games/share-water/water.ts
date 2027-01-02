// The rules of Share the water (specs/games/w09-growth.md GG-901 to GG-907): gates on a hillside that send the water one way, the other,
// or half to each side.
import { ALL, type Hill, HILLS, type Way } from './hills.ts'

export interface Water {
  readonly hill: number
  readonly gates: readonly Way[]
}
export const WAYS: readonly Way[] = ['l', 's', 'r']
const ways = (text: string): Way[] => [...text].map((c) => WAYS.find((w) => w === c) ?? 's')

export const fresh = (hill: number): Water => ({ hill, gates: ways((HILLS[hill] as Hill).first) })
export const NEW: Water = fresh(0)
export const hillOf = (w: Water): Hill => HILLS[w.hill] ?? (HILLS[0] as Hill)
/** GG-904: the next one, and after the last the first comes round again. */
export const next = (w: Water): Water => fresh((w.hill + 1) % HILLS.length)

/** How much of what comes to a gate goes left. */
export const left = (way: Way): number => (way === 'l' ? 1 : way === 's' ? 0.5 : 0)
/**
 * Where the water runs, given how much of it each gate sends left: what comes to each gate, and to each garden, in eighths.
 * Two runnels that meet run on together.
 */
export function flow(h: Hill, lefts: readonly number[]): { gates: number[]; gardens: number[] } {
  const gates = h.forks.map((_, i) => (i ? 0 : ALL))
  const gardens = h.needs.map(() => 0)
  h.forks.forEach(({ to }, i) => {
    const [all, l] = [gates[i] ?? 0, lefts[i] ?? 0.5]
    for (const [side, t] of to.entries()) {
      const much = all * (side ? 1 - l : l)
      if (typeof t === 'number') gates[t] = (gates[t] ?? 0) + much
      else gardens['ABCD'.indexOf(t)] = (gardens['ABCD'.indexOf(t)] ?? 0) + much
    }
  })
  return { gates, gardens }
}
/** What each garden has, in eighths of all the water. */
export const has = (w: Water): number[] => flow(hillOf(w), w.gates.map(left)).gardens
export const isDone = (w: Water): boolean => {
  const { needs } = hillOf(w)
  return has(w).every((n, i) => n === needs[i])
}
/** GG-902: a gate stands another way. Once every garden has its share they stay as they are. */
export function set(w: Water, gate: number, way: Way): Water {
  if (isDone(w) || w.gates[gate] === undefined || w.gates[gate] === way) return w
  return { ...w, gates: w.gates.map((g, i) => (i === gate ? way : g)) }
}
/** And what a tap does: the next of its three ways. */
export const turn = (w: Water, gate: number): Water => {
  const way = w.gates[gate]
  return way ? set(w, gate, WAYS[(WAYS.indexOf(way) + 1) % WAYS.length] as Way) : w
}

/** So many eighths of the water, as they are written: 3/8, 1/4, none and all. */
export function share(eighths: number): string {
  if (eighths === 0) return 'none'
  const by = [8, 4, 2, 1].find((d) => eighths % d === 0) ?? 1
  return by === ALL ? 'all' : `${String(eighths / by)}/${String(ALL / by)}`
}

/** Kept as `hillside:gates`, each gate a letter (GG-907). */
export const write = (w: Water): string => `${String(w.hill)}:${w.gates.join('')}`
export function read(text: string): Water | null {
  const [, hill, gates = ''] = /^(\d):([lsr]+)$/.exec(text) ?? []
  const h = HILLS[Number(hill)]
  return hill !== undefined && h && gates.length === h.forks.length
    ? { hill: Number(hill), gates: ways(gates) }
    : null
}
