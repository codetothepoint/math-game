// Evenwheel at play (its id is cogsworth; ../town/play.js has all that it shares with the other towns).
// specs/design/world-04/cogsworth/evenwheel.md
import { SUN } from '../../drawing/kit.js'
import { makeTown } from '../town/play.js'
import { CAST } from './cast.js'
import { buildCountry } from './country.js'
import { MIDDLE, ROWS, WORKSHOP, hop, mend, middle, oil, onTooth, weed } from './days.js'
import { setOut } from './games/index.js'
import { COG, YAW } from './land.js'
import { ROOMS } from './rooms.js'
import { buildTown } from './town.js'

const place = {
  stallOf: {
    barn: 'feed-barn',
    garden: 'garden-plots',
    clock: 'clock-tower',
    hall: 'town-hall-errands',
  },
  about: 'a town round four great cogs of stone that lie in the grass, tooth in tooth',
  yaw: YAW,
  sun: SUN,
  light: { at: [-2, -1], half: [52, 47] },
  ground: 0xa5d48c,
  room: [46, 62],
  first: [3, 0],
  dir: YAW + 0.2,
  build: buildTown,
  country: buildCountry,
  games: setOut,
  cast: {
    barn: CAST.george,
    garden: CAST.janaki,
    clock: CAST.elsie,
    hall: CAST.maryam,
    christiaan: CAST.christiaan,
    evelyn: CAST.evelyn,
    abbas: CAST.abbas,
    fe: CAST.fe,
    yuan: CAST.yuan,
    norbert: CAST.norbert,
  },
  rooms: ROOMS,
  visits: { doors: ['hall', 'garden', 'clock'], counters: ['barn', 'garden', 'clock', 'hall'] },
  plans: { mend, middle, weed, oil },
  closed: {
    // the road north, before it turns to its bridge, and all the country over the river
    fairgrounds: {
      bar: [20, -32.2, 24.3, -32.8],
      board: [18.3, -33.6, YAW - 0.2],
      fog: [[2, -120], [6, -85], [9, -62], [12, -48], [17.5, -39], [23, -35.4], [29, -35.6], [35, -33.6], [39.5, -26], [41.5, -12], [43, 4], [44, 22], [44, 45], [46, 70], [50, 120], [140, 120], [140, -120]], // prettier-ignore
    },
  },
  people(person, { keepers, stalls }) {
    for (const [id, turn] of Object.entries({ barn: -0.2, garden: 0.1, clock: 0.15, hall: 0.3 }))
      person(id, ...keepers[id], { face: stalls[id].f.a + turn })
    person('christiaan', ...WORKSHOP, { plan: 'mend', push: 'clock', rest: 4, v: 1.1, face: 0.6 })
    person('evelyn', ...onTooth(COG.garden, 3), { plan: 'hop', rest: 0.5, v: 2 })
    person('abbas', ...MIDDLE[0], { plan: 'middle', rest: 9, v: 1.05, face: YAW })
    person('fe', 14.6, 15.2, { plan: 'stroll', push: 'pram', rest: 2, v: 1.25 })
    person('yuan', ...ROWS[1], { plan: 'weed', rest: 5, v: 1.3, face: 0.4 })
    person('norbert', -14.4, -12.3, { plan: 'oil', rest: 3, v: 1.6 })
  },
}
/** Evelyn has to know whether motion is to be reduced. */
export const makeCogsworth = (host, env) =>
  makeTown({
    ...place,
    plans: { ...place.plans, hop: (w, play) => hop(w, { ...play, calm: env.calm }) },
  })(host, env)
