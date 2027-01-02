// Port Myriad at play (its id is port-ledger; ../town/play.js has all that it shares with the other towns).
// specs/design/world-04/port-ledger/port-myriad.md
import { makeTown } from '../town/play.js'
import { CAST } from './cast.js'
import { buildCountry } from './country.js'
import { LOOKOUTS, QUAYSIDE, haul, roll, watch } from './days.js'
import { setOut } from './games/index.js'
import { WEST, YAW } from './land.js'
import { ROOMS } from './rooms.js'
import { buildTown } from './town.js'

// The light comes from the upper left of the usual view, as in every town of Tessera.
const SUN = ((v) => v.map((x) => x / Math.hypot(...v)))([-0.8, 1.15, -0.42])

export const makePortLedger = makeTown({
  stallOf: {
    warehouse: 'warehouse-floor',
    dock: 'loading-dock',
    counting: 'counting-house',
    harbor: 'harbor-board',
    weigh: 'weigh-station',
    ledger: 'ledger-office',
  },
  about: 'a river port of pale stone seen from above, with a floor of colored tiles in the middle',
  yaw: YAW,
  sun: SUN,
  light: { at: [18, 0], half: [54, 48] },
  ground: 0xb7d996,
  room: [46, 62],
  first: [6, -0.5],
  dir: WEST,
  build: buildTown,
  country: buildCountry,
  games: setOut,
  cast: {
    warehouse: CAST.shakuntala,
    dock: CAST.mary,
    counting: CAST.zu,
    harbor: CAST.grace,
    weigh: CAST.guillermo,
    ledger: CAST.dorothy,
    elbert: CAST.elbert,
    seki: CAST.seki,
    euphemia: CAST.euphemia,
    fazlur: CAST.fazlur,
    ismail: CAST.ismail,
    hertha: CAST.hertha,
  },
  rooms: ROOMS,
  visits: {
    doors: ['warehouse', 'counting', 'harbor', 'weigh', 'ledger'],
    counters: ['warehouse', 'counting', 'harbor', 'weigh', 'ledger'],
  },
  plans: { haul, watch, roll },
  closed: {
    // the road out past Weigh Station, and all the country east of the trees
    'compass-point': {
      bar: [43, -8.1, 44, -2.9],
      board: [45.4, -10.4, YAW + 0.2],
      fog: [[40, -115], [38, -80], [42, -58], [47, -42], [49, -28], [48.5, -18], [47.5, -12], [45.8, -5.5], [46.2, 0], [48, 6], [51, 16], [52, 28], [49, 40], [50, 55], [56, 75], [60, 115], [145, 115], [145, -115]], // prettier-ignore
    },
  },
  onWay: ({ x, z }) => x < 1.6 && Math.abs(z) < 2.4, // the gate
  people(person, { keepers: K, stalls }) {
    const at = (id) => stalls[id].f.a
    person('warehouse', ...K.warehouse, { face: WEST + 0.35 })
    person('dock', K.dock[0], K.dock[1], { y: K.dock[2], face: YAW - 0.9 })
    person('counting', ...K.counting, { face: at('counting') + 0.35 })
    person('harbor', ...K.harbor, { face: at('harbor') + 0.35 })
    person('weigh', ...K.weigh, { face: at('weigh') - 0.35 })
    person('ledger', ...K.ledger, { face: at('ledger') + 0.1 })
    person('elbert', ...QUAYSIDE, { plan: 'haul', push: 'crates', rest: 3, v: 1.2, face: 0.6 })
    person('seki', ...LOOKOUTS[0], { plan: 'watch', rest: 18, v: 0.95, face: WEST })
    person('euphemia', 7.3, -1.6, { plan: 'roll', rest: 2, v: 1.6 })
    person('fazlur', 9.6, -5.6, { plan: 'stroll', rest: 3, v: 1.8 })
    person('ismail', 7.6, 31.4, { plan: 'stroll', rest: 4, v: 1.5 })
    person('hertha', 25.2, -4.8, { plan: 'stroll', rest: 2, v: 1.7 })
  },
})
