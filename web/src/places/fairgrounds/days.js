// What Fourfair's people do all day, and where (specs/design/world-04/fairgrounds/fourfair.md §5).
import { BAND_STAND, MAP, SPOTS, TENT, before } from './land.js'
import { FAIR } from './parts.js'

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
  before(SPOTS.colors, -0.3, 1.15),
  before(SPOTS.colors, 0.7, 1.2),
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

/** Eunice has a jar of jam in the contest. She goes to look at it, goes off to see the fair, and has to look again. */
export const JAM = before(SPOTS.prizes, 0.4, 1.35),
  AWAY = [[26.6, -5.4], [18.4, -4.6], [10.4, -20.7], [14, -9], [7.6, -7.4], [1.2, -14.4]] // prettier-ignore
export function jam(w, play) {
  const home = !w.looked,
    to = home ? (play.free(JAM, w, 1) ? JAM : null) : elsewhere(AWAY, w, play)
  if (!to) return void (w.rest = 1)
  w.go([...to], () => {
    w.looked = home
    w.face = home ? SPOTS.prizes.a + Math.PI : Math.PI / 4
    w.rest = (home ? 7 : 3) + Math.random() * 4
  })
}

/** Satyendra listens to the band, now from here and now from there. */
export const LISTENING = [[-0.9, 1.7], [0.9, -1.3], [0.4, -3.7], [-0.8, 4.1], [3.4, 0.6]] // prettier-ignore
export const listen = round(LISTENING, BAND_STAND, [9, 10])

/** Luther doesn't leave his pumpkin for long: round it, and once as far as the other vegetables. */
export const GARDENER = [[16.5, -21.5], [18.9, -21.6], [19.4, -24], [15.6, -22.9], [9.6, -23.1]] // prettier-ignore
export const mind = round(GARDENER, SPOTS.pumpkin, [6, 8])

/** Hisako goes from tent to tent, and looks in at each. */
export const LOOKING = [
  before(TENT.planner, 1.4, 3.2),
  before(TENT.science, 1.5, 3),
  before(TENT.paddock, -1.7, 3.3),
  before(TENT.rope, -1.2, 3.2),
  before(SPOTS.mirrors, 1.2, 1.4),
  [-37.6, 7.3],
]
export const look = round(
  LOOKING,
  (w) =>
    [...Object.values(TENT), SPOTS.mirrors, { x: -36, z: 3 }].reduce((a, b) =>
      Math.hypot(a.x - w.x, a.z - w.z) < Math.hypot(b.x - w.x, b.z - w.z) ? a : b,
    ),
  [3, 4],
)

/** Hisako's balloon: it is over her wherever she goes, and lags a little behind. */
export function balloon({ live }) {
  const LONG = 0.95,
    node = live.add((k) => {
      k.push().move(0, LONG, 0)
      k.lathe(0, 0, 0, [[0.03, 0], [0.16, 0.12], [0.27, 0.32], [0.29, 0.5], [0.22, 0.68], [0.08, 0.77]], 14, { c: FAIR.red, ink: FAIR.redI }) // prettier-ignore
      k.cyl(0, -0.05, 0, 0.055, 0.02, 0.06, 6, { c: FAIR.redD, ink: FAIR.redI, w: 0.6, rim: 0 })
      k.ball(-0.12, 0.52, 0.19, 0.055, { c: '#ffb3a0', ink: '#ffb3a0', n: 7, m: 5, sy: 1.6, w: 0 })
      k.pop()
      for (let i = 0; i < 6; i++) k.seg([Math.sin(i) * 0.02, (i * LONG) / 6, 0], [Math.sin(i + 1) * 0.02, ((i + 1) * LONG) / 6, 0], '#fffaf0', 0.8) // prettier-ignore
    })
  node.visible = false
  let [lx, lz] = [0, 0]
  live.moves((t, dt, who) => {
    const w = who.find((o) => o.id === 'hisako')
    node.visible = !!w && w.fig.visible && !w.inside
    if (!node.visible) return
    const side = [Math.cos(w.dir) * 0.24, -Math.sin(w.dir) * 0.24]
    node.position.set(w.x + side[0], w.y + 0.62, w.z + side[1])
    const k = 1 - Math.exp(-dt * 3)
    lx += ((w.moving ? w.vx : 0) - lx) * k
    lz += ((w.moving ? w.vz : 0) - lz) * k
    node.rotation.set(
      -lz * 0.24 + Math.sin(t * 1.1) * 0.07,
      0,
      lx * 0.24 + Math.sin(t * 0.83) * 0.08,
    )
  })
}
