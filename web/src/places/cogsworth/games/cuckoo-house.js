import { closed, NEW, opens, say, tap, WHOSE } from '../../../town-games/cuckoo-house/cuckoo.ts'
import { FOUND, read } from '../../../town-games/found.ts'
import { disc } from '../../../drawing/kit.js'
import { ease } from '../../town/copies.js'
import { DARK, HOUSE, leafOf, WINDOWS } from '../cuckoo-house.js'
import { WHEEL } from '../parts.js'
// What moves on the cuckoo house (specs/games/w04-cogsworth.md CG-1201 to CG-1204): its shutters, three wooden birds on springs, and
// Vera, whose house it is. The house itself is the town's: ../cuckoo-house.js.
export { read }
const [S, N] = [Math.sin(HOUSE.a), Math.cos(HOUSE.a)]
/** From along the house's front and out from it, to the town. */
const w = (u, v) => [HOUSE.x + u * N + v * S, HOUSE.z - u * S + v * N]
const [X, Z] = w(0, -HOUSE.d / 2)
export const at = { x: X, z: Z }
const box = { x: X, z: Z, a: HOUSE.a, d: HOUSE.d / 2 + 0.25 }
/** Under the ridge, and all of it up to the eaves and a little over. */
export const BOXES = [
  { ...box, w: HOUSE.w / 4, h: HOUSE.h + HOUSE.rise + 0.2 },
  { ...box, w: HOUSE.w / 2 + 0.2, h: HOUSE.h + 0.9 },
]
/** Three to a window, like a clock that goes cuck, oo, clap: in seconds. */
export const BEAT = 0.44
const WIDE = 2.3, // how far a shutter swings
  REACH = 0.66, // how far a bird comes out
  SIZE = 1.3, // and how big it is
  ASIDE = 7.3, // how far beside the middle of the house somebody’s words are
  // each bird's colors, and its own two notes: a step down, as a cuckoo's are
  BIRDS = [
    { c: '#f2bd35', wing: '#fff3d6', ink: WHEEL.brassI, notes: [5, 4] },
    { c: '#6fb3dd', wing: '#fff3d6', ink: '#1f4a6b', notes: [3, 2] },
    { c: '#ee7f6c', wing: '#fff3d6', ink: '#6b1a14', notes: [7, 5] },
  ],
  HERS = [2, 0], // and Vera's
  VERA = {
    name: 'Vera',
    skin: 'olive',
    style: 'braid',
    hair: '#d9d4d0',
    hairLine: '#6f6863',
    hairHi: '#ffffff',
    brow: '#a39b95',
    lash: 1,
    old: 1,
    size: 0.92,
    hat: 'night',
    capCol: ['#8d7cc4', '#7463ad', '#33265e'],
    shirt: ['#d8ccf2', '#b6a5dc', '#4a3a78'],
    stripes: '#fffaf0',
    legs: ['#d8ccf2', '#b6a5dc', '#4a3a78'],
    wide: 18,
    shoe: ['#f2a0b5', '#7a2c44'],
  },
  THEIRS = WINDOWS[3],
  LOW = THEIRS.y - 1.75, // where Vera's feet are before they stand up at the window, and then
  UP = THEIRS.y - 0.78
const heart = (r, x, y) =>
  Array.from({ length: 9 }, (_, i) => {
    const t = (i / 9) * Math.PI * 2
    return [x + (r * 16 * Math.sin(t) ** 3) / 16, y + (r * (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t))) / 16] // prettier-ignore
  })
const shutter = (win, s) => (k) => {
  k.slab(leafOf(win, s, 0.04), 0, 0.05, { c: WHEEL.red, ink: WHEEL.redI, w: 0.8, edge: 0 })
  // on both its faces, since it turns
  for (const [turn, z] of [[0, 0.053], [Math.PI, 0.003]]) // prettier-ignore
    k.push().ry(turn).face(heart(win.w * 0.13, (turn ? -1 : 1) * s * win.w * 0.27, win.h * 0.5), z, WHEEL.cream).pop() // prettier-ignore
}
const bird =
  ({ c, wing, ink }) =>
  (k) => {
    const o = { c, ink, w: 0.75 }
    k.ball(0, 0, 0, 0.17, { ...o, n: 8, m: 4, sz: 1.35 })
    k.ball(0, 0.2, 0.13, 0.135, { ...o, n: 8, m: 4 })
    for (const s of [-1, 1]) {
      k.ball(s * 0.078, 0.235, 0.22, 0.028, { c: '#231512', n: 5, m: 2, flat: 1 })
      k.push().move(s * 0.16, 0.02, -0.03).ry((s * Math.PI) / 2) // prettier-ignore
      k.slab(disc(0.11, 7), 0, 0.02, { c: wing, ink, w: 0.6, edge: 0 })
      k.pop()
    }
    // a beak, a tuft and a tail
    k.rod([0, 0.19, 0.24], [0, 0.17, 0.4], 0.05, 4, { c: '#ff9a3d', ink, r1: 0.008, w: 0.6 })
    k.rod([0, 0.31, 0.11], [0, 0.43, 0.04], 0.035, 3, { ...o, r1: 0.008, w: 0.6 })
    k.slab([[-0.07, 0], [0.07, 0], [0.1, 0.06], [-0.1, 0.06]], -0.36, -0.18, { ...o, w: 0.6, edge: 0 }) // prettier-ignore
  }
/** A spring one long, along z. */
const spring = (k) => {
  const p = Array.from({ length: 21 }, (_, i) => [Math.cos((i / 20) * 25.1) * 0.075, Math.sin((i / 20) * 25.1) * 0.075, i / 20]) // prettier-ignore
  k.path(p, '#6a5a52', 1.1)
}

export function make({ add, town, calm, play, keep, crew }) {
  const house = add(() => undefined)
  house.position.set(HOUSE.x, town.height(HOUSE.x, HOUSE.z), HOUSE.z)
  house.rotation.y = HOUSE.a
  const wins = WINDOWS.map((win, i) => {
    const leaves = [1, -1].map((s) => {
      const leaf = add(shutter(win, s))
      leaf.position.set(win.x - (s * win.w) / 2, win.y, DARK + 0.005)
      house.add(leaf)
      return { leaf, s }
    })
    const it = { leaves, open: 0, opens: 0, out: 0, outs: 0, bow: 0, turn: [0, 0] }
    if (!BIRDS[i]) return it
    it.bird = add(bird(BIRDS[i]))
    it.bird.scale.setScalar(SIZE)
    it.spring = add(spring)
    it.spring.position.set(win.x, win.y + 0.34, DARK)
    house.add(it.bird, it.spring)
    return it
  })
  /** How everything stands: shutters so far open, and birds so far out. */
  const pose = () =>
    wins.forEach((win, i) => {
      for (const { leaf, s } of win.leaves) leaf.rotation.y = -s * WIDE * win.open
      if (!win.bird) return
      const { x, y } = WINDOWS[i],
        out = ease(win.out)
      win.bird.visible = win.spring.visible = win.open > 0.2 && win.out > 0
      win.bird.position.set(x, y + 0.34, DARK + 0.1 + out * REACH)
      win.bird.rotation.set(win.bow * 0.45 - win.turn[1] * out, win.turn[0] * out, 0)
      win.spring.scale.z = Math.max(0.05, out * REACH - 0.06)
    })
  pose()
  let state = NEW,
    act = null,
    me = null,
    peek = 0
  /** Somewhere beside the house, as it is looked at now, or over its roof where there is no room: no window is under what is said. */
  const beside = () => {
    const a = crew.yaw(),
      by = (d) => [X + Math.cos(a) * d, 2, Z - Math.sin(a) * d],
      side = [1, -1].find((s) => crew.inView(by(s * (ASIDE + 3.4)), 10))
    return side ? by(side * ASIDE) : [X, HOUSE.h + HOUSE.rise + 0.5, Z]
  }
  const speaks = (text, secs) => {
    const [x, y, z] = beside()
    act.say({ x, y: y - 2.5, z, spec: { name: VERA.name } }, text, secs)
  }
  const shut = () => {
    for (const win of wins) Object.assign(win, { opens: 0, outs: 0, bow: 0, turn: [0, 0] })
  }
  const open = (i) => {
    play('clack')
    Object.assign(wins[i], { opens: 1, outs: 1 })
  }
  const shuts = (i) => {
    play('clack')
    Object.assign(wins[i], { opens: 0, outs: 0 })
  }
  /** Cuck, oo, and in again. */
  const cuckoo = (i, then) => {
    const { x, y, h } = WINDOWS[i],
      { notes } = BIRDS[i],
      [nx, nz] = w(x, 0.5)
    open(i)
    act.after(0.14, () => {
      play('bottle', notes[0])
      wins[i].bow = 1
      act.noise('Cuckoo!', [nx, y + h + 0.1, nz], true)
    })
    act.after(0.14 + BEAT, () => {
      play('bottle', notes[1])
      wins[i].bow = 1
    })
    act.after(BEAT * 2.4, () => shuts(i))
    act.after(BEAT * 3, then)
  }
  /** The one who lives here, in a nightcap. */
  const vera = (then) => {
    const [x, z] = w(THEIRS.x, 0.2),
      it = act.someone(VERA, { x, y: LOW, z, phi: crew.yaw() }),
      stand = (from, to, then) => act.over(0.3, (t) => (it.y = from + (to - from) * ease(t)), then)
    const [sx, sz] = w(THEIRS.x, 0)
    it.fig.setDoor({ p: [sx, sz], y: THEIRS.y - 0.06, a: HOUSE.a, w: THEIRS.w, h: THEIRS.h + 0.06, sill: true }) // prettier-ignore
    it.fig.children[0].visible = false // no shadow on the wall
    it.mood = 'glad'
    open(3)
    stand(LOW, UP)
    act.after(0.3, () => {
      play('bottle', HERS[0])
      speaks('Cuckoo!', 1.7)
    })
    act.after(0.3 + BEAT, () => play('bottle', HERS[1]))
    act.after(2.3, () => {
      if (me) {
        // round to AST-3R, but never with their back to the player
        const a = Math.atan2(me.x - x, me.z - z) - crew.yaw()
        it.phi = crew.yaw() + Math.max(-0.8, Math.min(0.8, Math.atan2(Math.sin(a), Math.cos(a))))
      }
      speaks('Oh! Good morning! Is it that late?', 3.8)
    })
    act.after(3.5, () => {
      for (const i of [0, 1, 2]) {
        open(i)
        const [dx, dy] = [THEIRS.x - WINDOWS[i].x, THEIRS.y - WINDOWS[i].y]
        wins[i].turn = [Math.sign(dx) * 0.75, dy * 0.3]
      }
    })
    act.after(4.5, () => {
      keep(FOUND)
      play('laugh')
      act.tell('All three cuckoos look round at Vera and laugh, and Vera laughs and waves.')
      it.wave = true
      for (const i of [0, 1, 2])
        act.after(i * 0.25, () => {
          const [nx, nz] = w(WINDOWS[i].x, 0.5)
          if (i !== 1) act.noise('ha ha!', [nx, WINDOWS[i].y + WINDOWS[i].h, nz]) // the middle one's would be over Vera
          for (const n of [0, 1, 2]) act.after(n * 0.3, () => (wins[i].bow = 1))
        })
    })
    act.after(7.6, () => {
      it.wave = false
      for (const i of [0, 1, 2]) shuts(i)
      stand(UP, LOW, () => {
        it.gone()
        shuts(3)
        act.after(0.5, then)
      })
    })
  }
  /** One time: as many windows as it is the time for, one after another. */
  const run = () => {
    act.start()
    const go = ([i, ...rest]) => {
      if (i === undefined) done()
      else if (WHOSE[i] === 'bird') cuckoo(i, () => go(rest))
      else vera(() => go(rest))
    }
    go(opens(state.time))
  }
  const done = () => {
    for (const win of wins) win.turn = [0, 0]
    state = closed(state)
    if (state.going) {
      crew.tell(say(state.time))
      run()
    } else if (!state.time) act.stop()
  }
  return {
    ready() {
      act = crew.act({
        id: 'cuckoo-house',
        quiet: 60,
        end() {
          state = NEW
          shut()
        },
      })
    },
    touch(who) {
      me = who
      const was = state
      state = tap(was)
      if (was.going) {
        act.start()
        return 'The house is still going, and will go again after that.'
      }
      run()
      return say(state.time)
    },
    /** Now and then a pair of shutters opens a crack, and shuts again. */
    stir() {
      if (act?.on) return
      play('tick')
      peek = 0.7
    },
    step(_, dt) {
      if (peek > 0) peek -= dt
      let moved = false
      wins.forEach((win, i) => {
        const to = { open: Math.max(win.opens, i === 1 && peek > 0 ? 0.28 : 0), out: win.outs }
        for (const [what, secs] of [
          ['open', 0.14],
          ['out', 0.2],
        ]) {
          // prettier-ignore
          if (win[what] === to[what]) continue
          const by = calm ? 1 : dt / secs
          win[what] = win[what] < to[what] ? Math.min(to[what], win[what] + by) : Math.max(to[what], win[what] - by) // prettier-ignore
          moved = true
        }
        if (win.bow > 0) {
          win.bow = calm ? 0 : Math.max(0, win.bow - dt / 0.28)
          moved = true
        }
      })
      if (moved) pose()
    },
    boxes: () => BOXES.map((b) => ({ ...b, y: at.y })),
  }
}
