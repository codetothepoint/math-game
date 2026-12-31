import { S } from '../world-09/land.js'
import { C } from '../world-09/look.js'
import { Rooms } from '../town/rooms.js'
import { GOLDEN } from './culture.js'
// The front rooms of the stalls that aren't built yet (GF-07): one room of old stone with new glass in its arches, and on its walls
// and its counter what each stall works with.
const { F, L, O, RR, sh } = Rooms

const INK = C.ink,
  STONE = C.stoneI
/** Old stone, warm from the upper left, with here and there a new block in gold; and windows onto the canyon. */
function hall(c, l, r, t, { wall, low, arches }) {
  c.fillStyle = wall
  c.fillRect(l, t, r - l, 170 - t)
  // courses of stone, few and far between
  for (let y = 6, n = 0; y < 96; y += 15, n++)
    for (let x = Math.floor(l / 46) * 46 + (n % 2) * 23; x < r; x += 46)
      if ((n * 7 + Math.round(x / 23) * 5) % 4 === 0)
        L(c, `M${x} ${y}h22M${x + 22} ${y}v15`, 'rgba(92,74,94,.22)', 1)
  for (const [x, y] of [
    [-51, 66],
    [27, 6],
  ])
    F(c, RR(x, y, 23, 15, 1), C.gold2, C.goldI, 1)
  for (const x of arches) {
    const arch = (w, h) => `M${x - w} 90V${90 - h + w}a${w} ${w} 0 0 1 ${2 * w} 0V90z`
    F(c, arch(25, 74), C.stone, STONE, 1.6)
    F(c, arch(20, 68), '#d9eeea', C.glassI, 1.3)
    c.save()
    c.clip(new Path2D(arch(20, 68)))
    F(c, `M${x - 22} 74q9 -12 16 -12h10v8h18v22h-44z`, S.rose)
    L(c, `M${x - 22} 78h44M${x - 6} 66h12`, S.redD, 2.4)
    F(c, `M${x - 22} 82q22 -7 44 0v10h-44z`, S.sage)
    c.restore()
    L(c, `M${x} 23V90M${x - 20} 58h40`, C.white, 2)
    L(c, `M${x - 13} 52l9 -17`, 'rgba(255,255,255,.85)', 2.4)
  }
  const g = c.createLinearGradient(l, t, r, 100)
  g.addColorStop(0, 'rgba(255,214,150,.34)')
  g.addColorStop(0.5, 'rgba(255,230,190,.04)')
  g.addColorStop(1, 'rgba(70,50,120,.2)')
  c.fillStyle = g
  c.fillRect(l, t, r - l, 100 - t)
  F(c, RR(l - 3, 96, r - l + 6, 80, 0), low, STONE, 1.4)
  L(c, `M${l} 99.5H${r}`, 'rgba(255,255,255,.5)', 1.6)
}
function bench(c, l, r, b) {
  c.fillStyle = C.warm
  c.fillRect(l, 122, r - l, 20)
  L(c, `M${l} 122H${r}`, STONE, 1.5)
  L(c, `M${l} 124.5H${r}`, '#fffaf0', 1.6)
  c.fillStyle = C.stone2
  c.fillRect(l, 142, r - l, 7)
  L(c, `M${l} 142H${r}M${l} 149H${r}`, STONE, 1.3)
  c.fillStyle = C.wood2
  c.fillRect(l, 149, r - l, b - 149)
  for (let x = Math.floor(l / 38) * 38; x < r; x += 38) L(c, `M${x} 150V${b}`, C.woodI, 1.2)
}
const shelf = (c, x, y, w) => {
  F(c, RR(x, y, w, 4, 1), C.wood, C.woodI, 1.2)
  F(c, `M${x + 7} ${y + 4}v7l5 -7zM${x + w - 12} ${y + 4}h5v7z`, C.wood2, C.woodI, 1)
}
const coins = (c, x, y, n) => {
  for (let i = 0; i < n; i++) F(c, O(x, y - i * 2.6, 6, 2.4), i % 2 ? C.gold : C.gold2, C.goldI, 1)
}
const slice = (c, x, y, r, n) => {
  F(c, O(x, y, r), '#7b5340', C.woodI, 1.4)
  for (let i = 0; i < n; i++)
    F(c, O(x + i * 0.3, y + i * 0.2, r * (0.88 - (i * 0.8) / n)), i % 2 ? '#d9b07f' : '#efcf9f')
}
const guitar = (c, x, y, k) => {
  F(c, `M${x} ${y - 6}v-34`, null, C.wood2, 5)
  F(
    c,
    `M${x} ${y - 8}q9 0 8 8q0 4 3 7q4 5 3 11q-2 9 -14 9t-14 -9q-1 -6 3 -11q3 -3 3 -7q-1 -8 8 -8z`,
    k,
    C.woodI,
    1.5,
  )
  F(c, O(x, y + 6, 4), C.woodI)
  F(c, RR(x - 4, y - 48, 8, 9, 1.5), C.wood, C.woodI, 1.2)
  L(c, `M${x - 1.2} ${y - 42}V${y + 16}M${x + 1.2} ${y - 42}V${y + 16}`, C.warm, 0.6)
}
const page = (c, x, y, w, h, a = 0) => {
  c.save()
  c.translate(x, y)
  c.rotate(a)
  F(c, RR(0, 0, w, h, 1), '#fffdf6', STONE, 1.1)
  for (let i = 0, v = 4; v < h - 2; i++) {
    const s = 0.88 ** i
    L(c, `M3 ${v}h${(w - 9) * (0.55 + 0.4 * s)}`, '#8c8299', 0.35 + 0.8 * s)
    v += 1.5 + 3 * s
  }
  c.restore()
}
const jar = (c, x, y, k, n) => {
  F(c, RR(x - 7, y - 19, 14, 19, 3), '#e4f1ee', C.glassI, 1.2)
  for (let i = 0; i < n; i++) {
    const [a, d] = [i * GOLDEN, 5 * Math.sqrt((i + 0.5) / n)]
    F(c, O(x + Math.cos(a) * d, y - 8 + Math.sin(a) * d, 1.3), k)
  }
  F(c, RR(x - 6, y - 23, 12, 4.5, 1), C.gold2, C.goldI, 1)
}
/** What is behind the keeper, and what is on the counter in front. */
const WORK = {
  luthier: {
    wall: '#efe0cc',
    behind(c) {
      for (const [x, k] of [
        [-88, C.clay],
        [-56, '#d8a860'],
        [56, C.wood],
        [88, C.slate],
      ])
        guitar(c, x, 58, k)
    },
    front(c) {
      // a neck, waiting for its frets: each is nearer by the same share
      sh(c, 62, 139, 44)
      F(c, RR(22, 128, 84, 9, 1.5), C.wood2, C.woodI, 1.4)
      for (let n = 1; n < 13; n++)
        L(
          c,
          `M${22 + 164 * (1 - 2 ** (-n / 12))} 128.5v8`,
          n === 12 ? C.gold2 : C.warm,
          n === 12 ? 2 : 1.2,
        )
    },
  },
  print: {
    wall: '#e3c4b2',
    behind(c) {
      shelf(c, -112, 44, 62)
      for (let i = 0; i < 5; i++)
        F(
          c,
          RR(-108 + i * 11, 20, 9, 24, 1),
          [C.slate, C.clay, C.gold2, C.plum, C.oli][i],
          INK,
          1.1,
        )
      page(c, 52, 14, 26, 66, 0.03)
      page(c, 84, 22, 22, 50, -0.05)
    },
    front(c) {
      sh(c, -62, 139, 24)
      page(c, -84, 127, 44, 11, 0.02)
      F(c, O(64, 131, 9), 'rgba(191,224,224,.75)', C.steelI, 2.4)
      L(c, 'M71 137l9 5', C.woodI, 4)
    },
  },
  savings: {
    wall: '#dfe2e0',
    behind(c) {
      F(c, RR(-112, 34, 56, 58, 4), C.steel, C.steelI, 1.8)
      F(c, O(-84, 62, 16), '#a9b5c2', C.steelI, 1.6)
      L(c, 'M-84 50V74M-96 62H-72', C.gold2, 3.4)
      F(c, RR(54, 20, 58, 44, 2), '#2f3d52', INK, 1.6)
      L(c, 'M60 57h46', C.steel, 1.2)
      L(c, 'M61 55Q88 53 104 27', C.gold2, 2.4)
    },
    front(c) {
      sh(c, -62, 139, 38)
      for (let i = 0; i < 4; i++) coins(c, -92 + i * 19, 137, 2 ** i)
    },
  },
  timber: {
    wall: '#c79f82',
    behind(c) {
      slice(c, -84, 52, 25, 9)
      slice(c, 78, 40, 15, 6)
      slice(c, 104, 62, 13, 5)
    },
    front(c) {
      sh(c, -62, 139, 34)
      F(c, RR(-96, 125, 62, 12, 2), C.wood, C.woodI, 1.4)
      F(c, O(-34, 131, 4, 6), '#efcf9f', C.woodI, 1.2)
      L(c, 'M-90 129h44M-86 133h38', C.woodI, 0.7)
      F(c, 'M54 138h20v-3h-7v-9l8 -9l-5 -4l-9 10v12h-7z', C.slate, C.slateI, 1.4)
    },
  },
  rumor: {
    wall: '#d8c6d4',
    behind(c) {
      F(c, RR(-114, 18, 62, 62, 2), C.wood, C.woodI, 1.6)
      for (let i = 0; i < 4; i++)
        page(c, -109 + (i % 2) * 29, 22 + (i > 1 ? 29 : 0), 24, 25, (i % 3) * 0.05 - 0.05)
      // who told whom: one, two, four, eight
      F(c, RR(50, 18, 66, 62, 2), '#2f3d52', INK, 1.6)
      for (let row = 0; row < 4; row++)
        for (let i = 0; i < 2 ** row; i++) {
          const x = 83 + ((i + 0.5) / 2 ** row - 0.5) * 60,
            y = 27 + row * 14.5
          if (row)
            L(
              c,
              `M${83 + ((Math.floor(i / 2) + 0.5) / 2 ** (row - 1) - 0.5) * 60} ${y - 14.5}L${x} ${y}`,
              C.water2,
              1,
            )
          F(c, O(x, y, 2.8), C.gold2, null)
        }
    },
    front(c) {
      sh(c, -62, 139, 26)
      for (let i = 0; i < 5; i++)
        F(c, RR(-84 + i, 134 - i * 2.4, 42, 3, 0.6), i % 2 ? '#fffdf6' : C.gold2, STONE, 0.9)
      F(c, RR(56, 121, 12, 18, 2.4), INK, C.slateI, 1)
      F(c, RR(57.5, 123, 9, 13, 0.6), C.water2)
    },
  },
  seeds: {
    wall: '#e2d3b4',
    behind(c) {
      for (const [y, k] of [
        [42, 0],
        [78, 2],
      ]) {
        shelf(c, -116, y, 66)
        shelf(c, 50, y, 66)
        for (let i = 0; i < 4; i++) {
          jar(c, -106 + i * 15.5, y, [C.clay, C.gold, C.cyp, C.woodI][(i + k) % 4], 2 ** (i + 1))
          jar(c, 60 + i * 15.5, y, [C.gold, C.woodI, C.clay, C.oli][(i + k) % 4], 2 ** (4 - i))
        }
      }
    },
    front(c) {
      sh(c, -62, 139, 30)
      F(c, RR(-90, 130, 56, 8, 2), C.wood, C.woodI, 1.3)
      for (let i = 0; i < 6; i++) L(c, `M${-84 + i * 9} 130q-1 -5 -4 -6m4 4q1 -4 4 -5`, C.cyp, 1.7)
    },
  },
  studio: {
    wall: '#dcb9a4',
    behind(c) {
      // the kiln, with its round door open on what is in it
      F(c, RR(-118, 14, 70, 82, 3), '#b9654f', '#4f2430', 1.8)
      for (const [y, x] of [
        [28, -110],
        [28, -70],
        [84, -100],
        [84, -62],
      ])
        F(c, RR(x, y, 12, 5, 1), '#a35443')
      F(c, O(-83, 56, 27), C.steel, C.steelI, 1.8)
      for (const [r, k] of [
        [21, '#f2762b'],
        [17, '#ff9f35'],
        [12, '#ffc658'],
      ])
        F(c, O(-83, 56, r), k)
      F(c, 'M-87 66q-5 -8 1 -13q3 -3 1 -8h6q-2 5 1 8q6 5 1 13z', '#fff0b8')
      // what has come out of it stands as it cooled: 3/4 as high over the lowest each time
      for (const [i, [k, line]] of [
        ['#ffb83f', '#7a4a18'],
        ['#e25a26', '#5a1f1c'],
        ['#4db5b0', '#17474f'],
        ['#6d8fe0', '#22305f'],
      ].entries()) {
        const [x, y] = [56 + i * 17, 88 - 52 * 0.75 ** i]
        F(c, RR(x - 8, y, 16, 3.4, 1), C.wood, C.woodI, 1)
        F(c, `M${x - 4} ${y}q-4 -7 1 -11q2 -2 1 -5h4q-1 3 1 5q5 4 1 11z`, k, line, 1.2)
        L(c, `M${x - 2.4} ${y - 3}q-1.4 -3 .6 -5`, '#fff', 1.2)
      }
    },
    front(c) {
      sh(c, -62, 139, 26)
      // his pipe with a gather on it, and a pair of jacks
      L(c, 'M-96 134L-48 128', C.steelI, 4)
      L(c, 'M-96 134L-48 128', C.steel, 2.2)
      F(c, O(-43, 127, 7, 6), '#ffb83f', '#7a4a18', 1.4)
      L(c, 'M50 137L76 130M50 128L76 135', C.steelI, 2.2)
      page(c, 84, 126, 30, 12, -0.03)
    },
  },
}
const room =
  ({ wall, behind, front }) =>
  (c, l, r, t, b, who) => {
    // an arch behind the keeper, and more where the room is wide
    hall(c, l, r, t, {
      wall,
      low: C.stone2,
      arches: [0, -158, 158, -218, 218].filter((x) => x - 26 > l - 40 && x + 26 < r + 40),
    })
    behind(c)
    who()
    bench(c, l, r, b)
    front(c)
  }
export const ROOMS = Object.fromEntries(Object.entries(WORK).map(([id, work]) => [id, room(work)]))
/** The Culture Room is a game of its own; this is what is there if that is ever set aside. */
ROOMS.culture = room({
  wall: '#e6ece8',
  behind(c) {
    shelf(c, -116, 60, 66)
    shelf(c, 50, 60, 66)
    for (let i = 0; i < 4; i++) jar(c, -104 + i * 16, 60, C.clay, 2 ** i)
    for (const [i, k] of ['#e2c66a', '#8fc3b0', '#e39a78'].entries())
      F(c, `M${58 + i * 19} 60l5 -14v-8h6v8l5 14z`, k, INK, 1.2)
  },
  front(c) {
    sh(c, -62, 139, 18)
    F(c, O(-62, 133, 17, 5), '#f6e3bd', STONE, 1.4)
    for (let i = 0; i < 8; i++)
      F(
        c,
        O(
          -62 + Math.cos(i * GOLDEN) * 4 * Math.sqrt(i + 0.5),
          133 + Math.sin(i * GOLDEN) * 1.2 * Math.sqrt(i + 0.5),
          1.4,
          0.8,
        ),
        C.clay,
      )
  },
})
