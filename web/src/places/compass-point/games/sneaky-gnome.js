import {
  after,
  ALL,
  CHEERS,
  FOUND_US,
  go,
  HOPS,
  MORE,
  NEW,
  TEA,
  watch,
  WHALE,
  WHERE,
} from '../../../town-games/sneaky-gnome/hops.ts'
import { FOUND, read } from '../../../town-games/found.ts'
import { clamp, ease, put } from '../../town/copies.js'
import { curve } from '../../town/curves.js'
import { C } from '../../town/parts.js'
import { before, inland, seen, SPOTS, YAW } from '../land.js'
import { EW } from '../parts.js'
import { COTTAGES } from '../plants.js'
// The sneaky gnome (specs/games/w04-compass-point.md CO-1001 to CO-1004): he stands by the door of the northern cottage, and is on his way to
// tea: round the side of it, behind it and its garden, and across the lawn to a stump by a tree, where his friends are.
export { read }
const TAU = Math.PI * 2,
  SIZE = 0.8,
  HOP = 0.3, // seconds for one
  LOOK = 2.4, // and from his word to the first of them, while AST-3R turns to the sea
  NEAR_TEA = 2.9, // how near AST-3R is when they see it
  FAR = 46, // further off than this he stays where he is
  HAT = 30, // how long AST-3R wears its own, in seconds
  ON_HEAD = [0, 0.2, -0.02]

/* ---- his way, along the walls and the fence, where AST-3R has no room to go ---- */
const HOME = (() => {
  const [r, u, a] = COTTAGES[4],
    [x, z] = seen(r, u)
  return { x, z, a: YAW + a }
})()
const T = SPOTS.tea,
  from = (u, v) => before(HOME, u, v),
  way = (u, v) => {
    const [x, z] = from(u, v),
      d = Math.hypot(u, v)
    return [(x - HOME.x) / d, (z - HOME.z) / d]
  },
  /** Round the stump, as the usual view shows it: 0 is to the right of it, a quarter of the way round above it. */
  seat = (deg, r = 1) => {
    const t = (deg / 360) * TAU,
      [x, z] = seen(Math.cos(t) * r, Math.sin(t) * r)
    return [T.x + x, T.z + z]
  }
/** Where the four sit, and the way each looks: round the far side of the stump, so that nobody's back is to the usual view. */
const SEATS = [180, 118, 62, 0].map((deg, i) => ({ p: seat(deg), look: YAW + [0.75, 0.25, -0.25, -0.75][i] })) // prettier-ignore
const LINE = curve(
  [
    { p: from(-0.02, 0.5), d: way(-1, 0), bend: 0.3 },
    { p: from(-1.9, 0.42), d: way(-1, -0.08) },
    { p: from(-2.65, -0.6), d: way(0, -1), bend: 0.35 },
    { p: from(-2.65, -3.1), d: way(0, -1) },
    { p: from(-1.5, -4.15), d: way(1, 0) },
    { p: from(5, -3.5), d: way(1, 0.05) },
    { p: SEATS[0].p, d: seen(0.95, -0.3) },
  ],
  0.1,
)
/** Where he comes down after each hop, all of them as long as each other, and which way he was going. */
const PLACES = (() => {
  const far = [0]
  LINE.slice(1).forEach(({ p }, i) => far.push(far[i] + Math.hypot(p[0] - LINE[i].p[0], p[1] - LINE[i].p[1]))) // prettier-ignore
  return Array.from({ length: ALL + 1 }, (_, n) => LINE[Math.max(0, far.findIndex((f) => f >= (far.at(-1) * n) / ALL - 1e-6))]) // prettier-ignore
})()
/** Where he stands still, and the way he looks there. */
export const STOPS = HOPS.concat(0).map((_, i) => ({
  p: PLACES[after(i)].p,
  look: i < TEA ? YAW + [0.3, 0.2, -0.3, 0.1][i] : SEATS[0].look,
}))
const SIT = 0.24, // how high the seat of a toadstool is
  TREE = seen(-10.6, 41) // the others come to tea from behind it

export const at = { x: STOPS[0].p[0], z: STOPS[0].p[1] }
export const solids = [{ x: T.x, z: T.z, r: 1.25 }]
export const box = { x: at.x, z: at.z, a: YAW, w: 0.3, d: 0.3, h: 0.95 }
export const near = 11

/* ---- what they look like ---- */
const CUP = { c: '#fffdf6', ink: '#3c6a94', w: 0.6 }
const cup = (k) => {
  k.cyl(0, 0, 0, 0.07, 0.11, 0.13, 8, { ...CUP, tc: '#b9793f' })
  k.path(
    [
      [0.1, 0.11, 0],
      [0.17, 0.09, 0],
      [0.16, 0.04, 0],
      [0.09, 0.03, 0],
    ],
    CUP.ink,
    1.1,
  )
}
const hat = (k, c, ink) => k.lathe(0, 0, 0, [[0.235, -0.02], [0.2, 0.1], [0.115, 0.34], [0.045, 0.56], [0.002, 0.64]], 10, { c, ink }) // prettier-ignore
/** hat, coat, skin and beard, each with its ink; braids: two of those in place of a beard. */
const LOOKS = [
  { hat: [EW.red, EW.redI], coat: ['#4f8fc9', '#173a5c'], skin: '#f6c9a0', hair: '#fffdf6' },
  { hat: ['#3f7fcb', EW.blueI], coat: ['#e8a33c', '#6e4606'], skin: '#8a5636', hair: '#d9d3cf' },
  { hat: [EW.yellow, EW.yellowI], coat: ['#8d63c9', EW.violetI], skin: '#f4bd94', hair: '#d9703a', braids: 1 }, // prettier-ignore
  { hat: [EW.green, EW.greenI], coat: ['#e0694f', '#641709'], skin: '#c98a58', hair: '#5b4038' },
]
function gnome(k, look) {
  const { coat, skin, hair, braids } = look,
    INK = '#4a3328',
    [c, ink] = coat
  for (const s of [-1, 1]) k.ball(s * 0.11, 0.06, 0.07, 0.1, { c: '#7a4a2c', ink: '#2f1a0d', n: 7, m: 4, sy: 0.75, sz: 1.5, w: 0.7 }) // prettier-ignore
  k.ball(0, 0.31, 0, 0.25, { c, ink, n: 12, m: 6, sy: 1.05 })
  k.cyl(0, 0.2, 0, 0.245, 0.256, 0.07, 12, { c: '#4a3328', ink: '#1d120c', w: 0.5, rim: 0 })
  k.ball(0, 0.23, 0.25, 0.045, { c: EW.brass, ink: EW.brassI, n: 5, m: 4, w: 0.5 })
  // the arm with the cup, and the other behind the back
  for (const s of [-1, 1]) k.rod([s * 0.2, 0.44, 0], s > 0 ? [0.27, 0.36, 0.2] : [-0.26, 0.28, -0.06], 0.065, 6, { c, ink, w: 0.8 }) // prettier-ignore
  k.ball(0.27, 0.37, 0.24, 0.06, { c: skin, ink: INK, n: 6, m: 4, w: 0.6 })
  k.ball(0, 0.6, 0.02, 0.18, { c: skin, ink: INK, n: 11, m: 6 })
  const H = { c: hair, ink: braids ? '#6b2a10' : '#6f6660', w: 0.8 }
  if (braids)
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) k.ball(s * (0.18 + i * 0.012), 0.54 - i * 0.095, 0.1 + i * 0.02, 0.062 - i * 0.006, { ...H, n: 6, m: 4 }) // prettier-ignore
  else {
    k.push().move(0, 0.52, 0.15).rx(0.22) // prettier-ignore
    k.lathe(0, -0.26, 0, [[0.002, 0], [0.09, 0.08], [0.15, 0.19], [0.15, 0.26], [0.05, 0.31]], 9, { ...H, sz: 0.6 }) // prettier-ignore
    k.pop()
    for (const s of [-1, 1]) k.ball(s * 0.07, 0.545, 0.2, 0.065, { ...H, n: 6, m: 4, sx: 1.35, sy: 0.7, w: 0.6 }) // prettier-ignore
    k.ball(0, 0.58, -0.05, 0.18, { ...H, n: 9, m: 5 })
  }
  k.ball(0, 0.585, 0.215, 0.048, { c: '#f0957a', ink: INK, n: 6, m: 4, w: 0.5 })
  for (const s of [-1, 1]) k.ball(s * 0.072, 0.65, 0.165, 0.05, { c: '#ffffff', ink: INK, n: 7, m: 4, sz: 0.5, w: 0.5 }) // prettier-ignore
  k.push().move(0, 0.71, 0).rx(-0.1) // prettier-ignore
  hat(k, ...look.hat)
  k.pop()
}
const pupils = (k) => {
  for (const s of [-1, 1]) k.ball(s * 0.072, 0.65, 0.19, 0.03, { c: '#1d120c', ink: '#1d120c', n: 6, m: 4, sz: 0.5, w: 0.2 }) // prettier-ignore
}
/** One print of two boots. */
const boots = (k) => {
  for (const s of [-1, 1]) k.floor(Array.from({ length: 8 }, (_, i) => [s * 0.13 + Math.sin((i / 8) * TAU) * 0.075, s * 0.05 + Math.cos((i / 8) * TAU) * 0.14]), 0, '#5c9650') // prettier-ignore
}

export function still(k) {
  const to = ([x, z]) => [x - at.x, z - at.z]
  // the stump, laid for tea
  const [x, z] = to([T.x, T.z])
  k.push().move(x, 0, z).ry(YAW) // prettier-ignore
  k.cyl(0, 0, 0, 0.58, 0.47, 0.36, 11, { c: C.wood, ink: C.woodI, tc: '#f0d3a2' })
  for (const r of [0.33, 0.17]) k.path(Array.from({ length: 11 }, (_, i) => [Math.sin((i / 11) * TAU) * r, 0.366, Math.cos((i / 11) * TAU) * r]), '#b98a55', 0.7, true) // prettier-ignore
  k.ball(-0.05, 0.5, -0.02, 0.15, { c: '#6fc0e0', ink: EW.seaI, n: 10, m: 6, sy: 0.9 })
  k.ball(-0.05, 0.65, -0.02, 0.035, { c: EW.coral, ink: EW.coralI, n: 6, m: 4, w: 0.5 })
  k.rod([0.07, 0.48, 0], [0.2, 0.6, 0.02], 0.035, 5, { c: '#6fc0e0', ink: EW.seaI, w: 0.7 })
  k.path([[-0.18, 0.58, -0.02], [-0.28, 0.56, -0.02], [-0.27, 0.46, -0.02], [-0.19, 0.44, -0.02]], EW.seaI, 1.6) // prettier-ignore
  // a little cake with a cherry on it
  k.cyl(0.2, 0.37, 0.24, 0.1, 0.09, 0.09, 9, { c: '#f7a8bb', ink: EW.pinkI, tc: '#fffdf6', w: 0.6 })
  k.ball(0.2, 0.49, 0.24, 0.035, { c: EW.red, ink: EW.redI, n: 6, m: 4, w: 0.5 })
  k.pop()
  // and the four toadstools round it
  SEATS.forEach(({ p }, i) => {
    const [x, z] = to(p)
    k.push().move(x, 0, z).ry(i * 1.3) // prettier-ignore
    k.cyl(0, 0, 0, 0.11, 0.09, 0.16, 8, { c: '#fff6e0', ink: '#8a7a5e', w: 0.7, rim: 0 })
    k.lathe(0, 0.13, 0, [[0.29, 0], [0.27, 0.05], [0.16, 0.11], [0.002, 0.125]], 10, { c: '#e2574a', ink: '#641709', w: 0.9 }) // prettier-ignore
    for (const t of [0.4, 1.7, 2.9, 4.1, 5.3]) k.ball(Math.sin(t) * 0.235, 0.19, Math.cos(t) * 0.235, 0.035, { c: '#fffdf6', ink: '#641709', n: 5, m: 3, sy: 0.6, w: 0.3 }) // prettier-ignore
    k.pop()
  })
}

export function make({ add, many, onAster, calm, play, keep, player, crew }) {
  const four = LOOKS.map((look) => add((k) => gnome(k, look))),
    red = four[0],
    eyes = add(pupils),
    others = four.slice(1).map((g) => [g, add(pupils)]),
    cups = [...four.map(() => add(cup)), onAster(cup)],
    own = onAster((k) => hat(k, EW.red, EW.redI)),
    prints = many(boots, ALL)
  red.add(eyes)
  for (const [g, e] of others) g.add(e)
  four.forEach((g, i) => {
    g.scale.setScalar(SIZE)
    g.rotation.order = 'YXZ'
    g.add(cups[i])
  })
  const mine = cups.at(-1)
  let act,
    now = NEW,
    me = null,
    stands = 0, // the stop he is seen at, which he leaves for now.stop
    trip = null, // he is on his way there with AST-3R's back to him: { t }, which counts the hops
    company = false, // the others are at the stump
    asked = false, // tapped once more while he was busy
    looking = false, // AST-3R is at the sea
    leaving = false, // it is over, and as soon as nobody looks everything is as it was
    party = false,
    greeted = false,
    glance = 0, // how far to the side his eyes are
    [aside, worn, poured, raised, lifted] = [0, 0, 0, 0, 0]
  /** One of them, as the words over their head take a person. */
  const voice = (i) => ({
    get x() {
      return four[i].position.x
    },
    get y() {
      return four[i].position.y
    },
    get z() {
      return four[i].position.z
    },
    spec: { name: i ? 'A gnome' : 'The gnome', size: 0.46 },
  })
  const voices = four.map((_, i) => voice(i))
  /** Nothing from one place of his way to another is on the screen; nor is the stump, if that is where he is going. */
  const unseen = (a, b) =>
    PLACES.slice(a, b + 1).every(({ p: [x, z] }) => !crew.inView([x, 0.4, z])) &&
    (b < ALL || !crew.inView([T.x, 0.5, T.z], 70))
  const here = () => crew.inView([red.position.x, 0.5, red.position.z], -6)
  /** The way AST-3R looks to see the sea: toward it, and of the ways that are, the one that is most away from him. */
  const sea = () => {
    const d = (x, z) => inland(me.x + x, me.z + z),
      [u, v] = [d(-0.8, 0) - d(0.8, 0), d(0, -0.8) - d(0, 0.8)],
      // from far inland it is up, in the usual view
      to = Math.hypot(u, v) > 0.01 ? Math.atan2(u, v) : YAW + Math.PI,
      [a, b] = [now.stop - 1, now.stop].map((i) => STOPS[Math.max(0, i)].p),
      him = Math.atan2((a[0] + b[0]) / 2 - me.x, (a[1] + b[1]) / 2 - me.z)
    return [-0.9, -0.45, 0, 0.45, 0.9]
      .map((t) => to + t)
      .reduce((best, t) => (Math.cos(t - him) < Math.cos(best - him) ? t : best))
  }
  const still = () => me && !me.path.length
  const whale = () => {
    if (trip || looking) {
      asked = true
      return ''
    }
    act.start()
    leaving = false
    looking = true
    aside = 1.6
    const was = STOPS[now.stop].p
    act.after(0.45, () => {
      act.say(voices[0], WHALE, 1.95) // gone again when he goes, so that it is never over him
      play('whale')
    })
    act.after(1.1, () => {
      now = go(now)
      if (still()) {
        me.face = sea()
        player('curious', 2)
      }
    })
    act.after(LOOK, () => {
      trip = { t: calm ? HOPS[stands] : 0 }
      if (now.stop === TEA) company = true
      act.tell('AST-3R looks out to sea, and behind its back the gnome hops away.')
      act.noise('tap', [red.position.x, 0.9, red.position.z])
      play('hop')
      act.after((calm ? 0.4 : HOP * HOPS[stands]) + 0.5, () => {
        // and turns round again
        if (still()) {
          me.face = Math.atan2(was[0] - me.x, was[1] - me.z)
          player('curious', 2.4)
        }
        act.tell(`Now the gnome stands quite still ${WHERE[now.stop]}.`)
        looking = false
        if (!asked) return
        asked = false
        act.after(1, () => touched())
      })
    })
    return 'The gnome doesn’t stir. Only his eyes go to the side.'
  }
  const tea = () => {
    if (party) return
    act.start()
    leaving = false
    party = true
    act.say(voices[0], greeted ? MORE : FOUND_US, 3)
    play('laugh')
    player('glad', 2)
    act.after(greeted ? 0.6 : 1.5, () => {
      play('pop')
      worn = HAT
      poured = 1
      if (still()) me.face = Math.atan2(T.x - me.x, T.z - me.z)
      player('glad', 4)
      act.tell('AST-3R gets a small cup of tea and a red hat of its own.')
    })
    act.after(3.3, () => {
      raised = 2.2
      play('ding')
      act.say(voices[1], CHEERS, 2.2)
      act.after(0.35, () => act.say(voices[3], CHEERS, 1.9))
      act.after(0.5, () => play('cheer'))
      player('glad', 3)
      greeted = true
      keep(FOUND)
    })
    act.after(6.4, () => {
      poured = 0
      party = false
      act.stop()
    })
  }
  const byTea = () => Math.hypot(me.x - T.x, me.z - T.z) < NEAR_TEA
  const touched = () => {
    if (now.stop < TEA) return whale()
    if (trip || looking) {
      asked = true
      return ''
    }
    if (party) return ''
    if (byTea()) {
      tea()
      return ''
    }
    act.roll(T.from, () => byTea() && tea())
    return 'AST-3R rolls over to the gnomes’ tea party.'
  }
  const settle = () => {
    trip = null
    stands = now.stop
    asked = looking = party = false
    poured = raised = 0
    leaving = true
  }
  const home = () => {
    now = NEW
    stands = 0
    company = greeted = leaving = false
  }
  /** Where he is on his way: between which two places, and how high. */
  const along = (n) => {
    const i = Math.min(ALL - 1, Math.floor(n)),
      t = n - i,
      [a, b] = [PLACES[i], PLACES[i + 1]],
      high = Math.sin(t * Math.PI) * 0.62,
      sit = i === ALL - 1 ? t * SIT : 0
    return { x: a.p[0] + (b.p[0] - a.p[0]) * ease(t), z: a.p[1] + (b.p[1] - a.p[1]) * ease(t), y: high + sit, look: Math.atan2(b.p[0] - a.p[0], b.p[1] - a.p[1]) } // prettier-ignore
  }
  return {
    ready() {
      act = crew.act({ id: 'sneaky-gnome', quiet: 120, end: settle })
    },
    touch(who) {
      me = who
      return touched()
    },
    /** His eyes go to the side, and that is all (TG-10). */
    stir() {
      aside = Math.max(aside, 1.1)
    },
    step(t, dt, who, there) {
      me = there
      // when nobody is looking: on to the next place, or everything as it was
      if (leaving) {
        if (unseen(0, after(stands))) home()
      } else if (!looking && Math.hypot(who.x - at.x, who.z - at.z) < FAR) {
        const was = now.stop
        now = watch(now, dt, {
          here: here(),
          way: was < TEA && !unseen(after(was), after(was + 1)),
        })
        if (now.stop > was) {
          act.start()
          stands = now.stop
          if (now.stop === TEA) company = true
        }
      }
      if (now.stop === TEA && !looking && !party && !greeted && !leaving && byTea()) tea()

      // he himself
      if (trip) {
        const was = Math.floor(trip.t)
        trip.t += dt / HOP
        if (trip.t >= HOPS[stands]) {
          trip = null
          stands = now.stop
        } else {
          if (Math.floor(trip.t) > was) play('hop')
          if (Math.floor(trip.t) > was && Math.floor(trip.t) % 2 === 0) act.noise('tap', [red.position.x, 0.9, red.position.z]) // prettier-ignore
          const p = along(after(stands) + trip.t)
          red.position.set(p.x, p.y, p.z)
          red.rotation.y = p.look
        }
      }
      if (!trip) {
        const { p, look } = STOPS[stands]
        red.position.set(p[0], stands === TEA ? SIT : 0, p[1])
        red.rotation.y = look
      }
      aside = Math.max(0, aside - dt)
      glance = calm ? Number(aside > 0) : clamp(glance + (aside > 0 ? dt : -dt) * 7)
      eyes.position.x = glance * 0.034

      // the prints that lead to where he is
      const gone = after(stands) + Math.floor(trip?.t ?? 0)
      for (let i = 0; i < ALL; i++) {
        const { p, d } = PLACES[i + 1]
        prints.put(
          i,
          i < gone && i < ALL - 1 ? put(p[0], 0.014, p[1], Math.atan2(d[0], d[1])) : null,
        )
      }

      // his friends, who come from behind the tree
      others.forEach(([g], i) => {
        g.visible = company
        const { p, look } = SEATS[i + 1],
          u = trip ? clamp((trip.t - i * 0.5) / 5) : 1,
          hop = Math.abs(Math.sin(u * Math.PI * 4)) * 0.4
        g.position.set(TREE[0] + (p[0] - TREE[0]) * u, u < 1 ? hop + u ** 6 * SIT : SIT, TREE[1] + (p[1] - TREE[1]) * u) // prettier-ignore
        g.rotation.y = look
      })
      // the cups, in their hands, and lifted
      raised = Math.max(0, raised - dt)
      lifted = calm ? Number(raised > 0) : clamp(lifted + (raised > 0 ? dt : -dt) * 5)
      for (const c of cups.slice(0, -1)) c.position.set(0.28, 0.4 + ease(lifted) * 0.42, 0.33)
      // AST-3R's own cup and hat
      mine.visible = poured > 0
      if (mine.visible) {
        crew.hero.localToWorld(mine.position.set(-0.36, 0.42 + ease(lifted) * 0.34, 0.42))
        mine.rotation.y = crew.hero.rotation.y
      }
      worn = Math.max(0, worn - dt)
      own.visible = worn > 0
      if (own.visible) {
        crew.hero.head.localToWorld(own.position.set(...ON_HEAD))
        crew.hero.head.getWorldQuaternion(own.quaternion)
        own.scale.setScalar(calm ? 1 : Math.min(1, (HAT - worn) * 4, worn * 4) || 0.01)
      }
    },
    boxes() {
      const { x, y, z } = red.position,
        all = [{ x, z, a: YAW, w: 0.3, d: 0.3, y, h: 0.95 }]
      if (company) all.push({ x: T.x, z: T.z, a: YAW, w: 1.2, d: 0.9, y: 0, h: 0.95 })
      return all
    },
  }
}
