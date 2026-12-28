import { COCOON, FULL, MEALS, MOST, read, rings, SPOTS as DOTS, tap, write } from '../../../town-games/cabbage-caterpillar/caterpillar.ts' // prettier-ignore
import { C } from '../../town/parts.js'
import { clamp, ease, put } from '../../town/copies.js'
import { SPOTS } from '../land.js'
// The caterpillar on Janaki's cabbages (specs/games/w04-cogsworth.md CG-601 to CG-603). It eats its way along the row from the first of them.
export { read }
const ROW = SPOTS.cabbages,
  X0 = ROW.x - ((ROW.n - 1) / 2) * ROW.step,
  APART = 0.2, // from one ring to the next
  BITE = 0.5, // how far on it is for every leaf
  CHEW = 0.42, // seconds for one
  SPIN = 1.5,
  FLIGHT = 7
export const at = { x: X0 + 2.2, z: ROW.z }
/** How far along the row its head is, with so many leaves eaten. */
const headAt = (leaves) => 0.12 + leaves * BITE
/** On top of the cabbages, up one and down to the next. */
const onRow = (d) => {
  const a = (d / ROW.step) * 2 * Math.PI
  return [X0 + d, 0.5 + Math.cos(a) * 0.045, ROW.z + Math.sin(a * 0.5) * 0.11]
}

function ring(k, i) {
  k.ball(0, 0.12, 0, 0.135, {
    c: i % 2 ? '#ffd84a' : '#58c24a',
    ink: '#1f4a26',
    n: 10,
    m: 7,
    w: 0.85,
  })
  for (const s of [-1, 1]) k.ball(s * 0.075, 0.015, 0, 0.034, { c: '#d9452f', ink: '#561409', n: 5, m: 3, w: 0.5 }) // prettier-ignore
}
function face(k) {
  const red = { c: '#ef5a44', ink: '#561409' }
  k.ball(0, 0.15, 0, 0.165, { ...red, n: 12, m: 8, w: 0.9 })
  for (const s of [-1, 1]) {
    k.ball(s * 0.065, 0.2, 0.125, 0.052, { c: '#ffffff', ink: '#561409', n: 8, m: 6, w: 0.5 })
    k.ball(s * 0.063, 0.2, 0.168, 0.025, { c: '#17141d', flat: 1, n: 6, m: 4 })
    k.rod([s * 0.06, 0.29, 0], [s * 0.12, 0.43, 0.04], 0.014, 5, { ...red, w: 0.5 })
    k.ball(s * 0.12, 0.44, 0.04, 0.034, { c: '#ffd84a', ink: '#561409', n: 7, m: 5, w: 0.5 })
  }
  k.path(
    [
      [-0.045, 0.105, 0.155],
      [0, 0.085, 0.162],
      [0.045, 0.105, 0.155],
    ],
    '#561409',
    0.9,
  )
}
/** A tall tender leaf on top of the row: what it eats. */
function leaf(k, i) {
  const a = Math.PI / 4 + Math.sin(i * 2.3) * 0.55 // broadside to the usual view, more or less
  k.push().ry(a)
  for (const s of [-1, 1])
    k.solid(
      [[0, 0, 0], [s * 0.13, 0.13, 0.03], [s * 0.15, 0.27, 0.05], [s * 0.07, 0.39, 0.02], [0, 0.42, 0]], // prettier-ignore
      [[0, 1, 2, 3, 4], [4, 3, 2, 1, 0]], // prettier-ignore
      { c: s > 0 ? '#c9f08f' : '#b2e477', ink: C.leafI, w: 0.75 },
    )
  k.seg([0, 0, 0.012], [0, 0.38, 0.012], '#5fae5a', 0.8)
  k.pop()
}
function cocoon(k) {
  k.lathe(0, 0, 0, [[0.05, 0], [0.16, 0.1], [0.2, 0.26], [0.18, 0.42], [0.1, 0.56], [0.03, 0.62]], 12, { c: '#e6d9a8', ink: '#6e5a24', bands: ['#d9c98c', '#efe4bb', '#d9c98c', '#efe4bb', '#d9c98c'] }) // prettier-ignore
  k.path(Array.from({ length: 30 }, (_, i) => {
    const u = i / 29,
      a = u * Math.PI * 7,
      r = 0.215 * Math.sin(0.35 + u * 2.35)
    return [Math.sin(a) * r, 0.06 + u * 0.48, Math.cos(a) * r]
  }), '#a89452', 0.6) // prettier-ignore
}
/** One wing, out along x from the body to the side s (turned about for that and not mirrored, so that its faces stay outward): a triangle with its spots in rows of 1, 2, 3, 4 and 5. */
function wing(k, s) {
  const p = [[0.02, -0.05], [0.3, -0.22], [0.62, -0.36], [0.72, -0.3], [0.75, 0], [0.72, 0.3], [0.62, 0.36], [0.3, 0.22], [0.02, 0.05]], // prettier-ignore
    pts = p.map(([x, z]) => [s * x, 0, s * z]),
    n = pts.length
  k.solid(
    [...pts, ...pts.map(([x, , z]) => [x, 0.012, z])],
    [Array.from({ length: n }, (_, i) => i), Array.from({ length: n }, (_, i) => 2 * n - 1 - i)],
    { c: '#ff9a3d', ink: '#5a2a0c', w: 0.9 },
  )
  // the plain lobe behind it: the same for both sides, so that it is the other way round on one
  const lobe = [[0.02, -0.02], [0.02, -0.16], [0.16, -0.46], [0.3, -0.56], [0.42, -0.5], [0.46, -0.34]].map(([x, z]) => [s * x, 0, z]) // prettier-ignore
  if (s > 0) lobe.reverse()
  k.solid(
    [...lobe.map(([x, , z]) => [x, -0.022, z]), ...lobe.map(([x, , z]) => [x, -0.012, z])],
    [
      [5, 4, 3, 2, 1, 0],
      [6, 7, 8, 9, 10, 11],
    ],
    { c: '#d9622b', ink: '#5a2a0c', w: 0.9 },
  )
  for (const [across, row] of DOTS)
    for (const y of [-0.004, 0.018]) {
      const [x, z, r] = [s * (0.15 + row * 0.125), across * 0.115, 0.043],
        disc = Array.from({ length: 7 }, (_, i) => [x + Math.cos((i / 7) * 6.283) * r, y, z + Math.sin((i / 7) * 6.283) * r]) // prettier-ignore
      k.solid(disc, [[0, 1, 2, 3, 4, 5, 6], [6, 5, 4, 3, 2, 1, 0]], { c: '#fff6d8', flat: 1 }) // prettier-ignore
    }
}
function insect(k) {
  k.push()
    .move(0, 0.03, 0.2)
    .rx(-Math.PI / 2) // along its back, thick at the shoulders and thin at the tail
  k.lathe(0, 0, 0, [[0.02, 0], [0.05, 0.05], [0.05, 0.14], [0.034, 0.22], [0.038, 0.32], [0.01, 0.46]], 7, { c: '#4a2f3a', ink: '#1d1218', w: 0.7 }) // prettier-ignore
  k.pop()
  k.ball(0, 0.04, 0.23, 0.07, { c: '#ef5a44', ink: '#561409', n: 9, m: 6, w: 0.7 })
  for (const s of [-1, 1]) {
    k.ball(s * 0.035, 0.07, 0.285, 0.018, { c: '#17141d', flat: 1, n: 5, m: 4 })
    k.path(
      [
        [s * 0.02, 0.09, 0.26],
        [s * 0.07, 0.16, 0.38],
        [s * 0.13, 0.17, 0.42],
      ],
      '#1d1218',
      0.8,
    )
  }
}

export function make({ add, many, calm, play, keep, player }) {
  const parts = many(ring, MOST),
    small = many(ring, 1), // before its first meal it has only this one
    leaves = many(leaf, MOST),
    [head, silk, fly] = [add(face), add(cocoon), add(insect)],
    wings = [-1, 1].map((s) => {
      const g = add((k) => wing(k, s))
      fly.add(g)
      return g
    })
  head.rotation.order = fly.rotation.order = 'YXZ'
  let now = 0,
    t = 99, // since the last tap
    eaten = 0, // leaves gone before that meal
    heard = 0,
    twitch = 9,
    goal = null // what the butterfly goes round: where AST-3R was as it came out, or beside the row
  const lasts = () => (now === 0 ? FLIGHT : now === COCOON ? SPIN : MEALS[now - 1] * CHEW + 0.3)
  const busy = () => t < lasts()
  const near = (me) => Math.hypot(me.x - at.x, me.z - at.z) < 13
  /** Out of its cocoon, twice round AST-3R or over the row, and off over the beds. */
  function flight(v) {
    const [x, y, z] = onRow(headAt(MOST)),
      [gx, gz] = goal,
      from = [x, y + 0.5, z],
      a0 = Math.atan2(x - gx, z - gz),
      circle = (u) => [gx + Math.sin(a0 + u * 4 * Math.PI) * 1.25, 1.75 + Math.sin(u * 9) * 0.22, gz + Math.cos(a0 + u * 4 * Math.PI) * 1.25] // prettier-ignore
    if (v < 0.2) {
      const [u, b] = [ease(v / 0.2), circle(0)]
      return from.map((p, i) => p + (b[i] - p) * u + (i === 1 ? Math.sin(u * Math.PI) * 0.7 : 0))
    }
    if (v < 0.7) return circle((v - 0.2) / 0.5)
    const [u, b] = [((v - 0.7) / 0.3) ** 1.4, circle(1)]
    return [b[0] + 9 * u, b[1] + 4.5 * u + Math.sin(u * 12) * 0.3, b[2] - 5 * u]
  }
  return {
    show(text) {
      now = (text && read(text)) || 0
      t = 99
    },
    boxes: () => {
      const d = now === COCOON ? headAt(MOST) : headAt(rings(now)),
        back = now === COCOON ? 0.3 : Math.max(0.3, rings(now) * APART),
        mid = X0 + d - back / 2
      return [{ x: mid, z: ROW.z, a: 0, w: back / 2 + 0.25, d: 0.42, y: 0.1, h: 0.95 }]
    },
    touch(me) {
      if (busy()) {
        // it has eaten, spun or flown already: the tap only hurries it (TG-26)
        t = 99
        return ''
      }
      eaten = rings(now)
      now = tap(now)
      keep(write(now))
      goal = near(me) ? [me.x, me.z] : SPOTS.cabbages.from
      heard = 0
      t = calm && now !== 0 ? 99 : 0
      if (now === 0) {
        play('pop')
        play('shine')
        player('glad', 4)
        return `The cocoon opens, and out comes a butterfly with fifteen spots on each wing. It flies ${near(me) ? 'round AST-3R' : 'over the cabbages'} and off over the beds.`
      }
      if (now === COCOON) {
        play('stitch')
        player('curious', 2)
        return 'It spins itself a cocoon.'
      }
      play('munch')
      player('curious', 1.5)
      const n = MEALS[now - 1]
      return `It eats ${n === 1 ? 'a leaf' : `${n} more leaves`}, and is ${rings(now)} ${rings(now) === 1 ? 'ring' : 'rings'} long.`
    },
    stir() {
      if (busy()) return
      twitch = 0
      play(now === COCOON ? 'cloth' : 'munch')
    },
    step(time, dt) {
      t += dt
      twitch += dt
      const flying = now === 0 && busy(),
        meal = now > 0 && now <= FULL ? MEALS[now - 1] : 0,
        // how many leaves are gone by now, a little of the next one too
        gone = now === COCOON || flying ? MOST : meal ? eaten + clamp(t / (meal * CHEW)) * meal : 0,
        whole = Math.floor(gone + 1e-6),
        n = now === 0 ? 0 : Math.min(MOST, now === COCOON ? MOST : whole),
        crawl = headAt(gone),
        curl = now === COCOON ? ease(clamp(t / SPIN)) : 0,
        wriggle = twitch < 0.9 && !calm ? Math.sin(twitch * 21) * (1 - twitch / 0.9) : 0
      if (busy() && meal)
        while (heard < meal - 1 && t > (heard + 1) * CHEW) {
          heard++
          play('munch')
        }
      for (let i = 0; i < MOST; i++) {
        const u = i + 1 - gone,
          [x, y, z] = onRow(headAt(i + 1) + 0.02)
        // each shrinks to nothing as it is eaten, and they have all grown back when the small one is there
        const s = clamp(u < 1 ? u : 1)
        leaves.put(i, s > 0.05 ? put(x, at.y + y - 0.04, z - 0.03, 0, s, 0, wriggle * 0.03) : null)
      }
      const here = !flying && curl < 1
      const small0 = now === 0 ? 0.62 : 1
      for (let i = 0; i < MOST; i++) {
        const d = crawl - (i + 1) * APART * (1 - curl * 0.8),
          [x, y, z] = onRow(d),
          bob = busy() && !calm ? Math.max(0, Math.sin(t * 13 - i * 0.9)) * 0.07 : calm ? 0 : Math.max(0, Math.sin(time * 1.8 - i * 0.7)) * 0.02 // prettier-ignore
        parts.put(i, here && i < n ? put(x, at.y + y + bob, z, Math.PI / 2, (1.02 - i * 0.022) * (1 - curl * 0.7)) : null) // prettier-ignore
      }
      {
        const [x, y, z] = onRow(crawl - 0.13)
        small.put(0, here && n === 0 ? put(x, at.y + y, z, Math.PI / 2, 0.62) : null)
        const [hx, hy, hz] = onRow(crawl),
          chew = busy() && meal && !calm ? Math.abs(Math.sin((t / CHEW) * Math.PI)) : 0
        head.visible = here
        head.position.set(hx, at.y + hy + 0.03 + chew * 0.06, hz)
        // it looks out at whoever is there, and along the row while it eats
        head.rotation.set(chew * 0.35, (busy() && meal ? 1.35 : 0.75) + wriggle * 0.4 + (calm ? 0 : Math.sin(time * 0.9) * 0.2), 0) // prettier-ignore
        head.scale.setScalar(small0 * (1 - curl * 0.7))
      }
      {
        const [x, y, z] = onRow(headAt(MOST))
        silk.visible = now === COCOON && curl > 0.15
        silk.position.set(x, at.y + y - 0.08, z)
        silk.scale.setScalar(Math.max(0.05, ease(clamp((curl - 0.15) / 0.7))))
        silk.rotation.set(0, curl * 9, wriggle * 0.18 + (calm ? 0 : Math.sin(time * 1.4) * 0.03))
      }
      fly.visible = flying
      if (flying) {
        const v = calm ? 0.45 : t / FLIGHT,
          p = flight(v),
          q = flight(Math.min(1, v + 0.01))
        fly.position.set(...p)
        fly.rotation.set(-0.35, Math.atan2(q[0] - p[0], q[2] - p[2]), 0)
        fly.scale.setScalar(1.5 * ease(clamp(v * 9)) * (1 - clamp((v - 0.93) / 0.07)) || 0.001)
        const beat = calm ? 0.35 : 0.5 + Math.sin(t * 15) * 0.6
        wings.forEach((g, i) => {
          g.rotation.z = (i ? 1 : -1) * beat
        })
      }
    },
  }
}
