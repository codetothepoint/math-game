import { disc, rrect } from '../../drawing/kit.js'
import { C } from '../town/parts.js'
import { SIEVE } from './land.js'
import { BAND, WHEEL } from './parts.js'
// The sieve wall: a hundred tiles in ten rows, to Eratosthenes, who sieved out the primes. Each is colored by the smallest prime that
// goes into it, and what falls through every sieve stays cream (specs/design/world-04/cogsworth/evenwheel.md §4). It says none of this.

/** The color of a tile. A prime is the cream it was before any sieve; 1 is neither. */
export const SIEVED = { 2: '#2f9c93', 3: '#d95b45', 5: '#fbc84a', 7: '#4f7fb8' }
export const PRIME = '#fff6e0',
  ONE = '#d9a520'
export const tone = (n) => {
  if (n === 1) return ONE
  const p = [2, 3, 5, 7].find((p) => n % p === 0)
  return !p || p === n ? PRIME : SIEVED[p]
}
/** The rows on its back, each from 1 to 20: what the sieve of one prime takes out, and last what all four of them leave. */
export const ROWS = [2, 3, 5, 7, null],
  toneBehind = (p, n) => (p ? (n % p === 0 && n > p ? SIEVED[p] : PRIME) : tone(n))
const INK = { [PRIME]: '#7a5230', [ONE]: '#fffaf0', '#fbc84a': '#6e4606' }

export function buildSieve(town) {
  const { zone, put, solid, vol, spotFrame, paint, flowers, bench } = town
  const k = zone(),
    f = spotFrame(SIEVE.x, SIEVE.z, SIEVE.a),
    T = 0.44,
    side = T * 10,
    Y = 0.98, // where the tiles begin
    stone = { c: WHEEL.cream, ink: C.stoneL }
  put(f, () => {
    k.box(0, 0, -0.1, side + 1.7, 0.26, 1.5, { c: C.stone, ink: C.stoneL })
    k.box(0, 0.26, -0.1, side + 1.2, 0.3, 1.06, stone)
    k.box(0, 0.56, -0.12, side + 0.7, side + 0.95, 0.5, { c: '#e9b48a', ink: C.brickI })
    // a pillar at each side, and a cornice with a round top in the middle
    for (const s of [-1, 1]) {
      k.box(s * (side / 2 + 0.36), 0.56, -0.12, 0.42, side + 0.86, 0.72, stone)
      k.ball(s * (side / 2 + 0.36), side + 1.88, -0.12, 0.24, { c: WHEEL.brass, ink: WHEEL.brassI, n: 12, m: 8 }) // prettier-ignore
    }
    k.box(0, side + 1.4, -0.12, side + 1.36, 0.24, 0.84, stone)
    k.slab(disc(1, 20, 0, side + 1.62, 0, Math.PI), -0.4, 0.16, stone)
    // in it a sieve: a hoop with a net, and three grains fallen through
    k.slab(disc(0.6, 22, 0, side + 2.02).map(([x, y]) => [x, (y - side - 2.02) * 0.62 + side + 2.08]), 0.16, 0.2, { c: WHEEL.brass, ink: WHEEL.brassI, w: 0.7 }) // prettier-ignore
    k.face(
      disc(0.48, 22).map(([x, y]) => [x, y * 0.62 + side + 2.08]),
      0.204,
      WHEEL.cream,
    )
    for (let i = -2; i <= 2; i++) {
      const w = Math.sqrt(1 - (i / 3) ** 2) * 0.46
      k.seg([i * 0.155, side + 2.08 - w * 0.62, 0.207], [i * 0.155, side + 2.08 + w * 0.62, 0.207], WHEEL.brassI, 0.4) // prettier-ignore
      k.seg(
        [-w, side + 2.08 + i * 0.096, 0.207],
        [w, side + 2.08 + i * 0.096, 0.207],
        WHEEL.brassI,
        0.4,
      )
    }
    // the tiles, from 1 at the upper left
    k.face(rrect(side + 0.1, side + 0.1, 0.02, 1, 0, Y + side / 2), 0.135, '#7a5a3c')
    for (let n = 1; n <= 100; n++) {
      const [col, row] = [(n - 1) % 10, Math.floor((n - 1) / 10)],
        x = (col - 4.5) * T,
        y = Y + side - (row + 0.5) * T,
        c = tone(n)
      k.face(rrect(T - 0.045, T - 0.045, 0.03, 1, x, y), 0.14, c)
      if (n === 1) k.path(rrect(T - 0.09, T - 0.09, 0.03, 1, x, y).map((p) => [...p, 0.146]), WHEEL.brassL, 0.7, true) // prettier-ignore
    }
    paint(k, 0, Y + side / 2, 0.15, side, side, (c, w) => {
      const t = w / 10
      c.textAlign = 'center'
      c.textBaseline = 'middle'
      c.font = `700 ${t * 0.42}px Fredoka, "Trebuchet MS", sans-serif`
      for (let n = 1; n <= 100; n++) {
        c.fillStyle = INK[tone(n)] ?? '#fffaf0'
        c.fillText(String(n), (((n - 1) % 10) + 0.5) * t, (Math.floor((n - 1) / 10) + 0.54) * t)
      }
    })
    tiles(k, side, 0.76, 0.14)

    /* ---- its back: the sieves one by one, and under them what the front has after all four ---- */
    k.push().move(0, 0, -0.24).ry(Math.PI)
    ROWS.forEach((p, j) => {
      const w = side / 20
      for (let n = 1; n <= 20; n++)
        k.face(rrect(w - 0.03, 0.62, 0.02, 1, (n - 10.5) * w, Y + side - 0.5 - j * 0.86), 0.14, toneBehind(p, n)) // prettier-ignore
    })
    tiles(k, side, 0.76, 0.14)
    k.pop()

    // a bed before it, low enough to see every tile over
    k.box(0, 0, 1.02, side + 0.6, 0.24, 0.6, { c: C.stone, ink: C.stoneL })
    k.floor([[-side / 2 - 0.2, 0.8], [side / 2 + 0.2, 0.8], [side / 2 + 0.2, 1.24], [-side / 2 - 0.2, 1.24]], 0.245, WHEEL.soil) // prettier-ignore
    for (const z of [0.9, 1.12]) flowers(k, -side / 2 - 0.1, side / 2 + 0.1, 0.27, z, 15)
  })
  solid(f, -side / 2 - 0.9, side / 2 + 0.9, -0.9, 1.36)
  vol(f, -side / 2 - 0.4, side / 2 + 0.4, -0.45, 0.3, 0, side + 1.7)
  bench(...f.w(4.3, 0.7), f.a - 0.3)
}
/** The town's tile band, along the wall. */
function tiles(k, side, y, z) {
  const n = 20,
    w = (side + 0.1) / n
  for (let i = 0; i < n; i++)
    k.face(rrect(w - 0.03, 0.17, 0.015, 1, (i - (n - 1) / 2) * w, y), z, BAND[i % 4])
}
