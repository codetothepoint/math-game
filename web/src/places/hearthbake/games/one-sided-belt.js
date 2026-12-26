import * as THREE from 'three'
import {
  chalk,
  DOTS,
  HALF,
  LAPS,
  place,
  read,
  WHEEL,
  write,
} from '../../../town-games/one-sided-belt/belt.ts'
// The mill's twisted belt over its two wheels, and the ladybug who walks it (HG-401 to HG-403).
export { read }
export const at = { x: 16, z: -10.6 }
const TURN = Math.PI / 4 + 0.13, // from the first view the ladybug shows on either side of the belt
  BIG = 1.22,
  MID = 1.12, // how high the middle between the wheels is
  WIDE = 0.105,
  THICK = 0.011,
  STEPS = 72,
  WALK = 4.6

export const solids = [{ x: at.x, z: at.z, a: TURN, w: 0.6, d: 0.4 }]
export const box = { x: at.x, z: at.z, a: TURN, w: 0.66, d: 0.5, h: 2.5 }

export function still(k) {
  const wood = { c: '#a5642f', ink: '#5e3112', w: 0.9 },
    iron = { c: '#5f7f8c', ink: '#22343c', w: 0.6 }
  k.push().ry(TURN).size(BIG)
  // the frame stands behind the belt: a post, a foot, and an arm for each axle
  k.box(0, 0, -0.24, 0.9, 0.09, 0.3, wood)
  k.box(0, 0.09, -0.27, 0.13, MID + HALF + 0.02, 0.11, wood)
  k.push().move(0, MID, 0)
  for (const y of [-HALF, HALF]) {
    k.push().move(0, y, 0)
    k.rod([0, 0, -0.26], [0, 0, WIDE + 0.05], 0.035, 7, iron)
    // two rims to a wheel, with room between them for a ladybug
    for (const z of [-WIDE + 0.014, WIDE - 0.014]) {
      const rim = Array.from({ length: 13 }, (_, i) => {
        const a = (i / 12) * 2 * Math.PI
        return [Math.cos(a) * (WHEEL - 0.03), Math.sin(a) * (WHEEL - 0.03), z]
      })
      k.tube(rim, 0.018, 4, { ...iron, c: '#e0564a', ink: '#6b1a14', w: 0.5 })
      for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI) / 4 + 0.3,
          [p, q] = [Math.cos(a) * (WHEEL - 0.04), Math.sin(a) * (WHEEL - 0.04)]
        k.rod([-p, -q, z], [p, q, z], 0.011, 4, { ...iron, c: '#e0564a', ink: '#6b1a14', w: 0.4 })
      }
    }
    k.pop()
  }
  // the belt, its ends joined after the half twist: corner 0 of the last ring goes on to corner 2 of the first
  const pts = [],
    faces = []
  for (let i = 0; i < STEPS; i++) {
    const { at: p, out, side } = place(i / STEPS)
    for (const [w, h] of [
      [1, 1],
      [-1, 1],
      [-1, -1],
      [1, -1],
    ])
      pts.push(p.map((v, j) => v + side[j] * w * WIDE + out[j] * h * THICK))
    for (let j = 0; j < 4; j++) {
      const end = i === STEPS - 1,
        n = end ? 0 : (i + 1) * 4,
        o = end ? 2 : 0
      faces.push([i * 4 + j, i * 4 + ((j + 1) % 4), n + ((j + 1 + o) % 4), n + ((j + o) % 4)])
    }
  }
  k.solid(pts, faces, { c: '#dca566', ink: '#5e3112', w: 0.8 })
  k.pop()
  k.pop()
}

function ladybug(k) {
  const red = { c: '#e8402f', ink: '#5a120c', w: 0.6 }
  // flat underneath, so that nothing of it shows on the belt's other side
  k.push().size(0.95, 1, 1.12)
  k.lathe(
    0,
    0.004,
    0,
    [
      [0.084, 0],
      [0.08, 0.034],
      [0.062, 0.064],
      [0.034, 0.081],
      [0.004, 0.086],
    ],
    14,
    red,
  )
  k.pop()
  k.ball(0, 0.047, 0.088, 0.042, { c: '#2b2230', ink: '#120c14', n: 9, m: 5, w: 0.5 })
  for (const s of [-1, 1]) {
    k.ball(s * 0.022, 0.056, 0.11, 0.014, { c: '#ffffff', flat: 1, n: 6, m: 4 })
    k.seg([s * 0.015, 0.07, 0.11], [s * 0.045, 0.115, 0.15], '#120c14', 0.45)
    for (const [x, z] of [
      [0.036, 0.03],
      [0.044, -0.03],
      [0.018, -0.062],
    ])
      k.ball(s * x, 0.08 - x * 0.2 - Math.abs(z) * 0.3, z, 0.016, {
        c: '#2b2230',
        flat: 1,
        n: 6,
        m: 4,
      })
    for (const z of [-0.04, 0.005, 0.05])
      k.seg([s * 0.06, 0.02, z], [s * 0.105, 0.006, z * 1.25], '#120c14', 0.5)
  }
  k.path(
    [
      [0, 0.1, 0.04],
      [0, 0.106, -0.01],
      [0, 0.08, -0.07],
    ],
    '#5a120c',
    0.5,
  )
}

export function make({ add, many, calm, play, keep, player }) {
  const bug = add(ladybug),
    dots = many((k) => {
      const s = 0.017
      k.floor(
        [
          [-s, -s],
          [s, -s],
          [s, s],
          [-s, s],
        ],
        THICK + 0.004,
        '#fffdf6',
      )
    }, 2 * DOTS),
    [m, X, Y, Z] = [
      new THREE.Matrix4(),
      new THREE.Vector3(),
      new THREE.Vector3(),
      new THREE.Vector3(),
    ],
    home = new THREE.Matrix4()
  bug.matrixAutoUpdate = false
  home
    .makeRotationY(TURN)
    .scale(X.setScalar(BIG))
    .setPosition(at.x, at.y + MID * BIG, at.z)
  const where = Array.from({ length: 2 * DOTS }, (_, i) => {
    const { at: p, on, out, side } = place((i + 0.5) / DOTS)
    m.makeBasis(X.set(...side), Y.set(...out), Z.set(...on)).setPosition(...p)
    return home.clone().multiply(m)
  })
  let lap = 0, // laps finished, of the four
    t = 1, // how much of the last one is behind it
    wings = 9,
    step = 0,
    drawn = false
  /** The line has met itself. */
  const met = () => lap === 2 && play('star')
  function draw(now) {
    const from = t < 1 ? (lap + LAPS - 1) % LAPS : lap,
      u = t < 1 ? t : 0,
      { at: p, on, out, side } = place((from % 2) + u),
      [a, b] = chalk(from, u),
      wave = calm || (t >= 1 && wings > 0.6) ? 0 : Math.sin(now * (t < 1 ? 26 : 40)) * 0.12
    // a dot of chalk for every step of both laps
    for (let i = 0; i < 2 * DOTS; i++) dots.put(i, i >= a && i < b ? where[i] : null)
    X.set(...side)
    Y.set(...out)
    Z.set(...on)
    X.addScaledVector(Z, wave)
    X.normalize()
    Z.crossVectors(X, Y)
    m.makeBasis(X, Y, Z).setPosition(...p.map((v, j) => v + out[j] * (THICK + 0.008)))
    bug.matrix.copy(home).multiply(m)
    bug.matrixWorldNeedsUpdate = true
  }
  return {
    show(text) {
      lap = (text && read(text)) || 0
      t = 1
      drawn = false
    },
    touch() {
      drawn = false
      if (t < 1) {
        t = 1 // hurried to its end (TG-26)
        met()
        return ''
      }
      lap = (lap + 1) % LAPS
      keep(write(lap))
      t = calm ? 1 : 0
      step = 0
      play('patter')
      if (calm) met()
      player('curious', 2)
      return [
        'The ladybug walks one lap and wipes the last of its line. It is back on the side it started on.',
        'The ladybug walks one lap along the middle of the belt, leaving a line of chalk. It ends where it started, on the other side.',
        'The ladybug walks one more lap. It is back where it began, and its line has met itself.',
        'The ladybug walks one lap and wipes its line as it goes. It is on the other side again.',
      ][lap]
    },
    stir() {
      wings = 0
      drawn = false
    },
    step(now, dt) {
      wings += dt
      if (drawn && wings > 0.7) return
      if (t < 1) {
        t = Math.min(1, t + dt / WALK)
        if ((step += dt) > 0.55 && t < 0.92) {
          step = 0
          play('patter')
        }
        if (t >= 1) met()
      }
      draw(now)
      drawn = t >= 1
    },
  }
}
