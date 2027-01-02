import { FOUND, read } from '../../../town-games/found.ts'
import {
  begin,
  beep,
  later,
  leave,
  NEW,
  struck,
  TURN,
} from '../../../town-games/thirteen-oclock/noon.ts'
import { PITCH } from '../../hearthbake/figures.js'
import { clamp, ease } from '../../town/copies.js'
import { backToTheCogs, onTooth } from '../days.js'
import { COG, FACE, TOWER } from '../land.js'
// Noon at the clock tower, and one beep too many (specs/games/w04-cogsworth.md CG-1101 to CG-1104). It has nothing of its own in the
// town: it is played with the clock, whoever is about, and AST-3R's beep.
export { read }
const [S, N] = [Math.sin(TOWER.a), Math.cos(TOWER.a)]
/** From the tower's own right and front to where that is in the town. */
const w = (u, v) => [TOWER.x + u * N + v * S, TOWER.z - u * S + v * N]
const [X, Z] = w(0, 0.3)
export const at = { x: X, z: Z }
/** Where AST-3R goes to hear it, when it is asked for by name. */
export const SPOT = [-14.7, -14.3]
/** Where those who come to set their watches stop, and Evelyn, on a tooth of the clock's own cog: each with the way to the door clear. */
export const SEATS = [[-10.4, -18], [-10.4, -14.9], [-17.4, -14], [-18.6, -12.2]] // prettier-ignore
export const TOOTH = 20
const HERS = w(0.5, 2.9), // where Elsie comes to, before her door and to the side of it
  EVELYN = 'evelyn',
  ELSIE = 'clock',
  YOU = 'So it’s YOU! Go on, ring it yourself.',
  ASIDE = 5.5, // how far beside the clock a stroke is drawn that would be under what is said before the door
  COMES = 27, // from how far people come
  EARSHOT = 15, // how near AST-3R has to be for the town to take a beep for the clock's
  TAU = Math.PI * 2
/** How far up the screen from AST-3R the foot of the tower is, in the usual view. */
const up = (me) => ((me.x - X + me.z - Z) * Math.SQRT1_2) * Math.sin(PITCH) // prettier-ignore
/** The clock can be seen from there, on a phone held either way (CG-1101). */
export const inSight = (me) =>
  up(me) > -2 && up(me) < 3.6 && Math.abs(me.x - X - (me.z - Z)) * Math.SQRT1_2 < 6.5
/** A pocket watch that says noon. */
const watch = () => {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
  for (const [k, v] of [['viewBox', '-20 -27 40 47'], ['width', 34], ['height', 40]]) svg.setAttribute(k, v) // prettier-ignore
  const ticks = Array.from({ length: 12 }, (_, i) => {
    const [s, c] = [Math.sin((i * TAU) / 12), Math.cos((i * TAU) / 12)]
    return `M${(s * 10.4).toFixed(1)} ${(-c * 10.4).toFixed(1)}L${(s * 12.4).toFixed(1)} ${(-c * 12.4).toFixed(1)}`
  }).join('')
  svg.innerHTML = `<g fill="none" stroke="#4a2318" stroke-linecap="round"><circle cy="-22" r="3.600" stroke-width="2.400"/><circle r="17" fill="#f2bd35" stroke-width="2.600"/><circle r="13.600" fill="#fffdf4" stroke-width="1.600"/><path d="${ticks}" stroke-width="1.400"/><path d="M0 0V-7" stroke-width="4"/><path d="M0 2V-11" stroke="#d9503a" stroke-width="2"/></g>`
  return svg
}

export function make({ town, calm, play, keep, player, crew, dare }) {
  const { clock } = town
  let noon = NEW,
    act = null,
    me = null,
    due = null, // seconds until it gets to be noon, once the clock can be seen: null if it isn't to
    fun = false, // what comes after a thirteenth
    sway = 0,
    dial = null, // where the hands go, and back: { from, by, t, home }
    own = 0, // what the hour hand shows in the tower's own time
    hour = 0, // and what it shows while it is out of it
    here = [], // who came
    places = new Map() // and where each of them is to stand
  const person = (id) => crew.person(id)
  /* ---- the clock ---- */
  /** Whole hours go by in a whirl: the long hand never goes round more than twice. */
  const turnHands = (home) => {
    const from = dial ? hour : own,
      to = home ? own : 0
    dial = { from, by: (((to - from) % 12) + 12) % 12 || 12, t: 0, home }
  }
  const hands = (dt) => {
    own = (-clock.hour.rotation.z * 12) / TAU // the tower has just set it
    if (!dial) return
    dial.t += dt
    const u = calm ? 1 : ease(clamp(dial.t / (TURN - 0.1)))
    hour = (dial.from + dial.by * u) % 12
    if (dial.home && u === 1) return void (dial = null)
    const rounds = Math.min(2, Math.floor(dial.by)) + (dial.by % 1)
    clock.hour.rotation.z = (-hour * TAU) / 12
    clock.minute.rotation.z = -((dial.from % 1) + rounds * u) * TAU
  }
  /** Over its face, or as far up the tower as a phone on its side still shows. */
  const overClock = () => [X, clamp(1 + (5.1 - up(me)) / Math.cos(PITCH), 2.4, FACE.y - 0.6), Z]
  /** Or clear of somebody speaking before the door: to the right of it, or up by its hands in a window that is higher than wide. */
  const clearOf = () => {
    const a = crew.yaw()
    return innerHeight > innerWidth
      ? [X, FACE.y + 1, Z]
      : [X + Math.cos(a) * ASIDE, overClock()[1], Z - Math.sin(a) * ASIDE]
  }
  const stroke = (text, at = overClock()) => {
    play('strike')
    sway = 1
    act.noise(text, at, true)
  }
  /* ---- the people ---- */
  const all = () => [...here, person(ELSIE), person(EVELYN)].filter((w) => w?.lent === act)
  const toClock = (w) => (w.face = Math.atan2(X - w.x, Z - w.z))
  /** They turn to somewhere, but never with their back to the player. */
  const turnTo = (w, x, z) => {
    const a = Math.atan2(x - w.x, z - w.z) - crew.yaw()
    w.face = crew.yaw() + Math.max(-0.8, Math.min(0.8, Math.atan2(Math.sin(a), Math.cos(a))))
  }
  const feels = (w, mood, secs) => Object.assign(w, { mood, moodT: secs })
  const comes = (w) => {
    w.cool = 40 // they are looking at the clock, not at AST-3R
    act.send(w, places.get(w), () => toClock(w), { v: w.spec.chair ? 2.6 : 2.9 })
  }
  const gather = () => {
    const taken = new Set(),
      come = (w, to) => {
        if (!act.take(w)) return false
        places.set(w, to)
        comes(w)
        return true
      }
    for (const w of act.near(X, Z, COMES, { most: SEATS.length })) {
      const seat = SEATS.filter(
        (s) => !taken.has(s) && Math.hypot(s[0] - me.x, s[1] - me.z) > 1.4,
      ).sort((a, b) => Math.hypot(a[0] - w.x, a[1] - w.z) - Math.hypot(b[0] - w.x, b[1] - w.z))[0]
      if (seat && come(w, seat)) {
        taken.add(seat)
        here.push(w)
      }
    }
    const evelyn = person(EVELYN)
    if (evelyn && come(evelyn, onTooth(COG.clock, TOOTH)) && evelyn.leap)
      evelyn.leap = { to: [1e3, 1e3], far: 1 } // down from the jump she was in the middle of
    const elsie = person(ELSIE)
    if (elsie) act.take(elsie)
  }
  const start = () => {
    act.start()
    noon = begin(noon)
    fun = false
    due = null
    clock.noon = true
    turnHands(false)
    if (!here.length) gather()
    for (const w of all()) {
      if (w.path.length) continue
      const to = places.get(w)
      // whoever was still on the way when it struck thirteen stopped there, and now comes the rest of it
      if (to && Math.hypot(to[0] - w.x, to[1] - w.z) > 0.3) comes(w)
      else toClock(w)
    }
  }
  /** Somebody who came says it; if nobody did, then Elsie. */
  const wonders = (i) => {
    const who = here.filter((w) => w.lent === act)
    return who[i % Math.max(1, who.length)] ?? person(ELSIE) ?? person(EVELYN)
  }
  const puzzled = (times) => {
    fun = true
    act.start()
    player('curious', 3)
    act.after(0.6, () => act.noise('13', [me.x, me.y + 2.2, me.z], true))
    all().forEach((w, i) => {
      w.path = []
      w.then = null
      w.waveT = w.hold = 0
      toClock(w)
      if (w.id === EVELYN) return void feels(w, 'glad', 30) // who knows
      feels(w, 'hm', 30)
      act.after(1 + i * 0.14, () =>
        act.noise('?', [w.x, w.y + 2.3 * (w.spec.size ?? 1), w.z], true),
      )
    })
    const watches = times > 1
    if (watches)
      act.after(2.1, () => {
        for (const w of all()) {
          turnTo(w, me.x, me.z)
          if (w.id !== EVELYN) act.think(w, watch(), 2.3)
        }
      })
    const said = watches ? 4.5 : 2.2
    act.after(said, () => {
      const one = wonders(times - 1)
      for (const w of all())
        if (w === one) turnTo(w, me.x, me.z)
        else turnTo(w, one.x, one.z)
      if (one) act.say(one, watches ? 'Thirteen AGAIN?' : 'Was that… thirteen?', 2.8)
    })
    act.after(said + 2.9, laugh)
    act.after(said + 7, () => {
      fun = false
      if (inSight(me)) start()
      else act.stop()
    })
  }
  const laugh = () => {
    play('laugh')
    player('glad', 3)
    all().forEach((w, i) => {
      feels(w, 'glad', 4)
      act.after(i * 0.2, () => {
        act.hop(w)
        act.noise('ha ha!', [w.x, w.y + 2.3 * (w.spec.size ?? 1), w.z])
      })
    })
    const evelyn = person(EVELYN)
    if (evelyn) act.after(1.5, () => act.say(evelyn, 'Hee hee! Again! Again!', 2.4))
  }
  const caught = () => {
    act.start()
    act.after(0.6, () => act.noise('13', [me.x, me.y + 2.2, me.z], true))
    const elsie = person(ELSIE)
    act.after(0.9, () => {
      for (const w of all()) {
        w.path = []
        w.then = null
        turnTo(w, me.x, me.z)
        feels(w, 'glad', 30)
        w.waveT = 30
      }
      play('laugh')
      player('glad', 4)
      // with nobody there to say it, it is said from her door
      act.say(elsie ?? [HERS[0], 2.5, HERS[1]], YOU, 4)
      if (!elsie || elsie.lent !== act || Math.hypot(me.x - HERS[0], me.z - HERS[1]) < 1.3) return
      elsie.waveT = 0
      act.send(elsie, HERS, () => {
        turnTo(elsie, me.x, me.z)
        elsie.waveT = 30
      })
    })
  }
  const rung = () => {
    keep(FOUND) // whoever goes off while Elsie says it has played it to its end
    play('cheer')
    for (const w of all()) act.hop(w)
    act.say(person(ELSIE) ?? [HERS[0], 2.5, HERS[1]], 'Ha! Same time tomorrow?', 3)
    act.after(3.2, () => act.stop())
  }
  const missed = () => {
    for (const w of here) act.give(w)
    here = []
    const evelyn = person(EVELYN)
    if (evelyn) {
      turnTo(evelyn, me.x, me.z)
      act.say(evelyn, 'Next time, beep after twelve.', 3.4)
    }
    act.after(3.5, () => act.stop())
  }
  const ring = () => {
    // while Elsie speaks, and when Elsie is about to
    if (crew.said().includes(YOU) || noon.ringing < 1) stroke('BONG', clearOf())
    else stroke('BONG')
    player('glad', 1.2)
  }
  const heard = ({ x, z }) => {
    if (!act.on || Math.hypot(x - X, z - Z) > EARSHOT) return false
    const { noon: next, was } = beep(noon)
    noon = next
    if (was === 'early') {
      // after the hello that any beep gets
      const evelyn = person(EVELYN)
      if (evelyn) act.after(0.5, () => act.say(evelyn, 'Not yet!', 1.6))
      return false
    }
    if (was === 'thirteen') puzzled(noon.times)
    else if (was === 'caught') caught()
    else if (was === 'stroke') ring()
    else return fun
    return true
  }
  return {
    ready() {
      act = crew.act({
        id: 'thirteen-oclock',
        child: EVELYN,
        dare,
        answer: () =>
          noon.ringing
            ? 'Beep, beep, beep!'
            : fun
              ? 'Hee hee hee!'
              : noon.at !== null
                ? struck(noon) < 12
                  ? 'Shh! Wait for twelve.'
                  : 'Now! Beep now!'
                : me && !inSight(me)
                  ? 'Come to the clock! It’s nearly noon.'
                  : undefined,
        end() {
          noon = leave(noon)
          fun = false
          clock.noon = false
          if (dial) turnHands(true)
          const [evelyn, elsie] = [person(EVELYN), person(ELSIE)]
          for (const w of [...here, evelyn, elsie]) if (w) w.waveT = 0
          here = []
          places.clear()
          if (evelyn) backToTheCogs(evelyn)
        },
      })
      // it gets to be noon once she has dared the player, by herself or because she was tapped (CG-1101)
      const dares = act.dare
      act.dare = () => {
        dares()
        if (noon.at === null && !noon.ringing && !fun) due = 1.8
      }
      crew.beeped(heard)
    },
    touch(who) {
      me = who
      if (act.on) return ''
      due = 0
      if (!inSight(me)) act.roll(SPOT)
      return 'It is nearly noon, and the clock is about to strike twelve.'
    },
    /** The clock's face is this one's meanwhile, and the mouse stays at home (CG-1101). */
    claims(id) {
      if (id !== 'mouse-and-clock' || !act?.on) return false
      if (noon.ringing) ring()
      else player('curious', 1.2)
      return true
    },
    boxes: () => [],
    step(_, dt, who) {
      me = who
      hands(dt)
      if (sway > 0) {
        sway = Math.max(0, sway - dt * 0.5)
        if (!calm) clock.swing = Math.max(clock.swing, sway)
      }
      if (!act) return
      // not while the mouse is up there
      if (due !== null && !act.on && inSight(me) && !clock.mouse && (due -= dt) <= 0) start()
      if (!act.on) return
      const was = noon
      noon = later(noon, dt)
      const [a, b] = [struck(was), struck(noon)]
      if (b > a) stroke(String(b))
      if (was.at !== null && noon.at === null) missed()
      if (was.ringing && !noon.ringing) rung()
    },
  }
}
