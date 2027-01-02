import * as THREE from 'three'
import {
  full,
  lookers,
  NEW,
  ORDER,
  splash,
  STONES,
  take,
} from '../../../town-games/bubble-trouble/bubbles.ts'
import { FOUND, read } from '../../../town-games/found.ts'
import { PLAZA } from '../town.js'
// A bar of soap, the fountain, and a floor of sixteen stones (specs/games/w04-hearthbake.md HG-1701 to HG-1706).
export { read }
export const at = { x: -18, z: 12.9 }
/** Where AST-3R takes the soap from, and where it splashes. */
export const beside = [-17, 12]
const SQUARE = PLAZA,
  SPLASH = [2.2, 3.3],
  ON_TUB = [0.5, 0.56, 0.22],
  ON_HEAD = [0, 1.02, -0.2],
  // where those who come to look stop: round the edge of the floor, where the foam ends
  EDGE = [
    [-4.3, 2.6],
    [4.4, 3.2],
    [-3.1, 4.6],
    [3.9, -1.9],
  ],
  FRONT = [-0.4, 5.7], // and Sophie, who started it
  SOPHIE = 'walker3',
  HYPATIA = 'pizza',
  TAU = Math.PI * 2
// with few corners: there is a lot of it (TG-16)
const FOAM = { c: '#ffffff', ink: '#7fb0cf', w: 0.7, n: 7, m: 4 }
/** A blob of it that lies on the ground: a low ball without what is under the ground. */
const blob = (k, s) => {
  const { n } = FOAM,
    high = s * 0.74,
    pts = [],
    nrm = []
  for (const t of [-Math.PI / 4, 0, Math.PI / 4])
    for (let i = 0; i < n; i++) {
      const u = ((i + 0.5) / n) * TAU,
        [x, y, z] = [Math.cos(t) * Math.sin(u), Math.sin(t), Math.cos(t) * Math.cos(u)]
      pts.push([x * s, y * high, z * s])
      nrm.push([x / s, y / high, z / s])
    }
  pts.push([0, high, 0])
  nrm.push([0, 1, 0])
  const faces = []
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n
    faces.push([i, j, n + j, n + i], [n + i, n + j, 2 * n + j, 2 * n + i], [2 * n + i, 2 * n + j, 3 * n]) // prettier-ignore
  }
  k.solid(pts, faces, { ...FOAM, smooth: 1, nrm })
}
const seeded = (s) => () => (s = (s * 16807) % 2147483647) / 2147483647
export const solids = [{ x: at.x, z: at.z, r: 0.66 }]
export const box = { x: at.x + 0.15, z: at.z + 0.05, a: 0, w: 0.85, d: 0.7, h: 0.95 }

export function still(k) {
  const tin = { c: '#a9bcc6', ink: '#3f5866' }
  k.cyl(0, 0, 0, 0.5, 0.62, 0.5, 14, tin)
  k.cyl(0, 0.34, 0, 0.6, 0.61, 0.07, 14, { c: '#7f97a4', ink: '#3f5866', w: 0.5 })
  const q = seeded(5)
  for (let i = 0; i < 7; i++) {
    const a = 1.6 + q() * 4,
      r = Math.sqrt(q()) * 0.4
    k.ball(Math.cos(a) * r, 0.5 + q() * 0.1, Math.sin(a) * r, 0.11 + q() * 0.08, FOAM)
  }
}
const bar = (k) => {
  k.soft(0, 0.13, 0, 0.3, 0.13, 0.19, 0.45, { c: '#ff9ec4', ink: '#a33a68', n: 11, m: 6 })
  k.ball(-0.14, 0.27, 0.05, 0.065, FOAM)
  k.ball(0.09, 0.28, -0.04, 0.085, FOAM)
}
/** One stone's foam, no higher than a wheel (HG-1703). */
const onStone = (k, i) => {
  const q = seeded(91 + i * 37)
  for (let j = 0; j < 5; j++) {
    const r = 1.62 + 1.6 * Math.sqrt((j + q() * 0.8) / 5),
      a = ((i + 0.14 + 0.72 * q()) / STONES) * TAU,
      s = 0.28 + q() * 0.13
    k.push()
      .move(Math.cos(a) * r, s * 0.3, Math.sin(a) * r)
      .ry(q() * 3)
    blob(k, s)
    k.pop()
  }
}
const beard = (k) => {
  for (const [x, y, r] of [
    [0, 0, 0.17],
    [-0.17, 0.07, 0.13],
    [0.17, 0.07, 0.13],
    [-0.08, -0.13, 0.12],
    [0.09, -0.14, 0.12],
    [0, -0.24, 0.09],
  ])
    k.ball(x, y, 0, r, { ...FOAM, n: 6 })
}
const suds = (k) => {
  const q = seeded(8)
  for (let i = 0; i < 14; i++) {
    const a = q() * TAU,
      y = 0.15 + q() * 1.05,
      r = 0.5 - y * 0.18
    k.ball(Math.cos(a) * r, y, Math.sin(a) * r, 0.16 + q() * 0.14, FOAM)
  }
  for (const [y, r] of [
    [1.42, 0.24],
    [1.72, 0.16],
    [1.92, 0.09],
  ])
    k.ball(0, y, 0.05, r, FOAM)
}

export function make({ many, onAster, calm, play, keep, player, crew, dare }) {
  const soap = onAster(bar),
    foam = many(onStone, STONES),
    beards = many(beard, EDGE.length + 1),
    lather = onAster(suds),
    drift = many(
      (k, i) => k.ball(0, 0, 0, 0.1 + (i % 4) * 0.035, { ...FOAM, n: 9, m: 6, c: '#dff3ff' }),
      6,
    )
  const wet = Array.from({ length: STONES }, () => ({ high: 0, goal: 0, wait: 0 })),
    loose = Array.from({ length: 6 }, () => ({ t: 9 })),
    bearded = [],
    m = new THREE.Matrix4(),
    spot = new THREE.Vector3(),
    size = new THREE.Vector3(),
    turn = new THREE.Quaternion(),
    UP = new THREE.Vector3(0, 1, 0)
  let now = NEW,
    flying = null,
    bathing = false,
    clean = 0, // how much of the lather is on AST-3R
    act,
    me = null
  lather.visible = false
  const around = [SQUARE.x, 1.6, SQUARE.z + 1]
  const wear = (w) => {
    if (bearded.length <= EDGE.length && !bearded.includes(w)) bearded.push(w)
  }
  /** Somebody by the foam looks at it, but never with their back to the player. */
  const facing = (w) => {
    const to = Math.atan2(SQUARE.x - w.x, SQUARE.z - w.z) - crew.yaw()
    return crew.yaw() + Math.max(-0.7, Math.min(0.7, Math.atan2(Math.sin(to), Math.cos(to))))
  }
  const come = (w, to) => {
    if (!act.take(w)) return
    act.send(
      w,
      to,
      () => {
        w.face = facing(w)
        w.waveT = 1.6
        w.mood = 'glad'
        w.moodT = 60
        act.after(0.5, () => wear(w)) // once they have turned round
      },
      { v: 3 },
    )
  }
  let looking = 0
  const grow = () => {
    for (let i = 0; i < now.foam; i++) {
      const s = wet[ORDER[i]]
      if (s.goal) continue
      s.goal = 1
      s.wait = calm ? 0 : (i % 8) * 0.05
    }
    play('foam', Math.log2(now.foam))
    if (!calm)
      for (let i = 0; i < Math.min(loose.length, now.foam + 1); i++)
        loose[i] = { t: -i * 0.14, a: Math.random() * TAU, r: 1.6 + Math.random() * 1.4, v: 0.8 + Math.random() } // prettier-ignore
    const sophie = crew.person(SOPHIE)
    if (now.foam === 1) {
      act.noise('fizz', around, true)
      if (sophie) {
        act.after(0.8, () => act.say(sophie, 'It’s working! Splash it again!'))
        if (act.take(sophie))
          act.send(sophie, FRONT, () => (sophie.face = facing(sophie)), { v: 3.2 })
      }
    }
    const wanted = lookers(now.foam)
    if (wanted > looking)
      for (const w of act.near(SQUARE.x, SQUARE.z, 24, { most: wanted - looking }))
        come(w, EDGE[looking++])
    if (now.foam === STONES / 2 && sophie) act.say(sophie, 'Half the square!')
    if (full(now)) bath(sophie)
  }
  const bath = (sophie) => {
    bathing = true
    play('cheer')
    if (sophie) {
      wear(sophie)
      act.hop(sophie)
      act.say(sophie, 'The WHOLE square! You did it!')
    }
    const hypatia = crew.person(HYPATIA)
    let met = false
    const meet = () => {
      if (met) return
      met = true
      const { x, z } = hypatia
      hypatia.face = Math.atan2(me.x - x, me.z - z)
      if (Math.hypot(me.x - x, me.z - z) > 4) {
        act.say(hypatia, 'Look at all these bubbles!')
        act.after(2.6, sink)
        return
      }
      act.say(hypatia, 'Who else wants a bubble bath?', 2.6)
      act.after(1.8, () => {
        play('hello')
        player('glad', 1.6)
        act.noise('BEEP!', [me.x, me.y + 1.5, me.z], true)
      })
      act.after(2.7, () => scrub(hypatia))
    }
    act.after(1.4, () => {
      if (!hypatia || !act.take(hypatia)) return act.after(2, sink)
      const a = Math.atan2(hypatia.x - me.x, hypatia.z - me.z)
      act.send(hypatia, [me.x + Math.sin(a) * 1.5, me.z + Math.cos(a) * 1.5], meet, { v: 3.4 })
      act.after(9, meet)
    })
  }
  const sink = () => {
    for (const s of wet) s.goal = 0
    bearded.length = 0
    act.after(3, () => {
      keep(FOUND)
      act.stop()
    })
  }
  const scrub = (hypatia) => {
    lather.visible = true
    const go = (i) => {
      if (i < 5) {
        play('foam', i % 3)
        act.noise('scrub', [me.x, me.y + 1.7, me.z], i === 0)
        if (!calm && !me.path.length) me.face = (me.face ?? me.dir) + 1.7
        act.after(0.6, () => go(i + 1))
        return
      }
      act.over(
        0.6,
        (t) => (clean = 1 - t),
        () => (lather.visible = false),
      )
      play('pop')
      player('glad', 4)
      for (let i = 0; i < 5; i++)
        act.after(i * 0.24, () => act.noise('✦', [me.x, me.y + 0.5 + (i % 3) * 0.4, me.z]))
      act.say(hypatia, 'There. Squeaky clean.', 2.8)
      sink()
    }
    act.over(0.4, (t) => (clean = t))
    go(0)
  }
  const fetch = () =>
    act.roll(beside, () => {
      if (now.soap !== 'tub') return
      act.start()
      now = take(now)
      me.face = Math.atan2(at.x - me.x, at.z - me.z)
      play('pop')
      player('glad', 1.6)
    })
  const atFountain = () =>
    act.roll(SPLASH, () => {
      if (now.soap === 'tub' || flying || bathing) return
      me.face = Math.atan2(SQUARE.x - me.x, SQUARE.z - me.z)
      player('glad', 1)
      act.start()
      const first = now.soap === 'carried'
      if (!first) {
        now = splash(now)
        play('splash')
        act.noise('splash', around)
        grow()
        return
      }
      const from = ON_HEAD[1] + me.y
      now = { ...splash(now), foam: 0 }
      flying = [me.x, from, me.z]
      const [x, , z] = flying
      act.over(
        0.55,
        (t) =>
          (flying = [
            x + (SQUARE.x + 0.5 - x) * t,
            from + Math.sin(t * Math.PI) * 1.2 - t * 0.5,
            z + (SQUARE.z + 0.5 - z) * t,
            t * 7,
          ]),
        () => {
          flying = null
          now = { ...now, foam: 1 }
          play('plop')
          act.noise('plop', around, true)
          grow()
        },
      )
    })
  const splashing = () => now.soap !== 'tub'
  const put = (set, i, x, y, z, s = 1, high = 1, a = 0) =>
    set.put(i, m.compose(spot.set(x, y, z), turn.setFromAxisAngle(UP, a), size.set(s, s * high, s)))
  return {
    ready() {
      act = crew.act({
        id: 'bubble-trouble',
        child: SOPHIE,
        dare,
        answer: () =>
          bathing
            ? 'Ha ha ha!'
            : now.soap === 'tub'
              ? 'Where would you find some soap?'
              : now.soap === 'carried'
                ? 'Soap! Now, where does it go?'
                : 'Splash it again!',
        end() {
          // the foam sinks by itself (HG-1706)
          for (const s of wet) Object.assign(s, { goal: 0, wait: 0 })
          now = NEW
          flying = null
          bathing = false
          bearded.length = 0
          looking = 0
          lather.visible = false
        },
      })
    },
    touch(who) {
      me = who
      if (now.soap === 'tub') {
        fetch()
        return 'AST-3R goes to fetch the soap from the washtub.'
      }
      if (bathing) return ''
      atFountain()
      return now.soap === 'carried'
        ? 'AST-3R takes the soap to the fountain.'
        : 'AST-3R splashes at the fountain.'
    },
    /** The fountain is this one's while AST-3R has the soap, and while there is foam (HG-1702). */
    claims(id) {
      if (id !== 'penny-frog' || !splashing()) return false
      if (!bathing) atFountain()
      return true
    },
    boxes() {
      const own = { ...box, y: at.y }
      if (!splashing()) return [own]
      return [
        { x: SQUARE.x, z: SQUARE.z, a: 0, w: 1.25, d: 1.25, y: 0, h: 1.7 },
        ...wet.flatMap(({ goal }, i) => {
          const a = ((i + 0.5) / STONES) * TAU
          return goal
            ? [{ x: SQUARE.x + Math.cos(a) * 2.4, z: SQUARE.z + Math.sin(a) * 2.4, a: -a, w: 0.85, d: 0.42, y: 0, h: 0.4 }] // prettier-ignore
            : []
        }),
      ]
    },
    step(t, dt, who) {
      me = who
      // the soap: on the tub, where it hops a little, on AST-3R's head, or on its way
      soap.visible = now.soap !== 'in' || !!flying
      if (flying) {
        soap.position.set(...flying)
        soap.rotation.set(flying[3] ?? 0, 0, 0)
      } else if (now.soap === 'carried') {
        crew.hero.localToWorld(soap.position.set(...ON_HEAD))
        soap.rotation.set(0, crew.hero.rotation.y, 0)
      } else {
        const hop = calm ? 0 : Math.max(0, Math.sin(t * 1.7)) ** 10 * 0.17
        soap.position.set(at.x + ON_TUB[0], at.y + ON_TUB[1] + hop, at.z + ON_TUB[2])
        soap.rotation.set(0, 0.6, 0)
      }
      wet.forEach((s, i) => {
        if ((s.wait -= dt) <= 0 && s.high !== s.goal) {
          const by = dt / (s.goal ? 0.5 : 1.4)
          s.high = s.goal ? Math.min(1, s.high + by) : Math.max(0, s.high - by)
        }
        // it rises a little too far, and settles
        const high = s.high * (1 + (s.goal ? Math.sin(s.high * Math.PI) * 0.3 : 0))
        if (s.high > 0) put(foam, i, SQUARE.x, 0.01, SQUARE.z, 1, high)
        else foam.put(i, null)
      })
      loose.forEach((b, i) => {
        b.t += dt
        if (b.t < 0 || b.t > 2.6 || b.r === undefined) return drift.put(i, null)
        put(drift, i, SQUARE.x + Math.cos(b.a) * b.r + Math.sin(b.t * 3 + i) * 0.1, 0.5 + b.t * b.v, SQUARE.z + Math.sin(b.a) * b.r) // prettier-ignore
      })
      const yaw = crew.yaw()
      for (let i = 0; i <= EDGE.length; i++) {
        const w = bearded[i],
          round = w && w.dir - yaw
        // nobody's beard shows from behind
        if (!w?.fig.visible || Math.cos(round) < 0.15) {
          beards.put(i, null)
          continue
        }
        const s = w.spec.size ?? 1,
          low = w.spec.chair ? 0.3 : 0,
          { x, y, z } = w.fig.position,
          over = Math.sin(round) * 0.16 * s
        put(beards, i, x + Math.sin(yaw) * 0.5 + Math.cos(yaw) * over, y + 1.3 * s - low, z + Math.cos(yaw) * 0.5 - Math.sin(yaw) * over, s, 1, yaw) // prettier-ignore
      }
      if (lather.visible) {
        lather.position.copy(crew.hero.position)
        lather.rotation.y = crew.hero.rotation.y
        lather.scale.setScalar(Math.max(0.01, clean))
      }
    },
  }
}
