// World 9 from above (specs/design/world-09/places.md §1, §2): its five towns round a lake, and the cable cars that go round it. The
// ship lands on the plain in the west, and a car takes AST-3R to a town.
import * as THREE from 'three'
import { ease, lerp, makeWorldMap } from '../world-map/world-map.js'
import { findTown, findWorld, WORLDS } from '../../data/worlds.ts'
import { C, DUSK, SUN, lightUp, newKit } from './look.js'
import { CAR, DECK, FOOT, HOLLOW, PLAIN, PORT, ROCKS, STOPS, atStop, ground } from './map-land.js'
import { PAVED, RAMPS, ROAD, WALK, rise } from './map-roads.js'
import { CARS, RING, RING_STOPS, SPUR, SPUR_STOPS } from './map-line.js'
import { scenery } from './map-scenery.js'

const PI = Math.PI
/** Where each town's middle is, how high, where its name stands [x, y, z], and how close the view comes to it. */
const PLACES = {
  equations: { ...ROCKS.equations, name: [-19.6, 0, -0.75] },
  quadratics: { x: 0.6, z: -8.6, y: 0, name: [3.95, 0, -4.7] },
  functions: { ...ROCKS.functions, name: [16.9, 0, 0.2] },
  growth: { x: HOLLOW.x, z: HOLLOW.z, y: 0, name: [17.5, 0, 12.9], built: true },
  data: { ...ROCKS.data, name: [-19.9, 0, 14.6] },
}
// Names and subjects are data (specs/worlds/world-09.yaml).
export const TOWNS = Object.entries(PLACES).map(([id, { x, y, z, built }]) => {
  const { name, subject } = findTown(findWorld(WORLDS, 9), id)
  return { id, name, line: subject, x, y, z, ...(built && { built }), close: [13, 10.4, 15, 24] }
})

/** Where AST-3R waits on each platform. */
export const HOME = Object.fromEntries(
  Object.entries(STOPS).map(([id, s]) => [id, atStop(s, 0, DECK.wait)]),
)
/** How high AST-3R's wheels are at a place that it goes to. */
export function floorAt(x, z) {
  for (const s of Object.values(STOPS)) {
    const [dx, dz] = [x - s.at[0], z - s.at[1]],
      [u, v] = [dx * s.way[0] + dz * s.way[1], dx * s.out[0] + dz * s.out[1]]
    // over the platform, and in a car that stands at it
    const [a, b] = s.ends
    if (u > a - (s === STOPS.spaceport ? 1 : 0) && u < b + 1e-6 && v > -0.4 && v < DECK.to)
      return s.level + 0.01
  }
  for (const { up, on, top } of Object.values(RAMPS)) {
    const near = (line) => line.reduce((m, p) => (far(p) < far(m) ? p : m)),
      far = ([a, b]) => Math.hypot(a - x, b - z),
      [a, b] = [near(up), near(on)]
    if (Math.min(far(a), far(b)) >= ROAD) continue
    if (far(b) <= far(a)) return top.high([x, z]) + PAVED + 0.01
    if (a[2]) return a[2] + PAVED + 0.01
  }
  if (Math.hypot(x - PORT.x, z - PORT.z) < PORT.r) return 0.035
  // a road goes up a little to a platform on the plain
  return Math.max(Math.max(ground(x, z), PLAIN) + 0.03, rise([x, z], -PAVED) + PAVED + 0.01)
}

export const makeWorld9Map = (host, env) =>
  makeWorldMap(host, env, {
    towns: TOWNS,
    port: {
      ...PORT,
      y: 0.04,
      size: 0.56,
      shade: 2.1,
      door: [0.9, 0.36],
      foot: [...FOOT, 0.03],
      walk: WALK.slice(1),
    },
    homes: HOME,
    faces: (where) => (where === 'spaceport' ? 0.9 : 0.5),
    hero: 0.78,
    floorAt,
    sky: 0xe7cfa2,
    light: lightUp,
    sun: SUN,
    wash: DUSK,
    shadow: { left: -48, right: 44, top: 39, bottom: -30 },
    pitch: 0.66,
    high: true,
    open: 19.4,
    land: { x0: -23.6, x1: 22, z0: -19.2, z1: 17 },
    edge: { x0: -33, x1: 33, z0: -46, z1: 33 },
    nameAt: (n) => PLACES[n.id].name,
    pins: { growth: [HOLLOW.x + 0.5, 1.2, HOLLOW.z - 3.2] },
    build,
  })

/** The land, and the cable cars that are its ride. */
function build(stage) {
  const { scene, R, S, calm } = stage
  scenery(stage)

  // the cars: open above a low wall, so that whoever is in one can be seen
  const all = R.parts()
  const LOOKS = [
    [C.clay, C.clayI],
    [C.slate, C.slateI],
    [C.plum, C.ink],
  ]
  const car = (i) => {
    const k = newKit(),
      [c, ink] = LOOKS[i],
      { u, v, hang, high, under } = CAR
    k.push().move(0, -hang, 0)
    k.box(0, -under, 0, v * 2, under, u * 2, { c: C.stone3, tc: C.warm, ink, w: 0.8, edge: 0.4 })
    // its two ends, and corner posts. The sides are open where the platforms are
    for (const e of [-1, 1]) {
      k.box(0, 0, e * (u - 0.035), v * 2, 0.42, 0.06, { c, ink, w: 0.7, edge: 0.4 })
      for (const s of [-1, 1])
        k.box(s * (v - 0.035), 0.38, e * (u - 0.035), 0.05, high - 0.46, 0.05, {
          c,
          ink,
          w: 0.7,
          edge: 0,
        })
    }
    k.box(0, high - 0.12, 0, v * 2 + 0.08, 0.12, u * 2 + 0.08, { c, ink, edge: 0.5 })
    k.box(0, high, 0, v * 1.3, 0.09, u * 1.3, { c, ink, edge: 0.4, w: 0.8 })
    k.pop()
    k.rod([0, high + 0.07 - hang, 0], [0, -0.02, 0], 0.035, 5, {
      c: C.steel,
      ink: C.steelI,
      w: 0.7,
    })
    k.box(0, -0.06, 0, 0.12, 0.12, 0.34, { c: C.gold, ink: C.goldI, w: 0.7 })
    const node = all.add(k)
    node.rotation.order = 'YXZ'
    return node
  }
  const ring = CARS.map((_, i) => car(i % 2)),
    lone = car(2)
  all.join()
  scene.add(all.root)
  // a soft shade under each, on whatever is below it
  const shades = new THREE.InstancedMesh(
    new THREE.PlaneGeometry(1, 1).rotateX(-PI / 2),
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      vertexShader:
        'varying vec2 v;void main(){v=uv*2.-1.;vec4 p=modelViewMatrix*instanceMatrix*vec4(position,1.);p.z+=.05;gl_Position=projectionMatrix*p;}',
      fragmentShader:
        'varying vec2 v;void main(){float a=(1.-smoothstep(.7,1.,length(v)))*.3;gl_FragColor=vec4(.3,.16,.3,a);}',
    }),
    ring.length + 1,
  )
  shades.frustumCulled = false
  shades.renderOrder = 1
  scene.add(shades)

  /** Which rope AST-3R is on, or was last. */
  const line = () => (S.leg === 'spur' ? SPUR : RING),
    m = new THREE.Matrix4(),
    across = new THREE.Vector3(),
    lean = new THREE.Vector3()
  S.swing = new THREE.Quaternion()
  let sway = 0, // how far the cars lean along the line, and how fast that changes
    speed = 0,
    was = 0
  const legs = (from, to) => {
    if (from === 'data')
      return [
        ['spur', SPUR_STOPS.data, SPUR_STOPS.spaceport],
        ...(to === 'spaceport' ? [] : legs('spaceport', to)),
      ]
    if (to === 'data')
      return [
        ...(from === 'spaceport' ? [] : legs(from, 'spaceport')),
        ['spur', SPUR_STOPS.spaceport, SPUR_STOPS.data],
      ]
    // whichever way round the lake is shorter
    const L = RING.length,
      by = RING_STOPS[to] - RING_STOPS[from]
    return [['ring', RING_STOPS[from], RING_STOPS[from] + by - Math.round(by / L) * L]]
  }
  const seat = (kind, s) => {
    const p = (kind === 'spur' ? SPUR : RING).at(s)
    return [p.x, p.z, p.y - CAR.hang + 0.01]
  }
  return {
    name: 'car',
    park(where) {
      S.leg = where === 'data' ? 'spur' : 'ring'
      S.ring = RING_STOPS[where] ?? RING_STOPS.spaceport
      S.spur = SPUR_STOPS[where] ?? SPUR_STOPS.spaceport
      sway = speed = was = 0
    },
    go(from, to) {
      return legs(from, to).map(([kind, a, b], i, all) => {
        const stop = i < all.length - 1 ? 'spaceport' : to
        return {
          on: [
            [...HOME[i ? 'spaceport' : from], STOPS[i ? 'spaceport' : from].level + 0.01],
            seat(kind, a),
          ],
          // about the same pace for each, and never so short that it is over before it is seen
          ms: Math.max(2400, Math.min(6200, Math.abs(b - a) * 300)),
          at(k) {
            S.leg = kind
            S[kind] = lerp(a, b, ease(k))
            S.way = Math.sign(b - a)
          },
          off: [[...HOME[stop], STOPS[stop].level + 0.01]],
        }
      })
    },
    seat() {
      const p = line().at(S[S.leg])
      lean.set(0, 0.01 - CAR.hang, 0).applyQuaternion(S.swing)
      // looks where it is going, and half out of the open side at the view
      const to = S.way < 0 ? p.yaw + PI : p.yaw
      return [
        p.x + lean.x,
        p.z + lean.z,
        p.y + lean.y,
        Math.atan2(Math.sin(to), Math.cos(to)) * 0.55,
      ]
    },
    step(t, dt, { busy }) {
      // they swing a little as they set off and slow down, and hang still while someone gets in or out
      const v = (S[S.leg] - was) / Math.max(dt, 1e-3),
        push = was ? Math.max(-9, Math.min(9, v - (S.speed ?? 0))) : 0
      S.speed = was ? v : 0
      was = S[S.leg]
      const still = busy && S.on === 'ground'
      speed += (-sway * 14 - speed * (still ? 9 : 1.8)) * dt + (calm ? 0 : push * 0.012)
      sway = Math.max(-0.1, Math.min(0.1, sway + speed * dt)) * (still ? Math.exp(-dt * 6) : 1)
      const place = (node, i, rope, s, idle) => {
        const p = rope.at(s),
          a = sway + (calm || idle === null ? 0 : Math.sin(t * 1.3 + idle * 2.1) * 0.018)
        node.position.set(p.x, p.y, p.z)
        node.rotation.set(-a, p.yaw, 0)
        const y = Math.max(ground(p.x, p.z), PLAIN - 2) + 0.03
        shades.setMatrixAt(i, m.makeScale(1.25, 1, 1.05).setPosition(p.x, y, p.z))
        if (node === (S.leg === 'spur' ? lone : ring[0]))
          S.swing.setFromAxisAngle(across.set(Math.cos(p.yaw), 0, -Math.sin(p.yaw)), -a)
      }
      ring.forEach((node, i) => place(node, i, RING, S.ring + CARS[i], i ? i : null))
      place(lone, ring.length, SPUR, S.spur, null)
      shades.instanceMatrix.needsUpdate = true
      all.sync()
    },
    dispose() {
      all.dispose()
      shades.dispose()
    },
    ring,
    lone,
  }
}
