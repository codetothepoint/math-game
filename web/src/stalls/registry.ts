// The stall registry (specs/harness.md H-20 to H-22): every built stall, keyed by world and stall id. Adding an entry here
// is the only change needed for a stall to show as Built, get Play, and open behind its door in the town (GF-28).
import { findStall, type WorldsData } from '../data/worlds.ts'
import { bakeryBuilder } from './bakery/builder.ts'
import { dockBuilder } from './loading-dock/builder.ts'
import { shopBuilder } from './shop/builder.ts'
import type { StallModule } from './types.ts'
import { warehouseBuilder } from './warehouse-floor/builder.ts'

/** A stall's stored state in the saved game, for its builder controls (H-25). */
export interface StallState {
  read(): string | null
  write(state: string): void
  /** Text this build can't read is kept aside, never lost (BK-91). */
  setAside(state: string): void
}

export interface BuiltStall {
  readonly world: number
  readonly stall: string
  /** Its part of the app, fetched when first needed (GF-26). */
  readonly load: () => Promise<StallModule>
  /** H-25: builder controls for the stall's Stall screen, labelled "Builder". */
  readonly builder?: (state: StallState) => Node
}

export const BUILT_STALLS: readonly BuiltStall[] = [
  {
    world: 4,
    stall: 'bakery',
    load: () => import('./bakery/open.ts'),
    builder: bakeryBuilder,
  },
  {
    world: 4,
    stall: 'warehouse-floor',
    load: () => import('./warehouse-floor/open.ts'),
    builder: warehouseBuilder,
  },
  {
    world: 4,
    stall: 'loading-dock',
    load: () => import('./loading-dock/open.ts'),
    builder: dockBuilder,
  },
  {
    world: 4,
    stall: 'pizza-counter',
    load: () => import('./pizza-counter/open.ts'),
    builder: shopBuilder,
  },
  {
    world: 4,
    stall: 'fabric-shop',
    load: () => import('./fabric-shop/open.ts'),
    builder: shopBuilder,
  },
  {
    world: 4,
    stall: 'juice-stand',
    load: () => import('./juice-stand/open.ts'),
    builder: shopBuilder,
  },
  {
    world: 4,
    stall: 'coin-counter',
    load: () => import('./coin-counter/open.ts'),
    builder: shopBuilder,
  },
  {
    world: 4,
    stall: 'price-tags',
    load: () => import('./price-tags/open.ts'),
    builder: shopBuilder,
  },
  {
    world: 4,
    stall: 'produce-scale',
    load: () => import('./produce-scale/open.ts'),
    builder: shopBuilder,
  },
  {
    world: 4,
    stall: 'bulk-bins',
    load: () => import('./bulk-bins/open.ts'),
    builder: shopBuilder,
  },
  {
    world: 4,
    stall: 'counting-house',
    load: () => import('./counting-house/open.ts'),
    builder: shopBuilder,
  },
  {
    world: 4,
    stall: 'ledger-office',
    load: () => import('./ledger-office/open.ts'),
    builder: shopBuilder,
  },
  {
    world: 4,
    stall: 'weigh-station',
    load: () => import('./weigh-station/open.ts'),
    builder: shopBuilder,
  },
  {
    world: 4,
    stall: 'harbor-board',
    load: () => import('./harbor-board/open.ts'),
    builder: shopBuilder,
  },
  {
    world: 4,
    stall: 'feed-barn',
    load: () => import('./feed-barn/open.ts'),
    builder: shopBuilder,
  },
  {
    world: 4,
    stall: 'garden-plots',
    load: () => import('./garden-plots/open.ts'),
    builder: shopBuilder,
  },
  {
    world: 4,
    stall: 'clock-tower',
    load: () => import('./clock-tower/open.ts'),
    builder: shopBuilder,
  },
  {
    world: 4,
    stall: 'town-hall-errands',
    load: () => import('./town-hall-errands/open.ts'),
    builder: shopBuilder,
  },
  {
    world: 4,
    stall: 'paddock-builder',
    load: () => import('./paddock-builder/open.ts'),
    builder: shopBuilder,
  },
  {
    world: 4,
    stall: 'rope-and-tailor',
    load: () => import('./rope-and-tailor/open.ts'),
    builder: shopBuilder,
  },
  {
    world: 4,
    stall: 'science-fair',
    load: () => import('./science-fair/open.ts'),
    builder: shopBuilder,
  },
  {
    world: 4,
    stall: 'festival-planner',
    load: () => import('./festival-planner/open.ts'),
    builder: shopBuilder,
  },
  {
    world: 4,
    stall: 'lighthouse',
    load: () => import('./lighthouse/open.ts'),
    builder: shopBuilder,
  },
  {
    world: 4,
    stall: 'surveyors-tent',
    load: () => import('./surveyors-tent/open.ts'),
    builder: shopBuilder,
  },
  {
    world: 4,
    stall: 'slide-repair',
    load: () => import('./slide-repair/open.ts'),
    builder: shopBuilder,
  },
  {
    world: 4,
    stall: 'skate-ramp',
    load: () => import('./skate-ramp/open.ts'),
    builder: shopBuilder,
  },
  {
    world: 4,
    stall: 'road-crew',
    load: () => import('./road-crew/open.ts'),
    builder: shopBuilder,
  },
  {
    world: 4,
    stall: 'kite-shop',
    load: () => import('./kite-shop/open.ts'),
    builder: shopBuilder,
  },
  {
    world: 4,
    stall: 'stained-glass',
    load: () => import('./stained-glass/open.ts'),
    builder: shopBuilder,
  },
  {
    world: 9,
    stall: 'culture-room',
    load: () => import('./culture-room/open.ts'),
    builder: shopBuilder,
  },
  {
    world: 9,
    stall: 'glass-studio',
    load: () => import('./glass-studio/open.ts'),
    builder: shopBuilder,
  },
  {
    world: 9,
    stall: 'fine-print',
    load: () => import('./fine-print/open.ts'),
    builder: shopBuilder,
  },
  {
    world: 9,
    stall: 'savings-office',
    load: () => import('./savings-office/open.ts'),
    builder: shopBuilder,
  },
  {
    world: 9,
    stall: 'timber-lab',
    load: () => import('./timber-lab/open.ts'),
    builder: shopBuilder,
  },
  {
    world: 9,
    stall: 'rumor-mill',
    load: () => import('./rumor-mill/open.ts'),
    builder: shopBuilder,
  },
  {
    world: 9,
    stall: 'seed-bank',
    load: () => import('./seed-bank/open.ts'),
    builder: shopBuilder,
  },
  {
    world: 9,
    stall: 'luthier',
    load: () => import('./luthier/open.ts'),
    builder: shopBuilder,
  },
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
