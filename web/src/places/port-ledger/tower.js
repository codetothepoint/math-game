import { disc, rrect } from '../../drawing/kit.js'
import { C } from '../town/parts.js'
import { TOWER } from './land.js'
import { chalk } from './props.js'
// Harbor Board (specs/design/world-04/port-ledger/port-myriad.md §3, §4): a round signal tower, ten equal bands of it, with a
// lamp on top, a big board of numbers on its front, and six signal flags that spell the name of the town.
export const NUMBERS = ['1,729', '6,174', '65,537', '142,857']
export const [BANDS, HOIST] = [10, 'MYRIAD']
const RED = '#e0564a',
  SLATE = '#2c4a63'

// The code of flags that ships use, each on a square one by one from its rope, from the lower left. [color, corners], the
// first underneath
const FLAG = {
    red: '#d9483b',
    blue: '#2f62ad',
    yellow: '#fbc84a',
    white: '#fffaf0',
    black: '#33303a',
  },
  box = (x0, y0, x1, y1) => [
    [x0, y0],
    [x1, y0],
    [x1, y1],
    [x0, y1],
  ],
  FLAGS = {
    M: [
      ['blue', box(0, 0, 1, 1)],
      ['white', [[0, 0], [0.16, 0], [1, 0.84], [1, 1], [0.84, 1], [0, 0.16]]], // prettier-ignore
      ['white', [[1, 0], [1, 0.16], [0.16, 1], [0, 1], [0, 0.84], [0.84, 0]]], // prettier-ignore
    ],
    Y: [
      ['yellow', box(0, 0, 1, 1)],
      ...[0, 1, 2, 3, 4].map((i) => {
        // a stripe of red after each of yellow, going up from the rope, the first corner yellow and the last one red
        const [a, b] = [(i * 2 + 1) / 5, (i * 2 + 2) / 5]
        const cut = (s) => (s <= 1 ? [[0, 1 - s], [s, 1]] : [[s - 1, 0], [1, 2 - s]]) // prettier-ignore
        return ['red', [...cut(a), ...cut(b).reverse()]]
      }),
    ],
    R: [
      ['red', box(0, 0, 1, 1)],
      ['yellow', box(0.39, 0, 0.61, 1)],
      ['yellow', box(0, 0.39, 1, 0.61)],
    ],
    I: [
      ['yellow', box(0, 0, 1, 1)],
      ['black', disc(0.27, 14, 0.5, 0.5)],
    ],
    A: [
      ['white', box(0, 0, 0.5, 1)],
      ['blue', [[0.5, 0], [1, 0], [0.74, 0.5], [0.5, 0.5]]], // prettier-ignore
      ['blue', [[0.5, 0.5], [0.74, 0.5], [1, 1], [0.5, 1]]], // prettier-ignore
    ],
    D: [
      ['yellow', box(0, 0, 1, 1)],
      ['blue', box(0, 0.25, 1, 0.75)],
    ],
  }
/** What color a letter's flag is at a place on it: so far out from its rope, and so far up. */
export const flagAt = (letter, x, y) => {
  const within = (p) =>
    p.reduce((odd, [a, b], i) => {
      const [c, d] = p[(i + 1) % p.length]
      return b > y !== d > y && x < a + ((c - a) * (y - b)) / (d - b) ? !odd : odd
    }, false)
  return FLAGS[letter].findLast(([, corners]) => within(corners))?.[0]
}
/** Hangs a letter's flag, w wide and h high, from the top left corner of the plane; the same is seen through it from behind. */
function flag(k, letter, w, h) {
  FLAGS[letter].forEach(([c, corners], i) => {
    const p = corners.map(([x, y]) => [x * w, (y - 1) * h])
    k.face(p, 0.004 + i * 0.002, FLAG[c])
    k.push().ry(Math.PI)
    k.face(
      p.map(([x, y]) => [-x, y]),
      0.004 + i * 0.002,
      FLAG[c],
    )
    k.pop()
  })
  const edge = letter === 'A' ? [[0, 0], [1, 0], [0.74, 0.5], [1, 1], [0, 1]] : box(0, 0, 1, 1) // prettier-ignore
  for (const z of [0.012, -0.012])
    k.path(
      edge.map(([x, y]) => [x * w, (y - 1) * h, z]),
      '#4a2318',
      0.6,
      true,
    )
}

export function buildTower(town) {
  const { out, slim, zone, put, round, vol, stall, spotFrame, PORT } = town,
    { win, doorway, board, aboard, backDoor, paint, apart, add } = town
  const k = zone(),
    { r: R } = TOWER,
    BACK = -R - 0.25, // the middle of the tower, seen from the middle of its door
    f = spotFrame(TOWER.x, TOWER.z, -Math.PI / 2),
    white = { c: '#fff8ea', ink: C.stoneL },
    teal = { c: PORT.teal, ink: PORT.tealI },
    iron = { c: '#3d6a72', ink: C.tealI },
    H = 2.8, // the round room
    FOOT = 3.45,
    BAND = 0.47,
    TOP = FOOT + BANDS * BAND,
    wide = (y) => 1.62 - (y - FOOT) * 0.055, // how far the tower's wall is from its middle at that height
    pane = { f: C.white, ink: C.stoneL, arch: 1 },
    on = (a, r, g) => {
      k.push().move(0, 0, BACK).ry(a).move(0, 0, r)
      g()
      k.pop()
    }
  put(f, () => {
    /* ---- the round room at its foot ---- */
    k.cyl(0, 0, BACK, R + 0.12, R + 0.12, 0.36, 28, { c: PORT.stone, ink: PORT.stoneI })
    k.cyl(0, 0.3, BACK, R, R, H - 0.3, 28, { ...white, rim: 0 })
    k.cyl(0, H - 0.42, BACK, R + 0.03, R + 0.03, 0.2, 28, { c: RED, ink: C.redI, w: 0.7 })
    k.cyl(0, H, BACK, R + 0.4, 1.5, FOOT - H + 0.12, 28, { ...teal, rim: 0 })
    for (let i = 0; i < 28; i++) {
      const a = ((i + 0.5) / 28) * Math.PI * 2
      k.seg(
        [Math.sin(a) * (R + 0.38), H + 0.02, BACK + Math.cos(a) * (R + 0.38)],
        [Math.sin(a) * 1.7, FOOT + 0.03, BACK + Math.cos(a) * 1.7],
        PORT.tealI,
        0.5,
      )
    }
    // the door stands out from it a little, so that it is flat
    k.box(0, 0, -0.6, 2.3, H + 0.06, 1.2, white)
    k.box(0, H + 0.02, -0.55, 2.6, 0.16, 1.5, { c: PORT.teal, ink: PORT.tealI })
    doorway(k, 'harbor', 0, 1.3, 2.1, {
      ...{ c: PORT.teal, cI: PORT.tealI, cs: '#227871', cl: '#5fc2b7', trim: PORT.yellow },
    })
    for (const a of [0.95, 1.75, 2.45, -0.95, -1.75, -2.45])
      on(a, R - 0.04, () => win(k, 0, 1.0, 0.86, 1.1, pane))
    apart(() => {
      on(Math.PI, R - 0.02, () => {
        // it stands out past the stone foot, which would hide the bottom of the door
        k.box(0, 0, -0.1, 1.5, 2.3, 0.38, white)
        k.push().move(0, 0, 0.09)
        backDoor(k, 0, 1.05, 2, PORT.teal, PORT.tealI)
        k.pop()
      })
    })

    /* ---- the tower: ten bands, red and white ---- */
    k.lathe(
      0,
      FOOT,
      BACK,
      Array.from({ length: BANDS + 1 }, (_, i) => [wide(FOOT + i * BAND), i * BAND]),
      26,
      {
        ...{ c: RED, ink: C.redI },
        bands: Array.from({ length: BANDS }, (_, i) => (i % 2 ? '#fff8ea' : RED)),
      },
    )
    for (let i = 1; i < BANDS; i++) {
      const y = FOOT + i * BAND,
        r = wide(y) + 0.004
      k.path(
        disc(r, 26).map(([x, z]) => [x, y, BACK + z]),
        C.redI,
        0.5,
        true,
      )
    }
    // windows up the stair, a third of the way round from each to the next
    ;[
      [1.5, 0.9],
      [2.55, 2.7],
      [-1.5, 1.7],
      [-2.4, 3.3],
    ].forEach(([a, up]) =>
      on(a, wide(FOOT + up) - 0.05, () => win(k, 0, FOOT + up, 0.5, 0.75, { ...pane, bars: 0 })),
    )

    /* ---- the board of numbers ---- */
    const [BW, BH, BY] = [3.3, 2.8, FOOT + 2.4]
    k.push().move(0, BY, BACK + 1.72)
    for (const x of [-1.15, 1.15])
      for (const y of [-0.7, 0.7]) k.box(x, y, -0.32, 0.14, 0.14, 0.7, iron)
    k.slab(rrect(BW, BH, 0.12, 3), 0, 0.16, { c: PORT.cream, ink: PORT.stoneI })
    k.face(rrect(BW - 0.26, BH - 0.26, 0.06, 2), 0.164, SLATE)
    for (let i = 0; i < 4; i++) {
      const y = BH / 2 - 0.43 - (i + 0.5) * ((BH - 0.56) / 4)
      k.face(rrect(2.05, 0.44, 0.05, 2, 0.36, y), 0.168, '#fff6e0')
      // which ship it is: a little flag of its own color
      k.seg([-1.3, y - 0.2, 0.17], [-1.3, y + 0.2, 0.17], '#fff6e0', 0.9)
      k.face(
        [
          [-1.28, y + 0.2],
          [-0.84, y + 0.06],
          [-1.28, y - 0.06],
        ],
        0.17,
        [PORT.red, PORT.yellow, '#7cc7bd', '#ff9a3d'][i],
      )
      paint(k, 0.36, y, 0.176, 2, 0.42, (c, w, h) => {
        c.fillStyle = '#23384a'
        c.textAlign = 'right'
        c.textBaseline = 'middle'
        c.font = `700 ${h * 0.92}px Fredoka, "Trebuchet MS", sans-serif`
        c.fillText(NUMBERS[i], w * 0.93, h * 0.54)
      })
    }
    // a little roof over it keeps the rain off
    k.push()
      .move(0, BH / 2 + 0.02, 0.06)
      .rx(0.3)
    k.box(0, 0, 0, BW + 0.36, 0.1, 0.5, teal)
    k.pop()
    // and battens hold it from behind
    for (const x of [-1.15, 0, 1.15])
      k.box(x, 0.2 - BH / 2, -0.04, 0.16, BH - 0.4, 0.08, { c: C.wood, ink: C.woodI })
    k.pop()
    // the name: over the door, and high on the back
    for (const x of [-1.05, 1.05]) k.box(x, H + 0.1, -0.12, 0.12, 0.5, 0.12, iron)
    board(k, 0, H + 0.6, -0.04, 3.7, 0.82, 'Harbor Board', { rim: RED, ink: C.redI, c: PORT.cream })
    on(Math.PI, 1.72, () => {
      for (const x of [-1.1, 1.1]) k.box(x, FOOT + 1.75, -0.4, 0.14, 0.14, 0.86, iron)
      board(k, 0, FOOT + 1.82, 0, 3.4, 0.82, 'Harbor Board', {
        ...{ rim: RED, ink: C.redI, c: PORT.cream },
      })
    })

    /* ---- the gallery and the lamp ---- */
    k.cyl(0, TOP - 0.22, BACK, wide(TOP) + 0.02, 1.68, 0.24, 26, {
      c: '#fff8ea',
      ink: C.redI,
      rim: 0,
    })
    k.cyl(0, TOP, BACK, 1.78, 1.78, 0.14, 26, { c: '#e6d3ab', ink: PORT.stoneI })
    k.cyl(0, TOP + 0.12, BACK, 0.98, 0.98, 0.3, 8, { ...white, round: false, turn: Math.PI / 8 })
    for (let i = 0; i < 8; i++) {
      const a = ((i + 0.5) / 8) * Math.PI * 2,
        [x, z] = [Math.sin(a) * 0.88, BACK + Math.cos(a) * 0.88]
      k.rod([x, TOP + 0.4, z], [x, TOP + 1.42, z], 0.055, 6, iron)
    }
    k.cyl(0, TOP + 1.38, BACK, 1.12, 1.12, 0.12, 16, teal)
    k.lathe(
      0,
      TOP + 1.5,
      BACK,
      [
        [1.04, 0],
        [0.92, 0.3],
        [0.62, 0.56],
        [0.2, 0.7],
        [0.09, 0.84],
      ],
      16,
      teal,
    )
    k.ball(0, TOP + 2.42, BACK, 0.17, { c: PORT.yellow, ink: C.yellowI, n: 10, m: 7 })
  })
  /* ---- the rail, the mast and its flags: too thin to hide anyone ---- */
  slim.push().move(f.x, 0, f.z).ry(f.a)
  {
    const ring = (y) => disc(1.68, 20).map(([x, z]) => [x, y, BACK + z])
    for (const [x, , z] of ring(0).filter((_, i) => i % 2 === 0))
      slim.rod([x, TOP + 0.12, z], [x, TOP + 0.72, z], 0.03, 5, { ...iron, w: 0.6 })
    for (const y of [TOP + 0.42, TOP + 0.72]) {
      const r = ring(y)
      slim.tube([...r, r[0]], 0.03, 5, { ...iron, w: 0.6 })
    }
    // the yard sticks out over the south side, and the flags hang from its end, to be read from the top
    const mast = TOP + 4,
      arm = TOP + 3.3,
      [X, Z] = [2.9, BACK + 0.35],
      foot = [2.95, 2.92, BACK + 0.35], // on the edge of the round roof
      wood = { c: C.wood, ink: C.woodI }
    slim.rod([0, TOP + 2.5, BACK], [0, mast, BACK], 0.06, 7, wood)
    slim.ball(0, mast + 0.08, BACK, 0.11, { c: PORT.red, ink: C.brickI, n: 8, m: 5 })
    slim.rod([-1.3, arm, BACK + 0.12], [X + 0.06, arm, Z], 0.05, 6, wood)
    slim.seg([0, mast - 0.1, BACK], [X, arm, Z], '#4a2318', 0.5)
    slim.seg([0, mast - 0.1, BACK], [-1.25, arm, BACK + 0.12], '#4a2318', 0.5)
    slim.seg([X, arm, Z], foot, '#6e5a4a', 0.6)
    const drop = arm - foot[1]
    ;[...HOIST].forEach((letter, i) => {
      const t = (0.35 + i * 1.12) / drop
      slim.push().move(X + (foot[0] - X) * t, arm - t * drop, Z)
      flag(slim, letter, 1.16, 0.92)
      slim.pop()
    })
  }
  slim.pop()
  // the lamp's glass turns, all day long
  {
    const [x, z] = f.w(0, BACK),
      glass = add(
        (k) =>
          k.cyl(0, 0, 0, 0.5, 0.5, 0.9, 8, {
            ...{ ink: C.yellowI, round: false, c: '#fff3b0' },
            ...{ side: ['#fff9d8', '#fbc84a'], tc: '#fbc84a' },
          }),
        x,
        TOP + 0.44,
        z,
      )
    out.moving.push((t) => {
      glass.rotation.y = t * 0.6
    })
  }

  put(f, () => {
    // Grace's other megaphone, on legs, for ships that are far out
    k.push().move(4.1, 0, 0.9)
    const leg = { c: C.wood, ink: C.woodI, w: 0.7 }
    for (const [x, z] of [
      [-0.34, -0.26],
      [0.34, -0.26],
      [0, 0.4],
    ])
      k.rod([x, 0, z], [0, 0.98, 0], 0.045, 6, leg)
    k.push().move(0, 1.12, 0).rx(-0.12)
    k.rod([0, 0, -0.62], [0, 0, 0.62], 0.09, 14, { r1: 0.44, c: RED, ink: C.redI })
    k.rod([0, 0, 0.6], [0, 0, 0.7], 0.45, 14, { r1: 0.48, c: '#fff8ea', ink: C.redI })
    k.face(disc(0.4, 14), 0.706, '#7a2c24')
    k.rod([0, 0, -0.78], [0, 0, -0.6], 0.13, 10, { r1: 0.1, c: '#fff8ea', ink: C.redI })
    k.pop()
    k.pop()
    // a buoy ashore for a coat of paint
    k.push().move(-4.2, 0, 0.5)
    k.lathe(
      0,
      0,
      0,
      [
        [0.3, 0],
        [0.52, 0.2],
        [0.52, 0.46],
        [0.3, 0.68],
        [0.13, 1.25],
        [0.1, 1.3],
      ],
      16,
      { c: RED, ink: C.redI, bands: [RED, '#fff8ea', RED, RED, '#fff8ea'] },
    )
    k.ball(0, 1.4, 0, 0.13, { c: PORT.yellow, ink: C.yellowI, n: 9, m: 6 })
    k.pop()
  })
  aboard(k, ...f.w(1.95, 1.15), f.a + 0.3, chalk(['999', '<', '1,000']))
  round(f, 0, BACK, R + 0.42)
  round(f, 4.1, 0.9, 0.6)
  round(f, -4.2, 0.5, 0.54)
  vol(f, -2.2, 2.2, BACK - 2.2, BACK + 2.2, 0, H + 0.4)
  vol(f, -1.4, 1.4, BACK - 1.4, BACK + 1.4, H, TOP)
  vol(f, -1.2, 1.2, -1.2, 0, 0, H)
  vol(f, -1.65, 1.65, BACK + 1.6, BACK + 2, FOOT + 1, FOOT + 3.7)
  vol(f, -0.9, 0.9, BACK - 0.9, BACK + 0.9, TOP, TOP + 2.2)
  stall('harbor', 'Harbor Board', f, [0, 0], [0, 1.4], [-2.6, 2.6, BACK - 2.6, 0.1, FOOT], {
    over: [
      [-1.7, 1.7, BACK - 1.5, BACK + 1.95, TOP, FOOT],
      [-1.7, 1.7, BACK - 1.6, BACK + 1.6, TOP + 2.3, TOP],
    ],
    ...{ dw: 1.3, dh: 2.1 },
  })
  out.keepers.harbor = f.w(-1.6, 1.2)
  out.serve.harbor = f.w(-1.9, 2.55)
}
