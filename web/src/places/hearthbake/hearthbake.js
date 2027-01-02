// Hearthbake at play (../town/play.js has all that it shares with the other towns).
import { SUN } from '../../drawing/kit.js'
import { makeTown } from '../town/play.js'
import { buildCountry } from './country.js'
import { setOut } from './games/index.js'
import { People } from './people.js'
import { ROOMS } from './rooms.js'
import { BRIDGE, buildTown } from './town.js'

const YAW = Math.PI / 4,
  // The town's own short names for its doors, and the stall behind each.
  stallOf = {
    bakery: 'bakery',
    pizza: 'pizza-counter',
    fabric: 'fabric-shop',
    juice: 'juice-stand',
    produce: 'produce-scale',
    coins: 'coin-counter',
    tags: 'price-tags',
    bulk: 'bulk-bins',
  },
  counters = Object.keys(stallOf).filter((id) => id !== 'bakery')

/** Ada takes bread round to the other stalls. */
function breadRound(w, { town, call, through, doorFree, free, pick, room }) {
  const { stand } = town.stalls.bakery
  if (room() === 'bakery') return void (w.rest = 1)
  if (!w.carry) {
    if (!doorFree('bakery', w) || !free(stand, w)) return void (w.rest = 0.8)
    w.carry = 'soon'
    w.go([...stand], () => {
      through('bakery', w, 2)
      if (!w.busy) w.carry = null
    })
    return
  }
  w.carry = 'bread'
  call(w, pick(counters), (k) => {
    w.rest = 2.2
    w.next = () => {
      w.carry = null
      k.waveT = 1.6
      w.waveT = 1.2
      w.rest = 1.6
      w.next = () =>
        w.go([...town.keepers.ada], () => {
          w.face = 0.45
          w.rest = 6 + Math.random() * 4
        })
    }
  })
}

export const makeHearthbake = makeTown({
  stallOf,
  about: 'a small market town seen from above',
  yaw: YAW,
  sun: SUN,
  light: { at: [5, 2.3], half: [49, 44] },
  ground: 0xa5d48c,
  room: [46, 62],
  first: [2.4, 1],
  dir: 0.6,
  build: buildTown,
  country: buildCountry,
  games: setOut,
  cast: People.CAST,
  rooms: ROOMS,
  visits: { doors: ['bakery', 'pizza', 'fabric', 'coins', 'tags', 'bulk'], counters },
  plans: { ada: breadRound },
  closed: {
    // the farm road east, past the orchard, and all the country on that side of the river
    cogsworth: {
      bar: [47.7, 3.1, 47, 7.1],
      board: [46.2, 1.7, YAW - 0.35],
      fog: [[30, -100], [33, -75], [38, -55], [42, -38], [46, -24], [49.5, -12], [50, -3], [49.6, 4], [50, 10], [48, 17], [45, 26], [44, 36], [47, 48], [50, 62], [52, 100], [135, 100], [135, -100]], // prettier-ignore
    },
  },
  onWay: (w) => w.x > BRIDGE.x0 - 1 && w.x < BRIDGE.x1 + 1 && Math.abs(w.z - BRIDGE.z) < 2,
  people(person, { keepers: K, stalls }) {
    const at = (id) => stalls[id].f.a
    person('pizza', ...K.pizza, { face: at('pizza') + 0.35 })
    person('fabric', ...K.fabric, { face: at('fabric') - 0.2 })
    person('juice', K.juice[0], K.juice[1], { y: K.juice[2], face: YAW - 0.5 })
    person('produce', ...K.produce, { face: at('produce') - 0.2 })
    person('coins', ...K.coins, { face: at('coins') + 0.3 })
    person('tags', ...K.tags, { face: at('tags') + 0.2 })
    person('bulk', ...K.bulk, { face: at('bulk') - 0.2 })
    person('ada', ...K.ada, { face: 0.45, v: 1.6, rest: 7, plan: 'ada' })
    person('walker1', 6.5, -9.8, { plan: 'stroll', v: 1.4, push: 'cart' })
    person('walker2', -3.6, 11.7, { plan: 'stroll', rest: 2, v: 1.25, push: 'pram' })
    person('walker3', 16.4, 4.6, { plan: 'stroll', rest: 0.5, v: 1.85 })
    person('walker4', 5.2, 4.8, { plan: 'stroll', rest: 0.2, v: 1.9 })
    person('walker5', -12.1, -1.6, { plan: 'stroll', rest: 1, v: 1.05 })
  },
  /** Ada is in the Bakery's own picture, so she isn't in the town meanwhile. */
  inside(id, folk, on) {
    if (id !== 'bakery') return
    const ada = folk.find((w) => w.id === 'ada')
    if (on) {
      ada.held = ada.fig.visible
      ada.fig.visible = false
    } else ada.fig.visible = ada.held || !ada.inside
  },
})
