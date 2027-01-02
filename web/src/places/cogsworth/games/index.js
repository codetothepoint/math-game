import { gamesFrom } from '../../town/games.js'
import * as busyBee from './busy-bee.js'
import * as cabbageCaterpillar from './cabbage-caterpillar.js'
import * as cogBench from './cog-bench.js'
import * as countingSheep from './counting-sheep.js'
import * as cuckooHouse from './cuckoo-house.js'
import * as doveRows from './dove-rows.js'
import * as mouseAndClock from './mouse-and-clock.js'
import * as musicalCats from './musical-cats.js'
import * as numberWall from './number-wall.js'
import * as partyTables from './party-tables.js'
import * as pump from './pump.js'
import * as thirteenOclock from './thirteen-oclock.js'
// Evenwheel's games as they stand in the town: where each is, is in specs/design/world-04/cogsworth/evenwheel.md §6, and what a file has,
// in ../../town/games.js.
export const PROPS = {
  'cog-bench': cogBench,
  'busy-bee': busyBee,
  'dove-rows': doveRows,
  'mouse-and-clock': mouseAndClock,
  'counting-sheep': countingSheep,
  'cabbage-caterpillar': cabbageCaterpillar,
  'musical-cats': musicalCats,
  'party-tables': partyTables,
  pump,
  'number-wall': numberWall,
  'thirteen-oclock': thirteenOclock,
  'cuckoo-house': cuckooHouse,
}
export const setOut = gamesFrom(PROPS)
