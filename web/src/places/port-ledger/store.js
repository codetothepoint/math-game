import * as THREE from 'three'
import { arch, rrect } from '../../drawing/kit.js'
import { C } from '../town/parts.js'
import { STORE } from './land.js'
// Warehouse Floor's building (specs/design/world-04/port-ledger/port-myriad.md §3, §4). Its front slope is a floor of 23 tiles
// by 14 in four colors: 20 and 3 one way, 10 and 4 the other. What floors are made of stands beside the door.
const BRICK = '#cf6a4c',
  SLOPES = {
    teal: ['#45b3a8', '#3da599'],
    yellow: ['#fbc84a', '#f1b93a'],
    coral: ['#ee8a63', '#e57d56'],
    cream: ['#fff3d9', '#f7e3b9'],
  }

export function buildStore(town) {
  const { out, zone, put, solid, vol, stall, spotFrame, PORT } = town,
    { side, left, rear, bricks, win, awning, board, aboard, backDoor, apart } = town
  const k = zone(),
    { w, d } = STORE,
    f = spotFrame(STORE.x, STORE.z, -Math.PI / 2),
    H = 3.3,
    RISE = 3.2,
    OVER = 0.55,
    RIDGE = d * 0.62, // it stands back, so that the front slope is the long one
    white = { f: C.white }
  put(f, () => {
    k.box(0, 0, -d / 2, w + 0.24, 0.36, d + 0.24, { c: C.stone, ink: C.stoneL })
    k.box(0, 0, -d / 2, w, H, d, { c: BRICK, ink: C.brickI })
    const ends = (k) => {
      bricks(k, 0.3, d - 0.3, 0.5, H - 0.1, 0.006, 40)
      win(k, 2.2, 1.05, 1.1, 1.25, { ...white, arch: 1 })
      win(k, 5.2, 1.05, 1.1, 1.25, { ...white, arch: 1 })
      win(k, RIDGE, H + 0.75, 0.9, 0.9, { ...white, bars: 1, sill: 0 })
    }
    bricks(k, -w / 2 + 0.1, w / 2 - 0.1, 0.5, H - 0.1, 0.006, 60)
    // gable ends
    for (const s of [1, -1]) {
      k.push()
        .move(s * (w / 2 - 0.08), 0, 0)
        .ry(Math.PI / 2)
      k.slab(
        [
          [0, H],
          [d, H],
          [RIDGE, H + RISE * 0.93],
        ],
        -0.08,
        0.08,
        { c: '#fdf0d0', ink: C.stoneL },
      )
      k.pop()
    }
    side(k, w / 2, ends)
    apart(() => {
      left(k, w / 2, (k) => {
        k.push().move(-d, 0, 0)
        ends(k)
        k.pop()
      })
      rear(k, d, (k) => {
        bricks(k, -w / 2 + 0.1, w / 2 - 0.1, 0.5, H - 0.1, 0.006, 60)
        for (const x of [-3.6, 0, 3.6]) win(k, x, 1.05, 1.1, 1.25, { ...white, arch: 1 })
        backDoor(k, 1.8, 1, 2, C.teal, C.tealI)
        for (const x of [-1.7, 1.7])
          k.box(x, 3.32, 0.55, 0.14, 0.14, 0.5, { c: '#8a97a3', ink: '#2b3640' })
        board(k, 0, 3.22, 0.8, 4.4, 0.8, 'Warehouse Floor', { c: PORT.cream })
      })
    })
    // the back slope, in plain tiles
    const back = Math.hypot(RISE, d - RIDGE + OVER)
    k.push()
      .move(0, H + RISE + 0.06, -RIDGE)
      .ry(Math.PI)
      .rx(Math.atan2(RISE, d - RIDGE + OVER))
    k.box(0, -0.2, back / 2, w + 1.1, 0.2, back, { c: C.tealD, ink: C.tealI })
    for (let i = 1; i < 8; i++) {
      const z = (back * i) / 8
      k.seg([-w / 2 - 0.5, 0.012, z], [w / 2 + 0.5, 0.012, z], C.tealI, 0.45)
    }
    k.pop()
    // the front slope: x along it, z down it
    const L = Math.hypot(RISE, RIDGE + OVER) + 0.1
    k.push()
      .move(0, H + RISE + 0.06, -RIDGE)
      .rx(Math.atan2(RISE, RIDGE + OVER))
    k.box(0, -0.22, L / 2, w + 1.1, 0.22, L, { c: '#8f5a3a', ink: C.brickI })
    const [X0, Z0] = [-(w + 0.86) / 2, 0.11],
      [tw, th] = [(w + 0.86) / 23, (L - 0.22) / 14]
    for (let i = 0; i < 23; i++)
      for (let j = 0; j < 14; j++) {
        const c = SLOPES[i < 20 ? (j < 10 ? 'teal' : 'coral') : j < 10 ? 'yellow' : 'cream'],
          [x, z] = [X0 + i * tw, Z0 + j * th]
        k.floor(
          [
            [x + 0.022, z + 0.022],
            [x + tw - 0.022, z + 0.022],
            [x + tw - 0.022, z + th - 0.022],
            [x + 0.022, z + th - 0.022],
          ],
          0.008,
          c[(i + j) % 2],
        )
      }
    k.seg([X0 + 20 * tw, 0.03, Z0], [X0 + 20 * tw, 0.03, Z0 + 14 * th], '#4a2318', 0.95)
    k.seg([X0, 0.03, Z0 + 10 * th], [X0 + 23 * tw, 0.03, Z0 + 10 * th], '#4a2318', 0.95)
    k.seg([X0 + 10 * tw, 0.02, Z0], [X0 + 10 * tw, 0.02, Z0 + 14 * th], '#1f6f68', 0.6)
    k.pop()
    k.box(0, H + RISE - 0.05, -RIDGE, w + 1.2, 0.2, 0.34, { c: '#fdf0d0', ink: C.stoneL })

    // the big door, always open, and the new floor inside. Its sill is level with the quay
    const door = arch(3, 2.68, 14)
    k.slab(arch(3.5, 2.95, 14), -0.02, 0.1, { c: PORT.stone, ink: C.stoneL })
    k.face(door, 0.105, '#6b3a2a')
    k.face(
      [
        [-1.5, 0],
        [1.5, 0],
        [1.05, 0.85],
        [-1.05, 0.85],
      ],
      0.11,
      '#fbe3b0',
    )
    for (let i = 1; i < 6; i++)
      k.seg([-1.5 + i * 0.5, 0, 0.115], [-1.05 + i * 0.35, 0.85, 0.115], '#c98546', 0.4)
    for (const y of [0.2, 0.42, 0.64])
      k.seg([-1.5 + y * 0.53, y, 0.115], [1.5 - y * 0.53, y, 0.115], '#c98546', 0.4)
    k.path(
      door.map((p) => [...p, 0.12]),
      C.stoneL,
      0.8,
      true,
    )
    k.plate(rrect(4, 1.1, 0.12, 3, 0, 0.5), 0, 0.02, { c: PORT.stone, ink: C.stoneL, edge: 0 })
    awning(k, 0, 3.18, 4.4, 0.95, 0.4, [PORT.teal, PORT.cream], { ink: PORT.tealI })
    // the sign, on two brackets in front of the eaves and clear of the roof
    for (const x of [-2, 2]) k.box(x, 3.62, 0.6, 0.14, 0.14, 0.5, { c: '#8a97a3', ink: '#2b3640' })
    board(k, 0, 3.5, 0.86, 5.4, 0.92, 'Warehouse Floor', { c: PORT.cream })
    win(k, -3.7, 1, 1.15, 1.35, { ...white, arch: 1 })
    win(k, 3.75, 1, 1.15, 1.35, { ...white, arch: 1 })

    // what floors are made of: slabs of a hundred, strips of ten, single tiles
    k.push().move(-2.9, 0, 1)
    for (let i = 0; i < 4; i++)
      k.box((i % 2) * 0.04, 0.1 + i * 0.13, 0, 1.25, 0.12, 1.25, {
        ...{ c: ['#45b3a8', '#5fc2b7'][i % 2], ink: PORT.tealI },
      })
    k.box(0, 0, 0, 1.3, 0.1, 1.3, { c: '#a5743f', ink: C.woodI })
    for (let i = 1; i < 10; i++) {
      const x = -0.585 + i * 0.125,
        z = -0.625 + i * 0.125
      k.seg([x, 0.622, -0.62], [x, 0.622, 0.62], '#1f6f68', 0.3)
      k.seg([-0.58, 0.622, z], [0.66, 0.622, z], '#1f6f68', 0.3)
    }
    k.pop()
    k.push().move(2.75, 0, 0.9)
    for (let i = 0; i < 12; i++) {
      const up = i > 6
      k.box(up ? -0.34 + (i - 7) * 0.15 : -0.42 + i * 0.15, up ? 0.14 : 0, 0, 0.13, 0.14, 1.25, {
        ...{ c: up ? '#f6bb35' : PORT.yellow, ink: C.yellowI, w: 0.7 },
      })
    }
    k.pop()
    k.push().move(4.1, 0, 0.85)
    k.box(0, 0, 0, 0.7, 0.34, 0.7, { c: C.wood, ink: C.woodI, tc: C.woodD })
    for (let i = 0; i < 9; i++)
      k.box(
        -0.2 + (i % 3) * 0.2,
        0.3 + (i % 2) * 0.05,
        -0.2 + Math.floor(i / 3) * 0.2,
        0.15,
        0.12,
        0.15,
        {
          ...{ c: ['#ee8a63', '#fff3d9'][i % 2], ink: C.brickI, w: 0.6 },
        },
      )
    k.pop()
  })
  aboard(k, 12.4, -9.8, -Math.PI / 2 - 0.25, (c, w, h) => {
    c.fillStyle = '#fffaf0'
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.font = `700 ${h * 0.33}px Kalam, "Comic Sans MS", cursive`
    for (const [t, y] of [
      ['23', 0.2],
      ['×', 0.5],
      ['14', 0.8],
    ])
      c.fillText(t, w / 2, h * y)
  })

  solid(f, -w / 2 - 0.12, w / 2 + 0.12, -d - 0.12, 0.12)
  solid(f, -3.56, -2.24, 0.34, 1.66)
  solid(f, 2.2, 3.3, 0.26, 1.54)
  solid(f, 3.74, 4.46, 0.49, 1.21)
  vol(f, -w / 2, w / 2, -d, 0, 0, H + 0.2)
  vol(f, -w / 2 - 0.5, w / 2 + 0.5, -d - 0.4, 0.4, H, H + 1.1)
  vol(f, -w / 2 - 0.5, w / 2 + 0.5, -d + 0.6, -1.4, H + 1.1, H + 2.2)
  vol(f, -w / 2 - 0.5, w / 2 + 0.5, -RIDGE - 1, -RIDGE + 1.4, H + 2.2, H + RISE)
  stall('warehouse', 'Warehouse Floor', f, [0, 0.12], [0, 2.1], [-w / 2, w / 2, -d, 0.2, H], {
    // the roof, in three steps, and the sign
    over: [
      [-5.8, 5.8, -d - 0.3, 0.4, H + 1.1, H],
      [-5.8, 5.8, -d + 0.7, -1.4, H + 2.2, H + 1.1],
      [-5.8, 5.8, -RIDGE - 1, -RIDGE + 1.3, H + RISE, H + 2.2],
      [-2.7, 2.7, 0.4, 1, 4, 3],
    ],
    ...{ dw: 3, dh: 2.68 },
  })
  // always open: there is no leaf to swing
  out.doors.warehouse = { g: new THREE.Group(), yaw: 0, a: 0, to: 0 }
  out.keepers.warehouse = f.w(-1.55, 1.75)
  out.serve.warehouse = f.w(-1.75, 3.3)
}
