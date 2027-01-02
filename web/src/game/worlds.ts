// The worlds that are built (specs/worlds/): how each one's map and towns are loaded, and where AST-3R stands as it comes in.
import type { MakeWorldMap } from '../places/world-map/world-map.js'
import type { WorldsData } from '../data/worlds.ts'
import { BUILT_TOWNS, isBuiltTown, WORLD_OF, type MakeTown, type TownId } from '../places/town.ts'
import { isBuilt, type BuiltStall } from '../stalls/registry.ts'
import { makeRules, type Rules } from './open.ts'
import type { Stand } from './save.ts'

export interface BuiltTown {
  readonly load: () => Promise<MakeTown>
  /** Where AST-3R gets off the town's ride. */
  readonly quay: Stand
  /** The town's square, for a game that begins inside it (GF-13, H-24). */
  readonly square: Stand
  /** The color of its ground, while it opens. */
  readonly ground: string
}
export const TOWNS: Readonly<Record<TownId, BuiltTown>> = {
  hearthbake: {
    load: async () => (await import('../places/hearthbake/hearthbake.js')).makeHearthbake,
    quay: { x: 27.8, z: 21.7, dir: -Math.PI / 2 },
    square: { x: 2.7, z: 3.4, dir: 2.6 },
    ground: '#a5d48c',
  },
  'port-ledger': {
    load: async () => (await import('../places/port-ledger/port-ledger.js')).makePortLedger,
    quay: { x: -3.5, z: 0, dir: Math.PI / 2 },
    square: { x: 5.7, z: 2.6, dir: -Math.PI / 2 },
    ground: '#a5d48c',
  },
  cogsworth: {
    load: async () => (await import('../places/cogsworth/cogsworth.js')).makeCogsworth,
    quay: { x: 33.55, z: 14, dir: -Math.PI / 2 },
    square: { x: 5.3, z: 1.9, dir: -1.91 },
    ground: '#a5d48c',
  },
  fairgrounds: {
    load: async () => (await import('../places/fairgrounds/fairgrounds.js')).makeFairgrounds,
    quay: { x: -43.65, z: -6.4, dir: Math.PI / 2 },
    square: { x: 1.9, z: 2.6, dir: -2.51 },
    ground: '#a5d48c',
  },
  'compass-point': {
    load: async () => (await import('../places/compass-point/compass-point.js')).makeCompassPoint,
    quay: { x: 51.35, z: 33.6, dir: -Math.PI / 2 },
    square: { x: -2.5, z: 2.5, dir: 2.36 },
    ground: '#a5d48c',
  },
  growth: {
    load: async () => (await import('../places/growth/growth.js')).makeGrowth,
    quay: { x: -20.4, z: -34.3, dir: -0.72 },
    square: { x: 6.17, z: -18.17, dir: -0.5 },
    ground: '#e7cfa2',
  },
}

/** Each built world's map, by the world's number. */
const MAPS: Readonly<Record<number, () => Promise<MakeWorldMap>>> = {
  4: async () => (await import('../places/river-valley/river-valley.js')).makeRiverValley,
  9: async () => (await import('../places/world-09/map.js')).makeWorld9Map,
}
export function loadMap(world: number): Promise<MakeWorldMap> {
  const load = MAPS[world]
  if (!load) throw new Error(`world ${String(world)} is not built`)
  return load()
}
export const isBuiltWorld = (world: number): boolean => world in MAPS
export const townsOf = (world: number): readonly TownId[] =>
  BUILT_TOWNS.filter((id) => WORLD_OF[id] === world)
/** What opens what, among all that is built (TS-62). */
export const rulesFor = (data: WorldsData, registry: readonly BuiltStall[]): Rules =>
  makeRules(data, {
    world: isBuiltWorld,
    town: isBuiltTown,
    stall: (world, id) => isBuilt(registry, world, id),
  })
