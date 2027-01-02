// What Fourfair's people do all day, and where (specs/design/world-04/fairgrounds/fourfair.md §5).
import { BAND_STAND, MAP, SPOTS, TENT, before } from './land.js'

/** Somewhere from this list that is free, and not where they are now. */
const elsewhere = (list, w, { free, pick }, near = 1.4) => {
  const some = list.filter((p) => Math.hypot(p[0] - w.x, p[1] - w.z) > near && free(p, w, 1))
  return some.length ? pick(some) : null
}
const toward = (w, { x, z }) => Math.atan2(x - w.x, z - w.z)
/** A plan that is a round of places: they go to one, look at `what`, and rest there a while. */
const round =
  (list, what, [least, more]) =>
  (w, play) => {
    const to = elsewhere(list, w, play)
    if (!to) return void (w.rest = 2)
    w.go([...to], () => {
      w.face = toward(w, typeof what === 'function' ? what(w) : what)
      w.rest = least + Math.random() * more
    })
  }

/** Garrett is at his table, or in front of the map with his head on one side, or a few steps back from it. */
export const PAINTING = [
  before(SPOTS.colors, -1.45, 0.92),
  before(SPOTS.colors, -0.9, -1.25),
  before(MAP, -1.6, 1.75),
  before(MAP, 1.4, 1.8),
  before(MAP, 0.4, 3.6),
]
const at = (w, to) => Math.hypot(w.x - to[0], w.z - to[1]) < 0.3
export const paint = round(
  PAINTING,
  (w) => (at(w, PAINTING[0]) || at(w, PAINTING[1]) ? SPOTS.colors : MAP),
  [4, 6],
)

/** Eunice has a jar of jam in the contest. She goes to look at it from the end of the table,
 *  where she doesn't stand before the goose, goes off to see the fair, and has to look again. */
export const JAM = before(SPOTS.prizes, -2.85, 0.95),
  AWAY = [[26.6, -5.4], [18.4, -4.6], [10.4, -20.7], [14, -9], [7.6, -7.4], [1.2, -14.4]] // prettier-ignore
export function jam(w, play) {
  const home = !w.looked,
    to = home ? (play.free(JAM, w, 1) ? JAM : null) : elsewhere(AWAY, w, play)
  if (!to) return void (w.rest = 1)
  w.go([...to], () => {
    w.looked = home
    w.face = home ? SPOTS.prizes.a + Math.PI * 0.6 : Math.PI / 4
    w.rest = (home ? 7 : 3) + Math.random() * 4
  })
}

/** Satyendra listens to the band, now from here and now from there. */
export const LISTENING = [[-0.9, 1.7], [0.9, -1.3], [0.4, -3.7], [-0.8, 4.1], [3.4, 0.6]] // prettier-ignore
export const listen = round(LISTENING, BAND_STAND, [9, 10])

/** Luther doesn't leave his pumpkin for long: round it, and once as far as the other vegetables. */
export const GARDENER = [[15.65, -21.15], [20.2, -24.2], [19.3, -25.7], [15.6, -22.9], [9.6, -23.1]] // prettier-ignore
export const mind = round(GARDENER, SPOTS.pumpkin, [6, 8])

/** Hisako goes from tent to tent, and looks in at each, and at the curtain of the acrobats' wagon. */
export const LOOKING = [
  before(TENT.planner, 1.4, 3.2),
  before(TENT.science, 1.5, 3),
  before(TENT.paddock, -1.7, 3.3),
  before(TENT.rope, -1.2, 3.2),
  before(SPOTS.mirrors, 1.2, 1.4),
  [-37.4, 6.4],
  before(SPOTS.wagon, -1.9, 2.4),
]
export const look = round(
  LOOKING,
  (w) =>
    [...Object.values(TENT), SPOTS.mirrors, SPOTS.wagon, { x: -36, z: 3 }].reduce((a, b) =>
      Math.hypot(a.x - w.x, a.z - w.z) < Math.hypot(b.x - w.x, b.z - w.z) ? a : b,
    ),
  [3, 4],
)
