import { FOUND, read } from '../../../town-games/found.ts'
import {
  answer,
  arrive,
  EACH,
  MOST,
  NEW,
  over,
  PLACES,
} from '../../../town-games/pen-pals/letters.ts'
import { disc, rrect } from '../../../drawing/kit.js'
import { C } from '../../town/parts.js'
import { cottageAt, DOOR, doorOn } from '../../town/cottage.js'
import { clamp, ease, put, spare } from '../../town/copies.js'
import { HOMES, YAW } from '../land.js'
// A mailbox on the grass by the homes, and the gulls that bring the mail (specs/games/w04-port-ledger.md PG-901 to PG-906).
export { read }
export const at = { x: 26.2, z: 18 }
/** Where AST-3R posts a letter. */
export const beside = [25.45, 17.25]
const TURN = YAW - 0.2, // the slot looks toward the usual view
  TOP = 1.42, // the mailbox's
  GULLS = MOST,
  // where the gulls come from: over the harbor, off the screen
  AWAY = [at.x - 21, 8.5, at.z - 1],
  LEGS = { come: [1.7, 0.75], go: [0.75, 1.5], home: [1.7] }, // seconds for each part of the way
  LATE = { 1: 0, 3: 0.4, 9: 0.17, 27: 0.095 }, // each a little after the one before
  HURRY = 2.6,
  SIZE = 1.25, // a gull with mail is a big one
  HOUSE = { gold: cottageAt(HOMES.gold), rose: cottageAt(HOMES.rose) },
  // where those who come to look stand, to the left of the mailbox
  LOOK = [
    [at.x - 2.3, at.z - 0.9],
    [at.x - 2.8, at.z + 1.5],
  ],
  // on a house: how far along its front, how far out, how high, and how far round
  LIES = {
    sill: (n) => [-0.8 + (n - 1) * 0.36, 0.34, 0.86, 0],
    attic: () => [0, 0.17, 2.6, 0],
    side: (n) => [2.0, -1.6 - (n - 1) * 0.4, 0.78, Math.PI / 2],
    step: (n) => [DOOR - 0.34 + n * 0.7, 0.4, 0, 0],
    roof: (n) => [0.55 + (n % 2) * 0.75, -0.6 - n * 0.65, roof(0.55 + (n % 2) * 0.75), Math.PI / 2],
  },
  GRASS = [
    [0.75, 0.15],
    [-0.35, 0.75],
    [0.5, 0.95],
    [-0.75, -0.75],
  ],
  GLOW = '#ffd965',
  SHADE = '#9a5a22',
  RUBY = {
    name: 'Ruby',
    skin: 'deep',
    style: 'puffs',
    hair: '#3a2118',
    hairLine: '#1c0d07',
    hairHi: '#7a5040',
    brow: '#260d08',
    lash: 1,
    kid: 1,
    size: 0.8,
    body: 27,
    leg: 13,
    wide: 16,
    shirt: ['#fbc84a', '#d99a08', '#7d4a0c'],
    overall: ['#5b7fb8', '#416294', '#1b2f52'],
    legs: ['#5b7fb8', '#416294', '#1b2f52'],
    short: 1,
    shoe: ['#e0564a', '#64170f'],
  },
  ALONZO = {
    name: 'Alonzo',
    skin: 'tan',
    style: 'short',
    hair: '#d6d0cd',
    hairLine: '#5b5250',
    hairHi: '#f6f3f1',
    old: 1,
    thickBrow: 1,
    brow: '#8d8583',
    moustache: '#e4dfdc',
    glasses: '#6b4a1c',
    shirt: ['#7fc7a0', '#58a07b', '#1f4d36'],
    legs: ['#8a7a66', '#6a5c4b', '#3a2f24'],
    wide: 18,
    shoe: ['#5b2f1e', '#240e06'],
  },
  YOUYOU = {
    name: 'Youyou',
    skin: 'fair',
    style: 'bob',
    fringe: 1,
    hair: '#2a2230',
    hairLine: '#0e0a12',
    hairHi: '#5d5068',
    lash: 1,
    glasses: '#7a2c44',
    shirt: ['#e88aa4', '#c9617f', '#6b2038'],
    legs: ['#5a5470', '#423d55', '#211d30'],
    shoe: ['#fff', '#6e7488'],
  }
/** How high a home's roof is, so far to the side of its ridge. */
function roof(u) {
  return 2.54 + 1.7 * (1 - Math.abs(u) / 2.1)
}
/** Where the gulls sit: on the nearer home's roof, nine to a row, and the one whose mailbox it is on top of that. */
const perch = (i) => {
  const row = Math.floor(i / 9),
    u = row * 0.72,
    [x, z] = HOUSE.gold.at(u, 0.15 - (i % 9) * 0.44)
  return [x, roof(u) - (row ? 0.02 : 0), z]
}
const POST = [at.x, TOP, at.z],
  // at the back of the mailbox, where the letters come out
  BACK = [at.x - Math.sin(TURN) * 0.5, 0.95, at.z - Math.cos(TURN) * 0.5],
  SLOT = [at.x + Math.sin(TURN) * 0.36, 0.95, at.z + Math.cos(TURN) * 0.36]
export const solids = [{ x: at.x, z: at.z, r: 0.36 }]
export const box = { x: at.x, z: at.z, a: 0, w: 0.45, d: 0.45, h: 1.9 }

export function still(k) {
  const red = { c: '#e0564a', ink: C.brickI }
  k.push().ry(TURN)
  k.cyl(0, 0, 0, 0.34, 0.34, 0.14, 14, { c: '#3a3f49', ink: '#15181e' })
  k.cyl(0, 0.14, 0, 0.29, 0.29, 1, 14, red)
  k.lathe(0, 1.14, 0, [[0.36, 0], [0.36, 0.09], [0.22, 0.23], [0.02, 0.28]], 14, red) // prettier-ignore
  k.box(0, 0.9, 0.27, 0.36, 0.06, 0.06, { c: '#15181e', ink: '#15181e', w: 0.5 })
  // a white card with a letter on it
  k.slab(rrect(0.3, 0.26, 0.03, 1, 0, 0.6), 0.26, 0.3, { c: C.white, ink: C.brickI, w: 0.5 })
  k.face(rrect(0.19, 0.13, 0.01, 1, 0, 0.6), 0.302, '#5b9fc9')
  k.path([[-0.09, 0.66, 0.304], [0, 0.59, 0.304], [0.09, 0.66, 0.304]], '#ffffff', 0.5) // prettier-ignore
  k.pop()
}
/** A gull with the mail's small blue cap, standing at the kit's origin and looking along z. */
const mailGull = spare((k) => {
  const white = { c: '#fffdf8', ink: '#5b6677', w: 0.7 }
  k.soft(0, 0.13, -0.01, 0.1, 0.09, 0.16, 0.9, { ...white, n: 6, m: 3 })
  k.ball(0, 0.28, 0.11, 0.085, { ...white, n: 6, m: 3 })
  k.solid(
    [[-0.03, 0.28, 0.18], [0.03, 0.28, 0.18], [0, 0.25, 0.28], [0, 0.305, 0.18]],
    [[0, 2, 1], [0, 1, 3], [1, 2, 3], [2, 0, 3]],
    { c: '#ffb23d', flat: 1 },
  ) // prettier-ignore
  for (const s of [-1, 1])
    k.solid([[s * 0.075, 0.29, 0.13], [s * 0.05, 0.29, 0.187], [s * 0.05, 0.325, 0.18]], [s > 0 ? [0, 2, 1] : [0, 1, 2]], { c: '#22202a', flat: 1 }) // prettier-ignore
  k.cyl(0, 0.335, 0.1, 0.1, 0.085, 0.085, 6, { c: '#3f7fc4', tc: '#5b9fe0', flat: 1 })
  k.solid([[-0.07, 0.34, 0.16], [0.07, 0.34, 0.16], [0.045, 0.325, 0.24], [-0.045, 0.325, 0.24]], [[3, 2, 1, 0], [0, 1, 2, 3]], { c: '#2c5f9b', flat: 1 }) // prettier-ignore
})
/** Its wings, spread; folded they are the same, drawn in. */
const wings = (k) => {
  for (const s of [-1, 1])
    k.solid(
      [[s * 0.06, 0.18, 0.08], [s * 0.34, 0.26, 0.06], [s * 0.58, 0.21, -0.1], [s * 0.06, 0.16, -0.12]],
      [[0, 1, 2, 3], [3, 2, 1, 0]],
      { c: '#eef4fb', ink: '#5b6677', w: 0.5 },
    ) // prettier-ignore
}
const sheet = (k, w = 0.42, h = 0.3) => {
  const edge = [[-w / 2, 0, 0], [w / 2, 0, 0], [w / 2, h, 0], [-w / 2, h, 0]] // prettier-ignore
  k.solid(edge, [[0, 1, 2, 3], [3, 2, 1, 0]], { c: '#fffaf0', flat: 1 }) // prettier-ignore
  k.path(edge, '#7a5a3c', 0.6, true)
}
/** A letter, standing on its edge: with a heart, a fish or a star on it (PG-902). */
const letter = (k, i) => {
  const [w, h] = [0.42, 0.3]
  sheet(k, w, h)
  const c = [0, h * 0.52],
    shape = [
      [[0, -0.085], [0.09, 0.02], [0.07, 0.07], [0.03, 0.07], [0, 0.04], [-0.03, 0.07], [-0.07, 0.07], [-0.09, 0.02]], // prettier-ignore
      [[-0.1, 0], [-0.03, -0.055], [0.05, 0], [0.11, -0.06], [0.11, 0.06], [0.05, 0], [-0.03, 0.055]],
      Array.from({ length: 10 }, (_, j) => {
        const a = (j / 10) * 2 * Math.PI,
          r = j % 2 ? 0.042 : 0.1
        return [Math.sin(a) * r, Math.cos(a) * r]
      }),
    ][i % 3], // prettier-ignore
    color = ['#e0455a', '#2f86c4', '#f0a51c'][i % 3]
  for (let j = 0; j < shape.length; j++)
    k.face([c, ...[j, (j + 1) % shape.length].map((n) => [c[0] + shape[n][0], c[1] + shape[n][1]])], 0.01, color) // prettier-ignore
}

export function make({ add, many, onAster, town, calm, play, keep, player, crew }) {
  const birds = many(mailGull, GULLS),
    spread = many(wings, GULLS),
    mail = many(letter, GULLS),
    carried = many((k) => sheet(k), GULLS),
    first = add((k) => letter(k, 0)),
    topper = onAster((k) => letter(k, 2)), // the one on AST-3R's head
    doors = {},
    frames = {}
  for (const id of ['gold', 'rose']) {
    const frame = (frames[id] = HOUSE[id].frame(add, town))
    doors[id] = doorOn(HOUSE[id], frame, add)
  }
  // who lives in the nearer one, seen in its windows against the light: where, how wide and how high each is
  const panes = [
    { u: -0.8, y: 0.85, v: 0.1, w: 0.8, h: 0.8 },
    { u: 0, y: 2.62, v: 0.1, w: 0.5, h: 0.5 },
    { u: 1.9, y: 0.9, v: -1.6, w: 0.9, h: 0.85, turn: Math.PI / 2 },
  ].map(({ u, y, v, w, h, turn = 0 }) => {
    const pane = add((k) => k.face(rrect(w, h, 0.03, 1, 0, h / 2), 0, GLOW)),
      who = add((k) => {
        k.face(disc(h * 0.2, 12, 0, h * 0.52), 0, SHADE)
        k.face(disc(h * 0.3, 12, 0, 0.012, 0, Math.PI), 0, SHADE)
      }),
      arm = add((k) => k.face(rrect(h * 0.11, h * 0.42, h * 0.05, 2, 0, h * 0.2), 0, SHADE))
    pane.position.set(u, y, v)
    pane.rotation.y = turn
    who.position.z = 0.004
    arm.position.set(h * 0.25, h * 0.2, 0.002)
    who.add(arm)
    pane.add(who)
    frames.gold.add(pane)
    pane.visible = false
    return { pane, who, arm }
  })
  first.rotation.order = 'YXZ'

  let now = NEW,
    posting = false, // AST-3R is on its way with the first
    pushed = 0, // how far in the first letter is
    speed = 1,
    coming = false, // they are on their way back
    wag = 9,
    age = 0,
    told = false, // the last of it: they read them
    act,
    me = null
  /** AST-3R is where somebody is going to come out. */
  const inWay = () =>
    ['gold', 'rose'].some((id) => {
      const [x, z] = HOUSE[id].at(DOOR, 1.1)
      return Math.hypot(me.x - x, me.z - z) < 1.9
    })
  topper.visible = false
  const gulls = Array.from({ length: GULLS }, (_, i) => ({
    how: i ? 'away' : 'rest',
    t: 0,
    wait: 0,
    from: POST,
    at: [...POST],
    face: YAW,
    left: false, // it has left its letter, or taken it
  }))
  const letters = PLACES.map(() => ({ some: 0, goal: 0, wait: 0, who: null }))

  /* ───────── places ───────── */
  /** Where a letter lies: x, y, z and how far round. */
  const lies = (i) => {
    const { on, part, n } = PLACES[i]
    if (part === 'head') {
      crew.hero.head.localToWorld(topper.position.set(0, 0.24, -0.1))
      const { x, y, z } = topper.position
      return [x, y, z, crew.yaw()]
    }
    if (part === 'grass')
      return [at.x + GRASS[n][0], 0.02, at.z + GRASS[n][1], YAW + (n - 1.5) * 0.3]
    const home = HOUSE[on],
      [u, v, y, turn] = LIES[part](n)
    return [...[home.at(u, v)].flatMap(([x, z]) => [x, y, z]), home.ry + turn]
  }
  const show = (i, wait = 0) => Object.assign(letters[i], { goal: 1, wait, who: null })
  const clear = (secs = 0) =>
    letters.forEach((l, i) => l.goal && Object.assign(l, { goal: 0, wait: i * secs }))

  /* ───────── the gulls ───────── */
  const send = (i, how, wait) =>
    Object.assign(gulls[i], { how, t: 0, wait, from: [...gulls[i].at], left: false })
  /** The three places each goes by, one after another. */
  const way = (g, i) => {
    if (g.how === 'come') {
      const [x, y, z] = lies(i)
      return [g.from, [x, y + 0.34, z], perch(i)]
    }
    if (g.how === 'go') return [g.from, BACK, off(i)]
    return [g.from, i ? off(i) : POST]
  }
  const off = (i) => [AWAY[0] + (i % 3) * 1.5, AWAY[1] + (i % 4) * 0.8, AWAY[2] + ((i * 5) % 9) - 4]
  const go = () => {
    now = answer(now)
    speed = 1
    coming = false
    act.start()
    play('flap')
    dark()
    clear(0.02)
    for (let i = 0; i < now.out; i++) send(i, 'go', i * LATE[now.out])
    act.tell(
      now.out === 1
        ? 'A gull with a blue cap takes the letter, and flies off over the water.'
        : 'AST-3R writes back to everybody. The gulls fly off with the letters.',
    )
  }
  /** The last of those that went is off: here come three for each. */
  const back = () => {
    const n = now.out * EACH
    coming = true
    play('gull')
    for (let i = 0; i < n; i++) {
      gulls[i].at = off(i)
      send(i, 'come', 0.3 + i * LATE[n])
    }
    act.tell('Gulls come in from the water, and each has a letter.')
  }
  const landed = () => {
    const { wanted } = now
    now = arrive(now)
    act.start()
    play('laugh')
    player('glad', 2)
    if (over(now)) return act.after(0.4, party)
    light()
    act.say([...HOUSE.gold.at(-0.3, 0.6)].flatMap((v, i) => (i ? [1.75, v] : [v])), now.here === 3 ? 'A letter! For us?' : 'Look, more letters!', 2.8) // prettier-ignore
    if (wanted) act.after(1.2, next)
  }
  const next = () => {
    if (!now.here || over(now)) return
    now = { ...now, wanted: false }
    player('glad', 1.5)
    act.noise('✎', [me.x, me.y + 1.5, me.z], true)
    play('write')
    go()
  }

  /* ───────── the people ───────── */
  const light = () => {
    for (const p of panes) p.pane.visible = true
  }
  const dark = () => {
    for (const p of panes) p.pane.visible = false
  }
  /** Somebody has a letter in their hand, which lay there. */
  const give = (w, i) => {
    Object.assign(letters[i], { who: w, goal: 1 })
    play('card')
  }
  const index = (on, part, n) =>
    PLACES.findIndex((p) => p.on === on && p.part === part && p.n === n)
  /** Everybody comes out to see (PG-904). */
  const party = () => {
    told = true
    if (inWay()) act.roll(beside, () => undefined)
    play('cheer')
    act.tell('There are letters everywhere. People come out, and everyone takes one.')
    const out = []
    const join = (id, spec, far, which, then) =>
      doors[id].out(act, spec, far, (w) => {
        out.push({ w, id })
        give(w, index(id, 'step', which))
        then?.(w)
      })
    let ruby = null
    join('gold', RUBY, 1.5, 0, (w) => (ruby = w))
    join('rose', YOUYOU, 1, 0)
    act.after(1.1, () => join('gold', ALONZO, 0.75, 1))
    let n = 0
    for (const w of act.near(at.x, at.z, 14, { most: LOOK.length })) {
      if (!act.take(w)) continue
      const which = index('lawn', 'grass', n ? 1 : 3),
        to = LOOK[n++]
      act.send(
        w,
        to,
        () => {
          w.face = crew.yaw() + 0.6
          Object.assign(w, { mood: 'glad', moodT: 30 })
          if (letters[which].goal) give(w, which) // or it is late, and they are taken in
        },
        { v: 3 },
      )
    }
    act.after(1.5, () => act.say(ruby, 'It says hello!', 2))
    act.after(3.4, () => {
      const w = out.find((o) => o.w !== ruby && o.id === 'gold')?.w
      if (w) act.say(w, 'Mine too!', 1.9)
      play('laugh')
    })
    act.after(5.6, () => act.say(ruby, 'Dear Aster, thank you for writing.', 3))
    act.after(8.8, () => {
      act.say(ruby, 'Love, everybody.', 2.8)
      player('glad', 3)
    })
    act.after(10.2, () => keep(FOUND))
    act.after(11.7, () => {
      play('hello')
      act.noise('BEEP!', [me.x, me.y + 1.6, me.z], true)
    })
    act.after(12.4, () => {
      const [x, y, z] = perch(13)
      act.noise('phew', [x, y + 0.6, z])
      play('sigh')
      act.tell('The gulls sit in rows on the roof, quite out of breath.')
      for (const { w, id } of out) {
        // whoever is further out goes in last
        act.after(w === ruby ? 0.9 : 0, () => {
          for (const l of letters) if (l.who === w) l.goal = 0
          doors[id].back(act, w, () => undefined)
        })
      }
    })
    act.after(13.6, () => clear(0.05))
    act.after(15.6, () => act.stop())
  }

  const post = () => {
    posting = true
    act.start()
    me.face = Math.atan2(at.x - me.x, at.z - me.z)
    player('glad', 1.4)
    act.over(
      0.5,
      (t) => (pushed = ease(t)),
      () => {
        posting = false
        play('pop')
        go()
      },
    )
  }
  const put3 = (set, i, [x, y, z], turn, size = 1, tip = 0, roll = 0) =>
    set.put(i, put(x, y, z, turn, size, tip, roll))
  return {
    ready() {
      act = crew.act({
        id: 'pen-pals',
        end() {
          // the letters are taken in, and the gulls go home over the water (PG-905)
          now = NEW
          posting = told = coming = false
          pushed = 0
          speed = 1
          dark()
          for (const d of Object.values(doors)) d.shut()
          for (const l of letters)
            Object.assign(l, { goal: 0, who: null, wait: Math.min(l.wait, 1) })
          gulls.forEach((g, i) => {
            if (
              g.how !== 'away' &&
              g.how !== 'home' &&
              !(g.how === 'rest' && !i && g.at[1] === TOP)
            )
              send(i, 'home', i * 0.03)
          })
        },
      })
    },
    touch(who) {
      me = who
      if (posting || told || over(now)) {
        player('glad', 1)
        return ''
      }
      if (now.out) {
        // it counts when they are there, and hurries them
        now = answer(now)
        speed = HURRY
        return 'The gulls hurry.'
      }
      if (now.here) {
        if (Math.hypot(me.x - at.x, me.z - at.z) < 3.2 && !inWay()) next()
        else act.roll(beside, next)
        return 'AST-3R answers the letters.'
      }
      act.roll(beside, () => !posting && !now.out && !now.here && post())
      return 'AST-3R goes to post the letter.'
    },
    /** The mailbox, and the home where the letters are. */
    boxes: () => [{ ...box, y: at.y }, ...(now.here && !told ? [{ ...HOUSE.gold.box, y: 0 }] : [])],
    stir() {
      wag = 0
    },
    step(t, dt, who) {
      me = who
      age += dt
      wag += dt
      const yaw = crew?.yaw() ?? YAW
      // the letter in the slot
      first.visible = pushed < 1 && !now.out && !now.here
      const swing = calm || wag > 1.2 ? 0 : Math.sin(wag * 16) * 0.22 * (1 - wag / 1.2)
      first.position.set(SLOT[0] - Math.sin(TURN) * pushed * 0.4, SLOT[1], SLOT[2] - Math.cos(TURN) * pushed * 0.4) // prettier-ignore
      first.rotation.set(0.85, TURN, 0.12 + swing)
      first.scale.setScalar(1.2)

      /* the gulls */
      gulls.forEach((g, i) => {
        if (g.how === 'away' || g.how === 'rest') return
        g.t += dt * speed
        const legs = LEGS[g.how],
          points = way(g, i)
        let s = g.t - g.wait,
          leg = 0
        if (s < 0) return
        if (calm) s = s > 0.3 ? 99 : 0
        while (leg < legs.length && s >= legs[leg]) s -= legs[leg++]
        if (leg > 0 && !g.left) {
          g.left = true
          if (g.how === 'come') {
            show(i)
            if (i % 3 === 0) play('card')
          }
        }
        if (leg === legs.length) {
          g.at = [...points.at(-1)]
          g.how = g.how === 'come' || (g.how === 'home' && !i) ? 'rest' : 'away'
          g.face = yaw
          return
        }
        const [a, b] = [points[leg], points[leg + 1]],
          k = ease(clamp(s / legs[leg])),
          far = Math.hypot(b[0] - a[0], b[2] - a[2])
        g.at = a.map((v, j) => v + (b[j] - v) * k)
        g.at[1] += Math.sin(k * Math.PI) * (far > 6 ? 1.2 + (i % 3) * 0.3 : 0.45)
        if (far > 0.1) g.face = Math.atan2(b[0] - a[0], b[2] - a[2])
      })
      const all = (how) => gulls.slice(0, now.out * EACH).every((g) => g.how === how)
      if (now.out) {
        if (!coming && all('away')) back()
        else if (coming && all('rest')) landed()
      }
      gulls.forEach((g, i) => {
        const up = g.how !== 'away',
          air = g.how !== 'rest' && up && g.t > g.wait
        if (!up) {
          for (const set of [birds, spread, carried]) set.put(i, null)
          return
        }
        const flap = air && !calm ? Math.sin(age * 15 + i) : 0,
          // after all that flying they pant
          pant = told && !calm ? Math.abs(Math.sin(age * 7 + i)) * 0.04 : 0,
          [x, y, z] = g.at,
          turn = air ? g.face : yaw + ((i * 7) % 5) * 0.16 - 0.32
        put3(birds, i, [x, y + pant, z], turn, SIZE, air ? 0.12 : 0)
        put3(spread, i, [x, y + pant + (air ? 0.02 : 0.03), z], turn, air ? SIZE : SIZE * 0.34, air ? 0.12 : 0, flap * 0.3) // prettier-ignore
        const has = air && (g.how === 'come' ? !g.left : g.how === 'go' && g.left)
        if (has)
          put3(carried, i, [x + Math.sin(turn) * 0.3, y - 0.06, z + Math.cos(turn) * 0.3], yaw, 1, -0.2) // prettier-ignore
        else carried.put(i, null)
      })

      /* and the letters */
      letters.forEach((l, i) => {
        if ((l.wait -= dt) <= 0 && l.some !== l.goal)
          l.some = clamp(l.some + (l.goal ? 1 : -1) * (calm ? 1 : dt / 0.22))
        if (PLACES[i].part === 'head') topper.visible = l.some > 0
        if (l.some <= 0) return mail.put(i, null)
        const pop = l.some * (1 + Math.sin(l.some * Math.PI) * 0.25)
        if (l.who) {
          const w = l.who,
            s = w.spec.size ?? 1,
            [x, y, z] = [w.fig.position.x, w.fig.position.y, w.fig.position.z],
            aside = 0.42 * s
          return put3(mail, i, [x + Math.sin(yaw) * 0.45 + Math.cos(yaw) * aside, y + (w.spec.chair ? 0.75 : 1) * s, z + Math.cos(yaw) * 0.45 - Math.sin(yaw) * aside], yaw, pop, -0.15, 0.15) // prettier-ignore
        }
        const [x, y, z, turn] = lies(i)
        if (PLACES[i].part === 'head') {
          topper.rotation.set(-0.2, turn, 0.1)
          topper.scale.setScalar(pop)
          return mail.put(i, null)
        }
        const flat = PLACES[i].part === 'roof' ? -0.75 : -0.3
        put3(mail, i, [x, y, z], turn, pop, flat, ((i * 5) % 7) * 0.05 - 0.15)
      })
      for (const { pane, arm } of panes)
        if (pane.visible) arm.rotation.z = -0.5 + (calm ? 0 : Math.sin(age * 9) * 0.35)
    },
  }
}
