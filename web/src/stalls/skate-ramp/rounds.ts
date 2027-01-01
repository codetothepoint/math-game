// specs/stalls/w04-skate-ramp.md §4: how steep each ramp has to be, the wedges there are for it, and what comes of those a
// player stacks. Every angle is a whole number of degrees.
import type { Level } from '../shop/climb.ts'
import type { Rounds } from '../shop/state.ts'

/** The wedge with no number (SK-22, SK-23): it makes a square corner or a straight edge with the ones that are known. */
export interface Mystery {
  readonly i: number
  readonly whole: 90 | 180
  readonly known: readonly number[]
}
export interface Job {
  readonly id: string
  /** How steep each ramp has to be. The second one is the right one of level 5, and is the other way round. */
  readonly needs: readonly number[]
  /** What is there already, and stays. */
  readonly rock: number
  readonly rack: readonly number[]
  readonly mystery: Mystery | null
}
/** SK-05: how steep a ramp can be. One may lean back past straight up as far as there is room for it in every window, which there
 * isn't where there are two. */
export const mostOf = ({ needs }: Pick<Job, 'needs'>): number => (needs.length > 1 ? 90 : 110)

const sum = (all: readonly number[]): number => all.reduce((a, b) => a + b, 0)
const numbers = (s: string, by: string): number[] => s.split(by).map(Number)
/**
 * A round as its id says it: `80r22:24.34.13.41.29?2=146` is a ramp of 80° on a rock of 22°, with five wedges, of which the
 * second has no number and makes a straight edge with 146°. At level 5 there are two ramps, `50/66`.
 */
export function jobOf(id: string): Job {
  const [, needs = '', rock, rack = '', i, known] =
    /^([\d/]+)(?:r(\d+))?:([\d.]+)(?:\?(\d)=([\d+]+))?$/.exec(id) ?? []
  const wedges = numbers(rack, '.')
  const others = known ? numbers(known, '+') : []
  const at = Number(i) - 1
  return Object.freeze<Job>({
    id,
    needs: numbers(needs, '/'),
    rock: Number(rock ?? 0),
    rack: wedges,
    mystery: known
      ? { i: at, whole: (wedges[at] ?? 0) + sum(others) === 90 ? 90 : 180, known: others }
      : null,
  })
}

/** Each from fewer wedges on the ramp to more (SK-26). */
const POOLS: Readonly<Record<Level, readonly Job[]>> = {
  1: [
    '50:30.45.15.35.20',
    '40:25.35.20.30.15',
    '45:20.40.30.10.35',
    '55:25.45.20.15.35',
    '60:40.20.30.35.15',
    '35:20.10.15.30.25',
    '50:10.45.30.35.15',
    '60:15.40.10.45.25',
    '45:35.25.20.40.30',
    '55:30.25.40.45.20',
    '40:35.10.20.15.30',
    '50:30.10.45.25.15',
    '60:20.45.30.10.35',
    '50:20.45.15.10.25',
    '60:10.15.40.35.30',
    '60:15.30.20.35.10',
  ].map(jobOf),
  2: [
    '70r25:33.12.40.18.27',
    '76r21:21.31.24.38.44',
    '64r22:14.11.28.39.19',
    '81r29:32.24.29.41.11',
    '59r21:32.11.39.22.16',
    '71r26:34.19.14.38.26',
    '67r17:37.27.23.18.12',
    '76r22:43.28.33.18.11',
    '65r16:44.21.39.24.28',
    '70r29:32.14.24.29.17',
    '78r23:13.18.24.36.29',
    '72r18:44.22.19.13.28',
    '75r28:16.19.32.12.24',
    '81r16:21.37.32.12.26',
    '78r21:27.31.21.18.12',
    '77r16:44.22.33.27.12',
    '81r19:18.31.13.27.36',
  ].map(jobOf),
  3: [
    '65:45.28.17.37.23?2=62',
    '55:22.38.41.26.33?5=57',
    '71:14.44.32.29.39?5=51',
    '47:43.18.23.26.29?2=72',
    '52:36.32.28.17.24?5=66',
    '55:18.44.28.37.32?4=53',
    '50:13.17.22.42.33?2=73',
    '54:16.32.38.27.42?3=52',
    '80:43.33.36.29.18?5=72',
    '69:39.26.16.19.34?4=71',
    '77:16.38.23.28.34?1=74',
    '59:24.14.34.28.17?4=62',
    '79:29.22.26.41.16?4=49',
    '74:29.13.38.26.19?4=64',
    '80:44.41.28.17.22?5=68',
    '79:16.27.39.24.44?1=74',
  ].map(jobOf),
  4: [
    '80r22:24.34.13.41.29?2=146',
    '76r24:22.38.32.19.14?2=83+59',
    '75r16:21.18.41.36.27?2=54+108',
    '77r21:34.22.28.18.41?1=146',
    '74r14:18.29.39.34.21?3=88+53',
    '78r27:34.42.17.39.26?3=57+106',
    '63r16:26.21.17.36.29?2=159',
    '80r28:29.39.22.33.13?2=78+63',
    '71r17:42.32.14.22.27?2=97+51',
    '67r22:26.37.19.23.16?3=161',
    '66r28:17.21.12.41.29?2=81+78',
    '77r27:32.18.12.28.41?2=61+101',
    '82r28:13.17.34.31.24?2=91+72',
    '79r22:39.27.13.34.17?2=99+54',
    '82r14:12.22.33.27.19?4=153',
    '82r18:34.28.19.14.22?2=96+56',
  ].map(jobOf),
  5: [
    '50/66:27.18.24.32.15',
    '62/49:19.11.38.29.14',
    '76/49:30.14.25.35.21',
    '52/76:21.33.17.38.19',
    '78/46:18.42.28.20.16',
    '53/82:27.36.19.29.24',
    '80/57:40.26.28.31.12',
    '81/45:22.20.28.31.25',
    '64/78:18.21.11.32.23.37',
    '50/75:19.12.17.35.15.27',
    '66/81:40.19.24.22.30.12',
    '57/79:11.33.37.23.19.13',
    '79/65:37.15.31.23.25.13',
    '67/76:11.39.34.17.13.29',
    '80/62:13.11.29.41.15.33',
    '73/61:24.33.13.22.26.16',
  ].map(jobOf),
}
const part = (level: Level, from: number, to: number): readonly Job[] => {
  const all = POOLS[level]
  return all.slice(Math.floor(all.length * from), Math.ceil(all.length * to))
}
export const ROUNDS: Rounds<Job> = {
  fixed: {
    1: '50:30.45.15.35.20',
    2: '70r25:33.12.40.18.27',
    3: '65:45.28.17.37.23?2=62',
    4: '80r22:24.34.13.41.29?2=146',
    5: '50/66:27.18.24.32.15',
  },
  pool: (level) => POOLS[level],
  among: (level, climb) => (climb === 0 ? part(level, 0, 2 / 3) : part(level, 1 / 3, 1)),
}

// ── what a player made ──
export interface Work {
  /** The wedges on each ramp, by where they are in the rack, from the ground up. */
  readonly piles: readonly (readonly number[])[]
}
export const nothing = ({ needs }: Job): Work => ({ piles: needs.map(() => []) })
export const wedge = ({ rack }: Job, i: number): number => rack[i] ?? 0
/** How steep each ramp is. */
export const steepOf = (j: Job, w: Work): number[] =>
  w.piles.map((pile) => j.rock + sum(pile.map((i) => wedge(j, i))))
/** How much too steep each is: below nothing, how much too low. */
export const offBy = (j: Job, w: Work): number[] =>
  steepOf(j, w).map((s, k) => s - (j.needs[k] ?? 0))
export const fits = (j: Job, w: Work, i: number, ramp: number): boolean =>
  (steepOf(j, without(w, i))[ramp] ?? 0) + wedge(j, i) <= mostOf(j)
/** Which ramp a wedge is on, or null. */
export function rampOf(w: Work, i: number): number | null {
  const k = w.piles.findIndex((pile) => pile.includes(i))
  return k < 0 ? null : k
}
export const without = (w: Work, i: number): Work => ({
  piles: w.piles.map((pile) => pile.filter((q) => q !== i)),
})
export const put = (w: Work, i: number, ramp: number): Work => ({
  piles: without(w, i).piles.map((pile, k) => (k === ramp ? [...pile, i] : pile)),
})
/** SK-07. */
export const complete = (j: Job, w: Work): boolean =>
  j.needs.length > 1
    ? w.piles.flat().length === j.rack.length
    : w.piles.every((pile) => pile.length > 0)
/** SK-17: the wedges alone come to what the ramp needs, and the rock was left out of the count. It would tell what the "?" is. */
export const forgotRock = (j: Job, w: Work): boolean =>
  j.rock > 0 &&
  !(j.mystery && w.piles.flat().includes(j.mystery.i)) &&
  steepOf(j, w).some((s, k) => s - j.rock === j.needs[k])

/** What was kept, or null where this build can't read it. */
export function read(was: unknown, j: Job): Work | null {
  if (typeof was !== 'object' || was === null) return null
  const { piles } = was as { piles?: unknown }
  if (!Array.isArray(piles) || piles.length !== j.needs.length) return null
  if (!piles.every((p): p is unknown[] => Array.isArray(p))) return null
  const all = piles.flat()
  if (!all.every((i) => Number.isInteger(i) && (i as number) >= 0 && (i as number) < j.rack.length))
    return null
  if (new Set(all).size !== all.length) return null
  const w = { piles: piles as number[][] }
  return steepOf(j, w).every((s) => s <= mostOf(j)) ? w : null
}
