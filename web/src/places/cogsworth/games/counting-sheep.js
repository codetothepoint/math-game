import { isBlack, read, SHEEP, tap, write } from '../../../town-games/counting-sheep/sheep.ts'
import { C } from '../../town/parts.js'
import { clamp, ease, put } from '../../town/copies.js'
import { SPOTS, YAW } from '../land.js'
// Nine sheep and the stile in the paddock's fence (specs/games/w04-cogsworth.md CG-501 to CG-503). They live on its east side.
export { read }
export const at = { x: SPOTS.stile.x, z: SPOTS.stile.z }
export const near = 9
const STEPS = [0.98, 0.72, 0.46], // half as long as each step of it is
  RISE = 0.2,
  TOP = RISE * STEPS.length
/** Inside the paddock, where only sheep go. */
export const solids = [{ x: at.x, z: at.z, a: 0, w: STEPS[0], d: 0.5 }]
/** Where each of them grazes, and which way it faces: by the stile's side, and over it. The last is the one that sleeps on top. */
const HOME = [
    [-21.4, 19.6, 0.6],
    [-19.1, 16.9, -1.2],
    [-17, 18.9, 2.4],
    [-19.9, 21.3, -2],
    [-22.3, 21.7, 1.7],
    [-18, 22.8, -0.4],
    [-15.9, 21.2, 1.2],
    [-16.3, 16.8, -2.6],
    [-20.7, 23.6, 2.9],
  ],
  AWAY = [
    [-24.8, 20.1, 0.4],
    [-26.1, 20.2, -1],
    [-27.4, 20.5, 2],
    [-25.4, 21.4, -2.3],
    [-26.7, 21.8, 1.2],
    [-24.7, 22.6, 2.6],
    [-26, 23.1, -0.4],
    [-27.5, 23.3, 0.9],
    [-24.9, 23.8, -1.7],
  ],
  /** The way they line up along on each side, from the stile out: too long for the paddock if it were straight, and west of it a pony is in the way. */
  LINES = {
    home: [
      [0.95, 0],
      [5.6, 0],
      [6.6, 0.5],
      [7.1, 1.5],
      [7.1, 9],
    ],
    over: [
      [-0.95, 0],
      [-1.4, 0.7],
      [-1.4, 4.6],
      [-1.9, 5.4],
      [-2.8, 5.7],
      [-9, 5.7],
    ],
  }
const LIES = -0.85 // which way the one on top lies
const [GATHER, GAP, HOP, LEAVE] = [1.1, 0.46, 0.55, 1],
  APART = 1.16, // from one to the next in the line: a little more than each is long
  FIRST = GATHER + 0.25,
  YAWN = 1.5
/** So far along a line. */
function along(line, d) {
  for (let i = 1; i < line.length; i++) {
    const [a, b] = [line[i - 1], line[i]],
      l = Math.hypot(b[0] - a[0], b[1] - a[1])
    if (d <= l || i === line.length - 1)
      return [at.x + a[0] + ((b[0] - a[0]) * d) / l, at.z + a[1] + ((b[1] - a[1]) * d) / l]
    d -= l
  }
}

export function still(k) {
  const wood = { c: '#c98d4c', tc: '#e2b06e', ink: C.woodI }
  STEPS.forEach((half, i) => k.box(0, i * RISE, 0, half * 2, RISE, 0.9 - i * 0.02, wood))
  // a post on each side to hold on to, if one has hands: nearer its east end, or it would hide the face of whoever sleeps on top
  for (const s of [-1, 1]) {
    k.box(0.62, 0, s * 0.5, 0.13, 1.12, 0.12, { c: C.white, ink: C.woodI, w: 0.8, edge: 0 })
    k.ball(0.62, 1.17, s * 0.5, 0.075, { c: '#e8b23c', ink: '#6e4606', n: 8, m: 5, w: 0.7 })
  }
}
const COATS = {
  white: { c: '#fffdf5', ink: '#6f6a78', face: '#4b4450', leg: '#4b4450' },
  black: { c: '#4c4756', ink: '#1f1c28', face: '#a393ad', leg: '#2e2a36' },
}
const coat = (i) => (isBlack(i) ? COATS.black : COATS.white)
function body(k, i) {
  const { c, ink, leg } = coat(i)
  for (const [x, z] of [
    [-0.13, 0.2],
    [0.13, 0.2],
    [-0.13, -0.2],
    [0.13, -0.2],
  ])
    k.cyl(x, 0, z, 0.045, 0.05, 0.28, 5, { c: leg, ink, w: 0.6, rim: 0 })
  const wool = { c, ink, n: 7, m: 4, w: 0.85 }
  k.soft(0, 0.44, 0, 0.27, 0.24, 0.39, 0.9, { ...wool, n: 8, m: 5 })
  for (const [x, y, z, r] of [
    [-0.16, 0.57, 0.17, 0.17],
    [0.16, 0.57, 0.17, 0.17],
    [-0.15, 0.57, -0.17, 0.18],
    [0.15, 0.57, -0.17, 0.18],
  ])
    k.ball(x, y, z, r, wool)
}
const MOUTH = [0, 0, 0.315]
const yawning = (k) => {
  k.soft(0, 0, 0, 0.075, 0.095, 0.035, 0.9, { c: '#7a1f35', ink: '#1f1c28', n: 9, m: 4, w: 0.8 })
  k.soft(0, -0.03, 0.022, 0.05, 0.05, 0.025, 0.9, { c: '#ff8fa3', flat: 1, n: 8, m: 4 })
}
/** From where the neck begins; asleep: with its eyes shut. */
function head(k, i, asleep) {
  const { c, ink, face } = coat(i)
  k.soft(0, 0.05, 0.17, 0.105, 0.11, 0.165, 0.9, { c: face, ink, n: 8, m: 5, w: 0.8 })
  k.ball(0, 0.15, 0.06, 0.13, { c, ink, n: 7, m: 4, w: 0.8 })
  for (const s of [-1, 1]) {
    k.rod([s * 0.08, 0.1, 0.07], [s * 0.24, 0.08, 0.06], 0.03, 4, {
      r1: 0.045,
      c: face,
      ink,
      w: 0.6,
    })
    if (asleep)
      k.path([[s * 0.026, 0.115, 0.315], [s * 0.042, 0.096, 0.322], [s * 0.066, 0.096, 0.31], [s * 0.086, 0.118, 0.285]], ink, 1.1) // prettier-ignore
    else {
      k.ball(s * 0.062, 0.1, 0.275, 0.036, { c: '#ffffff', flat: 1, n: 5, m: 3 })
      k.ball(s * 0.064, 0.098, 0.303, 0.018, { c: '#17141d', flat: 1, n: 4, m: 2 })
    }
  }
  if (asleep) k.ball(0, 0.045, 0.325, 0.026, { c: '#e58a9a', ink, n: 7, m: 4, w: 0.5, sx: 1.4 })
}

export function make({ add, many, calm, play, keep, player }) {
  const flock = Array.from({ length: SHEEP }, (_, i) => {
      const it = add((k) => body(k, i))
      it.head = add((k) => head(k, i, false))
      it.head.position.set(0, 0.52, 0.34)
      it.add(it.head)
      it.rotation.order = 'YXZ'
      return it
    }),
    last = SHEEP - 1,
    shut = add((k) => head(k, last, true)),
    mouth = add(yawning),
    zs = many((k) => {
      for (const z of [-0.005, 0.005]) k.path([[-0.09, 0.1, z], [0.09, 0.1, z], [-0.09, -0.1, z], [0.09, -0.1, z]], '#5b7fd0', 1.5) // prettier-ignore
    }, 3)
  shut.position.copy(flock[last].head.position)
  flock[last].add(shut)
  shut.add(mouth)
  mouth.position.set(...MOUTH)
  shut.visible = mouth.visible = false
  shut.rotation.order = 'YXZ'
  let side = 'home',
    t = 99,
    said = 0, // how many have said something this time
    nod = 0
  const total = FIRST + SHEEP * GAP + HOP + LEAVE + YAWN,
    busy = () => t < total
  /** Where one of them is so long after a tap, on its way to where the flock is now. */
  function spot(i) {
    const over = side === 'over',
      [from, to] = over ? [HOME[i], AWAY[i]] : [AWAY[i], HOME[i]],
      line = LINES[over ? 'home' : 'over'],
      way = over ? -1 : 1,
      goes = FIRST + i * GAP, // when it hops
      asleep = !over && i === last
    // the one on top hops down first, and is last in the line
    const start = asleep ? [at.x, at.z] : from
    if (t < GATHER) {
      const u = ease(clamp(t / GATHER)),
        p = along(line, i * APART),
        [x, z] = [start[0] + (p[0] - start[0]) * u, start[1] + (p[1] - start[1]) * u]
      return {
        ...{ x, z, y: asleep ? TOP * (1 - u) + Math.sin(u * Math.PI) * 0.3 : 0 },
        face: Math.atan2(p[0] - start[0], p[1] - start[1]),
        walk: u < 1,
      }
    }
    if (t < goes) {
      const d = i * APART - Math.max(0, ((t - FIRST) / GAP) * APART),
        [x, z] = along(line, Math.max(0, Math.min(d, i * APART))),
        [p, q] = along(line, Math.max(0, d - 0.2))
      return { x, z, y: 0, face: d < 0.21 ? (way * Math.PI) / 2 : Math.atan2(p - x, q - z), walk: t > FIRST } // prettier-ignore
    }
    const v = (t - goes) / HOP
    const stays = over && i === last
    if (v < 1) {
      const u = stays ? clamp(v * 1.2) * 0.5 : v
      return {
        x: at.x - way * 0.95 + way * 1.9 * u,
        z: at.z,
        y: stays ? TOP * Math.min(1, u * 2) + Math.sin(u * 2 * Math.PI) * 0.35 : Math.sin(u * Math.PI) * 1.12, // prettier-ignore
        face: (way * Math.PI) / 2,
        tip: stays ? 0 : -Math.cos(u * Math.PI) * 0.5,
      }
    }
    if (stays) return top(clamp((v - 1) * 2))
    const u = ease(clamp((t - goes - HOP) / LEAVE)),
      x0 = at.x + way * 0.95
    return {
      x: x0 + (to[0] - x0) * u,
      z: at.z + (to[1] - at.z) * u,
      y: 0,
      face: u < 1 ? Math.atan2(to[0] - x0, to[1] - at.z) : to[2],
      walk: u < 1,
    }
  }
  /** On top of the stile it turns to lie across it, so that its face can be to the usual view, clear of the posts. */
  const top = (u = 1) => ({ x: at.x + 0.06 * ease(u), z: at.z - 0.14 * ease(u), y: TOP - 0.2 * ease(u), face: -Math.PI / 2 + (LIES + Math.PI / 2) * ease(u), sleeps: true }) // prettier-ignore
  const rest = (i) => {
    if (side === 'over' && i === last) return top()
    const [x, z, face] = (side === 'over' ? AWAY : HOME)[i]
    return { x, z, y: 0, face, grazes: true }
  }
  return {
    show(text) {
      side = (text && read(text)) || 'home'
      t = 99
    },
    boxes: () => [
      { x: at.x, z: at.z, a: 0, w: STEPS[0], d: 0.6, y: 0, h: side === 'over' ? 1.5 : 1.2 },
      ...(busy() ? [] : flock.map((g) => ({ x: g.position.x, z: g.position.z, a: g.rotation.y, w: 0.32, d: 0.55, y: g.position.y, h: 0.85 }))), // prettier-ignore
    ],
    touch() {
      if (busy()) {
        // one tap while they hop has them all where they are going (TG-26)
        t = 99
        return ''
      }
      side = tap(side)
      keep(write(side))
      t = calm ? 99 : 0
      said = 0
      play('bleat')
      player('glad', 3)
      return side === 'over'
        ? 'Nine sheep line up and hop over the stile: white, white, black, white, white, black, white, white. The last one, a black one, stops on top, yawns and falls asleep.'
        : 'The sheep on the stile wakes up and hops down, and they all go back: white, white, black, and so on to the last.'
    },
    stir() {
      if (busy()) return
      nod = 1
      play(side === 'over' ? 'baa' : 'bleat')
    },
    step(now, dt) {
      const was = t
      t += dt
      nod = Math.max(0, nod - dt * 0.8)
      if (busy())
        while (said < SHEEP && t >= FIRST + said * GAP) {
          play(isBlack(said) ? 'baa' : 'bleat')
          said++
        }
      const sat = FIRST + last * GAP + HOP
      if (side === 'over' && was < sat + 0.35 && t >= sat + 0.35 && t < 90) play('yawn')
      let sleeping = false
      flock.forEach((g, i) => {
        const p = busy() ? spot(i) : rest(i),
          step = p.walk && !calm ? Math.abs(Math.sin(now * 11 + i * 1.3)) * 0.07 : 0
        g.position.set(p.x, at.y + p.y + step, p.z)
        g.rotation.set(
          p.tip ?? 0,
          p.face,
          p.walk && !calm ? Math.sin(now * 11 + i * 1.3) * 0.06 : 0,
        )
        let down = 0
        if (p.grazes) {
          const w = calm ? 1 : Math.sin(now * 0.5 + i * 2.1)
          down = clamp(w * 3 + 1.4) * 1.05 * (1 - nod)
          if (!calm) down += Math.sin(now * 6 + i) * 0.05 * down
        }
        g.head.rotation.x = down
        g.head.position.y = 0.52 - (p.grazes ? down * 0.1 : 0)
        if (p.sleeps) {
          const y = t - sat,
            u = busy() ? clamp(y / YAWN) : 1,
            wide = Math.sin(u * Math.PI),
            nap = ease(clamp(u * 3 - 2)) // and down goes its head
          sleeping = u === 1
          g.head.visible = false
          shut.visible = true
          mouth.visible = wide > 0.1
          mouth.scale.set(0.5 + wide * 0.7, Math.max(0.1, wide * 1.35), 1)
          shut.rotation.set(-0.35 * wide + nap * (0.02 + (calm ? 0 : Math.sin(now * 1.6) * 0.05)), (YAW - LIES) * ease(clamp(u * 4)), nap * 0.2) // prettier-ignore
          shut.position.set(0, 0.55 - nap * 0.13, 0.36 + nap * 0.04)
          shut.scale.setScalar(1.35)
        } else if (i === last) {
          g.head.visible = true
          shut.visible = false
        }
      })
      for (let i = 0; i < 3; i++) {
        const v = calm ? 0.06 + i * 0.36 : (now * 0.32 + i / 3) % 1
        zs.put(
          i,
          sleeping
            ? put(at.x - 0.3 - v * 0.45, at.y + TOP + 0.75 + v * 1.3, at.z + 0.3, Math.PI / 4, 0.7 + v * 0.8 - Math.max(0, v - 0.8) * 7, 0, Math.sin(v * 9) * 0.2) // prettier-ignore
            : null,
        )
      }
    },
  }
}
