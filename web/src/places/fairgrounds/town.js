import { makeParts } from '../town/parts.js'
import { buildAbout } from './about.js'
import { buildGround } from './ground.js'
import { GRID, SPOTS, blocked, height } from './land.js'
import { buildLanding } from './landing.js'
import { makeLive } from './live.js'
import { buildMap } from './map.js'
import { buildMiddle } from './middle.js'
import { buildPaddockBuilder } from './paddock.js'
import { FAIR } from './parts.js'
import { buildPlanner } from './planner.js'
import { buildScience } from './science.js'
import { buildSights } from './sights.js'
import { buildTailor } from './tailor.js'
// Fourfair (its id is fairgrounds): four tents, a lane from each to every other, and what grows and stands between
// (specs/design/world-04/fairgrounds/fourfair.md §3). Each tent has a file of its own.

/** Trees, pines and bushes, where they hide neither a front nor a lane from the usual view: [x, z, size]. */
const TREES = [
    ...[[-11.6, -31.4, 1.15], [9.4, -30.6, 1.2], [21.4, -28.6, 1.15], [30.4, -22.6, 1.1], [-17.6, -29.6, 1.2]], // prettier-ignore
    ...[[-27.2, -20.2, 1.1], [-12.2, -6.4, 0.95], [-31.4, -20.6, 1.15], [-37.6, -13.6, 1.05], [-10.6, 13.4, 1]], // prettier-ignore
    ...[[6.6, 13.2, 1], [-6.4, 28.4, 1.15], [27.4, 27.8, 1.15], [6.2, 29.4, 1.1], [-28.4, 27.6, 1.15]], // prettier-ignore
    ...[[32.6, 7, 1.1], [15.4, -5.6, 0.95], [-36.8, 27.4, 1.1], [31.6, -3.4, 1.05], [-22.6, 23.6, 1.1]], // prettier-ignore
  ],
  PINES = [[15.6, -31.4, 1.25], [27, -29.6, 1.3], [-24.4, -31.6, 1.25], [-36.4, -26, 1.2], [33, 27, 1.2], [-15.4, 30.6, 1.2]], // prettier-ignore
  BUSHES = [
    ...[[-8.6, -23.6, '#7fa8ea'], [5.6, -14.6, '#ff8fa8'], [17.6, -16.4, '#ffffff'], [14.4, 1.4, '#ffd45e']], // prettier-ignore
    ...[[-9.8, -2.6, '#ff8fa8'], [-13.2, -11.6, '#ffffff'], [3.4, 14.8, '#ffd45e'], [-7.4, 16.2, '#b79df0']], // prettier-ignore
    ...[[-26.6, -2.6, '#ffffff'], [-38.6, 12.4, '#ff8fa8'], [26.2, 23, '#7fa8ea'], [17.8, 19.6, null]], // prettier-ignore
    ...[[8.6, 24.6, '#ff8fa8'], [-29.8, -2, null], [24.6, -20.6, '#ffd45e'], [-20.4, 20.4, null]], // prettier-ignore
  ],
  BENCHES = [[7.6, 6.9, -2.2], [-10.5, 2.9, 0.64], [-17.6, 15.4, 2.6], [5.6, -19.2, 3.1], [-20.4, -9, 1.45]] // prettier-ignore
/** The caravans: [x, z, which way the door looks, the body's colors, the roof's, whether it is a small stage]. And where the roads leave: [x, z, [[name, way]]]. */
const PLACES = {
  caravans: [
    [-29.6, -14.6, 0.75, ['#7cc7c0', '#2f9c93', FAIR.tealI], [FAIR.cream, FAIR.ink]],
    [31, -15.4, -0.35, ['#ffd98a', '#d9503a', FAIR.redI], ['#e4573d', FAIR.redI]],
    [-14.6, 26.8, 0.5, ['#f2a7b4', '#a5425c', '#4c1626'], ['#8fb6e8', FAIR.blueI]],
    // the acrobats' (./games/how-many.js)
    [SPOTS.wagon.x, SPOTS.wagon.z, SPOTS.wagon.a, ['#a9c8f0', '#3f7fcb', FAIR.blueI], ['#fbc231', FAIR.yellowI], true], // prettier-ignore
  ],
  signposts: [
    [-19.6, -17.2, [['Evenwheel', Math.PI * 0.94]]],
    [28.2, 14.4, [['Eulerwick', -0.18]]],
  ],
}

export function buildTown(R) {
  const parts = makeParts(R, height),
    { out, zone, tree, pine, bush, bench } = parts,
    town = { ...parts, live: makeLive(R, out) }
  /** What answers a tap, and is no game (./answers.js). */
  out.answers = []
  buildGround(town)
  buildPlanner(town, R)
  buildScience(town, R)
  buildPaddockBuilder(town)
  buildTailor(town, R)
  buildMiddle(town)
  buildMap(town)
  buildSights(town)
  buildLanding(town)
  buildAbout(town, PLACES)

  /* ---- what grows and stands between ---- */
  const k = zone()
  for (const at of TREES) tree(k, ...at)
  for (const at of PINES) pine(k, ...at)
  for (const [x, z, c] of BUSHES) bush(k, x, z, 1.1, c)
  for (const at of BENCHES) bench(...at)

  parts.build()
  parts.signs()
  town.live.done()
  return Object.assign(out, {
    height,
    blocked,
    steps: () => false, // there are none
    grid: GRID,
    /** Where someone new to the town starts: on the round floor, with the tents all round. */
    start: [1.9, 2.6],
    standing: ['paddock', 'rope', 'science', 'planner'],
    /** Where small games go (fourfair.md §6). */
    places: SPOTS,
    /** Where people stop on the way somewhere: all in the open. */
    spots: [
      ...[[2.6, -2.8], [6.3, 1.2], [1, 6.4], [-6.3, 2.6], [1, -12.4], [3.6, -21.4], [-5.8, -20.4]], // prettier-ignore
      ...[[-16.2, -9.6], [-17.8, 1.6], [-13, 9.2], [-18.6, 13.4], [-9.6, 20.8], [2.4, 21.2]], // prettier-ignore
      ...[[14.6, 9.4], [12.6, 18.6], [24.6, 13.6], [28, -1.6], [26, -9.4], [17.6, -18], [10.8, -9.4]], // prettier-ignore
      ...[[-28.6, -5.8], [-21.6, -23.4], [14.2, -9.2], [23.6, -4.4], [-28.4, 15.2], [6.4, -7.8]], // prettier-ignore
    ],
  })
}
