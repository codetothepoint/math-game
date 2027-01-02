// Where the fog lies on World 4's map while a town is closed, and where its roads are closed (specs/design/world-04/places.md §1.1). A
// stretch of fog fills the land as the water shapes it, from bank to bank, and not only the town.
import { BLUFF } from './bluff.js'

/** Each town's stretch of land, as points [x, z] round it. */
export const FOG = {
  // all the land between the two rivers
  cogsworth: [
    [-10.2, -27],
    [-8.7, -19.5],
    [-9.2, -14.6],
    [-8.5, -10.6],
    [-7.8, -7.6],
    [-7.9, -5.2],
    [-7.9, -2.4],
    [-8.5, 0.6],
    [-8.2, 3],
    [-6.4, 4.6],
    [-3, 4.6],
    [0, 3.4],
    [2, 1.6],
    [3, -0.4],
    [3.5, -2.8],
    [3.6, -4.8],
    [3.4, -7],
    [2.6, -9.2],
    [2.3, -13],
    [3.9, -19],
    [2.4, -27],
  ],
  // the north of the land beyond the great river, up to the hills
  fairgrounds: [
    [4.7, -27],
    [6.5, -19],
    [5, -13],
    [5.4, -9.2],
    [6.2, -7],
    [6.6, -4.8],
    [6.7, -2.4],
    [8.6, -1.4],
    [10.6, -2.6],
    [11.8, -5],
    [13.4, -6.9],
    [16, -8.2],
    [19.4, -9.4],
    [24, -11],
    [30, -15],
    [30, -27],
  ],
  // Eulerwick's bluff, and the sea under it
  'compass-point': [
    [13.2, 6.2],
    [12, 3.8],
    [11.5, 0.4],
    [12, -2.6],
    [13.8, -5.4],
    [16.6, -7.2],
    [20, -8],
    [22.2, -5.4],
    [21.8, -1],
    [21.2, 2.6],
    [20.8, 5.6],
    [19, 7.2],
    [16, 7],
  ],
}
/** How high the ground is that it lies on: it fills the bluff's top as it does the land below. */
export function fogLift(x, z) {
  const k = Math.max(0, Math.min(1, (7 - Math.hypot(x - BLUFF.x, z - BLUFF.z)) / 3.4))
  return BLUFF.high * k * k * (3 - 2 * k)
}
/** bar: [x, z, to x, to z]. board: [x, z, turn]. */
export const GATES = {
  'hearthbake>cogsworth': { bar: [-12.05, -11.25, -11.75, -9.9], board: [-13.5, -11.9] },
  'port-ledger>compass-point': { bar: [15.45, 8, 13.95, 7.85], board: [17, 8.5] },
  'cogsworth>fairgrounds': { bar: [1.35, -9.95, 1.35, -8.55], board: [1.05, -11.2] },
  'compass-point>fairgrounds': { bar: [14.2, -5.2, 12.75, -4.85], board: [15.9, -5.3] },
}
