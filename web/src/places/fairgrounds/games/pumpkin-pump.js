import {
  feet,
  floats,
  MOST,
  OWN,
  puff,
  SAID,
  say,
  size,
} from '../../../town-games/pumpkin-pump/pumpkin.ts'
import { FOUND, read } from '../../../town-games/found.ts'
import { digits } from '../../cogsworth/games/digits.js'
import { clamp } from '../../town/copies.js'
import { C } from '../../town/parts.js'
import { GARDENER } from '../days.js'
import { SPOTS, YAW } from '../land.js'
import { FAIR } from '../parts.js'
// The giant pumpkin, the bellows it is pumped up with, and Luther, who can't believe it (specs/games/w04-fairgrounds.md FF-1001 to FF-1005). The pumpkin
// is the town's own (../sights.js), and the inchworm on it goes wherever it goes (./inchworm.js). What is here is the pump, the pole it is
// measured with, and the ribbon.
export { read }
const S = SPOTS.pumpkin,
  POLE = S.pole,
  PUMP = SPOTS.pump,
  STAND = PUMP.from,
  /** From the pumpkin's middle to its right and to the player's side, in the usual view, to where that is in the town. */
  seen = (right, near) => [
    S.x + right * Math.cos(YAW) + near * Math.sin(YAW),
    S.z - right * Math.sin(YAW) + near * Math.cos(YAW),
  ],
  /** How high the pumpkin is without its stalk, and so how high one of its feet is. */
  HIGH = S.h * 0.94,
  HOLD = GARDENER[0], // where Luther measures, beside the pole
  OFF = GARDENER[4], // where Luther goes: to the other vegetables
  UNDER = seen(-1.45, 1.75), // where Luther holds the ribbon
  LOOK = [seen(0.1, 4.2), seen(1.35, 4.6)], // and where those stand who come to see
  LUTHER = 'luther',
  AWAY = 3.6, // as near as this Luther is right beside it
  LOW = 0.08, // the bellows' foot
  HIGH_UP = 0.6, // and the bellows on it, which go down to half
  ALONE = 90
export const FOOT = HIGH / OWN
/** As high as a roof. */
export const UP = 2.5
export const at = { x: PUMP.x, z: PUMP.z }
export const solids = [
  { x: PUMP.x, z: PUMP.z, r: 0.2 },
  { x: POLE.x, z: POLE.z, r: 0.17 },
]
export const box = { x: PUMP.x, z: PUMP.z, a: YAW, w: 0.34, d: 0.34, h: 0.85 }

export function still(k) {
  // the bellows' foot, and a fat hose on the grass round the end of the bench
  k.push().ry(YAW)
  k.cyl(0, 0, 0, 0.3, 0.3, LOW, 12, { c: '#c98d4c', ink: '#5a3518', w: 0.8 })
  const hose = [[-0.2, 0.06, -0.14], [-0.3, 0.06, -0.75], [-0.52, 0.06, -1.25], [-0.85, 0.06, -1.55], [-1, 0.07, -1.95], [-1.25, 0.16, -2.15]] // prettier-ignore
  hose
    .slice(1)
    .forEach((to, i) =>
      k.rod(hose[i], to, 0.055, 5, { c: i % 2 ? '#fff6dc' : '#7cc7e8', ink: FAIR.blueI, w: 0.6 }),
    )
  k.pop()
  // the pole, in feet from the ground up
  k.push().move(POLE.x - at.x, 0, POLE.z - at.z).ry(YAW) // prettier-ignore
  const [W, n] = [0.21, 8]
  k.box(0, 0, 0, 0.62, 0.06, 0.42, { c: '#c98d4c', ink: '#5a3518', w: 0.8, edge: 0 })
  k.box(0, 0, 0, W * 2, n * FOOT + 0.1, 0.07, { c: FAIR.cream, ink: FAIR.ink, w: 0.8, edge: 0 })
  for (let i = 1; i <= n; i++) {
    const y = i * FOOT
    if (i % 2) k.face([[-W, y - FOOT], [W, y - FOOT], [W, y], [-W, y]], 0.037, '#fbd98a') // prettier-ignore
    k.seg([-W, y, 0.04], [W, y, 0.04], FAIR.ink, 0.7)
    digits(k, i, 0, y - FOOT / 2, 0.042, FOOT * 0.66, FAIR.ink, 0.8)
  }
  k.pop()
}

export function make({ add, town, calm, play, keep, player, crew }) {
  const y0 = town.height(S.x, S.z),
    { pumpkin } = town,
    /** The bellows, in folds like a concertina's, and the soft round pad on top. */
    folds = add((k) => {
      // one wide fold on another, green and cream
      for (let i = 0; i < 3; i++)
        k.lathe(0, i * 0.2, 0, [[0.15, 0], [0.34, 0.1], [0.15, 0.2]], 9, { c: i % 2 ? '#fff6dc' : '#63b06c', ink: '#2c6a3a', w: 0.8 }) // prettier-ignore
    }),
    pad = add((k) => {
      k.cyl(0, 0, 0, 0.3, 0.28, 0.1, 12, { c: '#fbc23f', tc: '#ffe08a', ink: '#7d4a0c', w: 0.8 })
    }),
    /** What slides on the pole, down to the pumpkin's top. */
    arm = add((k) => {
      k.box(0, -0.06, 0, 0.54, 0.16, 0.14, { c: FAIR.red, ink: FAIR.redI, w: 0.7, edge: 0 })
      k.box(0.93, 0, 0, 1.4, 0.07, 0.1, { c: FAIR.red, ink: FAIR.redI, w: 0.7, edge: 0 })
    }),
    vine = add((k) => {
      k.path([[0, 0.3, 0], [0.1, -0.2, 0.05], [-0.1, -0.6, 0.08], [0.1, -1, 0.04], [-0.02, -1.35, 0.1], [0.12, -1.45, 0.1]], C.leafD, 2) // prettier-ignore
      for (const [x, y, z, a] of [[0.2, -0.42, 0.05, 0], [-0.22, -0.72, 0.08, 1], [0.24, -1.05, 0.05, 2], [-0.16, -1.3, 0.1, 3]]) // prettier-ignore
        k.at(x, y, z, (k) => k.ry(a).ball(0, 0, 0, 0.17, { c: a % 2 ? C.leafL : C.leaf, ink: C.leafI, n: 6, m: 3, sy: 0.4, w: 0.7 })) // prettier-ignore
    }),
    /** From Luther's hand, 1 high and 1 across. */
    ribbon = add((k) => {
      const p = Array.from({ length: 11 }, (_, i) => [i / 10, i / 10 + Math.sin((i / 10) * Math.PI * 2) * 0.09, 0]) // prettier-ignore
      k.path(p, FAIR.blueI, 2.6)
      k.path(p.map(([x, y]) => [x, y, 0.03]), '#7db4f5', 1.5) // prettier-ignore
    })
  folds.position.set(PUMP.x, y0 + LOW, PUMP.z)
  pad.position.copy(folds.position)
  arm.rotation.y = YAW
  arm.position.set(POLE.x, y0, POLE.z)
  const hand = seen(-1.15, 1.85),
    knot = seen(-0.62, 1.15), // where it is tied, low on the side of the pumpkin
    trail = seen(0.55, 1.35)
  ribbon.position.set(hand[0], y0 + 1.05, hand[1])
  ribbon.visible = vine.visible = false
  let act = null,
    me = null,
    puffs = 0,
    /** Where Luther is in all this: about their own day, beside the pumpkin, gone, on the way back; or the pumpkin is up, or coming down. */
    phase = 'day',
    want = false, // a tap waits to be a puff
    there = false, // AST-3R is at the pump
    innocent = false,
    pumping = false,
    alone = 0,
    part = 0, // of the story: what was to come after belongs to one part of it
    lookers = [],
    tied = false,
    told = false // the prize has been given: found, whenever it ends from here on
  /** How high it is drawn in feet, how far up it floats, how far the arm is up the pole, and how far the handle is down; and where each is going. */
  const now = { high: OWN, up: 0, arm: OWN, push: 0 },
    to = { high: OWN, up: 0, arm: OWN, push: 0 }
  let wobble = 0,
    age = 0
  const luther = () => {
    const w = crew.person(LUTHER)
    return w && (w.lent === act || act.take(w)) ? w : null
  }
  const far = (w) => Math.hypot(w.x - S.x, w.z - S.z)
  const isAway = () => {
    if (phase !== 'day' && phase !== 'gone') return false
    const w = crew.person(LUTHER)
    return !w || far(w) > AWAY
  }
  const later = (secs, f) => {
    const mine = part
    act.after(secs, () => mine === part && f())
  }
  /** Somebody gets there, or is as near as they come in so many seconds. */
  const arrive = (w, where, how, most, then) => {
    const mine = part
    let done = false
    const once = () => {
      if (done || mine !== part) return
      done = true
      then()
    }
    act.send(w, where, once, how)
    act.after(most, once)
  }
  const toward = (w, { x, z }) => Math.atan2(x - w.x, z - w.z)
  /**
   * Said up to the left of them, where neither the pole nor the pumpkin is; before their feet where a small window has no room there;
   * or over it all on a screen that is higher than wide.
   */
  const speaks = (w, text, secs) => {
    const a = crew.yaw(),
      tall = innerHeight > innerWidth,
      small = innerWidth < 740,
      high = to.up + to.high * FOOT + 1.1
    const [x, y, z] = tall ? [S.x, high, S.z] : small ? [w.x, -1.1, w.z] : [w.x - 4.4 * Math.cos(a), 2.1, w.z + 4.4 * Math.sin(a)] // prettier-ignore
    act.say({ x, y: y0 + y - 2.5, z, spec: { name: w.spec.name } }, text, secs)
  }
  const glad = (w, secs) => Object.assign(w, { mood: 'glad', moodT: secs })

  /* ───────── the pump ───────── */
  const reach = () => {
    there = true
    tend()
  }
  /** AST-3R is at the pump and has been asked for a puff. */
  const tend = () => {
    if (!want || !there || pumping) return
    if (Math.hypot(me.x - STAND[0], me.z - STAND[1]) > 0.7) {
      want = there = false // called away
      return
    }
    if (isAway()) return pump()
    if (innocent) return
    // looks at the sky
    innocent = true
    me.face = YAW + 0.5
    player('curious', 3)
    act.tell('AST-3R leans on the pump and looks at the sky.')
    for (const [secs, text] of [[0.3, '♪'], [1, '♫']]) act.after(secs, () => act.noise(text, [me.x, me.y + 1.5, me.z])) // prettier-ignore
    if (phase === 'day') leaves()
  }
  const leaves = () => {
    const w = luther()
    phase = 'beside'
    if (!w) return void (phase = 'day') // somebody else has them just now
    w.path = []
    w.face = toward(w, me)
    later(0.8, () => speaks(w, 'Watch my pumpkin for me, Aster?', 2.6))
    later(3.2, off)
  }
  const off = () => {
    phase = 'gone'
    const w = luther()
    if (w) act.send(w, OFF, () => (w.face = YAW + 2.4), { v: 2.5 })
  }
  const pump = () => {
    want = innocent = false
    pumping = true
    alone = 0
    part++
    puffs = puff(puffs, true)
    me.face = toward(me, PUMP)
    if (!calm) me.tip = 0.28 // leans on it
    to.push = 1
    play('steam')
    act.noise('Pffff!', [PUMP.x, y0 + 1.3, PUMP.z], true)
    crew.tell(say(puffs))
    later(0.3, () => {
      to.push = 0
      to.high = feet(puffs)
      wobble = 1
      play('boing')
    })
    later(0.9, () => {
      pumping = false
      if (floats(puffs)) lift()
      else comes()
    })
  }

  /* ───────── Luther ───────── */
  const comes = () => {
    phase = 'back'
    const w = luther()
    // indoors or lent to somebody: it is pumped up without them
    if (!w) return later(1.5, () => (phase = 'gone'))
    arrive(w, [...HOLD], { v: 2.7, face: toward({ x: HOLD[0], z: HOLD[1] }, S) }, 7, () => {
      to.arm = feet(puffs)
      play('slide')
      later(0.7, () => {
        glad(w, 3)
        if (!calm) act.hop(w)
        speaks(w, SAID[feet(puffs)], 2.8)
        for (const l of lookers) glad(l, 6)
        if (puffs === MOST - 1) play('laugh')
      })
      later(3.3, () => {
        fetch()
        off()
      })
    })
  }
  /** One more who comes to see. */
  const fetch = () => {
    const place = LOOK[lookers.length]
    if (!place) return
    const [w] = act.near(S.x, S.z, 45, { most: 1 })
    if (!w || !act.take(w)) return
    lookers.push(w)
    act.send(w, place, () => Object.assign(w, { face: toward(w, S), mood: 'glad', moodT: 90 }), { v: 3.2 }) // prettier-ignore
  }

  /* ───────── up, and down again ───────── */
  const lift = () => {
    phase = 'up'
    act.start()
    to.up = UP
    play('shine')
    player('curious', 5)
    const w = luther()
    later(1.2, () => {
      act.tell('Everybody looks up. Ooooh!')
      lookers.forEach((l, i) => act.after(i * 0.5, () => act.noise('Ooooh!', [l.x, l.y + 2.2, l.z], true))) // prettier-ignore
      if (!lookers.length) act.noise('Ooooh!', [me.x, me.y + 1.6, me.z], true)
    })
    const prize = () => {
      tied = !!w
      told = true
      play('cheer')
      player('glad', 4)
      if (!w) return
      glad(w, 9)
      speaks(w, 'First prize for the highest pumpkin!', 4.2)
      for (const l of lookers) {
        act.hop(l)
        l.waveT = 2.4
      }
      later(2.2, () => {
        play('laugh')
        act.noise('ha ha!', [w.x, w.y + 2.1, w.z])
      })
    }
    if (w) arrive(w, UNDER, { v: 2.9, face: YAW + 0.5 }, 8, () => later(calm ? 0.1 : 0.6, prize))
    else later(5, prize)
    later(17, sink)
  }
  const sink = () => {
    part++
    phase = 'down'
    want = false
    act.start()
    sighs()
    const w = luther(),
      last = () => {
        if (!w) return act.stop()
        if (told) keep(FOUND)
        glad(w, 4)
        w.waveT = 1.4
        wobble = 0.5
        speaks(w, 'There, there. What a day you’ve had.', 3.4)
        later(3.6, () => act.stop())
      }
    act.tell('The pumpkin sighs, and sinks down to its own place and its own size.')
    if (w)
      arrive(w, UNDER, { v: 2.6, face: YAW + 0.5 }, 7, () => later(now.up > 1 ? 4 : 1.2, last)) // prettier-ignore
    else later(5, last)
  }
  const sighs = () => {
    tied = false
    Object.assign(to, { high: OWN, up: 0, arm: OWN, push: 0 })
    play('sigh')
    act.noise('Pfffff…', [S.x, y0 + now.up + now.high * FOOT, S.z], true)
  }

  /* ───────── how it all stands ───────── */
  const move = (dt) => {
    for (const [what, rate] of [['high', 5], ['arm', 7], ['push', 14]]) // prettier-ignore
      now[what] += (to[what] - now[what]) * (calm ? 1 : 1 - Math.exp(-dt * rate * (to[what] < now[what] && what === 'high' ? 0.25 : 1))) // prettier-ignore
    const rest = to.up - now.up
    now.up += calm ? rest : Math.sign(rest) * Math.min(Math.abs(rest), Math.min(0.85, 0.12 + Math.abs(rest) * 1.3) * dt) // prettier-ignore
    wobble = calm ? 0 : Math.max(0, wobble - dt / 1.1)
    age += dt
    const { high, wide } = size(now.high),
      air = clamp(now.up / 0.6),
      shake = Math.sin(wobble * 22) * wobble * 0.05,
      turn = calm || !to.up ? 0 : dt * 0.35 * air
    pumpkin.scale.set(wide * (1 + shake), high * (1 - shake), wide * (1 + shake))
    pumpkin.position.y = y0 + now.up + (calm ? 0 : Math.sin(age * 1.5) * 0.06 * air)
    // it turns in the sun, and the shorter way back as it sinks
    const a = pumpkin.rotation.y + turn
    pumpkin.rotation.y = to.up ? a : Math.atan2(Math.sin(a), Math.cos(a)) * (calm ? 0 : Math.exp(-dt * 1.6)) // prettier-ignore
    folds.scale.y = 1 - now.push / 2
    pad.position.y = y0 + LOW + HIGH_UP * folds.scale.y
    arm.position.y = y0 + now.arm * FOOT
    vine.visible = now.up > 0.5
    vine.position.set(trail[0], pumpkin.position.y + 0.45, trail[1])
    vine.rotation.y = YAW + (calm ? 0 : Math.sin(age * 1.1) * 0.25)
    ribbon.visible = tied
    if (!tied) return
    const [dx, dz] = [knot[0] - hand[0], knot[1] - hand[1]]
    ribbon.rotation.y = -Math.atan2(dz, dx)
    ribbon.scale.set(Math.hypot(dx, dz), pumpkin.position.y - y0 + 0.5 - 1.05, 1)
  }
  return {
    ready() {
      act = crew.act({
        id: 'pumpkin-pump',
        quiet: ALONE + 40, // it sinks before that
        end() {
          if (told) keep(FOUND)
          if (puffs && phase !== 'down') sighs()
          for (const w of lookers) w.moodT = 0
          part++
          puffs = alone = 0
          phase = 'day'
          want = there = innocent = pumping = tied = told = false
          lookers = []
        },
      })
    },
    touch(who) {
      me = who
      if (phase === 'up' || phase === 'down') {
        player('glad', 1.5)
        return phase === 'up' ? 'The pumpkin floats in the air.' : ''
      }
      act.start()
      alone = 0
      want = true
      if (Math.hypot(me.x - STAND[0], me.z - STAND[1]) < 0.5) {
        reach()
        return ''
      }
      there = false // it may have been, and sent away since
      act.roll([...STAND], reach)
      return 'AST-3R goes to the pump beside the giant pumpkin.'
    },
    /** While there is air in the pumpkin, or AST-3R is at the pump for it, a tap on it is a puff (FF-1005). */
    claims(id) {
      if (id !== 'inchworm' || !act?.on || !me || (!puffs && !there)) return false
      const said = this.touch(me)
      if (said) crew.tell(said)
      return true
    },
    /** The bellows breathe. */
    stir() {
      if (act?.on) return
      play('creak')
      now.push = 0.35
    },
    step(_, dt, __, who) {
      me = who
      move(dt)
      if (!act?.on) return
      tend()
      if (phase === 'up' || phase === 'down') return
      if ((alone += dt) < ALONE) return
      if (puffs) sink()
      else act.stop()
    },
    boxes: () => [{ ...box, y: y0 }],
  }
}
