import { makeParts } from '../town/parts.js'
import { makeLive } from '../fairgrounds/live.js'
import { buildCoast } from './coast.js'
import { STOPS } from './days.js'
import { buildDown } from './down.js'
import { buildGlass } from './glass.js'
import { buildGround } from './ground.js'
import { buildKnoll } from './knoll.js'
import { GRID, SPOTS, blocked, height, lie, onDown, seen } from './land.js'
import { buildGulls } from './gulls.js'
import { buildKites } from './kites.js'
import { PERCHES, buildLanding } from './landing.js'
import { buildLighthouse } from './lighthouse.js'
import { buildMiddle } from './middle.js'
import { buildPlants } from './plants.js'
import { buildRamp } from './ramp.js'
import { buildRoads } from './roads.js'
import { buildSlide } from './slide.js'
import { buildTent } from './tent.js'
// Eulerwick (its id is compass-point): seven shops on a bluff by the sea, and twelve lanes that join six of them
// (specs/design/world-04/compass-point/eulerwick.md §3). Each shop has a file of its own.

export function buildTown(R) {
  const parts = makeParts(R, height, { sunk: true }),
    { out } = parts,
    town = { ...parts, live: makeLive(R, out) }
  /** What answers a tap, and is no game. */
  out.answers = []
  /** Where nothing small is strewn on the sand. */
  town.keepClear = (x, z, m) =>
    !!onDown(x, z, 2 + m) ||
    [SPOTS.crab, SPOTS.pool].some((o) => Math.hypot(o.x - x, o.z - z) < o.r + 0.6 + m)
  buildGround(town)
  buildCoast(town)
  buildDown(town)
  buildKnoll(town)
  buildMiddle(town)
  buildLanding(town)
  buildLighthouse(town)
  buildGlass(town)
  buildRoads(town)
  buildKites(town)
  buildTent(town, R)
  buildRamp(town)
  buildSlide(town)
  buildPlants(town)
  buildGulls(town, PERCHES)

  parts.build()
  parts.signs()
  town.live.done()
  return Object.assign(out, {
    height,
    lie,
    blocked,
    steps: () => false, // there are none
    grid: GRID,
    /** Where someone new to the town starts: on the round floor. */
    start: [-3.54, 1.27],
    standing: Object.keys(out.keepers),
    /** Where small games go (eulerwick.md §6). */
    places: SPOTS,
    /** Where people stop on the way somewhere: all in the open. */
    spots: STOPS,
  })
}
