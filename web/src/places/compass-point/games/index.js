import { gamesFrom } from '../../town/games.js'
import * as bouncingLight from './bouncing-light.js'
import * as foldAndSnip from './fold-and-snip.js'
import * as lampCat from './lamp-cat.js'
import * as lamplighter from './lamplighter.js'
import * as sneakyGnome from './sneaky-gnome.js'
import * as squareCrab from './square-crab.js'
import * as starfish from './starfish.js'
import * as weathervaneGulls from './weathervane-gulls.js'
import * as rightTurns from './right-turns.js'
import * as whichWay from './which-way.js'
// Eulerwick's games as they stand in the town: where each is, is in specs/design/world-04/compass-point/eulerwick.md §6, and what a file
// has, in ../../town/games.js.
export const PROPS = {
  lamplighter,
  'bouncing-light': bouncingLight,
  'fold-and-snip': foldAndSnip,
  'lamp-cat': lampCat,
  'square-crab': squareCrab,
  starfish,
  'weathervane-gulls': weathervaneGulls,
  'which-way': whichWay,
  'right-turns': rightTurns,
  'sneaky-gnome': sneakyGnome,
}
export const setOut = gamesFrom(PROPS)
