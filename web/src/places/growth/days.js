// What the people of Halflife Hollow do all day, and where (specs/design/world-09/growth/halflife-hollow.md §5).
import { BASIN } from './garden.js'
import { AT_GLASS, STALLS, beside, half } from './land.js'

/** Somewhere from this list that is free, and not where they are now. */
const elsewhere = (list, w, { free, pick }) => {
  const some = list.filter((p) => Math.hypot(p[0] - w.x, p[1] - w.z) > 1.5 && free(p, w, 1))
  return some.length ? pick(some) : null
}
/** Sofya trains on the road: down from the rim to the glasshouse, and up again. */
export const TRACK = [0, 0.4, 0.9, 1.4, 1.9, 2.4, 2.9, 3.4, 3.9, 4.4, 4.9, 5.4, 6.3, 6.85, 7.7].map(
  (i) => beside(i, 0.25 - half(i) * 0.3),
)
export function train(w, { free }) {
  w.leg ??= { at: 3, by: 1 }
  const { leg } = w
  let next = leg.at + leg.by
  if (next < 0 || next >= TRACK.length) {
    leg.by = -leg.by
    return void (w.rest = 6)
  }
  // past whoever stands there, to the place after it
  if (!free(TRACK[next], w, 0.6) && TRACK[next + leg.by]) next += leg.by
  if (!free(TRACK[next], w, 0.6)) return void (w.rest = 0.5)
  w.go([...TRACK[next]], () => {
    leg.at = next
    w.rest = 0
  })
}
const terrace = (u, v) => STALLS.culture.f.w(u, v)
/** Percy takes samples: from the Culture Room to the pond, the channel's basin, the seed beds and the glasshouse, and back. */
export const LAB = terrace(-2.4, 2.2),
  SAMPLES = [
    beside(3.55, 2.5),
    beside(BASIN.i, BASIN.dr - 2.3),
    beside(1.4, 2.6),
    [AT_GLASS[0] + 1.1, AT_GLASS[1] - 0.2],
    beside(3.1, 1.95),
  ]
export function sample(w, play) {
  const to = w.away ? (play.free(LAB, w, 1) ? LAB : null) : elsewhere(SAMPLES, w, play)
  if (!to) return void (w.rest = 1)
  w.go([...to], () => {
    w.away = !w.away
    w.rest = 5 + Math.random() * 5
  })
}
/** Jagadish measures how things grow: the sunflowers, the sprouts, the weed on the pond, what the glasshouse has. */
export const GROWING = [
  [AT_GLASS[0] - 1.9, AT_GLASS[1] - 0.1],
  beside(1.38, -2.2),
  beside(1.52, 2.5),
  beside(3.68, 2.4),
  beside(1.3, 2.7),
]
export function measure(w, play) {
  const to = elsewhere(GROWING, w, play)
  if (!to) return void (w.rest = 2)
  w.go([...to], () => (w.rest = 12 + Math.random() * 12))
}
