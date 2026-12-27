// World 9 seen from above (specs/design/world-09/places.md §1, §2).
import type { MapEnv, MapTown, WorldMap } from '../world-map/world-map.js'

export const TOWNS: readonly MapTown[]
/** Its ride is the cable cars, from one stop to another. A spot is `spaceport` or a town's id in `specs/worlds/world-09.yaml`. */
export function makeWorld9Map(host: HTMLElement, env: MapEnv): WorldMap
