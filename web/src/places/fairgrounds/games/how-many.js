import { comers, count, MOST, next, place, say } from '../../../town-games/how-many/pyramid.ts'
import { FOUND, read } from '../../../town-games/found.ts'
import { disc } from '../../../drawing/kit.js'
import { CARAVAN, curtain } from '../about.js'
import { before, SPOTS, YAW } from '../land.js'
import { FAIR, fill, rule } from '../parts.js'
import { clamp, ease } from '../../town/copies.js'
import { ACROBATS } from './acrobats.js'
// The acrobats' wagon, how ever many they are (specs/games/w04-fairgrounds.md FF-801 to FF-804). The wagon is one of the caravans
// (../about.js); what is here is the curtain in its doorway, the mat beside it, and whoever comes out.
export { read }
const W = SPOTS.wagon,
  M = SPOTS.mat,
  TAU = Math.PI * 2,
  /** From one acrobat to the next, and from somebody's feet to their shoulders. */
  ASIDE = 0.82,
  UP = 0.93,
  /** How far before the mat's middle whoever comes out waits to go under the others. */
  FRONT = 0.8,
  PACE = 4.4,
  /** They stand so long with their arms out, and so long till they go by themselves (FF-804). */
  SHOW = 1.9,
  ALONE = 60,
  foot = before(W, 0, CARAVAN.ramp + 0.3),
  inside = before(W, 0, -0.02),
  back = -CARAVAN.long,
  /** From the mat round behind the wagon, to its other curtain. */
  OFF = [before(W, 2.05, -1.9), before(W, 1.9, back - 0.75), before(W, 0.1, back - 1)],
  IN = before(W, 0, back - 0.05),
  /** On the player's side of the mat: where those who come to look stand, and AST-3R if it is in the way. */
  seen = (right, near) => [
    M.x + right * Math.cos(YAW) + near * Math.sin(YAW),
    M.z - right * Math.sin(YAW) + near * Math.cos(YAW),
  ],
  LOOK = [seen(-1.7, 2.7), seen(2.2, 2.3)],
  VIEW = seen(0.3, 3.5)
export const at = { x: W.x + 1.2, z: W.z + 0.6 }
export const solids = [{ x: M.x, z: M.z, r: M.r - 0.1 }]
const middle = before(W, 0, back / 2)
const boxes = [
  { x: middle[0], z: middle[1], a: W.a, w: 1.25, d: CARAVAN.long / 2 + 0.2, y: 0, h: 3 },
  { x: M.x, z: M.z, a: YAW, w: 1.6, d: 1.5, y: 0, h: 0.2 },
]
export const box = boxes[0]

export function still(k) {
  // a round mat with a star on it, flat on the grass
  k.push().move(M.x - at.x, 0, M.z - at.z)
  const ring = (r, y, c) => fill(k, disc(r, 36), y, c),
    star = Array.from({ length: 10 }, (_, i) => {
      const a = (i / 10) * TAU + YAW,
        r = i % 2 ? 0.5 : 1.15
      return [Math.sin(a) * r, Math.cos(a) * r]
    })
  ring(M.r, 0.012, FAIR.red)
  rule(k, disc(M.r, 36), 0.016, FAIR.redI, 0.9, true)
  ring(M.r - 0.2, 0.018, FAIR.cream)
  ring(M.r - 0.3, 0.024, FAIR.blue)
  rule(k, disc(M.r - 0.3, 36), 0.028, FAIR.blueI, 0.5, true)
  fill(k, star, 0.032, FAIR.yellow)
  rule(k, star, 0.036, FAIR.yellowI, 0.7, true)
  k.pop()
}

export function make({ add, town, calm, play, keep, player, crew, dare }) {
  const y0 = town.height(W.x, W.z),
    door = add(() => undefined),
    halves = [-1, 1].map((s) => {
      const half = add((k) => curtain(k, s < 0 ? 0 : -0.46, s < 0 ? 0.46 : 0, 1.56))
      half.position.set(s * 0.46, 0, 0.07)
      door.add(half)
      return half
    })
  door.position.set(W.x, y0 + CARAVAN.floor, W.z)
  door.rotation.y = W.a
  let act,
    me = null,
    rows = 0,
    out = [], // who is out, by the order they came
    moving = false, // somebody is on their way: a tap is kept till they are there
    again = false,
    bowing = false,
    left = 0,
    open = 0, // how far the curtain is drawn back, and how far it should be
    wide = 0,
    stir = 9,
    lookers = []

  /* ───────── one acrobat ───────── */
  // on the mat they are so far across and up, and turn with the view, as everybody's picture does; off it they are in the town
  const onMat = (w, u, d, up) => Object.assign(w, { mat: [u, d, up] })
  const set = (w) => {
    if (!w.mat) return
    const [u, d, up] = w.mat,
      a = crew.yaw(),
      [c, s] = [Math.cos(a), Math.sin(a)],
      sway = calm ? 0 : Math.sin(w.age * 1.3) * 0.012 * up
    w.x = M.x + (u + sway) * c + d * s
    w.z = M.z - (u + sway) * s + d * c
    w.y = y0 + up
    w.phi = a
  }
  const come = (i) => {
    const w = act.someone(ACROBATS[i], { x: inside[0], y: y0 + CARAVAN.floor, z: inside[1], phi: W.a }) // prettier-ignore
    const draw = w.fig.show
    w.fig.show = (how, yaw) => draw({ ...how, shrug: w.arms }, yaw)
    w.age = i * 0.7
    w.mood = 'glad'
    return w
  }
  /** Along some points of the town; high(t) is how high that is. */
  const walk = (w, points, then, high = () => 0) => {
    const far = points.slice(1).map((p, i) => Math.hypot(p[0] - points[i][0], p[1] - points[i][1])),
      all = far.reduce((a, b) => a + b, 0)
    w.mat = null
    w.walking = true
    act.over(
      all / PACE,
      (t) => {
        let d = t * all,
          i = 0
        while (i < far.length - 1 && d > far[i]) d -= far[i++]
        const [a, b] = [points[i], points[i + 1]],
          k = clamp(d / (far[i] || 1))
        w.x = a[0] + (b[0] - a[0]) * k
        w.z = a[1] + (b[1] - a[1]) * k
        w.y = y0 + high(t * all, all)
        w.phi = Math.atan2(b[0] - a[0], b[1] - a[1])
      },
      () => {
        w.walking = false
        then()
      },
    )
  }
  const down = (far) => CARAVAN.floor * clamp(1 - far / CARAVAN.ramp)
  /** From where they are on the mat to another place there, in one leap. */
  const leap = (w, [u, d, up], secs, high, then) => {
    const from = [...w.mat]
    act.over(
      secs,
      (t) =>
        onMat(
          w,
          from[0] + (u - from[0]) * t,
          from[1] + (d - from[1]) * t,
          from[2] + (up - from[2]) * ease(t) + Math.sin(t * Math.PI) * high,
        ),
      then,
    )
  }
  const dip = (w) =>
    act.over(calm ? 0.1 : 0.8, (t) => w.fig.scale.set(1, 1 - Math.sin(t * Math.PI) * 0.2, 1))

  /* ───────── a tap ───────── */
  const inTheWay = () => {
    const [[a, b], [c, d]] = [foot, [M.x, M.z]],
      t = clamp(((me.x - a) * (c - a) + (me.z - b) * (d - b)) / ((c - a) ** 2 + (d - b) ** 2))
    return Math.hypot(a + (c - a) * t - me.x, b + (d - b) * t - me.z) < 1.5
  }
  const more = () => {
    act.start()
    left = 0
    moving = true
    rows = next(rows)
    if (!rows) return bow()
    if (!me.path.length && inTheWay()) act.roll(VIEW)
    if (rows === 2) call()
    wide = 1
    play('cloth')
    const who = comers(rows)
    let here = 0
    who.forEach((i, n) =>
      act.after(0.25 + n * 0.34, () => {
        const w = (out[i] = come(i)),
          { across } = place(i, rows),
          to = [across * ASIDE, FRONT]
        onMat(w, ...to, 0)
        set(w)
        play('patter')
        const end = [w.x, w.z]
        ;[w.x, w.z] = inside
        walk(
          w,
          [inside, foot, end],
          () => {
            onMat(w, ...to, 0)
            if (++here === who.length) act.after(0.15, hup)
          },
          down,
        )
      }),
    )
    act.after(0.9 + who.length * 0.34, () => (wide = 0))
  }
  /** Whoever was there already is up on the shoulders of whoever came. */
  const hup = () => {
    play('hop')
    if (rows > 1) act.noise('hup!', [M.x, y0 + 1.2 + rows * UP, M.z])
    out.forEach((w, i) => {
      const { up, across } = place(i, rows)
      // those above stand a little behind those below, whose heads are seen
      leap(w, [across * ASIDE, -0.06 * up, up * UP], 0.5, up ? 0.3 : 0.12, () => undefined)
    })
    act.after(0.55, tada)
  }
  const tada = () => {
    const top = out[0]
    for (const w of out) w.arms = 1
    // beside the one on top, where there is room, and not over anybody's face
    const a = crew.yaw(),
      aside = 0.95 + rows * 0.42
    act.say([top.x + aside * Math.cos(a), top.y + 1.1, top.z - aside * Math.sin(a)], 'Ta-da!', SHOW)
    play(rows === MOST ? 'cheer' : 'laugh')
    player('glad', rows === MOST ? 4 : 2)
    if (rows === 1) act.after(0.5, () => dip(top))
    if (rows === MOST) clap()
    act.after(SHOW, () => {
      if (!bowing) for (const w of out) w.arms = 0
    })
    act.after(0.6, () => {
      moving = false
      if (!again) return
      again = false
      more()
      crew.tell(say(rows)) // a tap that was kept is told when it counts
    })
  }

  /* ───────── who looks on ───────── */
  const call = () => {
    lookers = act.near(M.x, M.z, 40, { most: LOOK.length }).filter((w) => act.take(w))
    // each to the place that is nearest to them, so that neither has to go past the other and stops behind them
    const far = (spots) => lookers.reduce((sum, w, i) => sum + Math.hypot(w.x - spots[i][0], w.z - spots[i][1]), 0), // prettier-ignore
      turned = LOOK.toReversed(),
      spots = far(turned) < far(LOOK) ? turned : LOOK
    lookers.forEach((w, i) =>
      act.send(
        w,
        spots[i],
        () => {
          w.face = Math.atan2(M.x - w.x, M.z - w.z)
          w.mood = 'glad'
          w.moodT = 90
        },
        { v: 3.4 },
      ),
    )
  }
  const clap = () => {
    const all = new Set([...lookers, ...act.near(M.x, M.z, 9)])
    for (const w of all) {
      if (Math.hypot(w.x - M.x, w.z - M.z) > 9) continue
      w.waveT = 2.6
      w.mood = 'glad'
      w.moodT = 6
      act.hop(w)
      for (const t of [0.1, 0.9, 1.7]) act.after(t + Math.random() * 0.3, () => act.noise('clap', [w.x, w.y + 2.1, w.z])) // prettier-ignore
    }
    play('clap')
  }

  /* ───────── the bow ───────── */
  const bow = () => {
    bowing = true
    const all = [...out],
      ten = all.length === count(MOST)
    for (const w of all) {
      w.arms = 1
      dip(w)
    }
    // whoever is on top goes first, so that nobody is ever left standing on nothing
    all.forEach((w, i) =>
      act.after(1 + i * 0.3, () => {
        w.arms = 0
        play('hop')
        const [u] = w.mat
        leap(w, [u, FRONT + 0.2, 0], 0.5, 0.25, () =>
          walk(
            w,
            [[w.x, w.z], ...OFF, IN],
            () => {
              w.gone()
              if (i === all.length - 1) act.after(0.9, () => last(i, ten))
            },
            // and in over the sill with a hop
            (far, whole) => CARAVAN.floor * ease(clamp((far - whole + 1) / 0.9)),
          ),
        )
      }),
    )
  }
  const last = (i, ten) => {
    out = []
    wide = 1
    play('cloth')
    const w = come(i),
      step = before(W, 0, 0.9)
    walk(
      w,
      [inside, step],
      () => {
        w.phi = crew.yaw()
        w.wave = true
        play('laugh')
        act.say(w, 'That’s everybody!', 2.8)
        act.after(2.9, () => {
          w.wave = false
          walk(
            w,
            [step, inside],
            () => {
              w.gone()
              if (ten) keep(FOUND)
              act.stop()
            },
            (far) => down(0.9 - far),
          )
        })
      },
      down,
    )
  }

  return {
    ready() {
      act = crew.act({
        id: 'how-many',
        child: 'hisako',
        dare,
        answer: () =>
          rows === MOST || bowing
            ? 'Ten! I counted ten!'
            : rows && 'I bet there are more in there.',
        quiet: ALONE + 25, // they bow before that
        end() {
          rows = wide = 0
          out = []
          lookers = []
          moving = again = bowing = false
        },
      })
    },
    touch(who) {
      me = who
      if (bowing) return ''
      if (moving) {
        again = true
        return ''
      }
      more()
      return say(rows)
    },
    // somebody in there can hardly wait
    stir() {
      if (act?.on) return
      stir = 0
      play('cloth')
    },
    step(_, dt, who) {
      me = who
      stir += dt
      if (act?.on && !moving && !bowing && (left += dt) > ALONE) {
        act.start()
        rows = 0
        bow()
        crew.tell(say(0))
      }
      for (const w of out) if (w) set(w)
      open += (wide - open) * (calm ? 1 : Math.min(1, dt * 7))
      const peek = stir < 1.3 ? Math.sin((stir / 1.3) * Math.PI) : 0
      halves.forEach((half, i) => {
        half.scale.x = 1 - 0.7 * open - (i ? 0.28 : 0.1) * peek
      })
    },
    boxes: () =>
      rows > 1 && out.length
        ? [...boxes, { ...boxes[1], w: rows * 0.45, d: 0.5, h: rows * UP + 0.7 }]
        : boxes,
  }
}
