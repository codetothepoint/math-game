import { gamesFrom } from '../../town/games.js'
import * as catLeftovers from './cat-leftovers.js'
import * as crateOctopus from './crate-octopus.js'
import * as dockRopes from './dock-ropes.js'
import * as freeCat from './free-cat.js'
import * as fussyGulls from './fussy-gulls.js'
import * as lostCount from './lost-count.js'
import * as napiersRooster from './napiers-rooster.js'
import * as penPals from './pen-pals.js'
import * as ringingBuoys from './ringing-buoys.js'
// Port Myriad's games as they stand in the town: where each is, is in specs/design/world-04/port-ledger/port-myriad.md §3.1, and what
// a file has, in ../../town/games.js.
export const PROPS = {
  'dock-ropes': dockRopes,
  'cat-leftovers': catLeftovers,
  'free-cat': freeCat,
  'crate-octopus': crateOctopus,
  'ringing-buoys': ringingBuoys,
  'napiers-rooster': napiersRooster,
  'fussy-gulls': fussyGulls,
  'lost-count': lostCount,
  'pen-pals': penPals,
}
export const setOut = gamesFrom(PROPS)
