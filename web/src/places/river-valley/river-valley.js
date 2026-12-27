import * as THREE from 'three'
import { makeAster } from '../../drawing/aster.js'
import { Kit, SUN, arch, disc, makeRender } from '../../drawing/kit.js'
import { watchContext } from '../../drawing/scope.js'
import { makeShip } from '../../drawing/ship.js'
import {
  BERTHS,
  BOAT,
  BRIDGES,
  DEEP,
  FOOT,
  HILLS,
  HOME,
  ISLES,
  MEADOWS,
  PONDS,
  PIER,
  PORT,
  QUAYS,
  QUAYSIDE,
  RIVERS,
  ROAD,
  ROADS,
  SEA,
  SHORE,
  TOWNS,
  STOPS,
  WALK,
  WAY,
  aboard,
  boatAt,
  busy,
  floorAt,
  ground,
  inMeadow,
  inPond,
  inSea,
  lift,
  offRiver,
  offRoad,
  offWater,
  onDeck,
  onHill,
} from './land.js'
import { PAVING, portMyriad } from './port-myriad.js'
export { TOWNS }
// World 4 from above: the river, its five towns and the spaceport. The ship lands here, and a paddle steamer takes AST-3R to a town.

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
    left: -34,
    right: 34,
    top: 30,
    bottom: -26,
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
  // The woods and hills are built in strips from west to east, so that a narrow screen draws only the ones it shows
  const EDGES = [-24, -17, -10, -4, 3, 10, 17, 24]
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
        for (let i = 0; i < 44; i++) {
          const t = (i / 44) * 2 * PI,
            r = 1 + 0.13 * Math.sin(t * 3 + x + s) + 0.08 * Math.sin(t * 5 + z)
          p.push([x + Math.cos(t) * a * r, z + Math.sin(t) * b * r])
        }
        k.floor(p, y, c)
      }
      for (let i = 0; i < 90; i++) {
        const x = (q() - 0.5) * 76,
          z = -32 + q() * 50
        blob(x, z, 1.6 + q() * 3, 1 + q() * 1.7, i % 3 ? C.grass2 : '#b4dd9a', 0.004 + i * 0.0001)
      }
      // the floor of Octus Valley, lighter than its walls
      for (const [x, z, a, b] of [
        [-13.6, -5.6, 5, 4.6],
        [-12.6, -0.6, 4.4, 4],
        [-13, -10, 3, 2.6],
      ])
        blob(x, z, a, b, '#b7e19b', 0.0135)
      // meadows, their flowers in loose drifts, and tufts of long grass everywhere
      for (const [x, z, a, b] of MEADOWS) {
        blob(x, z, a, b, '#b9e29b', 0.02)
        blob(x + 0.2, z - 0.1, a * 0.72, b * 0.68, '#c6e9a6', 0.022, 1)
      }
      const FLOWERS = [
        ['#fff8e6', '#fbc84a'],
        ['#f29bb0', '#fff8e6'],
        ['#a58be0', '#fff8e6'],
      ]
      for (const [x, z, a, b, n] of MEADOWS)
        for (let i = 0; i < a * b * 11; i++) {
          const t = q() * 2 * PI,
            r = Math.sqrt(q()) * 0.94,
            fx = x + Math.cos(t) * a * r,
            fz = z + Math.sin(t) * b * r
          if (offRoad(fx, fz) < 0.5) continue
          k.floor(
            disc(0.062, 6).map((p) => [p[0] + fx, p[1] + fz]),
            0.026,
            FLOWERS[n][q() < 0.72 ? 0 : 1],
          )
        }
      for (let i = 0; i < 700; i++) {
        const x = (q() - 0.5) * 70,
          z = -28 + q() * 44
        if (busy(x, z, 0) || offRoad(x, z) < 0.6 || inPond(x, z) || onHill(x, z)) continue
        const y = 0.03 + ground(x, z)
        if (y > 2) continue // nothing grows on bare rock
        for (const d of [-1, 0, 1])
          k.seg(
            [x + d * 0.05, y, z],
            [x + d * 0.11, y + 0.02, z - 0.15 - (d ? 0 : 0.05)],
            '#74ad5e',
            0.8,
          )
      }
      // ponds, in the river's own colours
      const pool = (x, z, a, b) => {
        for (const [m, y, c] of [
          [0.13, 0.03, '#efe0b4'],
          [0, 0.034, C.water],
        ])
          blob(x, z, a + m, b + m, c, y)
        const e = []
        for (let i = 0; i < 44; i++) {
          const t = (i / 44) * 2 * PI,
            r = 1 + 0.13 * Math.sin(t * 3 + x) + 0.08 * Math.sin(t * 5 + z)
          e.push([x + Math.cos(t) * a * r, 0.04, z + Math.sin(t) * b * r])
        }
        k.path(e, C.waterL, 1.1, true)
        for (let i = 0; i < 4; i++) {
          const u = (q() - 0.5) * a,
            v = (q() - 0.5) * b
          k.seg([x + u - 0.14, 0.04, z + v], [x + u + 0.14, 0.04, z + v], '#dcf1fb', 1.1)
        }
      }
      for (const p of PONDS) pool(...p)
      const onQuay = (x, z) =>
        x > QUAYSIDE[0] && x < QUAYSIDE[2] && z > QUAYSIDE[1] && z < QUAYSIDE[3]
      /** A strip along a way, half as wide as w, at each point's own height. Raised, it stands on a grassy bank. */
      const band = (pts, w, y, c, bank, stone = c) => {
        const L = [],
          Q = [],
          H = []
        pts.forEach((p, i) => {
          const a = pts[Math.max(0, i - 1)],
            b = pts[Math.min(pts.length - 1, i + 1)],
            d = [b[0] - a[0], b[1] - a[1]],
            l = Math.hypot(...d) || 1,
            n = [-d[1] / l, d[0] / l],
            h = lift(...p),
            at = (r, up) => [p[0] + n[0] * r, y + up, p[1] + n[1] * r]
          H.push(h)
          L.push([at(w, h), at(w + h * 1.1, 0)])
          Q.push([at(-w, h), at(-w - h * 1.1, 0)])
        })
        for (let i = 0; i < pts.length - 1; i++) {
          const m = [(pts[i][0] + pts[i + 1][0]) / 2, (pts[i][1] + pts[i + 1][1]) / 2]
          if (onDeck(...m)) continue
          k.solid([L[i][0], L[i + 1][0], Q[i + 1][0], Q[i][0]], [[0, 1, 2, 3]], {
            c: onQuay(...m) ? stone : c,
            flat: 1,
          })
          if (bank && Math.max(H[i], H[i + 1]) > 0.003) {
            // beside the spaceport's yard and on Port Myriad's quay the bank is paved too
            const c =
              Math.hypot(m[0] - PORT.x, m[1] - PORT.z) < 2.6
                ? C.pathL
                : onQuay(...m)
                  ? '#e3d2ab'
                  : C.grass2
            k.solid([L[i][1], L[i + 1][1], L[i + 1][0], L[i][0]], [[0, 1, 2, 3]], {
              c,
              flat: 1,
            })
            k.solid([Q[i][0], Q[i + 1][0], Q[i + 1][1], Q[i][1]], [[0, 1, 2, 3]], {
              c,
              flat: 1,
            })
          }
        }
        // a round end, for a way that ends on open ground
        for (const e of [pts[0], pts[pts.length - 1]])
          if (!lift(...e))
            k.floor(
              disc(w, 20).map((d) => [d[0] + e[0], d[1] + e[1]]),
              y,
              c,
            )
      }
      for (const [r, y, c] of [
        [2.0, 0.05, C.pathL],
        [1.95, 0.054, C.path],
      ])
        k.floor(
          disc(r, 48).map((d) => [d[0] + PORT.x, d[1] + PORT.z]),
          y,
          c,
        )
      for (const r of ROADS) band(r, ROAD, 0.05, C.pathL, true)
      for (const r of ROADS) band(r, WAY, 0.054, C.path, false, PAVING)
      // the rivers, and the sea they run into
      const strip = (line, y, c) => {
        // each joint is one line across, so that a bend has no gaps
        const across = line.map(([x, z, w], i) => {
          const [a, b] = [line[Math.max(0, i - 1)], line[Math.min(line.length - 1, i + 1)]],
            l = Math.hypot(b[0] - a[0], b[1] - a[1]),
            [u, v] = [(b[1] - a[1]) / l, -(b[0] - a[0]) / l]
          return [
            [x - u * w, y, z - v * w],
            [x + u * w, y, z + v * w],
          ]
        })
        for (let i = 1; i < line.length; i++)
          k.solid(
            [across[i - 1][0], across[i][0], across[i][1], across[i - 1][1]],
            [[0, 1, 2, 3]],
            { c, flat: 1 },
          )
        return across
      }
      for (const r of RIVERS)
        strip(
          r.map(([x, z, w]) => [x, z, w + 0.16]),
          0.06,
          '#efe0b4',
        )
      strip(
        SHORE.map(([x, z]) => [x, z, 0.3]),
        0.0625,
        '#efe0b4',
      )
      const banks = RIVERS.map((r) => strip(r, 0.0655, C.water)),
        sea = SEA.map(([x, z]) => new THREE.Vector2(x, z))
      k.solid(
        SEA.map(([x, z]) => [x, 0.065, z]),
        THREE.ShapeUtils.triangulateShape(sea, []).map(([a, b, c]) => {
          const up =
            (sea[b].x - sea[a].x) * (sea[c].y - sea[a].y) -
            (sea[b].y - sea[a].y) * (sea[c].x - sea[a].x)
          return up > 0 ? [a, c, b] : [a, b, c]
        }),
        { c: C.water, flat: 1 },
      )
      // the line round all of it: along each bank and the shore, but not where one water runs into another
      const lines = [
        ...banks.flatMap((bank, i) => [0, 1].map((e) => [bank.map((p) => p[e]), i])),
        [SHORE.map(([x, z]) => [x, 0, z]), -1],
      ]
      for (const [line, own] of lines) {
        const dry = line.map(
          ([x, , z]) =>
            !onQuay(x + 0.02, z) &&
            (own < 0 || !inSea(x, z)) &&
            RIVERS.every((r, i) => i === own || offRiver(r, x, z) > -0.02),
        )
        for (let i = 1; i < line.length; i++)
          if (dry[i - 1] && dry[i])
            k.seg(
              [line[i - 1][0], 0.07, line[i - 1][2]],
              [line[i][0], 0.07, line[i][2]],
              C.waterL,
              1.3,
            )
      }
      // the edge of the quay is stone, straight down into the water
      k.seg([QUAYSIDE[0], 0.08, QUAYSIDE[1]], [QUAYSIDE[0], 0.08, QUAYSIDE[3]], C.waterL, 1.5)
      // waves far out
      for (let i = 0; i < 260; i++) {
        const x = (q() - 0.5) * 76,
          z = -20 + q() * 48
        if (!inSea(x, z) || offWater(x, z) > -0.7) continue
        const w = 0.16 + q() * 0.2
        k.path(
          [-1, -0.5, 0, 0.5, 1].map((u) => [x + u * w, 0.07, z - (Math.abs(u) === 0.5 ? 0.05 : 0)]),
          '#dcf1fb',
          1,
        )
      }
      // bridges, level and wide enough for wheels
      for (const { x, z, w } of BRIDGES) {
        k.box(x, 0.14, z, w * 2, 0.14, 0.72, P(C.woodL, C.woodI))
        for (const s of [-1, 1]) {
          k.box(x, 0.28, z + s * 0.34, w * 2, 0.16, 0.06, P(C.wood, C.woodI, { edge: 0 }))
          for (let i = -2; i <= 2; i++)
            k.box(x + i * w * 0.42, 0, z + s * 0.3, 0.1, 0.2, 0.1, P(C.wood, C.woodI, { edge: 0 }))
        }
      }
    },
    0,
    0,
    0,
    { cast: false },
  )
  // ripples, running down each river to the sea
  {
    const U = { t: { value: 0 } },
      m = new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        uniforms: U,
        vertexShader:
          'attribute vec3 way;varying vec3 w;void main(){w=way;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
        // way: how far across, how far along, and half the river's width there
        fragmentShader:
          'uniform float t;varying vec3 w;float h(float n){return fract(sin(n*127.1)*43758.5);}void main(){if(abs(w.x)>w.z-.16)discard;float row=floor(w.x/.3),f=fract(w.x/.3)-.5;float s=-w.y+t*(.35+.2*h(row))+h(row+3.)*9.;float k=fract(s*.42),on=step(.62,h(floor(s*.42)+row*7.));if(on<.5||abs(f)>.13||k>.34)discard;gl_FragColor=vec4(.86,.96,1.,.75);}',
      })
    for (const [n, r] of RIVERS.entries()) {
      const at = [],
        way = [],
        index = []
      let far = 0
      r.forEach(([x, z, w], i) => {
        const [a, b] = [r[Math.max(0, i - 1)], r[Math.min(r.length - 1, i + 1)]],
          l = Math.hypot(b[0] - a[0], b[1] - a[1]),
          [u, v] = [(b[1] - a[1]) / l, -(b[0] - a[0]) / l]
        if (i) far += Math.hypot(x - r[i - 1][0], z - r[i - 1][1])
        for (const e of [-1, 1]) {
          at.push(x + e * u * w, 0.075, z + e * v * w)
          way.push(e * w, far, w)
        }
        // the smaller river's stop where it joins the greater, and both rivers' at the sea
        if (i && !inSea(x, z) && RIVERS.every((o, j) => j <= n || offRiver(o, x, z) > -0.3))
          index.push(...[-2, 0, -1, -1, 0, 1].map((e) => i * 2 + e))
      })
      const g = new THREE.BufferGeometry()
      g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3))
      g.setAttribute('way', new THREE.Float32BufferAttribute(way, 3))
      g.setIndex(index)
      const mesh = new THREE.Mesh(g, m)
      mesh.renderOrder = 1
      scene.add(mesh)
    }
    m.side = THREE.DoubleSide
    moving.push((t) => {
      U.t.value = calm ? 0 : t
    })
  }

  // the high ground: the two walls of Octus Valley and the mountains behind, with the lines of equal height that a map would have
  {
    const [X0, X1, Z0, Z1, D] = [-36, 38, -33, 9, 0.5],
      n = Math.round((X1 - X0) / D),
      high = new Map(),
      up = (i, j) => {
        const k = j * (n + 3) + i
        if (!high.has(k)) high.set(k, ground(X0 + i * D, Z0 + j * D))
        return high.get(k)
      },
      // where the colours change, from grass to bare rock to snow
      BANDS = [
        [0, '#98cc80'],
        [0.5, '#8bc275'],
        [1, '#7db76a'],
        [1.5, '#70ab60'],
        [2, '#649f58'],
        [2.6, '#b3b1a0'],
        [3.4, '#c8c4b7'],
        [4.6, '#f7f8f4'],
      ],
      kits = [...EDGES, 0].map(() => ({ pts: [], nrm: [], faces: [], colours: [] })),
      lines = new Kit(),
      corner = (i, j) => {
        const [u, v] = [up(i + 1, j) - up(i - 1, j), up(i, j + 1) - up(i, j - 1)]
        return [X0 + i * D, up(i, j), Z0 + j * D, -u, 2 * D, -v]
      },
      // the part of a shape above a height, or below it
      cut = (shape, y, above) => {
        const o = []
        shape.forEach((a, i) => {
          const b = shape[(i + 1) % shape.length],
            [p, r] = [(a[1] - y) * above, (b[1] - y) * above]
          if (p >= 0) o.push(a)
          if ((p > 0 && r < 0) || (p < 0 && r > 0))
            o.push(a.map((v, k) => lerp(v, b[k], p / (p - r))))
        })
        return o
      }
    for (let j = 1; j < (Z1 - Z0) / D - 1; j++)
      for (let i = 1; i < n - 1; i++) {
        const [a, b, c, d] = [
            corner(i, j),
            corner(i, j + 1),
            corner(i + 1, j + 1),
            corner(i + 1, j),
          ],
          // along the shorter way over the square, so that no ridge is notched
          two =
            Math.abs(a[1] - c[1]) < Math.abs(b[1] - d[1])
              ? [
                  [a, b, c],
                  [a, c, d],
                ]
              : [
                  [a, b, d],
                  [b, c, d],
                ],
          kit = kits[EDGES.filter((e) => a[0] > e).length]
        for (const t of two) {
          if (Math.max(t[0][1], t[1][1], t[2][1]) < 0.015) continue
          BANDS.forEach(([y, colour], k) => {
            let part = cut(t, y, 1)
            if (BANDS[k + 1]) part = cut(part, BANDS[k + 1][0], -1)
            if (part.length < 3) return
            kit.faces.push(part.map((_, e) => kit.pts.length + e))
            kit.colours.push(colour)
            for (const [x, h, z, u, v, w] of part) {
              kit.pts.push([x, h - 0.015, z])
              kit.nrm.push([u, v, w])
            }
            if (!k) return
            const on = part.filter((p) => Math.abs(p[1] - y) < 1e-9)
            if (on.length === 2)
              lines.seg(
                [on[0][0], y, on[0][2]],
                [on[1][0], y, on[1][2]],
                k < 5 ? '#4d8a4a' : '#857f70',
                0.8,
              )
          })
        }
      }
    for (const { pts, nrm, faces, colours } of kits) {
      if (!faces.length) continue
      const k = new Kit()
      k.solid(pts, faces, { c: (i) => colours[i], nrm, smooth: 1, ink: C.leafI, w: 1.2 })
      scene.add(R.build(k))
    }
    scene.add(R.build(lines))
  }

  /* trees, hills and the far mountains */
  const at = [] // every tree, [x, z, room it takes]
  const strips = (f) => {
    const kits = [...EDGES, 0].map(() => new Kit())
    f((x) => kits[EDGES.filter((e) => x > e).length])
    for (const k of kits) scene.add(R.build(k))
  }
  strips((strip) => {
    const tree = (x, z, s, round) => {
      const k = strip(x)
      k.push()
        .move(x, ground(x, z) - 0.02, z)
        .size(s)
      if (round) {
        k.cyl(0, 0, 0, 0.07, 0.06, 0.26, 6, P('#a5642f', C.woodI, { w: 0.7 }))
        k.ball(0, 0.55, 0, 0.36, P(q() < 0.5 ? C.leaf : '#82c96f', C.leafI, { n: 8, m: 5, at: 0 }))
      } else {
        k.cyl(0, 0.1, 0, 0.34, 0.02, 0.75, 8, P(C.leafD, C.leafI, { rim: 0 }))
        k.cyl(0, 0.5, 0, 0.25, 0.01, 0.6, 8, P('#5fae62', C.leafI, { rim: 0 }))
      }
      k.pop()
    }
    const free = (x, z, r) =>
      !busy(x, z, r) && at.every((p) => Math.hypot(p[0] - x, p[1] - z) > r + p[2])
    for (const [cx, cz, n, r] of [
      [-17.4, -0.6, 7, 1.6],
      [-18.6, -3.6, 8, 1.6],
      [-18, -8, 9, 1.8],
      [-16.8, -10.6, 8, 1.5],
      [-11.6, -8, 4, 0.8],
      [-12.6, -13, 6, 1.2],
      [-7.2, -3, 8, 1.3],
      [-7.3, -6.6, 7, 1.2],
      [-7.2, 0.4, 7, 1.3],
      [-4.6, -6.4, 9, 1.3],
      [-3.8, -2.2, 8, 1.4],
      [-4.2, -12.8, 9, 1.5],
      [-0.2, -12.6, 10, 1.8],
      [1.6, -15.4, 9, 1.7],
      [1.2, -6.6, 10, 1.8],
      [1.6, -3, 6, 1.2],
      [0.2, 0.8, 7, 1.4],
      [-4.4, 3.4, 5, 1],
      [-6.6, 4.4, 8, 1.4],
      [-0.8, 4.4, 4, 0.8],
      [6.2, -7.2, 7, 1.3],
      [8, -12.6, 9, 1.7],
      [10.6, -14.4, 11, 2],
      [13, -13, 7, 1.4],
      [14.8, -8.4, 7, 1.3],
      [9.6, -6.2, 6, 1.2],
      [11.8, -3, 9, 1.5],
      [6.4, -1.2, 8, 1.5],
      [6.6, 2.4, 8, 1.3],
      [11.4, 3.8, 9, 1.7],
      [13.2, 2.2, 6, 1.2],
      [18.2, 5.6, 6, 1.1],
      [17, 8.2, 7, 1.2],
      [14.6, 12.2, 6, 1.1],
      [20, -4.6, 6, 1.1],
      [18.4, -6.4, 7, 1.3],
      [20.4, -9.6, 9, 1.7],
      [-4.6, 11.6, 9, 1.8],
      [-9.6, 11.6, 8, 1.4],
      [-11.2, 9.6, 6, 1.2],
      [-16.4, 11.6, 9, 1.8],
      [-20.6, 12.4, 10, 1.9],
      [-18.6, 3.2, 8, 1.5],
      [-20.8, 8.6, 9, 1.8],
      [-24.6, 7, 12, 2.2],
      [-29, 9.4, 14, 2.6],
      [-26, 1.4, 10, 2],
      [-31, -1, 14, 2.8],
      [-25.6, -6, 12, 2.2],
      [-25.6, -11, 12, 2.4],
      [-32.4, -8.6, 14, 2.8],
      [1.6, 11.6, 6, 1.2],
      [-22.6, -15.6, 12, 2.4],
      [-10.6, -17, 8, 1.6],
      [-7.8, -20.6, 9, 1.8],
      [1, -20, 12, 2.2],
      [7.6, -19.6, 10, 1.9],
      [12.6, -19, 12, 2.2],
      [21, -18.6, 12, 2.4],
      [27, -14.8, 10, 2.2],
      [20.4, -14.4, 9, 1.8],
      [31.4, -18.4, 12, 2.6],
      [6.8, -24.8, 8, 1.8],
      [-15.6, -21.6, 10, 2],
      [-33, 13, 12, 2.4],
      [0.6, -24.6, 8, 1.8],
    ]) {
      for (let i = 0, j = 0; i < n && j < n * 9; j++) {
        const a = q() * 2 * PI,
          d = Math.sqrt(q()) * r,
          x = cx + Math.cos(a) * d * 1.3,
          z = cz + Math.sin(a) * d,
          s = 0.75 + q() * 0.5
        if (
          !free(x, z, 0.3) ||
          offRoad(x, z) < 0.75 ||
          offRoad(x, z - 0.65) < 0.5 ||
          inPond(x, z) ||
          onHill(x, z) ||
          inMeadow(x, z) ||
          ground(x, z) > 0.9
        )
          continue
        at.push([x, z, 0.3])
        tree(x, z, s, ((cx + cz) | 0) % 2 ? q() < 0.8 : q() < 0.2)
        i++
      }
    }
  })
  // low hills with bare rock on top, loose boulders, and reeds round the ponds
  strips((strip) => {
    const rock = (x, y, z, r) =>
      strip(x)
        .push()
        .move(x, y, z)
        .ry(q() * 6)
        .ball(
          0,
          r * 0.35,
          0,
          r,
          P(q() < 0.5 ? '#cfc9ba' : '#bdb7aa', '#5f584c', {
            n: 7,
            m: 4,
            sy: 0.75,
            smooth: 0,
            w: 0.8,
          }),
        )
        .pop()
    for (const [x, z, r, h] of HILLS) {
      strip(x).lathe(
        x,
        -0.05,
        z,
        Array.from({ length: 9 }, (_, i) => [
          r * Math.cos((i / 8) * (PI / 2)) ** 0.9,
          (h + 0.05) * Math.sin((i / 8) * (PI / 2)) ** 1.5,
        ]),
        26,
        { c: '#8fc87b', ink: C.leafI, w: 1.1, smooth: 1, sz: 0.95 },
      )
      rock(x - r * 0.12, h * 0.86, z + r * 0.12, r * 0.17)
      rock(x + r * 0.16, h * 0.84, z + r * 0.02, r * 0.12)
      for (let i = 0; i < 4; i++) {
        const t = 0.4 + i * 0.75 + q() * 0.4,
          d = r * (1.08 + q() * 0.25),
          u = x + Math.cos(t) * d,
          v = z + Math.sin(t) * d
        if (
          offRoad(u, v) > 0.8 &&
          offWater(u, v) > 0.4 &&
          ground(u, v) < 0.02 &&
          !inPond(u, v) &&
          HILLS.every((o) => Math.hypot(o[0] - u, o[1] - v) > o[2] + 0.12) &&
          at.every((p) => Math.hypot(p[0] - u, p[1] - v) > 0.72)
        )
          rock(u, 0, v, 0.12 + q() * 0.13)
      }
    }
    for (const [x, z, a, b] of PONDS) {
      const k = strip(x)
      for (let i = 0; i < 9; i++) {
        const t = PI * (0.9 + 1.2 * (i / 8)) + (x > 0 ? 0.5 : -0.4),
          r = 1.06 + 0.13 * Math.sin(t * 3 + x) + 0.08 * Math.sin(t * 5 + z),
          u = x + Math.cos(t) * a * r,
          v = z + Math.sin(t) * b * r,
          h = 0.3 + q() * 0.2
        if (offRoad(u, v) < 0.6) continue
        k.seg([u, 0.02, v], [u + 0.03, h, v], '#4f9f57', 1)
        k.seg([u + 0.07, 0.02, v + 0.03], [u + 0.13, h * 0.75, v], '#6fbb63', 1)
        if (i % 2)
          k.rod(
            [u + 0.025, h * 0.8, v],
            [u + 0.035, h * 1.08, v],
            0.028,
            6,
            P('#8a5426', C.woodI, { edge: 0, w: 0.5 }),
          )
      }
    }
  })
  // islands, and boats out under sail
  add((k) => {
    for (const [x, z, r] of ISLES) {
      const round = (m) => disc(r * m, 40).map((p) => [p[0] + x, p[1] * 0.8 + z])
      k.floor(round(1.24), 0.07, '#efe0b4')
      k.path(
        round(1.24).map((p) => [p[0], 0.074, p[1]]),
        C.waterL,
        1.2,
        true,
      )
      k.lathe(
        x,
        0.05,
        z,
        Array.from({ length: 7 }, (_, i) => [
          r * Math.cos((i / 6) * (PI / 2)) ** 0.9,
          r * 0.5 * Math.sin((i / 6) * (PI / 2)) ** 1.5,
        ]),
        24,
        { c: '#8fc87b', ink: C.leafI, w: 1.1, smooth: 1, sz: 0.8 },
      )
      for (const [u, v] of [
        [-0.3, 0.1],
        [0.24, -0.16],
        [0.1, 0.34],
      ])
        k.push()
          .move(x + u * r, 0.05 + r * 0.42, z + v * r)
          .size(Math.min(1, r * 0.62))
          .cyl(0, 0, 0, 0.07, 0.06, 0.26, 6, P('#a5642f', C.woodI, { w: 0.7 }))
          .ball(0, 0.55, 0, 0.36, P(C.leaf, C.leafI, { n: 9, m: 6 }))
          .pop()
    }
  })
  for (const [x, z, turn, sail, ink] of [
    [9.5, 19.6, 0.5, C.red, C.redI],
    [24.4, 2.4, -0.4, C.yellow, C.yellowI],
    [-24, 20, 0.9, C.teal, C.tealI],
  ]) {
    const g = add(
      (k) => {
        k.plate(
          [
            [-0.5, 0],
            [-0.3, 0.2],
            [0.3, 0.2],
            [0.62, 0],
            [0.3, -0.2],
            [-0.3, -0.2],
          ],
          0,
          0.18,
          P(C.woodL, C.woodI),
        )
        k.rod([0.05, 0.1, 0], [0.05, 1.25, 0], 0.025, 5, P(C.wood, C.woodI, { edge: 0 }))
        for (const [tip, c] of [
          [-0.5, sail],
          [0.5, C.white],
        ])
          k.solid(
            [
              [0.05 + tip * 0.1, 1.2, 0],
              [0.05 + tip, 0.3, 0.06],
              [0.05 + tip * 0.1, 0.3, 0],
            ],
            [
              [0, 1, 2],
              [2, 1, 0],
            ],
            { c, ink, w: 1.1 },
          )
      },
      x,
      0.05,
      z,
      { cast: false },
    )
    moving.push((t) => {
      const s = calm ? 0 : Math.sin(t * 0.08 + x) // a slow way out and back
      g.position.set(x + s * 1.2, 0.05 + (calm ? 0 : Math.sin(t * 1.7 + z) * 0.02), z)
      g.rotation.set(calm ? 0 : Math.sin(t * 1.1 + x) * 0.05, turn, 0)
    })
  }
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
    const z = [-15.5, -21, 17, 10.5][i],
      w = i === 3 ? -24 : 0
    moving.push((t) => {
      const x = ((i * 19 + (calm ? 0 : t) * 0.28 + 20) % 70) - 35
      g.position.set(i === 3 ? w + Math.sin(t * 0.1) : x, 4.6, z)
    })
  }

  /* the towns. Those that can be gone into stand in full colour; the others are still paper models */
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
        disc(r, 44).map((p) => [p[0] * 1.15, p[1]]),
        0.058,
        '#cfe3b0',
      )
      const d = disc(r, 40)
      for (let i = 0; i < 40; i += 2)
        k.seg(
          [d[i][0] * 1.15, 0.064, d[i][1]],
          [d[i + 1][0] * 1.15, 0.064, d[i + 1][1]],
          '#fffdf4',
          1.8,
        )
    }
  const build = {
    hearthbake(k) {
      k.floor(
        disc(2.15, 60).map((p) => [p[0] * 1.12, p[1]]),
        0.049,
        C.pathL,
      )
      k.floor(
        disc(2.1, 60).map((p) => [p[0] * 1.12, p[1]]),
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
  add(portMyriad)
  for (const t of TOWNS) if (build[t.id]) add(build[t.id], t.x, 0, t.z)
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
      .move(x - 1.1, 0, z - 2.05)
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
    // the landing stages, level with the steamer's deck and clear of it as it goes by
    for (const [id, { at: p, side }] of Object.entries(STOPS)) {
      const end = QUAYS[id],
        x0 = p[0] + side * 0.7,
        x1 = p[0] - side * Math.min(...end.map((e) => side * (p[0] - e[0]))),
        top = PIER + 0.054,
        n = Math.round(Math.abs(x1 - x0) / 0.19)
      k.plate([[x0, p[1] + DEEP], [x0, p[1] - DEEP], ...end], top - 0.1, top, P(C.woodL, C.woodI))
      for (let i = 1; i < n; i++) {
        const x = lerp(x0, x1, i / n)
        k.seg([x, top + 0.005, p[1] - DEEP], [x, top + 0.005, p[1] + DEEP], C.woodI, 0.45)
      }
      for (const u of [0.12, 0.88])
        for (const dz of [-0.3, 0.3])
          k.box(lerp(x0, x1, u), 0, p[1] + dz, 0.1, top - 0.1, 0.1, P(C.wood, C.woodI, { edge: 0 }))
    }
  })
  /* the steamer, the ship and AST-3R */
  const boat = new THREE.Group()
  scene.add(boat)
  {
    const k = new Kit(),
      { hull, guard: g, deck } = BOAT
    k.plate(hull, -0.1, 0.2, P(C.red, C.redI, { sc: C.red }))
    k.plate(
      hull.map((p) => [p[0] * 0.93, p[1] * 0.96]),
      0.2,
      0.24,
      P('#fbdcae', C.woodI),
    )
    // the guards, one a side and end: a level way aboard, as wide as the paddle wheels stand out
    for (const e of [-1, 1])
      k.box(
        0,
        deck - 0.07,
        (e * (g.v0 + g.v1)) / 2,
        g.u * 2,
        0.082,
        g.v1 - g.v0,
        P('#fbdcae', C.woodI),
      )
    k.box(0, 0.24, 0, 0.6, 0.38, 0.66, P(C.white, '#6e7488'))
    k.box(0, 0.62, 0, 0.74, 0.07, 0.82, P(C.teal, C.tealI))
    k.cyl(0, 0.69, 0, 0.11, 0.1, 0.5, 10, P(C.yellow, C.yellowI))
    k.cyl(0, 1.13, 0, 0.12, 0.12, 0.09, 10, P('#4a2114', '#1d0c06'))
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
    g.position.set(s * BOAT.wheels.u, 0.14, BOAT.wheels.v)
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
    boat: BERTHS.spaceport,
    sway: 1,
    on: 'pad',
    hx: 0,
    hz: 0,
    hy: 0.06,
    dir: 0.4,
    big: 1,
    moved: 0,
    turn: 0,
    go: false,
  }
  function put(where) {
    S.on = 'ground'
    ;[S.hx, S.hz] = HOME[where]
    S.hy = floorAt(S.hx, S.hz)
    S.big = 1
    S.boat = BERTHS[where]
    S.where = where
    S.dir = where === 'spaceport' ? 0.6 : 0.5
    S.dock = false
    S.ship = 0
    ship.set(0, 1, 0)
    ship.hero.visible = false
  }

  /* camera */
  const PITCH = 0.8,
    YAW = 0,
    cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 300),
    V = { x: 0, z: 0, ppu: 30, oy: 0 }
  let near = null,
    move = null,
    follow = null,
    t = 0,
    busyNow = false
  // The map is laid out for a wide window (GF-30), and all of it fits in one. Where the towns would be too small to make out, it
  // opens close enough to see them, round AST-3R, and is moved about with a finger and brought closer with two.
  const LAND = { x0: -19.8, x1: 20.4, z0: -13.4, z1: 13.4 }, // the towns and their names
    EDGE = { x0: -33, x1: 34, z0: -33, z1: 25 }, // as far as there is anything to see
    wide = () => W > H * 1.35,
    tilt = Math.sin(PITCH),
    fit = () => Math.min(W / (LAND.x1 - LAND.x0), H / ((LAND.z1 - LAND.z0) * tilt)),
    // no further out than there is land and sea to fill the window
    least = () => Math.max(fit(), W / (EDGE.x1 - EDGE.x0), H / ((EDGE.z1 - EDGE.z0) * tilt)),
    home = () => Math.max(least(), 22 * Math.min(1, H / 480)),
    /** Keeps a view on the land: in the middle of it where all of it shows. */
    within = (v) => {
      const p = clamp(v.ppu, least(), 110),
        side = (at, a, b, e0, e1, half) => {
          // from where the towns' edges are at the window's, but never past what is drawn
          const [lo, hi] = [Math.max(a + half, e0 + half), Math.min(b - half, e1 - half)]
          return lo > hi
            ? clamp((a + b) / 2, Math.min(e0 + half, e1 - half), Math.max(e0 + half, e1 - half))
            : clamp(at, lo, hi)
        }
      return {
        ppu: p,
        x: side(v.x, LAND.x0 - 4, LAND.x1 + 4, EDGE.x0, EDGE.x1, W / p / 2),
        z: side(v.z, LAND.z0 - 6, LAND.z1 + 3, EDGE.z0, EDGE.z1, H / p / tilt / 2),
        ox: 0,
        oy: 0,
      }
    }
  let view = null
  const all = () => {
    if (view) return within(view)
    // as near to AST-3R as the towns' own edges let it be
    const ppu = home(),
      side = (at, a, b, half, north = 0) => {
        const room = half * 2 - (b - a)
        return room > 0 ? (a + b) / 2 - room * north : clamp(at, a + half, b - half)
      }
    return within({
      ppu,
      x: side(S.hx, LAND.x0, LAND.x1, W / ppu / 2),
      // where there is room to spare, more of the mountains than of the sea
      z: side(S.hz, LAND.z0, LAND.z1, H / ppu / tilt / 2, 0.13),
    })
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
  /** Rolls along a line of points in one go, on the road all the way, or in a straight slope to a point that says its height. */
  async function roll(pts, speed = 2.6) {
    const line = [[S.hx, S.hz, S.hy], ...pts],
      far = [0]
    for (let i = 1; i < line.length; i++)
      far.push(far[i - 1] + Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]))
    const all = far[far.length - 1]
    if (all < 0.02) return
    S.go = true
    await run((all / speed) * 1000, (k) => {
      let i = 1
      while (i < far.length - 1 && far[i] < all * k) i++
      const [a, b] = [line[i - 1], line[i]],
        f = clamp((all * k - far[i - 1]) / Math.max(1e-6, far[i] - far[i - 1]), 0, 1)
      S.hx = lerp(a[0], b[0], f)
      S.hz = lerp(a[1], b[1], f)
      S.hy = b[2] == null ? floorAt(S.hx, S.hz) : lerp(a[2] ?? floorAt(a[0], a[1]), b[2], f)
      S.want = Math.atan2(b[0] - a[0], b[1] - a[1])
    })
    S.go = false
  }
  // AST-3R in the ship is as small as the ship is, and grows to the map's own size on the ramp
  const grow = (a, b) =>
    void run(620, (k) => {
      S.big = lerp(a, b, k)
    })
  const shipDoor = () => [
      PORT.x + Math.sin(PORT.turn) * 0.8,
      PORT.z + Math.cos(PORT.turn) * 0.8,
      0.34,
    ],
    shipFoot = () => [...FOOT, 0.06]
  async function land() {
    busyNow = true
    rush = 1
    view = null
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
    S.dir = S.want = PORT.turn
    grow(0, 1)
    await roll([shipFoot()], 2.6)
    follow = null
    glide(900)
    await roll([...WALK, HOME.spaceport], 2.8)
    S.want = 0.5
    hero.setMood('curious')
    await run(350, () => {})
    hero.setMood('calm')
    busyNow = false
  }
  /**
   * To another landing stage: off this one, aboard, along the river and off again. The steamer has a bow at each end, so it never
   * turns round: back up the river its wheels go the other way.
   */
  async function ride(to) {
    const from = S.where
    if (busyNow || from === to || !(to in BERTHS)) return
    const [b0, b1] = [BERTHS[from], BERTHS[to]],
      way = Math.sign(b1 - b0)
    busyNow = true
    S.dock = false
    rush = 1
    near = view = null
    hero.setMood('glad')
    follow = () => ({
      x: S.hx,
      z: S.hz - 0.6,
      ppu: nearShot(PORT).ppu * 0.72,
      oy: 0,
      ox: 0,
    })
    glide(700)
    await roll([aboard(S.boat, 0, BOAT.seat)], 2.4)
    S.on = 'boat'
    hero.setMood('calm')
    S.astern = way < 0
    // about the same pace for each, and never so short that it is over before it is seen
    await run(clamp(Math.abs(b0 - b1) * 220, 2200, 5700), (k) => {
      const e = ease(k)
      S.dock = k > 0.55
      S.boat = lerp(b0, b1, e)
      S.paddle = Math.sin(k * PI) * way
    })
    S.on = 'ground'
    hero.setMood('glad')
    S.where = to
    await roll([HOME[to]], 2.6)
    busyNow = false
    follow = null
    glide(600)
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
      await roll([...[...WALK].reverse(), FOOT], 3.4)
      grow(1, 0)
      await roll([shipDoor()], 3.4)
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
  /** The edges of the screen that a camera or a rounded corner takes. */
  const safe = { t: 0, r: 0, b: 0, l: 0 }
  /** How far below its town's middle a name stands. */
  const BELOW = { 'port-ledger': 2.4, hearthbake: 2.6 }
  /** Over each town that can be gone into: above the clock tower, and above the long tiled roof. */
  const pins = [
    ['hearthbake', 0.1, 2.58, -1.05],
    ['port-ledger', 0.3, 1.3, -1.34],
  ].map(([id, x, y, z], i) => {
    const el = document.createElement('div')
    el.className = 'pin'
    el.innerHTML =
      '<svg viewBox="0 0 40 48" aria-hidden="true"><path d="M20 45C8 30 3 24 3 17a17 17 0 0 1 34 0c0 7-5 13-17 28z" fill="#fbc84a" stroke="#4a2318" stroke-width="3.4" stroke-linejoin="round"/><circle cx="20" cy="17.500" r="6.500" fill="#fff" stroke="#4a2318" stroke-width="3"/></svg>'
    tags.append(el)
    const n = TOWNS.find((t) => t.id === id)
    return { el, at: [n.x + x, y, n.z + z], i }
  })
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
  // One finger moves the map about, two bring it closer, and a tap picks a town or hurries a trip along
  const fingers = new Map()
  let press = null,
    grip = null
  const held = () => {
    const [a, b] = [...fingers.values()]
    return b && { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, d: Math.hypot(a.x - b.x, a.y - b.y) }
  }
  /** Moves what is under (x, y) by dx, dy on the screen, and makes it `by` times as big. */
  const shift = (x, y, dx, dy, by = 1) => {
    if (busyNow || near) return
    const v = all(),
      ppu = clamp(v.ppu * by, least(), Math.max(80, least())),
      put = (at, off, d, k) => at + off / (v.ppu * k) - (off + d) / (ppu * k)
    view = within({ x: put(v.x, x - W / 2, dx, 1), z: put(v.z, y - H / 2, dy, tilt), ppu })
  }
  // A finger on a name moves the map as well. Only where it does is it taken from the name, which else has its click.
  const both = (type, f, o) => {
    for (const el of [cv, tags]) el.addEventListener(type, f, o)
  }
  const take = () => {
    for (const id of fingers.keys()) if (!cv.hasPointerCapture?.(id)) cv.setPointerCapture?.(id)
  }
  both('pointerdown', (e) => {
    if (e.button) return
    fingers.set(e.pointerId, { x: e.clientX, y: e.clientY })
    const name = e.target !== cv
    press = fingers.size === 1 ? { x: e.clientX, y: e.clientY, name } : null
    grip = held()
    if (grip || !name) take()
    if (!name) e.preventDefault()
  })
  both('pointermove', (e) => {
    const p = fingers.get(e.pointerId)
    if (!p) return
    const [dx, dy] = [e.clientX - p.x, e.clientY - p.y]
    if (press && Math.hypot(e.clientX - press.x, e.clientY - press.y) < 9) return
    if (press) take()
    press = null
    Object.assign(p, { x: e.clientX, y: e.clientY })
    if (grip) {
      const g = held()
      shift(grip.x, grip.y, g.x - grip.x, g.y - grip.y, g.d / Math.max(1, grip.d))
      grip = g
    } else shift(e.clientX, e.clientY, dx, dy)
  })
  const release = (e) => {
    const was = fingers.has(e.pointerId) && press
    fingers.delete(e.pointerId)
    grip = held()
    press = null
    if (e.type === 'pointerup' && was && !was.name) tap(e)
  }
  both('pointerup', release)
  both('pointercancel', release)
  both(
    'wheel',
    (e) => {
      e.preventDefault()
      shift(e.clientX, e.clientY, 0, 0, Math.exp(-e.deltaY * 0.0015))
    },
    { passive: false },
  )
  function tap(e) {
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
  }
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
    const [bx, bz, ba] = boatAt(S.boat),
      // it lies still while AST-3R gets on or off
      bob = calm ? 0 : Math.sin(t * 1.8) * 0.02 * S.sway
    S.sway = lerp(S.sway, busyNow && (S.on === 'ground' || S.dock) ? 0 : 1, 1 - Math.exp(-dt * 4))
    boat.position.set(bx, BOAT.y + bob, bz)
    boat.rotation.y = ba
    S.paddleA = (S.paddleA || 0) - dt * rush * (S.paddle || 0) * 7
    for (const w of wheels) w.rotation.x = S.paddleA
    puffs.forEach((p, i) => {
      const on = S.on === 'boat' || Math.abs(S.paddle) > 0.05
      S.puff = lerp(S.puff || 0, on ? 1 : 0, dt * 1.2)
      const a = (t * 0.7 + i / 4) % 1
      p.position.set(
        bx - Math.sin(ba) * a * 0.9 * (S.astern ? -1 : 1), // left behind
        1.35 + a * 1.1,
        bz - Math.cos(ba) * a * 0.9 * (S.astern ? -1 : 1),
      )
      p.scale.setScalar(Math.max(0.001, S.puff * (a < 0.15 ? a / 0.15 : 1 - a) * (0.7 + a)))
    })
    const y = S.ship
    ship.position.set(
      PORT.x + (y > 0 ? y * 1.6 : 0),
      0.07 + y * 13 + (y > 0 && !calm ? Math.sin(t * 2) * 0.05 * y : 0),
      PORT.z - y * 2,
    )
    ship.rotation.set(0, PORT.turn, y * 0.12)
    shipShade.position.set(PORT.x + y * 1.6, 0.1, PORT.z - y * 2)
    shipShade.scale.setScalar(1.9 * (1 - 0.45 * Math.min(1, y * 2)))
    ship.step(t, dt, {})
    if (S.on === 'boat') {
      ;[S.hx, S.hz] = aboard(S.boat, 0, BOAT.seat)
      S.hy = 0.06 + PIER + bob
      S.want = S.astern ? ba + PI : ba // it looks where they are going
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
    hero.scale.setScalar(lerp(ship.crew * 0.5, 0.72, S.big))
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
    const taken = pins.map(({ el, at, i }) => {
      const p = onScreen(...at),
        hop = calm ? 0 : Math.abs(Math.sin(t * 2.6 + i)) * 7
      el.style.transform = `translate(${p.x.toFixed(1)}px,${(p.y - hop).toFixed(1)}px) translate(-50%,-100%)`
      return [p.x - 17, p.y - 47, p.x + 17, p.y]
    })
    // A name stands under its town. One whose town is off the window waits at that edge, with an arrow, clear of the others: the
    // nearest first.
    const names = TOWNS.map((n) => {
      const p = onScreen(n.x, 0, n.z + (BELOW[n.id] ?? 1.9)),
        town = onScreen(n.x, 0, n.z),
        out = [town.x - W, -town.x, town.y - H, -town.y],
        most = Math.max(...out),
        way = most > 0 ? ['east', 'west', 'south', 'north'][out.indexOf(most)] : '',
        el = tag[n.id]
      if (el.way !== way) {
        if (el.way) el.classList.remove(el.way)
        if (way) el.classList.add(way)
        el.way = way
        el.hw = undefined // the arrow takes room
      }
      const hw = (el.hw ??= el.offsetWidth / 2) + 8,
        hh = (el.hh ??= el.offsetHeight) + 5,
        x = clamp(p.x, hw + safe.l, W - hw - safe.r),
        y = clamp(p.y, 66 + safe.t, H - hh - 6 - safe.b)
      return { el, hw, hh, x, y, off: Math.hypot(p.x - x, p.y - y) }
    }).sort((a, b) => a.off - b.off)
    for (const n of names) {
      const hits = (y) =>
        taken.find((r) => n.x - n.hw < r[2] && r[0] < n.x + n.hw && y < r[3] && r[1] < y + n.hh)
      if (n.off) {
        // up or down to the nearest free place
        let [up, down] = [n.y, n.y]
        for (let r; (r = hits(up));) up = r[1] - n.hh - 0.5
        for (let r; (r = hits(down));) down = r[3] + 0.5
        n.y =
          up >= 66 + safe.t && (n.y - up <= down - n.y || down > H - n.hh - 6 - safe.b) ? up : down
      }
      taken.push([n.x - n.hw, n.y, n.x + n.hw, n.y + n.hh])
      n.el.style.transform = `translate(${n.x.toFixed(1)}px,${n.y.toFixed(1)}px) translate(-50%,0)`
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
    const s = getComputedStyle(tags)
    for (const [k, v] of [
      ['t', s.paddingTop],
      ['r', s.paddingRight],
      ['b', s.paddingBottom],
      ['l', s.paddingLeft],
    ])
      safe[k] = parseFloat(v) || 0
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
