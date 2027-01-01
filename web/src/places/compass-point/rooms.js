import { Rooms } from '../town/rooms.js'
import { KITES } from './kites.js'
import { EW } from './parts.js'
// The front room of each shop, for as long as its stall isn't built (GF-07).
const { F, L, O, RR, P, wall, counter, sh, shelf, outside, canopy } = Rooms,
  INK = EW.ink

/** Boards side by side, or whitewash, with the light from the left. */
const white = (c, l, r, t, a = '#f7f1e2', b = '#fffdf6', p = '#b9cbd8', pl = '#8fa6b8') =>
  wall(c, l, r, t, { a, b, p, pl })
/** A window with the sea in it. */
function sea(c, x, y, w, h, f = '#fffaf0', i = EW.seaI) {
  F(c, RR(x - 3, y - 3, w + 6, h + 6, 2), f, i, 1.4)
  F(c, RR(x, y, w, h, 1), '#cdeefb', i, 1)
  F(c, RR(x + 0.6, y + h * 0.56, w - 1.2, h * 0.43, 0), '#5fb8e2')
  for (let n = 0; n < 4; n++) L(c, `M${x + 4 + ((n * 13) % (w - 12))} ${y + h * (0.66 + n * 0.08)}h6`, '#dff5fd', 1.1) // prettier-ignore
  F(c, `M${x + w * 0.6} ${y + h * 0.56}l7 -13v13z`, '#fffdf6', i, 0.8)
  L(c, `M${x + w / 2} ${y}v${h}`, f, 2.2)
}

export const ROOMS = {
  /** Lighthouse: a lamp under repair, a window on the sea, and charts. */
  light(c, l, r, t, b, who) {
    white(c, l, r, t, '#f6e9dc', '#fffdf6', '#f0a08a', '#c9573b')
    sea(c, -84, 40, 40, 34)
    F(c, O(64, 62, 19, 22), EW.brassL, EW.brassI, 1.6)
    F(c, O(64, 62, 13, 16), '#fff8cf', EW.brassI, 1.1)
    for (const d of [5, 9]) L(c, O(64, 62, d, d * 1.25), EW.brass, 1.1)
    F(c, RR(50, 84, 28, 6, 1), EW.brass, EW.brassI, 1.3)
    L(c, 'M64 62L28 46M64 62L24 62M64 62L28 78', 'rgba(255,232,150,.7)', 3)
    who()
    counter(c, l, r, b, { front: '#e5725a', line: '#b84c34' })
    sh(c, -58, 138, 26)
    F(c, P('M-84 137L-78 118H-38L-32 137z'), '#fff6e0', '#8a6a45', 1.4)
    L(c, 'M-74 124q10 6 18 0t16 2M-77 131q14 5 22 0t18 1', EW.sea, 1.3)
    sh(c, 62, 138, 12)
    F(c, RR(54, 118, 16, 20, 3), EW.coral, EW.coralI, 1.3)
    F(c, RR(57, 122, 10, 10, 2), '#ffe98a', EW.coralI, 1)
  },
  /** Surveyor's Tent: canvas, maps in rolls, and a compass as big as a plate. */
  tent(c, l, r, t, b, who) {
    const n = 11,
      w = (r - l) / n
    F(c, RR(l, t - 30, r - l, 172 - t, 0), EW.honeyD)
    for (let i = 0; i < n; i++) F(c, `M${l + i * w} 142V44L${(l + i * w) * 0.5} ${t - 30}H${(l + (i + 1) * w) * 0.5}L${l + (i + 1) * w} 44V142z`, i % 2 ? EW.honey : '#fff6e0', EW.honeyI, 1) // prettier-ignore
    shelf(c, -94, 74, 60, (c) => {
      for (let i = 0; i < 5; i++) {
        F(c, RR(-90 + i * 11, 52 - (i % 2) * 4, 7, 22 + (i % 2) * 4, 2), '#fff6e0', '#8a6a45', 1.1)
        F(c, RR(-90 + i * 11, 61, 7, 3, 0), [EW.red, EW.sea, EW.teal, EW.coral, EW.violet][i])
      }
    })
    F(c, O(64, 66, 20), EW.brass, EW.brassI, 1.6)
    F(c, O(64, 66, 16), '#fffaf0', EW.brassI, 1.1)
    F(c, 'M64 52L68 66H60z', EW.coral, EW.coralI, 1)
    F(c, 'M64 80L68 66H60z', EW.sea, EW.seaI, 1)
    who()
    counter(c, l, r, b, { front: '#4f9fc4', line: '#2f7594' })
    sh(c, -56, 138, 32)
    F(c, P('M-90 137L-82 117H-34L-26 137z'), '#fffdf6', '#8a6a45', 1.4)
    F(c, P('M-80 134l6 -13 16 2 -4 11z'), '#a5d48c')
    L(c, 'M-74 130L-54 124L-38 128', EW.red, 1.4)
    for (const x of [56, 64, 72]) for (let i = 0; i < 3; i++) F(c, RR(x, 138 - (i + 1) * 8, 3, 8, 0), i % 2 ? '#fffaf0' : EW.red, EW.redI, 0.8) // prettier-ignore
  },
  /** Slide Repair: out in the open, the tall blue slide behind, and a protractor on the counter. */
  slide(c, l, r, t, b, who) {
    outside(c, l, r, t)
    F(c, 'M44 30h8v76h-8zM66 30h8v76h-8z', EW.yellow, EW.yellowI, 1.3)
    F(c, 'M38 32L59 14L80 32z', EW.coral, EW.coralI, 1.3)
    F(c, 'M46 48Q34 52 26 72L34 78Q42 60 54 56z', '#8fd0ea', EW.blueI, 1.3)
    F(c, 'M16 88Q6 102 -10 104V112Q12 112 24 94z', '#8fd0ea', EW.blueI, 1.3)
    canopy(c, l, r, t, [EW.blue, '#fff6e0'], EW.blueI)
    who()
    counter(c, l, r, b, { front: EW.blue, line: EW.blueD })
    sh(c, -58, 138, 28)
    F(c, 'M-88 137a29 29 0 0 1 58 0z', 'rgba(255,240,190,.92)', EW.yellowI, 1.5)
    for (let i = 1; i < 12; i++) L(c, `M${-59 - Math.cos(i * 0.2618) * 28} ${137 - Math.sin(i * 0.2618) * 28}l${Math.cos(i * 0.2618) * (i % 3 ? 4 : 7)} ${Math.sin(i * 0.2618) * (i % 3 ? 4 : 7)}`, EW.yellowI, 1) // prettier-ignore
    sh(c, 60, 138, 14)
    F(c, RR(50, 120, 18, 17, 1.5), '#d8dde0', EW.ironI, 1.3)
    F(c, O(59, 120, 9, 2.6), EW.blue, EW.ironI, 1.1)
  },
  /** Skate Ramp: boards on the wall, helmets on a shelf. */
  ramp(c, l, r, t, b, who) {
    white(c, l, r, t, '#ffe1d3', '#fff6ee', EW.coral, EW.coralD)
    for (const [i, k] of [EW.teal, EW.yellow, EW.violet].entries()) {
      F(c, RR(-90 + i * 18, 36, 12, 50, 6), k, INK, 1.4)
      for (const y of [46, 76]) F(c, RR(-93 + i * 18, y, 18, 4, 2), '#fffaf0', INK, 1)
    }
    shelf(c, 42, 78, 50, (c) => {
      for (const [i, k] of [EW.coral, EW.sea, EW.green].entries()) F(c, `M${46 + i * 16} 78v-4a6 7 0 0 1 12 0v4z`, k, INK, 1.2) // prettier-ignore
    })
    who()
    counter(c, l, r, b, { front: '#4f9fc4', line: '#2f7594' })
    sh(c, -58, 138, 28)
    F(c, 'M-88 118q2 18 20 18h20q18 0 20 -18v19h-60z', '#edc88f', '#8a5426', 1.4)
    sh(c, 60, 138, 15)
    for (let i = 0; i < 3; i++) F(c, RR(48, 132 - i * 5, 24, 5, 1), i % 2 ? '#fff6e0' : EW.coral, EW.coralI, 1.1) // prettier-ignore
  },
  /** Road Crew: signs on hooks, a shovel, and a map of roads. */
  roads(c, l, r, t, b, who) {
    white(c, l, r, t, '#f9c48e', '#fff0da', EW.orange, EW.orangeD)
    F(c, 'M-76 38L-60 54L-76 70L-92 54z', EW.yellow, INK, 1.5)
    L(c, 'M-80 62v-9l9 -4v-5', INK, 2.4)
    F(c, O(-44, 60, 13), EW.red, EW.redI, 1.5)
    F(c, RR(-53, 57.5, 18, 5, 1), '#fffaf0')
    F(c, RR(38, 38, 52, 42, 2), '#fffdf6', '#8a6a45', 1.4)
    L(c, 'M42 52H86M42 66H86', '#8d99a3', 4)
    L(c, 'M52 76L74 42', EW.orange, 4)
    who()
    counter(c, l, r, b, { front: '#d06d1b', line: '#9a4c0c' })
    sh(c, -60, 138, 14)
    F(c, 'M-60 116L-52 136H-68z', EW.orange, EW.orangeI, 1.3)
    F(c, 'M-62.500 123h5l2 5h-9z', '#fffaf0')
    F(c, RR(-72, 134, 24, 4, 1), EW.orangeD, EW.orangeI, 1.2)
    sh(c, 60, 138, 20)
    F(c, RR(42, 130, 38, 7, 1), '#e6bd84', '#6e3c17', 1.3)
    L(c, 'M48 137v-3M54 137v-3M60 137v-5M66 137v-3M72 137v-3', '#6e3c17', 1)
  },
  /** Kite Shop: one of each shape on the wall, and string on reels. */
  kites(c, l, r, t, b, who) {
    white(c, l, r, t, '#bfe6e0', '#dcf4ef', EW.teal, EW.tealD)
    ;[[-76, 60], [-42, 52], [46, 52], [80, 62]].forEach(([x, y], i) => {
      const { p, c: k } = KITES[[0, 2, 3, 1][i]],
        s = 17
      F(c, `M${p.map(([u, v]) => `${x + u * s} ${y - v * s}`).join('L')}z`, k, INK, 1.4)
      L(c, `M${x} ${y + s * 0.8}q5 7 0 12t3 11`, INK, 1.1)
    }) // prettier-ignore
    who()
    counter(c, l, r, b, { front: '#2f9c93', line: '#1f6f69' })
    for (const [x, k, i] of [
      [-74, EW.yellow, EW.yellowI],
      [-50, EW.coral, EW.coralI],
      [62, EW.sea, EW.seaI],
    ]) {
      sh(c, x, 138, 12)
      F(c, RR(x - 8, 119, 16, 17, 1), k, i, 1.3)
      for (const y of [115, 134]) F(c, RR(x - 11, y, 22, 4.5, 1), '#f0c48b', '#6e3c17', 1.2)
      L(c, `M${x - 8} 124h16M${x - 8} 129h16`, i, 0.9)
    }
  },
  /** Stained Glass: a tall window with colored light on the floor, and panes on the bench. */
  glass(c, l, r, t, b, who) {
    white(c, l, r, t, '#ece2f6', '#fbf7ff', '#b79df0', '#8d63c9')
    const col = [EW.coral, EW.yellow, EW.sea, '#5fb56a']
    for (const x of [-64, 64]) {
      F(c, `M${x - 20} 92V54Q${x - 18} 34 ${x} 22Q${x + 18} 34 ${x + 20} 54V92z`, '#f2ead6', '#8a7d63', 1.5) // prettier-ignore
      for (let j = 0; j < 4; j++)
        for (const s of [-1, 1]) F(c, `M${x} ${52 + j * 10}h${s * 16}v9h${-s * 16}z`, col[j % 4], INK, 1.1) // prettier-ignore
      for (const s of [-1, 1])
        F(c, `M${x} 51h${s * 16}Q${x + s * 14} 36 ${x} 27z`, '#b79df0', INK, 1.1)
    }
    who()
    counter(c, l, r, b, { front: '#7a50b8', line: '#54348a' })
    sh(c, -58, 138, 28)
    for (const [i, k] of col.entries()) F(c, `M${-84 + i * 14} 137l3 -15h10l-3 15z`, k, INK, 1.2)
    sh(c, 60, 138, 14)
    F(c, 'M48 136L60 118L72 136z', EW.yellow, INK, 1.4)
    L(c, 'M60 116v22', '#fffaf0', 1.4)
  },
}
