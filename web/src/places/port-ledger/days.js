// What Port Myriad's people do all day, and where (specs/design/world-04/port-ledger/port-myriad.md §5).
import { YAW, WEST } from './land.js'

/** Somewhere from this list that is free, and not where they are now. */
const elsewhere = (list, w, { free, pick }) => {
  const some = list.filter((p) => Math.hypot(p[0] - w.x, p[1] - w.z) > 1.2 && free(p, w, 1))
  return some.length ? pick(some) : null
}
/** Elbert fetches crates from the quay and takes them up the ramp to the dock. */
export const QUAYSIDE = [6.4, 11.4],
  PLATFORM = [17.55, 7.2]
export function haul(w, { free }) {
  const to = w.carried ? QUAYSIDE : PLATFORM
  if (!free(to, w, 1)) return void (w.rest = 1)
  w.go([...to], () => {
    w.carried = !w.carried
    w.rest = 3
    w.next = () => {
      w.push.load.visible = !w.carried
      w.rest = 2 + Math.random() * 3
    }
  })
}
/** Seki watches the boats, now from here and now from there. */
export const LOOKOUTS = [
  [1.75, -8.9],
  [-3.6, -2.7],
  [-3.6, 3],
  [1.9, 18.6],
  [2.4, -29.3],
  [2.6, 26],
]
export function watch(w, play) {
  const to = elsewhere(LOOKOUTS, w, play)
  if (!to) return void (w.rest = 2)
  w.go([...to], () => {
    w.face = WEST
    w.rest = 14 + Math.random() * 14
  })
}
/** Euphemia is all over the floor. */
export const SLABS = [
  [2.9, -2.8],
  [8.5, -2.8],
  [5.7, 0],
  [2.9, 2.8],
  [8.5, 2.8],
  [8.1, 0.4],
  [3.3, -0.4],
]
export function roll(w, play) {
  const to = elsewhere(SLABS, w, play)
  if (!to) return void (w.rest = 1)
  w.go([...to], () => {
    w.face = YAW + (Math.random() - 0.5) * 3
    w.rest = 1 + Math.random() * 3
  })
}
