// The drawing machine's rules (specs/games/w04-hearthbake.md HG-801 to HG-806), with no screen. A small cog rolls round inside a
// ring, and the pen on it draws a star. Equal fractions draw the same star, line on line.

export const RINGS = [16, 24, 30] as const
export const COGS = [6, 8, 9, 10, 12, 15] as const
/** The pen is this far from the small cog's middle to its edge. */
export const PEN = 0.8
/** The slate holds the last six stars, and the chalk has six colours. */
export const HOLDS = 6
export const CHALKS = 6

export interface Star {
  /** Points, and the times the cog goes round the ring to draw them: the fraction in lowest terms, upside down. */
  readonly points: number
  readonly laps: number
}
export interface Drawn extends Star {
  readonly chalk: number
}
export interface Machine {
  readonly ring: number
  readonly cog: number
  /** Where the pen is along the star, from 0 to 1. */
  readonly turn: number
  /** How far along the star chalk has been laid. */
  readonly laid: number
  /** The chalk in the arm. */
  readonly chalk: number
  /** Finished stars, the newest last. */
  readonly stars: readonly Drawn[]
}

export const NEW: Machine = { ring: 24, cog: 9, turn: 0, laid: 0, chalk: 0, stars: [] }

const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a)

/** HG-802: a small cog of c teeth in a ring of r, with c/r = p/q in lowest terms: q points, p laps. */
export function starOf(ring: number, cog: number): Star {
  const g = gcd(ring, cog)
  return { points: ring / g, laps: cog / g }
}

/** The small cog's middle, seen from the ring's, in teeth of radius, once it has gone `lap` times round. It starts at the top. */
export function middleOf(ring: number, cog: number, lap: number): [x: number, y: number] {
  const t = 2 * Math.PI * lap
  return [(ring - cog) * Math.sin(t), -(ring - cog) * Math.cos(t)]
}
/** How far the small cog itself has turned: the other way round, by the teeth it has rolled over. */
export function spin(ring: number, cog: number, lap: number): number {
  return -2 * Math.PI * lap * ((ring - cog) / cog)
}
/** The pen, in teeth of radius. */
export function pen(ring: number, cog: number, lap: number): [x: number, y: number] {
  const [x, y] = middleOf(ring, cog, lap)
  const s = spin(ring, cog, lap)
  return [x + PEN * cog * Math.sin(s), y - PEN * cog * Math.cos(s)]
}
/** On the slate: the arm makes every star the same size, reaching 1 from the middle. */
export function onSlate(ring: number, cog: number, lap: number): [x: number, y: number] {
  const [x, y] = pen(ring, cog, lap)
  const far = ring - cog + PEN * cog
  return [x / far, y / far]
}

/** HG-804: the crank turned by so many laps of the cog, either way. A star that closes is finished (HG-805). */
export function crank(m: Machine, laps: number): Machine {
  const { points, laps: all } = starOf(m.ring, m.cog)
  const turn = Math.min(1, Math.max(0, m.turn + laps / all))
  if (turn < 1 - 1e-9) return { ...m, turn, laid: Math.max(m.laid, turn) }
  const others = m.stars.filter((s) => s.points !== points || s.laps !== all)
  return {
    ...m,
    turn: 0,
    laid: 0,
    chalk: (m.chalk + 1) % CHALKS,
    stars: [...others, { points, laps: all, chalk: m.chalk }].slice(-HOLDS),
  }
}
/** Whether the star in the machine is on the slate already. */
export function again(m: Machine): boolean {
  const { points, laps } = starOf(m.ring, m.cog)
  return m.stars.some((s) => s.points === points && s.laps === laps)
}
/** HG-804: another cog starts another star. */
export function fit(m: Machine, change: { ring?: number; cog?: number }): Machine {
  const next = { ...m, ...change }
  return next.ring === m.ring && next.cog === m.cog ? m : { ...next, turn: 0, laid: 0 }
}
export function wipe(m: Machine): Machine {
  return { ...m, turn: 0, laid: 0, stars: [] }
}

export function write(m: Machine): string {
  return JSON.stringify({ v: 1, ...m })
}
export function read(text: string): Machine | null {
  try {
    const o = JSON.parse(text) as Partial<Record<keyof Machine | 'v', unknown>> | null
    if (o?.v !== 1) return null
    const ring = RINGS.find((r) => r === o.ring)
    const cog = COGS.find((c) => c === o.cog)
    const part = (x: unknown): x is number => typeof x === 'number' && x >= 0 && x < 1
    const chalk = (x: unknown): x is number =>
      typeof x === 'number' && Number.isInteger(x) && x >= 0 && x < CHALKS
    if (!ring || !cog || !part(o.turn) || !part(o.laid) || !chalk(o.chalk)) return null
    if (!Array.isArray(o.stars) || o.stars.length > HOLDS) return null
    const known = RINGS.flatMap((r) => COGS.map((c) => starOf(r, c)))
    const stars = (o.stars as unknown[]).map((s) => {
      const { points, laps, chalk: c } = s as Record<string, unknown>
      const star = known.find((k) => k.points === points && k.laps === laps)
      if (!star || !chalk(c)) throw new Error('not a star')
      return { ...star, chalk: c }
    })
    return { ring, cog, turn: o.turn, laid: o.laid, chalk: o.chalk, stars }
  } catch {
    return null
  }
}
