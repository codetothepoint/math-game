import * as THREE from 'three'
import { makeAster } from './aster.js'
import { Kit, arch } from './kit.js'
// AST-3R's ship: a round white hull, a glass dome with AST-3R inside, three legs, and a ramp for wheels. The same ship in space and on the ground.
export function makeShip(R, { cast = true } = {}) {
  const HULL = '#f7f4ea',
    TEAL = '#45bdb1',
    TEALD = '#268f87',
    NIGHT = '#13212c',
    BRASS = '#fbc23f',
    STEEL = '#6d8490',
    PI = Math.PI
  const o = (c, m = {}) => ({ c, ink: NIGHT, ...m, w: (m.w ?? 1) * 1.05 }),
    group = (x, y, z, to) => {
      const g = new THREE.Group()
      g.position.set(x, y, z)
      to?.add(g)
      return g
    }
  const part = (f, x = 0, y = 0, z = 0, to, opt = {}) => {
    const k = new Kit()
    f(k)
    const g = R.build(k, { cast, receive: false, ...opt })
    g.position.set(x, y, z)
    to?.add(g)
    return g
  }
  // the white slope of the hull: a plain cone from its low, wide edge to its high, narrow one
  const CONE = { r0: 1.85, y0: 1.14, r1: 1.43, y1: 1.4 },
    SLOPE = Math.hypot(CONE.r0 - CONE.r1, CONE.y1 - CONE.y0)
  /** A round of colour wrapped on that slope at angle `a`, `up` proud of it; (u, v) moves its middle sideways and up. */
  const porthole = (k, a, r, up, c, u = 0, v = 0) => {
    const nr = (CONE.y1 - CONE.y0) / SLOPE,
      ny = (CONE.r0 - CONE.r1) / SLOPE,
      at = (x, y) => {
        const f = 0.5 + (y + v) / SLOPE,
          q = CONE.r0 + (CONE.r1 - CONE.r0) * f,
          b = a + (x + u) / q
        return [
          Math.sin(b) * (q + nr * up),
          CONE.y0 + (CONE.y1 - CONE.y0) * f + ny * up,
          Math.cos(b) * (q + nr * up),
        ]
      },
      n = 24,
      pts = [at(0, 0)],
      faces = []
    for (const m of [0.5, 1])
      for (let i = 0; i < n; i++)
        pts.push(at(Math.cos((i / n) * 2 * PI) * r * m, Math.sin((i / n) * 2 * PI) * r * m))
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n
      faces.push([0, 1 + i, 1 + j], [1 + i, 1 + n + i, 1 + n + j, 1 + j])
    }
    k.solid(pts, faces, { c, flat: 1 })
  }
  const out = group(0, 0, 0),
    ship = group(0, 0, 0, out),
    DECK = 1.48, // the top of the floor AST-3R stands on
    CREW = 0.88
  // hull: a fat turned shape, teal below, white above, a brass belt
  part(
    (k) => {
      k.lathe(
        0,
        0.42,
        0,
        [
          [0.6, 0],
          [1.15, 0.1],
          [1.62, 0.34],
          [1.84, 0.62],
          [CONE.r0, CONE.y0 - 0.42],
          [CONE.r1, CONE.y1 - 0.42],
          [1.36, 1.02],
        ],
        40,
        o(HULL, { bands: [TEALD, TEAL, TEAL, HULL, HULL, HULL] }),
      )
      k.lathe(
        0,
        0.99,
        0,
        [
          [1.83, 0],
          [1.92, 0.03],
          [1.92, 0.13],
          [1.83, 0.16],
        ],
        40,
        o(BRASS, { w: 0.8 }),
      )
      k.lathe(
        0,
        1.34,
        0,
        [
          [1.4, 0],
          [1.45, 0.03],
          [1.45, 0.11],
          [1.38, 0.14],
        ],
        40,
        { c: TEAL, flat: 1, smooth: 1 },
      )
      // its line is drawn on the hull like the portholes': an outline round it would show only at the sides
      k.solid(
        [1.4, 1.485].flatMap((r) =>
          Array.from({ length: 80 }, (_, i) => {
            const a = (i / 80) * 2 * PI,
              f = (CONE.r0 - r) / (CONE.r0 - CONE.r1)
            return [Math.sin(a) * r, CONE.y0 + (CONE.y1 - CONE.y0) * f + 0.006, Math.cos(a) * r]
          }),
        ),
        Array.from({ length: 80 }, (_, i) => [i, 80 + i, 80 + ((i + 1) % 80), (i + 1) % 80]),
        { c: NIGHT, flat: 1 },
      )
      k.lathe(
        0,
        0.18,
        0,
        [
          [0.42, 0],
          [0.5, 0.05],
          [0.44, 0.26],
          [0.4, 0.3],
        ],
        18,
        o(STEEL),
      )
      // portholes: flat rounds laid on the slope of the hull, dark ring and all, so no edge of theirs stands out or sinks in
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * 2 * PI + PI / 10
        porthole(k, a, 0.18, 0.004, NIGHT)
        porthole(k, a, 0.15, 0.008, BRASS)
        porthole(k, a, 0.1, 0.012, '#8fd6ea')
        porthole(k, a, 0.035, 0.016, '#ffffff', -0.035, 0.035)
      }
    },
    0,
    0,
    0,
    ship,
  )
  // the door, facing front, level with the ramp. In flight it is shut and the hull is smooth
  const door = part(
    (k) => {
      k.push().move(0, 0.56, 1.52).rx(0.0)
      k.slab(arch(0.86, 0.6), -0.3, 0.06, o(BRASS, { edge: 0 }))
      k.face(arch(0.68, 0.5, 10, 0, 0.02), 0.065, '#244a52')
      k.pop()
    },
    0,
    0,
    0,
    ship,
  )
  const ramp = group(0, 0.58, 1.6, ship)
  part(
    (k) => {
      k.box(0, -0.05, 1.55, 0.74, 0.07, 3.1, o('#e9d3a6', { edge: 0.4 }))
      for (const s of [-1, 1])
        k.box(s * 0.36, 0.0, 1.55, 0.05, 0.1, 3.1, o(TEAL, { w: 0.7, edge: 0 }))
      for (let i = 0; i < 8; i++)
        k.box(0, 0.02, 0.25 + i * 0.37, 0.56, 0.012, 0.05, { c: '#c9a86a', flat: 1, edge: 0 })
    },
    0,
    0,
    0,
    ramp,
  )
  const legs = [0, 1, 2].map((i) => {
    const g = group(0, 0.72, 0.0, ship)
    g.rotation.y = PI / 3 + (i * 2 * PI) / 3 + (i === 1 ? 0 : 0)
    const l = group(0, 0, 1.35, g)
    part(
      (k) => {
        k.rod([0, 0.02, 0], [0, -0.45, 0.42], 0.075, 9, o(STEEL, { w: 0.8 }))
        k.lathe(
          0,
          -0.55,
          0.44,
          [
            [0.2, 0],
            [0.24, 0.03],
            [0.2, 0.09],
            [0.08, 0.13],
          ],
          14,
          o(TEALD, { w: 0.8 }),
        )
      },
      0,
      0,
      0,
      l,
    )
    return l
  })
  // flame: three flat colours, one inside the other
  const fl = group(0, 0.16, 0, ship)
  ;[
    ['#f4761c', 0.4, 1.5, 0.0],
    ['#ffc23a', 0.27, 1.05, 0.5],
    ['#fff3c4', 0.14, 0.66, 1],
  ].forEach(([c, r, h, z]) => {
    const g = part(
      (k) =>
        k.lathe(
          0,
          -h,
          0,
          [
            [0.001, 0],
            [r * 0.5, h * 0.28],
            [r * 0.86, h * 0.56],
            [r, h * 0.8],
            [r * 0.7, h],
          ],
          12,
          { c, flat: 1 },
        ),
      0,
      0,
      0,
      fl,
    )
    g.children[0].material = new THREE.ShaderMaterial({
      vertexShader:
        'uniform float z;void main(){vec4 p=modelViewMatrix*vec4(position,1.);p.z+=z;gl_Position=projectionMatrix*p;}',
      fragmentShader: 'uniform vec3 c;void main(){gl_FragColor=vec4(c,1.);}',
      uniforms: {
        z: { value: z },
        c: {
          value: new THREE.Vector3(...[1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16) / 255)),
        },
      },
    })
  })
  // the crew
  const hero = makeAster(R)
  // on its wheels, and small enough that the ears clear the glass in every mood
  hero.position.set(0, DECK, -0.03)
  hero.scale.setScalar(CREW)
  ship.add(hero)
  // glass: a clear dome, straight where it meets the deck so that its dark line ends there, and two streaks of light
  const gk = new Kit()
  gk.lathe(
    0,
    0,
    0,
    [
      [1.39, -0.5],
      [1.4, -0.3],
      ...Array.from({ length: 13 }, (_, i) => {
        const a = (i / 12) * (PI / 2)
        return [Math.cos(a) * 1.42, Math.sin(a) * 1.42]
      }),
    ],
    40,
    { c: '#ffffff', flat: 1, smooth: 1 },
  )
  const gg = R.build(gk, { cast: false }).children[0].geometry
  const glass = new THREE.Mesh(
    gg,
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.CustomBlending,
      blendSrc: THREE.OneFactor,
      blendDst: THREE.OneMinusSrcAlphaFactor,
      uniforms: { w: { value: 0.3 } },
      vertexShader:
        'varying vec3 n;void main(){n=normalize(normalMatrix*normal);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:
        'uniform float w;varying vec3 n;void main(){vec3 m=normalize(n);if(m.z<0.)discard;float r=length(m.xy),e=fwidth(r)+.001;float a=atan(m.y,m.x);float ink=smoothstep(w-e,w+e,1.-m.z)<.5?0.:1.;ink=smoothstep(.0,1.,(r-(1.-.038))/e);float s=(smoothstep(.80-e,.80,r)-smoothstep(.87,.87+e,r))*step(1.75,a)*step(a,2.75)+(smoothstep(.80-e,.80,r)-smoothstep(.87,.87+e,r))*step(2.86,a)*step(a,3.0);float rim=smoothstep(.72,.98,r)*.22;vec4 g=vec4(vec3(.72,.92,.95)*(.07+rim),.07+rim);g=mix(g,vec4(1.),clamp(s,0.,1.)*.85);g=mix(g,vec4(.075,.13,.17,1.),clamp(ink,0.,1.));gl_FragColor=g;}',
    }),
  )
  glass.position.set(0, 1.84, 0)
  glass.renderOrder = 6
  ship.add(glass)
  const s = { flame: 0, fw: 0, legs: 1, lw: 1, ramp: 0, rw: 0 }
  out.hero = hero
  out.crew = CREW
  out.deck = DECK
  out.dome = { at: glass.position, r: 1.42 }
  out.ship = ship
  out.want = (f, l, r) => {
    if (f != null) s.fw = f
    if (l != null) s.lw = l
    if (r != null) s.rw = r
  }
  out.set = (f, l, r) => {
    out.want(f, l, r)
    s.flame = s.fw
    s.legs = s.lw
    s.ramp = s.rw
  }
  out.step = (t, dt, h = {}) => {
    const k = 1 - Math.exp(-dt * 6),
      to = (a, b) => a + (b - a) * k
    s.flame = to(s.flame, s.fw)
    s.legs = to(s.legs, s.lw)
    s.ramp = to(s.ramp, s.rw)
    fl.visible = s.flame > 0.02
    const f = s.flame * (1 + 0.12 * Math.sin(t * 31) + 0.08 * Math.sin(t * 47))
    fl.scale.set(0.8 + s.flame * 0.3, f, 0.8 + s.flame * 0.3)
    legs.forEach((l) => {
      l.rotation.x = -(1 - s.legs) * 1.15
      l.position.z = 1.35 - (1 - s.legs) * 0.25
      l.visible = s.legs > 0.03 // folded right in: the hull closes over them
    })
    ramp.rotation.x = -1.62 + s.ramp * (1.62 + 0.135)
    ramp.visible = door.visible = s.ramp > 0.015
    ship.position.y = -0.17 * s.legs
    hero.pose(t, dt, h)
  }
  out.set(0, 1, 0)
  out.step(0, 0.016)
  return out
}
