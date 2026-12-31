import { rrect } from '../../drawing/kit.js'
import { C } from '../town/parts.js'
import { MAP, SPOTS } from './land.js'
import { FAIR, BAND } from './parts.js'
import { fourOf, lights } from './answers.js'
// The tiled map (specs/design/world-04/fairgrounds/fourfair.md §3, §4): an island of 36 pieces in four colors, no two that touch the same,
// and in it four that all touch each other. The sign painter's trestle stands beside it.

/** A point in each piece of the island, and all round it points in the sea. A piece is all that is nearer to its own point than to any other. */
const LAND = [[0.034, -0.07], [-2.379, 0.545], [-1.451, 0.375], [-2.017, 0.833], [1.488, 0.736], [2.499, 0.167], [0.355, 0.439], [-0.763, -0.882], [-1.419, 0.975], [0.064, 0.88], [0.282, -1.223], [1.531, -0.251], [0.875, -0.46], [-0.946, -0.142], [0.208, -0.614], [1.765, 0.217], [2.129, -0.24], [-0.443, -0.34], [-2.055, 0.179], [0.912, 0.572], [0.506, 1.036], [0.775, -1.009], [-0.428, 0.841], [1.338, -0.686], [2.022, 0.589], [0.598, -0.052], [-1.795, -0.776], [-1.989, -0.299], [-1.28, -0.86], [-0.249, -1.034], [1.166, 0.148], [-0.388, 0.302], [-1.45, -0.214], [1.065, 1.01], [-0.928, 0.679], [-1.27, 0.666]], // prettier-ignore
  SEA = [[3.207, 0.049], [3.031, 0.386], [2.944, 0.628], [2.444, 0.842], [2.093, 1.044], [1.714, 1.217], [1.06, 1.4], [0.763, 1.405], [0.041, 1.423], [-0.458, 1.34], [-1.024, 1.485], [-1.598, 1.451], [-1.969, 1.299], [-2.727, 1.072], [-2.812, 0.749], [-2.902, 0.552], [-2.786, 0.153], [-2.821, -0.05], [-2.738, -0.317], [-2.501, -0.552], [-2.381, -0.798], [-2.23, -1.132], [-1.692, -1.392], [-1.27, -1.533], [-0.677, -1.53], [-0.065, -1.65], [0.372, -1.749], [0.903, -1.617], [1.381, -1.176], [1.714, -1.024], [1.958, -0.847], [2.356, -0.668], [2.72, -0.544], [3.146, -0.216]] // prettier-ignore
/** Which color each piece has. */
const PAINT = '322311031331302201132012011220023030'
export const COLORS = [FAIR.red, FAIR.blue, FAIR.yellow, FAIR.teal]

/** Every piece: its outline, and its color. */
export const PIECES = LAND.map(([ax, ay], i) => {
  let p = [[-9, -9], [9, -9], [9, 9], [-9, 9]] // prettier-ignore
  for (const o of [...LAND, ...SEA]) {
    const [u, v] = [o[0] - ax, o[1] - ay]
    if (!u && !v) continue
    // what lies past the line halfway to that other point is cut away
    const far = p.map(([x, y]) => (x - ax - u / 2) * u + (y - ay - v / 2) * v)
    p = p.flatMap((a, k) => {
      const m = (k + 1) % p.length,
        [c, d] = [far[k], far[m]],
        t = c / (c - d)
      return [
        ...(c <= 0 ? [a] : []),
        ...(c <= 0 !== d <= 0 ? [[a[0] + (p[m][0] - a[0]) * t, a[1] + (p[m][1] - a[1]) * t]] : []),
      ]
    })
  }
  return { outline: p, color: COLORS[+PAINT[i]] }
})

/** Four of them that all touch each other, by their places in the list. */
export const FOUR = fourOf(PIECES)

export function buildMap(town) {
  const { zone, put, spotFrame, solid, vol, rear, flowers, bench, apart } = town,
    k = zone(),
    { x, z, a, w, h, y } = MAP,
    f = spotFrame(x, z, a),
    [W, T] = [w + 0.5, 0.44],
    stone = { c: C.stone, ink: C.stoneL },
    mid = y + h / 2 + 0.12
  /** The picture, on the plane z = 0. */
  const picture = (k, s) => {
    k.face(rrect(w, h, 0.05, 1, 0, mid), 0.006, '#cdeaf5')
    for (let i = 1; i < 12; i++) k.seg([-w / 2 + (i * w) / 12, mid - h / 2, 0.01], [-w / 2 + (i * w) / 12, mid + h / 2, 0.01], '#a5d3e6', 0.45) // prettier-ignore
    for (let i = 1; i < 6; i++) k.seg([-w / 2, mid - h / 2 + (i * h) / 6, 0.01], [w / 2, mid - h / 2 + (i * h) / 6, 0.01], '#a5d3e6', 0.45) // prettier-ignore
    k.path(rrect(w, h, 0.05, 1, 0, mid).map((p) => [...p, 0.012]), C.stoneL, 0.7, true) // prettier-ignore
    for (const { outline, color } of PIECES) {
      const p = outline.map(([u, v]) => [u * s, v + mid])
      k.slab(p, 0, 0.05, { c: color, ink: FAIR.ink, edge: 0, w: 0.75 })
      // a little light on the upper left of each, as on a glazed tile
      const [cx, cy] = p.reduce(([m, n], [u, v]) => [m + u / p.length, n + v / p.length], [0, 0]),
        in_ = (q, t) => [cx + (q[0] - cx) * t, cy + (q[1] - cy) * t],
        i = p.reduce((b, q, j) => (q[1] - q[0] > p[b][1] - p[b][0] ? j : b), 0),
        [q, r] = [p[i], p[(i + 1) % p.length]]
      k.path([in_(q, 0.68), in_([q[0] + (r[0] - q[0]) * 0.6, q[1] + (r[1] - q[1]) * 0.6], 0.68)].map((v) => [...v, 0.056]), '#fffaf0', 0.8) // prettier-ignore
    }
  }
  put(f, () => {
    k.box(0, 0, -T / 2, W + 0.3, 0.42, T + 0.34, stone)
    k.box(0, 0.42, -T / 2, W, y - 0.42 + h + 0.24, T, { ...stone, c: '#fdf3dc' })
    for (const s of [-1, 1]) {
      k.box(s * (W / 2 + 0.12), 0.3, -T / 2, 0.46, y + h + 0.1, T + 0.2, stone)
      k.box(s * (W / 2 + 0.12), y + h + 0.4, -T / 2, 0.6, 0.16, T + 0.34, stone)
      k.ball(s * (W / 2 + 0.12), y + h + 0.76, -T / 2, 0.23, { c: s < 0 ? FAIR.red : FAIR.teal, ink: s < 0 ? FAIR.redI : FAIR.tealI, n: 12, m: 7 }) // prettier-ignore
    }
    k.box(0, y + h + 0.24, -T / 2, W, 0.16, T + 0.16, stone)
    // on top a round in four quarters, one of each color
    k.push().move(0, y + h + 0.4, -T / 2)
    k.box(0, 0, 0, 1.5, 0.14, T, stone)
    const R = 0.52
    k.push().move(0, 0.56, 0)
    for (let i = 0; i < 4; i++) {
      const p = [[0, 0], ...Array.from({ length: 7 }, (_, j) => [Math.cos(((i + j / 6) * Math.PI) / 2) * R, Math.sin(((i + j / 6) * Math.PI) / 2) * R])] // prettier-ignore
      k.slab(p, -0.12, 0.12, { c: [FAIR.yellow, FAIR.red, FAIR.blue, FAIR.teal][i], ink: FAIR.ink, edge: 0.6 }) // prettier-ignore
    }
    k.pop()
    k.pop()
    // the band of tiles runs along its foot, in front and behind
    const band = (k) => {
      const n = 24,
        e = w / n
      for (let i = 0; i < n; i++) k.face(rrect(e * 0.86, 0.17, 0.01, 1, -w / 2 + (i + 0.5) * e, 0.54), 0.008, BAND[i % 4]) // prettier-ignore
      k.path(rrect(w, 0.22, 0.01, 1, 0, 0.54).map((p) => [...p, 0.01]), C.stoneL, 0.5, true) // prettier-ignore
    }
    picture(k, 1)
    band(k)
    apart(() =>
      rear(k, T, (k) => {
        picture(k, -1)
        band(k)
      }),
    )
    // a bed of flowers before it
    k.box(0, 0, 0.62, W - 0.5, 0.2, 0.56, { ...stone, tc: FAIR.soil })
    for (const [i, v] of [0.48, 0.74].entries()) flowers(k, -W / 2 + 0.35, W / 2 - 0.35, 0.26, v, 21, i ? ['#ffd45e', '#ffffff', '#ff8fa8'] : ['#e0564a', '#7fa8ea', '#ffd45e']) // prettier-ignore
  })
  solid(f, -W / 2 - 0.36, W / 2 + 0.36, -T - 0.14, 0.92)
  vol(f, -W / 2, W / 2, -T, 0, 0, y + h + 0.4)
  bench(...f.w(4.75, 1.35), f.a - 0.55)
  lights(
    town,
    FOUR.map((i) => PIECES[i]),
    f,
    { mid, thick: T, w, h },
  )
  trestle(town, k)
}

/** Two trestles and three boards with years of paint on them. The top of it is bare: what the sign painter works on belongs to a game. */
function trestle({ put, spotFrame, solid }, k) {
  const { x, z, a, w, d, top } = SPOTS.colors,
    f = spotFrame(x, z, a),
    wood = { c: C.wood, ink: C.woodI, w: 0.75, edge: 0 }
  put(f, () => {
    for (const s of [-1, 1]) {
      const u = s * (w / 2 - 0.3)
      for (const e of [-1, 1]) k.rod([u, 0, e * (d / 2 - 0.04)], [u, top - 0.08, e * 0.1], 0.045, 5, wood) // prettier-ignore
      k.rod([u, 0.3, -d * 0.32], [u, 0.3, d * 0.32], 0.03, 5, wood)
      k.box(u, top - 0.14, 0, 0.1, 0.08, d - 0.1, wood)
    }
    for (let i = 0; i < 3; i++) k.box(0, top - 0.06, (i - 1) * (d / 3), w, 0.06, d / 3 - 0.02, { c: '#efd2a0', ink: C.woodI, w: 0.75, edge: 0.4 }) // prettier-ignore
    // drops of paint, along its front edge and on the grass under it
    for (const [u, v, r, c] of [[-0.8, 0.4, 0.05, 0], [-0.62, 0.43, 0.03, 0], [-0.2, 0.42, 0.04, 2], [0.3, 0.4, 0.05, 1], [0.44, 0.44, 0.025, 1], [0.82, 0.41, 0.045, 3]]) // prettier-ignore
      k.floor(Array.from({ length: 9 }, (_, i) => [u + Math.cos(i * 0.698) * r, v + Math.sin(i * 0.698) * r]), top + 0.004, COLORS[c]) // prettier-ignore
  })
  solid(f, -w / 2, w / 2, -d / 2, d / 2)
}
