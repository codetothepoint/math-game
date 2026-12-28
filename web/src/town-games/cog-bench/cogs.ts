// The rules of the cog bench (specs/games/w04-cogsworth.md CG-101 to CG-105). A length here is one tooth: a cog's radius is its number
// of teeth, so any two of them mesh where their middles are as far apart as they have teeth between them.
const TAU = Math.PI * 2
/** How far a tooth reaches past that radius, how deep the gaps go, and how wide it is at its foot and its tip, of the way to the next. */
export const TOOTH = { out: 1.2, deep: 1.5, foot: 0.64, tip: 0.34 } as const
const [SMALL, LARGE] = [8, 14]
/** The crank's cog, and the dancer's. */
export const ENDS = 12
/** The four loose cogs, by their teeth. */
export const LOOSE = [SMALL, SMALL, LARGE, LARGE] as const

export type Spot = readonly [x: number, y: number]
export interface Bench {
  /** The way her arrow points: 1 is the way the crank turns, which is the way clocks go. */
  readonly way: 1 | -1
  readonly crank: Spot
  readonly dancer: Spot
  readonly pegs: readonly Spot[]
}
/**
 * The six, found by trying a great many: every two pegs, and every peg and end, are either just as far apart as two cogs are that mesh,
 * or so far or so near that no two cogs nearly touch. Where a ring of an even number can be made, its teeth fit all the way round.
 */
export const BENCHES: readonly Bench[] = [
  {
    way: 1,
    crank: [0, 0],
    dancer: [46.792, 16.579],
    pegs: [
      [25.981, 0.994],
      [27.822, 22.917],
      [5.953, 25.309],
    ],
  },
  {
    way: -1,
    crank: [0, 0],
    dancer: [51.48, -3.13],
    pegs: [
      [25.539, -4.876],
      [20.135, 16.45],
      [-1.587, 19.937],
      [47.461, 22.557],
    ],
  },
  {
    way: 1,
    crank: [0, 0],
    dancer: [61.078, 0.908],
    pegs: [
      [17.806, 9.107],
      [3.443, 25.771],
      [35.531, -3.925],
      [33.551, 11.952],
      [51.273, 24.988],
    ],
  },
  {
    way: -1,
    crank: [0, 0],
    dancer: [66.824, 8.488],
    pegs: [
      [40.825, 8.748],
      [20.191, 16.38],
      [0.404, 25.997],
      [37.118, 30.433],
      [58.818, 26.816],
    ],
  },
  {
    way: 1,
    crank: [0, 0],
    dancer: [64.824, 12.442],
    pegs: [
      [64.075, 32.428],
      [39.614, 18.802],
      [25.444, -5.348],
      [17.892, 15.315],
      [-1.359, 25.964],
    ],
  },
  {
    way: -1,
    crank: [0, 0],
    dancer: [50.413, -5.016],
    pegs: [
      [25.787, 3.323],
      [47.635, 20.835],
      [19.877, 24.515],
      [17.212, -10.185],
      [-2.078, 25.917],
      [-17.301, 10.034],
    ],
  },
]

/** Which bench, and which loose cog is on each peg. */
export interface Now {
  readonly bench: number
  readonly on: readonly (number | null)[]
}
/** A cog that is somewhere on the bench: 'crank', 'dancer', or the number of the peg it is on. */
export interface Cog {
  readonly id: 'crank' | 'dancer' | number
  readonly teeth: number
  readonly at: Spot
}
export const benchOf = (n: number): Bench => {
  const b = BENCHES[n]
  if (!b) throw new Error(`no bench ${String(n)}`)
  return b
}
export const fresh = (bench: number): Now => ({ bench, on: benchOf(bench).pegs.map(() => null) })
export function cogs(bench: Bench, on: Now['on']): Cog[] {
  return [
    { id: 'crank', teeth: ENDS, at: bench.crank },
    { id: 'dancer', teeth: ENDS, at: bench.dancer },
    ...on.flatMap((which, peg) => {
      const at = bench.pegs[peg]
      const teeth = which === null ? undefined : LOOSE[which]
      return at && teeth ? [{ id: peg, teeth, at }] : []
    }),
  ]
}
/** How far apart two cogs are, from the edge of one to the edge of the other: 0 is tooth in gap, and less than that won't go. */
export const between = (a: Cog, b: Cog): number =>
  Math.hypot(a.at[0] - b.at[0], a.at[1] - b.at[1]) - a.teeth - b.teeth
const NEAR = 0.02
export const mesh = (a: Cog, b: Cog): boolean => Math.abs(between(a, b)) < NEAR

/** What is in the way of this cog on that peg, whatever is there now left out: it can't lie over another (CG-101). */
export function inTheWay(now: Now, which: number, peg: number): Cog | null {
  const bench = benchOf(now.bench)
  const rest = now.on.map((c, i) => (c === which || i === peg ? null : c))
  const mine = cogs(
    bench,
    rest.map((c, i) => (i === peg ? which : c)),
  ).find((c) => c.id === peg)
  if (!mine) return null
  return cogs(bench, rest).find((c) => between(c, mine) < -NEAR) ?? null
}
/** Puts a cog on a peg, or in the tray (null). One that was there goes back to the tray. */
export const move = (now: Now, which: number, peg: number | null): Now => {
  if (peg !== null && inTheWay(now, which, peg)) return now
  return {
    ...now,
    on: now.on.map((c, i) => (i === peg ? which : c === which ? null : c)),
  }
}

export interface Works {
  /** How fast each cog that the crank is joined to turns, beside the crank's 1: less than 0 is the other way. */
  readonly speed: ReadonlyMap<Cog['id'], number>
  /** Which way each lies at rest: where its first tooth points, so that every tooth lies in a gap. */
  readonly turn: ReadonlyMap<Cog['id'], number>
  /** Joined in a ring of an odd number, so that nothing can turn (CG-103). */
  readonly stuck: boolean
}
/** Walks from the crank to everything it is joined to. */
export function works(now: Now): Works {
  const all = cogs(benchOf(now.bench), now.on)
  const speed = new Map<Cog['id'], number>()
  const turn = new Map<Cog['id'], number>()
  let stuck = false
  const walk = (from: Cog, joined: boolean): void => {
    const next = [from]
    turn.set(from.id, 0)
    if (joined) speed.set(from.id, 1)
    for (let a = next.shift(); a; a = next.shift())
      for (const b of all) {
        if (b === a || !mesh(a, b)) continue
        const v = (-(speed.get(a.id) ?? 0) * a.teeth) / b.teeth
        if (turn.has(b.id)) {
          if (joined && (speed.get(b.id) ?? 0) * v < 0) stuck = true
          continue
        }
        if (joined) speed.set(b.id, v)
        turn.set(b.id, meshed(a, turn.get(a.id) ?? 0, b))
        next.push(b)
      }
  }
  for (const one of all) if (!turn.has(one.id)) walk(one, one.id === 'crank')
  return { speed, turn, stuck }
}
/** Which way b's first tooth points, so that where it meets a, a tooth of one lies in a gap of the other. */
function meshed(a: Cog, turn: number, b: Cog): number {
  const way = Math.atan2(b.at[1] - a.at[1], b.at[0] - a.at[0])
  // how far along from a tooth of a to its next one the place where they meet is; b's teeth come by the other way
  const share = ((way - turn) * a.teeth) / TAU
  return way + Math.PI - ((0.5 - share) * TAU) / b.teeth
}
/** How far from tooth-in-gap two meshed cogs are, in teeth: 0 is dead right, and half a tooth is the most it can be out. */
export function amiss(a: Cog, b: Cog, turn: Works['turn']): number {
  const way = Math.atan2(b.at[1] - a.at[1], b.at[0] - a.at[0])
  const share = (c: Cog, dir: number): number => ((dir - (turn.get(c.id) ?? 0)) * c.teeth) / TAU
  const sum = share(a, way) + share(b, way + Math.PI) - 0.5
  return Math.abs(sum - Math.round(sum))
}

export type Outcome = 'still' | 'dances' | 'hides' | 'stuck'
/** What comes of turning the crank. */
export function outcome(now: Now): Outcome {
  const { speed, stuck } = works(now)
  if (stuck) return 'stuck'
  const her = speed.get('dancer')
  if (!her) return 'still'
  return Math.sign(her) === benchOf(now.bench).way ? 'dances' : 'hides'
}
export const nextBench = (now: Now): Now => fresh((now.bench + 1) % BENCHES.length)

/** A cog's outline, its middle at 0 and its first tooth to the right. `size`: how long one tooth's length is. */
export function outline(teeth: number, size: number): Spot[] {
  const step = TAU / teeth
  const p: Spot[] = []
  const at = (r: number, a: number): void => {
    p.push([Math.cos(a) * r * size, Math.sin(a) * r * size])
  }
  for (let i = 0; i < teeth; i++) {
    const a = i * step
    at(teeth - TOOTH.deep, a - (TOOTH.foot * step) / 2)
    at(teeth + TOOTH.out, a - (TOOTH.tip * step) / 2)
    at(teeth + TOOTH.out, a + (TOOTH.tip * step) / 2)
    at(teeth - TOOTH.deep, a + (TOOTH.foot * step) / 2)
  }
  return p
}

export const write = ({ bench, on }: Now): string =>
  `${String(bench)}:${on.map((c) => (c === null ? '-' : String(c))).join('')}`
export function read(text: string): Now | null {
  const [, n, list] = /^(\d):([-0-3]+)$/.exec(text) ?? []
  const bench = BENCHES[Number(n)]
  if (!bench || list?.length !== bench.pegs.length) return null
  const on = [...list].map((c) => (c === '-' ? null : Number(c)))
  const used = on.filter((c) => c !== null)
  if (new Set(used).size !== used.length) return null
  const all = cogs(bench, on)
  if (all.some((a, i) => all.slice(i + 1).some((b) => between(a, b) < -NEAR))) return null
  return { bench: Number(n), on }
}
/** The bench as someone new to it finds it. */
export const NEW: Now = fresh(0)
