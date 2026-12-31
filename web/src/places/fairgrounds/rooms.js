import { C } from '../town/parts.js'
import { Rooms } from '../town/rooms.js'
import { FAIR } from './parts.js'
// The inside of each tent, for as long as its stall isn't built (GF-07).
const { F, L, O, RR, P, counter, sh } = Rooms

/** The inside of a tent: canvas in stripes that come together overhead, light through it, and a pole on each side. */
function tent(c, l, r, t, [a, b, seam], pole) {
  const top = t - 40,
    n = 11,
    w = (r - l) / n
  for (let i = 0; i < n; i++) {
    const x = l + i * w,
      k = (u) => u * 0.62
    F(c, `M${x} 142V46Q${(x + k(x)) / 2 + 2} 30 ${k(x)} ${top}H${k(x + w)}Q${(x + w + k(x + w)) / 2 + 2} 30 ${x + w} 46V142z`, i % 2 ? b : a, seam, 1) // prettier-ignore
  }
  const g = c.createRadialGradient(-30, 10, 5, -30, 10, r - l)
  g.addColorStop(0, 'rgba(255,248,220,.6)')
  g.addColorStop(0.45, 'rgba(255,240,200,.14)')
  g.addColorStop(1, 'rgba(70,30,40,.3)')
  c.fillStyle = g
  c.fillRect(l, t, r - l, 170 - t)
  // the edge of the roof, scalloped
  for (let i = 0; i < n * 2; i++) F(c, `M${l + (i * w) / 2} 44v7a${w / 4} 7 0 0 0 ${w / 2} 0v-7z`, i % 2 ? a : b, seam, 1.1) // prettier-ignore
  for (const x of [-94, 94]) {
    F(c, RR(x - 4, t - 4, 8, 150 - t, 0), pole[0], pole[1], 1.4)
    for (let y = t; y < 140; y += 16) F(c, `M${x - 4} ${y + 8}l8 -6v7l-8 6z`, '#fff6e0')
  }
}
const bale = (c, x, y, w = 24, h = 14) => {
  F(c, RR(x, y, w, h, 1.5), FAIR.hay, FAIR.hayI, 1.3)
  L(c, `M${x + w * 0.28} ${y}v${h}M${x + w * 0.72} ${y}v${h}`, '#a9743a', 1.1)
  L(c, `M${x + 3} ${y + 3}h${w - 6}`, '#fbe3a0', 1)
}
const line = (c, x0, x1, y, sag, cols, ink = FAIR.ink) => {
  L(c, `M${x0} ${y}Q${(x0 + x1) / 2} ${y + sag * 2} ${x1} ${y}`, ink, 1)
  for (let i = 0; i < 12; i++) {
    const u = (i + 0.5) / 12,
      x = x0 + (x1 - x0) * u,
      v = y + sag * 4 * u * (1 - u)
    F(c, `M${x - 4.5} ${v}h9l-4.500 9z`, cols[i % 4], ink, 0.9)
  }
}

export const ROOMS = {
  /** Paddock Builder: hay along the back, a gate that waits for its fence, and posts. */
  paddock(c, l, r, t, b, who) {
    tent(c, l, r, t, ['#ef7a63', '#fff1d6', FAIR.redI], [FAIR.red, FAIR.redI])
    for (let j = 0; j < 3; j++) for (let i = 0; i < 4 - j; i++) bale(c, -84 + i * 25 + j * 12, 92 - j * 14) // prettier-ignore
    for (const x of [44, 56, 68, 80]) F(c, `M${x} 106V62l3 -5l3 5V106z`, '#fffaf0', C.woodI, 1.3)
    for (const y of [70, 86]) F(c, RR(40, y, 50, 5, 1), '#fffaf0', C.woodI, 1.3)
    who()
    counter(c, l, r, b, { front: '#a5643a', line: '#7f4a28' })
    // the plan: six by four
    sh(c, -56, 138, 34)
    F(c, P('M-88 137L-80 116H-34L-26 137z'), '#fffdf6', '#8a6a45', 1.4)
    for (let j = 0; j < 4; j++) for (let i = 0; i < 6; i++) F(c, RR(-74 + i * 5.6, 119 + j * 4, 5, 3.4, 0.4), (i + j) % 2 ? '#b9e08f' : '#9fd07c', '#4f7f42', 0.5) // prettier-ignore
    sh(c, 62, 138, 16)
    F(c, O(62, 126, 14, 10), '#c9d3da', '#2b3640', 1.4)
    F(c, O(62, 126, 6, 4), '#8fa0ae', '#2b3640', 1)
  },
  /** Rope and Tailor: rolls of cloth on shelves, coils of rope, and scissors. */
  rope(c, l, r, t, b, who) {
    tent(c, l, r, t, ['#66bdb4', '#fff6e0', FAIR.tealI], [FAIR.teal, FAIR.tealI])
    const cols = [FAIR.red, FAIR.yellow, FAIR.blue, FAIR.purple, '#f27fa0', FAIR.teal]
    for (const [j, y] of [68, 90].entries()) {
      F(c, RR(-88, y + 9, 56, 4, 1), '#d39351', C.woodI, 1.2)
      for (let i = 0; i < 4; i++) {
        F(c, O(-80 + i * 14, y + 2, 6.4), cols[(i + j * 2) % 6], FAIR.ink, 1.1)
        F(c, O(-80 + i * 14, y + 2, 2.4), '#fff6e0', FAIR.ink, 0.8)
      }
    }
    for (const [x, y, k] of [[52, 72, FAIR.rope], [74, 84, '#e8705a']]) for (const q of [12, 8.6, 5.2]) for (const [ink, w] of [[FAIR.ropeI, 3.6], [k, 2.2]]) L(c, O(x, y, q, q * 1.15), ink, w) // prettier-ignore
    who()
    counter(c, l, r, b, { front: '#2f8f87', line: '#1d655f' })
    sh(c, -56, 138, 30)
    F(c, RR(-88, 126, 62, 9, 1), '#f0c070', C.woodI, 1.3)
    for (let i = 0; i <= 12; i++) L(c, `M${-85 + i * 4.7} 126v${i % 3 ? 3 : 5.5}`, C.woodI, 1)
    sh(c, 60, 138, 16)
    F(c, RR(50, 114, 20, 22, 1), '#e8705a', FAIR.redI, 1.3)
    F(c, RR(46, 111, 28, 5, 1.5), FAIR.yellow, FAIR.yellowI, 1.3)
    F(c, RR(46, 133, 28, 5, 1.5), FAIR.yellow, FAIR.yellowI, 1.3)
  },
  /** Science Fair: seedlings against the light, a ruler, and the ledger. */
  science(c, l, r, t, b, who) {
    tent(c, l, r, t, ['#7fabe0', '#fff6e0', FAIR.blueI], [FAIR.blue, FAIR.blueI])
    F(c, RR(-88, 94, 60, 5, 1), '#d39351', C.woodI, 1.2)
    ;[14, 22, 18, 30].forEach((h, i) => {
      const x = -80 + i * 15
      L(c, `M${x} 86v${-h}`, '#3f8a46', 1.8)
      for (let y = 6; y < h; y += 7) F(c, `M${x} ${86 - y}q-6 -1 -6 -6q6 0 6 6zM${x} ${86 - y}q6 -1 6 -6q-6 0 -6 6z`, '#7cc468', '#23582d', 0.9) // prettier-ignore
      F(c, `M${x - 5} 85h10l-1.500 9h-7z`, '#dd7a59', '#5d2114', 1.1)
    })
    F(c, RR(56, 34, 13, 72, 1), '#f0c070', C.woodI, 1.4)
    for (let i = 0; i <= 24; i++) L(c, `M69 ${103 - i * 2.8}h${i % 8 ? (i % 4 ? -3 : -5) : -8}`, C.woodI, i % 8 ? 0.8 : 1.4) // prettier-ignore
    who()
    counter(c, l, r, b, { front: '#3f6fb0', line: '#2a4f84' })
    sh(c, -56, 138, 32)
    F(c, P('M-88 137L-82 117Q-70 113 -57 118Q-44 113 -32 117L-26 137Q-44 132 -57 137Q-70 132 -88 137z'), '#fffdf6', '#8a6a45', 1.4) // prettier-ignore
    L(c, 'M-57 118V137M-78 122l14 .5M-79 127l15 .5M-50 122.500l14 -.5M-50 127.500l15 -.5', '#b9a67c', 1) // prettier-ignore
    sh(c, 62, 138, 12)
    F(c, 'M56 128L52 138L58 135L62 138L66 135L72 138L68 128z', FAIR.blueD, FAIR.blueI, 1.2)
    F(c, O(62, 123, 9), FAIR.blue, FAIR.blueI, 1.3)
    F(c, O(62, 123, 4.6), '#fff6e0', FAIR.blueI, 1)
  },
  /** Festival Planner: a stage with its curtain, a big clock, and strings of flags. */
  planner(c, l, r, t, b, who) {
    tent(c, l, r, t, ['#ffd566', '#fff8e4', FAIR.yellowI], [FAIR.yellow, FAIR.yellowI])
    F(c, RR(-90, 58, 58, 48, 1), '#7a2c1c', FAIR.redI, 1.4)
    F(c, 'M-90 58h26q-2 22 -20 34v14h-6z', FAIR.red, FAIR.redI, 1.3)
    F(c, 'M-32 58h-26q2 22 20 34v14h6z', FAIR.red, FAIR.redI, 1.3)
    F(c, RR(-94, 104, 66, 6, 1), '#d39351', C.woodI, 1.3)
    F(c, O(64, 78, 21), FAIR.brass, FAIR.brassI, 1.6)
    F(c, O(64, 78, 17), '#fffaf0', FAIR.brassI, 1.2)
    for (let i = 0; i < 12; i++) {
      const [x, y] = [Math.cos(i * 0.5236), Math.sin(i * 0.5236)]
      L(
        c,
        `M${64 + x * 13} ${78 + y * 13}L${64 + x * 15.6} ${78 + y * 15.6}`,
        FAIR.ink,
        i % 3 ? 1 : 2,
      )
    }
    L(c, 'M64 78V66', FAIR.ink, 2.4)
    L(c, 'M64 78l8 4', FAIR.red, 2.4)
    line(c, l, r, 26, 7, [FAIR.red, FAIR.yellow, FAIR.teal, FAIR.blue])
    who()
    counter(c, l, r, b, { front: '#c8412a', line: '#8d2413' })
    sh(c, -56, 138, 32)
    for (const [i, k] of [FAIR.teal, FAIR.yellow, FAIR.blue].entries()) F(c, RR(-88 + i * 22, 122, 19, 13, 2), k, FAIR.ink, 1.2) // prettier-ignore
    sh(c, 62, 138, 14)
    F(c, 'M48 136L54 118L78 112V142L54 136z', FAIR.red, FAIR.redI, 1.4)
    F(c, O(78, 127, 4, 15), '#fff6e0', FAIR.redI, 1.3)
  },
}
