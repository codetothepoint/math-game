// What is open in a saved game, and what opens the rest (specs/towns-and-stalls.md TS-05, TS-14, TS-62 to TS-65). Plain rules
// over the map's data and what the player has done; nothing here draws, saves or knows a screen.
import { findWorld, type Town, type WorldsData } from '../data/worlds.ts'

/** What a saved game keeps for these rules (GF-09). */
export interface Progress {
  /** GF-33. */
  readonly grade: number
  /** The stalls the player has done well at, by id. Once there, always there (TS-14). */
  readonly well: readonly string[]
  /** What was earned, and is open for good: towns by id, and worlds as `world-9`. */
  readonly opened: readonly string[]
  /** The towns they have been in, which stay open while the grade stays the same, whatever is built later. */
  readonly been: readonly string[]
  /** What was earned and hasn't been shown yet, oldest first: stalls that brought a town nearer, towns and worlds (TS-64). */
  readonly news: readonly string[]
  /** What a map doesn't show as open yet, because it opens before the player's eyes (TS-64). Never saved. */
  readonly hidden?: readonly string[]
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
  /** The open ones, with how many stalls it takes there and those done well, `from` included. */
  readonly ways: readonly {
    readonly town: string
    readonly takes: number
    readonly done: readonly string[]
  }[]
}

/** TS-63: a road from an open town to a locked one, with a lantern for every stall it takes, and how many of them are lit. */
export interface ClosedRoad {
  readonly from: string
  readonly to: string
  readonly takes: number
  readonly lit: number
}

export interface Rules {
  isOpenWorld(p: Progress, n: number): boolean
  isOpenTown(p: Progress, world: number, id: string): boolean
  /** Null where the town is open. */
  locked(p: Progress, world: number, id: string): Locked | null
  roads(p: Progress, world: number): readonly ClosedRoad[]
  /** How many lanterns are lit on a road, whether it is closed or not. */
  lit(p: Progress, world: number, from: string, to: string): number
  /** TS-53: the stall that this one waits on, or null where it is open. */
  waitsOn(p: Progress, world: number, stall: string): string | null
  /** TS-65: the towns of the world before, each with whether its beacon is lit, or null where nothing there can open this one. */
  beacons(p: Progress, n: number): Beacons | null
  entered(p: Progress, world: number, id: string): Progress
  /** TS-68: a keeper has sent the player there, which opens the town and its world for good. */
  sent(p: Progress, world: number, id: string): Progress
  /** GF-34: what was earned stays, and what only the grade had opened follows the new one. */
  regrade(p: Progress, grade: number): Progress
  /** TS-14: the player has done well at a stall. What that earned is in `news` too. */
  didWell(p: Progress, world: number, stall: string): Earned
  /** As it was before what hasn't been shown yet in this world, or on the star chart (TS-64). */
  beforeNews(p: Progress, where: number | 'stars'): Progress
  /** With that shown. */
  told(p: Progress, where: number | 'stars'): Progress
}

/** The beacons of a world that is still in the fog, and the world whose towns they stand for. */
export interface Beacons {
  readonly from: number
  readonly towns: readonly Beacon[]
}
/** TS-65: a town of the world before, lit once the player has done well at a stall there. */
export interface Beacon {
  readonly town: string
  readonly lit: boolean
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
  function beacons(p: Progress, n: number): Beacons | null {
    if (!built.world(n - 1)) return null
    const towns = townsOf(n - 1).filter((t) => stallsOf(n - 1, t).length > 0)
    return towns.length === 0
      ? null
      : {
          from: n - 1,
          towns: towns.map((t) => ({ town: t.id, lit: doneIn(p, n - 1, t).length > 0 })),
        }
  }
  /** Whether the player does well at anything in a later world, which opens every one before it (TS-65). */
  const wellAfter = (p: Progress, n: number): boolean =>
    data.worlds.some(
      (w) => w.world > n && townsOf(w.world).some((t) => doneIn(p, w.world, t).length > 0),
    )
  const isOpenWorld = (p: Progress, n: number): boolean =>
    built.world(n) &&
    !p.hidden?.includes(worldKey(n)) &&
    (n === p.grade ||
      p.opened.includes(worldKey(n)) ||
      wellAfter(p, n) ||
      beacons(p, n)?.towns.every((b) => b.lit) === true)
  function isOpenTown(p: Progress, n: number, id: string): boolean {
    const town = townsOf(n).find((t) => t.id === id)
    return (
      !!town &&
      !p.hidden?.includes(id) &&
      (p.opened.includes(id) ||
        p.been.includes(id) ||
        (isOpenWorld(p, n) && atStart(n).has(id)) ||
        earned(p, n, town))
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
    const all = before(n, id)
    if (all.length === 0) return null // at the start of a world that is closed itself
    const open = all.filter((t) => isOpenTown(p, n, t.id)),
      far = (t: Town): number => doneIn(p, n, t).length / takes(n, t, town),
      // the one the player is furthest with, or the first while none is ahead
      from = (open.length > 0 ? open : all).reduce((a, b) => (far(b) > far(a) ? b : a))
    return {
      from: from.id,
      takes: takes(n, from, town),
      done: doneIn(p, n, from),
      before: all.map((t) => t.id),
      ways: open.map((t) => ({ town: t.id, takes: takes(n, t, town), done: doneIn(p, n, t) })),
    }
  }
  const roads = (p: Progress, n: number): readonly ClosedRoad[] =>
    (isOpenWorld(p, n) ? townsOf(n) : []).flatMap(
      (to) =>
        locked(p, n, to.id)?.ways.map(({ town: from, takes, done }) => ({
          ...{ from, to: to.id, takes },
          lit: Math.min(takes, done.length),
        })) ?? [],
    )
  function waitsOn(p: Progress, n: number, id: string): string | null {
    const first = townsOf(n)
      .flatMap((t) => t.stalls)
      .find((s) => s.id === id)?.after
    return first !== undefined && built.stall(n, first) && !p.well.includes(first) ? first : null
  }
  return {
    isOpenWorld,
    isOpenTown,
    locked,
    roads,
    waitsOn,
    beacons,
    lit(p, n, from, to) {
      const [a, b] = [from, to].map((id) => townsOf(n).find((t) => t.id === id))
      return a && b ? Math.min(takes(n, a, b), doneIn(p, n, a).length) : 0
    },
    entered(p, n, id) {
      if (!townsOf(n).some((t) => t.id === id) || p.opened.includes(id)) return p
      const been = plus(p.been, [id])
      return been === p.been ? p : { ...p, been }
    },
    sent: (p, n, id) => (townsOf(n).some((t) => t.id === id) ? keep(p, [worldKey(n), id]) : p),
    regrade: (p, grade) => (grade === p.grade ? p : { ...p, grade, been: [] }),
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
      for (const { world } of data.worlds)
        if (isOpenWorld(now, world) && !isOpenWorld(p, world)) opens.push(worldKey(world))
      // and where they did well is theirs
      const here = townsOf(n)
        .filter((t) => t.stalls.some((s) => s.id === stall))
        .map((t) => t.id)
      const news = plus(p.news, [...step, ...opens])
      return { progress: { ...keep(now, [worldKey(n), ...here, ...opens]), news }, opens, nearer }
    },
    beforeNews(p, where) {
      const unseen = p.news.filter((id) => isAt(id, where))
      const without = (list: readonly string[]): readonly string[] =>
        list.filter((id) => !unseen.includes(id))
      return unseen.length === 0
        ? p
        : { ...p, well: without(p.well), opened: without(p.opened), hidden: unseen }
    },
    told: (p, where) =>
      p.news.some((id) => isAt(id, where))
        ? { ...p, news: p.news.filter((id) => !isAt(id, where)) }
        : p,
  }
}
