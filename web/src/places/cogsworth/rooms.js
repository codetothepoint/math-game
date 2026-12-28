import { C } from '../town/parts.js'
import { Rooms } from '../town/rooms.js'
// The front rooms of the stalls that aren't built yet (GF-07).
const { F, L, O, RR, counter, pot, leaves, sh, shelf, wall, at } = Rooms,
  TAU = Math.PI * 2
/** A cog, with so many teeth. */
const cog = (c, x, y, r, n, fill, ink, turn = 0) => {
  const p = new Path2D()
  for (let i = 0; i < n; i++)
    for (const [d, s] of [
      [-0.3, 0.86],
      [-0.18, 1.06],
      [0.18, 1.06],
      [0.3, 0.86],
    ]) {
      // prettier-ignore
      const a = turn + ((i + d) * TAU) / n
      p.lineTo(x + Math.cos(a) * r * s, y + Math.sin(a) * r * s)
    }
  p.closePath()
  F(c, p, fill, ink, 1.4)
  F(c, O(x, y, r * 0.5), 'rgba(110,70,6,.28)', ink, 1)
  F(c, O(x, y, r * 0.2), '#fff3d6', ink, 1)
}
const bale = (c, x, y, w = 24, h = 14) => {
  F(c, RR(x, y, w, h, 1.5), '#e8bf5e', '#8a5c17', 1.3)
  L(c, `M${x + w * 0.28} ${y}v${h}M${x + w * 0.72} ${y}v${h}`, '#a9743a', 1.1)
  L(c, `M${x + 3} ${y + 3}h${w - 6}`, '#fbe3a0', 1)
}
export const ROOMS = {
  /** Feed Barn: boards and beams, bales along the back, and the goat waiting for its dinner. */
  barn(c, l, r, t, b, who) {
    wall(c, l, r, t, { a: '#d9775c', b: '#cf6a4f', p: '#a5643a', pl: '#7f4a28', dim: 'rgba(80,20,10,.24)' }) // prettier-ignore
    F(c, `M${l} 22H${r}V32H${l}z`, '#b87a44', C.woodI, 1.4)
    for (const x of [-92, 92]) F(c, `M${x - 5} 32h10V142h-10z`, '#b87a44', C.woodI, 1.4)
    for (let j = 0; j < 3; j++) for (let i = 0; i < 4 - j; i++) bale(c, -80 + i * 26 + j * 13, 80 - j * 15) // prettier-ignore
    // a half door, and who looks over it
    F(c, RR(46, 44, 36, 54, 2), '#4a2218', C.woodI, 1.6)
    F(c, O(64, 60, 9, 11), '#fffaf0', '#6e5a4a', 1.4)
    F(c, 'M57 53Q48 46 50 58zM71 53Q80 46 78 58z', '#e8d8c4', '#6e5a4a', 1.2)
    L(c, 'M61 50Q58 42 54 42M67 50Q70 42 74 42', '#8a7a6a', 2)
    F(c, O(60.5, 58, 1.6), '#231512')
    F(c, O(67.5, 58, 1.6), '#231512')
    F(c, O(64, 67, 4.6, 3.4), '#f0c4b4', '#6e5a4a', 1)
    F(c, RR(46, 72, 36, 26, 1), '#c8452f', '#561409', 1.6)
    L(c, 'M49 75L79 95M79 75L49 95', '#fffaf0', 2.6)
    who()
    counter(c, l, r, b, { front: '#a5643a', line: '#7f4a28' })
    sh(c, -58, 138, 40)
    for (let i = 0; i < 3; i++) bale(c, -88 + i * 21, 122, 20, 14)
    sh(c, 60, 138, 14)
    F(c, 'M48 137L51 120H69L72 137z', '#8fa0ae', '#2b3640', 1.4)
    F(c, O(60, 120, 9, 2.6), '#e8bf5e', '#8a5c17', 1.1)
  },
  /** Garden Plots: glass all along, shelves of pots, and trays of seedlings on the bench. */
  garden(c, l, r, t, b, who) {
    wall(c, l, r, t, { a: '#cdeede', b: '#bfe6d2', p: '#7bb873', pl: '#4f8a46', dim: 'rgba(30,80,50,.16)' }) // prettier-ignore
    for (let x = Math.floor(l / 44) * 44; x < r; x += 44) {
      F(c, RR(x + 3, t - 4, 38, 66 - t, 1.5), '#dff6fb', '#fffaf0', 3)
      L(c, `M${x + 9} 52L${x + 28} ${t + 6}M${x + 18} 56L${x + 34} ${t + 22}`, '#ffffff', 2)
    }
    for (const [x, w] of [
      [-104, 62],
      [42, 62],
    ])
      // prettier-ignore
      shelf(c, x, 84, w, () => {
        for (let i = 0; i < 3; i++)
          at(c, x + 12 + i * 19, 84, 0.72, (c) => {
            leaves(c, 5 + (i % 2) * 2)
            pot(c, '#dd7a59', '#b54d37', '#5d2114')
          })
      })
    who()
    counter(c, l, r, b, { front: '#5f9f5a', line: '#3f7a42' })
    // twelve seedlings in a tray, three rows of four
    sh(c, -56, 138, 38)
    F(c, 'M-90 137L-84 116H-28L-22 137z', '#9a6a42', C.woodI, 1.5)
    for (let j = 0; j < 3; j++)
      for (let i = 0; i < 4; i++) {
        const [x, y] = [-77 + i * 14 - (j - 1) * 0.6 * (1.5 - i), 121 + j * 6.4]
        L(c, `M${x} ${y}v-5`, '#3f8a46', 1.4)
        F(c, `M${x} ${y - 4}q-5 -1 -5 -5q5 0 5 5zM${x} ${y - 4}q5 -1 5 -5q-5 0 -5 5z`, '#7cc468', '#23582d', 0.9) // prettier-ignore
      }
    sh(c, 60, 138, 18)
    F(c, 'M48 137V120H72V137z', '#5b9fc9', '#1f4a6b', 1.5)
    L(c, 'M72 132L86 118', '#1f4a6b', 4.6)
    L(c, 'M72 132L86 118', '#5b9fc9', 2.4)
    L(c, 'M48 134Q38 128 48 122', '#1f4a6b', 2.4)
  },
  /** Clock Tower: its works behind the counter, and the back of the big face. */
  clock(c, l, r, t, b, who) {
    wall(c, l, r, t, { a: '#e0a184', b: '#d8947a', p: '#8a5a3c', pl: '#6a4129', dim: 'rgba(70,30,20,.22)' }) // prettier-ignore
    F(c, O(-66, 46, 34), '#fffaf0', '#2c6b5b', 4)
    for (let i = 0; i < 12; i++) {
      const a = (i * TAU) / 12
      L(c, `M${-66 + Math.cos(a) * 26} ${46 + Math.sin(a) * 26}L${-66 + Math.cos(a) * 31} ${46 + Math.sin(a) * 31}`, '#2c4a55', i % 3 ? 1.6 : 3) // prettier-ignore
    }
    L(c, 'M-66 46L-79 36', '#2c4a55', 3.4)
    L(c, 'M-66 46L-44 38', '#c8452f', 2.6)
    F(c, O(-66, 46, 3), '#13212c')
    cog(c, 52, 44, 25, 20, '#e8b23c', '#6e4606')
    cog(c, 86.5, 44, 12.5, 10, '#f1c862', '#6e4606', Math.PI / 10)
    cog(c, 52, 81, 12.5, 10, '#e58f4a', '#6e3606', Math.PI / 10)
    who()
    counter(c, l, r, b)
    sh(c, -60, 138, 26)
    cog(c, -70, 126, 11, 12, '#c9d3da', '#2b3640')
    cog(c, -47, 129, 8, 9, '#e8b23c', '#6e4606')
    sh(c, 62, 138, 16)
    F(c, RR(52, 116, 20, 21, 2), '#3e8e7a', '#123f36', 1.5)
    L(c, 'M58 116L52 106', '#3a4a56', 2.4)
  },
  /** Town Hall Errands: tall windows, bunting, and the plan of the festival. */
  hall(c, l, r, t, b, who) {
    wall(c, l, r, t, { a: '#f3dcc0', b: '#eed2b1', p: '#fffaf0', pl: '#d8c29c', dim: 'rgba(90,50,40,.16)' }) // prettier-ignore
    for (const x of [-96, 60]) {
      F(c, `M${x} 92V42a18 18 0 0 1 36 0V92z`, '#cfeefa', '#8a6a45', 2)
      L(c, `M${x + 18} 24V92M${x} 58h36`, '#fffaf0', 2.4)
      L(c, `M${x + 6} 82L${x + 28} 44`, '#ffffff', 2)
    }
    const flags = ['#2f9c93', '#fff3d9', '#d95b45', '#fbc84a']
    L(c, `M${l} 18Q0 34 ${r} 18`, '#6e5a4a', 1)
    for (let x = Math.ceil(l / 15) * 15, i = 0; x < r; x += 15, i++) {
      const u = (x - l) / (r - l),
        y = 18 + 32 * u * (1 - u)
      F(c, `M${x - 5} ${y}h10l-5 11z`, flags[i % 4], '#4a2318', 1)
    }
    who()
    counter(c, l, r, b, { front: '#54466e', line: '#3f3354' })
    // the plan: tables, four chairs to each
    sh(c, -56, 138, 40)
    F(c, 'M-94 137L-86 114H-26L-18 137z', '#fffdf6', '#8a6a45', 1.4)
    for (let j = 0; j < 2; j++)
      for (let i = 0; i < 4; i++) {
        const [x, y] = [-76 + i * 14 - (j ? 1.2 * (1.5 - i) : 0), 120 + j * 10]
        F(
          c,
          RR(x - 3, y - 2, 6, 4, 0.6),
          flags[(i + j) % 4 === 1 ? 2 : (i + j) % 4],
          '#4a2318',
          0.8,
        )
        for (const [u, v] of [
          [-5, 0],
          [5, 0],
          [0, -4],
          [0, 4],
        ])
          F(c, O(x + u, y + v, 1), '#8a5a3c')
      }
    sh(c, 62, 138, 14)
    F(c, 'M54 137Q50 126 56 122H68Q74 126 70 137z', '#e8b23c', '#6e4606', 1.4)
    F(c, O(62, 121, 3), '#6e4606')
  },
}
