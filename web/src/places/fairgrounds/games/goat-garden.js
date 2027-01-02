import { lawnOf, LAWNS, NEW, read, SIZE, within } from '../../../town-games/goat-garden/garden.ts'
import { put, span } from '../../town/copies.js'
import { goatHead, goatLeg, goatTrunk, HIPS } from '../beasts.js'
import { before, LAWN_EDGE as EDGE, SPOTS } from '../land.js'
import { FAIR } from '../parts.js'
// The weeds and roses on the lawn (../sights.js), and the goat on its leash, as the player left them (specs/games/w04-fairgrounds.md FF-901, FF-907).
// The goat grazes about within its leash. It wears a harness round its middle, and nothing round its neck.
const S = SPOTS.lawn,
  FOOT = S.size,
  [W, D] = [(SIZE.w * FOOT) / 2, (SIZE.h * FOOT) / 2],
  COAT = 5,
  BIG = 0.9,
  FEW = 0.68,
  /** How high the leash is on the post, and on the harness. */
  TIED = 0.24,
  CLIP = 0.8 * BIG,
  BITS = 5,
  most = (what) => Math.max(...LAWNS.map((l) => l[what].length))
/** A corner of the lawn's squares, in the town. */
const spot = ([x, y]) => before(S, x * FOOT - W, y * FOOT - D)
const front = before(S, 0, D + EDGE)
export const at = { x: front[0], z: front[1] },
  stand = before(S, 0, D + EDGE + 0.85)
export const box = { x: S.x, z: S.z, a: S.a, w: W + EDGE, d: D + EDGE, h: 0.75 }

const LEAF = { c: '#5fae46', ink: '#24501f', w: 0.6 }
const weed = (k) => {
  for (let i = 0; i < 4; i++) {
    const a = i * 1.571 + 0.5
    k.push().ry(a).move(0, 0.01, 0).rx(0.95) // prettier-ignore
    k.cyl(0, 0, 0, 0.035, 0, 0.2, 4, { ...LEAF, rim: 0, w: 0.45 })
    k.pop()
  }
  for (const [x, y, z, r] of [
    [-0.05, 0.25, 0.02, 0.062],
    [0.07, 0.34, -0.02, 0.075],
  ]) {
    k.rod([0, 0, 0], [x, y, z], 0.014, 4, { ...LEAF, w: 0.4 })
    k.ball(x, y, z, r, { c: '#ffd23e', ink: '#7a4c05', n: 6, m: 3, w: 0.55, sy: 0.7 })
  }
}
const rose = (k) => {
  const bush = { c: '#3f8f4b', ink: '#173f1f', n: 7, m: 4, w: 0.65 },
    bloom = { ink: '#6b1230', n: 6, m: 3, w: 0.5 }
  k.ball(0, 0.13, 0, 0.17, { ...bush, sx: 1.25, sy: 0.85 })
  k.ball(-0.11, 0.2, 0.09, 0.07, { ...bloom, c: '#f4739b' })
  k.ball(0.11, 0.17, 0.12, 0.065, { ...bloom, c: '#f79ab6' })
  k.ball(0.03, 0.29, 0.02, 0.078, { ...bloom, c: '#ee5585' })
  k.ball(-0.06, 0.21, -0.12, 0.065, { ...bloom, c: '#f79ab6' })
}
/** Its top is round, as it is up close. */
const post = (k) => {
  const wood = { ink: '#4a2510', w: 0.6 }
  k.cyl(0, 0, 0, 0.065, 0.065, 0.32, 8, { ...wood, c: '#c98a4a', rim: 0 })
  k.ball(0, 0.32, 0, 0.068, { ...wood, c: '#e2b074', n: 8, m: 4 })
}
/** Two bands of red webbing round its body, one behind its front legs and one before its chest, with a brass ring on its back. */
const harness = (k) => {
  const red = { c: FAIR.red, ink: FAIR.redI, w: 0.55, n: 12, m: 3 }
  for (const [z, r] of [
    [0.13, 0.232],
    [0.02, 0.24],
  ])
    k.push().move(0, 0.56, z).rx(Math.PI / 2).cyl(0, -0.03, 0, r, r, 0.06, 12, { ...red, rim: 0 }).pop() // prettier-ignore
  for (const s of [-1, 1]) k.rod([s * 0.225, 0.58, 0.02], [s * 0.15, 0.56, 0.37], 0.028, 5, red)
  k.rod([-0.15, 0.56, 0.37], [0.15, 0.56, 0.37], 0.03, 5, red)
  k.ball(0, 0.805, 0.07, 0.035, { c: FAIR.brass, ink: FAIR.brassI, n: 6, m: 4, w: 0.45 })
}

export function make({ add, many, calm, play }) {
  const body = add((k) => {
      goatTrunk(k, COAT, FEW)
      harness(k)
    }),
    legs = HIPS.map(([u, v]) => {
      const leg = add((k) => goatLeg(k, COAT))
      leg.position.set(u, 0.46, v)
      body.add(leg)
      return leg
    }),
    head = add((k) => goatHead(k, COAT, 1, FEW)),
    stake = add(post),
    weeds = many(weed, most('weeds')),
    roses = many(rose, most('roses')),
    leash = many((k) => k.cyl(0, 0, 0, 0.022, 0.022, 1, 5, { c: '#5aa7e6', ink: '#1d4a73', w: 0.45, rim: 0 }), BITS) // prettier-ignore
  head.position.set(0, 0.66, 0.34)
  body.add(head)
  body.scale.setScalar(BIG)
  let now = NEW,
    me = { p: [0, 0], a: 0 }, // where it is on the lawn, in feet, and the way it looks
    to = null,
    rest = 2,
    step = 0,
    looks = 9,
    lifted = 0
  const grown = () => {
    const { weeds: w, roses: r } = lawnOf(now)
    return [...(now.fed ? [] : w), ...r]
  }
  /** How near a walk from a to b comes to anything that grows, or to the post. */
  const room = (a, b) =>
    Math.min(
      ...[...grown(), now.post].map(([x, y]) => {
        const [u, v] = [b[0] - a[0], b[1] - a[1]],
          t = Math.max(0, Math.min(1, ((x - a[0]) * u + (y - a[1]) * v) / (u * u + v * v || 1)))
        return Math.hypot(a[0] + u * t - x, a[1] + v * t - y)
      }),
    )
  /** The places it can be: on the lawn, a little in from its border, within its leash, and clear of what grows. */
  const places = () => {
    const all = []
    for (let x = 1; x < SIZE.w; x += 0.5)
      for (let y = 1; y < SIZE.h; y += 0.5) {
        const p = [x, y]
        if (within(p, now.post, now.leash)) all.push([p, room(p, p)])
      }
    return all.sort((a, b) => b[1] - a[1])
  }
  const settle = () => {
    // a whole foot from everything, or as far as it can be
    const all = places()
    me.p = all[0]?.[0] ?? [Math.max(1, Math.min(SIZE.w - 1, now.post[0])), Math.max(1, Math.min(SIZE.h - 1, now.post[1]))] // prettier-ignore
    me.a = S.a + 0.9
    to = null
  }
  const draw = (t) => {
    const { weeds: w, roses: r } = lawnOf(now),
      set = (list, all, size) => {
        for (let i = 0; i < size; i++) {
          const p = all[i] && spot(all[i])
          list.put(i, p ? put(p[0], at.y + 0.015, p[1], i * 1.7, 1.15) : null)
        }
      }
    set(weeds, now.fed ? [] : w, most('weeds'))
    set(roses, r, most('roses'))
    const [px, pz] = spot(now.post),
      [x, z] = spot(me.p),
      lies = now.fed
    stake.position.set(px, at.y + 0.01, pz)
    body.position.set(x, at.y + 0.015 - (lies ? 0.3 : 0), z)
    body.rotation.y = me.a
    legs.forEach((leg, i) => {
      // it lies with its legs folded under it
      leg.rotation.x = lies ? (i < 2 ? -1.35 : 1.35) : to ? Math.sin(step + (i % 3 ? Math.PI : 0)) * 0.45 : 0 // prettier-ignore
      leg.position.y = lies ? 0.44 : 0.46
    })
    const eats = lies || to ? 0 : 1 - lifted
    head.rotation.x = 1.45 * eats + (calm ? 0 : Math.sin(t * 5.5) * 0.06 * eats) - 0.18 * lifted
    head.rotation.y = calm ? 0 : Math.sin(t * 0.7) * 0.3 * (1 - eats)
    // the leash hangs down to the grass between them, by as much as isn't needed
    const a = [px, at.y + TIED, pz],
      c = Math.cos(me.a),
      s = Math.sin(me.a),
      b = [x + s * 0.07 * BIG, at.y + CLIP - (lies ? 0.3 : 0), z + c * 0.07 * BIG],
      far = Math.hypot(b[0] - a[0], b[2] - a[2]),
      low = Math.min(0.5, Math.max(0.04, (now.leash * FOOT - far) * 0.7)),
      point = (u) => [
        a[0] + (b[0] - a[0]) * u,
        Math.max(at.y + 0.04, a[1] + (b[1] - a[1]) * u - 4 * low * u * (1 - u)),
        a[2] + (b[2] - a[2]) * u,
      ]
    for (let i = 0; i < BITS; i++) leash.put(i, span(point(i / BITS), point((i + 1) / BITS)))
  }
  return {
    show(text) {
      now = (text && read(text)) || NEW
      settle()
      draw(0)
    },
    // it looks up, and bleats
    stir() {
      looks = 0
      play('bleat')
    },
    step(t, dt) {
      looks += dt
      lifted += ((looks < 2 ? 1 : 0) - lifted) * Math.min(1, dt * 8)
      if (!calm && !now.fed) {
        if (to) {
          const [u, v] = [to[0] - me.p[0], to[1] - me.p[1]],
            far = Math.hypot(u, v),
            go = Math.min(far, dt * 1.1),
            [gx, gz] = [spot(to)[0] - spot(me.p)[0], spot(to)[1] - spot(me.p)[1]],
            way = Math.atan2(gx, gz) - me.a
          if (far < 0.02) {
            to = null
            rest = 4 + Math.random() * 6
          } else {
            me.a += Math.atan2(Math.sin(way), Math.cos(way)) * Math.min(1, dt * 5)
            me.p = [me.p[0] + (u / far) * go, me.p[1] + (v / far) * go]
            step += dt * 7
          }
        } else if (looks > 2 && (rest -= dt) < 0) {
          rest = 2
          const near = places().filter(([p, r]) => r > 0.85 && room(me.p, p) > 0.8 && Math.hypot(p[0] - me.p[0], p[1] - me.p[1]) < 3) // prettier-ignore
          to = near[Math.floor(Math.random() * near.length)]?.[0] ?? null
        }
      }
      draw(t)
    },
  }
}
