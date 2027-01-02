import { newKit } from '../../world-09/look.js'
import { gamesFrom } from '../../town/games.js'
import * as almostFrog from './almost-frog.js'
import * as amoebaDish from './amoeba-dish.js'
import * as doublingPond from './doubling-pond.js'
import * as echoMouse from './echo-mouse.js'
import * as fishStory from './fish-story.js'
import * as foldingPaper from './folding-paper.js'
import * as glowingMushrooms from './glowing-mushrooms.js'
import * as ringTheBell from './ring-the-bell.js'
import * as shareWater from './share-water.js'
// Halflife Hollow's games as they stand in the town: where each is, is in specs/design/world-09/growth/halflife-hollow.md §3.1, and
// what a file has, in ../../town/games.js.
export const PROPS = {
  'amoeba-dish': amoebaDish,
  'ring-the-bell': ringTheBell,
  'doubling-pond': doublingPond,
  'echo-mouse': echoMouse,
  'almost-frog': almostFrog,
  'folding-paper': foldingPaper,
  'glowing-mushrooms': glowingMushrooms,
  'fish-story': fishStory,
  'share-water': shareWater,
}
export const setOut = gamesFrom(PROPS, { kit: newKit })
