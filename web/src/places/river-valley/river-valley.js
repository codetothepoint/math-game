import * as THREE from 'three'
import { makeAster } from '../../drawing/aster.js'
import { Kit, SUN, arch, disc, makeRender } from '../../drawing/kit.js'
import { watchContext } from '../../drawing/scope.js'
import { makeShip } from '../../drawing/ship.js'
// World 4 from above: the river, its five towns and the spaceport. The ship lands here, and a paddle steamer takes AST-3R to a town.
export const TOWNS = [
  {
    id: 'hearthbake',
    name: 'Hearthbake',
    line: 'Fractions and decimals',
    x: -4.5,
    z: 1.9,
    built: true,
  },
  { id: 'port-ledger', name: 'Port Ledger', line: 'Big numbers', x: 4.1, z: 8.2 },
  { id: 'cogsworth', name: 'Cogsworth', line: 'Operations and patterns', x: -4.3, z: -7.6 },
  { id: 'fairgrounds', name: 'Fairgrounds', line: 'Measurement', x: 4.2, z: -10.3 },
  { id: 'compass-point', name: 'Compass Point', line: 'Geometry and angles', x: 4.1, z: -1.0 },
]
const PORT = { x: -4.3, z: 8.6 }

export function makeRiverValley(
  host,
  { calm = false, spot = 'spaceport', onPick, onReady, onLost } = {},
) {
  const ended = new AbortController()
  const PI = Math.PI,
    clamp = (v, a, b) => Math.max(a, Math.min(b, v)),
    lerp = (a, b, t) => a + (b - a) * t,
    ease = (t) => t * t * (3 - 2 * t)
  const C = {
    grass: '#a5d48c',
    grass2: '#96ca7f',
    path: '#f6e3b9',
    pathL: '#cfa873',
    water: '#5fb8e2',
    waterL: '#3b7fa8',
    leaf: '#6fbb63',
    leafD: '#4f9f57',
    leafI: '#23582d',
    cream: '#fdf0d0',
    brick: '#d0644a',
    brickI: '#5d2114',
    wood: '#d39351',
    woodL: '#f0c48b',
    woodI: '#5e3112',
    teal: '#4fb0a6',
    tealI: '#174b48',
    red: '#e0564a',
    redI: '#6b1a14',
    yellow: '#fbc84a',
    yellowI: '#7d4a0c',
    white: '#fffdf6',
  }
  const cv = document.createElement('canvas')
  cv.className = 'space'
  host.append(cv)
  const gl = new THREE.WebGLRenderer({
    canvas: cv,
    antialias: true,
    powerPreference: 'high-performance',
  })
  THREE.ColorManagement.enabled = false
  gl.outputColorSpace = THREE.LinearSRGBColorSpace
  gl.setClearColor(0xa5d48c)
  gl.shadowMap.enabled = true
  gl.shadowMap.type = THREE.PCFShadowMap
  gl.shadowMap.autoUpdate = false
  const scene = new THREE.Scene(),
    R = makeRender()
  let W = 1,
    H = 1,
    dpr = Math.min(2, devicePixelRatio || 1),
    dead = false,
    lost = false
  const sun = new THREE.DirectionalLight(0xffffff, 1)
  sun.position.set(SUN[0] * 60, SUN[1] * 60, SUN[2] * 60)
  sun.castShadow = true
  const sz = Math.min(2048, gl.capabilities.maxTextureSize)
  sun.shadow.mapSize.set(sz, sz)
  Object.assign(sun.shadow.camera, {
    left: -22,
    right: 22,
    top: 20,
    bottom: -20,
    near: 1,
    far: 130,
  })
  sun.shadow.bias = -0.0015
  sun.shadow.normalBias = 0.02
  scene.add(sun, sun.target)

  const q = (
    (s) => () =>
      (s = (s * 16807) % 2147483647) / 2147483647
  )(4321)
  const rx = (z) => 1.15 * Math.sin(z * 0.36 + 0.9) + 0.35 * Math.sin(z * 0.8) - 0.1,
    half = (z) =>
      0.95 +
      (z > 9 ? (z - 9) ** 1.7 * 0.16 : 0) +
      (z > 13 ? (z - 13) ** 2 * 0.42 : 0) +
      (z < -12 ? -0.012 * Math.min(20, -12 - z) : 0)
  const moving = [],
    add = (f, x = 0, y = 0, z = 0, o) => {
      const k = new Kit()
      f(k)
      const g = R.build(k, o)
      g.position.set(x, y, z)
      scene.add(g)
      return g
    }
  const P = (c, ink, m = {}) => ({ c, ink, edge: 0.5, ...m, w: (m.w ?? 1) * 1.25 })

  // fields: centre, half width, half depth, turn, crop. Any that would lie on another moves down the valley a little
  const FIELDS = []
  for (const f of [
    [9.6, 2.6, 2.2, 1.6, 0.2, 0],
    [9.9, 5.1, 2.2, 1.5, 0.15, 1],
    [-10, -1.3, 2.3, 1.7, -0.2, 2],
    [-9.7, -9.4, 2.2, 1.6, -0.1, 4],
    [9.8, -5.4, 2.2, 1.6, -0.12, 1],
    [12.6, -3.8, 2, 1.7, -0.1, 0],
    [-10, 4.6, 2.1, 1.5, 0.12, 0],
    [-12.7, 2.2, 2, 1.7, 0.1, 1],
    [12.9, 3.9, 2, 1.7, 0.18, 3],
    [-10.2, -13, 2.2, 1.3, 0, 3],
    [9.5, -12.6, 2.3, 1.5, 0.1, 4],
    [15.6, 0.4, 2, 1.6, 0.1, 2],
    [-15.4, -3, 2, 1.6, -0.1, 4],
    [-15, 7.4, 2.2, 1.6, 0.1, 2],
    [-0.2 - 6.8, -12.3, 1.7, 1.3, 0.1, 1],
  ]) {
    for (
      let i = 0;
      i < 14 &&
      FIELDS.some(
        (o) =>
          Math.abs(o[0] - f[0]) < o[2] + f[2] + 0.25 && Math.abs(o[1] - f[1]) < o[3] + f[3] + 0.55,
      );
      i++
    )
      f[1] += 0.3
    if (
      !FIELDS.some(
        (o) => Math.abs(o[0] - f[0]) < o[2] + f[2] && Math.abs(o[1] - f[1]) < o[3] + f[3] + 0.4,
      ) &&
      f[1] < 13
    )
      FIELDS.push(f)
  }
  /* the land */
  add(
    (k) => {
      k.floor(
        [
          [-60, -60],
          [60, -60],
          [60, 50],
          [-60, 50],
        ],
        0,
        C.grass,
      )
      const blob = (x, z, a, b, c, y, s = 0) => {
        const p = []
        for (let i = 0; i < 22; i++) {
          const t = (i / 22) * 2 * PI,
            r = 1 + 0.13 * Math.sin(t * 3 + x + s) + 0.08 * Math.sin(t * 5 + z)
          p.push([x + Math.cos(t) * a * r, z + Math.sin(t) * b * r])
        }
        k.floor(p, y, c)
      }
      for (let i = 0; i < 46; i++) {
        const x = (q() - 0.5) * 56,
          z = -28 + q() * 50
        blob(x, z, 1.6 + q() * 3, 1 + q() * 1.7, i % 3 ? C.grass2 : '#b4dd9a', 0.004 + i * 0.0002)
      }
      // fields, laid along the slope of the land, away from towns and water
      const FC = [
        ['#f3d27a', '#dcb04e'],
        ['#c9dc7c', '#a8c257'],
        ['#e9b872', '#cf9449'],
        ['#8fc578', '#74ad5e'],
        ['#f6e08f', '#dfc05a'],
      ]
      for (const [x, z, w, d, a, n] of FIELDS) {
        const [f, l] = FC[n],
          c = Math.cos(a),
          s = Math.sin(a),
          T = (u, v) => [x + u * c + v * s, z - u * s + v * c],
          r = [T(-w, -d), T(w, -d), T(w, d), T(-w, d)].map((p) => p)
        k.floor(r, 0.03, f)
        k.path(
          r.map((p) => [p[0], 0.04, p[1]]),
          C.woodI,
          0.7,
          true,
        )
        for (let i = 1; i < 9; i++) {
          const u = -w + (i * w * 2) / 9
          k.seg(
            [...T(u, -d + 0.12)].flatMap((v, j) => (j ? [0.04, v] : [v])),
            [...T(u, d - 0.12)].flatMap((v, j) => (j ? [0.04, v] : [v])),
            l,
            2.2,
          )
        }
      }
      // roads: between the towns whose skills lead from one to the next, and a lane past the spaceport
      const band = (pts, w, y, c, ink, iw = 0.8) => {
        const L = [],
          Q = []
        pts.forEach((p, i) => {
          const a = pts[Math.max(0, i - 1)],
            b = pts[Math.min(pts.length - 1, i + 1)],
            d = [b[0] - a[0], b[1] - a[1]],
            l = Math.hypot(...d) || 1,
            hw = typeof w === 'function' ? w(p[1]) : w
          L.push([p[0] - (d[1] / l) * hw, y, p[1] + (d[0] / l) * hw])
          Q.push([p[0] + (d[1] / l) * hw, y, p[1] - (d[0] / l) * hw])
        })
        for (let i = 0; i < pts.length - 1; i++)
          k.solid([L[i], L[i + 1], Q[i + 1], Q[i]], [[0, 1, 2, 3]], { c, flat: 1 })
        if (ink) {
          for (const e of [L, Q])
            k.path(
              e.map((p) => [p[0], y + 0.004, p[2]]),
              ink,
              iw,
            )
        }
      }
      const smooth = (pts) => {
        const o = []
        for (let i = 0; i < pts.length - 1; i++) {
          const a = pts[Math.max(0, i - 1)],
            b = pts[i],
            c = pts[i + 1],
            d = pts[Math.min(pts.length - 1, i + 2)]
          for (let j = 0; j < 10; j++) {
            const f = j / 10
            o.push(
              [0, 1].map(
                (n) =>
                  0.5 *
                  (2 * b[n] +
                    (c[n] - a[n]) * f +
                    (2 * a[n] - 5 * b[n] + 4 * c[n] - d[n]) * f * f +
                    (3 * b[n] - a[n] - 3 * c[n] + d[n]) * f * f * f),
              ),
            )
          }
        }
        o.push(pts[pts.length - 1])
        return o
      }
      const roads = [
        [
          [4.2, 8.2],
          [7.3, 5.2],
          [7.2, 1.2],
          [5.4, -3.9],
          [rx(-4.3), -4.3],
          [-3, -4.6],
          [-4.3, -7.2],
        ],
        [
          [7.2, 1.2],
          [7.6, -3.4],
          [6.9, -7],
          [4.4, -9.8],
        ],
        [
          [-4.5, 0.9],
          [-3.5, -2.2],
          [-2.2, -4.2],
          [rx(-4.3), -4.3],
          [3.6, -4.5],
          [4.7, -6.4],
          [4.2, -9],
        ],
        [
          [4.1, 8.6],
          [3.4, 11.3],
          [rx(11.2), 11.3],
          [-3.6, 11.4],
          [-7.0, 9.4],
          [-7.0, 4.6],
          [-4.5, 1.9],
        ],
        [
          [4.1, 0.4],
          [7.1, 1.6],
        ],
      ].map(smooth)
      for (const r of roads) band(r, 0.325, 0.05, C.pathL)
      for (const r of roads) band(r, 0.275, 0.054, C.path)
      // the river, and the sea it runs into
      const zs = []
      for (let z = -44; z <= 19; z += 0.5) zs.push([rx(z), z])
      for (const [m, y, c] of [
        [0.16, 0.06, '#efe0b4'],
        [0, 0.0655, C.water],
      ])
        for (let i = 0; i < zs.length - 1; i++) {
          const [a, b] = [zs[i], zs[i + 1]],
            p = half(a[1]) + m,
            q = half(b[1]) + m
          k.solid(
            [
              [a[0] - p, y, a[1]],
              [b[0] - q, y, b[1]],
              [b[0] + q, y, b[1]],
              [a[0] + p, y, a[1]],
            ],
            [[0, 1, 2, 3]],
            { c, flat: 1 },
          )
        }
      const shore = (x) => 15.5 + 0.55 * Math.sin(x * 0.32 + 0.6) + 0.02 * Math.abs(x),
        X = []
      for (let x = -60; x <= 60; x += 1.25) X.push(x)
      for (let i = 0; i < X.length - 1; i++) {
        const [a, b] = [X[i], X[i + 1]]
        k.solid(
          [
            [a, 0.0625, shore(a) - 0.26],
            [b, 0.0625, shore(b) - 0.26],
            [b, 0.0625, 60],
            [a, 0.0625, 60],
          ],
          [[3, 2, 1, 0]],
          { c: '#efe0b4', flat: 1 },
        )
        k.solid(
          [
            [a, 0.065, shore(a)],
            [b, 0.065, shore(b)],
            [b, 0.065, 60],
            [a, 0.065, 60],
          ],
          [[3, 2, 1, 0]],
          { c: C.water, flat: 1 },
        )
      }
      // the banks stop where they meet the shore, and the shore line starts there
      for (const s of [-1, 1]) {
        const e = []
        for (let z = -44; z < 17; z += 0.25) {
          const x = rx(z) + s * half(z)
          if (z > shore(x) - 0.02) break
          e.push([x, 0.07, z])
        }
        const m = e[e.length - 1],
          c = X.filter((x) => s * (x - m[0]) > 0.05).map((x) => [x, 0.07, shore(x)])
        if (s < 0) c.reverse()
        k.path([...e, ...c], C.waterL, 1.3)
      }
      // bridges, level and wide enough for wheels
      for (const z of [-4.3, 11.3]) {
        const x = rx(z),
          w = half(z) + 0.5
        k.box(x, 0.14, z, w * 2, 0.14, 0.72, P(C.woodL, C.woodI))
        for (const s of [-1, 1]) {
          k.box(x, 0.28, z + s * 0.34, w * 2, 0.16, 0.06, P(C.wood, C.woodI, { edge: 0 }))
          for (let i = -2; i <= 2; i++)
            k.box(x + i * w * 0.42, 0, z + s * 0.3, 0.1, 0.2, 0.1, P(C.wood, C.woodI, { edge: 0 }))
        }
        for (const s of [-1, 1])
          k.solid(
            [
              [x + s * w, 0.28, z + 0.36],
              [x + s * w, 0.28, z - 0.36],
              [x + s * (w + 1.7), 0.055, z - 0.36],
              [x + s * (w + 1.7), 0.055, z + 0.36],
            ],
            [s > 0 ? [0, 3, 2, 1] : [0, 1, 2, 3]],
            { c: C.path, flat: 1 },
          )
        for (const s of [-1, 1])
          for (const e of [-1, 1])
            k.seg(
              [x + s * w, 0.285, z + e * 0.36],
              [x + s * (w + 1.7), 0.06, z + e * 0.36],
              C.pathL,
              0.9,
            )
      }
    },
    0,
    0,
    0,
    { cast: false },
  )
  // ripples
  {
    const U = { t: { value: 0 } }
    const g = new THREE.PlaneGeometry(12, 64, 1, 1)
    g.rotateX(-PI / 2)
    const m = new THREE.Mesh(
      g,
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        uniforms: U,
        vertexShader:
          'varying vec2 w;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xz;gl_Position=projectionMatrix*viewMatrix*p;}',
        fragmentShader:
          'uniform float t;varying vec2 w;float h(float n){return fract(sin(n*127.1)*43758.5);}void main(){float z=w.y,r=1.15*sin(z*.36+.9)+.35*sin(z*.8)-.1;float hf=.95+(z>9.?pow(z-9.,1.7)*.16:0.)+(z>13.?(z-13.)*(z-13.)*.42:0.);float u=w.x-r;if(abs(u)>hf-.16&&z<15.9+.55*sin(w.x*.32+.6)+.02*abs(w.x))discard;float row=floor(u/.3),f=fract(u/.3)-.5;float s=z*.9+t*(.35+.2*h(row))+h(row+3.)*9.;float k=fract(s*.42),on=step(.62,h(floor(s*.42)+row*7.));if(on<.5||abs(f)>.13||k>.34)discard;gl_FragColor=vec4(.86,.96,1.,.75);}',
      }),
    )
    m.position.set(0, 0.075, -9)
    m.renderOrder = 1
    scene.add(m)
    moving.push((t) => {
      U.t.value = calm ? 0 : t
    })
  }

  /* trees, hills and the far mountains */
  const busy = (x, z, m) =>
    Math.abs(x - rx(z)) < half(z) + 0.35 + m ||
    z > 14.2 ||
    TOWNS.some((t) => Math.hypot(t.x - x, t.z - z) < 2.35 + m) ||
    Math.hypot(PORT.x - x, PORT.z - z) < 2.3 + m
  add((k) => {
    const tree = (x, z, s, round) => {
      k.push().move(x, 0, z).size(s)
      if (round) {
        k.cyl(0, 0, 0, 0.07, 0.06, 0.26, 6, P('#a5642f', C.woodI, { w: 0.7 }))
        k.ball(0, 0.55, 0, 0.36, P(q() < 0.5 ? C.leaf : '#82c96f', C.leafI, { n: 9, m: 6, at: 0 }))
      } else {
        k.cyl(0, 0.1, 0, 0.34, 0.02, 0.75, 8, P(C.leafD, C.leafI, { rim: 0 }))
        k.cyl(0, 0.5, 0, 0.25, 0.01, 0.6, 8, P('#5fae62', C.leafI, { rim: 0 }))
      }
      k.pop()
    }
    const at = [],
      free = (x, z, r) =>
        !busy(x, z, r) && at.every((p) => Math.hypot(p[0] - x, p[1] - z) > r + p[2])
    const inField = (x, z) => FIELDS.some((f) => Math.abs(f[0] - x) < 2.7 && Math.abs(f[1] - z) < 2)
    const onRoad = (x, z) =>
      [
        [7.3, 5.2],
        [7.2, 1.2],
        [7.4, -1.5],
        [5.4, -3.9],
        [7.6, -3.4],
        [6.9, -7],
        [4.8, -5],
        [-3, -4.6],
        [-7, 9.4],
        [-7, 7],
        [-7, 4.6],
        [-5.6, 3],
        [-3.6, 11.4],
        [-5.8, 10.9],
        [3.4, 11.3],
        [6, 6.6],
        [7.3, 3.2],
        [4.9, -6],
        [4.8, -3.2],
      ].some((r) => Math.hypot(r[0] - x, r[1] - z) < 0.85)
    for (const [cx, cz, n, r] of [
      [-8.4, -3.4, 9, 1.7],
      [8.2, -9.6, 8, 1.7],
      [-1.9, -9.4, 9, 1.5],
      [1.7, 4.6, 6, 1.2],
      [-2.2, 4.7, 6, 1.1],
      [8.4, 10.4, 9, 2],
      [-9.2, 11.8, 9, 2],
      [-13.4, -6.6, 12, 2.4],
      [13.8, -8.6, 12, 2.4],
      [14.6, 7.8, 11, 2.2],
      [-14.4, 11.4, 9, 2.2],
      [-16.6, 0.6, 8, 2],
      [-5, -13.6, 10, 2],
      [4.2, -13.4, 12, 2.2],
      [17.4, -3, 8, 2],
      [0, -16, 14, 4],
      [-11, -15.8, 14, 3],
      [11, -15.9, 14, 3],
      [-19, -10, 12, 3],
      [19, -11, 12, 3],
      [20, 5, 10, 3],
      [-20, 6, 10, 3],
    ]) {
      for (let i = 0, j = 0; i < n && j < n * 9; j++) {
        const a = q() * 2 * PI,
          d = Math.sqrt(q()) * r,
          x = cx + Math.cos(a) * d * 1.3,
          z = cz + Math.sin(a) * d,
          s = 0.75 + q() * 0.5
        if (!free(x, z, 0.3) || inField(x, z) || onRoad(x, z)) continue
        at.push([x, z, 0.3])
        tree(x, z, s, ((cx + cz) | 0) % 2 ? q() < 0.8 : q() < 0.2)
        i++
      }
    }
  })
  add(
    (k) => {
      for (const [x, z, a, h, c] of [
        [-14, -24, 9, 3.2, '#8cc47a'],
        [3, -26, 11, 2.8, '#8cc47a'],
        [17, -24.5, 9, 3.6, '#8cc47a'],
        [-5, -31, 12, 5, '#7fb8a0'],
        [13, -32, 12, 6, '#7fb8a0'],
        [-22, -31, 11, 6.5, '#7fb8a0'],
        [27, -29, 9, 5, '#7fb8a0'],
      ])
        k.lathe(
          x,
          -0.3,
          z,
          Array.from({ length: 8 }, (_, i) => [
            Math.cos(((i / 7) * PI) / 2) * a,
            Math.sin(((i / 7) * PI) / 2) * h,
          ]),
          26,
          { c, ink: c === '#8cc47a' ? C.leafI : '#4c7f78', w: 1.2, smooth: 1 },
        )
    },
    0,
    0,
    0,
    { cast: false },
  )
  // clouds with flat shadows, drifting
  for (let i = 0; i < 4; i++) {
    const g = add(
      (k) => {
        for (const [x, z, r] of [
          [0, 0, 0.8],
          [0.85, 0.1, 0.6],
          [-0.85, 0.12, 0.55],
          [0.35, -0.3, 0.55],
        ])
          k.ball(x, 0, z, r, { c: '#ffffff', ink: '#8fa9b8', n: 13, m: 7, sy: 0.55, w: 1.1 })
      },
      0,
      0,
      0,
      { cast: false, receive: false },
    )
    const z = [-13, -17, 13.5, 4][i],
      w = i === 3 ? -13 : 0
    moving.push((t) => {
      const x = ((i * 13 + (calm ? 0 : t) * 0.28 + 20) % 46) - 23
      g.position.set(i === 3 ? w - 3 + Math.sin(t * 0.1) : x, 4.6, z)
    })
  }

  /* the towns. Hearthbake stands in full colour; the others are still paper models */
  const tag = {},
    smoke = []
  const box = (k, x, y, z, w, h, d, o) => k.box(x, y, z, w, h, d, o),
    roof = (k, x, y, z, w, d, h, o) => {
      k.push().move(x, y, z)
      k.slab(
        [
          [-w / 2 - 0.07, 0],
          [w / 2 + 0.07, 0],
          [0, h],
        ],
        -d / 2 - 0.07,
        d / 2 + 0.07,
        o,
      )
      k.pop()
    }
  const paper = (m = {}) => ({
      c: '#f6f0df',
      tc: '#fffdf4',
      ink: '#a08c6e',
      edgeInk: '#c2b192',
      edge: 0.6,
      ...m,
      w: (m.w ?? 1) * 1.1,
    }),
    plot = (k, r) => {
      k.floor(
        disc(r, 26).map((p) => [p[0] * 1.15, p[1]]),
        0.035,
        '#cfe3b0',
      )
      const d = disc(r, 40)
      for (let i = 0; i < 40; i += 2)
        k.seg(
          [d[i][0] * 1.15, 0.045, d[i][1]],
          [d[i + 1][0] * 1.15, 0.045, d[i + 1][1]],
          '#fffdf4',
          1.8,
        )
    }
  const build = {
    hearthbake(k) {
      k.floor(
        disc(2.14, 30).map((p) => [p[0] * 1.12, p[1]]),
        0.049,
        C.pathL,
      )
      k.floor(
        disc(2.1, 30).map((p) => [p[0] * 1.12, p[1]]),
        0.0535,
        C.path,
      )
      k.cyl(-0.35, 0.05, 0.4, 0.36, 0.36, 0.1, 14, P('#efe2c8', '#8a6a45'))
      k.cyl(-0.35, 0.15, 0.4, 0.28, 0.28, 0.03, 12, { c: '#8fd6ea', flat: 1 })
      // bakery, with its striped awning and tall chimney
      k.push().move(-1.15, 0, -0.55).ry(0.35)
      box(k, 0, 0, 0, 1.15, 0.85, 0.9, P(C.cream, C.brickI))
      roof(k, 0, 0.85, 0, 1.15, 0.9, 0.5, P(C.teal, C.tealI))
      k.box(0.38, 0.8, -0.2, 0.24, 0.85, 0.24, P(C.brick, C.brickI))
      for (let i = 0; i < 5; i++)
        k.solid(
          [
            [-0.5 + i * 0.2, 0.62, 0.46],
            [-0.3 + i * 0.2, 0.62, 0.46],
            [-0.3 + i * 0.2, 0.46, 0.72],
            [-0.5 + i * 0.2, 0.46, 0.72],
          ],
          [[3, 2, 1, 0]],
          { c: i % 2 ? '#fff6dd' : C.red, ink: C.redI, w: 0.8 },
        )
      k.push().move(0, 0, 0.46)
      k.face(arch(0.3, 0.42), 0.01, '#8a4a22')
      k.pop()
      k.pop()
      smoke.push([-1.0, 1.75, -0.85])
      // clock tower
      k.box(0.1, 0, -1.05, 0.62, 1.75, 0.62, P(C.cream, C.brickI))
      k.box(0.1, 1.75, -1.05, 0.76, 0.14, 0.76, P(C.woodL, C.woodI))
      k.cyl(
        0.1,
        1.89,
        -1.05,
        0.5,
        0.02,
        0.62,
        4,
        P(C.brick, C.brickI, { round: false, turn: PI / 4 }),
      )
      k.push().move(0.1, 1.38, -0.73)
      k.slab(disc(0.22, 18), 0, 0.03, P(C.white, C.brickI))
      k.seg([0, 0, 0.05], [0, 0.14, 0.05], C.brickI, 1.2)
      k.seg([0, 0, 0.05], [0.1, 0, 0.05], C.brickI, 1.2)
      k.pop()
      // pizza counter, fabric shop, juice stand
      k.push().move(1.3, 0, -0.5).ry(-0.3)
      box(k, 0, 0, 0, 1.0, 0.7, 0.85, P('#fdf0d0', C.brickI))
      k.box(0, 0.7, 0, 1.12, 0.12, 0.97, P(C.red, C.redI))
      k.push().move(0, 1.05, 0.1).rx(-0.5)
      k.slab(disc(0.34, 18), -0.03, 0.05, P('#f2b33d', C.brickI))
      for (const [x, y] of [
        [0.1, 0.12],
        [-0.13, 0.05],
        [0.03, -0.14],
      ])
        k.push().move(x, y, 0).face(disc(0.06, 9), 0.06, C.red).pop()
      k.pop()
      k.pop()
      smoke.push([1.55, 0.95, -0.75])
      k.push().move(0.5, 0, 1.5).ry(-0.12)
      box(k, 0, 0, 0, 0.8, 0.62, 0.7, P('#f4c9d6', '#7b2f4a'))
      roof(k, 0, 0.62, 0, 0.8, 0.7, 0.36, P('#8d63c9', '#3f2766'))
      k.pop()
      k.cyl(1.6, 0, 0.7, 0.36, 0.34, 0.32, 14, P(C.woodL, C.woodI))
      k.ball(1.6, 0.78, 0.7, 0.38, P('#ff9a3d', '#7a360b', { n: 14, m: 8 }))
      k.ball(-0.35, 0.28, 1.62, 0.22, P(C.leaf, C.leafI, { n: 9, m: 6 }))
      k.ball(1.3, 0.26, 1.45, 0.22, P(C.leaf, C.leafI, { n: 9, m: 6 }))
      k.ball(2.05, 0.3, -0.1, 0.26, P(C.leafD, C.leafI, { n: 9, m: 6 }))
    },
    'port-ledger'(k) {
      plot(k, 1.95)
      for (const [x, z, h] of [
        [-0.9, -0.6, 1.5],
        [0.55, -0.9, 1.2],
      ]) {
        k.box(x, 0, z, 0.2, h, 0.2, paper())
        k.push().move(x, h, z).rz(0.18)
        k.box(-0.45, 0, 0, 1.5, 0.14, 0.14, paper())
        k.pop()
        k.seg([x - 1.0, h - 0.1, z], [x - 1.0, h - 0.75, z], '#a08c6e', 1)
        k.box(x - 1.0, h - 1.0, z, 0.3, 0.26, 0.3, paper())
      }
      for (const [x, z, y] of [
        [0.2, 0.35, 0],
        [0.6, 0.35, 0],
        [0.4, 0.35, 0.36],
        [1.2, 0.1, 0],
        [-0.3, 0.9, 0],
      ])
        k.box(x, y, z, 0.36, 0.34, 0.36, paper())
      k.box(1.2, 0, -0.7, 0.8, 0.6, 0.7, paper())
      k.cyl(-1.0, 0, 0.6, 0.22, 0.22, 0.4, 12, paper())
      k.cyl(-1.35, 0, 0.2, 0.2, 0.2, 0.36, 12, paper())
    },
    cogsworth(k) {
      plot(k, 1.95)
      k.box(-0.2, 0, -0.5, 0.8, 1.5, 0.8, paper())
      k.cyl(-0.2, 1.5, -0.5, 0.62, 0.02, 0.6, 4, paper({ round: false, turn: PI / 4 }))
      const gear = (r, n) => {
        const p = []
        for (let i = 0; i < n * 4; i++) {
          const a = (i / (n * 4)) * 2 * PI,
            R = i % 4 < 2 ? r : r * 0.8
          p.push([Math.cos(a) * R, Math.sin(a) * R])
        }
        return p
      }
      k.push().move(-0.2, 1.0, -0.08)
      k.slab(gear(0.36, 9), -0.04, 0.06, paper())
      k.slab(disc(0.12, 12), 0.06, 0.1, paper())
      k.pop()
      k.push().move(0.95, 0.55, 0.05).ry(-0.3)
      k.slab(gear(0.55, 11), -0.08, 0.08, paper())
      k.slab(disc(0.18, 12), 0.08, 0.13, paper())
      k.pop()
      k.box(-1.25, 0, 0.3, 0.7, 0.5, 0.6, paper())
      roof(k, -1.25, 0.5, 0.3, 0.7, 0.6, 0.34, paper())
      for (let i = 0; i < 3; i++) k.box(0.1, 0, 0.75 + i * 0.3, 1.1, 0.1, 0.16, paper())
    },
    fairgrounds(k) {
      plot(k, 2.05)
      const tent = (x, z, r, h) => {
        k.cyl(x, 0, z, r, r, h * 0.45, 10, paper({ round: false }))
        k.cyl(x, h * 0.45, z, r * 1.12, 0.03, h * 0.7, 10, paper({ round: false }))
        k.rod([x, h * 1.1, z], [x, h * 1.1 + 0.3, z], 0.025, 5, paper({ edge: 0 }))
        k.solid(
          [
            [x, h * 1.1 + 0.3, z],
            [x + 0.26, h * 1.1 + 0.21, z],
            [x, h * 1.1 + 0.12, z],
          ],
          [
            [0, 2, 1],
            [0, 1, 2],
          ],
          paper(),
        )
      }
      tent(-0.75, -0.3, 0.72, 1.15)
      tent(0.35, 0.75, 0.48, 0.8)
      k.push().move(1.05, 1.05, -0.55).ry(-0.2)
      for (let i = 0; i < 20; i++) {
        const a = (i / 20) * 2 * PI,
          b = ((i + 1) / 20) * 2 * PI
        k.rod(
          [Math.cos(a) * 0.85, Math.sin(a) * 0.85, 0],
          [Math.cos(b) * 0.85, Math.sin(b) * 0.85, 0],
          0.045,
          5,
          paper({ edge: 0 }),
        )
      }
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * 2 * PI
        k.rod([0, 0, 0], [Math.cos(a) * 0.85, Math.sin(a) * 0.85, 0], 0.022, 4, paper({ edge: 0 }))
        k.box(Math.cos(a) * 0.85, Math.sin(a) * 0.85 - 0.17, 0, 0.2, 0.15, 0.16, paper())
      }
      k.rod([0, 0, 0.05], [-0.4, -1.05, 0.2], 0.04, 5, paper({ edge: 0 }))
      k.rod([0, 0, 0.05], [0.4, -1.05, 0.2], 0.04, 5, paper({ edge: 0 }))
      k.pop()
    },
    'compass-point'(k) {
      k.lathe(
        0,
        -0.05,
        0,
        [
          [2.35, 0],
          [2.15, 0.3],
          [1.9, 0.42],
        ],
        24,
        { c: '#b9d99c', ink: '#7d9a62', w: 1.2, smooth: 1 },
      )
      k.push().move(0, 0.38, 0)
      plot(k, 1.7)
      k.cyl(0.35, 0, -0.5, 0.4, 0.26, 1.7, 14, paper())
      k.cyl(0.35, 1.7, -0.5, 0.36, 0.36, 0.08, 14, paper())
      k.cyl(0.35, 1.78, -0.5, 0.22, 0.22, 0.3, 10, paper())
      k.cyl(0.35, 2.08, -0.5, 0.32, 0.02, 0.28, 12, paper())
      k.box(-0.65, 0, -0.3, 0.7, 0.48, 0.55, paper())
      roof(k, -0.65, 0.48, -0.3, 0.7, 0.55, 0.32, paper())
      for (const [a, b] of [
        [-0.2, -0.12],
        [0.2, -0.12],
        [0, 0.2],
      ])
        k.rod([-0.35, 0.62, 0.75], [-0.35 + a, 0, 0.75 + b], 0.028, 5, paper({ edge: 0 }))
      k.push().move(-0.35, 0.66, 0.75).ry(0.5)
      k.box(0, 0, 0, 0.3, 0.13, 0.13, paper())
      k.pop()
      k.slab(
        [
          [0.5, 0],
          [1.35, 0],
          [1.35, 0.42],
        ],
        0.55,
        0.85,
        paper(),
      )
      k.pop()
    },
  }
  for (const t of TOWNS) t.g = add((k) => build[t.id](k), t.x, 0, t.z)
  {
    const S = []
    smoke.forEach((s, i) => {
      for (let j = 0; j < 4; j++)
        S.push({
          g: add(
            (k) => k.ball(0, 0, 0, 0.3, { c: '#ffffff', ink: '#b9a79a', n: 10, m: 6 }),
            0,
            -9,
            0,
            { cast: false, receive: false },
          ),
          s,
          o: j / 4,
          i,
        })
    })
    moving.push((t) => {
      for (const p of S) {
        const a = ((calm ? 0.3 : t * 0.16) + p.o + p.i * 0.17) % 1,
          k = a < 0.12 ? a / 0.12 : a > 0.7 ? Math.max(0.001, (1 - a) / 0.3) : 1
        p.g.position.set(TOWNS[0].x + p.s[0] + a * 0.9, p.s[1] + a * 1.7, TOWNS[0].z + p.s[2])
        p.g.scale.setScalar(Math.max(0.001, k * (0.4 + a * 0.8)))
      }
    })
  }

  /* the spaceport: a level pad, a small hall, and level paths down to a landing stage at each stop */
  const stage = (z, s) => [rx(z) + s * (half(z) + 0.05), z],
    WS = stage(6.6, -1),
    WH = stage(0.4, -1)
  add((k) => {
    const { x, z } = PORT
    k.cyl(x, 0, z, 1.62, 1.55, 0.07, 30, P('#e8e4d6', '#8a8371'))
    k.cyl(x, 0.07, z, 1.3, 1.3, 0.012, 30, { c: '#4fb0a6', flat: 1, round: false })
    k.cyl(x, 0.082, z, 1.14, 1.14, 0.012, 30, { c: '#f4f1e6', flat: 1, round: false })
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * 2 * PI + 0.2
      k.push()
        .move(x + Math.sin(a) * 1.45, 0.07, z + Math.cos(a) * 1.45)
        .ball(0, 0.04, 0, 0.07, P(C.yellow, C.yellowI, { n: 8, m: 5, w: 0.6 }))
        .pop()
    }
    k.push()
      .move(x - 1.85, 0, z - 1.15)
      .ry(0.5)
    k.box(0, 0, 0, 1.0, 0.6, 0.7, P('#f7f4ea', '#13212c'))
    k.lathe(
      0,
      0.6,
      0,
      [
        [0.5, 0],
        [0.42, 0.24],
        [0.2, 0.4],
        [0.01, 0.45],
      ],
      16,
      P('#45bdb1', '#13212c', { sz: 0.75 }),
    )
    k.face(
      [
        [-0.16, 0],
        [0.16, 0],
        [0.16, 0.4],
        [-0.16, 0.4],
      ],
      0.355,
      '#244a52',
    )
    k.pop()
    const path = (a, b, w = 0.3) => {
      const d = [b[0] - a[0], b[1] - a[1]],
        l = Math.hypot(...d),
        n = [(-d[1] / l) * w, (d[0] / l) * w]
      k.floor(
        [
          [a[0] + n[0], a[1] + n[1]],
          [b[0] + n[0], b[1] + n[1]],
          [b[0] - n[0], b[1] - n[1]],
          [a[0] - n[0], a[1] - n[1]],
        ],
        0.058,
        C.path,
      )
      k.seg([a[0] + n[0], 0.062, a[1] + n[1]], [b[0] + n[0], 0.062, b[1] + n[1]], C.pathL, 0.8)
      k.seg([a[0] - n[0], 0.062, a[1] - n[1]], [b[0] - n[0], 0.062, b[1] - n[1]], C.pathL, 0.8)
    }
    path([x + 1.0, z - 0.9], [WS[0] - 0.7, WS[1]])
    path([TOWNS[0].x + 1.7, TOWNS[0].z - 0.8], [WH[0] - 0.7, WH[1]])
    for (const [p, s] of [
      [WS, 1],
      [WH, 1],
    ]) {
      k.box(p[0] + s * 0.05, 0.05, p[1], 1.5, 0.12, 0.8, P(C.woodL, C.woodI))
      for (let i = -3; i < 4; i++)
        k.seg(
          [p[0] + s * 0.05 + i * 0.2, 0.175, p[1] - 0.4],
          [p[0] + s * 0.05 + i * 0.2, 0.175, p[1] + 0.4],
          C.woodI,
          0.45,
        )
      for (const dz of [-0.36, 0.36])
        k.box(p[0] + s * 0.7, 0, p[1] + dz, 0.1, 0.42, 0.1, P(C.wood, C.woodI, { edge: 0 }))
      k.solid(
        [
          [p[0] - s * 0.7, 0.17, p[1] + 0.36],
          [p[0] - s * 0.7, 0.17, p[1] - 0.36],
          [p[0] - s * 1.6, 0.06, p[1] - 0.36],
          [p[0] - s * 1.6, 0.06, p[1] + 0.36],
        ],
        [s > 0 ? [0, 1, 2, 3] : [0, 3, 2, 1]],
        { c: C.path, flat: 1 },
      )
      for (const e of [-1, 1])
        k.seg(
          [p[0] - s * 0.7, 0.175, p[1] + e * 0.36],
          [p[0] - s * 1.6, 0.065, p[1] + e * 0.36],
          C.pathL,
          0.9,
        )
    }
  })
  /* the steamer, the ship and AST-3R */
  const boat = new THREE.Group()
  scene.add(boat)
  {
    const k = new Kit(),
      hull = [
        [-0.42, -1.0],
        [-0.46, 0.55],
        [-0.3, 1.05],
        [0, 1.3],
        [0.3, 1.05],
        [0.46, 0.55],
        [0.42, -1.0],
      ]
    k.plate(hull, -0.1, 0.2, P(C.red, C.redI, { sc: C.red }))
    k.plate(
      hull.map((p) => [p[0] * 0.93, p[1] * 0.95]),
      0.2,
      0.24,
      P('#fbdcae', C.woodI),
    )
    k.box(0, 0.24, -0.5, 0.6, 0.38, 0.62, P(C.white, '#6e7488'))
    k.box(0, 0.62, -0.5, 0.74, 0.07, 0.78, P(C.teal, C.tealI))
    k.cyl(0, 0.69, -0.55, 0.11, 0.1, 0.5, 10, P(C.yellow, C.yellowI))
    k.cyl(0, 1.13, -0.55, 0.12, 0.12, 0.09, 10, P('#4a2114', '#1d0c06'))
    boat.add(R.build(k, { cast: false }))
  }
  const wheels = [-1, 1].map((s) => {
    const k = new Kit()
    for (let i = 0; i < 8; i++) {
      k.push().rx((i * PI) / 4)
      k.box(0, 0.1, 0, 0.16, 0.3, 0.05, P(C.woodL, C.woodI, { w: 0.6, edge: 0 }))
      k.pop()
    }
    const g = R.build(k, { cast: false })
    g.position.set(s * 0.54, 0.14, -0.2)
    boat.add(g)
    return g
  })
  const puffs = [0, 1, 2, 3].map(() =>
    add((k) => k.ball(0, 0, 0, 0.2, { c: '#ffffff', ink: '#b9a79a', n: 9, m: 6 }), 0, -9, 0, {
      cast: false,
      receive: false,
    }),
  )
  const ship = makeShip(R, { cast: false })
  ship.scale.setScalar(0.5)
  scene.add(ship)
  const hero = makeAster(R)
  hero.scale.setScalar(0.72)
  scene.add(hero)
  const shade = (() => {
    const g = new THREE.PlaneGeometry(1, 1)
    g.rotateX(-PI / 2)
    const m = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.CustomBlending,
      blendSrc: THREE.OneFactor,
      blendDst: THREE.OneMinusSrcAlphaFactor,
      vertexShader:
        'varying vec2 v;void main(){v=uv*2.-1.;vec4 p=modelViewMatrix*vec4(position,1.);p.z+=.05;gl_Position=projectionMatrix*p;}',
      fragmentShader:
        'varying vec2 v;void main(){float a=(1.-smoothstep(.93,1.,length(v)))*.27;gl_FragColor=vec4(vec3(.30,.16,.16)*a,a);}',
    })
    return (w) => {
      const q = new THREE.Mesh(g, m)
      q.scale.setScalar(w)
      q.renderOrder = 1
      scene.add(q)
      return q
    }
  })()
  const shipShade = shade(1.9),
    heroShade = shade(0.72)
  const S = {
    ship: 0,
    boat: 6.6,
    on: 'pad',
    hx: 0,
    hz: 0,
    hy: 0.06,
    dir: 0.4,
    moved: 0,
    turn: 0,
    go: false,
  }
  const boatAt = (z) => [rx(z), Math.atan2(rx(z - 0.3) - rx(z), -0.3)]
  const HOME = {
    spaceport: () => [WS[0] - 1.0, WS[1] + 0.15],
    hearthbake: () => [WH[0] - 0.75, WH[1] + 0.05],
  }
  function put(where) {
    S.on = 'ground'
    ;[S.hx, S.hz] = HOME[where]()
    S.boat = where === 'hearthbake' ? 0.4 : 6.6
    S.where = where
    S.dir = where === 'hearthbake' ? 0.5 : 0.6
    S.ship = 0
    ship.set(0, 1, 0)
    ship.hero.visible = false
  }

  /* camera */
  const PITCH = 0.8,
    YAW = 0,
    cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 260),
    V = { x: 0, z: 0, ppu: 30, oy: 0 }
  let near = null,
    move = null,
    follow = null,
    t = 0,
    busyNow = false
  const wide = () => W > H * 1.35,
    all = () => {
      const w = wide(),
        p = w ? clamp(H / 19.8, 18, 70) : clamp(Math.min(W / 13.2, H / 19.4), 26, 60)
      return { x: 0, z: w ? 1.2 : 0.2, ppu: Math.max(p, W / 64), oy: w ? 0 : -H * 0.012, ox: 0 }
    }
  const nearShot = (n) => {
    const p = clamp(Math.min(W / 6.4, H / (wide() ? 6.2 : 9)), 44, 120)
    return { x: n.x, z: n.z, ppu: p, oy: wide() ? 0 : H * 0.1, ox: wide() ? -W * 0.16 : 0 }
  }
  function look(s) {
    Object.assign(V, s)
    const w = W / s.ppu / 2,
      h = H / s.ppu / 2,
      ox = (s.ox || 0) / s.ppu,
      oy = (s.oy || 0) / s.ppu
    cam.left = -w - ox
    cam.right = w - ox
    cam.top = h - oy
    cam.bottom = -h - oy
    cam.updateProjectionMatrix()
    const c = Math.cos(PITCH) * 110
    cam.position.set(s.x + Math.sin(YAW) * c, Math.sin(PITCH) * 110, s.z + Math.cos(YAW) * c)
    cam.lookAt(s.x, 0, s.z)
    cam.updateMatrixWorld()
  }
  const target = () => (follow ? follow() : near ? nearShot(near) : all()),
    glide = (ms) =>
      new Promise((ok) => {
        move?.ok()
        move = { from: { ...V }, t: 0, ms: calm ? 1 : ms, ok }
      })
  const v3 = new THREE.Vector3(),
    onScreen = (x, y, z) => {
      v3.set(x, y, z).project(cam)
      return { x: ((v3.x + 1) / 2) * W, y: ((1 - v3.y) / 2) * H }
    }

  /* a small clock for the trips. A tap hurries it along */
  const jobs = new Set()
  let rush = 1
  const run = (ms, f) =>
    new Promise((ok) => {
      jobs.add({ t: 0, ms: calm ? Math.min(ms, 30) : ms, f, ok })
    })
  async function roll(pts, speed = 2.6) {
    for (const [x, z, y] of pts) {
      const x0 = S.hx,
        z0 = S.hz,
        y0 = S.hy,
        d = Math.hypot(x - x0, z - z0)
      if (d < 0.02) continue
      const a = Math.atan2(x - x0, z - z0)
      S.go = true
      await run((d / speed) * 1000, (k) => {
        S.hx = lerp(x0, x, k)
        S.hz = lerp(z0, z, k)
        S.hy = lerp(y0, y ?? 0.07, k)
        S.want = a
      })
    }
    S.go = false
  }
  const shipDoor = () => [PORT.x + Math.sin(0.75) * 0.8, PORT.z + Math.cos(0.75) * 0.8, 0.34],
    shipFoot = () => [PORT.x + Math.sin(0.75) * 2.45, PORT.z + Math.cos(0.75) * 2.45, 0.07]
  async function land() {
    busyNow = true
    rush = 1
    put('spaceport')
    S.on = 'ship'
    ship.hero.visible = true
    hero.visible = false
    ship.set(1.1, 0, 0)
    S.ship = 1
    const s0 = { x: PORT.x + 1.2, z: PORT.z - 1.2, ppu: nearShot(PORT).ppu * 0.92, oy: 0, ox: 0 }
    follow = () => s0
    look(s0)
    await run(1700, (k) => {
      S.ship = (1 - k) ** 2
      ship.want(k > 0.93 ? 0.2 : 1.1, k > 0.45 ? 1 : 0, 0)
    })
    ship.want(0, 1, 1)
    ship.hero.setMood('glad')
    await run(480, () => {})
    ship.hero.visible = false
    hero.visible = true
    S.on = 'ground'
    ;[S.hx, S.hz, S.hy] = shipDoor()
    S.dir = S.want = 0.75
    await roll([shipFoot()], 2.6)
    follow = null
    glide(900)
    await roll([HOME.spaceport()], 2.8)
    S.want = 0.5
    hero.setMood('curious')
    await run(350, () => {})
    hero.setMood('calm')
    busyNow = false
  }
  async function ride() {
    if (busyNow || S.where === 'hearthbake') return
    busyNow = true
    rush = 1
    near = null
    hero.setMood('glad')
    follow = () => ({
      x: clamp(S.hx, -3, 3) * 0.75,
      z: S.hz - 0.6,
      ppu: nearShot(PORT).ppu * 0.88,
      oy: 0,
      ox: 0,
    })
    glide(700)
    await roll(
      [
        [WS[0] - 0.7, WS[1], 0.17],
        [WS[0] + 0.55, WS[1], 0.19],
      ],
      2.4,
    )
    {
      const [x] = boatAt(S.boat)
      await roll([[x, S.boat + 0.0, 0.24]], 2.4)
    }
    S.on = 'boat'
    hero.setMood('calm')
    await run(2500, (k) => {
      const e = ease(k)
      S.boat = lerp(6.6, 0.4, e)
      S.paddle = Math.sin(k * PI)
    })
    S.on = 'ground'
    hero.setMood('glad')
    S.hy = 0.24
    S.where = 'hearthbake'
    await roll(
      [
        [WH[0] + 0.4, WH[1], 0.19],
        [WH[0] - 0.75, WH[1], 0.07],
      ],
      2.6,
    )
    busyNow = false
    follow = null
  }
  async function leave() {
    busyNow = true
    rush = 1
    near = null
    const from = S.where
    if (from === 'spaceport') {
      follow = () => ({
        x: PORT.x + 1.2,
        z: PORT.z - 1,
        ppu: nearShot(PORT).ppu * 0.86,
        oy: 0,
        ox: 0,
      })
      glide(600)
      ship.want(0, 1, 1)
      await roll([[shipFoot()[0], shipFoot()[1]], shipDoor()], 3.4)
    } else {
      follow = () => ({
        x: PORT.x + 1.2,
        z: PORT.z - 1,
        ppu: nearShot(PORT).ppu * 0.86,
        oy: 0,
        ox: 0,
      })
      glide(500)
    }
    hero.visible = false
    ship.hero.visible = true
    S.on = 'ship'
    ship.want(0.6, 1, 0)
    await run(260, () => {})
    await run(900, (k) => {
      S.ship = k * k
      ship.want(1.2, 0, 0)
    })
  }

  /* names and taps */
  const tags = document.createElement('div')
  tags.className = 'tags'
  host.append(tags)
  for (const n of TOWNS) {
    const b = document.createElement('button')
    b.type = 'button'
    b.className = 'tag day' + (n.built ? ' built' : '')
    b.textContent = n.name
    b.setAttribute('aria-label', n.name + (n.built ? '' : ', not built yet'))
    b.onclick = () => pick(n)
    tags.append(b)
    tag[n.id] = b
  }
  const pin = document.createElement('div')
  pin.className = 'pin'
  pin.innerHTML =
    '<svg viewBox="0 0 40 48" aria-hidden="true"><path d="M20 45C8 30 3 24 3 17a17 17 0 0 1 34 0c0 7-5 13-17 28z" fill="#fbc84a" stroke="#4a2318" stroke-width="3.4" stroke-linejoin="round"/><circle cx="20" cy="17.500" r="6.500" fill="#fff" stroke="#4a2318" stroke-width="3"/></svg>'
  tags.append(pin)
  function pick(n) {
    if (busyNow || near === n) return
    near = n
    glide(560)
    onPick?.(n)
  }
  function unpick() {
    if (!near) return false
    near = null
    glide(480)
    onPick?.(null)
    return true
  }
  let press = null
  cv.addEventListener('pointerdown', (e) => {
    press = { x: e.clientX, y: e.clientY }
    e.preventDefault()
  })
  cv.addEventListener('pointerup', (e) => {
    if (!press || Math.hypot(e.clientX - press.x, e.clientY - press.y) > 14) return (press = null)
    press = null
    if (busyNow) {
      rush = 5
      return
    }
    let best = null,
      bd = 1e9
    for (const n of TOWNS) {
      const p = onScreen(n.x, 0.5, n.z),
        d = Math.hypot(p.x - e.clientX, (p.y - e.clientY) * 1.1)
      if (d < Math.max(40, 2.4 * V.ppu) && d < bd) {
        bd = d
        best = n
      }
    }
    if (near) {
      if (best === near && near.built) onPick?.(near, true)
      else if (best !== near) unpick()
      return
    }
    if (best) pick(best)
  })
  cv.addEventListener('webglcontextlost', () => {
    lost = true
  })
  watchContext(
    cv,
    ended.signal,
    () => onLost?.(),
    () => {
      lost = false
      gl.shadowMap.needsUpdate = true
    },
  )

  let prev = 0,
    slow = 0,
    first = true
  S.where = spot
  function step(dt) {
    t += dt
    for (const j of [...jobs]) {
      j.t += dt * 1000 * rush
      const k = Math.min(1, j.t / j.ms)
      j.f(k)
      if (k >= 1) {
        jobs.delete(j)
        j.ok()
      }
    }
    const g = target()
    if (move) {
      move.t += dt * 1000 * Math.max(1, rush * 0.7)
      const k = ease(clamp(move.t / move.ms, 0, 1)),
        f = move.from
      look({
        x: lerp(f.x, g.x, k),
        z: lerp(f.z, g.z, k),
        ppu: Math.exp(lerp(Math.log(f.ppu), Math.log(g.ppu), k)),
        oy: lerp(f.oy || 0, g.oy || 0, k),
        ox: lerp(f.ox || 0, g.ox || 0, k),
      })
      if (move.t >= move.ms) {
        const m = move
        move = null
        m.ok()
      }
    } else look(g)
    for (const f of moving) f(t, dt)
    const [bx, ba] = boatAt(S.boat),
      bob = calm ? 0 : Math.sin(t * 1.8) * 0.02
    boat.position.set(bx, 0.06 + bob, S.boat)
    boat.rotation.y = ba
    S.paddleA = (S.paddleA || 0) - dt * rush * (S.paddle || 0) * 7
    for (const w of wheels) w.rotation.x = S.paddleA
    puffs.forEach((p, i) => {
      const on = S.on === 'boat' || S.paddle > 0.05
      S.puff = lerp(S.puff || 0, on ? 1 : 0, dt * 1.2)
      const a = (t * 0.7 + i / 4) % 1
      p.position.set(
        bx - Math.sin(ba) * 0.55 + a * 0.35,
        1.35 + a * 1.1,
        S.boat - Math.cos(ba) * 0.55 + a * 0.9,
      )
      p.scale.setScalar(Math.max(0.001, S.puff * (a < 0.15 ? a / 0.15 : 1 - a) * (0.7 + a)))
    })
    const y = S.ship
    ship.position.set(
      PORT.x + (y > 0 ? y * 1.6 : 0),
      0.07 + y * 13 + (y > 0 && !calm ? Math.sin(t * 2) * 0.05 * y : 0),
      PORT.z - y * 2,
    )
    ship.rotation.set(0, 0.75, y * 0.12)
    shipShade.position.set(PORT.x + y * 1.6, 0.1, PORT.z - y * 2)
    shipShade.scale.setScalar(1.9 * (1 - 0.45 * Math.min(1, y * 2)))
    ship.step(t, dt, {})
    if (S.on === 'boat') {
      S.hx = bx + Math.sin(ba) * 0.42
      S.hz = S.boat + Math.cos(ba) * 0.42
      S.hy = 0.31 + bob
      S.want = ba
    }
    const d0 = S.dir
    if (S.want != null)
      S.dir +=
        Math.atan2(Math.sin(S.want - S.dir), Math.cos(S.want - S.dir)) *
        (1 - Math.exp(-dt * 9 * rush))
    const mv = Math.hypot(S.hx - (S.px ?? S.hx), S.hz - (S.pz ?? S.hz))
    S.px = S.hx
    S.pz = S.hz
    hero.position.set(S.hx, S.hy, S.hz)
    hero.rotation.y = S.dir
    hero.pose(t, dt, {
      moving: S.go,
      speed: 2.6,
      go: S.go ? mv / 0.72 : 0,
      turn: Math.atan2(Math.sin(S.dir - d0), Math.cos(S.dir - d0)),
    })
    heroShade.visible = hero.visible
    heroShade.position.set(S.hx, S.hy + 0.01, S.hz)
    const show = !near && !busyNow
    tags.classList.toggle('on', show)
    for (const n of TOWNS) {
      // On a wide window these two names stand beside their towns: the top bar and Hearthbake's pin are where they would be.
      const aside = wide() ? ({ fairgrounds: 4.6, cogsworth: -4.4 }[n.id] ?? 0) : 0,
        p = onScreen(n.x + aside, 0, n.z + (aside ? 0.4 : 1.9)),
        hw = (tag[n.id].hw ??= tag[n.id].offsetWidth / 2) + 8
      p.x = clamp(p.x, hw, W - hw)
      p.y = Math.min(p.y, H - 40)
      tag[n.id].style.transform =
        `translate(${p.x.toFixed(1)}px,${p.y.toFixed(1)}px) translate(-50%,0)`
    }
    {
      const p = onScreen(TOWNS[0].x + 0.1, 2.9, TOWNS[0].z - 1.05)
      pin.style.transform = `translate(${p.x.toFixed(1)}px,${(p.y - (calm ? 0 : Math.abs(Math.sin(t * 2.6)) * 9)).toFixed(1)}px) translate(-50%,-100%)`
    }
  }
  function frame(n) {
    if (dead) return
    requestAnimationFrame(frame)
    if (document.hidden || lost) {
      prev = 0
      return
    }
    if (prev && n - prev < 12.5) return
    const dt = prev ? Math.min(0.3, (n - prev) / 1000) : 0.016
    if (prev) {
      const ms = n - prev
      if (ms > 30 && ms < 220) {
        if (++slow > 40 && dpr > 1.15) {
          dpr = Math.max(1, dpr - 0.4)
          slow = 0
          size()
        }
      } else slow = Math.max(0, slow - 0.5)
    }
    prev = n
    // A slow phone draws fewer pictures of the same movement: it is stepped in small pieces, never slowed down.
    for (let left = dt; left > 1e-6; left -= 0.05) step(Math.min(0.05, left))
    gl.render(scene, cam)
    if (first) {
      first = false
      onReady?.()
    }
  }
  function size() {
    W = innerWidth
    H = innerHeight
    gl.setPixelRatio(dpr)
    gl.setSize(W, H, false)
    if (!move) look(target())
  }
  addEventListener('resize', size)
  function dispose() {
    dead = true
    ended.abort()
    removeEventListener('resize', size)
    scene.traverse((q) => {
      q.geometry?.dispose?.()
      const m = q.material
      if (m) {
        m.uniforms?.map?.value?.dispose?.()
        m.dispose?.()
      }
    })
    sun.shadow.map?.dispose()
    gl.dispose()
    gl.forceContextLoss()
    cv.remove()
    tags.remove()
  }
  put(spot)
  size()
  look(all())
  gl.shadowMap.needsUpdate = true
  requestAnimationFrame(frame)
  return {
    land,
    ride,
    leave,
    pick: (id) => pick(TOWNS.find((n) => n.id === id)),
    unpick,
    dispose,
    hero,
    ship,
    S,
    V,
    get near() {
      return near
    },
    get busy() {
      return busyNow
    },
    get where() {
      return S.where
    },
    skip() {
      rush = 5
    },
    info: gl.info,
  }
}
