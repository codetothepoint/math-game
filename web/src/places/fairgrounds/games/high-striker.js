import { next, read, RISE, who, WHO, write } from '../../../town-games/high-striker/striker.ts'
import { makeFigures } from '../../hearthbake/figures.js'
import { clamp, ease, put } from '../../town/copies.js'
import { SPOTS, YAW } from '../land.js'
import { FAIR, FLAGS } from '../parts.js'
import { arms, goat, mouse } from './beasts.js'
import { spotAt } from './spot.js'
// The high striker (specs/games/w04-fairgrounds.md FF-601 to FF-603): a tower in four equal parts with a bell on top, a pad at its foot,
// and a mouse, a child and a goat who wait for their go with the mallet. AST-3R has no mallet: it only rolls onto the pad.
export { read }
const S = SPOTS.striker,
  F = spotAt({ x: S.x, z: S.z, a: YAW }),
  [TX, TZ] = F.w(0, -0.45), // the tower
  [PX, PZ] = F.w(0, 0.62), // the pad
  FOOT = 0.42, // where the track begins, and how high a quarter of it is
  QUARTER = 0.92,
  TOP = FOOT + 4 * QUARTER,
  UP = 0.62, // seconds to the top, for whoever gets there
  FALL = 0.75,
  HIT = 0.55, // from the tap to the blow
  WALK = 0.55
export const at = { x: TX, z: TZ }
/** Where the three wait, and where each stands to strike. */
const WAITS = [
    [-1.12, -0.1],
    [2.05, -0.25],
    [1.28, -0.5],
  ].map((p) => F.w(...p)),
  STRIKES = [-0.82, 0.8, 0.86].map((u) => F.w(u, u > 0 ? 0.6 : 0.72))
export const solids = [
  { x: TX, z: TZ, a: YAW, w: 0.5, d: 0.42 },
  ...WAITS.map(([x, z], i) => ({ x, z, r: [0.2, 0.3, 0.32][i] })),
]
const PARTS = ['#3f7fcb', '#2f9c93', '#fbc231', '#e4573d']

export function still(k) {
  const wood = { c: '#a5692f', ink: '#5a3518' }
  k.ry(YAW)
  k.box(0, 0, 0, 1, 0.16, 0.8, { ...wood, c: '#c98d4c' })
  for (const s of [-1, 1]) k.rod([s * 0.42, 0.14, -0.16], [s * 0.16, 1.5, -0.1], 0.05, 6, wood)
  k.box(0, 0.16, 0, 0.62, TOP - 0.02, 0.2, { c: '#fffaf0', ink: FAIR.redI })
  // four equal parts, each in its own color, with a line at every quarter
  PARTS.forEach((c, i) => {
    const y = FOOT + i * QUARTER
    for (const [z, turn] of [
      [0.104, 0],
      [-0.104, Math.PI],
    ]) {
      k.push().move(0, 0, z).ry(turn) // prettier-ignore
      k.face([[-0.27, y + 0.015], [0.27, y + 0.015], [0.27, y + QUARTER - 0.015], [-0.27, y + QUARTER - 0.015]], 0, c) // prettier-ignore
      k.pop()
    }
    if (i) for (const s of [-1, 1]) k.box(s * 0.36, y - 0.03, 0.02, 0.13, 0.06, 0.2, { c: '#fffaf0', ink: FAIR.redI, w: 0.6, edge: 0 }) // prettier-ignore
  })
  // the track that the puck goes up
  k.box(0, FOOT - 0.1, 0.12, 0.09, 4 * QUARTER + 0.14, 0.03, { c: '#5b6470', ink: '#2a3038', w: 0.6, edge: 0 }) // prettier-ignore
  k.box(0, TOP + 0.14, 0, 0.78, 0.1, 0.34, { ...wood, c: FAIR.red, ink: FAIR.redI })
  // what the bell hangs from
  for (const s of [-1, 1]) k.rod([s * 0.3, TOP + 0.22, 0], [s * 0.3, TOP + 0.86, 0], 0.035, 6, { c: FAIR.brass, ink: FAIR.brassI, w: 0.7 }) // prettier-ignore
  k.rod([-0.36, TOP + 0.86, 0], [0.36, TOP + 0.86, 0], 0.035, 6, { c: FAIR.brass, ink: FAIR.brassI, w: 0.7 }) // prettier-ignore
  // a plank from its foot to the pad
  k.box(0, 0, 0.62, 0.2, 0.045, 0.7, { ...wood, w: 0.7 })
}
const CHILD = {
  ...{ name: 'A child', skin: 'gold', style: 'tail', hair: '#5a3420', hairLine: '#2a150a' },
  ...{ hairHi: '#94603e', kid: 1, size: 0.82, body: 27, leg: 13, wide: 16, short: 1 },
  ...{ shirt: ['#fbc231', '#d39a12', '#6f4a05'], stripes: '#fff3d6' },
  ...{ legs: ['#3f7fcb', '#2c5f9e', '#12304f'], shoe: ['#d9503a', '#5a160c'] },
}
const PAPER = 26

export function make({ scene, add, many, calm, play, keep, player, person }) {
  const pad = add((k) => {
      k.cyl(0, 0, 0, 0.36, 0.36, 0.05, 18, { c: '#5b6470', ink: '#2a3038', w: 0.7 })
      k.cyl(0, 0.05, 0, 0.31, 0.29, 0.05, 18, { c: FAIR.yellow, ink: FAIR.yellowI, w: 0.7 })
    }),
    puck = add((k) => {
      k.box(0, -0.08, 0, 0.34, 0.16, 0.1, { c: FAIR.cream, ink: FAIR.redI, w: 0.8 })
      k.ball(0, 0, 0.06, 0.05, { c: FAIR.red, ink: FAIR.redI, n: 8, m: 5, w: 0.5 })
    }),
    bell = add((k) => {
      k.lathe(0, 0, 0, [[0.21, -0.36], [0.2, -0.32], [0.14, -0.22], [0.125, -0.1], [0.07, -0.02], [0.02, 0]], 14, { c: FAIR.brass, ink: FAIR.brassI, bands: [FAIR.brassL, FAIR.brass, FAIR.brass, FAIR.brassL, FAIR.brass] }) // prettier-ignore
      k.ball(0, -0.37, 0, 0.055, { c: '#8a5a12', ink: FAIR.brassI, n: 7, m: 5, w: 0.5 })
    }),
    mallet = add((k) => {
      k.rod([0, -0.1, 0], [0, 0.86, 0], 0.03, 6, { c: '#e0a865', ink: '#5a3518', w: 0.7 })
      k.push().move(0, 0.86, 0).rx(Math.PI / 2) // prettier-ignore
      k.cyl(0, -0.2, 0, 0.13, 0.13, 0.4, 12, { c: FAIR.red, ink: FAIR.redI })
      for (const y of [-0.13, 0.08]) k.cyl(0, y, 0, 0.136, 0.136, 0.05, 12, { c: FAIR.brass, ink: FAIR.brassI, w: 0.4 }) // prettier-ignore
      k.pop()
    }),
    hands = add((k) => arms(k, 0.12, 0.24, '#fffaf0', '#5a4636')),
    beasts = [add(mouse), null, add(goat)],
    paper = many((k, i) => {
      k.box(0, -0.035, 0, 0.07, 0.07, 0.008, { c: FLAGS[i % 4], ink: FAIR.ink, w: 0.35, edge: 0 })
    }, PAPER),
    figure = makeFigures().person(CHILD)
  mallet.rotation.order = hands.rotation.order = 'YXZ'
  scene.add(figure)
  let yaw = YAW
  figure.children[1].onBeforeRender = (_, __, camera) => {
    const e = camera.matrixWorld.elements
    yaw = Math.atan2(e[8], e[10])
  }
  let turn = 0, // whose it is: as kept
    going = -1, // who has it just now
    t = 99,
    rang = false,
    struck = false,
    nudge = 9,
    holds = 0 // under reduce motion: for how long the end of a go is still to be seen
  const lasts = () => (going === 3 ? 2.9 : HIT + 2 * WALK + UP + FALL)
  const busy = () => going >= 0 && t < lasts()
  /** From the tap to the blow. */
  const blow = () => (going === 3 ? 0.12 : WALK + HIT)
  /** How far up the puck is, 0 to 1. */
  function high() {
    if (going < 0 || !busy()) return 0
    const u = t - blow(),
      top = RISE[going],
      up = UP * Math.sqrt(top)
    if (u < 0) return 0
    if (u < up) return top * (1 - (1 - u / up) ** 2)
    // at the bell it hangs a moment
    const w = u - up - (going === 3 ? 0.25 : 0.05)
    return w < 0 ? top : top * Math.max(0, 1 - (w / FALL) ** 2)
  }
  const has = (i) => busy() && going === i
  return {
    boxes: () => [
      { x: TX, z: TZ, a: YAW, w: 0.45, d: 0.3, y: at.y, h: TOP + 1 },
      { x: PX, z: PZ, a: YAW, w: 0.4, d: 0.4, y: at.y, h: 0.3 },
      ...WAITS.map(([x, z], i) => ({ x, z, a: YAW, w: 0.26, d: 0.26, y: at.y, h: [0.65, 1.7, 1.5][i] })), // prettier-ignore
    ],
    show(text) {
      turn = (text && read(text)) || 0
      going = -1
      holds = 0
      t = 99
    },
    /** When it is AST-3R's turn, it rolls there first: onto the pad. */
    get beside() {
      return who(turn) === 'aster' && !busy() ? [PX, PZ] : undefined
    },
    touch(me) {
      if (busy()) {
        t = 99
        holds = 0
        return ''
      }
      const now = WHO.indexOf(who(turn))
      if (now === 3 && Math.hypot(me.x - PX, me.z - PZ) > 0.3) {
        // near already, but not on the pad
        if (!me.path.length) me.go([PX, PZ], () => this.touch(me, true))
        if (me.path.length || Math.hypot(me.x - PX, me.z - PZ) > 1.2) return ''
      }
      going = now
      turn = next(turn)
      keep(write(turn))
      // under reduce motion only how it comes out is seen, for a moment: the puck at its height, and whoever did it (TG-50)
      holds = calm ? 1.6 : 0
      t = calm ? blow() + UP * Math.sqrt(RISE[going]) + 0.01 : 0
      rang = struck = calm
      if (now === 3) {
        me.face = YAW
        player('glad', 3.2)
        for (const id of ['hisako', 'satyendra']) person(id, 'glad', 3, 0.6)
        if (calm) play('bell')
        return 'AST-3R only rolls onto the pad. Up goes the puck, all the way, and rings the bell. Everybody throws paper.' // prettier-ignore
      }
      play(calm ? 'thump' : 'hop')
      player('curious', 2)
      return [
        'A mouse takes the mallet, and the puck goes a quarter of the way up.',
        'A child takes the mallet, and the puck goes half way up.',
        'A goat takes the mallet, and the puck goes three quarters of the way up.',
      ][now]
    },
    // whoever's go it is hops
    stir() {
      nudge = 0
      play('hop')
    },
    step(time, dt, me) {
      if (holds > 0) {
        if ((holds -= dt) <= 0) t = 99
      } else t += dt
      nudge += dt
      if (busy() && !struck && t > blow()) {
        struck = true
        play('thump')
        if (going === 3) play('windup')
      }
      if (busy() && !rang && struck && t > blow() + UP * Math.sqrt(RISE[going])) {
        rang = true
        if (going === 3) {
          play('bell')
          play('clap')
        } else play('clack')
      }
      const h = high(),
        ring = going === 3 && rang && busy() ? t - blow() - UP : 9,
        onPad = Math.hypot(me.x - PX, me.z - PZ) < 0.5
      const [ux, uz] = F.w(0, -0.45 + 0.17)
      puck.position.set(ux, at.y + FOOT + 0.06 + h * (4 * QUARTER - 0.02), uz)
      puck.rotation.y = YAW
      pad.position.set(PX, at.y + (onPad || (struck && t < blow() + 0.25) ? -0.035 : 0), PZ)
      bell.position.set(TX, at.y + TOP + 0.84, TZ)
      bell.rotation.set(0, YAW, ring < 2 ? Math.sin(ring * 22) * 0.5 * (1 - ring / 2) : 0, 'YXZ')
      // the three, each in its place, or by the pad with the mallet
      let held = null
      for (let i = 0; i < 3; i++) {
        const go = has(i) ? ease(clamp(t / WALK)) * (1 - ease(clamp((t - lasts() + WALK) / WALK))) : 0, // prettier-ignore
          [x0, z0] = WAITS[i],
          x = x0 + (STRIKES[i][0] - x0) * go,
          z = z0 + (STRIKES[i][1] - z0) * go,
          walks = go > 0 && go < 1,
          cheer = ring < 2 && !calm ? Math.abs(Math.sin(ring * 9 + i)) * 0.16 : 0,
          mine = i === turn && nudge < 0.6 && !busy() && !calm ? Math.sin((nudge / 0.6) * Math.PI) * 0.14 : 0, // prettier-ignore
          y = at.y + cheer + mine + (walks && !calm ? Math.abs(Math.sin(t * 14)) * 0.05 : 0),
          face = go > 0.5 ? Math.atan2(PX - x, PZ - z) : YAW - 0.35 + i * 0.35,
          swing = has(i) ? clamp((t - WALK - 0.12) / (HIT - 0.12)) : 0
        if (i === 1) {
          figure.position.set(x, y, z)
          figure.show({ phi: face - yaw, step: walks ? (t * 1.6) % 1 : null, blink: Math.sin(time * 1.3) > 0.985, mood: ring < 2 || (has(1) && rang) ? 'glad' : 'calm', wave: ring < 2, carry: null, t: time }, yaw) // prettier-ignore
        } else {
          beasts[i].position.set(x, y, z)
          beasts[i].rotation.set(has(i) ? Math.sin(swing * Math.PI) * 0.2 : 0, face + (calm ? 0 : Math.sin(time * 1.1 + i) * 0.08), 0, 'YXZ') // prettier-ignore
        }
        if (has(i) && go > 0.02) held = { i, x, y, z, face, swing }
      }
      // the mallet: leaning on the tower, or in somebody's hands, back over the shoulder and down on the pad
      hands.visible = !!held && held.i !== 1
      if (held) {
        const { i, x, y, z, face, swing } = held,
          size = [0.62, 0.76, 0.84][i],
          grip = [0.24, 0.62, 0.78][i],
          // up and back, then down: 0 is upright, and forward is more
          a = swing < 0.6 ? -0.95 * ease(swing / 0.6) : -0.95 + 2.75 * ((swing - 0.6) / 0.4) ** 2,
          out = [0.2, 0.32, 0.34][i],
          low = Math.max(0, a) * [0.02, 0.14, 0.2][i],
          p = [x + Math.sin(face) * out, y + grip - low, z + Math.cos(face) * out]
        mallet.position.set(...p)
        mallet.rotation.set(Math.min(a, 1.72), face, 0)
        mallet.scale.setScalar(size)
        hands.position.set(...p)
        hands.rotation.set(0.2 - low, face, 0)
        hands.scale.setScalar(i ? 1.15 : 0.7)
      } else {
        const [x, z] = F.w(0.52, -0.2)
        mallet.position.set(x, at.y + 0.1, z)
        mallet.rotation.set(-0.12, YAW, 0.2)
        mallet.scale.setScalar(0.86)
      }
      // paper in the air, from all who stand by
      for (let i = 0; i < PAPER; i++) {
        const u = ring - (i % 5) * 0.05,
          show = u > 0 && u < 1.9 && !calm,
          a = i * 2.4,
          far = 0.5 + (i % 6) * 0.28
        paper.put(i, show ? put(PX + Math.cos(a) * far * (0.5 + u), at.y + Math.max(0.03, 0.8 + (3.2 + (i % 4) * 0.5) * u - 3.1 * u * u), PZ + Math.sin(a) * far * (0.5 + u), a + u * 3, 1.25, u * 7 + i, u * 5) : null) // prettier-ignore
      }
    },
  }
}
