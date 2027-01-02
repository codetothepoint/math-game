// The town game registry (specs/town-games.md TG-61): every built town game, keyed by town and id. Adding one here, with its
// place in the town, is what makes it appear there. Tiny touches and pranks happen in the town itself, so they have no part to load,
// but for a touch that leans in (TG-20, TG-35).
import { findTown, type TownGame, type WorldsData } from '../data/worlds.ts'
import type { TownGameModule } from './types.ts'

export interface BuiltGame {
  readonly world: number
  readonly town: string
  readonly game: string
  /** Its own part of the app, fetched when first needed (GF-26): of a toy, a puzzle, or a touch that leans in too (TG-20). */
  readonly load?: () => Promise<TownGameModule>
}

const here = { world: 4, town: 'hearthbake' } as const
const port = { world: 4, town: 'port-ledger' } as const
const wheel = { world: 4, town: 'cogsworth' } as const
const fair = { world: 4, town: 'fairgrounds' } as const
const point = { world: 4, town: 'compass-point' } as const
const hollow = { world: 9, town: 'growth' } as const
export const BUILT_GAMES: readonly BuiltGame[] = [
  { ...here, game: 'ringing-stones' },
  { ...here, game: 'duck-shuffle' },
  { ...here, game: 'orange-pyramid' },
  { ...here, game: 'one-sided-belt' },
  { ...here, game: 'counting-flowers' },
  { ...here, game: 'cart-1729' },
  { ...here, game: 'pigeon-pizza', load: () => import('./pigeon-pizza/open.ts') },
  { ...here, game: 'drawing-machine', load: () => import('./drawing-machine/open.ts') },
  { ...here, game: 'penny-frog', load: () => import('./penny-frog/open.ts') },
  { ...here, game: 'bottle-band', load: () => import('./bottle-band/open.ts') },
  { ...here, game: 'pea-drop', load: () => import('./pea-drop/open.ts') },
  { ...here, game: 'cake-tower', load: () => import('./cake-tower/open.ts') },
  { ...here, game: 'quilt-animals', load: () => import('./quilt-animals/open.ts') },
  { ...here, game: 'thirsty-pots', load: () => import('./thirsty-pots/open.ts') },
  { ...here, game: 'silly-seesaw', load: () => import('./silly-seesaw/open.ts') },
  { ...here, game: 'sliding-picture', load: () => import('./sliding-picture/open.ts') },
  { ...here, game: 'bubble-trouble' },
  { ...here, game: 'copycat-door' },
  { ...here, game: 'winking-cottage' },
  { ...here, game: 'pizza-thief' },
  { ...port, game: 'dock-ropes', load: () => import('./dock-ropes/open.ts') },
  { ...port, game: 'cat-leftovers', load: () => import('./cat-leftovers/open.ts') },
  { ...port, game: 'free-cat', load: () => import('./free-cat/open.ts') },
  { ...port, game: 'crate-octopus' },
  { ...port, game: 'ringing-buoys' },
  { ...port, game: 'napiers-rooster' },
  { ...port, game: 'fussy-gulls' },
  { ...port, game: 'lost-count' },
  { ...port, game: 'pen-pals' },
  { ...wheel, game: 'cog-bench', load: () => import('./cog-bench/open.ts') },
  { ...wheel, game: 'busy-bee', load: () => import('./busy-bee/open.ts') },
  { ...wheel, game: 'dove-rows', load: () => import('./dove-rows/open.ts') },
  { ...wheel, game: 'mouse-and-clock' },
  { ...wheel, game: 'counting-sheep' },
  { ...wheel, game: 'cabbage-caterpillar' },
  { ...wheel, game: 'musical-cats' },
  { ...wheel, game: 'party-tables', load: () => import('./party-tables/open.ts') },
  { ...wheel, game: 'pump' },
  { ...wheel, game: 'number-wall', load: () => import('./number-wall/open.ts') },
  { ...wheel, game: 'thirteen-oclock' },
  { ...wheel, game: 'cuckoo-house' },
  { ...fair, game: 'four-colors', load: () => import('./four-colors/open.ts') },
  { ...fair, game: 'three-sticks', load: () => import('./three-sticks/open.ts') },
  { ...fair, game: 'pig-pens', load: () => import('./pig-pens/open.ts') },
  { ...fair, game: 'inchworm' },
  { ...fair, game: 'funhouse-mirrors' },
  { ...fair, game: 'high-striker' },
  { ...fair, game: 'ribbon-goose' },
  { ...fair, game: 'how-many' },
  { ...fair, game: 'goat-garden', load: () => import('./goat-garden/open.ts') },
  { ...fair, game: 'pumpkin-pump' },
  { ...point, game: 'lamplighter', load: () => import('./lamplighter/open.ts') },
  { ...point, game: 'bouncing-light', load: () => import('./bouncing-light/open.ts') },
  { ...point, game: 'fold-and-snip', load: () => import('./fold-and-snip/open.ts') },
  { ...point, game: 'lamp-cat' },
  { ...point, game: 'square-crab' },
  { ...point, game: 'starfish' },
  { ...point, game: 'weathervane-gulls' },
  { ...point, game: 'which-way' },
  { ...point, game: 'right-turns', load: () => import('./right-turns/open.ts') },
  { ...point, game: 'sneaky-gnome' },
  { ...hollow, game: 'amoeba-dish', load: () => import('./amoeba-dish/open.ts') },
  { ...hollow, game: 'ring-the-bell', load: () => import('./ring-the-bell/open.ts') },
  { ...hollow, game: 'doubling-pond' },
  { ...hollow, game: 'echo-mouse' },
  { ...hollow, game: 'almost-frog' },
  { ...hollow, game: 'folding-paper' },
  { ...hollow, game: 'glowing-mushrooms' },
  { ...hollow, game: 'fish-story' },
  { ...hollow, game: 'share-water', load: () => import('./share-water/open.ts') },
]

export function builtGame(
  registry: readonly BuiltGame[],
  world: number,
  town: string,
  game: string,
): BuiltGame | undefined {
  return registry.find((b) => b.world === world && b.town === town && b.game === game)
}

/** A town's built games, in the map's order. */
export function gamesOf(
  registry: readonly BuiltGame[],
  data: WorldsData,
  world: number,
  town: string,
): readonly TownGame[] {
  const w = data.worlds.find((one) => one.world === world)
  const games = (w && findTown(w, town)?.games) ?? []
  return games.filter((g) => builtGame(registry, world, town, g.id))
}

/** As H-21 for stalls: every entry names a game on its town's list, once, and has a part to load if the view leans in, which
 *  it always does for a toy and a puzzle. */
export function gameProblems(registry: readonly BuiltGame[], data: WorldsData): string[] {
  const problems: string[] = []
  const seen = new Set<string>()
  for (const b of registry) {
    const key = `${String(b.world)}/${b.town}/${b.game}`
    if (seen.has(key)) problems.push(`${key}: listed twice`)
    seen.add(key)
    const world = data.worlds.find((w) => w.world === b.world)
    const game = world && findTown(world, b.town)?.games.find((g) => g.id === b.game)
    if (!game) problems.push(`${key}: no such game in any town`)
    else if (game.kind !== 'touch' && game.kind !== 'prank' && !b.load)
      problems.push(`${key}: a ${game.kind} needs a part of its own`)
  }
  return problems
}
