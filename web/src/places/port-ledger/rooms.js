import { C } from '../town/parts.js'
import { Rooms } from '../town/rooms.js'
import { TRUCKS } from './dock.js'
// The front rooms of the stalls that aren't built yet (GF-07).
const { F, L, O, RR, counter, sh, wall } = Rooms,
  crate = (c, x, y, w, h) => {
    F(c, RR(x, y, w, h, 0.8), '#e2ac6c', C.woodI, 1.2)
    L(c, `M${x + 1.5} ${y + h * 0.36}h${w - 3}M${x + 1.5} ${y + h * 0.68}h${w - 3}`, '#a5743f', 0.8)
    L(c, `M${x + 1.5} ${y + 1.4}h${w - 3}`, '#fbdcae', 1)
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
  },
}
