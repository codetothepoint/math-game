import { height, NEW, read, rings } from '../../../town-games/ring-the-bell/bell.ts'
import { C } from '../../world-09/look.js'
// Where the Timber Lab tries how springy its wood is: a thick plank, a tall ruler, a ball and a bell (specs/games/w09-growth.md
// GG-201, GG-202). A centimeter of the game is a centimeter of the town.
export const at = { x: -21.15, z: -6.75 },
  stand = [-21.15, -5.05]
const [W, D, TOP] = [2.7, 0.62, 0.34],
  /** Where the ball is dropped, and where each bounce comes down again: a little less far each time. */
  FALL = -1.02,
  DOWN = [-0.88, 0, 0.62, 1.05, 1.28],
  CM = 0.01,
  BALL = 0.14 // across
export const solids = [{ x: at.x, z: at.z, a: 0, w: W / 2, d: D / 2 }]
export const box = { x: at.x, z: at.z, a: 0, w: W / 2, d: D / 2, h: 2.5 }

export function still(k) {
  const wood = { c: C.wood, ink: C.woodI }
  // two trestles and the plank
  for (const u of [-1, 1]) k.box(u, 0, 0, 0.2, TOP - 0.12, D - 0.1, { ...wood, c: C.wood2 })
  k.box(0, TOP - 0.12, 0, W, 0.12, D, { ...wood, tc: '#d3ac82' })
  // the rings in its end
  for (const r of [0.02, 0.04])
    k.path(
      Array.from({ length: 9 }, (_, i) => {
        const a = (i / 8) * Math.PI * 2
        return [W / 2 + 0.004, TOP - 0.06 + Math.sin(a) * r, Math.cos(a) * r * 3]
      }),
      C.woodI,
      0.4,
    )
  // the ruler, two meters of it
  k.box(FALL - 0.2, TOP, -0.18, 0.2, 2.2, 0.06, { c: C.white, ink: C.stoneI, w: 0.8 })
  // nothing is where the top of a ball is that lies on the plank
  for (let cm = 0; cm <= 200; cm += 10) {
    const y = TOP + BALL + cm * CM
    for (const s of [-1, 1])
      k.seg(
        [FALL - 0.2 + (cm % 50 ? 0.02 : -0.08), y, -0.18 + s * 0.032],
        [FALL - 0.11, y, -0.18 + s * 0.032],
        C.stoneI,
        cm % 50 ? 0.5 : 0.9,
      )
  }
  // spare balls in a tin
  k.cyl(0.35, 0, 0.02, 0.13, 0.14, 0.18, 12, { c: C.slate, ink: C.slateI, w: 0.7 })
  for (const [u, v] of [
    [0.3, 0.05],
    [0.41, -0.02],
  ])
    k.ball(u, 0.2, v, 0.06, { c: C.clay, ink: C.clayI, n: 9, m: 6, w: 0.6 })
}
function gallows(k) {
  const post = { c: C.steel, ink: C.steelI, w: 0.7 }
  // up beside the bell and over it; the part under the plank is out of sight
  k.rod([0, -0.05, -0.2], [0, 0.3, -0.2], 0.02, 7, post)
  k.rod([0, 0.3, -0.2], [0, 0.3, 0], 0.016, 7, post)
}
const bell = (k) =>
  k.lathe(
    0,
    0,
    0,
    [
      [0.1, 0],
      [0.08, 0.03],
      [0.065, 0.11],
      [0.03, 0.16],
      [0.012, 0.2],
    ],
    12,
    { c: C.gold2, ink: C.goldI, w: 0.7 },
  )
const ball = (k) => k.ball(0, 0, 0, 0.07, { c: C.clay, ink: C.clayI, n: 12, m: 8, w: 0.8 })
const hand = (k) => {
  k.box(-0.11, -0.115, -0.1, 0.24, 0.03, 0.16, { c: C.gold, ink: C.goldI, w: 0.6 })
}

export function make({ add, calm, play }) {
  const [holds, round, frame, rung, post] = [
    add(hand),
    add(ball),
    add(gallows),
    add(bell),
    add((k) =>
      k.rod([0, 0, -0.2], [0, 0.62, -0.2], 0.024, 7, { c: C.steel, ink: C.steelI, w: 0.7 }),
    ),
  ]
  let b = NEW,
    t = 9,
    beat = 0,
    rang = 99
  const X = () => at.x + (DOWN[b.bounce - 1] + DOWN[b.bounce]) / 2,
    // seconds a fall from here takes, slower than a real one, so that it can be followed
    fall = (cm) => 0.055 * Math.sqrt(cm)
  function settle() {
    const y = at.y + TOP + b.bell * CM
    rung.position.set(X(), y + 0.14, at.z)
    frame.position.set(X(), y + 0.05, at.z)
    post.position.set(X(), at.y + TOP, at.z)
    post.scale.y = Math.max(0.1, (b.bell * CM + 0.36) / 0.62)
    holds.position.set(at.x + FALL, at.y + TOP + b.from * CM + 0.07, at.z)
  }
  /** Where the ball is, so many seconds after it was let go: down, up and down again, half as high each time. */
  function where(s) {
    let h = b.from
    if (s < fall(h)) {
      const u = s / fall(h)
      return [FALL + (DOWN[0] - FALL) * u, h * (1 - u * u)]
    }
    s -= fall(h)
    // the bounce that rings it is the last
    const last = rings(b) ? b.bounce : DOWN.length - 1
    for (let n = 1; n <= last; n++) {
      h = height(b.from, n)
      const long = 2 * fall(h),
        u = s / long
      if (u < 1) return [DOWN[n - 1] + (DOWN[n] - DOWN[n - 1]) * u, 4 * h * u * (1 - u), n, u]
      s -= long
    }
    return null
  }
  return {
    show(text) {
      b = (text && read(text)) || NEW
      t = 99
      settle()
    },
    /** It drops by itself, from wherever it was left, and rings or doesn't. */
    stir() {
      t = 0
      beat = 0
      rang = 99
    },
    step(now, dt) {
      t += dt
      const p = calm ? null : where(t)
      rang += dt
      if (p && (p[2] ?? 0) > beat) {
        beat = p[2]
        play('bounce')
      }
      if (p && rang > 9 && rings(b) && beat === b.bounce && p[3] >= 0.5) {
        rang = 0
        play('bell')
      }
      rung.rotation.z = rang < 1.2 ? Math.sin(rang * 24) * 0.3 * (1 - rang / 1.2) : 0
      const [x, cm] = p ?? [FALL, b.from]
      round.position.set(at.x + x, at.y + TOP + cm * CM + 0.07, at.z)
    },
  }
}
