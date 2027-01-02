// The developer build's switches (specs/developer-build.md): what is open whatever was earned, as plain rules over the game's own.
import { findWorld, WORLDS, type WorldsData } from '../data/worlds.ts'
import type { Progress, Rules } from '../game/open.ts'
import { isBuiltWorld, townsOf } from '../game/worlds.ts'
import { isBuilt, BUILT_STALLS, type BuiltStall } from '../stalls/registry.ts'

export interface Switches {
  /** Every world, town and shop that is built; what the player of the saved game has earned; or only where each world starts. */
  readonly open: 'all' | 'earned' | 'start'
  /** With `start`: how many lanterns are lit on every closed road, and how many beacons for every closed world. */
  readonly lanterns: number
  readonly beacons: number
  /** In every town, its second shop waits on its first, until the player does well there. */
  readonly closedShop: boolean
  /** What there is to play with is awake, in Explore too. */
  readonly awake: boolean
}
export const AT_FIRST: Switches = {
  open: 'all',
  lanterns: 1,
  beacons: 2,
  closedShop: false,
  awake: true,
}
export const MOST = { lanterns: 3, beacons: 5 } as const

/** What can't be read is as it was at first, piece by piece. */
export function readSwitches(text: string | null): Switches {
  let o: Partial<Record<keyof Switches, unknown>> = {}
  try {
    o = (JSON.parse(text ?? '') ?? {}) as typeof o
  } catch {
    return AT_FIRST
  }
  const yes = (x: unknown, or: boolean): boolean => (typeof x === 'boolean' ? x : or),
    some = (x: unknown, most: number, or: number): number =>
      typeof x === 'number' && Number.isInteger(x) && x >= 0 && x <= most ? x : or
  return {
    open: o.open === 'earned' || o.open === 'start' ? o.open : 'all',
    lanterns: some(o.lanterns, MOST.lanterns, AT_FIRST.lanterns),
    beacons: some(o.beacons, MOST.beacons, AT_FIRST.beacons),
    closedShop: yes(o.closedShop, AT_FIRST.closedShop),
    awake: yes(o.awake, AT_FIRST.awake),
  }
}

export function switched(
  rules: Rules,
  now: () => Switches,
  data: WorldsData = WORLDS,
  registry: readonly BuiltStall[] = BUILT_STALLS,
): Rules {
  const stallsIn = (n: number, id: string): readonly string[] =>
    (findWorld(data, n)?.map?.towns.find((t) => t.id === id)?.stalls ?? [])
      .map((s) => s.id)
      .filter((s) => isBuilt(registry, n, s))
  /** The game's own rules say the rest, for a player who has done well at that many shops of every town in this world. */
  const as = (n: number): Progress => ({
    grade: n,
    well: townsOf(n).flatMap((id) => stallsIn(n, id).slice(0, now().lanterns)),
    opened: [],
    been: [],
    news: [],
  })
  const beacons: Rules['beacons'] = (p, n) => {
    if (now().open !== 'start') return rules.beacons(p, n)
    // the nearest world before it that is built, since most aren't yet
    const from = data.worlds.map((w) => w.world).findLast((w) => w < n && isBuiltWorld(w))
    return from === undefined
      ? null
      : { from, towns: townsOf(from).map((town, i) => ({ town, lit: i < now().beacons })) }
  }
  return {
    ...rules,
    // a town that only a switch had opened is no visit by the players' rules
    entered: (p, n, id) => (rules.isOpenTown(p, n, id) ? rules.entered(p, n, id) : p),
    beacons,
    isOpenWorld(p, n) {
      switch (now().open) {
        case 'all':
          return isBuiltWorld(n)
        case 'earned':
          return rules.isOpenWorld(p, n)
        case 'start':
          // a younger world has one beacon, and a later one has them all to light
          return (
            n === p.grade ||
            (isBuiltWorld(n) &&
              (n < p.grade ? now().beacons > 0 : beacons(p, n)?.towns.every((b) => b.lit) === true))
          )
      }
    },
    isOpenTown(p, n, id) {
      switch (now().open) {
        case 'all':
          return townsOf(n).some((t) => t === id)
        case 'earned':
          return rules.isOpenTown(p, n, id)
        case 'start':
          return rules.isOpenTown(as(n), n, id)
      }
    },
    locked(p, n, id) {
      if (now().open === 'all') return null
      return rules.locked(now().open === 'start' ? as(n) : p, n, id)
    },
    roads(p, n) {
      if (now().open === 'all') return []
      return rules.roads(now().open === 'start' ? as(n) : p, n)
    },
    lit: (p, n, from, to) => rules.lit(now().open === 'start' ? as(n) : p, n, from, to),
    waitsOn(p, n, stall) {
      const { closedShop, open } = now()
      if (closedShop)
        for (const town of townsOf(n)) {
          const [first, second] = stallsIn(n, town)
          if (stall === second && first !== undefined && !p.well.includes(first)) return first
        }
      return open === 'all' ? null : rules.waitsOn(p, n, stall)
    },
  }
}
