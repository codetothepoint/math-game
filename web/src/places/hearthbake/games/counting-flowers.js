import * as THREE from 'three'
import { FLOWERS, read, tap, write } from '../../../town-games/counting-flowers/flowers.ts'
// The five counting flowers on the green (HG-501 to HG-504), from small to tall, in a row across the town's first view.
export { read }
export const at = { x: 0.8, z: 10.9 }
const TURN = Math.PI / 4,
  APART = 0.54,
  OPEN = 0.7,
  SNEEZE = 0.5, // breathing in, before it
  FLY = 1.7,
  LOOKS = [
    { tall: 0.55, r: 0.28, wide: 0.15, c: '#8a63d2', ink: '#3f2476', eye: '#ffd45e' },
    { tall: 0.68, r: 0.27, wide: 0.135, c: '#ffd83d', ink: '#8a5a14', eye: '#e8a81c' },
    { tall: 0.82, r: 0.29, wide: 0.095, c: '#5b8df0', ink: '#1f3b86', eye: '#fff6d8' },
    { tall: 0.98, r: 0.3, wide: 0.064, c: '#ffb52e', ink: '#8a4a0c', eye: '#c9761a' },
    { tall: 1.16, r: 0.36, wide: 0.046, c: '#e58ad8', ink: '#7a2f72', eye: '#ffd45e' },
  ],
  x = (i) => (i - 2) * APART

export const solids = [{ x: at.x, z: at.z, a: TURN, w: 2 * APART + 0.12, d: 0.12 }]
export const box = { x: at.x, z: at.z, a: TURN, w: 2 * APART + 0.34, d: 0.36, h: 1.5 }

export function still(k) {
  k.push().ry(TURN)
  // a low bed of earth
  k.plate(
    Array.from({ length: 20 }, (_, i) => {
      const a = (i / 20) * 2 * Math.PI
      return [Math.cos(a) * (2 * APART + 0.3), Math.sin(a) * 0.24]
    }),
    0,
    0.05,
    { c: '#9a6238', tc: '#b57a48', ink: '#4f2b12' },
  )
  LOOKS.forEach(({ tall }, i) => {
    const green = { c: '#4c9a4a', ink: '#1f4d24', w: 0.7 }
    k.push().move(x(i), 0, 0)
    k.cyl(0, 0.04, 0, 0.024, 0.02, tall - 0.04, 6, green)
    for (const s of [-1, 1]) {
      k.push()
        .move(0, 0.08 + (s + 1) * 0.05, 0)
        .ry(i * 1.3 + (s * Math.PI) / 2)
        .rx(-0.6)
      k.solid(
        [
          [0, 0, 0],
          [0.05, 0.01, tall * 0.16],
          [0, 0.012, tall * 0.42],
          [-0.05, 0.01, tall * 0.16],
          [0, -0.012, tall * 0.18],
        ],
        [
          [0, 3, 2, 1],
          [0, 1, 4],
          [1, 2, 4],
          [2, 3, 4],
          [3, 0, 4],
        ],
        green,
      )
      k.pop()
    }
    // the cup each flower sits in
    k.cyl(0, tall - 0.05, 0, 0.022, 0.05, 0.07, 8, green)
    k.pop()
  })
  k.pop()
}

function head(k, { r, wide, c, ink, eye }, petals) {
  for (let i = 0; i < petals; i++) {
    k.push().ry((i / petals) * 2 * Math.PI)
    // every other one lies a little lower, so each can be told from its neighbours
    const y = i % 2 && i !== petals - 1 ? -0.012 : 0,
      shape = [
        [0.012, 0, 0.03],
        [wide, r * 0.16, r * 0.66],
        [wide * 0.62, r * 0.17, r * 0.92],
        [0, r * 0.18, r],
        [-wide * 0.62, r * 0.17, r * 0.92],
        [-wide, r * 0.16, r * 0.66],
        [-0.012, 0, 0.03],
      ].map((p) => [p[0], p[1] + y, p[2]]),
      face = shape.map((_, j) => j)
    k.solid(shape, [face.slice().reverse()], { c, flat: 1 })
    k.solid(shape, [face], { c, flat: 1 })
    k.path(shape, ink, 0.45)
    k.pop()
  }
  k.ball(0, 0.012, 0, 0.05 + r * 0.12, { c: eye, ink, n: 9, m: 5, sy: 0.6, w: 0.5 })
}

export function make({ add, many, calm, play, keep, player }) {
  const heads = LOOKS.map((look, i) => add((k) => head(k, look, FLOWERS[i].petals))),
    whose = FLOWERS.flatMap((f, i) => Array(f.petals).fill(i)), // which flower each loose petal is from
    loose = many((k, n) => {
      const leaf = [
        [0, 0, -1],
        [0.4, 0, 0.1],
        [0.25, 0, 0.8],
        [-0.25, 0, 0.8],
        [-0.4, 0, 0.1],
      ]
      k.solid(
        leaf,
        [
          [0, 1, 2, 3, 4],
          [4, 3, 2, 1, 0],
        ],
        { c: LOOKS[whose[n]].c, flat: 1 },
      )
    }, whose.length),
    [m, pos, size, turn, spin] = [
      new THREE.Matrix4(),
      new THREE.Vector3(),
      new THREE.Vector3(),
      new THREE.Quaternion(),
      new THREE.Euler(),
    ],
    [c, s] = [Math.cos(TURN), Math.sin(TURN)],
    age = LOOKS.map(() => 9) // seconds since each opened
  let open = 0,
    was = 0, // how many were open when they sneezed
    sneeze = 99,
    sway = 9,
    who = 0,
    drawn = false
  heads.forEach((g, i) => {
    g.position.set(at.x + x(i) * c, at.y + LOOKS[i].tall, at.z - x(i) * s)
    g.rotation.y = i * 0.7
  })
  function petals(t) {
    let n = 0
    LOOKS.forEach(({ tall, r, wide }, i) => {
      for (let j = 0; j < FLOWERS[i].petals; j++, n++) {
        const v = (t - (n % 7) * 0.05) / FLY,
          gone = v <= 0 || v >= 1 || i >= was || calm
        const a = (j / FLOWERS[i].petals) * 2 * Math.PI,
          far = 0.5 + ((n * 37) % 11) * 0.11,
          e = 1 - (1 - v) ** 2
        pos.set(
          at.x + x(i) * c + Math.sin(a) * r + (Math.sin(a) * 0.5 + s) * far * e * 1.3,
          at.y +
            tall +
            0.45 * Math.sin(Math.PI * Math.min(1, v * 1.3)) -
            tall * v * v +
            Math.sin(v * 13 + n) * 0.05,
          at.z - x(i) * s + Math.cos(a) * r + (Math.cos(a) * 0.5 + c) * far * e * 1.3,
        )
        turn.setFromEuler(spin.set(v * 7 + n, a, Math.sin(v * 9 + n)))
        const k = Math.min(1, (1 - v) * 4)
        size.set(wide * 1.7 * k, k, r * 0.5 * k)
        loose.put(n, gone ? null : m.compose(pos, turn, size))
      }
    })
  }
  return {
    show(text) {
      open = (text && read(text)) || 0
      age.fill(9)
      sneeze = 99
      drawn = false
    },
    touch() {
      drawn = false
      const next = tap(open)
      keep(write(next))
      if (!next) {
        was = open
        open = 0
        sneeze = 0
        play('sneeze')
        player('glad', 2)
        return 'The row sneezes. The petals blow away, and the buds close.'
      }
      // a tap never waits for the one before: the next opens while the last still does
      if (sneeze < SNEEZE) sneeze = SNEEZE
      age[open] = 0
      open = next
      play('bloom', next - 1)
      const last = next === FLOWERS.length
      if (last) play('star')
      player(last ? 'curious' : 'glad', last ? 2.6 : 1, last)
      const f = FLOWERS[next - 1]
      return `${f.name} opens: ${String(f.petals)} petals.`
    },
    stir() {
      sway = 0
      who = Math.floor(Math.random() * LOOKS.length)
    },
    step(now, dt) {
      if (drawn && sway > 1) return
      sneeze += dt
      sway += dt
      const shut = sneeze >= SNEEZE
      let moving = sneeze < SNEEZE + FLY + 0.6
      heads.forEach((g, i) => {
        age[i] += dt
        const v = calm ? 1 : Math.min(1, age[i] / OPEN),
          up = i < open || (!shut && i < was)
        // it springs open a little too far and settles
        let o = up ? (i < open ? 1 - Math.cos(v * 7.5) * Math.exp(-v * 5) * (1 - v) : 1) : 0
        if (!up && !calm && sneeze < SNEEZE + 0.25) o = 1 - (sneeze - SNEEZE) / 0.25
        if (!up && i >= was) o = 0
        if (v < 1) moving = true
        const small = 0.3
        g.scale.set(small + (1 - small) * o, 1.9 - 0.9 * o, small + (1 - small) * o)
        const back = !calm && sneeze < SNEEZE ? -0.5 * (sneeze / SNEEZE) : 0,
          out =
            !calm && shut && sneeze < SNEEZE + 0.5
              ? 0.7 * Math.cos((sneeze - SNEEZE) * 9) * (1 - (sneeze - SNEEZE) * 2)
              : 0
        const lean =
          back +
          out +
          (sway < 1 && i === who && !calm ? Math.sin(sway * 16) * 0.22 * (1 - sway) : 0)
        g.rotation.set(lean * c, i * 0.7, -lean * s)
      })
      petals(sneeze - SNEEZE)
      drawn = !moving
    },
  }
}
