import * as THREE from 'three'
import {
  ALL,
  begin,
  HUNDRED,
  layers,
  lose,
  next,
  ring,
} from '../../../town-games/lost-count/count.ts'
import { FOUND, read } from '../../../town-games/found.ts'
import { C } from '../../town/parts.js'
import { CRATE, THOUSAND } from '../land.js'
// Zu, a thousand crates to count, and the bell beside them (specs/games/w04-port-ledger.md PG-801 to PG-806). The crates themselves
// are the town's (../town.js).
export { read }
/** The bell, on its post. */
export const at = { x: 9.6, z: 26.1 }
const ZU = 'counting',
  EUPHEMIA = 'euphemia',
  // how near Zu, or the crates, AST-3R hears Zu counting, and is heard
  HEARS = { zu: 9, crates: 5.5 },
  EACH = 1.5, // seconds to a number
  SIDE = CRATE * 10,
  LOW = 0.12, // the pallet they stand on
  HANG = 1.72, // where the bell hangs from
  ARM = 0.42,
  TURN = -Math.PI / 4, // the arm reaches to the side of the usual view, so that the bell shows beside its post
  // where those who come to look stop: to either side of the crates, and not in front of them
  LOOK = [
    [5.1, 21],
    [7.3, 28.4],
    [4.2, 23.6],
  ],
  BRASS = { c: '#fbc84a', ink: '#7d4a0c' },
  LIT = { c: '#ffd650', tc: '#ffe88f', ink: '#a06a12' }
export const solids = [{ x: at.x, z: at.z, r: 0.24 }]
export const box = { x: at.x, z: at.z, a: 0, w: 0.5, d: 0.5, h: 2.05 }
const REST = [at.x + Math.cos(TURN) * ARM, at.z - Math.sin(TURN) * ARM]

export function still(k) {
  const wood = { c: '#a8693a', ink: C.woodI }
  k.box(0, 0, 0, 0.5, 0.1, 0.5, { c: '#f6ecd6', ink: '#8a6a45' })
  k.push().ry(TURN)
  k.box(0, 0.1, 0, 0.17, 1.82, 0.17, wood)
  k.box(ARM / 2 + 0.06, HANG + 0.03, 0, ARM + 0.36, 0.11, 0.13, wood)
  k.rod([0.05, HANG - 0.26, 0], [0.24, HANG + 0.05, 0], 0.035, 6, { ...wood, w: 0.6 })
  k.pop()
  k.ball(0, 2.02, 0, 0.11, { ...BRASS, n: 10, m: 6, w: 0.8 })
}
/** The bell, hanging from where it turns. */
const bell = (k) => {
  k.cyl(0, -0.1, 0, 0.035, 0.035, 0.1, 6, { ...BRASS, w: 0.6 })
  k.lathe(0, -0.66, 0, [[0.34, 0], [0.285, 0.09], [0.225, 0.29], [0.175, 0.45], [0.07, 0.56]], 18, BRASS) // prettier-ignore
  k.ball(0, -0.69, 0, 0.085, { c: '#7d4a0c', n: 8, m: 5, flat: 1 })
}
/** A layer of a hundred crates, lit: it goes round the one that is there. */
const layer = (k, i) => {
  const s = SIDE + 0.04,
    h = s / 2 + 0.004,
    top = i < 9 ? CRATE : CRATE + 0.03
  k.box(0, 0, 0, s, top, s, LIT)
  for (let j = 1; j < 10; j++) {
    const d = (j - 5) * CRATE
    for (const e of [-h, h]) {
      k.seg([d, 0, e], [d, CRATE, e], LIT.ink, 0.4)
      k.seg([e, 0, d], [e, CRATE, d], LIT.ink, 0.4)
    }
    if (i < 9) continue
    k.seg([d, top + 0.004, -h], [d, top + 0.004, h], LIT.ink, 0.4)
    k.seg([-h, top + 0.004, d], [h, top + 0.004, d], LIT.ink, 0.4)
  }
}
const TEN = ALL / HUNDRED

export function make({ add, many, town, calm, play, keep, player, crew, dare }) {
  const ringer = add(bell),
    lit = many(layer, TEN),
    lights = Array.from({ length: TEN }, () => ({ on: false, t: 9 })),
    m = new THREE.Matrix4(),
    spot = new THREE.Vector3(),
    size = new THREE.Vector3(),
    flat = new THREE.Quaternion()
  let now = begin(Math.random()),
    wait = 0, // seconds until Zu says the next
    heard = false, // Zu was counting out loud a moment ago
    again = false, // Zu says the one they went back to, and not the one after it
    after = 0, // how far Zu has got with the thousand after this one; 0 while it is still this one
    bit = 9, // since the last time it was lost
    swing = 9,
    high = 0,
    idle = 0, // how long the bell has waited to be rung
    crowd = [], // those who have come to look
    act,
    me = null
  ringer.position.set(REST[0], at.y + HANG, REST[1])
  ringer.rotation.order = 'YXZ'
  const zu = () => crew.person(ZU)
  const near = (p, w = zu()) =>
    (w && Math.hypot(p.x - w.x, p.z - w.z) < HEARS.zu) ||
    Math.hypot(p.x - THOUSAND.x, p.z - THOUSAND.z) < HEARS.crates
  const mood = (w, how, secs) => w && Object.assign(w, { mood: how, moodT: secs })
  /** A number from Zu. A screen reader is told the first of them, and not one every second and a half after it. */
  const number = (w, n) => {
    if (!heard) return void act.say(w, String(n), EACH)
    const words = document.createElement('span')
    words.textContent = String(n)
    words.style.cssText = 'display:block;padding:0 4px;font-size:18px;line-height:1.2'
    act.think(w, words, EACH)
  }
  const sway = (much) => {
    swing = 0
    high = much
  }
  const chime = () => {
    play('bell')
    sway(0.62)
    act.noise('DING!', [REST[0], at.y + 2.3, REST[1]], true)
  }
  const light = (n) =>
    lights.forEach((l, i) => {
      if (l.on === i < n) return
      l.on = i < n
      l.t = calm ? 9 : l.on ? 0 : (i - TEN + 1) * 0.07 // and out from the top down
    })
  const fresh = () => {
    now = begin(Math.random())
    wait = 0
    again = heard = false
    idle = 0
  }
  const facing = (w) => {
    const to = Math.atan2(THOUSAND.x - w.x, THOUSAND.z - w.z) - crew.yaw()
    return crew.yaw() + Math.max(-0.7, Math.min(0.7, Math.atan2(Math.sin(to), Math.cos(to))))
  }
  /** Everyone near comes to look (PG-803). */
  const gather = () => {
    for (const w of act.near(THOUSAND.x, THOUSAND.z, 20, { most: LOOK.length - crowd.length })) {
      if (!act.take(w)) continue
      const to = LOOK[crowd.length]
      crowd.push(w)
      const come = () => {
        w.face = facing(w)
        mood(w, 'glad', 60)
      }
      act.send(w, to, come, { v: 2.8 })
    }
  }
  /** Zu has lost count (PG-802). */
  const lost = () => {
    if (bit < 1) return // Zu is only just saying so
    act.start()
    now = lose(now)
    bit = 0
    again = now.lost === 1
    const w = zu()
    if (now.who === 'bell') {
      play('laugh')
      light(layers(now))
      if (w) {
        mood(w, 'glad', 4)
        act.hop(w)
        act.say(w, 'You count, then! Ring in the hundreds.', 4.2)
      }
      player('glad', 2)
      idle = 0
      gather()
      return
    }
    mood(w, 'hm', 2.4)
    if (w) act.say(w, now.lost === 1 ? 'Six hundred and… bother!' : 'Six hundred. Again.', 2.5)
    wait = 2.5
    player('puzzled', 1.8)
  }
  /** A hundred more (PG-803, PG-804). */
  const more = () => {
    act.start()
    now = ring(now)
    idle = 0
    chime()
    light(layers(now))
    const w = zu()
    if (now.who === 'bell') {
      if (w) act.say(w, `${now.n}!`, 2.4)
      mood(w, 'glad', 2.4)
      player('glad', 1.2)
      return
    }
    play('cheer')
    player('glad', 4)
    if (!calm) lights.forEach((l, i) => (l.t = -i * 0.08))
    if (w) {
      w.waveT = 2.2
      act.hop(w)
      act.say(w, 'One THOUSAND!', 2.6)
    }
    // and whoever has come by since
    for (const o of [...crowd, ...act.near(THOUSAND.x, THOUSAND.z, 9)]) {
      act.hop(o)
      o.waveT = 2.2
    }
    for (let i = 0; i < 6; i++)
      act.after(
        0.2 + i * 0.22,
        () =>
        act.noise('✦', [THOUSAND.x + ((i % 3) - 1) * 1.1, at.y + 2.6 + (i % 2) * 0.5, THOUSAND.z + 1.2 - (i % 3)]), // prettier-ignore
      )
    act.after(2.8, () => {
      const z = zu()
      mood(z, 'glad', 3)
      if (z) act.say(z, 'Best helper I’ve had all day.', 3)
    })
    act.after(6.2, () => {
      keep(FOUND)
      act.stop()
      after = 1
    })
  }
  const pressed = () => {
    if (now.who === 'done') {
      chime()
      return
    }
    if (now.who === 'bell') more()
    else lost()
  }
  // the bell is the dock's own: a tap on it rings it, and no more (PG-805), until it is asked for
  ;(town.answers ??= []).push({
    id: 'dock-bell',
    at,
    boxes: () => [{ ...box, y: at.y }],
    touch() {
      chime()
      return 'The brass bell by the crates rings.'
    },
  })
  return {
    ready() {
      act = crew.act({
        id: 'lost-count',
        child: EUPHEMIA,
        dare,
        answer: () =>
          now.who === 'done' || after
            ? 'A whole thousand!'
            : now.who === 'bell'
              ? 'Ring it again!'
              : now.lost
                ? 'Ha! Beep again!'
                : null,
        end() {
          light(0)
          crowd = []
          bit = 9
          fresh()
        },
      })
      crew.beeped((from) => {
        if (after || !near(from)) return false
        pressed()
        return true
      })
    },
    claims(id) {
      if (id !== 'dock-bell' || now.who !== 'bell') return false
      if (me && !me.path.length) me.face = Math.atan2(at.x - me.x, at.z - me.z)
      more()
      return true
    },
    touch() {
      if (now.who === 'zu') {
        play('knock')
        act.noise('tok', [THOUSAND.x - 0.6, at.y + 2.9, THOUSAND.z + 0.6])
      }
      if (!after) pressed()
      return ''
    },
    /** The crates. */
    boxes: () => [{ x: THOUSAND.x, z: THOUSAND.z, a: 0, w: SIDE / 2, d: SIDE / 2, y: at.y, h: LOW + SIDE }], // prettier-ignore
    stir() {
      if (swing > 2) sway(0.16)
    },
    step(_, dt, who) {
      me = who
      bit += dt
      swing += dt
      const w = zu()
      if (now.who === 'bell') {
        // it rocks a little until it is rung, and Zu asks once more
        const was = idle
        idle += dt
        if (Math.floor(idle / 2.5) > Math.floor(was / 2.5) && swing > 2) sway(0.2)
        if (was < 11 && idle >= 11 && w) act.say(w, 'Go on, ring it!', 3)
      } else if (now.who === 'zu' && (wait -= dt) <= 0) {
        wait = EACH
        const loud = w && near(me, w) && !(w.said > 0)
        if (after) {
          // the next thousand, from one; a while later Zu is well into it
          if (after > 20) {
            after = 0
            fresh()
          } else {
            if (loud && after < 10) number(w, after)
            heard = true
            after++
          }
        } else {
          if (!again) now = next(now)
          again = false
          if (loud) number(w, now.n)
          heard = loud
        }
      }
      const fade = Math.max(0, 1 - swing / 2.4)
      ringer.rotation.set(calm ? 0 : Math.sin(swing * 9) * high * fade * fade, TURN, 0)
      lights.forEach((l, i) => {
        l.t += dt
        if (!l.on && l.t > 0) return lit.put(i, null)
        const pop = l.on && l.t > 0 && l.t < 0.45 ? Math.sin((l.t / 0.45) * Math.PI) * 0.05 : 0
        lit.put(i, m.compose(spot.set(THOUSAND.x, at.y + LOW + i * CRATE, THOUSAND.z), flat, size.set(1 + pop, 1, 1 + pop))) // prettier-ignore
      })
    },
  }
}
