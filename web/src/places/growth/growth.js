// Halflife Hollow at play (its id is growth; ../town/play.js has all that it shares with the other towns).
// specs/design/world-09/growth/halflife-hollow.md
import { S } from '../world-09/land.js'
import { DUSK, SUN, lightUp, newKit } from '../world-09/look.js'
import { People9 } from '../world-09/people.js'
import { makeTown } from '../town/play.js'
import { buildCountry } from './country.js'
import { LAB, TRACK, GROWING, measure, sample, train } from './days.js'
import { SQUARE, YAW } from './land.js'
import { setOut } from './games/index.js'
import { ROOMS } from './rooms.js'
import { buildTown } from './town.js'

const { CAST } = People9
export const makeGrowth = makeTown({
  stallOf: {
    culture: 'culture-room',
    luthier: 'luthier',
    print: 'fine-print',
    savings: 'savings-office',
    timber: 'timber-lab',
    rumor: 'rumor-mill',
    seeds: 'seed-bank',
    studio: 'glass-studio',
  },
  about: 'a town along a road that winds down into a round hollow, with a glasshouse in the middle',
  yaw: YAW,
  sun: SUN,
  light: { at: [0, 0], half: [52, 52] },
  ground: 0xe7cfa2,
  room: [46, 62],
  first: SQUARE,
  dir: -0.5,
  look: {
    people: People9,
    tall: 0.92,
    kit: newKit,
    light: lightUp,
    wash: DUSK,
    back: S.top,
    room: 1.12,
  },
  build: buildTown,
  country: buildCountry,
  games: setOut,
  cast: {
    culture: CAST.ynes,
    luthier: CAST.marie,
    print: CAST.cesar,
    savings: CAST.sameera,
    timber: CAST.emmett,
    rumor: CAST.otis,
    seeds: CAST.chien,
    studio: CAST.griffith,
    lise: CAST.lise,
    percy: CAST.percy,
    sofya: CAST.sofya,
    jagadish: CAST.jagadish,
    wangari: CAST.wangari,
    kiyoshi: CAST.kiyoshi,
  },
  rooms: ROOMS,
  visits: {
    doors: ['culture', 'luthier', 'print', 'savings', 'timber', 'rumor', 'studio'],
    counters: ['luthier', 'print', 'savings', 'timber', 'rumor', 'seeds', 'studio'],
  },
  plans: { train, sample, measure },
  people(person, { keepers, stalls }) {
    for (const [id, turn] of Object.entries({
      ...{ culture: 0.35, luthier: -0.3, print: 0.35, savings: -0.3 },
      ...{ timber: -0.3, rumor: -0.3, seeds: -0.2, studio: 0.3 },
    }))
      person(id, ...keepers[id], { face: stalls[id].f.a + turn })
    person('percy', ...LAB, { plan: 'sample', rest: 6, v: 1.5, face: 0.3 })
    person('sofya', ...TRACK[3], { plan: 'train', rest: 2, v: 2.1 })
    person('jagadish', ...GROWING[1], { plan: 'measure', rest: 8, v: 1.1 })
    person('wangari', -11.4, 26.6, { plan: 'stroll', rest: 3, v: 1.4 })
    person('lise', 9.5, 1.6, { plan: 'stroll', rest: 5, v: 1.2 })
    person('kiyoshi', 13.6, -13.4, { plan: 'stroll', rest: 1, v: 1.8 })
  },
})
