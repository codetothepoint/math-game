// Eulerwick at play (its id is compass-point; ../town/play.js has all that it shares with the other towns).
// specs/design/world-04/compass-point/eulerwick.md
import { makeTown } from '../town/play.js'
import { CAST } from './cast.js'
import { buildCountry } from './country.js'
import {
  LOOKOUTS,
  SHELLS,
  SIGHTS,
  SKATING,
  TABLE,
  along,
  fold,
  gather,
  gaze,
  light,
  skate,
  tour,
} from './days.js'
import { setOut } from './games/index.js'
import { SHOP, YAW, seen } from './land.js'
import { ROOMS } from './rooms.js'
import { buildTown } from './town.js'

/** From the left of the usual view and a little before it, so that every front is in the light. */
const SUN = ((v) => v.map((x) => x / Math.hypot(...v)))([-0.95, 1.2, -0.05])

export const makeCompassPoint = makeTown({
  stallOf: {
    light: 'lighthouse',
    tent: 'surveyors-tent',
    slide: 'slide-repair',
    ramp: 'skate-ramp',
    roads: 'road-crew',
    kites: 'kite-shop',
    glass: 'stained-glass',
  },
  about:
    'a town on a bluff by the sea: a lighthouse, six more shops, and twelve lanes round a compass of stone',
  yaw: YAW,
  sun: SUN,
  light: { at: seen(4, 0), half: [72, 68] },
  ground: 0xa5d48c,
  room: [50, 70],
  first: seen(0, 0),
  dir: YAW + 0.2,
  roll: 2,
  build: buildTown,
  games: setOut,
  country: buildCountry,
  cast: {
    light: CAST.hasan,
    tent: CAST.radhanath,
    slide: CAST.caroline,
    ramp: CAST.beatrice,
    roads: CAST.elijah,
    kites: CAST.gertrude,
    glass: CAST.vivienne,
    lewis: CAST.lewis,
    margherita: CAST.margherita,
    chandra: CAST.chandra,
    mileva: CAST.mileva,
    inge: CAST.inge,
    thabit: CAST.thabit,
    tadataka: CAST.tadataka,
    hertha: CAST.hertha,
  },
  rooms: ROOMS,
  visits: {
    doors: ['light', 'glass', 'roads', 'kites', 'tent', 'ramp'],
    counters: ['light', 'tent', 'slide', 'ramp', 'roads', 'kites', 'glass'],
  },
  plans: { light, fold, skate, gaze, gather, tour },
  closed: {
    // the road north-west between the fields, and all the country that way
    fairgrounds: {
      bar: [-49.4, -15.9, -52.3, -12.5],
      board: [-47.6, -18.2, YAW],
      fog: [[-8, -125], [-14, -95], [-22, -75], [-34, -62], [-46, -50], [-53, -38], [-54.5, -27], [-52.4, -19.5], [-53.6, -12.5], [-61, -3], [-72, 6], [-84, 13], [-105, 18], [-150, 22], [-150, -125]], // prettier-ignore
    },
  },
  people(person, { keepers }) {
    for (const [id, turn] of Object.entries({
      light: -0.3,
      tent: -0.3,
      slide: -0.1,
      ramp: -0.35,
      roads: 0.3,
      kites: 0.35,
      glass: -0.35,
    }))
      person(id, ...keepers[id], { face: SHOP[id].a + turn })
    person('lewis', ...along('light', 'glass')[0], { plan: 'light', rest: 3, v: 1.35 })
    person('margherita', ...TABLE[0], { plan: 'fold', rest: 8, v: 0.95, face: 0.8 })
    person('chandra', ...SKATING[0], { plan: 'skate', rest: 3, v: 2.1, face: 2.4 })
    person('mileva', ...LOOKOUTS[2], { plan: 'gaze', rest: 9, v: 0.95, face: Math.PI / 2 })
    person('inge', ...SHELLS[2], { plan: 'gather', rest: 2, v: 1.5, face: 0.5 })
    person('thabit', ...seen(-14, -26.9), { plan: 'stroll', push: 'pram', rest: 2, v: 1.3 })
    person('tadataka', ...SIGHTS[1], { plan: 'tour', rest: 4, v: 1.3, face: 0.8 })
    person('hertha', ...SIGHTS[0], { plan: 'tour', rest: 7, v: 1.15, face: -0.6 })
  },
})
