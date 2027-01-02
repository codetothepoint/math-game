// What is open in a saved game, and what opens the rest (specs/towns-and-stalls.md TS-05, TS-14, TS-62 to TS-65). Plain rules
// over the map's data and what the player has done; nothing here draws, saves or knows a screen.
import { findTown, findWorld, type Town, type WorldsData } from '../data/worlds.ts'

/** What a saved game keeps for these rules (GF-09). */
export interface Progress {
  /** GF-33. */
  readonly grade: number
  /** The stalls the player has done well at, by id. Once there, always there (TS-14). */
  readonly well: readonly string[]
  /** What is open for good: towns by id, and worlds as `world-9`. */
  readonly opened: readonly string[]
  /** What was earned and hasn't been shown yet, oldest first: stalls that brought a town nearer, towns and worlds (TS-64). */
  readonly news: readonly string[]
}
export const worldKey = (n: number): string => `world-${String(n)}`

/** What there is to go to. */
export interface Built {
  world(n: number): boolean
  town(id: string): boolean
  stall(world: number, id: string): boolean
}

/** TS-63: what a locked town shows. `from` is the town that the player is furthest with, and `done` the stalls done well there. */
export interface Locked {
  readonly from: string
  /** How many stalls of it open this one. */
  readonly takes: number
  readonly done: readonly string[]
  /** Every town that leads here. Where none is open yet, one of them has to be opened first. */
  readonly before: readonly string[]
  /** The open ones, with how many stalls it takes there, `from` included. */
  readonly ways: readonly { readonly town: string; readonly takes: number }[]
}

export interface Rules {
  isOpenWorld(p: Progress, n: number): boolean
  isOpenTown(p: Progress, world: number, id: string): boolean
  /** Null where the town is open. */
  locked(p: Progress, world: number, id: string): Locked | null
  /** TS-65: the towns of the world before that are still to go, or null where nothing there can open this one. */
  toGo(p: Progress, n: number): readonly string[] | null
  /** TS-62: landing on a world keeps it, with the towns at its start and those already earned. */
  landed(p: Progress, n: number): Progress
  entered(p: Progress, world: number, id: string): Progress
  /** TS-14: the player has done well at a stall. What that earned is in `news` too. */
  didWell(p: Progress, world: number, stall: string): Earned
  /** As it was before what hasn't been shown yet in this world, or on the star chart (TS-64). */
  beforeNews(p: Progress, where: number | 'stars'): Progress
  /** With that shown. */
  told(p: Progress, where: number | 'stars'): Progress
}

export interface Earned {
  readonly progress: Progress
  /** The towns, and the world, that it opened. */
  readonly opens: readonly string[]
  /** The locked towns that it brought a step nearer. */
  readonly nearer: readonly string[]
}

const plus = (list: readonly string[], more: readonly string[]): readonly string[] => {
  const fresh = more.filter((x) => !list.includes(x))
  return fresh.length > 0 ? [...list, ...fresh] : list
}

export function makeRules(data: WorldsData, built: Built): Rules {
  const townsOf = (n: number): readonly Town[] =>
    (findWorld(data, n)?.map?.towns ?? []).filter((t) => built.town(t.id))
  const stallsOf = (n: number, t: Town): readonly string[] =>
    t.stalls.map((s) => s.id).filter((id) => built.stall(n, id))
  /** The built towns whose roads lead into this one, in the order of the data. */
  const before = (n: number, id: string): readonly Town[] => {
    const roads = findWorld(data, n)?.map?.roads ?? []
    return townsOf(n).filter(
      (t) =>
        stallsOf(n, t).length > 0 && roads.some((r) => r.from_town === t.id && r.to_town === id),
    )
  }
  /** TS-62: the towns that are open from the first landing. */
  function atStart(n: number): ReadonlySet<string> {
    const towns = townsOf(n),
      start = new Set<string>(),
      reached = new Set<string>()
    const from = (id: string): void => {
      if (reached.has(id)) return
      reached.add(id)
      for (const t of towns) if (before(n, t.id).some((b) => b.id === id)) from(t.id)
    }
    const begin = (id: string): void => {
      start.add(id)
      from(id)
    }
    for (const t of towns) if (before(n, t.id).length === 0) begin(t.id)
    for (const t of towns) if (!reached.has(t.id)) begin(t.id)
    return start
  }
  const takes = (n: number, from: Town, to: Town): number =>
    Math.min(to.opens_after, stallsOf(n, from).length)
  const doneIn = (p: Progress, n: number, t: Town): readonly string[] =>
    stallsOf(n, t).filter((id) => p.well.includes(id))
  const earned = (p: Progress, n: number, t: Town): boolean =>
    before(n, t.id).some((b) => doneIn(p, n, b).length >= takes(n, b, t))

  /** A world earned from the one before it (TS-65), whatever the grade. */
  function toGo(p: Progress, n: number): readonly string[] | null {
    if (!built.world(n - 1)) return null
    const towns = townsOf(n - 1).filter((t) => stallsOf(n - 1, t).length > 0)
    return towns.length === 0
      ? null
      : towns.filter((t) => doneIn(p, n - 1, t).length === 0).map((t) => t.id)
  }
  const isOpenWorld = (p: Progress, n: number): boolean =>
    built.world(n) && (n <= p.grade || p.opened.includes(worldKey(n)) || toGo(p, n)?.length === 0)
  function isOpenTown(p: Progress, n: number, id: string): boolean {
    const town = townsOf(n).find((t) => t.id === id)
    return (
      !!town && (n < p.grade || p.opened.includes(id) || atStart(n).has(id) || earned(p, n, town))
    )
  }
  /** Whether a piece of news is for this world's map, or for the star chart. */
  const isAt = (id: string, where: number | 'stars'): boolean =>
    id.startsWith('world-')
      ? where === 'stars'
      : typeof where === 'number' &&
        townsOf(where).some((t) => t.id === id || t.stalls.some((s) => s.id === id))
  const keep = (p: Progress, more: readonly string[]): Progress => {
    const opened = plus(p.opened, more)
    return opened === p.opened ? p : { ...p, opened }
  }
  function locked(p: Progress, n: number, id: string): Locked | null {
    const town = townsOf(n).find((t) => t.id === id)
    if (!town || isOpenTown(p, n, id)) return null
    const all = before(n, id),
      open = all.filter((t) => isOpenTown(p, n, t.id)),
      far = (t: Town): number => doneIn(p, n, t).length / takes(n, t, town),
      // the one the player is furthest with, or the first while none is ahead
      from = (open.length > 0 ? open : all).reduce((a, b) => (far(b) > far(a) ? b : a))
    return {
      from: from.id,
      takes: takes(n, from, town),
      done: doneIn(p, n, from),
      before: all.map((t) => t.id),
      ways: open.map((t) => ({ town: t.id, takes: takes(n, t, town) })),
    }
  }
  return {
    isOpenWorld,
    isOpenTown,
    locked,
    toGo,
    landed: (p, n) => {
      const start = atStart(n)
      return keep(p, [
        worldKey(n),
        ...townsOf(n)
          .filter((t) => start.has(t.id) || earned(p, n, t))
          .map((t) => t.id),
      ])
    },
    entered: (p, n, id) =>
      findTown(findWorld(data, n) ?? NOWHERE, id) ? keep(p, [worldKey(n), id]) : p,
    didWell(p, n, stall) {
      if (p.well.includes(stall)) return { progress: p, opens: [], nearer: [] }
      const now: Progress = { ...p, well: [...p.well, stall] },
        shut = townsOf(n).filter((t) => !isOpenTown(p, n, t.id))
      const opens = shut.filter((t) => isOpenTown(now, n, t.id)).map((t) => t.id),
        steps = (q: Progress, t: Town): number => locked(q, n, t.id)?.done.length ?? 0,
        nearer = shut
          .filter((t) => !opens.includes(t.id) && steps(now, t) > steps(p, t))
          .map((t) => t.id)
      // a town that it opened shows its last step first
      const step = opens.length + nearer.length > 0 ? [stall] : []
      if (isOpenWorld(now, n + 1) && !isOpenWorld(p, n + 1)) opens.push(worldKey(n + 1))
      const news = plus(p.news, [...step, ...opens])
      return { progress: { ...keep(now, opens), news }, opens, nearer }
    },
    beforeNews(p, where) {
      const unseen = p.news.filter((id) => isAt(id, where))
      const without = (list: readonly string[]): readonly string[] =>
        unseen.length > 0 ? list.filter((id) => !unseen.includes(id)) : list
      return { ...p, well: without(p.well), opened: without(p.opened) }
    },
    told: (p, where) =>
      p.news.some((id) => isAt(id, where))
        ? { ...p, news: p.news.filter((id) => !isAt(id, where)) }
        : p,
  }
}
const NOWHERE = { world: 0, name: '', about: '', grade_name: '', tier: '', skills: [], map: null }
