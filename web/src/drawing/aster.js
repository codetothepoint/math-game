import * as THREE from 'three'
import { Kit, disc, rrect } from './kit.js'
// AST-3R: an explorer on two wheels. Only the way it stands and moves is a dog's: the reaching neck, the ears, the tail, the tilt of the head.
export function makeAster(R) {
  const CREAM = '#fdedc8',
    TEAL = '#45bdb1',
    TEALD = '#268f87',
    NIGHT = '#13212c',
    BRASS = '#fbc23f',
    BRASSD = '#cf8f1f',
    STEEL = '#6d8490',
    PI = Math.PI
  const o = (c, m = {}) => ({ c, ink: NIGHT, ...m, w: (m.w ?? 1) * 0.74 })
  const part = (f, x = 0, y = 0, z = 0, to) => {
    const k = new Kit()
    f(k)
    const g = R.build(k, { cast: false, receive: true })
    g.position.set(x, y, z)
    to?.add(g)
    return g
  }
  const group = (x, y, z, to) => {
    const g = new THREE.Group()
    g.position.set(x, y, z)
    to?.add(g)
    return g
  }
  const canvas = (w, h) => {
    const cv = document.createElement('canvas')
    cv.width = w
    cv.height = h
    const t = new THREE.CanvasTexture(cv)
    t.colorSpace = THREE.NoColorSpace
    t.generateMipmaps = true
    t.minFilter = THREE.LinearMipmapLinearFilter
    t.premultiplyAlpha = true
    t.anisotropy = 4
    return [cv.getContext('2d'), t]
  }
  const paper = (w, h, tex, to, b = 0.01) => {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.ShaderMaterial({
        transparent: true,
        blending: THREE.CustomBlending,
        blendSrc: THREE.OneFactor,
        blendDst: THREE.OneMinusSrcAlphaFactor,
        uniforms: { map: { value: tex }, b: { value: b } },
        vertexShader:
          'uniform float b;varying vec2 vU;void main(){vU=uv;vec4 p=modelViewMatrix*vec4(position,1.);p.z+=b;gl_Position=projectionMatrix*p;}',
        fragmentShader:
          'uniform sampler2D map;varying vec2 vU;void main(){vec4 t=texture2D(map,vU);if(t.a<.02)discard;gl_FragColor=t;}',
      }),
    )
    m.renderOrder = 2
    to.add(m)
    return m
  }
  const names = []
  const name = (to, w, col) => {
    const [u, ut] = canvas(256, 96)
    const go = () => {
      u.clearRect(0, 0, 256, 96)
      u.fillStyle = col
      u.textAlign = 'center'
      u.textBaseline = 'middle'
      u.font = '700 78px Fredoka, "Trebuchet MS", sans-serif'
      u.fillText('AST-3R', 128, 52, 248)
      ut.needsUpdate = true
    }
    go()
    names.push(go)
    return paper(w, w * 0.375, ut, to, 0.006)
  }

  /* the slate: a shape w by h, two chalk eyes and a small mouth */
  function slate(to, w, h, shape, g, z) {
    const S = 560,
      W = Math.round(w * S),
      H = Math.round(h * S),
      [c, tex] = canvas(W, H),
      m = paper(w, h, tex, to, 0.012)
    m.position.set(0, g.at || 0, z)
    let was = ''
    const out = (in_) => {
      c.beginPath()
      if (shape === 'round') c.arc(W / 2, H / 2, W / 2 - in_, 0, 7)
      else if (shape === 'pill') c.roundRect(in_, in_, W - 2 * in_, H - 2 * in_, H / 2 - in_)
      else {
        const r = 26
        c.moveTo(in_ + r, H - in_)
        c.lineTo(W - in_ - r, H - in_)
        c.quadraticCurveTo(W - in_, H - in_, W - in_, H - in_ - r)
        c.ellipse(W / 2, H - in_ - r, W / 2 - in_, H - 2 * in_ - r, 0, 0, -PI, true)
        c.quadraticCurveTo(in_, H - in_, in_ + r, H - in_)
        c.closePath()
      }
    }
    return (mood, blink, lx, ly) => {
      const key = [mood, blink, Math.round(lx * 4), Math.round(ly * 4)].join()
      if (key === was) return
      was = key
      const ck = '#fffdf2'
      c.clearRect(0, 0, W, H)
      c.lineCap = c.lineJoin = 'round'
      out(4)
      c.fillStyle = '#2b4f4b'
      c.fill()
      c.save()
      c.clip()
      c.strokeStyle = 'rgba(255,255,255,.08)'
      c.lineWidth = W * 0.06
      c.beginPath()
      c.moveTo(W * 0.14, H * 0.4)
      c.quadraticCurveTo(W * 0.26, H * 0.13, W * 0.52, H * 0.14)
      c.stroke()
      c.fillStyle = 'rgba(8,24,28,.28)'
      c.beginPath()
      c.moveTo(W * 0.76, 0)
      c.quadraticCurveTo(W * 0.94, H * 0.5, W * 0.7, H)
      c.lineTo(W, H)
      c.lineTo(W, 0)
      c.fill()
      c.restore()
      out(4)
      c.strokeStyle = NIGHT
      c.lineWidth = 8
      c.stroke()
      const e = g.eye * S,
        X = g.gap * S,
        Y = H / 2 - (g.up || 0) * S + ly * 7,
        a = W / 2 - X + lx * 13,
        b = W / 2 + X + lx * 13,
        M = W / 2 + lx * 13,
        my = H / 2 + g.mouth * S + ly * 5,
        k = e / 40,
        st = (v) => {
          c.strokeStyle = ck
          c.lineWidth = v * k
          c.stroke()
        },
        P = (f) => {
          c.beginPath()
          f()
        },
        dot = (x, y, q = 1) => {
          c.beginPath()
          c.ellipse(x, y, e * 0.86 * q, e * 1.08 * q, 0, 0, 7)
          c.fillStyle = ck
          c.fill()
          c.beginPath()
          c.ellipse(x + e * 0.24 + lx * 4, y - e * 0.36 + ly * 3, e * 0.3, e * 0.3, 0, 0, 7)
          c.fillStyle = '#2b4f4b'
          c.fill()
        }
      if (blink && mood !== 'glad')
        for (const x of [a, b])
          P(() => {
            c.moveTo(x - 26 * k, Y + 3 * k)
            c.quadraticCurveTo(x, Y + 18 * k, x + 26 * k, Y + 3 * k)
            st(12)
          })
      else if (mood === 'curious') {
        dot(a, Y, 1.12)
        dot(b, Y, 1.12)
        if (g.brow !== 0)
          for (const x of [a, b])
            P(() => {
              c.moveTo(x - 22 * k, Y - 62 * k)
              c.quadraticCurveTo(x, Y - 75 * k, x + 22 * k, Y - 62 * k)
              st(10)
            })
      } else if (mood === 'puzzled') {
        dot(a, Y, 1.06)
        if (g.brow !== 0)
          P(() => {
            c.moveTo(a - 24 * k, Y - 58 * k)
            c.quadraticCurveTo(a, Y - 76 * k, a + 24 * k, Y - 64 * k)
            st(10)
          })
        P(() => {
          c.moveTo(b - 32 * k, Y + 8 * k)
          c.quadraticCurveTo(b, Y - 10 * k, b + 32 * k, Y + 8 * k)
          st(15)
        })
        P(() => {
          c.moveTo(b - 28 * k, Y - 28 * k)
          c.lineTo(b + 26 * k, Y - 40 * k)
          st(11)
        })
      } else if (mood === 'glad') {
        for (const x of [a, b])
          P(() => {
            c.moveTo(x - 36 * k, Y + 16 * k)
            c.quadraticCurveTo(x, Y - 50 * k, x + 36 * k, Y + 16 * k)
            st(16)
          })
        for (const s of [-1, 1]) {
          c.fillStyle = 'rgba(242,131,111,.95)'
          c.beginPath()
          c.ellipse(M + s * (X + e * 1.05), Y + 44 * k, 17 * k, 11 * k, 0, 0, 7)
          c.fill()
        }
      } else {
        dot(a, Y)
        dot(b, Y)
      }
      if (mood === 'glad') {
        P(() => {
          c.moveTo(M - 28 * k, my - 12 * k)
          c.quadraticCurveTo(M, my - 4 * k, M + 28 * k, my - 12 * k)
          c.quadraticCurveTo(M + 20 * k, my + 22 * k, M, my + 22 * k)
          c.quadraticCurveTo(M - 20 * k, my + 22 * k, M - 28 * k, my - 12 * k)
          c.closePath()
          c.fillStyle = ck
          c.fill()
          st(6)
        })
      } else if (mood === 'curious')
        P(() => {
          c.ellipse(M, my + 2 * k, 8 * k, 9 * k, 0, 0, 7)
          st(8)
        })
      else if (mood === 'puzzled')
        P(() => {
          c.moveTo(M - 24 * k, my + 4 * k)
          c.quadraticCurveTo(M - 13 * k, my - 12 * k, M - 3 * k, my + 2 * k)
          c.quadraticCurveTo(M + 8 * k, my + 14 * k, M + 24 * k, my - 3 * k)
          st(9)
        })
      else
        P(() => {
          c.moveTo(M - 18 * k, my - 4 * k)
          c.quadraticCurveTo(M, my + 12 * k, M + 18 * k, my - 4 * k)
          st(9)
        })
      tex.needsUpdate = true
    }
  }

  const out = group(0, 0, 0),
    root = group(0, 0.03, 0, out),
    s = {
      mood: 'calm',
      walk: 0,
      phase: 0,
      look: 0,
      lookT: 0,
      next: 1.5,
      blink: 2,
      still: 0,
      sit: 0,
      tilt: 0,
      up: 0,
      lean: 0,
    },
    to = (a, b, k) => a + (b - a) * k
  s.lamp = 0.16
  s.dist = 0
  s.spin = 0 // lamp: the tail light, 0 off, about .16 softly lit by day, 1 shining
  const RW = 0.36,
    axle = group(0, RW, 0, root),
    body = group(0, 0, 0, axle)
  const wheel = (d) => {
      const g = group(d * 0.3, 0, 0, axle)
      part(
        (k) => {
          k.push().ry((d * PI) / 2)
          const n = 28,
            ring = (r0, r1, z0, z1, c, sc, w) => {
              const a = disc(r1, n),
                b = disc(r0, n)
              for (let i = 0; i < n; i++) {
                const j = (i + 1) % n
                k.solid(
                  [a[i], a[j], b[j], b[i]].map((q) => [...q, z1]),
                  [[0, 1, 2, 3]],
                  { c, flat: 1 },
                )
                k.solid(
                  [a[i], a[j], b[j], b[i]].map((q) => [...q, z0]),
                  [[3, 2, 1, 0]],
                  { c, flat: 1 },
                )
              }
              const N = 2 * n,
                pts = [
                  ...a.map((q) => [...q, z1]),
                  ...b.map((q) => [...q, z1]),
                  ...a.map((q) => [...q, z0]),
                  ...b.map((q) => [...q, z0]),
                ],
                sf = []
              for (let i = 0; i < n; i++) {
                const j = (i + 1) % n
                sf.push([j, i, N + i, N + j], [n + i, n + j, N + n + j, N + n + i])
              }
              k.solid(pts, sf, { c: sc, flat: 1 })
              const all = [...sf]
              for (let i = 0; i < n; i++) {
                const j = (i + 1) % n
                all.push([i, j, n + j, n + i], [N + j, N + i, N + n + i, N + n + j])
              }
              k.solid(pts, all, o(c, { shell: 1, w }))
            }
          ring(0.255, RW, -0.05, 0.05, TEAL, TEALD, 0.9)
          for (let i = 0; i < 8; i++) {
            k.push().rz((i * PI) / 4 + 0.2)
            k.box(0, 0.05, 0, 0.045, 0.23, 0.04, o(BRASS, { edge: 0, w: 0.7 }))
            k.pop()
          }
          k.slab(disc(0.105, 16), -0.055, 0.075, o(CREAM, { sc: '#e3cb97', edge: 0, w: 0.85 }))
          k.face(disc(0.05, 14), 0.08, TEAL)
          k.pop()
        },
        0,
        0,
        0,
        g,
      )
      return g
    },
    WL = [wheel(-1), wheel(1)]
  part(
    (k) => {
      k.rod([-0.3, 0, 0], [0.3, 0, 0], 0.05, 9, o(STEEL))
      k.soft(
        0,
        0.12,
        -0.03,
        0.2,
        0.2,
        0.3,
        0.85,
        o(CREAM, { n: 28, m: 16, at: (x, y) => (y > 0.12 ? TEAL : CREAM) }),
      )
      k.rod([0, 0.0, -0.24], [0, -0.13, -0.36], 0.03, 8, o(STEEL))
      k.ball(0, -0.17, -0.385, 0.055, o(TEAL, { n: 10, m: 6 }))
      // the tank: one plain colour, held by two teal straps
      k.push()
        .move(0, 0.345, -0.17)
        .rz(PI / 2)
      k.lathe(
        0,
        -0.235,
        0,
        [
          [0.03, 0],
          [0.075, 0.02],
          [0.1, 0.065],
          [0.1, 0.405],
          [0.075, 0.45],
          [0.03, 0.47],
        ],
        16,
        o(CREAM),
      )
      for (const y of [-0.12, 0.12])
        k.lathe(
          0,
          y - 0.024,
          0,
          [
            [0.1, 0],
            [0.11, 0.004],
            [0.11, 0.044],
            [0.1, 0.048],
          ],
          16,
          o(TEAL, { w: 0.6 }),
        )
      k.pop()
    },
    0,
    0,
    0,
    body,
  )
  const tail = group(0, 0.24, -0.31, body)
  part(
    (k) => {
      const q = [
        [0, 0, 0],
        [0, 0.13, -0.09],
        [0, 0.28, -0.1],
        [0, 0.4, -0.05],
      ]
      k.tube(q, 0.028, 8, o(STEEL))
      k.lathe(
        0,
        0.39,
        -0.045,
        [
          [0.03, 0],
          [0.055, 0.02],
          [0.055, 0.05],
          [0.035, 0.06],
        ],
        12,
        o(BRASS, { w: 0.7 }),
      )
    },
    0,
    0,
    0,
    tail,
  )
  // the bulb and its glow
  const lampU = { g: { value: 0.16 } },
    bulb = part((k) => k.ball(0, 0, 0, 0.078, o('#fff3cf', { n: 14, m: 9 })), 0, 0.51, -0.045, tail)
  bulb.body.material = new THREE.ShaderMaterial({
    uniforms: lampU,
    vertexShader:
      'varying vec3 n;void main(){n=normalize(normalMatrix*normal);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:
      'uniform float g;varying vec3 n;void main(){float c=smoothstep(.35,.95,n.z);vec3 off=mix(vec3(.80,.84,.80),vec3(.96,.95,.88),c),on=mix(vec3(1.,.80,.36),vec3(1.,.98,.84),c);gl_FragColor=vec4(mix(off,on,min(1.,g*4.)),1.);}',
  })
  const halo = new THREE.Mesh(
    new THREE.PlaneGeometry(1, 1),
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.CustomBlending,
      blendSrc: THREE.OneFactor,
      blendDst: THREE.OneMinusSrcAlphaFactor,
      uniforms: lampU,
      vertexShader:
        'uniform float g;varying vec2 v;void main(){v=uv*2.-1.;vec4 p=modelViewMatrix*vec4(0.,0.,0.,1.);p.xy+=v*(.17+g*.55);p.z+=.1;gl_Position=projectionMatrix*p;}',
      fragmentShader:
        'uniform float g;varying vec2 v;void main(){float a=pow(max(0.,1.-length(v)),1.7)*min(1.,g*1.15);gl_FragColor=vec4(vec3(1.,.87,.5)*a,a*.55);}',
    }),
  )
  halo.position.copy(bulb.position)
  halo.renderOrder = 4
  halo.frustumCulled = false
  tail.add(halo)
  const neck = group(0, 0.24, 0.16, body)
  part(
    (k) => {
      const q = []
      for (let i = 0; i <= 6; i++) {
        const a = i / 6
        q.push([0, a * 0.44, 0.02 + Math.sin(a * PI * 0.62) * 0.17])
      }
      k.tube(q, 0.052, 10, o(CREAM))
      for (let i = 1; i < 6; i++) {
        const a = q[i]
        k.push()
          .move(...a)
          .rx(0.5 - i * 0.17)
        k.lathe(
          0,
          -0.012,
          0,
          [
            [0.056, 0],
            [0.066, 0.012],
            [0.056, 0.024],
          ],
          12,
          o(BRASS, { w: 0.45 }),
        )
        k.pop()
      }
    },
    0,
    0,
    0,
    neck,
  )
  const head = group(0, 0.48, 0.21, neck)
  part(
    (k) => {
      k.slab(rrect(0.7, 0.4, 0.19, 8), -0.13, 0.1, o(TEAL, { sc: TEALD, edge: 0 }))
      k.slab(rrect(0.72, 0.42, 0.2, 8), 0.07, 0.13, o(BRASS, { sc: BRASSD, edge: 0, w: 0.85 }))
    },
    0,
    0,
    0,
    head,
  )
  const face = slate(
    head,
    0.64,
    0.345,
    'pill',
    { eye: 0.071, gap: 0.155, up: 0.012, mouth: 0.075, brow: 0 },
    0.135,
  )
  {
    const b = name(head, 0.36, '#fffaf0')
    b.position.set(0, 0, -0.134)
    b.rotation.y = PI
    const f = name(body, 0.24, '#23756f')
    f.position.set(0, 0.06, 0.272)
    f.rotation.x = 0.14
  }
  // floppy ears: they hang at rest and lift with a mood
  const ear = (d) => {
      const g = group(d * 0.285, 0.15, -0.02, head)
      part(
        (k) => {
          k.ball(0, 0, 0, 0.05, o(BRASS, { n: 10, m: 6, w: 0.7 }))
          k.slab(
            [
              [-0.045, 0.02],
              [0.045, 0.02],
              [0.095, 0.2],
              [0.088, 0.275],
              [0.045, 0.315],
              [-0.045, 0.315],
              [-0.088, 0.275],
              [-0.095, 0.2],
            ],
            -0.028,
            0.028,
            o(TEALD, { sc: '#1d706a', edge: 0 }),
          )
          k.slab(rrect(0.1, 0.035, 0.015, 2, 0, 0.075), -0.034, 0.034, {
            c: BRASS,
            flat: 1,
            edge: 0,
          })
        },
        0,
        0,
        0,
        g,
      )
      return g
    },
    E = [ear(-1), ear(1)]
  // soot, for whoever pets the wrong rooster: smudges that sink back in as they go
  const smudge = (to, spots) => {
      const g = part(
        (k) => {
          for (const [x, y, z, a, b, c] of spots)
            k.soft(x, y, z, a, b, c, 0.9, { c: '#3c3a46', n: 9, m: 5, flat: 1 })
        },
        0,
        0,
        0,
        to,
      )
      g.visible = false
      return g
    },
    soot = [
      smudge(head, [
        [-0.25, 0.11, 0.12, 0.12, 0.09, 0.035],
        [0.24, -0.12, 0.12, 0.13, 0.07, 0.035],
        [0.12, 0.2, -0.02, 0.14, 0.025, 0.09],
        [-0.34, -0.06, -0.03, 0.03, 0.1, 0.08],
        [0.35, 0.05, 0, 0.025, 0.08, 0.07],
      ]),
      smudge(body, [
        [-0.13, 0.12, 0.21, 0.09, 0.07, 0.05],
        [0.17, 0.02, 0.2, 0.07, 0.06, 0.05],
      ]),
    ]
  const move = (t, p, w, m) => {
    const q = s.sit
    WL.forEach(
      (g, i) =>
        (g.rotation.x =
          (s.dist + s.spin * (i ? -0.3 : 0.3)) / RW +
          (m.glad ? Math.sin(t * 9) * 0.3 * (i ? 1 : -1) : 0) * (1 - w)),
    )
    lampU.g.value = s.lamp
    axle.position.y = RW + m.hop * 0.16 + Math.abs(Math.sin(p * 1.3)) * 0.02 * w
    body.rotation.x =
      0.16 * w +
      Math.sin(p) * 0.03 * w -
      0.26 * q +
      s.lean * 0.3 +
      Math.sin(t * 2.1) * 0.02 * (1 - w)
    root.rotation.y = m.shake * 0.22
    neck.rotation.x = -0.14 * w + 0.12 * q + s.lean * 0.38 - m.glad * 0.1
    tail.rotation.set(-0.12 - 0.25 * w + (m.puz ? -0.6 : 0), 0, m.wag * 0.8)
    head.rotation.set(
      -0.12 - s.lean * 0.38 - 0.02 * w + 0.14 * q,
      s.look * 0.7,
      s.tilt * 1.05 + m.shake * 0.07,
    )
    E.forEach((g, i) => {
      const d = i ? 1 : -1,
        up = m.puz ? (i ? 0 : 1) : s.up
      g.rotation.set(
        -0.1 + Math.sin(p * 2 + i) * 0.1 * w,
        0,
        -d * to(2.3, 0.95, up) + d * (Math.sin(p * 2) * 0.2 * w) + m.flap * d * 0.35,
      )
    })
  }
  // go: how far it rolled since last time, turn: how much it turned; the wheels follow exactly
  function pose(t, dt, { moving = false, speed = 1, mood, go, turn = 0 } = {}) {
    const m = mood || s.mood,
      k = 1 - Math.exp(-dt * 9)
    s.walk = to(s.walk, moving ? 1 : 0, k)
    if (moving) s.phase += dt * speed * 5.6
    s.dist += go ?? (moving ? dt * speed : 0)
    s.spin += turn
    s.still = moving || m !== 'calm' ? 0 : s.still + dt
    s.sit = to(s.sit, s.still > 5 ? 1 : 0, 1 - Math.exp(-dt * 5))
    s.blink -= dt
    const blink = s.blink < 0
    if (s.blink < -0.13) s.blink = 1.8 + Math.random() * 3.6
    if ((s.next -= dt) < 0) {
      s.next = 1.5 + Math.random() * 2.8
      s.lookT = moving || m !== 'calm' ? 0 : [-0.8, -0.4, 0, 0, 0.5, 0.8][(Math.random() * 6) | 0]
    }
    if (moving) s.lookT = 0
    s.look = to(s.look, s.lookT, 1 - Math.exp(-dt * 7))
    const glad = m === 'glad' ? 1 : 0,
      cur = m === 'curious',
      puz = m === 'puzzled'
    s.tilt = to(s.tilt, puz ? 0.44 : 0, k)
    s.up = to(s.up, cur || glad ? 1 : 0, k)
    s.lean = to(s.lean, cur ? 1 : 0, k)
    move(t, s.phase, s.walk, {
      glad,
      puz,
      hop: glad * Math.max(0, Math.sin(t * 9)) * (1 - s.walk),
      shake: glad * Math.sin(t * 18),
      flap: glad * Math.sin(t * 18 + 1),
      wag: glad
        ? Math.sin(t * 19) * 0.75
        : puz
          ? 0
          : Math.sin(t * (s.walk > 0.4 ? 9 : 2.6)) *
            (s.walk > 0.4 ? 0.24 : 0.14) *
            (1 + s.sit * 1.4),
      breath: Math.sin(t * 2.3) * 0.006,
    })
    face(m, blink, s.look * 0.7, cur ? 0.3 : 0)
  }
  out.pose = pose
  /** What AST-3R wears goes on this: the top of it is 0.2 up. */
  out.head = head
  out.state = s
  out.setMood = (m) => {
    s.mood = m
  }
  out.setLamp = (v) => {
    s.lamp = v
  }
  /** How sooty it is, from 0 to 1. */
  out.setSoot = (v) => {
    for (const g of soot) {
      g.visible = v > 0
      g.scale.setScalar(0.86 + 0.14 * v)
    }
  }
  out.sooty = () => soot.some((g) => g.visible)
  out.repaint = () => names.forEach((f) => f())
  pose(0, 0.016)
  return out
}
