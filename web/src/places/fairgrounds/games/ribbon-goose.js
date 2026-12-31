import { MOST, read, tap, write } from '../../../town-games/ribbon-goose/goose.ts'
import { clamp, ease } from '../../town/copies.js'
import { SPOTS } from '../land.js'
import { dog, gooseBody, gooseHead, gooseLeg, gooseNeck, NECK } from './beasts.js'
import { rosette, spotAt } from './spot.js'
// The prize table: a pumpkin, a pie, a jar of jam and an ear of corn with a blue ribbon each, the goose who takes them, and the dog who
// minds the table and is asleep (specs/games/w04-fairgrounds.md FF-701, FF-702).
export { read }
const S = SPOTS.prizes,
  F = spotAt(S),
  ON = S.top + 0.07, // where the prizes stand
  PRIZES = [-1.17, -0.39, 0.39, 1.17],
  HOME = [-1.45, 1.4],
  DOG = [2.12, 0.35],
  NEAR = 0.8, // how far from the middle of the table she is as she takes one
  BESIDE = 0.56, // and how far to the side of the prize, so that her back hides neither it nor her beak
  // from the tap: there, down, up with it, looks round, on with it, and away she looks
  [THERE, TAKEN, UP, LOOKED, ON_HER, DONE] = [0.8, 1.35, 1.7, 2.75, 3.2, 3.6],
  PACE = 2.3,
  AWAY = 4.5
export const at = { x: S.x, z: S.z }
/** From the first ribbon to the last she goes up and down before the table, so nobody else does. */
const [SX, SZ] = F.w(0, NEAR - 0.02)
export const solids = [
  ...[HOME, DOG].map((p) => {
    const [x, z] = F.w(...p)
    return { x, z, r: 0.34 }
  }),
  { x: SX, z: SZ, a: S.a, w: PRIZES[3] - BESIDE + 0.32, d: 0.32 },
]
/** Off she goes: along the front of the table, to the lane and down it. */
const OFF = [F.w(1.5, 1.05), F.w(2.2, 2.4), [27.3, -5.4], [28.1, -2.6], [28.4, 0.4], [28.35, 3.2]]

export function still(k) {
  k.ry(S.a)
  const [a, b, c, d] = PRIZES
  k.push().move(a, ON, -0.04)
  for (let i = 0; i < 8; i++) {
    k.push().ry((i / 8) * 2 * Math.PI)
    k.ball(0, 0.17, 0.1, 0.135, { c: i % 2 ? '#f39a3c' : '#ee8a2c', ink: '#7a3606', n: 8, m: 6, sy: 1.22, w: 0.7 }) // prettier-ignore
    k.pop()
  }
  k.tube([[0, 0.3, 0], [0.01, 0.4, 0], [0.07, 0.45, 0.02]], 0.035, 6, { c: '#7d9a4a', ink: '#33441a', w: 0.7 }) // prettier-ignore
  k.pop()
  // a pie with a lattice, its steam gone long ago
  k.push().move(b, ON, -0.04)
  k.cyl(0, 0, 0, 0.17, 0.235, 0.1, 16, { c: '#b9c4ce', ink: '#46525e', w: 0.7 })
  k.lathe(0, 0.09, 0, [[0.255, 0], [0.26, 0.04], [0.2, 0.075], [0.1, 0.1], [0.01, 0.105]], 16, { c: '#e2a04c', ink: '#6e3f12', bands: ['#c98236', '#e8ab58', '#e8ab58', '#e8ab58'] }) // prettier-ignore
  for (const s of [-0.09, 0, 0.09]) {
    k.seg([s, 0.2 - Math.abs(s) * 0.3, -0.16], [s, 0.2 - Math.abs(s) * 0.3, 0.16], '#8a4a18', 1.1)
    k.seg([-0.16, 0.2 - Math.abs(s) * 0.3, s], [0.16, 0.2 - Math.abs(s) * 0.3, s], '#8a4a18', 1.1)
  }
  k.pop()
  k.push().move(c, ON, -0.04)
  k.cyl(0, 0, 0, 0.13, 0.13, 0.27, 14, { c: '#c22f5a', ink: '#5a0f26', w: 0.75 })
  k.cyl(0, 0.27, 0, 0.1, 0.1, 0.03, 12, { c: '#f1d6de', ink: '#5a0f26', w: 0.5 })
  k.cyl(0, 0.29, 0, 0.145, 0.125, 0.07, 14, { c: '#fffaf0', tc: '#e4573d', ink: '#5a0f26', w: 0.7 })
  k.box(0, 0.08, 0.128, 0.15, 0.12, 0.012, { c: '#fffaf0', ink: '#5a0f26', w: 0.45, edge: 0 })
  k.pop()
  // the corn stands up in its leaves
  k.push().move(d, ON, -0.04)
  k.lathe(0, 0.03, 0, [[0.07, 0], [0.115, 0.1], [0.115, 0.25], [0.085, 0.4], [0.03, 0.5]], 10, { c: '#fbd04a', ink: '#7a5206', wedges: ['#fbd04a', '#f3bd2e'], w: 0.75 }) // prettier-ignore
  for (const t of [0.4, 2.5, 4.6]) {
    k.push().ry(t)
    k.solid([[-0.11, 0, 0.09], [0.11, 0, 0.09], [0.09, 0.2, 0.17], [0, 0.36, 0.23], [-0.09, 0.2, 0.17], [0, 0.02, 0.02]], [[0, 1, 2, 3, 4], [1, 0, 5], [2, 1, 5], [3, 2, 5], [4, 3, 5], [0, 4, 5]], { c: '#7cc468', ink: '#23552a', w: 0.65 }) // prettier-ignore
    k.pop()
  }
  k.pop()
}

export function make({ town, add, calm, play, keep, player }) {
  const body = add(gooseBody),
    [neck, head] = [add(gooseNeck), add(gooseHead)],
    legs = [-1, 1].map(() => add(gooseLeg)),
    ribbons = PRIZES.map(() => add((k) => rosette(k, 0.105))),
    [asleep, awake] = [true, false].map((lies) => add((k) => dog(k, lies))),
    zed = add((k) => {
      for (const y of [-0.045, 0.045]) k.box(0, y - 0.01, 0, 0.1, 0.02, 0.012, { c: '#5b6fb0', flat: 1, edge: 0 }) // prettier-ignore
      k.seg([0.045, 0.045, 0.004], [-0.045, -0.045, 0.004], '#5b6fb0', 0.9)
    })
  body.add(neck, ...legs)
  neck.add(head)
  neck.rotation.order = head.rotation.order = 'YXZ'
  neck.position.set(0, 0.62, 0.24)
  head.position.set(0, NECK, 0)
  legs.forEach((leg, i) => leg.position.set((i ? 1 : -1) * 0.1, 0.31, 0.02))
  /** Where each ribbon is worn, and which way it looks. */
  const WORN = [
    [0, 0.6, 0.41, 0, -0.1],
    [0.245, 0.62, 0.06, Math.PI / 2, -0.1],
    [-0.245, 0.62, 0.06, -Math.PI / 2, -0.1],
    [0.02, 0.74, -0.2, 0, -1.2],
  ]
  let has = 0, // as kept
    act = 'rest', // then she takes one, or goes off with them all
    t = 99,
    heard = 0,
    stir = 9,
    folk = [],
    by = [0, 0] // how far she, and the dog, have gone aside for somebody
  town.moving.push((_, __, all) => {
    folk = all ?? []
  })
  const spotOf = (i) =>
    i < 0 ? F.w(...HOME) : F.w(PRIZES[i] + (PRIZES[i] < 0 ? BESIDE : -BESIDE), NEAR)
  /** Where she stands and which way she looks, with so many ribbons on: turned from the table, as if it were none of hers. */
  const rests = (n) => {
    const [x, z] = spotOf(n - 1)
    return { x, z, a: S.a + (n ? 0.5 : -0.9) }
  }
  const way = [spotOf(MOST - 1), ...OFF],
    legsOf = way.slice(1).map((p, i) => Math.hypot(p[0] - way[i][0], p[1] - way[i][1])),
    LONG = legsOf.reduce((a, b) => a + b, 0),
    GO = LONG / PACE,
    TRIP = 2 * GO + AWAY + 1.2
  /** So far along the way she goes off. */
  const along = (d) => {
    let i = 0,
      left = clamp(d / LONG) * LONG
    while (i < legsOf.length - 1 && left > legsOf[i]) left -= legsOf[i++]
    const [a, b] = [way[i], way[i + 1]],
      u = left / legsOf[i]
    return [
      a[0] + (b[0] - a[0]) * u,
      a[1] + (b[1] - a[1]) * u,
      Math.atan2(b[0] - a[0], b[1] - a[1]),
    ]
  }
  const lasts = () => (act === 'take' ? DONE : act === 'off' ? TRIP : 0)
  const busy = () => t < lasts()
  /** Round whoever stands there. */
  function aside(k, x, z, a, dt, me) {
    const [c, s] = [Math.cos(a), Math.sin(a)]
    let want = 0
    for (const p of new Set([me, ...folk])) {
      if (p.inside) continue
      const [u, v] = [(p.x - x) * c - (p.z - z) * s, (p.x - x) * s + (p.z - z) * c]
      if (Math.abs(v) < 1.3 && Math.abs(u) < 0.95) want = (u > 0 ? u - 0.95 : u + 0.95) * (1 - Math.abs(v) / 1.7) // prettier-ignore
    }
    by[k] += (want - by[k]) * Math.min(1, dt * 7)
    return [x + c * by[k], z - s * by[k]]
  }
  return {
    boxes: () => [
      { x: S.x, z: S.z, a: S.a, w: S.w / 2, d: S.d / 2, y: at.y, h: ON + 0.5 },
      { x: body.position.x, z: body.position.z, a: 0, w: 0.35, d: 0.35, y: at.y, h: 1.25 },
    ],
    show(text) {
      has = (text && read(text)) || 0
      act = 'rest'
      t = 99
    },
    touch() {
      if (busy()) {
        t = 99
        return ''
      }
      const all = has === MOST
      act = all ? 'off' : 'take'
      has = tap(has)
      keep(write(has))
      t = calm ? 99 : 0
      heard = 0
      play('quack', 0)
      player(all ? 'glad' : 'curious', 3)
      if (all) return 'The goose walks off down the lane with all four ribbons on. The dog wakes up and runs after her. After a while they are back, and so are the ribbons.' // prettier-ignore
      return `The goose takes the ribbon of the ${['pumpkin', 'pie', 'jam', 'corn'][has - 1]}, looks round, and puts it on. She has ${has} now.` // prettier-ignore
    },
    // she looks round, and the dog turns over in its sleep
    stir() {
      if (busy()) return
      stir = 0
      play('quack', 0)
    },
    step(now, dt, me) {
      t += dt
      stir += dt
      const take = act === 'take' && busy(),
        off = act === 'off' && busy(),
        i = has - 1 // the one she takes
      let { x, z, a } = rests(has),
        walk = 0,
        [lean, look, back, size] = [0, 0, 0, 1],
        there = true
      // ribbons: on their prizes, in her beak, or on her
      let [beak, worn] = [-1, has]
      if (take) {
        const from = rests(has - 1),
          to = spotOf(i),
          u = ease(clamp(t / THERE)),
          [rx, rz] = F.w(PRIZES[i], 0.36), // the ribbon
          faces = Math.atan2(rx - to[0], rz - to[1])
        x = from.x + (to[0] - from.x) * u
        z = from.z + (to[1] - from.z) * u
        walk = u < 1 ? 1 : 0
        const goes = Math.atan2(to[0] - from.x, to[1] - from.z)
        a = t < THERE ? goes : t < LOOKED ? faces : faces + (a - faces) * ease(clamp((t - ON_HER) / (DONE - ON_HER))) // prettier-ignore
        lean = ease(clamp((t - THERE) / (TAKEN - THERE))) * (1 - ease(clamp((t - TAKEN) / (UP - TAKEN)))) // prettier-ignore
        x += Math.sin(faces) * lean * 0.16
        z += Math.cos(faces) * lean * 0.16
        // this way, and that way
        if (t > UP && t < LOOKED) look = Math.sin(((t - UP) / (LOOKED - UP)) * 2 * Math.PI) * 1.5
        back = ease(clamp((t - LOOKED) / 0.3)) * (1 - ease(clamp((t - ON_HER) / 0.25)))
        worn = t > ON_HER - 0.1 ? has : has - 1
        beak = t > TAKEN && worn < has ? i : -1
        for (const [k, when, what] of [[1, TAKEN, 'pop'], [2, LOOKED, 'cloth'], [3, ON_HER, 'quack']]) if (heard < k && t > when) { heard = k; play(what, 0) } // prettier-ignore
      } else if (off) {
        const homeward = t > GO + AWAY,
          d = homeward ? LONG - (t - GO - AWAY) * PACE : t * PACE
        worn = homeward ? 0 : MOST
        there = d < LONG && d > -PACE
        const [px, pz, pa] = along(Math.max(0, d))
        ;[x, z] = aside(0, px, pz, pa, dt, me)
        a = homeward ? pa + Math.PI : pa
        walk = 1
        size = clamp((LONG - d) * 1.6)
        if (homeward && d < 0) {
          // the last bit, to where she stood at first
          const u = ease(clamp(-d / (PACE * 1.2)))
          const [hx, hz] = spotOf(-1)
          x += (hx - x) * u
          z += (hz - z) * u
          a = Math.atan2(hx - px, hz - pz)
        }
        if (Math.floor(t * 1.4) > heard && size > 0.5) {
          heard = Math.floor(t * 1.4)
          play(heard % 3 ? 'patter' : 'quack', 0)
        }
      } else {
        by = [0, 0]
        look = stir < 1.6 && !calm ? Math.sin((stir / 1.6) * 2 * Math.PI) * 1.1 : 0
      }
      const beat = calm ? 0 : t * 13
      body.visible = there && size > 0.02
      body.position.set(x, at.y + (walk && !calm ? Math.abs(Math.sin(beat)) * 0.03 : 0), z)
      body.rotation.set(lean * 0.22, a, walk && !calm ? Math.sin(beat) * 0.09 : 0, 'YXZ')
      body.scale.setScalar(Math.max(0.01, size))
      legs.forEach((leg, j) => {
        leg.rotation.x = walk ? Math.sin(beat + j * Math.PI) * 0.6 : -lean * 0.22
      })
      neck.rotation.set(lean * 0.85 - back * 0.7 + (calm ? 0 : Math.sin(now * 1.3) * 0.03), look * 0.55 + back * 0.5, 0) // prettier-ignore
      head.rotation.set(-lean * 0.5 + back * 0.5, look * 0.75 + back * 2.1, 0)
      body.updateMatrixWorld(true)
      ribbons.forEach((r, j) => {
        r.visible = true
        r.scale.setScalar(1)
        if (j === beak) {
          r.position.set(0, -0.02, 0.32).applyMatrix4(head.matrixWorld)
          r.rotation.set(-0.1, a + look * 1.2 + back * 2.4, 0, 'YXZ')
        } else if (j < worn) {
          const [u, y, v, turn, tip] = WORN[j]
          r.visible = body.visible
          r.position.set(u, y, v).applyMatrix4(body.matrixWorld)
          r.rotation.set(tip, a + turn, 0, 'YXZ')
          r.scale.setScalar(Math.max(0.01, size))
        } else {
          const [u, v] = F.w(PRIZES[j], 0.3)
          r.position.set(u, at.y + ON + 0.1, v)
          r.rotation.set(-0.12, S.a, 0, 'YXZ')
        }
      })
      // the dog: asleep beside the table, or after her
      const [dx, dz] = F.w(...DOG)
      let runs = false
      if (off) {
        const homeward = t > GO + AWAY,
          late = 1.5,
          d = homeward ? LONG - (t - GO - AWAY - 0.5) * PACE * 1.1 : (t - late) * PACE * 1.06
        if (d > 0 && d < LONG) {
          const [px, pz, pa] = along(d),
            // out from its own place, and into it again
            u = ease(clamp(d / 2.4))
          runs = true
          const [qx, qz] = aside(1, px, pz, pa, dt, me)
          awake.position.set(dx + (qx - dx) * u, at.y + Math.abs(Math.sin(t * 15)) * 0.09, dz + (qz - dz) * u) // prettier-ignore
          awake.rotation.set(Math.sin(t * 15) * 0.12, homeward ? pa + Math.PI : pa, 0, 'YXZ')
          awake.scale.setScalar(Math.max(0.01, clamp((LONG - d) * 1.6)))
        } else if (!homeward && d <= 0) {
          runs = true
          awake.position.set(
            dx,
            at.y + (t > 0.6 && !calm ? Math.abs(Math.sin(t * 12)) * 0.07 : 0),
            dz,
          )
          awake.rotation.set(0, S.a + 0.4, 0)
          awake.scale.setScalar(1)
        } else runs = !(homeward && d <= 0) && null
      }
      awake.visible = runs === true
      asleep.visible = runs === false
      const breath = calm ? 0 : Math.sin(now * 1.7)
      asleep.position.set(dx, at.y, dz)
      asleep.rotation.y = S.a + 0.35
      asleep.scale.set(1, 1 + breath * 0.02, 1)
      zed.visible = asleep.visible && !calm && now % 3 < 2
      const u = (now % 3) / 2,
        [zx, zz] = F.w(DOG[0] + 0.1 + u * 0.1, DOG[1] + 0.3)
      zed.position.set(zx, at.y + 0.55 + u * 0.45, zz)
      zed.rotation.set(0, S.a - 0.2, Math.sin(now * 3) * 0.15, 'YXZ')
      zed.scale.setScalar(0.7 + u * 0.7)
    },
  }
}
