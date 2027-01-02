import { LANES, SHOP, SPOTS, YAW, before, seen } from './land.js'
// What Eulerwick's people do all day, and where (specs/design/world-04/compass-point/eulerwick.md §5).

/** Somewhere from this list that is free, and not where they are now. */
const elsewhere = (list, w, { free, pick }, near = 1.4) => {
  const some = list.filter((p) => Math.hypot(p[0] - w.x, p[1] - w.z) > near && free(p, w, 1))
  return some.length ? pick(some) : null
}
/** A plan that is a round of places: they go to one, turn to what is there to see, and rest a while. */
const round =
  (list, face, [least, more]) =>
  (w, play) => {
    const to = elsewhere(list, w, play)
    if (!to) return void (w.rest = 2)
    w.go([...to], () => {
      w.face = face(w)
      w.rest = least + Math.random() * more
    })
  }
const toward = (w, { x, z }) => Math.atan2(x - w.x, z - w.z)

/**
 * The lamplighter's way: once along every one of the twelve lanes, and home again. It can be done because four of them meet at every
 * door (§4).
 */
export const WALK = ['light', 'glass', 'roads', 'light', 'tent', 'glass', 'kites', 'roads', 'ramp', 'kites', 'tent', 'ramp', 'light'] // prettier-ignore
/** The places he walks through on one lane, from a door to the next: along its right side. */
export function along(from, to) {
  const lane = LANES.find((l) => [l.from, l.to].sort().join() === [from, to].sort().join()),
    n = lane.line.length,
    back = lane.from !== from,
    count = Math.max(2, Math.round(n / 70))
  return Array.from({ length: count + 1 }, (_, i) => {
    const share = 0.06 + (0.88 * i) / count,
      { p, d } = lane.line[Math.round((n - 1) * (back ? 1 - share : share))],
      s = back ? -0.5 : 0.5
    return [p[0] - d[1] * s, p[1] + d[0] * s]
  })
}
export function light(w, { free }) {
  w.leg ??= { i: 0, j: 0 }
  const way = along(WALK[w.leg.i], WALK[w.leg.i + 1]),
    to = way[w.leg.j]
  const on = () => {
    if (++w.leg.j < way.length) return false
    w.leg = { i: (w.leg.i + 1) % (WALK.length - 1), j: 0 }
    return true
  }
  // somebody is standing there: on to the next place
  if (!free(to, w, 0.6)) {
    on()
    return void (w.rest = 0.2)
  }
  w.go([...to], () => {
    w.rest = on() ? 2.5 + Math.random() * 2 : 0
  })
}

/** Margherita is at her table, or has gone for a few flowers to fold after. */
export const TABLE = [
  [SPOTS.paper.x - 1.5, SPOTS.paper.z - 1.5],
  [SPOTS.paper.x - 2.2, SPOTS.paper.z + 0.4],
  seen(-4.1, -12.6),
  seen(8.6, -9.4),
]
export const fold = round(TABLE, (w) => toward(w, SPOTS.paper), [7, 8])

/** Chandra waits for a turn at the ramp, and rolls round by the lanes meanwhile, as far as the signpost to the sea. */
export const SKATING = [
  before(SHOP.ramp, 4.6, -1.4),
  before(SHOP.ramp, 6.8, -1.5),
  before(SHOP.ramp, -3.6, 3.4),
  seen(14.6, -27.2),
  seen(41.2, -9.6),
  seen(21.6, -8.6),
  seen(8.2, 9.2),
]
export const skate = round(SKATING, (w) => toward(w, { x: before(SHOP.ramp, 2.5, -6)[0], z: before(SHOP.ramp, 2.5, -6)[1] }), [2.5, 3]) // prettier-ignore

/** Mileva looks at the sea, now from here and now from there. */
export const LOOKOUTS = [
  seen(-10.5, 44.4),
  seen(-20, 44.2),
  seen(28.4, 28.8),
  seen(34.2, 17.4),
  seen(41.2, 2.4),
]
export const gaze = round(LOOKOUTS, (w) => ((w.x + w.z) * Math.SQRT1_2 < 10 ? YAW + Math.PI : Math.PI / 2 + 0.3), [10, 12]) // prettier-ignore

/** Tadataka and Hertha are off the steamer, and have a look at everything round the middle. */
export const SIGHTS = [
  seen(6.9, 8.4),
  seen(1.9, 8.2),
  seen(6.4, 4.6),
  seen(-4.6, 6.4),
  seen(-6.2, 0.6),
  seen(-1.8, -6.1),
  seen(7.3, 0.4),
  seen(8.7, 6.6),
]
export const tour = round(SIGHTS, (w) => (Math.hypot(w.x, w.z) < 7.4 ? toward(w, { x: 0, z: 0 }) : toward(w, SPOTS.sea)), [4, 6]) // prettier-ignore

/** Inge has all of the beach to look for shells on. */
export const SHELLS = [
  seen(40.6, 20.6),
  seen(47.4, 19.4),
  seen(47.6, 11.4),
  seen(55, 1.6),
  seen(56.2, -6.6),
  seen(52.8, -17),
  seen(42, 11.4),
]
export const gather = round(SHELLS, () => Math.random() * 6.28, [3, 4]) // prettier-ignore

/** Where people stop on the way somewhere: at the side of every lane, and by the middle. */
export const STOPS = [
  ...LANES.flatMap(({ line }) =>
    (line.length > 220 ? [0.2, 0.4, 0.6, 0.8] : [0.36, 0.7]).map((t, i) => {
      const { p, d } = line[Math.round((line.length - 1) * t)],
        s = i % 2 ? 0.62 : -0.62
      return [p[0] - d[1] * s, p[1] + d[0] * s]
    }),
  ),
  ...[[-6.2, 2.4], [6.2, 2.4], [3.6, -5.2], [-4.6, 4.2]].map(([r, u]) => seen(r, u)), // prettier-ignore
]
