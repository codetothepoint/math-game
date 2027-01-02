import * as THREE from 'three'
import { FOUND, read } from '../../../town-games/found.ts'
import {
  cut,
  hot,
  over,
  SAYS,
  SLICES,
  take,
  WHOLE,
  wide,
} from '../../../town-games/pizza-thief/slices.ts'
import { disc } from '../../../drawing/kit.js'
import { clamp, ease, put } from '../../town/copies.js'
import { spotFrame } from '../town.js'
// Hypatia's own pizza, warm from the oven, on a small table by the counter (specs/games/w04-hearthbake.md HG-2001 to HG-2006).
export { read }
const shop = spotFrame(-6.1, -13.2, 0.2),
  TAU = Math.PI * 2,
  PART = TAU / SLICES,
  HYPATIA = 'pizza',
  HIGH = 0.68, // the table's top
  TOP = HIGH + 0.045, // and the plate's
  R = 0.6, // a whole pizza's crust, from the middle
  BIG = 1.15, // the one she brings out at the end, beside that
  HUMS = 5.4, // seconds of each
  LOOKS = 3.2,
  NEAR = 11, // how far off AST-3R hears her hum
  [X, Z] = shop.w(1.45, 1.9)
export const at = { x: X, z: Z }
/** Where AST-3R takes a slice, and where it rolls back to with it. */
export const beside = [X + 1.28, Z - 0.2]
const BACK = [X + 1.9, Z + 0.55],
  OVEN = shop.w(1.6, 0.35),
  // where those who are hungry stand: round the table, and not in front of it
  ROUND = [
    [X - 1.05, Z + 0.95],
    [X + 1.35, Z - 0.35],
    [X + 1.15, Z + 2.25],
  ],
  CRUST = { c: '#e6a552', ink: '#7d4a0c', w: 0.7 },
  CHEESE = '#fbd05a',
  MILK = { c: '#ffffff', ink: '#5f7690', w: 0.7 },
  PUFFS = 6,
  WISPS = 3
export const solids = [{ x: X, z: Z, r: 0.62 }]
export const box = { x: X, z: Z, a: 0, w: 0.7, d: 0.7, h: 1.05 }

export function still(k) {
  const wood = { c: '#b9743c', ink: '#5e3112' }
  k.lathe(0, 0, 0, [[0.32, 0], [0.26, 0.06], [0.07, 0.12], [0.07, HIGH - 0.08]], 10, wood) // prettier-ignore
  k.cyl(0, HIGH - 0.07, 0, 0.66, 0.69, 0.07, 22, { c: '#63b06c', tc: '#8fcb8a', ink: '#2c6a3a' })
  // a plate as wide as a whole pizza, so that what is gone from it shows
  k.cyl(0, HIGH, 0, 0.6, 0.64, 0.04, 22, { c: '#fff8ea', tc: '#fff8ea', ink: '#8a6a45', w: 0.7 })
  k.path(
    disc(0.58, 22).map(([x, z]) => [x, HIGH + 0.045, z]),
    '#e0564a',
    0.9,
    true,
  )
}
/** One slice of eight, its point in the middle of the pizza and its crust toward z. */
const slice = (k, i) => {
  const half = PART / 2,
    ROWS = 3,
    arc = (r) =>
      Array.from({ length: ROWS + 1 }, (_, j) => {
        const a = half - (j / ROWS) * PART
        return [Math.sin(a) * r, Math.cos(a) * r]
      }),
    rim = arc(R),
    lip = arc(R * 0.84)
  const shape = [[0, 0], ...rim]
  k.solid(
    [...shape.map(([x, z]) => [x, 0, z]), ...shape.map(([x, z]) => [x, 0.045, z])],
    [
      [0, 1, 2, 3, 4].map((j) => j + 5).reverse(),
      ...[0, 1, 2, 3, 4].map((j) => [j, 5 + j, 5 + ((j + 1) % 5), (j + 1) % 5]),
    ],
    { ...CRUST, c: (f) => (f ? CRUST.c : CHEESE) },
  )
  // the crust stands up round it
  k.solid(
    [
      ...rim.map(([x, z]) => [x, 0.02, z]),
      ...rim.map(([x, z]) => [x, 0.09, z]),
      ...lip.map(([x, z]) => [x, 0.05, z]),
    ],
    [0, 1, 2].flatMap((j) => [
      [j + 1, j, j + 4, j + 5],
      [j + 5, j + 4, j + 8, j + 9],
    ]),
    { ...CRUST, flat: 1 },
  )
  for (const a of [half, -half])
    k.seg([0, 0.052, 0], [Math.sin(a) * R * 0.97, 0.052, Math.cos(a) * R * 0.97], '#a8641c', 0.5)
  k.path(lip.map(([x, z]) => [x, 0.06, z]), '#c98532', 0.5) // prettier-ignore
  const [x, z] = i % 2 ? [0.05, 0.38] : [-0.06, 0.34]
  k.floor(disc(0.085, 8, x, z), 0.053, '#8d2a1c')
  k.floor(disc(0.067, 8, x, z), 0.056, '#e25a41')
  k.floor(disc(0.035, 5, -x * 0.5, 0.18), 0.053, i % 2 ? '#4f9a4a' : '#e25a41')
}
/** The one with the pepper. */
const pepper = (k) => {
  slice(k, 1)
  k.push().move(0, 0.12, 0.14).rx(1.35).size(1.35)
  k.lathe(0, 0, 0, [[0.02, -0.08], [0.06, 0], [0.085, 0.13], [0.06, 0.21], [0.001, 0.23]], 9, { c: '#f01f1f', ink: '#7a0d12', w: 0.8 }) // prettier-ignore
  k.pop()
  k.rod([0, 0.1, 0.43], [0.06, 0.19, 0.53], 0.028, 5, { c: '#3f9a46', ink: '#1e5a2a', w: 0.6 })
}
/** What she cuts it with: a wheel on a handle, its foot at the middle of the wheel's edge. */
const cutter = (k) => {
  k.push().move(0, 0.13, 0)
  k.slab(disc(0.13, 12), -0.012, 0.012, { c: '#dfe8ee', ink: '#4b6070', w: 0.7 })
  k.rod([0, 0, 0], [-0.3, 0.26, 0], 0.035, 6, { c: '#e0564a', ink: '#64170f', w: 0.7 })
  k.pop()
}
const mug = (k) => {
  k.cyl(0, 0, 0, 0.1, 0.12, 0.24, 12, { ...MILK, c: '#8fc7e8', tc: '#fffef8' })
  k.path([[0.12, 0.19, 0], [0.2, 0.17, 0], [0.2, 0.07, 0], [0.11, 0.05, 0]], '#5f7690', 1.6) // prettier-ignore
}
/** A curl of steam, a line as a cartoon draws it. */
const wisp = (k) =>
  k.path(
    Array.from({ length: 8 }, (_, i) => [Math.sin(i * 1.05) * 0.045, i * 0.05, 0]),
    '#ffffff',
    1.5,
  )
const puff = (k) => k.ball(0, 0, 0, 0.15, { c: '#ffffff', ink: '#9fb4c4', w: 0.7, n: 8, m: 5 })
/** The lamp on AST-3R's tail, gone red. */
const glow = (k) => k.ball(0, 0, 0, 0.15, { c: '#ff3b2f', ink: '#8f1410', w: 0.8, n: 10, m: 6 })

export function make({ add, many, onAster, calm, play, keep, player, crew, town }) {
  const pieces = many(slice, SLICES),
    last = many(pepper, 1),
    steam = many(wisp, WISPS),
    puffs = many(puff, PUFFS),
    glowing = onAster(glow),
    onTop = { plain: onAster((k) => slice(k, 0)), hot: onAster(pepper) }, // the slice on AST-3R's head
    wheel = add(cutter),
    milk = add(mug)
  const m = new THREE.Matrix4(),
    spot = new THREE.Vector3(),
    size = new THREE.Vector3(),
    turn = new THREE.Quaternion(),
    UP = new THREE.Vector3(0, 1, 0),
    FRONT = Math.atan2(beside[0] - X, beside[1] - Z) // the slice AST-3R takes is the one toward it
  /** One slice: on the table, unless it is somewhere else (on: 'head', or whoever holds it), and how much of it is left. */
  const fresh = () => Array.from({ length: SLICES }, () => ({ on: 'table', some: 1, up: 0 }))
  let now = WHOLE,
    bits = fresh(),
    top = null, // the slice with the pepper, while there is one
    scale = 1, // how big the pizza is
    shut = 0, // how far the seven are pushed together
    shift = 0, // where the pizza is between the oven and the table: 0 is on it
    looking = false, // she looks at it
    beat = HUMS,
    note = 0,
    busy = false, // she is saying or doing something, and it isn't the time for a slice
    aim = 0, // how far round she is: 0 her pizza, 1 her oven
    how = 'calm', // how she looks when she looks
    act,
    lamp = null, // the light on AST-3R's tail
    me = null,
    sky = 0, // AST-3R looks at the sky for so long
    red = 0, // how red its lamp is, from 0 to 1
    blow = 9, // since it blew off steam
    tale = false, // the last of it: everybody eats
    serving = false
  milk.visible = wheel.visible = false

  /* ───────── Hypatia ───────── */
  const her = () => {
    const w = crew.person?.(HYPATIA)
    return w && (!w.lent || w.lent === act) && Math.hypot(w.x - w.home[0], w.z - w.home[1]) < 0.3
      ? w
      : null
  }
  const close = () => me && Math.hypot(me.x - X, me.z - Z) < NEAR
  /** Which way she looks is shown and no more: where she stands and faces is the town's. */
  const pose = (w) => {
    const show = w.fig.show
    w.fig.show = (st, yaw, ok) => {
      // somebody passes, or AST-3R beeps: she looks round at them as anyone does
      const greets = !busy && (w.heeds > 0 || w.waveT > 0)
      if ((!act?.on && !close()) || greets || st.step !== null || !her()) return show(st, yaw, ok)
      const to = Math.atan2(X - w.x, Z - w.z),
        oven = yaw + Math.PI - 0.5,
        phi = to + (oven - to) * ease(aim) - yaw
      return show(
        { ...st, phi, wave: false, mood: aim > 0.5 ? 'calm' : how === 'calm' ? st.mood : how },
        yaw,
        ok,
      )
    }
  }
  const say = (text, secs) => {
    const w = her()
    if (w) act.say(w, text, secs)
  }
  const look = (yes, mood = 'calm') => {
    looking = yes
    how = mood
    beat = yes ? LOOKS : HUMS
    note = 0.5
  }
  const hum = () => {
    const w = her()
    if (!w || !crew.inView([w.x, 1.5, w.z])) return
    const side = note > 0.9 ? 0.5 : -0.5,
      a = crew.yaw()
    act.noise('♪', [w.x + side * Math.cos(a), town.height(w.x, w.z) + 1.75, w.z - side * Math.sin(a)], true) // prettier-ignore
  }

  /* ───────── the slices ───────── */
  const munch = (bit, where, then) => {
    play('munch')
    if (where) act.noise('Munch!', where)
    act.over(0.45, (t) => (bit.some = 1 - t), () => ((bit.on = 'gone'), then?.())) // prettier-ignore
  }
  const mouth = () => [me.x, me.y + 1.5, me.z]
  /** AST-3R has rolled back with its slice, or has been sent somewhere else with it: either way it is soon gone. */
  const eat = (bit, then) => {
    let done = false
    const go = () => {
      if (done) return
      done = true
      munch(bit, mouth(), then)
    }
    if (!me.path.length) act.roll(BACK, () => act.after(0.7, go))
    act.after(2.2, go)
  }
  const sneak = () => {
    const was = now
    now = take(now, looking)
    if (now === was) return false
    busy = true
    act.take(her())
    play('pop')
    player('glad', 1.5)
    if (over(now)) {
      top.on = 'head'
      act.tell('AST-3R takes the slice with the red pepper.')
      eat(top, burn)
      return true
    }
    bits[0].on = 'head'
    act.tell('AST-3R takes a slice while Hypatia hums.')
    eat(bits[0], () => act.after(0.7, count))
    return true
  }
  /** She looks again, and there are seven (HG-2003). */
  const count = () => {
    const words = SAYS[now.taken - 1],
      counts = now.taken === 1
    look(true, now.taken === 3 ? 'glad' : 'hm')
    if (words) act.after(0.35, () => say(words, counts ? 3.2 : 2.8))
    if (counts && !calm)
      for (let i = 1; i < SLICES; i++)
        act.after(0.4 + i * 0.3, () => {
          play('tick')
          act.over(0.26, (t) => (bits[i].up = Math.sin(t * Math.PI) * 0.1))
        })
    act.after(words ? 3.1 : 1, together)
  }
  const together = () => {
    play('slide')
    how = now.taken === 3 ? 'glad' : 'calm'
    const from = scale,
      to = wide(now)
    act.over(
      0.6,
      (t) => {
        shut = ease(t)
        scale = from + (to - from) * shut
      },
      () => act.after(0.15, () => slash(0)),
    )
  }
  /** Four times across makes eight. */
  const slash = (i) => {
    if (i === SLICES / 2) {
      wheel.visible = false
      now = cut(now)
      act.tell('Hypatia cuts the pizza in eight again. It is a little smaller.')
      if (now.taken === 1) say('There. Eight.', 2.2)
      act.after(now.taken === 1 ? 2.2 : 1.2, hot(now) ? spice : back)
      return
    }
    wheel.visible = true
    play('slice', i % 2)
    if (i === 0) {
      // from here on there are eight, each a little smaller
      bits = fresh()
      shut = 0
    }
    const a = FRONT + (i + 0.5) * PART
    act.over(
      0.34,
      (t) => {
        const r = (t - 0.5) * 2 * (R * scale)
        wheel.position.set(X + Math.sin(a) * r, at.y + TOP + 0.04, Z + Math.cos(a) * r)
        wheel.rotation.y = a - Math.PI / 2
      },
      () => slash(i + 1),
    )
  }
  const back = () => {
    busy = false
    look(false)
  }
  /** Her own slice goes on top, as she likes it: with her hottest pepper. */
  const spice = () => {
    top = { on: 'table', some: 1, up: 1 }
    how = 'glad'
    act.over(0.5, (t) => (top.up = (1 - ease(t)) * 0.9), () => play('thump')) // prettier-ignore
    act.tell('Hypatia lays her own slice on top. It has a bright red pepper on it.')
    act.after(0.5, () => say('And this one’s mine.', 2.4))
    act.after(3.2, back)
  }

  /* ───────── the pepper ───────── */
  const here = () => Math.hypot(me.x - X, me.z - Z) < 4.5
  const burn = () => {
    look(true, 'glad')
    act.over(0.7, (t) => (red = t))
    player('puzzled', 1)
    act.after(0.8, () => {
      play('steam')
      blow = 0
      act.noise('TOOT!', mouth(), true)
      act.tell('AST-3R’s lamp goes red, and steam comes out: toot!')
      player('puzzled', 1.4)
      // once round, and it ends facing the player
      if (me.path.length) return
      const turns = calm ? 1 : 4
      for (let i = 1; i <= turns; i++)
        act.after(i * 0.16, () => {
          if (!me.path.length) me.face = crew.yaw() + (i - turns) * (Math.PI / 2)
        })
    })
    act.after(2, () => {
      play('laugh')
      say('Oh! That was mine.', 1.6)
      const w = her()
      if (w) act.hop(w)
    })
    act.after(3.5, () => say('I like it HOT!', 2.4))
    act.after(5.2, pour)
  }
  /** A cup of milk: to AST-3R, or if it has gone off, on the table, and it cools down by itself. */
  const pour = () => {
    const w = her() ?? { x: X, z: Z },
      a = crew.yaw(),
      from = [w.x + Math.sin(a) * 0.5, at.y + 0.75, w.z + Math.cos(a) * 0.5]
    play('glug')
    milk.visible = true
    milk.position.set(...from)
    act.tell('Hypatia pours AST-3R a cup of milk.')
    act.after(0.8, () =>
      act.over(
        0.7,
        (t) => {
          const to = here() && !me.path.length ? lips() : [X - 0.3, at.y + HIGH, Z + 0.38],
            k = ease(t)
          milk.position.set(
            from[0] + (to[0] - from[0]) * k,
            from[1] + (to[1] - from[1]) * k + Math.sin(t * Math.PI) * 0.5,
            from[2] + (to[2] - from[2]) * k,
          )
        },
        () => {
          if (here()) play('gulp')
          act.over(1.1, (t) => (red = 1 - t))
          act.after(1.2, () => {
            milk.visible = false
            play('hello')
            player('glad', 2)
            act.noise('BEEP!', mouth(), true)
          })
          act.after(2, treat)
        },
      ),
    )
  }
  /** Before its face, and a little to the side, or it hides AST-3R. */
  const lips = () => {
    const a = crew.yaw()
    return [
      me.x + Math.sin(a) * 0.5 - Math.cos(a) * 0.5,
      me.y + 0.62,
      me.z + Math.cos(a) * 0.5 + Math.sin(a) * 0.5,
    ]
  }

  /* ───────── a pizza for everybody ───────── */
  const treat = () => {
    tale = true
    bits = fresh()
    top = null
    scale = BIG
    play('fling')
    act.over(0.8, (t) => (shift = 1 - ease(t)), () => play('thump')) // prettier-ignore
    say('Next time, just ask.', 1.9)
    act.after(2, () => say('Who’s hungry?', 2.4))
    const eaters = []
    let n = 0
    for (const w of act.near(X, Z, 15, { most: ROUND.length })) {
      if (!act.take(w)) continue
      const spot = ROUND[n++]
      act.send(
        w,
        spot,
        () => {
          const to = Math.atan2(X - w.x, Z - w.z) - crew.yaw()
          w.face =
            crew.yaw() + Math.max(-0.8, Math.min(0.8, Math.atan2(Math.sin(to), Math.cos(to))))
          Object.assign(w, { mood: 'glad', moodT: 30 })
          eaters.push(w)
          if (serving) serve(w)
        },
        { v: 3 },
      )
    }
    act.after(2.4, () => {
      if (!n) return feast(eaters)
      act.tell('People come over for a slice.')
      act.after(2.3, () => feast(eaters))
    })
  }
  /** The next slice that is still there, from every other place, so that it shows how many have gone. */
  const serve = (w) => {
    const bit = [1, 3, 5, 7].map((i) => bits[i]).find((b) => b.on === 'table')
    if (bit) bit.on = w
  }
  /** Everyone who is there has a slice, and AST-3R too. */
  const feast = (eaters) => {
    keep(FOUND)
    play('cheer')
    act.tell('Everyone has a slice, and so does AST-3R.')
    serving = true
    if (here()) bits[0].on = 'head'
    for (const w of [her(), ...eaters]) if (w) serve(w)
    player('glad', 4)
    for (let bite = 1; bite <= 3; bite++)
      act.after(0.7 + bite * 0.75, () => {
        play('munch', bite)
        bits.forEach((b) => b.on !== 'table' && b.on !== 'gone' && (b.some = 1 - bite / 3.4))
        if (bite === 2 && eaters.length) act.say(eaters.at(-1), 'Mmm!', 1.8)
        if (bite < 3) return
        serving = false
        for (const b of bits) if (b.on !== 'table') b.on = 'gone'
      })
    act.after(4.4, () => act.stop())
  }

  /* ───────── a tap ───────── */
  const innocent = () => {
    sky = 1.8
    player('curious', 1.8)
    const a = crew.yaw()
    if (!me.path.length) me.face = a
    act.noise('♪', [me.x + 0.4 * Math.cos(a), me.y + 1.5, me.z - 0.4 * Math.sin(a)])
  }
  const arrive = () => {
    if (over(now)) return
    act.start()
    if (!her()) {
      // she is over at the square, and nobody takes what they can't be caught at
      innocent()
      act.tell('The pizza smells good. Hypatia is not at her counter just now.')
      if (now === WHOLE) act.after(2, () => now === WHOLE && !busy && act.stop())
      return
    }
    me.face = Math.atan2(X - me.x, Z - me.z)
    if (!busy && sneak()) return
    innocent()
    if (!busy) {
      say('Mm-hm?', 1.7)
      beat = Math.max(0.9, Math.min(beat, 1.9))
      act.tell('AST-3R looks up at the sky.')
    }
  }

  const place = (i, x, y, z, a, long, broad = long) =>
    pieces.put(i, m.compose(spot.set(x, y, z), turn.setFromAxisAngle(UP, a), size.set(broad, long, long))) // prettier-ignore
  /** Where somebody holds a slice, on the player's side of them. */
  const hand = (w) => {
    const a = crew.yaw(),
      s = w.spec.size ?? 1,
      { x, y, z } = w.fig.position,
      aside = 0.3 * s
    return [
      x + Math.sin(a) * 0.5 + Math.cos(a) * aside,
      y + (w.spec.chair ? 0.62 : 0.86) * s,
      z + Math.cos(a) * 0.5 - Math.sin(a) * aside,
    ]
  }
  return {
    ready() {
      act = crew.act({
        id: 'pizza-thief',
        end() {
          // a whole one again, and she is back at her work (HG-2005)
          now = WHOLE
          bits = fresh()
          top = null
          scale = 1
          shut = shift = sky = red = 0
          blow = 9
          busy = tale = serving = false
          milk.visible = wheel.visible = false
          look(false)
        },
      })
      const w = crew.person(HYPATIA)
      if (w) pose(w)
      crew.hero.traverse((o) => {
        if (o.isMesh && o.material.uniforms?.g && !o.material.transparent) lamp = o
      })
    },
    touch(who) {
      me = who
      if (over(now)) {
        player('glad', 1)
        return ''
      }
      act.roll(beside, arrive)
      return 'AST-3R goes to the warm pizza by the counter.'
    },
    boxes: () => [{ ...box, y: at.y }],
    step(t, dt, who) {
      me = who
      aim = looking ? Math.max(0, aim - dt / 0.3) : Math.min(1, aim + dt / 0.3)
      if (!busy) {
        if ((beat -= dt) <= 0) look(!looking, top ? 'glad' : 'calm')
        else if (!looking && close() && Math.floor((beat + dt) / 0.95) > Math.floor(beat / 0.95)) {
          note = note > 0.9 ? 0.5 : 1
          hum()
        }
      }
      // AST-3R's head goes back to look at the sky
      if (sky > 0) {
        sky -= dt
        crew.hero.state.lean = calm ? -0.8 : Math.max(-1, crew.hero.state.lean - dt * 9)
      }
      const y = at.y + TOP,
        [cx, cy, cz] = shift
          ? [X + (OVEN[0] - X) * shift, y + 0.55 * shift + Math.sin(shift * Math.PI) * 0.25, Z + (OVEN[1] - Z) * shift] // prettier-ignore
          : [X, y, Z]
      const crown = (bit, what) => {
        crew.hero.head.localToWorld(what.position.set(0, 0.34, -0.24))
        crew.hero.head.getWorldQuaternion(what.quaternion)
        what.rotateX(0.35)
        what.scale.setScalar(bit.some)
        what.visible = true
      }
      onTop.plain.visible = onTop.hot.visible = false
      bits.forEach((bit, i) => {
        if (bit.on === 'gone' || bit.some <= 0.02) return pieces.put(i, null)
        if (bit.on === 'head') {
          crown(bit, onTop.plain)
          return pieces.put(i, null)
        }
        if (bit.on !== 'table') {
          const [hx, hy, hz] = hand(bit.on)
          return pieces.put(i, put(hx, hy, hz, crew.yaw(), bit.some, 0.75))
        }
        // seven, pushed together, are each a little wider and as much pizza as before
        const even = (i - 0.5) * (TAU / (SLICES - 1)),
          a = FRONT + i * PART + (even - i * PART) * shut,
          broad = 1 + (Math.tan(TAU / (SLICES - 1) / 2) / Math.tan(PART / 2) - 1) * shut,
          gap = 0.012
        place(i, cx + Math.sin(a) * gap, cy + bit.up, cz + Math.cos(a) * gap, a, scale, scale * broad * 0.985) // prettier-ignore
      })
      if (!top || top.on === 'gone' || top.some <= 0.02) last.put(0, null)
      else if (top.on === 'head') {
        crown(top, onTop.hot)
        last.put(0, null)
      } else last.put(0, put(X, y + 0.1 + top.up, Z, FRONT, scale * 1.05))
      // it steams
      const warm = !tale || !shift
      for (let i = 0; i < WISPS; i++) {
        const k = calm ? 0.4 : (t * 0.45 + i / WISPS) % 1,
          a = crew.yaw(),
          aside = (i - 1) * 0.2
        steam.put(i, warm ? put(X + Math.cos(a) * aside, y + 0.14 + k * 0.28, Z - Math.sin(a) * aside, a, 0.35 + Math.sin(k * Math.PI) * 0.75) : null) // prettier-ignore
      }
      // and so does AST-3R
      blow += dt
      for (let i = 0; i < PUFFS; i++) {
        const side = i % 2 ? 1 : -1,
          k = (blow - Math.floor(i / 2) * 0.16) / 1.1
        if (k < 0 || k > 1) {
          puffs.put(i, null)
          continue
        }
        const a = crew.yaw(),
          out = side * (0.35 + k * 0.75)
        puffs.put(i, put(me.x + Math.cos(a) * out, me.y + 1.05 + k * 0.5, me.z - Math.sin(a) * out, 0, clamp(0.5 + k * 1.1 - (k > 0.7 ? (k - 0.7) * 4 : 0)))) // prettier-ignore
      }
      glowing.visible = red > 0.02 && !!lamp
      if (!glowing.visible) return
      lamp.getWorldPosition(glowing.position)
      glowing.scale.setScalar(red * (calm ? 1 : 1 + Math.sin(t * 14) * 0.12))
    },
  }
}
