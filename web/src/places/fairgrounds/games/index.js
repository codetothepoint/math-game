import { gamesFrom } from '../../town/games.js'
import * as fourColors from './four-colors.js'
import * as funhouseMirrors from './funhouse-mirrors.js'
import * as goatGarden from './goat-garden.js'
import * as highStriker from './high-striker.js'
import * as howMany from './how-many.js'
import * as inchworm from './inchworm.js'
import * as pigPens from './pig-pens.js'
import * as pumpkinPump from './pumpkin-pump.js'
import * as ribbonGoose from './ribbon-goose.js'
import * as threeSticks from './three-sticks.js'
// Fourfair's games as they stand in the town: where each is, is in specs/design/world-04/fairgrounds/fourfair.md §6, and what a file
// has, in ../../town/games.js.
export const PROPS = {
  'four-colors': fourColors,
  'three-sticks': threeSticks,
  'pig-pens': pigPens,
  inchworm,
  'funhouse-mirrors': funhouseMirrors,
  'high-striker': highStriker,
  'ribbon-goose': ribbonGoose,
  'how-many': howMany,
  'goat-garden': goatGarden,
  'pumpkin-pump': pumpkinPump,
}
export const setOut = gamesFrom(PROPS)
