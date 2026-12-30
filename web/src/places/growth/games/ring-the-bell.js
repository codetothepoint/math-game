import { height, NEW, read, rings } from '../../../town-games/ring-the-bell/bell.ts'
import { C } from '../../world-09/look.js'
import { BAY } from '../shops.js'
// The bounce test in the Timber Lab's open bay (../shops.js): a stretch of gym floor, a post with a scale on it, an arm on that post
// with a tennis ball in it, and a bell (specs/games/w09-growth.md GG-201, GG-202).
const { f: F } = BAY,
  /** Where the ball comes down, along the floor and across it, in the shop's own places. */
  LINE = -0.3,
  POST = BAY.x0 + 0.56,
  /** Where the bounces are, clear of the post. */
  MIDDLE = (POST + BAY.x1) / 2 + 0.15,
  /** Where the ball is dropped, and where each bounce comes down again: a little less far each time. */
  FALL = POST + 0.24,
  DOWN = [0.08, 0.74, 1.18, 1.48, 1.68].map((u) => FALL + u),
  [X, Z] = F.w(MIDDLE, LINE)
/** A meter is 0.8 here: a unit is a little more than a meter. */
export const CM = 0.008
const BALL = 0.13, // across
  TOP = BAY.floor,
  turn = { ry: F.a }
export const at = { x: X, z: Z },
  /** To the left of it, so that from the usual view AST-3R hides neither the post nor the bell. */
  stand = F.w(MIDDLE - 0.85, LINE + 1.95)
/** The front of the floor, as far as the shop's wall. The back of the bay is the shop's own. */
const [U0, U1, V0, V1] = [BAY.x0, BAY.x1 - 0.06, BAY.z0 + 0.62, BAY.z1],
  [SX, SZ] = F.w((U0 + U1) / 2, (V0 + V1) / 2)
export const solids = [{ x: SX, z: SZ, a: F.a, w: (U1 - U0) / 2, d: (V1 - V0) / 2 }]
/** As high as the ball waits. */
export const box = { x: SX, z: SZ, a: F.a, w: (U1 - U0) / 2, d: 0.5, h: 0.8 }

export function still(k) {
  const post = { c: '#fffdf6', ink: C.stoneI, w: 0.8 }
  k.push()
    .move(0, F.y - at.y, 0)
    .ry(F.a)
    .move(POST - MIDDLE, 0, 0)
  // the post, two meters of it, on a steel foot
  k.box(0, TOP, -0.02, 0.34, 0.035, 0.3, { c: C.steel, ink: C.steelI, w: 0.7 })
  k.box(0, TOP + 0.03, -0.02, 0.22, 200 * CM + BALL + 0.05, 0.08, post)
  // red and white by turns, ten centimeters each. Nothing is where the top of a ball is that lies on the floor
  for (let cm = 0; cm < 200; cm += 20) {
    const y = TOP + BALL + cm * CM,
      band = [
        [-0.1, y],
        [0.1, y],
        [0.1, y + 10 * CM],
        [-0.1, y + 10 * CM],
      ]
    k.face(band, 0.025, '#e2603f')
    k.push().move(0, 0, -0.04).ry(Math.PI).face(band, 0.025, '#e2603f').pop()
  }
  k.pop()
}
/** The bell's own stand: up from the floor behind it, and over it. */
function gallows(k) {
  const steel = { c: C.steel, ink: C.steelI, w: 0.7 }
  k.rod([0, -0.05, -0.2], [0, 0.3, -0.2], 0.02, 7, steel)
  k.rod([0, 0.3, -0.2], [0, 0.3, 0], 0.016, 7, steel)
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
const ball = (k) => {
  const r = BALL / 2
  k.ball(0, 0, 0, r, { c: '#ecff70', ink: '#5b6b1c', n: 12, m: 8, w: 0.8 })
  // its seam. The ball is paler than up close, for the shade under the roof
  k.path(
    Array.from({ length: 9 }, (_, i) => {
      const a = (i / 8 - 0.5) * 2.4
      return [
        -r * 0.35 + Math.cos(a) * r * 0.2,
        Math.sin(a) * r * 0.9,
        r * 0.95 - Math.abs(a) * r * 0.36,
      ]
    }),
    '#ffffff',
    0.7,
  )
}
/** The arm that slides up and down the post: a collar round it, and a clip over the ball. */
const arm = (k) => {
  const gold = { c: C.gold, ink: C.goldI, w: 0.6 }
  k.box(-0.24, -0.05, -0.02, 0.26, 0.1, 0.13, gold)
  k.rod([-0.12, 0.02, 0], [-0.02, BALL / 2 + 0.02, 0], 0.018, 6, gold)
  k.ball(0, BALL / 2 + 0.015, 0, 0.035, { ...gold, n: 7, m: 5 })
}

export function make({ add, calm, play }) {
  const [holds, round, frame, rung, post] = [
    add(arm),
    add(ball),
    add(gallows),
    add(bell),
    add((k) =>
      k.rod([0, 0, -0.2], [0, 0.62, -0.2], 0.024, 7, { c: C.steel, ink: C.steelI, w: 0.7 }),
    ),
  ]
  for (const part of [holds, round, frame, rung, post]) part.rotation.y = turn.ry
  let b = NEW,
    t = 9,
    beat = 0,
    rang = 99
  const floor = F.y + TOP,
    /** Puts a part so far along the floor, and so high over it. */
    put = (part, x, up) => {
      const [u, v] = F.w(x, LINE)
      part.position.set(u, floor + up, v)
    },
    // seconds a fall from here takes, slower than a real one, so that it can be followed
    fall = (cm) => 0.055 * Math.sqrt(cm)
  function settle() {
    const x = (DOWN[b.bounce - 1] + DOWN[b.bounce]) / 2,
      up = b.bell * CM
    put(rung, x, up + BALL)
    put(frame, x, up + BALL - 0.09)
    put(post, x, 0)
    post.scale.y = Math.max(0.1, (up + BALL + 0.22) / 0.62)
    put(holds, FALL, b.from * CM + BALL / 2)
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
    /** All of the bay, up to its roof, is a tap on it. */
    boxes: () => [{ ...box, y: at.y, h: 2.35 }],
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
      put(round, x, cm * CM + BALL / 2)
    },
  }
}
