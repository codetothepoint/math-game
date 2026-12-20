// The stall registry (specs/harness.md H-20 to H-22): every built stall, keyed by world and stall
// id. Adding an entry here is the only change needed for a stall to show as Built and get Play.
import { findStall, type WorldsData } from '../data/worlds.ts'

export interface BuiltStall {
  readonly world: number
  readonly stall: string
  /** Starts the stall's game inside `root`; returns a function that stops it. */
  readonly mount: (root: HTMLElement) => () => void
}

// H-22: no stall is built in v1.
export const BUILT_STALLS: readonly BuiltStall[] = []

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
