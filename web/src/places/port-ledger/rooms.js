import { C } from '../town/parts.js'
import { Rooms } from '../town/rooms.js'
import { TRUCKS } from './dock.js'
import { NUMBERS } from './tower.js'
// The front rooms of the stalls that aren't built yet (GF-07).
const { F, L, O, RR, at, counter, leaves, pot, sh, shelf, wall } = Rooms,
  crate = (c, x, y, w, h) => {
    F(c, RR(x, y, w, h, 0.8), '#e2ac6c', C.woodI, 1.2)
    L(c, `M${x + 1.5} ${y + h * 0.36}h${w - 3}M${x + 1.5} ${y + h * 0.68}h${w - 3}`, '#a5743f', 0.8)
    L(c, `M${x + 1.5} ${y + 1.4}h${w - 3}`, '#fbdcae', 1)
  },
  /** Words on something, in the letters of the town's signs. */
  say = (c, t, x, y, size, color, align = 'center') => {
    c.fillStyle = color
    c.textAlign = align
    c.textBaseline = 'middle'
    c.font = `700 ${size}px Fredoka, "Trebuchet MS", sans-serif`
    c.fillText(t, x, y)
  },
  /** An arched window onto the harbor, its middle at x. */
  harborView = (c, x, y, w, h, frame, ink) => {
    const arch = (g) =>
      `M${x - w / 2 + g} ${y + h - g}V${y + w / 2}a${w / 2 - g} ${w / 2 - g} 0 0 1 ${w - 2 * g} 0V${y + h - g}z`
    F(c, arch(-3.4), frame, ink, 1.5)
    c.save()
    c.clip(new Path2D(arch(0)))
    c.fillStyle = '#c9edfb'
    c.fillRect(x - w, y, w * 2, h)
    F(c, `M${x - 9} ${y + 15}q3 -6 8 -3q4 -6 9 -1q6 -1 6 4z`, '#fff')
    c.fillStyle = '#5fb8e2'
    c.fillRect(x - w, y + h * 0.62, w * 2, h)
    L(c, `M${x - w * 0.36} ${y + h * 0.8}h8M${x + w * 0.1} ${y + h * 0.88}h9`, '#c8eefa', 1.3)
    F(
      c,
      `M${x - w} ${y + h * 0.63}q${w * 0.4} -9 ${w} -3t${w} 1v3h${-w * 2}z`,
      '#8fc578',
      '#5f8f4c',
      1,
    )
    c.restore()
    L(c, arch(0), ink, 1.2)
    L(c, `M${x} ${y}V${y + h}M${x - w / 2} ${y + h * 0.5}h${w}`, frame, 2.6)
    F(c, RR(x - w / 2 - 6, y + h + 1, w + 12, 4.6, 1), frame, ink, 1.2)
  }
export const ROOMS = {
  /** Loading Dock: the platform, with a bay for each truck and the crane's beam across the top. */
  dock(c, l, r, t, b, who) {
    wall(c, l, r, t, {
      a: '#9cc4e4',
      b: '#8bb7dc',
      p: '#f6ecd6',
      pl: '#d8c29c',
      dim: 'rgba(30,60,90,.16)',
    })
    for (let i = 0; i < 4; i++) {
      const x = -126 + i * 66
      F(c, RR(x, 40, 54, 58, 2), '#dff1fb', '#234a6b', 1.6)
      F(c, `M${x} 78h54v20h-54z`, '#cfd9c0')
      // the back of a truck, waiting
      const [k, ink] = TRUCKS[i]
      F(c, RR(x + 9, 62, 36, 30, 2), k, ink, 1.5)
      F(c, RR(x + 12.5, 65.5, 29, 20, 1), '#6b4a2a', ink, 1)
      for (let j = 0; j < 3 - (i % 2); j++) crate(c, x + 14 + j * 9, 76.5, 8, 8)
      F(c, O(x + 15, 94, 4), '#3a3f49', '#15181e', 1)
      F(c, O(x + 39, 94, 4), '#3a3f49', '#15181e', 1)
    }
    F(c, `M${l} 24H${r}V34H${l}z`, C.yellow, C.yellowI, 1.6)
    for (let x = Math.floor(l / 20) * 20; x < r; x += 20)
      F(c, `M${x} 33.4l7 -8.8h6l-7 8.8z`, '#e59a1c')
    L(c, 'M66 34V58', '#4a2318', 1.6)
    L(c, 'M66 56L52 66M66 56L80 66', '#4a2318', 1.2)
    crate(c, 50, 66, 16, 15)
    crate(c, 66, 66, 16, 15)
    who()
    counter(c, l, r, b, { front: '#5b86c9', line: '#40659f', edge: '#dda566' })
    // 13 crates in rows of 4, and one left over
    sh(c, -58, 137.5, 34)
    for (let j = 0; j < 3; j++)
      for (let i = 0; i < 4; i++) crate(c, -84 + i * 13, 124 - j * 12, 12.4, 11.4)
    sh(c, 58, 137.5, 12)
    crate(c, 51, 124, 12.4, 11.4)
  } /** Counting House: a stone hall by the water, a counting board on its wall, and the four loads its crane lifts. */,
  counting(c, l, r, t, b, who) {
    wall(c, l, r, t, {
      ...{ a: '#f8ead0', b: '#fbf2de', p: '#9fc1e6', pl: '#6f97c4' },
      dim: 'rgba(110,80,50,.18)',
    })
    for (const x of [-92, 92]) harborView(c, x, 30, 40, 54, '#fffaf0', '#8a6a45')
    for (const x of [-128, -56, 56, 128]) {
      F(c, RR(x - 6.5, t, 13, 98 - t, 0), '#fffaf0', '#8a6a45', 1.3)
      L(c, `M${x - 2.4} ${t}V88M${x + 2.4} ${t}V88`, '#dcc79c', 1)
      F(c, RR(x - 9.5, 87, 19, 8, 1), '#e6d3ab', '#8a6a45', 1.3)
    }
    // the counting board, over Zu's head: one rod in the ten thousands
    F(c, RR(-42, 1, 84, 20, 2), '#d39351', '#5e3112', 1.5)
    F(c, RR(-38.6, 4.4, 77.2, 13.2, 0.8), '#fff6e0')
    for (let i = 1; i < 5; i++) L(c, `M${-38.6 + i * 15.44} 4.4v13.2`, '#a5642f', 1.6)
    F(c, RR(-32.2, 6, 2.6, 10, 0.6), '#d9483b', '#6b1a14', 0.8)
    who()
    counter(c, l, r, b, { front: '#4f86c4', line: '#2c5f9b', edge: '#dda566' })
    // a block, a layer, a row and a crate
    const face = (x, y, w, h, a, d) => {
      F(c, RR(x, y, w, h, 0.6), '#e2ac6c', '#5e3112', 1.3)
      for (let i = 1; i < a; i++) L(c, `M${x + (w * i) / a} ${y}v${h}`, '#a5743f', 0.6)
      for (let i = 1; i < d; i++) L(c, `M${x} ${y + (h * i) / d}h${w}`, '#a5743f', 0.6)
      L(c, `M${x + 0.8} ${y + 1}h${w - 1.6}`, '#fbdcae', 0.9)
    }
    sh(c, -82, 137.5, 21)
    face(-100, 101, 36, 36, 10, 10)
    sh(c, -42, 137.5, 18)
    face(-60, 133.4, 36, 3.6, 10, 1)
    // rods, laid out and in their cup
    sh(c, 52, 137, 11)
    for (const [x, a, k] of [
      [47, -0.16, '#d9483b'],
      [50.6, -0.05, '#3a3f49'],
      [54, 0.08, '#d9483b'],
      [57.4, 0.2, '#3a3f49'],
    ])
      at(c, x, 126, 1, (c) => F(c, RR(-1.2, -19, 2.4, 22, 0.6), k, '#33140f', 0.8), a)
    F(c, 'M43.6 121H60.4L58.4 137H45.6z', '#e0b26a', '#5e3112', 1.4)
    L(c, 'M44.4 126.500H59.6M45 131.500H59', '#a5743f', 1)
    for (let i = 0; i < 4; i++)
      F(c, RR(74 + i * 6, 127, 2.6, 11, 0.6), i % 2 ? '#3a3f49' : '#d9483b', '#33140f', 0.8)
  },
  /** Harbor Board: the round room under the tower, with ships in the window and paint for their numbers. */
  harbor(c, l, r, t, b, who) {
    wall(c, l, r, t, {
      ...{ a: '#fff8ea', b: '#fbe9d2', p: '#e0564a', pl: '#b23a33' },
      dim: 'rgba(120,50,40,.16)',
    })
    // the ships in line, seen through one long window: each a little bigger than the one before
    F(c, RR(-138, 36, 84, 46, 6), '#2f9c93', '#174b48', 1.6)
    F(c, RR(-134, 40, 76, 38, 3), '#c9edfb', '#174b48', 1)
    F(c, 'M-134 64H-58V75a3 3 0 0 1 -3 3H-131a3 3 0 0 1 -3 -3z', '#5fb8e2')
    for (const [x, k, s] of [
      [-120, '#e0564a', 0.8],
      [-98, '#fbc84a', 1],
      [-74, '#5b86c9', 1.2],
    ])
      at(c, x, 68, s, (c) => {
        F(c, 'M-8 -2H8L6 4H-6z', k, '#3a2118', 1.1)
        F(c, RR(-4.4, -7, 8, 5, 0.6), '#fffdf6', '#3a2118', 1)
        F(c, RR(-2, -12, 3, 5, 0.4), '#4a2114')
      })
    L(c, 'M-109 40V78M-86 40V78', '#2f9c93', 2.4)
    // the board
    F(c, RR(52, 20, 84, 66, 4), '#fff6e0', '#8a6a45', 1.8)
    F(c, RR(56, 24, 76, 58, 2), '#2c4a63')
    NUMBERS.forEach((n, i) => {
      const y = 27.5 + i * 13.4
      F(
        c,
        `M61 ${y + 1}V${y + 10}M61 ${y + 1}l9 3l-9 3z`,
        ['#d95b45', '#fbc84a', '#7cc7bd', '#ff9a3d'][i],
      )
      L(c, `M61 ${y}V${y + 11}`, '#fff6e0', 1)
      F(c, RR(76, y, 52, 11, 1.6), '#fff6e0')
      say(c, n, 125, y + 6, 9.4, '#23384a', 'right')
    })
    who()
    counter(c, l, r, b, { front: '#2f9c93', line: '#227871', edge: '#dda566' })
    // cans of paint, each with its digit
    ;[
      [-92, '4', '#e0564a'],
      [-70, '7', '#fbc84a'],
      [-48, '0', '#5b86c9'],
    ].forEach(([x, d, k]) => {
      sh(c, x, 137.5, 10.5)
      F(c, RR(x - 9, 117, 18, 20, 1.6), '#cfd9e2', '#40505f', 1.4)
      F(c, RR(x - 9, 121.5, 18, 11.5, 0), '#fffaf0', '#40505f', 1)
      F(c, O(x, 117.4, 9, 2.6), k, '#40505f', 1.2)
      say(c, d, x, 127.8, 11, '#4a2318')
    })
    at(c, -28, 133, 1, (c) => {
      F(c, RR(-13, -1.6, 17, 3.2, 1.4), '#d39351', '#5e3112', 1)
      F(c, 'M4 -2.6h4v5.2h-4z', '#8a97a3', '#2b3640', 0.9)
      F(c, 'M8 -2.8q8 0 10 2.6q-3 3 -10 3z', '#5b86c9', '#1c3259', 1)
    })
    // the very big megaphone
    sh(c, 72, 137.5, 26)
    F(c, 'M52 131L92 112V140L52 135z', '#e0564a', '#6b1a14', 1.6)
    F(c, O(92, 126, 5, 14.4), '#fff8ea', '#6b1a14', 1.5)
    F(c, O(92.6, 126, 3, 10.6), '#7a2c24')
    F(c, RR(46, 129.5, 8, 7, 2), '#fff8ea', '#6b1a14', 1.3)
    L(c, 'M66 137q4 6 10 1', '#6b1a14', 2)
  },
  /** Weigh Station: the garage, with the hilly road on a chart, tires on the wall and weights on the bench. */
  weigh(c, l, r, t, b, who) {
    wall(c, l, r, t, {
      ...{ a: '#cfe9f6', b: '#bfe0f2', p: '#ff9a3d', pl: '#dd7420' },
      dim: 'rgba(40,70,100,.16)',
    })
    // the road, up and down, with a flag in each dip
    F(c, RR(-138, 16, 86, 64, 3), '#d39351', '#5e3112', 1.6)
    F(c, RR(-134, 20, 78, 56, 1.5), '#fffaf0', '#5e3112', 1)
    c.save()
    c.clip(RR(-134, 20, 78, 56, 1.5))
    let road = 'M-134 76'
    const y = (x) => 52 - 11 * Math.cos(((x + 134) / 26) * Math.PI * 2)
    for (let x = -134; x <= -56; x += 1) road += `L${x} ${y(x)}`
    F(c, `${road}L-56 76z`, '#a5d48c', '#4f9f57', 1.4)
    c.restore()
    for (let i = 0; i < 3; i++) {
      const x = -121 + i * 26
      L(c, `M${x} 63V44`, '#5e3112', 1.3)
      F(c, `M${x} 44h11l-3 3.500l3 3.500h-11z`, ['#e0564a', '#fbc84a', '#5b86c9'][i], '#4a2318', 1)
    }
    // tires on their pegs, and a wrench
    for (const [x, y, s] of [
      [78, 38, 17],
      [114, 50, 20],
    ]) {
      F(c, O(x, y, s), '#3a3f49', '#15181e', 1.6)
      L(c, O(x, y, s * 0.8), '#5b6270', 1.4)
      F(c, O(x, y, s * 0.52), '#dfe6ef', '#2b3640', 1.3)
      F(c, O(x, y, s * 0.16), '#8a97a3', '#2b3640', 1)
    }
    at(
      c,
      80,
      76,
      1,
      (c) => {
        L(c, 'M-12 0H12', '#2b3640', 5)
        L(c, 'M-12 0H12', '#a9b3bf', 3)
        F(c, 'M11 -5q8 0 8 3h-4v4h4q0 3 -8 3z', '#a9b3bf', '#2b3640', 1.2)
      },
      -0.3,
    )
    who()
    counter(c, l, r, b, { front: '#5fae5a', line: '#438a40', edge: '#dda566' })
    // three weights, each half the one before
    for (const [x, s] of [
      [-94, 1],
      [-68, 0.78],
      [-48, 0.6],
    ]) {
      sh(c, x, 137.5, 13 * s)
      at(c, x, 137, s, (c) => {
        L(c, O(0, -25, 4.4), '#15181e', 3)
        F(c, 'M-12 0L-10 -20Q0 -23 10 -20L12 0z', '#4b515d', '#15181e', 1.5)
        L(c, 'M-7.5 -17L-9 -3', '#7d8592', 2)
      })
    }
    // a toy of his truck
    sh(c, 66, 138, 28)
    at(c, 66, 137, 1.1, (c) => {
      L(c, 'M-10 -12L-24 -29', '#7d4a0c', 4)
      L(c, 'M-10 -12L-24 -29', '#fbc84a', 2.2)
      L(c, 'M-24 -29V-17q0 4 -3.5 2.5', '#4a2318', 1.2)
      F(c, RR(-22, -14, 28, 8, 1), '#ff9a3d', '#7a360b', 1.4)
      F(c, 'M3 -6V-25H14L18 -15H25V-6z', '#ff9a3d', '#7a360b', 1.5)
      F(c, 'M6 -15V-22H12.500L15.5 -15z', '#c9edfb', '#7a360b', 1)
      F(c, RR(6, -28, 6, 3, 1), '#ffd45e', '#7d4a0c', 0.9)
      for (const x of [-14, 15]) {
        F(c, O(x, -5, 5.4), '#3a3f49', '#15181e', 1.3)
        F(c, O(x, -5, 2.4), '#fdf0d0')
      }
    })
  },
  /** Ledger Office: shelves of ledgers to the ceiling, and today's open on the desk. */
  ledger(c, l, r, t, b, who) {
    wall(c, l, r, t, {
      ...{ a: '#c5e6cd', b: '#b4dcbf', p: '#fff3dc', pl: '#dcc79c' },
      dim: 'rgba(30,70,50,.18)',
    })
    const covers = ['#a8475e', '#2f9c93', '#d95b45', '#e0a33a', '#4f7fb8', '#7f8fc9', '#6fa883']
    for (const sx of [-138, 54]) {
      F(c, RR(sx + 3, 9, 84, 86, 2), 'rgba(40,60,50,.2)')
      F(c, RR(sx, 6, 84, 88, 2), '#b87238', '#5e3112', 1.8)
      for (let j = 0; j < 3; j++) {
        F(c, RR(sx + 4, 10 + j * 27.6, 76, 24.4, 0.8), '#7a4524')
        let x = sx + 5.5
        for (let i = 0; x < sx + 72; i++) {
          const w = 5.4 + ((i * 7 + j * 3) % 4) * 1.1,
            h = 18 + ((i * 5 + j * 2) % 4) * 1.5,
            y = 34.4 + j * 27.6,
            k = covers[(i * 3 + j * 2 + (sx > 0 ? 4 : 0)) % 7]
          F(c, RR(x, y - h, w, h, 0.7), k, '#3a1a12', 1)
          L(c, `M${x + 1} ${y - h + 4}h${w - 2}M${x + 1} ${y - h + 6.4}h${w - 2}`, '#ffe9b0', 0.9)
          x += w + 0.5
        }
      }
    }
    shelf(c, -30, 22, 60, (c) => {
      at(c, -17, 22, 0.72, (c) => {
        pot(c, '#a8475e', '#86344a', '#4a1626')
        leaves(c)
      })
      for (let i = 0; i < 3; i++) crate(c, 0 + i * 8.6, 14, 8, 8)
      crate(c, 4.3, 5.8, 8, 8)
    })
    who()
    counter(c, l, r, b, { front: '#a8475e', line: '#86344a', edge: '#dda566' })
    // the ledger: lines on both pages that come to the same
    sh(c, -58, 138.5, 40)
    F(c, 'M-98 138L-88 117H-28L-18 138z', '#a8475e', '#4a1626', 1.5)
    F(
      c,
      'M-94 135.500L-85.5 116Q-70 111 -58 117.500V137Q-74 131.5 -94 135.500z',
      '#fffaf0',
      '#8a6a45',
      1.2,
    )
    F(
      c,
      'M-22 135.500L-30.5 116Q-46 111 -58 117.500V137Q-42 131.5 -22 135.500z',
      '#fffaf0',
      '#8a6a45',
      1.2,
    )
    ;[
      [-83, 118.6, 13, 5, '#2f9c93'],
      [-85, 123, 19, 6, '#d95b45'],
      [-87, 127.6, 9, 7, '#e0a33a'],
    ].forEach(([x, y, w, , k]) => L(c, `M${x} ${y}q${w / 2} -2.5 ${w} -1.4`, k, 2.2))
    ;[
      [-52, 118, 17, '#e0a33a'],
      [-52, 122.6, 8, '#2f9c93'],
      [-52, 127.2, 16, '#7f8fc9'],
    ].forEach(([x, y, w, k]) => L(c, `M${x} ${y}q${w / 2} -2 ${w} .4`, k, 2.2))
    // ink, and the quill in it
    sh(c, 56, 137.5, 10)
    F(c, 'M58 122Q64 100 78 90Q80 104 62 123z', '#fffdf6', '#6e7488', 1.3)
    L(c, 'M57 126Q64 106 76 93', '#8a93a8', 1)
    F(c, RR(47, 122, 18, 15, 4), '#2f4674', '#0f1a33', 1.4)
    F(c, RR(51, 118.5, 10, 4.5, 1), '#4a669c', '#0f1a33', 1.2)
    L(c, 'M50.5 127v5', '#8fa6d0', 1.8)
    // and what is counted in it
    sh(c, 94, 137.5, 14)
    for (const [x, y] of [
      [81, 125],
      [94, 125],
      [87.5, 113],
    ])
      crate(c, x, y, 12.6, 12)
  },
}
