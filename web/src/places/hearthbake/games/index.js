import { gamesFrom } from '../../town/games.js'
import * as bottleBand from './bottle-band.js'
import * as bubbleTrouble from './bubble-trouble.js'
import * as cakeTower from './cake-tower.js'
import * as cart1729 from './cart-1729.js'
import * as copycatDoor from './copycat-door.js'
import * as countingFlowers from './counting-flowers.js'
import * as drawingMachine from './drawing-machine.js'
import * as duckShuffle from './duck-shuffle.js'
import * as oneSidedBelt from './one-sided-belt.js'
import * as orangePyramid from './orange-pyramid.js'
import * as peaDrop from './pea-drop.js'
import * as pennyFrog from './penny-frog.js'
import * as pigeonPizza from './pigeon-pizza.js'
import * as pizzaThief from './pizza-thief.js'
import * as quiltAnimals from './quilt-animals.js'
import * as ringingStones from './ringing-stones.js'
import * as sillySeesaw from './silly-seesaw.js'
import * as slidingPicture from './sliding-picture.js'
import * as thirstyPots from './thirsty-pots.js'
import * as winkingCottage from './winking-cottage.js'
// Octus Valley's games as they stand in the town: where each is, is in specs/design/world-04/places.md §2.1, and what a file has,
// in ../../town/games.js.
export const PROPS = {
  'ringing-stones': ringingStones,
  'duck-shuffle': duckShuffle,
  'orange-pyramid': orangePyramid,
  'one-sided-belt': oneSidedBelt,
  'counting-flowers': countingFlowers,
  'cart-1729': cart1729,
  'pigeon-pizza': pigeonPizza,
  'drawing-machine': drawingMachine,
  'penny-frog': pennyFrog,
  'bottle-band': bottleBand,
  'pea-drop': peaDrop,
  'cake-tower': cakeTower,
  'quilt-animals': quiltAnimals,
  'thirsty-pots': thirstyPots,
  'silly-seesaw': sillySeesaw,
  'sliding-picture': slidingPicture,
  'bubble-trouble': bubbleTrouble,
  'copycat-door': copycatDoor,
  'winking-cottage': winkingCottage,
  'pizza-thief': pizzaThief,
}
export const setOut = gamesFrom(PROPS)
