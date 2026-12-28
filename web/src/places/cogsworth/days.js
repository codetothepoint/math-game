// What Evenwheel's people do all day, and where (specs/design/world-04/cogsworth/evenwheel.md §5).
import { COG, COGS, PADDOCK, SHED, TOWER, YAW } from './land.js'

/** Somewhere from this list that is free, and not where they are now. */
const elsewhere = (list, w, { free, pick }) => {
  const some = list.filter((p) => Math.hypot(p[0] - w.x, p[1] - w.z) > 1.4 && free(p, w, 1))
  return some.length ? pick(some) : null
}
const from = ({ x, z, a }, u, v) => [
  x + u * Math.cos(a) + v * Math.sin(a),
  z - u * Math.sin(a) + v * Math.cos(a),
]
/** On a cog, on the middle of one of its teeth. */
export const onTooth = (c, i) => {
  const t = c.turn + (i * 2 * Math.PI) / c.teeth
  return [c.x + Math.cos(t) * c.r, c.z + Math.sin(t) * c.r]
}

/** Christiaan has his clock looked at, and it is always something: from the tower to the Hall, the barn and the river, and back. */
export const WORKSHOP = from(TOWER, 1.6, 3.4),
  CALLS = [[4.2, -12.9], [-10.8, 3.4], [15.2, 11.4], [-20.8, -9.4], [12.4, -0.6]] // prettier-ignore
export function mend(w, play) {
  const to = w.away ? (play.free(WORKSHOP, w, 1) ? WORKSHOP : null) : elsewhere(CALLS, w, play)
  if (!to) return void (w.rest = 1)
  w.go([...to], () => {
    w.away = !w.away
    w.face = w.away ? YAW : TOWER.a + Math.PI
    w.rest = 5 + Math.random() * 5
  })
}

/** Evelyn goes round each cog on the tips of its teeth, and over to the next one where they meet. */
export function hop(w, { free }) {
  w.at0 ??= { cog: 2, tooth: 3, left: 9 }
  const h = w.at0
  let c = COGS[h.cog]
  if (h.left <= 0) {
    // the four lie clock, hall, garden, barn in the ring: on to the next, at the tooth nearest to here
    const cog = (h.cog + 1) % COGS.length
    c = COGS[cog]
    const t = Math.atan2(w.z - c.z, w.x - c.x)
    Object.assign(h, {
      ...{ cog, tooth: Math.round(((t - c.turn) * c.teeth) / (2 * Math.PI)) },
      left: 6 + Math.floor(Math.random() * 8),
    })
  } else h.tooth += 1
  h.left -= 1
  const to = onTooth(c, h.tooth)
  if (!free(to, w, 0.5)) return void (w.rest = 0.3)
  w.go([...to], () => {
    w.rest = h.left % 5 ? 0.05 : 1.2
  })
}

/** Abbas likes the middle, from where all four can be seen. */
export const MIDDLE = [[1.9, -0.7], [-1.6, 1.5], [0.9, 2.1], [-2, -1], [3.4, 1.6], [-4.3, 0.9]] // prettier-ignore
export function middle(w, play) {
  const to = elsewhere(MIDDLE, w, play)
  if (!to) return void (w.rest = 2)
  w.go([...to], () => {
    w.face = Math.atan2(-w.x, -w.z)
    w.rest = 7 + Math.random() * 9
  })
}

/** Yuan goes along the rows, and bends over every one of them. */
export const ROWS = [[16.8, 9.5], [21.6, 11.4], [24.1, 11.9], [24.2, 7.9], [28.2, 3.6], [23.9, 4.4], [28.3, 7.2], [19.2, 9.4]] // prettier-ignore
export function weed(w, play) {
  const to = elsewhere(ROWS, w, play)
  if (!to) return void (w.rest = 2)
  w.go([...to], () => {
    w.face = Math.atan2(SHED.x + 4 - w.x, 9 - w.z)
    w.rest = 6 + Math.random() * 8
  })
}

/** Norbert is in and out of the tower with something for its works. */
export function oil(w, { town, through, doorFree, free, pick }) {
  const { stand } = town.stalls.clock
  if (w.been) {
    w.been = false
    const to = pick(CALLS.filter((p) => free(p, w, 1)))
    if (!to) return void (w.rest = 1)
    return void w.go([...to], () => (w.rest = 3 + Math.random() * 4))
  }
  if (!doorFree('clock', w) || !free(stand, w)) return void (w.rest = 0.8)
  w.go([...stand], () => {
    through('clock', w, 4 + Math.random() * 4)
    w.been = w.busy
  })
}
void COG
void PADDOCK
