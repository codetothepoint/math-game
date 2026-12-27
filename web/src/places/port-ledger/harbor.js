import * as THREE from 'three'
import { rrect } from '../../drawing/kit.js'
import { C } from '../town/parts.js'
import { BARGE, CRANE, STAGE, bank, farBank } from './land.js'
// The water in front of Port Myriad and what is on it: the harbor crane at work over a barge, and the steamer, which comes from
// the north, lies at Napier's Landing a while, and steams on down the river (specs/design/world-04/port-ledger/port-myriad.md §3).
export const WATER = -0.78
const smooth = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}
/** Where the steamer's middle runs: out in the harbor, clear of the barge, and in to the stage. */
const BERTH = { x: -6.62, z: 0.2 }
export const lane = (z) => {
  const near = smooth(-16, -3.5, z) * (1 - smooth(8, 30, z)),
    mid = (bank(z) + farBank(z)) / 2
  return (
    (Math.abs(z) < 26 ? -11.5 : -11.5 + (mid + 11.5) * smooth(26, 60, Math.abs(z))) * (1 - near) +
    BERTH.x * near
  )
}
const ROUND = 150, // seconds from one call at the landing to the next
  FAR = 120
/** Where the steamer is, t seconds after it tied up: how far down the river, and whether it lies at the stage. */
export const steaming = (t) => {
  const a = ((t % ROUND) + ROUND) % ROUND,
    // it gathers way slowly, and slows down as gently
    go = (s) => (s < 12 ? (s * s) / 24 : s - 6) * 3.4
  if (a < 55) return { z: BERTH.z, tied: true }
  if (a < 100) return { z: BERTH.z + go(a - 55), tied: false }
  return { z: BERTH.z - go(ROUND - a), tied: false }
}

export function buildHarbor(town) {
  const { out, zone, put, solid, vol, spotFrame, add, steamer, pigeons, q, PORT } = town
  const k = zone(),
    crate = { c: PORT.crate, tc: PORT.crateT, ink: C.woodI },
    yellow = { c: PORT.yellow, ink: C.yellowI },
    brace = { c: '#f1b93a', ink: C.yellowI },
    steel = { c: '#8a97a3', ink: '#2b3640' },
    rope = { c: '#4a2318', ink: '#4a2318', w: 0.4 }

  /* ---- the harbor crane ---- */
  const f = spotFrame(CRANE.x, CRANE.z, -Math.PI / 2)
  put(f, () => {
    for (const x of [-1.15, 1.15])
      for (const z of [-1, 1]) {
        k.rod([x * 1.25, 0, z * 1.25], [x * 0.75, 3.6, z * 0.75], 0.15, 8, yellow)
        k.box(x * 1.25, 0, z * 1.25, 0.55, 0.26, 0.55, steel)
      }
    for (const z of [-1, 1])
      for (const s of [-1, 1])
        k.rod([s * 1.265, 1.1, z * 1.1], [s * -0.98, 3, z * 0.85], 0.07, 6, brace)
    k.cyl(0, 3.55, 0, 1.15, 1.15, 0.3, 18, steel)
    k.box(0, 3.85, -0.35, 1.7, 1.5, 2, { c: PORT.red, ink: C.brickI, tc: '#e2745c' })
    k.box(0, 5.35, -0.35, 1.95, 0.14, 2.3, { c: '#fdf0d0', ink: C.stoneL })
    const pane = (w) => {
      const p = rrect(w, 0.72, 0.08, 3, 0, 0.36)
      k.face(p, 0.01, C.glass)
      k.path(
        p.map((v) => [...v, 0.02]),
        C.brickI,
        0.7,
        true,
      )
    }
    k.push().move(0, 4.25, 0.65)
    pane(1.15)
    k.pop()
    for (const s of [-1, 1]) {
      k.push()
        .move(s * 0.85, 4.25, -0.2)
        .ry((s * Math.PI) / 2)
      pane(1)
      k.pop()
    }
    // the jib
    const [a, b] = [
        [4.4, 0.7],
        [8.6, 6.9],
      ],
      at = (t) => [0, 1].map((i) => a[i] + (b[i] - a[i]) * t)
    for (const x of [-0.42, 0.42]) k.rod([x, ...a], [x * 0.35, ...b], 0.11, 8, yellow)
    for (let i = 1; i < 8; i++) {
      const t = i / 8,
        n = 0.42 * (1 - t * 0.65),
        [y, z] = at(t)
      k.rod([-n, y, z], [n * (i % 2 ? 1 : 0.9), y + 0.25, z + 0.38], 0.045, 5, { ...brace, w: 0.6 })
    }
    k.rod([0, 5.45, -0.7], [0, 6.9, -0.9], 0.09, 7, yellow)
    k.seg([0, 6.9, -0.9], [0, ...b], '#4a2318', 0.75)
    k.seg([0, 6.9, -0.9], [0, 5.4, -1.2], '#4a2318', 0.75)
    k.ball(0, ...b, 0.2, { c: PORT.red, ink: C.brickI, n: 9, m: 6 })
  })
  for (const x of [-1.44, 1.44])
    for (const z of [-1.25, 1.25]) solid(f, x - 0.3, x + 0.3, z - 0.3, z + 0.3)
  solid(f, -1.2, 1.2, -1, 1) // nobody walks under it
  vol(f, -1.2, 1.2, -1.2, 1.2, 3.5, 5.5)
  // what it is lifting, up out of the barge and down again
  {
    const [x, z] = f.w(0, 6.9),
      load = add(
        (k) => {
          k.rod([0, 0.85, 0], [0, 1.4, 0], 0.03, 5, rope)
          for (const u of [-0.4, 0.4])
            for (const v of [-0.5, 0.5]) k.seg([0, 1.3, 0], [u, 0.78, v], '#4a2318', 0.6)
          for (let j = 0; j < 2; j++)
            for (let i = 0; i < 2; i++)
              k.box(0, j * 0.4, -0.29 + i * 0.58, 0.78, 0.38, 0.54, { ...crate, w: 0.8 })
        },
        x,
        2,
        z,
        true,
      ),
      line = add((k) => k.rod([0, 0, 0], [0, 1, 0], 0.03, 5, rope), x, 0, z)
    out.load = load
    out.moving.push((t) => {
      const y = 0.85 + 2.6 * (0.5 - 0.5 * Math.cos(t * 0.22)) ** 1.5
      load.position.y = y
      load.rotation.y = Math.sin(t * 0.5) * 0.12
      line.position.y = y + 1.35
      line.scale.y = 8.6 - y - 1.35
    })
  }

  /* ---- the barge under it ---- */
  k.push().move(BARGE.x, WATER, BARGE.z)
  {
    const hull = [
      [-1.25, -3.6],
      [-1.3, 3],
      [-0.9, 3.8],
      [0.9, 3.8],
      [1.3, 3],
      [1.25, -3.6],
    ]
    k.plate(hull, -0.1, 0.62, { c: '#4f7fb8', sc: '#3f6ca3', ink: '#1c3259' })
    k.plate(
      hull.map(([x, z]) => [x * 0.88, z * 0.94]),
      0.62,
      0.68,
      { c: '#d9a566', ink: C.woodI },
    )
    for (const [x, z, n] of [
      [-0.55, -2.6, 2],
      [0.45, -2.6, 1],
      [-0.55, -1.7, 1],
      [0.45, -1.7, 2],
      [-0.55, 1.6, 2],
      [0.45, 1.6, 2],
      [0, 2.6, 1],
    ])
      for (let j = 0; j < n; j++) k.box(x, 0.68 + j * 0.72, z, 0.86, 0.7, 0.78, crate)
  }
  k.pop()

  /* ---- a rowing boat at each end of the quay ---- */
  for (const [z, c, ink, a] of [
    [29.6, '#fbc84a', C.yellowI, 0.05],
    [-31, '#4fb0a6', C.tealI, -0.06],
  ]) {
    k.push().move(-1.25, WATER, z).ry(a)
    const hull = [
      [-0.52, -1.35],
      [-0.66, -0.4],
      [-0.6, 0.7],
      [-0.3, 1.45],
      [0, 1.75],
      [0.3, 1.45],
      [0.6, 0.7],
      [0.66, -0.4],
      [0.52, -1.35],
    ]
    k.plate(hull, -0.1, 0.36, { c, sc: c, ink })
    k.plate(
      hull.map(([x, z]) => [x * 0.82, z * 0.88]),
      0.36,
      0.365,
      { c: '#8a5a34', flat: 1, edge: 0 },
    )
    for (const z of [-0.75, 0.05, 0.8])
      k.box(0, 0.33, z, z > 0.5 ? 0.86 : 1.08, 0.07, 0.24, { c: C.woodL, ink: C.woodI, w: 0.7 })
    for (const s of [-1, 1]) {
      k.rod([s * 0.2, 0.45, -1.1], [s * 0.26, 0.45, 0.9], 0.035, 5, {
        c: C.woodL,
        ink: C.woodI,
        w: 0.6,
      })
      k.box(s * 0.27, 0.42, 1.1, 0.16, 0.05, 0.46, { c: C.woodL, ink: C.woodI, w: 0.6 })
    }
    k.pop()
    // tied to the nearest bollard
    k.path(
      [
        [0.62, 0.4, z + (z > 0 ? 4 : 2.6)],
        [-0.3, 0.12, z + (z > 0 ? 3 : 2.3)],
        [-1.2, WATER + 0.4, z + 1.6],
      ],
      '#8a6a45',
      0.9,
    )
  }

  /* ---- reeds, where the banks are green ---- */
  for (const z of [38.6, 42, 46.5, -38.8, -43, -48])
    for (let i = 0; i < 9; i++) {
      const [a, b] = [bank(z) - 0.7 + (q() - 0.5) * 1.3, z + (q() - 0.5) * 1.3],
        h = 0.8 + q() * 0.6
      k.seg([a, -0.7, b], [a + 0.08, h - 0.7, b], '#4f8a46', 0.9)
      if (i % 2)
        k.rod([a + 0.08, h - 0.75, b], [a + 0.09, h - 0.48, b], 0.055, 5, {
          c: '#9a5a2c',
          ink: C.woodI,
          w: 0.5,
        })
    }

  /* ---- the water: flat blue with slow, rounded strokes ---- */
  {
    const g = new THREE.PlaneGeometry(90, 300).rotateX(-Math.PI / 2),
      u = { t: { value: 0 } }
    const sea = new THREE.Mesh(
      g,
      new THREE.ShaderMaterial({
        uniforms: u,
        vertexShader:
          'varying vec2 vP;void main(){vec4 p=modelMatrix*vec4(position,1.);vP=p.xz;gl_Position=projectionMatrix*viewMatrix*p;}',
        fragmentShader: `uniform float t;varying vec2 vP;float h(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*4375.5);}
     void main(){vec3 c=vec3(.373,.722,.886);
      c=mix(c,vec3(.345,.698,.875),smoothstep(.1,.3,sin(vP.x*.21+sin(vP.y*.13)*1.7)*sin(vP.y*.17+1.)-.25));
      vec2 q=vec2(vP.x*1.5,(vP.y-t*.4)*.5);vec2 i=floor(q),f=fract(q);float r=h(i);float len=.2+.2*r;vec2 d=vec2(f.x-.5,f.y-.5);d.x*=1.35;d.y=max(abs(d.y)-len*.6,0.)*3.;
      float a=(1.-smoothstep(.07,.10,length(d)))*step(.66,r)*(smoothstep(0.,.25,sin(t*.7+r*40.)*.5+.6));
      c=mix(c,vec3(.80,.94,.985),a);gl_FragColor=vec4(c,1.);}`,
      }),
    )
    sea.position.set(-15, WATER, 0)
    sea.name = 'water'
    out.root.add(sea)
    out.moving.push((t) => {
      u.t.value = t
    })
  }

  /* ---- the steamer, and the plank between it and the stage ---- */
  {
    const { boat, wheel } = steamer(),
      // it lies on the deck, short of the cabin, and a wedge brings it down to the stage
      plank = add((k) => {
        k.box(-0.42, 0, 0, 1.12, 0.05, 1.7, { c: '#e6bd84', ink: C.woodI })
        k.push().move(0, 0, 0.85).ry(Math.PI)
        k.slab(
          [
            [-0.14, 0],
            [-0.62, 0],
            [-0.14, 0.05],
          ],
          0,
          1.7,
          { c: '#e6bd84', ink: C.woodI },
        )
        k.pop()
        for (const x of [-0.8, -0.5, -0.2])
          k.seg([x, 0.052, -0.83], [x, 0.052, 0.83], '#a5743f', 0.5)
      })
    boat.scale.setScalar(1.62)
    boat.rotation.order = 'YXZ'
    plank.position.set(STAGE.x, 0.045, BERTH.z)
    out.boat = boat
    let up = 0
    out.moving.push((t, dt) => {
      const { z, tied } = steaming(t + 2),
        x = lane(z)
      boat.visible = Math.abs(z) < FAR
      boat.position.set(x, WATER + Math.sin(t * 1.5) * (tied ? 0.012 : 0.03), z)
      boat.rotation.y = tied ? 0 : Math.atan2(lane(z + 0.8) - lane(z - 0.8), 1.6)
      if (!tied) wheel.rotation.x = t * 2
      // the plank goes up before it leaves, and comes down once it lies still
      const { tied: soon } = steaming(t + 4),
        { tied: long } = steaming(t)
      up += ((soon && long && tied ? 0 : 1) - up) * (1 - Math.exp(-(dt ?? 1) * 3))
      plank.rotation.z = -up * 1.35
    })
  }

  pigeons(
    [
      [2.2, 5.2],
      [2.75, 5.6],
      [5.2, 6.4],
      [7, -5.2],
    ],
    (x, z) => [Math.min(11, Math.max(1.6, x)), Math.min(7, Math.max(-7, z))],
  )
}
