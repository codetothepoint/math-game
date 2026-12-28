import { gamesFrom } from '../../town/games.js'
import * as cabbageCaterpillar from './cabbage-caterpillar.js'
import * as cogBench from './cog-bench.js'
import * as countingSheep from './counting-sheep.js'
import * as dovecote from './dovecote.js'
import * as mouseAndClock from './mouse-and-clock.js'
import * as musicalCats from './musical-cats.js'
import * as ringOfPots from './ring-of-pots.js'
// Evenwheel's games as they stand in the town: where each is, is in specs/design/world-04/cogsworth/evenwheel.md §6, and what a file has,
// in ../../town/games.js.
export const PROPS = {
  'cog-bench': cogBench,
  'ring-of-pots': ringOfPots,
  dovecote,
  'mouse-and-clock': mouseAndClock,
  'counting-sheep': countingSheep,
  'cabbage-caterpillar': cabbageCaterpillar,
  'musical-cats': musicalCats,
}
export const setOut = gamesFrom(PROPS)
