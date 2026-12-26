import { rrect } from '../../../drawing/kit.js'
import { FULL, JARS, NEW, read, ROWS } from '../../../town-games/pea-drop/peas.ts'
// The peg board on its posts with the sack above and the jars below, and the hen (specs/games/w04-hearthbake.md HG-1101, HG-1103).
// It is the same from the front and from the back. The jars hold what the player left in them.
export const at = { x: -7.6, z: 22.7 },
  stand = [-6.2, 22.8]
const TURN = 1.1,
  APART = 0.135,
  JAR = { y: 0.2, h: 0.44 },
  BOARD = { y: 0.68, h: 0.66 },
  WIDE = JARS * APART + 0.1,
  HEN = { x: 0.98, z: 0.12 }

export const solids = [
  { x: at.x, z: at.z, a: TURN, w: 0.78, d: 0.24 },
  {
    x: at.x + HEN.x * Math.cos(TURN) + HEN.z * Math.sin(TURN),
    z: at.z - HEN.x * Math.sin(TURN) + HEN.z * Math.cos(TURN),
    r: 0.2,
  },
]
export const box = { x: at.x, z: at.z, a: TURN, w: 0.85, d: 0.3, h: 1.85 }

export function still(k) {
  const wood = { c: '#a5642f', ink: '#5e3112' }
  k.push().ry(TURN)
  for (const s of [-1, 1]) {
    k.box(s * (WIDE / 2 + 0.05), 0, 0, 0.08, 1.42, 0.08, wood)
    k.box(s * (WIDE / 2 + 0.05), 0, 0, 0.1, 0.06, 0.42, wood)
  }
  k.box(0, JAR.y - 0.06, 0, WIDE + 0.1, 0.06, 0.22, { c: '#c98e4e', tc: '#e3b074', ink: '#5e3112' })
  k.box(0, BOARD.y, 0, WIDE, BOARD.h, 0.06, { c: '#f7e3bd', tc: '#fff3d8', ink: '#5e3112' })
  for (let r = 0; r < ROWS; r++)
    for (let i = 0; i <= r; i++) {
      const [x, y] = [(i - r / 2) * APART, BOARD.y + BOARD.h - 0.08 - r * 0.074]
      for (const s of [-1, 1]) {
        k.push()
          .move(x, y, s * 0.03)
          .rx((s * Math.PI) / 2)
        k.cyl(0, 0, 0, 0.018, 0.018, 0.03, 7, { c: '#e2714f', ink: '#6b2a14', w: 0.35, rim: 0 })
        k.pop()
      }
    }
  for (let j = 0; j < JARS; j++)
    k.plate(
      rrect(APART - 0.022, 0.12, 0.03, 2, (j - (JARS - 1) / 2) * APART, 0),
      JAR.y,
      JAR.y + JAR.h,
      { c: '#e4f4f0', tc: '#ffffff', ink: '#3b5966', w: 0.5 },
    )
  // the sack hangs over the middle
  k.box(0, 1.4, 0, WIDE + 0.24, 0.06, 0.08, wood)
  k.lathe(
    0,
    1.38,
    0,
    [
      [0.03, -0.02],
      [0.05, 0.04],
      [0.17, 0.13],
      [0.18, 0.26],
      [0.11, 0.36],
      [0.09, 0.39],
      [0.14, 0.46],
    ],
    12,
    {
      c: '#d9b27c',
      ink: '#6b4a1c',
      bands: ['#c99c62', '#d9b27c', '#e2bf8d', '#d9b27c', '#a87a3c', '#c99c62'],
    },
  )
  k.pop()
}

function hen(k) {
  const red = { c: '#c96a3c', ink: '#5a2410', w: 0.7 }
  for (const s of [-1, 1]) {
    k.rod([0, 0.1, s * 0.04], [0, 0, s * 0.04], 0.01, 5, { c: '#e09a35', ink: '#7d4a0c', w: 0.4 })
    k.rod([0, 0.005, s * 0.04], [0.05, 0.005, s * 0.04], 0.01, 5, { c: '#e09a35', w: 0.3 })
  }
  k.soft(0, 0.18, 0, 0.14, 0.1, 0.09, 0.9, { ...red, n: 14, m: 8 })
  k.soft(-0.15, 0.27, 0, 0.05, 0.09, 0.025, 0.9, {
    c: '#a5552f',
    ink: '#5a2410',
    n: 10,
    m: 6,
    w: 0.6,
  })
  for (const s of [-1, 1])
    k.soft(-0.01, 0.19, s * 0.085, 0.08, 0.05, 0.02, 0.9, {
      c: '#a5552f',
      ink: '#5a2410',
      n: 10,
      m: 5,
      w: 0.5,
    })
}
function neck(k) {
  k.soft(0.02, 0.06, 0, 0.05, 0.09, 0.045, 0.9, {
    c: '#c96a3c',
    ink: '#5a2410',
    n: 12,
    m: 7,
    w: 0.6,
  })
  k.soft(0.02, 0.155, 0, 0.035, 0.03, 0.012, 0.8, {
    c: '#d8353f',
    ink: '#5a1014',
    n: 8,
    m: 5,
    w: 0.5,
  })
  k.soft(0.065, 0.05, 0, 0.014, 0.025, 0.014, 0.9, { c: '#d8353f', n: 7, m: 4, w: 0.4 })
  k.cyl(0, 0, 0, 0.001, 0.001, 0.001, 3, { c: '#c96a3c', flat: 1, rim: 0 })
  k.push()
    .move(0.06, 0.09, 0)
    .rz(-Math.PI / 2)
  k.cyl(0, 0, 0, 0.02, 0, 0.05, 7, { c: '#f4b63f', ink: '#7d4a0c', w: 0.4 })
  k.pop()
  for (const s of [-1, 1])
    k.ball(0.045, 0.105, s * 0.038, 0.01, { c: '#2b2230', n: 6, m: 4, flat: 1 })
}

export function make({ add, calm, play }) {
  const board = add(() => undefined),
    piles = Array.from({ length: JARS }, (_, j) =>
      add((k) =>
        k.plate(
          rrect(APART - 0.034, 0.128, 0.028, 2, (j - (JARS - 1) / 2) * APART, 0),
          0,
          JAR.h - 0.05,
          { c: '#86c84e', tc: '#a5dd6c', ink: '#3d6b1c', w: 0.5 },
        ),
      ),
    ),
    bird = add(hen),
    head = add(neck)
  board.position.set(at.x, at.y, at.z)
  board.rotation.y = TURN
  for (const g of piles) {
    g.position.y = JAR.y + 0.008
    board.add(g)
  }
  bird.position.set(HEN.x, 0, HEN.z)
  bird.rotation.y = 2.4
  head.position.set(0.1, 0.22, 0)
  bird.add(head)
  board.add(bird)
  let t = 9,
    pecks = 0
  return {
    show(text) {
      const { jars } = (text && read(text)) || NEW
      piles.forEach((g, j) => {
        g.visible = jars[j] > 0
        g.scale.y = Math.max(0.02, jars[j] / FULL)
      })
    },
    stir() {
      t = pecks = 0
      play('cluck')
    },
    step(now, dt) {
      if (calm || t > 1.6) return
      t += dt
      const down =
        Math.max(0, Math.sin((Math.min(1.6, t) - 0.3) * Math.PI * 2.3)) * (t > 0.3 ? 1 : 0)
      head.rotation.z = -down * 1.9
      if (t > 0.5 + pecks * 0.44 && pecks < 3) {
        pecks++
        play('peck')
      }
      if (t > 1.6) head.rotation.z = 0
    },
  }
}
