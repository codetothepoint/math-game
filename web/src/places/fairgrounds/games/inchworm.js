import { FIRST, isRead, LONG, next } from '../../../town-games/inchworm/inchworm.ts'
import { clamp, ease, put } from '../../town/copies.js'
import { SPOTS, YAW } from '../land.js'
import { spotAt } from './spot.js'
// The inchworm on the giant pumpkin (specs/games/w04-fairgrounds.md FF-401 to FF-403). It goes along a way of points on whatever it is on,
// each with the side that is out from there: its feet in front hold, its tail comes up to them, and that is one inch.
export const read = (text) => (isRead(text) ? text : null)
const S = SPOTS.pumpkin,
  T = SPOTS.vegetables,
  F = spotAt(T),
  B = { x: S.x + 2.15, z: S.z + 0.75, a: 0.5 }, // Luther's little bench
  G = spotAt(B),
  INCH = 0.36,
  SECONDS = 0.235, // for each
  RINGS = 9,
  R = 0.062,
  MARKS = 110,
  NEAR = 6.5,
  LAST = 9, // how long its marks stay
  [IN, OUT, MID] = [S.r * 0.46, S.r * 0.54, S.h * 0.47]
export const at = { x: S.x, z: S.z }
export const solids = [{ x: B.x, z: B.z, a: B.a, w: 0.55, d: 0.22 }]

export function still(k) {
  const wood = { c: '#c98d4c', ink: '#5a3518', w: 0.8 }
  k.move(B.x - S.x, 0, B.z - S.z).ry(B.a)
  for (const s of [-1, 1]) k.box(s * 0.38, 0, 0, 0.08, 0.36, 0.3, wood)
  k.box(0, 0.36, 0, 1.06, 0.06, 0.38, { ...wood, tc: '#e0b071' })
}
/** On the pumpkin: round it that way, and so far down from its top, in parts of a half turn. */
const onIt = (round, down) => {
  const [s, c] = [Math.sin(down * Math.PI), Math.cos(down * Math.PI)],
    d = IN + OUT * s
  return {
    p: [S.x + Math.sin(round) * d, MID * (1 + c), S.z + Math.cos(round) * d],
    n: [Math.sin(round) * s, c, Math.cos(round) * s],
  }
}
const ground = (x, z) => ({ p: [x, 0.005, z], n: [0, 1, 0] })
const HOME = [YAW - 0.1, 0.2]
/** Down its side, and out on the grass. */
const downAt = (round) => [
  ...[0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8].map((d) => onIt(round, d)),
  ground(S.x + Math.sin(round) * (S.r + 0.12), S.z + Math.cos(round) * (S.r + 0.12)),
]
/** Round its top, beside the stalk, from one side to another. */
const roundTop = (from, to) => {
  const by = Math.atan2(Math.sin(to - from), Math.cos(to - from)),
    many = Math.max(1, Math.round(Math.abs(by) / 0.35))
  return Array.from({ length: many + 1 }, (_, i) => onIt(from + (by * i) / many, 0.06))
}
const wayTo = (x, z) => Math.atan2(x - S.x, z - S.z)
const upright = (x, z, n, lo, hi, step = 0.2) => {
  const many = Math.max(1, Math.round((hi - lo) / step))
  return Array.from({ length: many + 1 }, (_, i) => ({ p: [x, lo + ((hi - lo) * i) / many, z], n }))
}
/** What it measures before it sets out: right round its pumpkin, up the table's leg and down, or along the cucumber. */
function first(what, goes) {
  if (what === 'pumpkin') return [...roundTop(HOME[0], HOME[0] + 3), ...roundTop(HOME[0] + 3, HOME[0] + 6), ...roundTop(HOME[0] + 6, goes), ...downAt(goes)] // prettier-ignore
  // the leg at the near corner of that end of the table
  const [lx, lz] = F.w(T.w / 2 - 0.3 + 0.07, T.d / 2 - 0.2),
    out = [Math.cos(T.a), 0, -Math.sin(T.a)],
    foot = ground(...F.w(T.w / 2 + 0.12, T.d / 2 - 0.2)),
    round = wayTo(...F.w(T.w / 2 + 0.3, T.d / 2 - 0.2)),
    there = [...roundTop(HOME[0], round), ...downAt(round), foot],
    leg = upright(lx, lz, out, 0.03, T.top - 0.2)
  if (what === 'leg') return [...there, ...leg, ...[...leg].reverse(), foot]
  const [ex, ez] = F.w(T.w / 2 + 0.03, 0.1),
    edge = upright(ex, ez, out, T.top - 0.16, T.top + 0.01),
    // on the cucumber: 5.3 long, its middle a little left of the table's, 0.46 high
    green = Array.from({ length: 9 }, (_, i) => {
      const [x, z] = F.w(2.1 - i * 0.24, -0.08)
      return { p: [x, T.top + 0.455, z], n: [0, 1, 0] }
    }),
    [ux, uz] = F.w(2.45, -0.02),
    end = [{ p: [ux, T.top + 0.02, uz], n: [0, 1, 0] }, { p: [...F.w(2.36, -0.08), 0].slice(0, 1).concat(T.top + 0.24, F.w(2.36, -0.08)[1]), n: out }] // prettier-ignore
  return [...there, ...leg, ...edge, ...end, ...green, ...[...green].reverse(), ...[...end].reverse(), ...[...edge].reverse(), ...[...leg].reverse(), foot] // prettier-ignore
}
/** Over AST-3R from front to back, as it stands: how high, how far before its middle, and which way is out. */
const OVER = [
  [0.005, 0.98, 1, 0],
  [0.12, 0.62, 0.3, 1],
  [0.45, 0.5, 0, 1],
  [0.78, 0.5, -0.1, 1],
  [0.95, 0.56, 0, 1],
  [1.24, 0.53, 0.3, 1],
  [1.37, 0.42, 1, 0.2],
  [1.36, 0.28, 1, -0.3],
  [1.15, 0.16, 0.3, -1],
  [0.95, 0.05, 0.8, -0.5],
  [0.88, -0.17, 1, 0],
  [0.8, -0.31, 0.5, -0.9],
  [0.5, -0.42, 0, -1],
  [0.2, -0.5, 0, -1],
  [0.005, -0.82, 1, -0.2],
]
const overHim = ({ x, z, dir }) => {
  const [s, c] = [Math.sin(dir), Math.cos(dir)]
  return OVER.map(([y, v, up, out]) => {
    const l = Math.hypot(up, out)
    return { p: [x + s * v, y, z + c * v], n: [(s * out) / l, up / l, (c * out) / l], him: true }
  })
}
const overBench = () => {
  const out = (s) => [s * Math.cos(B.a), 0, -s * Math.sin(B.a)]
  return [1, -1].flatMap((s) => {
    const [gx, gz] = G.w(s * 0.75, 0),
      [lx, lz] = G.w(s * 0.55, 0),
      [tx, tz] = G.w(s * 0.4, 0),
      up = [
        ground(gx, gz),
        ...upright(lx, lz, out(s), 0.05, 0.4),
        { p: [tx, 0.43, tz], n: [0, 1, 0] },
      ]
    return s > 0 ? up : up.reverse()
  })
}

export function make({ add, many, town, calm, play, keep, player }) {
  const rings = many((k, i) => {
      k.ball(0, 0, 0, R * (i === 0 ? 0.82 : 1), { c: i % 2 ? '#8fd64a' : '#a9e562', ink: '#2c5a1c', n: 8, m: 6, w: 0.62 }) // prettier-ignore
    }, RINGS),
    head = add((k) => {
      k.ball(0, 0, 0, 0.082, { c: '#a9e562', ink: '#2c5a1c', n: 10, m: 7, w: 0.7 })
      for (const s of [-1, 1]) {
        k.ball(s * 0.036, 0.034, 0.06, 0.027, { c: '#ffffff', ink: '#2c5a1c', n: 7, m: 5, w: 0.4 })
        k.ball(s * 0.036, 0.036, 0.082, 0.013, { c: '#17141d', n: 5, m: 3, flat: 1 })
        k.ball(s * 0.056, -0.012, 0.058, 0.014, { c: '#f28f8f', n: 5, m: 3, flat: 1 })
      }
    }),
    marks = many((k, i) => {
      const long = (i + 1) % LONG ? 0.13 : 0.24
      k.box(0, 0, 0, long, 0.012, 0.035, { c: '#fffaf0', ink: '#c8412a', w: 0.55, edge: 0 })
    }, MARKS)
  let begins = 0, // what it starts with next time
    t = 99,
    way = null, // the points of this time's way
    lengths = [],
    total = 0,
    him = null, // where AST-3R stood as it set out, if it goes over it
    made = 0,
    since = 99,
    stir = 9,
    spots = []
  const lasts = () => (total / INCH) * SECONDS
  const busy = () => way !== null && t < lasts()
  function lay(points) {
    way = points
    lengths = points.slice(1).map((q, i) => Math.hypot(...q.p.map((v, j) => v - points[i].p[j])))
    total = lengths.reduce((a, b) => a + b, 0)
  }
  /** So far along: where, which way is out, which way is on. */
  function along(d) {
    let i = 0,
      left = Math.max(0, Math.min(total, d))
    while (i < lengths.length - 1 && left > lengths[i]) left -= lengths[i++]
    const [a, b] = [way[i], way[i + 1]],
      u = lengths[i] ? left / lengths[i] : 0,
      mix = (p, q) => p.map((v, j) => v + (q[j] - v) * u),
      n = mix(a.n, b.n),
      l = Math.hypot(...n) || 1,
      on = b.p.map((v, j) => v - a.p[j]),
      m = Math.hypot(...on) || 1
    return {
      p: mix(a.p, b.p),
      n: n.map((v) => v / l),
      on: on.map((v) => v / m),
      him: a.him && b.him,
    }
  }
  /** Where that is while the pumpkin is pumped up (FF-1005): at home on it, wherever that goes. */
  const big = () => town.pumpkin.scale.y > 1.002 || town.pumpkin.position.y - at.y > 0.002
  const onBig = ([x, y, z]) => {
    const { scale: k, position, rotation } = town.pumpkin,
      [s, c] = [Math.sin(rotation.y), Math.cos(rotation.y)],
      [u, v] = [(x - S.x) * k.x, (z - S.z) * k.z]
    return [S.x + u * c + v * s, y * k.y + position.y - at.y, S.z - u * s + v * c]
  }
  /** What a tap on the pumpkin hits, however big it is and wherever. */
  const pumpkin = () => {
    const { scale: k, position } = town.pumpkin,
      w = S.r * 0.85 * k.x
    return { x: S.x, z: S.z, a: 0, w, d: w, y: position.y, h: S.h * k.y }
  }
  /** Its body from tail to head, each so far along a way, with a hump between. */
  function draw(tail, front, hump) {
    const lifted = big()
    for (let i = 0; i < RINGS; i++) {
      const u = i / (RINGS - 1),
        { p: own, n } = along(tail + (front - tail) * u),
        p = lifted ? onBig(own) : own,
        up = R + hump * Math.sin(u * Math.PI) ** 1.2
      rings.put(i, put(p[0] + n[0] * up, at.y + p[1] + n[1] * up, p[2] + n[2] * up))
    }
    const { p: own, n, on } = along(front + 0.05),
      p = lifted ? onBig(own) : own
    head.position.set(p[0] + n[0] * 0.085, at.y + p[1] + n[1] * 0.085, p[2] + n[2] * 0.085)
    // it looks where it goes, or up a little where that is straight down
    const flat = Math.hypot(on[0], on[2])
    head.rotation.set(Math.atan2(-on[1], Math.max(0.35, flat)) * 0.8, flat > 0.12 ? Math.atan2(on[0], on[2]) : Math.atan2(n[0], n[2]), 0, 'YXZ') // prettier-ignore
  }
  // at home, on the front of its pumpkin
  const rest = [onIt(HOME[0] + 0.42, HOME[1]), onIt(HOME[0] + 0.14, HOME[1]), onIt(HOME[0] - 0.14, HOME[1]), onIt(HOME[0] - 0.42, HOME[1])] // prettier-ignore
  // and from there on, as it sets out
  const from = [[-0.12, 0.2], [-0.36, 0.2], [-0.3, 0.12]].map(([r, d]) => onIt(HOME[0] + r, d)) // prettier-ignore
  lay(rest)
  return {
    boxes: () => [
      pumpkin(),
      ...(busy() ? [{ x: head.position.x, z: head.position.z, a: 0, w: 0.35, d: 0.35, y: head.position.y - 0.3, h: 0.6 }] : []), // prettier-ignore
    ],
    show() {},
    touch(me) {
      if (busy()) {
        t = 99
        return ''
      }
      keep('1')
      const what = FIRST[begins],
        d = Math.hypot(me.x - S.x, me.z - S.z),
        goes = d < NEAR && !me.path.length
      begins = next(begins)
      him = goes ? { x: me.x, z: me.z, dir: me.dir } : null
      const over = goes ? overHim(me) : overBench(),
        [a, b] = [over[0].p, over.at(-1).p],
        out = wayTo(a[0], a[2]),
        home = wayTo(b[0], b[2])
      // home by another way: round the other side of whatever is there
      lay([
        ...from,
        ...first(what, out),
        ...over,
        ...downAt(home).reverse(),
        ...roundTop(home, HOME[0] + 0.5),
        ...rest,
      ])
      t = calm ? 99 : 0
      made = 0
      since = 0
      spots = []
      play('squeak')
      player('curious', 2.5)
      return `An inchworm measures the ${{ pumpkin: 'pumpkin', leg: 'table’s leg', cucumber: 'cucumber' }[what]}, an inch at every loop, then ${goes ? 'goes right over AST-3R, who holds quite still' : 'a little bench'}, and goes home again.` // prettier-ignore
    },
    // it puts up its head
    stir() {
      if (busy()) return
      stir = 0
      play('tick')
    },
    step(now, dt, me) {
      t += dt
      stir += dt
      // AST-3R rolls off from under it: then it is home at once. So it is when there is air in its pumpkin
      if (him && busy() && Math.hypot(me.x - him.x, me.z - him.z) > 0.25) t = 99
      if (big()) {
        t = 99
        since = LAST
      }
      const run = busy()
      if (run) {
        const s = t / SECONDS,
          k = Math.floor(s),
          u = s - k,
          // the tail comes up, and then the front goes on
          tail = (k + ease(clamp(u * 2)) - 0.98) * INCH,
          front = (k + ease(clamp(u * 2 - 1))) * INCH,
          gone = Math.max(0.02, front - tail)
        draw(Math.max(0, tail), Math.max(0.12, front), 0.27 * clamp(1.05 - gone / (INCH * 1.02)))
        since = 0
        while (made < k && made < MARKS) {
          made++
          spots.push(along(made * INCH))
          if (made % 3 === 0) play('tick')
        }
      } else {
        since += dt
        if (way !== rest) lay(rest)
        const nod = stir < 1.2 && !calm ? Math.sin((stir / 1.2) * Math.PI) : 0,
          breath = calm ? 0 : Math.sin(now * 1.6) * 0.012
        draw(total * 0.16, total * 0.84, 0.1 + breath + nod * 0.09)
        head.position.y += nod * 0.16
      }
      for (let i = 0; i < MARKS; i++) {
        const m = spots[i],
          left = clamp((LAST - since) * 1.5 - i * 0.02)
        // none on AST-3R: it may roll off
        if (!m || left <= 0 || m.him) {
          marks.put(i, null)
          continue
        }
        const { p, n, on } = m,
          flat = Math.hypot(on[0], on[2]),
          turn = flat > 0.2 ? Math.atan2(on[0], on[2]) : Math.atan2(n[0], n[2])
        marks.put(i, put(p[0] + n[0] * 0.014, at.y + p[1] + n[1] * 0.014, p[2] + n[2] * 0.014, turn, left, Math.atan2(flat > 0.2 ? -on[1] : 1, flat > 0.2 ? flat : 0.001))) // prettier-ignore
      }
    },
  }
}
