// The stall registry (specs/harness.md H-20 to H-22): every built stall, keyed by world and stall
// id. Adding an entry here is the only change needed for a stall to show as Built and get Play.
import { findStall, type WorldsData } from '../data/worlds.ts'
import { bakeryBuilder } from './bakery/builder.ts'
import { mountBakery } from './bakery/mount.ts'

/** What the harness gives a stall's game (H-24). Menu is a link the game draws itself. */
export interface StallHost {
  /** Leave: back one step to the stall's Stall screen, or turn this step into it. */
  leave(): void
}

export interface BuiltStall {
  readonly world: number
  readonly stall: string
  /** Starts the stall's game inside `root`; returns a function that stops it. */
  readonly mount: (root: HTMLElement, host: StallHost) => () => void
  /** H-25: builder controls for the stall's Stall screen, labelled "Builder". */
  readonly builder?: () => Node
}

// H-22: the registry started empty in v1; built so far, the Bakery (specs/stalls/w04-bakery.md).
export const BUILT_STALLS: readonly BuiltStall[] = [
  { world: 4, stall: 'bakery', mount: mountBakery, builder: bakeryBuilder },
]

export function isBuilt(registry: readonly BuiltStall[], world: number, stall: string): boolean {
  return registry.some((b) => b.world === world && b.stall === stall)
}

export function builtStall(
  registry: readonly BuiltStall[],
  world: number,
  stall: string,
): BuiltStall | undefined {
  return registry.find((b) => b.world === world && b.stall === stall)
}

/** H-21: every entry must name a stall on a map, once. Returns the problems found. */
export function registryProblems(registry: readonly BuiltStall[], data: WorldsData): string[] {
  const problems: string[] = []
  const seen = new Set<string>()
  for (const b of registry) {
    const key = `${String(b.world)}/${b.stall}`
    if (seen.has(key)) problems.push(`${key}: listed twice`)
    seen.add(key)
    const world = data.worlds.find((w) => w.world === b.world)
    if (!world || !findStall(world, b.stall)) problems.push(`${key}: no such stall on any map`)
  }
  return problems
}
