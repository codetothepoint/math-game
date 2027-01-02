import {
  ends,
  hand,
  LONGEST,
  NEW,
  OFF,
  push,
  THERE,
  way,
} from '../../../town-games/which-way/sign.ts'
import { FOUND, read } from '../../../town-games/found.ts'
import { clamp, ease } from '../../town/copies.js'
import { ashore, inland, seen, SPOTS, YAW } from '../land.js'
import { BRASS, EW, WHITE } from '../parts.js'
// The signpost to the sea (specs/games/w04-compass-point.md CO-801 to CO-805). Its arm turns with the post; a blue flag is rolled up in a
// holder on its foot until AST-3R gets it.
export { read }
const S = SPOTS.sea,
  QUARTER = Math.PI / 2,
  TURN = 1.05, // seconds for the arm to turn a quarter of the way
  ARM = 1.98, // how high it is
  ELIJAH = 'roads',
  MOST = 4,
  CALL = 26, // how far off somebody may be who comes to see where it points
  LONG = 15, // how long Elijah waits for the cat to be found, in seconds
  GAP = 1.6, // from one to the next in the line behind AST-3R
  EDGE = 5.2, // how near to the edge of the cliff the sea is before them
  HOLDER = [0.27, 0.16, 0.2],
  REST = [S.x + HOLDER[0], HOLDER[1], S.z + HOLDER[2]]
/** Where they stop, for each way the arm can point, and what they look at there. */
const STOPS = {
  south: {
    spots: [[12.6, -1.4], [14.4, -0.7], [11, -0.5], [13.6, 0.9]].map(([r, u]) => seen(r, u)), // prettier-ignore
    look: seen(12.6, -14),
  },
  west: { spots: [[3.3, -3.4], [1.5, -4.3], [4.6, -1.9], [2.3, -2.2]], look: [0, 0] }, // prettier-ignore
  north: { spots: [[10.5, -7.3], [12.2, -7.7], [8.9, -7.9], [13.3, -9.3]], look: [SPOTS.cat.x, SPOTS.cat.z] }, // prettier-ignore
}
/** And where they wait for AST-3R to set off. */
const ROUND = [[1.1, 9.4], [5.7, 8.2], [-0.4, 8.5], [7.3, 8.9]].map(([r, u]) => seen(r, u)) // prettier-ignore
export const at = { x: S.x, z: S.z }
export const solids = [{ x: S.x, z: S.z, r: 0.42 }]
export const box = { x: S.x, z: S.z, a: 0, w: 0.5, d: 0.5, h: 2.7 }

export function still(k) {
  k.cyl(0, 0, 0, 0.44, 0.38, 0.16, 18, { c: EW.chalk, ink: '#8a7d63' })
  // where the flag stands
  k.cyl(HOLDER[0], HOLDER[1], HOLDER[2], 0.07, 0.07, 0.22, 8, { ...BRASS, w: 0.6 })
}
/** The three letters, as a painter's strokes, each in a box one high. */
const LETTERS = [
  [0.56, [[[0.5, 0.84], [0.36, 0.96], [0.14, 0.94], [0.05, 0.76], [0.16, 0.58], [0.38, 0.46], [0.5, 0.28], [0.4, 0.08], [0.16, 0.03], [0.02, 0.16]]]], // prettier-ignore
  [0.5, [[[0.04, 0.34], [0.46, 0.34], [0.44, 0.54], [0.25, 0.64], [0.07, 0.52], [0.03, 0.3], [0.1, 0.1], [0.27, 0.02], [0.45, 0.12]]]], // prettier-ignore
  [0.5, [[[0.43, 0.5], [0.28, 0.64], [0.1, 0.55], [0.03, 0.33], [0.1, 0.1], [0.27, 0.03], [0.43, 0.18]], [[0.44, 0.63], [0.44, 0.03]]]], // prettier-ignore
]
function arm(k) {
  // the post, and the ring that AST-3R pushes it round by
  k.cyl(0, 0.16, 0, 0.1, 0.1, 2.3, 10, WHITE)
  for (const y of [0.3, 1.36]) k.cyl(0, y, 0, 0.115, 0.115, 0.26, 10, { c: EW.coral, ink: EW.coralI, w: 0.6, rim: 0 }) // prettier-ignore
  k.cyl(0, 0.84, 0, 0.19, 0.19, 0.16, 14, BRASS)
  for (let i = 0; i < 4; i++) {
    const [u, v] = [Math.cos(i * QUARTER), Math.sin(i * QUARTER)]
    k.rod([u * 0.17, 0.92, v * 0.17], [u * 0.5, 0.92, v * 0.5], 0.035, 6, { ...BRASS, w: 0.6 })
    k.ball(u * 0.52, 0.92, v * 0.52, 0.075, { ...BRASS, n: 8, m: 5, w: 0.7 })
  }
  k.ball(0, 2.55, 0, 0.14, BRASS)
  // the arm, in sea blue with a pale edge, and its waves and its word on both sides
  const shape = (e) => [[-0.55, -0.4 + e], [1.6, -0.4 + e], [2.3 - e * 1.5, 0], [1.6, 0.4 - e], [-0.55, 0.4 - e], [-0.32 + e, 0]] // prettier-ignore
  k.push().move(0, ARM, 0)
  for (const s of [1, -1]) {
    k.push()
    if (s < 0) k.ry(Math.PI)
    const way = (p) => (s < 0 ? p.map(([x, y]) => [-x, y]).reverse() : p)
    k.slab(way(shape(0)), 0.09, 0.17, { c: EW.cream, ink: EW.seaI })
    k.face(way(shape(0.07)), 0.174, EW.seaD)
    // a wave along its foot
    for (const [y, c, w] of [
      [-0.25, '#a9dcf0', 2.2],
      [0.27, '#a9dcf0', 1.4],
    ])
      k.path(Array.from({ length: 31 }, (_, i) => [s * (-0.36 + i * 0.065), y + Math.sin(i * 0.95) * 0.035, 0.18]), c, w) // prettier-ignore
    let x = s < 0 ? -1.5 : 0.16
    for (const [wide, strokes] of LETTERS) {
      for (const line of strokes) k.path(line.map(([u, v]) => [x + u * 0.76, -0.19 + v * 0.44, 0.186]), '#ffffff', 2.5) // prettier-ignore
      x += wide * 0.76 + 0.1
    }
    k.pop()
  }
  k.pop()
}
const CLOTH = { n: 3, long: 0.36, high: 0.6, up: 1.68 }
function strip(k, i) {
  const { long, high } = CLOTH,
    [a, b] = [high / 2 - i * 0.02, high / 2 - (i + 1) * 0.02],
    p = [[0, -a, 0], [long, -b, 0], [long, b, 0], [0, a, 0]] // prettier-ignore
  k.solid(p, [[0, 1, 2, 3], [3, 2, 1, 0]], { flat: 1, c: EW.blue }) // prettier-ignore
  for (const z of [0.012, -0.012]) {
    for (const y of [-0.12, 0.08])
      k.path(Array.from({ length: 7 }, (_, j) => [(long * j) / 6, y + Math.sin(((i + j / 6) * 2 + 0.2) * Math.PI) * 0.045, z]), '#ffffff', 1.7) // prettier-ignore
    k.path([p[0], p[1], ...(i === CLOTH.n - 1 ? [p[2]] : [])].map(([x, y]) => [x, y, z]), EW.blueI, 1) // prettier-ignore
    k.path([p[3], p[2]].map(([x, y]) => [x, y, z]), EW.blueI, 1) // prettier-ignore
  }
}

export function make({ add, calm, play, keep, player, crew, dare }) {
  const post = add(arm),
    pole = add((k) => {
      k.rod([0, 0, 0], [0, 2, 0], 0.028, 6, { c: '#c98a4b', ink: '#5a3312', w: 0.7 })
      k.ball(0, 2.03, 0, 0.06, { ...BRASS, n: 7, m: 5, w: 0.6 })
    }),
    cloth = Array.from({ length: CLOTH.n }, (_, i) => add((k) => strip(k, i)))
  cloth.forEach((c, i) => {
    c.position.set(i ? CLOTH.long : 0.02, i ? 0 : CLOTH.up, 0)
    ;(i ? cloth[i - 1] : pole).add(c)
  })
  post.position.set(S.x, 0, S.z)
  pole.rotation.order = 'YXZ'
  let now = NEW,
    act,
    me = null,
    crowd = [], // who has come to see where it points, and then follows
    spoke = false,
    // the arm: from where to where, and how far on its way
    [from, goal, t] = [0, 0, 9],
    // the flag: 0 in its holder, 1 on AST-3R's back; and how far it is unrolled
    [carried, open] = [0, 0],
    out = 0, // seconds that it has been out
    reached = null, // and since AST-3R came to the sea with it
    over = false,
    furled = true,
    trail = []
  const swing = (to) => {
    if (to === goal) return
    ;[from, goal, t] = [post.rotation.y, to, calm ? 9 : 0]
    play('creak')
  }
  /** On round to the right, until it points to the sea. */
  const home = () => swing(Math.floor(goal / (2 * Math.PI) + 1e-6) * 2 * Math.PI)
  const look = (w, [x, z]) => {
    const to = Math.atan2(x - w.x, z - w.z) - YAW
    // never with their back to the usual view
    w.face = YAW + clamp((Math.atan2(Math.sin(to), Math.cos(to)) + 1.9) / 3.8) * 3.8 - 1.9
  }
  /** Who is near enough comes along, up to four. Nobody is called up from the beach. */
  const gather = () => {
    for (const w of act.near(S.x, S.z, CALL))
      if (crowd.length < MOST && w.y > -0.3 && act.take(w)) crowd.push(w)
    crowd.sort((a, b) => Math.hypot(a.x - S.x, a.z - S.z) - Math.hypot(b.x - S.x, b.z - S.z))
  }
  const pace = (w) => (w.pace ??= 0.92 + Math.random() * 0.16)
  const stroll = () => {
    const to = way(now),
      turned = now.turned,
      { spots, look: what } = STOPS[to]
    gather()
    if (crowd[0]) act.say(crowd[0], OFF[to], 2.2)
    spoke = false
    crowd.forEach((w, i) => {
      w.sent = null
      act.after(0.5 + i * 0.35, () => {
        if (now.turned !== turned || now.flag) return
        const far = Math.hypot(spots[i][0] - w.x, spots[i][1] - w.z)
        act.send(
          w,
          spots[i],
          () => {
            look(w, what)
            // somebody still on the way to where it pointed before says nothing of that place (CO-802)
            if (now.turned !== turned || now.flag) return
            w.waveT = 1
            if (spoke) return
            spoke = true
            act.say(w, THERE[to], 3.2)
            play('laugh')
          },
          { v: pace(w) * Math.min(2.9, 1.9 + far * 0.06) },
        )
      })
    })
  }
  const flag = () => {
    if (now.flag) return
    const elijah = crew.person(ELIJAH)
    if (elijah) {
      act.say(elijah, 'Ha! I’ve just the job for you.', 3)
      elijah.waveT = 2.4
    }
    act.after(elijah ? 1.6 : 0, () => {
      now = hand(now)
      act.start()
      home()
      play('flap')
      player('glad', 3)
      ;[out, reached, trail, furled] = [0, null, [], false]
      crowd.sort((a, b) => Math.hypot(a.x - me.x, a.z - me.z) - Math.hypot(b.x - me.x, b.z - me.z)) // prettier-ignore
      crowd.forEach((w, i) => act.send(w, ROUND[i], () => look(w, [me.x, me.z]), { v: 2.6 }))
      act.after(1.3, () => act.say(crowd[0] ?? elijah ?? [S.x, 2.6, S.z], 'Follow that flag!', 2.8))
    })
  }
  /** They come along behind AST-3R, one behind another on the way that it came by, each as far behind the one before. */
  const follow = (dt) => {
    const last = trail.at(-1)
    if (!last) trail.push([me.x, me.z, 0])
    else {
      const d = Math.hypot(me.x - last[0], me.z - last[1])
      if (d > 0.3) trail.push([me.x, me.z, last[2] + d])
    }
    if (trail.length > 500) trail.splice(0, 100)
    /** How far along that way somebody is. */
    const along = ({ x, z }) => trail.reduce((a, p) => (Math.hypot(p[0] - x, p[1] - z) < Math.hypot(a[0] - x, a[1] - z) + 0.01 ? p : a))[2] // prettier-ignore
    let before = trail.at(-1)[2] - 0.2
    for (const w of crowd) {
      w.wait = (w.wait ?? 0) - dt
      if (w.wait > 0) {
        before = w.upTo ?? before - GAP
        continue
      }
      w.wait = 0.4
      const to = trail.findLast((p) => p[2] <= before - GAP)
      w.upTo = before = Math.min(along(w), before - GAP)
      if (!to) continue
      const far = Math.hypot(to[0] - w.x, to[1] - w.z)
      if (far < 0.5 || (w.sent && w.path.length && Math.hypot(to[0] - w.sent[0], to[1] - w.sent[1]) < 0.5)) continue // prettier-ignore
      w.sent = to
      act.send(w, [to[0], to[1]], () => look(w, [me.x, me.z]), { v: pace(w) * Math.min(3.7, 1.8 + far * 0.5) }) // prettier-ignore
    }
  }
  /** Which way the sea is from AST-3R, and so where there is room beside it to look at it. */
  const shore = () => {
    const far = inland(me.x, me.z) < 0.3 ? ashore : inland,
      [u, v] = [far(me.x + 0.6, me.z) - far(me.x - 0.6, me.z), far(me.x, me.z + 0.6) - far(me.x, me.z - 0.6)], // prettier-ignore
      n = Math.hypot(u, v) || 1
    return [-u / n, -v / n]
  }
  const finish = (how) => {
    over = true
    const sea = how === 'sea',
      [a, b] = crowd,
      say = (w, text, secs) => act.say(w ?? [me.x, me.y + 2.4, me.z], text, secs)
    const glad = (w) => {
      w.waveT = 2.2
      w.mood = 'glad'
      w.moodT = 4
      act.hop(w)
    }
    if (sea) {
      // they come up beside AST-3R, along the edge, and look
      const [u, v] = shore()
      crowd.forEach((w, i) => {
        const side = (i % 2 ? -1 : 1) * (1.5 + 1.25 * Math.floor(i / 2))
        act.send(w, [me.x - v * side, me.z + u * side], () => {
          look(w, [w.x + u * 9, w.z + v * 9])
          glad(w)
        }, { v: 3.4 }) // prettier-ignore
      })
    } else
      for (const w of crowd) {
        act.send(w, [w.x, w.z])
        glad(w)
      }
    act.after(sea ? 1.1 : 0, () => {
      play(sea ? 'cheer' : 'laugh')
      player('glad', 3.4)
      say(a, sea ? 'The sea!' : 'What a lovely walk.', 2.8)
      if (sea && b) act.after(1, () => say(b, 'There it is!', 2.2))
      act.after(3, () => (furled = true))
      act.after(3.6, () => {
        keep(FOUND)
        act.stop()
      })
    })
  }
  const step = (dt) => {
    if (!now.flag || over) return
    out += dt
    follow(dt)
    // the sea is before AST-3R: they all catch up first, if it doesn't take them too long
    const near = inland(me.x, me.z) < EDGE
    reached = near ? (reached ?? 0) + dt : null
    const here = reached > 0.6 && !me.path.length && (reached > 14 || crowd.every((w, i) => Math.hypot(w.x - me.x, w.z - me.z) < GAP * (i + 1) + 1.5)) // prettier-ignore
    const how = ends(now, here, out)
    if (how) finish(how)
  }
  const shove = () => {
    me.face = Math.atan2(S.x - me.x, S.z - me.z)
    if (t < 1) return // it is still on its way round
    act.start()
    player('curious', 1.2)
    now = push(now)
    swing(goal - QUARTER)
    stroll()
    if (now.turned < 3) return
    // the joke first, and then Elijah; or Elijah without it, if they are very long in coming or nobody is
    const wait = (left) => act.after(0.5, () => (left <= 0 || spoke ? act.after(spoke ? 2.2 : 0, flag) : wait(left - 0.5))) // prettier-ignore
    wait(crowd.length ? LONG : 3)
  }
  return {
    ready() {
      act = crew.act({
        id: 'which-way',
        child: 'chandra',
        dare,
        quiet: LONGEST + 9,
        answer: () => (now.flag ? 'Look at them all! Where are you off to?' : null),
        end() {
          now = NEW
          over = false
          furled = true
          crowd = []
          trail = []
          out = 0
          reached = null
          home()
        },
      })
    },
    touch(who) {
      me = who
      if (now.flag || now.turned >= 3) return ''
      const go = () => {
        if (!now.flag && now.turned < 3) shove()
      }
      if (Math.hypot(me.x - S.x, me.z - S.z) < 1.9) {
        me.path = []
        me.then = null
        go()
      } else act.roll(S.from, go)
      return 'AST-3R gives the signpost a push.'
    },
    step(time, dt, who) {
      me = who
      step(dt)
      t += dt / TURN
      // a quarter round, a little too far, and back
      const u = clamp(t)
      post.rotation.y = u >= 1 ? goal : from + (goal - from) * (1 + 1.9 * (u - 1) ** 3 + 0.9 * (u - 1) ** 2) // prettier-ignore
      // the flag goes over to AST-3R in a bow, and comes home rolled up
      const has = now.flag
      carried = calm ? Number(has) : clamp(carried + (has ? dt / 0.9 : -9))
      open = calm ? Number(!furled) : clamp(open + (!furled && carried > 0.6 ? dt / 0.5 : -dt / 0.3)) // prettier-ignore
      const e = ease(carried),
        to = e ? [me.x - Math.sin(me.dir) * 0.42, me.y + 0.5, me.z - Math.cos(me.dir) * 0.42] : REST
      pole.position.set(...REST.map((v, i) => v + (to[i] - v) * e + (i === 1 ? Math.sin(e * Math.PI) * 1.1 : 0))) // prettier-ignore
      // the wind blows out to sea
      pole.rotation.set(0, YAW + 0.2, carried ? 0 : -0.06)
      cloth.forEach((c, i) => {
        c.scale.x = i ? 1 : 0.14 + 0.86 * ease(open)
        c.rotation.y = calm || !open ? 0 : Math.sin(time * 6.5 - i * 1.1) * (i ? 0.42 : 0.2) * open
      })
    },
    boxes: () => [
      { ...box, y: at.y },
      { x: S.x + Math.cos(goal) * 0.85, z: S.z - Math.sin(goal) * 0.85, a: goal, w: 1.3, d: 0.3, y: at.y + ARM - 0.45, h: 0.9 }, // prettier-ignore
    ],
  }
}
