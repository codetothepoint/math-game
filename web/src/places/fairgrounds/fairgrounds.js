// Fourfair at play (its id is fairgrounds; ../town/play.js has all that it shares with the other towns).
// specs/design/world-04/fairgrounds/fourfair.md
import { SUN } from '../../drawing/kit.js'
import { makeTown } from '../town/play.js'
import { CAST } from './cast.js'
import { buildCountry } from './country.js'
import {
  AWAY,
  GARDENER,
  LISTENING,
  LOOKING,
  PAINTING,
  jam,
  listen,
  look,
  mind,
  paint,
} from './days.js'
import { setOut } from './games/index.js'
import { TENT, YAW } from './land.js'
import { ROOMS } from './rooms.js'
import { buildTown } from './town.js'

export const makeFairgrounds = makeTown({
  stallOf: {
    paddock: 'paddock-builder',
    rope: 'rope-and-tailor',
    science: 'science-fair',
    planner: 'festival-planner',
  },
  about: 'a county fair with four great striped tents, and a lane from each of them to every other',
  yaw: YAW,
  sun: SUN,
  light: { at: [-4, -1], half: [55, 50] },
  ground: 0xa5d48c,
  room: [46, 62],
  first: [0, 0],
  dir: YAW + 0.2,
  build: buildTown,
  country: buildCountry,
  games: setOut,
  cast: {
    paddock: CAST.wangari,
    rope: CAST.rayhan,
    science: CAST.percy,
    planner: CAST.hedy,
    garrett: CAST.garrett,
    eunice: CAST.eunice,
    satyendra: CAST.satyendra,
    luther: CAST.luther,
    hisako: CAST.hisako,
    susan: CAST.susan,
  },
  rooms: ROOMS,
  visits: {
    doors: ['planner', 'science', 'rope'],
    counters: ['paddock', 'rope', 'science', 'planner'],
  },
  plans: { paint, jam, listen, mind, look },
  people(person, { keepers }) {
    for (const [id, turn] of Object.entries({
      paddock: -0.1,
      rope: 0.3,
      science: 0.35,
      planner: -0.1,
    }))
      // prettier-ignore
      person(id, ...keepers[id], { face: TENT[id].a + turn })
    person('garrett', ...PAINTING[0], { plan: 'paint', rest: 5, v: 1.3, face: 3.6 })
    person('eunice', ...AWAY[0], { plan: 'jam', rest: 2, v: 1.05, face: YAW })
    person('satyendra', ...LISTENING[0], { plan: 'listen', rest: 7, v: 0.95, face: -2.3 })
    person('luther', ...GARDENER[0], { plan: 'mind', rest: 4, v: 1.2, face: 2.6 })
    person('hisako', ...LOOKING[2], { plan: 'look', rest: 1.5, v: 1.75 })
    person('susan', -9.4, 20.6, { plan: 'stroll', push: 'pram', rest: 2, v: 1.25 })
  },
})
