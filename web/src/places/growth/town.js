import { newKit } from '../world-09/look.js'
import { makeParts } from '../town/parts.js'
import { buildCultureRoom } from './culture.js'
import { buildGarden } from './garden.js'
import { buildGlasshouse } from './glass.js'
import { buildGround } from './ground.js'
import {
  AT_GLASS,
  GRID,
  STOP,
  WALK,
  beside,
  blocked,
  half,
  height,
  lie,
  reach,
  rim,
  wall,
} from './land.js'
import { makeStoneAndGlass } from './parts.js'
import { buildShops } from './shops.js'
import { buildStop } from './stop.js'
// Halflife Hollow (its id is growth): all that stands in it, and where people go
// (specs/design/world-09/growth/halflife-hollow.md §3).

export function buildTown(R) {
  const parts = makeParts(R, height, { kit: newKit, sunk: true }),
    { out } = parts
  const town = { ...parts, R }
  Object.assign(town, makeStoneAndGlass(town))
  buildGround(town)
  buildCultureRoom(town)
  buildShops(town)
  buildGlasshouse(town)
  buildStop(town)
  buildGarden(town)
  parts.build()
  parts.signs()
  const spot = (i, r) => beside(i, r - reach(i)),
    terrace = (u, v) => out.stalls.culture.f.w(u, v)
  return Object.assign(out, {
    height,
    lie,
    blocked,
    steps: () => false, // there are none
    grid: GRID,
    /** Where someone new to the town starts, and where those off the cable car go. */
    start: STOP.f.w(-3.2, 0.3),
    standing: ['luthier', 'print', 'savings', 'timber', 'rumor', 'seeds', 'vine', 'culture'],
    /** Where people stop on the way somewhere: along the road, on the terrace, on the walk, by the glasshouse. */
    spots: [
      ...[
        -0.7, -0.2, 0.35, 0.85, 1.2, 1.6, 1.85, 2.3, 2.75, 3.3, 3.62, 3.8, 4.35, 4.75, 5.3, 5.6,
        6.35, 6.7,
      ].map((i, n) => beside(i, (n % 2 ? 1 : -1) * (half(i) - 0.55))),
      ...[7.6, 8.2, 8.9].map((i) => beside(i)),
      ...[
        [-6, 0.9],
        [-3.4, 1.4],
        [5, 1.5],
      ].map((p) => terrace(...p)),
      spot(WALK.i1 - 0.3, (rim(WALK.i1 - 0.3) + wall(WALK.i1 - 0.3)) / 2 + 0.5),
      [AT_GLASS[0] - 0.9, AT_GLASS[1]],
    ],
  })
}
