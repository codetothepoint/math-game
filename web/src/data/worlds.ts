// Typed access to the world data that tools/worlds.py writes (specs/towns-and-stalls.md §8).
// The JSON is read straight from specs/ at build time: one source, no copy.
import raw from '../../../specs/worlds/generated/worlds.json'

export interface SkillSummary {
  readonly id: string
  readonly title: string
  readonly domain: string
  /** The skills it builds on, in this world and earlier ones. */
  readonly needs: readonly string[]
}

export interface Stall {
  readonly id: string
  readonly name: string
  readonly skill: string
  readonly skill_title: string
  readonly job: string
  readonly decision: string
  readonly needs: readonly string[]
  readonly leads_to: readonly string[]
  readonly earlier_needs: readonly string[]
  readonly open_on_arrival: boolean
  /** The stall of its town that the player has to do well at before this one opens (TS-53). */
  readonly after?: string
}

/** A small game out in the town (specs/town-games.md). Its name is what the player reads. */
export interface TownGame {
  readonly id: string
  readonly name: string
  readonly kind: 'touch' | 'toy' | 'puzzle' | 'prank'
  /** Its opening line: what the player is there to do. A tiny touch and a prank have none (TG-27). */
  readonly opening: string | null
  /** With which a child of the town dares the player to a prank, where one does (TG-33). */
  readonly dare: string | null
  /** The stall whose math it echoes, or none (TG-05). */
  readonly echoes: string | null
}

export interface Town {
  readonly id: string
  readonly name: string
  readonly subject: string
  readonly blurb: string
  /** How many stalls of the town before it open this one (TS-62). */
  readonly opens_after: number
  readonly stalls: readonly Stall[]
  readonly games: readonly TownGame[]
}

/** One way along the map's roads: the first town opens the second (TS-05). */
export interface Road {
  readonly from_town: string
  readonly to_town: string
}
/** A stall of one town that builds on one of another, by the curriculum. */
export interface Link {
  readonly from_town: string
  readonly to_town: string
  readonly via: readonly { readonly from_stall: string; readonly to_stall: string }[]
}

export interface WorldMap {
  readonly towns: readonly Town[]
  readonly roads: readonly Road[]
  readonly links: readonly Link[]
}

export interface World {
  readonly world: number
  /** A working name, for most of them: nothing may depend on it (specs/worlds/README.md). */
  readonly name: string
  /** What it is about, in a line, for the star chart (TS-48). */
  readonly about: string
  readonly grade_name: string
  readonly tier: string
  readonly skills: readonly SkillSummary[]
  readonly map: WorldMap | null
}

export interface WorldsData {
  readonly worlds: readonly World[]
}

export const WORLDS: WorldsData = raw as WorldsData

export function findWorld(data: WorldsData, world: number): World | undefined {
  return data.worlds.find((w) => w.world === world)
}

export function findTown(world: World, townId: string): Town | undefined {
  return world.map?.towns.find((t) => t.id === townId)
}

export function findStall(world: World, stallId: string): { town: Town; stall: Stall } | undefined {
  for (const town of world.map?.towns ?? []) {
    const stall = town.stalls.find((s) => s.id === stallId)
    if (stall) return { town, stall }
  }
  return undefined
}

export function allStalls(world: World): readonly Stall[] {
  return world.map?.towns.flatMap((t) => t.stalls) ?? []
}
