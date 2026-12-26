// Port Myriad at play (its id is port-ledger; ../town/play.js has all that it shares with the other towns).
// specs/design/world-04/port-ledger/port-myriad.md
import { People } from '../hearthbake/people.js'
import { makeTown } from '../town/play.js'
import { CAST } from './cast.js'
import { buildCountry } from './country.js'
import { LOOKOUTS, QUAYSIDE, haul, roll, watch } from './days.js'
import { WEST, YAW } from './land.js'
import { ROOMS } from './rooms.js'
import { buildTown } from './town.js'

// The light comes from the upper left of the usual view, as in every town of Tessera.
const SUN = ((v) => v.map((x) => x / Math.hypot(...v)))([-0.8, 1.15, -0.42])

export const makePortLedger = makeTown({
  stallOf: { warehouse: 'warehouse-floor', dock: 'loading-dock' },
  about: 'a river port of pale stone seen from above, with a floor of colored tiles in the middle',
  yaw: YAW,
  sun: SUN,
  light: { at: [9, 0], half: [48, 46] },
  ground: 0xb7d996,
  room: [46, 62],
  first: [6, -0.5],
  toward: [8, -1],
  dir: WEST,
  build: buildTown,
  country: buildCountry,
  cast: {
    warehouse: CAST.shakuntala,
    dock: CAST.mary,
    elbert: CAST.elbert,
    seki: CAST.seki,
    euphemia: CAST.euphemia,
    visitor: People.CAST.walker3, // over from Octus Valley on the boat
  },
  rooms: ROOMS,
  visits: { doors: ['warehouse'], counters: ['warehouse'] },
  plans: { haul, watch, roll },
  onWay: ({ x, z }) => x < 1.6 && Math.abs(z) < 2.4, // the gate
  people(person, { keepers: K }) {
    person('warehouse', ...K.warehouse, { face: WEST + 0.35 })
    person('dock', K.dock[0], K.dock[1], { y: K.dock[2], face: YAW - 0.9 })
    person('elbert', ...QUAYSIDE, { plan: 'haul', push: 'crates', rest: 3, v: 1.2, face: 0.6 })
    person('seki', ...LOOKOUTS[0], { plan: 'watch', rest: 18, v: 0.95, face: WEST })
    person('euphemia', 7.3, -1.6, { plan: 'roll', rest: 2, v: 1.6 })
    person('visitor', 9.6, -5.6, { plan: 'stroll', rest: 3, v: 1.8 })
  },
})
