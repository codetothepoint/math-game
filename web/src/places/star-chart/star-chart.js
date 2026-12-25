import * as THREE from 'three'
import { Kit, disc, hex, makeRender } from '../../drawing/kit.js'
import { watchContext } from '../../drawing/scope.js'
import { makeShip } from '../../drawing/ship.js'
// Space: the opening, the menu's sky and the star map are one place. The camera only moves about in it.
export const WORLDS = [
  // what each world is about is read from the curriculum; hue is its own colour
  { n: 1, line: 'Counting, tens and ones, shapes', hue: '#ef7c5a', size: 0.86 },
  { n: 2, line: 'Rulers, clocks and coins', hue: '#f2a13c', size: 0.9 },
  { n: 3, line: 'Equal groups, area and graphs', hue: '#e8c23c', size: 0.94 },
  {
    n: 4,
    line: 'Fractions, angles and big numbers',
    hue: '#6fc56a',
    size: 1.2,
    name: 'River Valley',
    built: true,
  },
  { n: 5, line: 'Volume, decimals and finding a spot on a grid', hue: '#3fb58c', size: 0.95 },
  { n: 6, line: 'Ratios, percents and numbers below zero', hue: '#3db3b9', size: 1.0 },
  { n: 7, line: 'Circles, scale drawings and chance', hue: '#4aa3dd', size: 0.92 },
  { n: 8, line: 'Slopes, right triangles and scatter plots', hue: '#5d86e6', size: 1.02 },
  { n: 9, line: 'Equations, parabolas and functions', hue: '#7d74e8', size: 0.96 },
  { n: 10, line: 'Proofs, circles and solid shapes', hue: '#a26be0', size: 1.04 },
  { n: 11, line: 'Waves, logarithms and complex numbers', hue: '#d05fc4', size: 0.98 },
  { n: 12, line: 'Limits, vectors and spirals', hue: '#e65f92', size: 1.08 },
]
const mixHex = (a, b, t) =>
  '#' +
  [1, 3, 5]
    .map((i) =>
      Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t)
        .toString(16)
        .padStart(2, '0'),
    )
    .join('')

export function makeStarChart(
  host,
  { calm = false, start = 'menu', at = 4, onPick, onReady, onLost } = {},
) {
  const ended = new AbortController()
  const PI = Math.PI,
    clamp = (v, a, b) => Math.max(a, Math.min(b, v)),
    lerp = (a, b, t) => a + (b - a) * t,
    ease = (t) => t * t * (3 - 2 * t),
    CHALK = '#e6ecdf',
    SLATE = '#223247'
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
  gl.setClearColor(0x131a34)
  const scene = new THREE.Scene(),
    R = makeRender()
  R.shade.value.set(0.62, 0.64, 0.86)
  let W = 1,
    H = 1,
    dpr = Math.min(2, devicePixelRatio || 1),
    dead = false
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 200),
    TILT = 0.26,
    V = { x: 0, y: 0, ppu: 60, ox: 0, oy: 0 }

  /* the sky itself: flat bands of night and small sharp stars, drawn behind everything */
  const skyU = {
    res: { value: new THREE.Vector2() },
    off: { value: new THREE.Vector2() },
    t: { value: 0 },
    px: { value: 1 },
    warp: { value: 0 },
  }
  {
    const g = new THREE.BufferGeometry()
    g.setAttribute(
      'position',
      new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3),
    )
    const m = new THREE.Mesh(
      g,
      new THREE.ShaderMaterial({
        depthTest: false,
        depthWrite: false,
        uniforms: skyU,
        vertexShader: 'void main(){gl_Position=vec4(position.xy,1.,1.);}',
        fragmentShader: `
    uniform vec2 res,off;uniform float t,px,warp;
    float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
    float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+vec2(1.,1.)),f.x),f.y);}
    vec3 stars(vec2 p,float cell,float size,float k){vec2 q=p/cell,i=floor(q),f=fract(q)-.5;float r=h(i);if(r>k)return vec3(0.);vec2 o=(vec2(h(i+7.1),h(i+3.7))-.5)*.7;vec2 d=(f-o)*cell;d.y/=1.+warp*9.;float s=size*(.55+.9*h(i+1.3));float tw=.72+.28*sin(t*(1.+2.*h(i+5.))+r*60.);
      float a=smoothstep(s+.6,s-.6,length(d));if(h(i+9.)>.86){vec2 e=abs(d);float w=s*2.6;a=max(a,smoothstep(.6,-.4,e.x*e.y*1.1/s+(e.x+e.y)-w));}
      vec3 c=mix(vec3(1.,.95,.8),mix(vec3(.72,.88,1.),vec3(1.,.78,.6),step(.5,h(i+2.2))),.55);return c*a*tw;}
    void main(){vec2 p=gl_FragCoord.xy/px;float s=min(res.x,res.y);vec2 q=(p+off*.12)/420.;float v=n(q*1.3)*.62+n(q*2.9+7.)*.38;float w=fwidth(v)+.001;
      vec3 c=vec3(.075,.10,.205);c=mix(c,vec3(.098,.13,.262),smoothstep(.42-w,.42+w,v));c=mix(c,vec3(.135,.165,.33),smoothstep(.60-w,.60+w,v));c=mix(c,vec3(.185,.19,.39),smoothstep(.74-w,.74+w,v));
      c+=stars(p+off*.16,46.,.85,.42)*.75;c+=stars(p+off*.3+31.,92.,1.35,.42);c+=stars(p+off*.5+77.,190.,2.1,.45);gl_FragColor=vec4(min(c,1.),1.);}`,
      }),
    )
    m.frustumCulled = false
    m.renderOrder = -10
    scene.add(m)
  }

  /* one ball with a picture wrapped round it, lit like everything else, and a dark or chalk line round it */
  const ballGeo = (() => {
    const n = 40,
      m = 22,
      p = [],
      nn = [],
      uv = [],
      ix = []
    for (let j = 0; j <= m; j++)
      for (let i = 0; i <= n; i++) {
        const a = (j / m) * PI,
          b = (i / n) * 2 * PI,
          s = Math.sin(a),
          q = [s * Math.sin(b), Math.cos(a), s * Math.cos(b)]
        p.push(...q)
        nn.push(...q)
        uv.push(i / n, 1 - j / m)
      }
    for (let j = 0; j < m; j++)
      for (let i = 0; i < n; i++) {
        const a = j * (n + 1) + i,
          b = a + n + 1
        ix.push(a, b, a + 1, b, b + 1, a + 1)
      }
    const g = new THREE.BufferGeometry(),
      F = (k, v, z) => g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(v), z))
    F('position', p, 3)
    F('normal', nn, 3)
    F('uv', uv, 2)
    g.setIndex(ix)
    return g
  })()
  const sunV = R.sun
  const ballMat = (tex) =>
    new THREE.ShaderMaterial({
      uniforms: {
        map: { value: tex },
        sun: sunV,
        sh: { value: new THREE.Vector3(0.6, 0.6, 0.82) },
      },
      vertexShader:
        'varying vec3 n;varying vec2 u;void main(){u=uv;n=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:
        'uniform sampler2D map;uniform vec3 sun,sh;varying vec3 n;varying vec2 u;void main(){float d=dot(normalize(n),sun),w=fwidth(d);float l=smoothstep(-.02-w,-.02+w,d);vec3 c=texture2D(map,u).rgb;c*=mix(sh,vec3(1.),l);c+=c*.10*smoothstep(.78-w,.78+w,d);gl_FragColor=vec4(c,1.);}',
    })
  const rimMat = (c) =>
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      uniforms: {
        c: { value: new THREE.Vector3(...hex(c).map((v) => v / 255)) },
        g: { value: 0.035 },
      },
      vertexShader:
        'uniform float g;void main(){vec4 p=modelViewMatrix*vec4(position,1.);vec3 n=normalize(normalMatrix*normal);p.xy+=n.xy*g;gl_Position=projectionMatrix*p;}',
      fragmentShader: 'uniform vec3 c;void main(){gl_FragColor=vec4(c,1.);}',
    })
  const glowMat = (c, k) =>
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.CustomBlending,
      blendSrc: THREE.OneFactor,
      blendDst: THREE.OneMinusSrcAlphaFactor,
      uniforms: { c: { value: new THREE.Vector3(...hex(c).map((v) => v / 255)) }, k: { value: k } },
      vertexShader:
        'varying vec2 v;void main(){v=uv*2.-1.;vec4 p=modelViewMatrix*vec4(0.,0.,0.,1.);p.xy+=v*length(modelMatrix[0].xyz)*position.z;p.z-=1.6*length(modelMatrix[0].xyz);gl_Position=projectionMatrix*p;}',
      fragmentShader:
        'uniform vec3 c;uniform float k;varying vec2 v;void main(){float r=length(v);float a=0.;a+=.10*step(r,.98);a+=.13*step(r,.86);gl_FragColor=vec4(c*a*k*1.5,a*.5);}',
    })
  const plane = (s) => {
    const g = new THREE.PlaneGeometry(1, 1),
      p = g.attributes.position
    for (let i = 0; i < p.count; i++) p.setZ(i, s)
    return g
  }

  /* pictures for the balls */
  function paintBall(w) {
    const X = w.built ? 1024 : 512,
      Y = X / 2,
      c0 = document.createElement('canvas')
    c0.width = X
    c0.height = Y
    const c = c0.getContext('2d'),
      q = (
        (s) => () =>
          (s = (s * 16807) % 2147483647) / 2147483647
      )(w.n * 911 + 5)
    c.scale(X / 1024, X / 1024)
    c.lineCap = c.lineJoin = 'round'
    const wave = (y, a, f, p = 0) => {
      c.beginPath()
      for (let x = -10; x <= 1034; x += 8)
        c.lineTo(
          x,
          y +
            Math.sin((x / 1024) * 2 * PI * f + p) * a +
            Math.sin((x / 1024) * 2 * PI * f * 2 + p * 2) * a * 0.35,
        )
    }
    if (w.built) {
      c.fillStyle = '#8fd07a'
      c.fillRect(0, 0, 1024, 512)
      const blob = (x, y, rx, ry, col, ink) => {
        for (const d of [-1024, 0, 1024]) {
          c.beginPath()
          for (let i = 0; i <= 26; i++) {
            const a = (i / 26) * 2 * PI,
              r = 1 + 0.16 * Math.sin(a * 3 + x) + 0.09 * Math.sin(a * 5 + y)
            c.lineTo(x + d + Math.cos(a) * rx * r, y + Math.sin(a) * ry * r)
          }
          c.closePath()
          c.fillStyle = col
          c.fill()
          if (ink) {
            c.strokeStyle = ink
            c.lineWidth = 7
            c.stroke()
          }
        }
      }
      for (let i = 0; i < 9; i++)
        blob(
          q() * 1024,
          110 + q() * 290,
          60 + q() * 60,
          26 + q() * 26,
          i % 2 ? '#a9dc8c' : '#74bd68',
        )
      blob(120, 330, 130, 62, '#4fb3e0', '#2d6f97')
      blob(640, 130, 120, 44, '#4fb3e0', '#2d6f97')
      blob(890, 395, 110, 36, '#4fb3e0', '#2d6f97')
      for (const [x, y, s] of [
        [330, 190, 1],
        [395, 215, 0.9],
        [760, 300, 1.1],
        [830, 270, 0.9],
        [500, 370, 1],
        [200, 200, 0.8],
      ]) {
        c.save()
        c.translate(x, y)
        c.rotate(-0.12)
        c.scale(s, s)
        c.fillStyle = '#f3cf6b'
        c.strokeStyle = '#a5742f'
        c.lineWidth = 5
        c.beginPath()
        c.roundRect(-42, -24, 84, 48, 8)
        c.fill()
        c.stroke()
        c.lineWidth = 4
        c.strokeStyle = '#d9a63f'
        for (let i = -2; i < 3; i++) {
          c.beginPath()
          c.moveTo(i * 16, -19)
          c.lineTo(i * 16, 19)
          c.stroke()
        }
        c.restore()
      }
      for (const [lw, col] of [
        [46, '#2d6f97'],
        [32, '#62c0ea'],
      ]) {
        c.strokeStyle = col
        c.lineWidth = lw
        wave(256, 38, 2, 0.6)
        c.stroke()
      }
      c.strokeStyle = '#c9eefb'
      c.lineWidth = 5
      c.setLineDash([26, 70])
      wave(256, 38, 2, 0.6)
      c.stroke()
      c.setLineDash([])
      c.fillStyle = '#f4fbff'
      c.strokeStyle = '#8fb9cc'
      c.lineWidth = 7
      for (const [y0, s] of [
        [0, 1],
        [512, -1],
      ]) {
        wave(y0 + s * 36, 9, 5)
        c.lineTo(1034, y0 - s * 20)
        c.lineTo(-10, y0 - s * 20)
        c.closePath()
        c.fill()
        c.stroke()
      }
    } else {
      const base = mixHex(SLATE, w.hue, 0.42)
      c.fillStyle = base
      c.fillRect(0, 0, 1024, 512)
      c.fillStyle = mixHex(SLATE, w.hue, 0.55)
      for (let i = 0; i < 6; i++) {
        c.beginPath()
        c.ellipse(q() * 1024, 90 + q() * 330, 70 + q() * 70, 22 + q() * 26, q() - 0.5, 0, 7)
        c.fill()
      }
      // a plan in chalk: lines round and up and down, some still dashed
      c.strokeStyle = CHALK
      c.globalAlpha = 0.5
      c.lineWidth = 4
      for (const y of [128, 256, 384]) {
        c.setLineDash(y === 256 ? [] : [18, 18])
        c.beginPath()
        c.moveTo(0, y)
        c.lineTo(1024, y)
        c.stroke()
      }
      c.setLineDash([18, 18])
      for (let x = 0; x < 1024; x += 128) {
        c.beginPath()
        c.moveTo(x, 60)
        c.lineTo(x, 452)
        c.stroke()
      }
      c.setLineDash([])
      c.globalAlpha = 0.8
      c.lineWidth = 5
      const D = {
        1: () => {
          for (let i = 0; i < 5; i++)
            for (let j = 0; j <= i; j++) {
              c.strokeRect(-70 + i * 30, 40 - j * 28, 24, 22)
            }
        },
        2: () => {
          c.strokeRect(-90, -18, 180, 36)
          for (let i = 1; i < 12; i++) {
            c.beginPath()
            c.moveTo(-90 + i * 15, -18)
            c.lineTo(-90 + i * 15, i % 3 ? -6 : 6)
            c.stroke()
          }
        },
        3: () => {
          for (let i = 0; i < 5; i++)
            for (let j = 0; j < 3; j++) {
              c.beginPath()
              c.arc(-60 + i * 30, -30 + j * 30, 9, 0, 7)
              c.stroke()
            }
        },
        5: () => {
          for (let i = 0; i <= 5; i++) {
            c.beginPath()
            c.moveTo(-60 + i * 24, -60)
            c.lineTo(-60 + i * 24, 60)
            c.moveTo(-60, -60 + i * 24)
            c.lineTo(60, -60 + i * 24)
            c.stroke()
          }
          c.beginPath()
          c.arc(12, -12, 8, 0, 7)
          c.fillStyle = CHALK
          c.fill()
        },
        6: () => {
          c.beginPath()
          c.arc(0, 0, 56, 0, 7)
          c.moveTo(0, 0)
          c.lineTo(0, -56)
          c.moveTo(0, 0)
          c.lineTo(50, 24)
          c.stroke()
        },
        7: () => {
          for (const r of [60, 38, 16]) {
            c.beginPath()
            c.arc(0, 0, r, 0, 7)
            c.stroke()
          }
          c.beginPath()
          c.moveTo(-60, 0)
          c.lineTo(60, 0)
          c.stroke()
        },
        8: () => {
          c.strokeRect(-20, 0, 54, 54)
          c.strokeRect(-60, -40, 40, 40)
          c.beginPath()
          c.moveTo(-20, 0)
          c.lineTo(34, 0)
          c.lineTo(-20, -40)
          c.closePath()
          c.stroke()
        },
        9: () => {
          c.beginPath()
          for (let x = -60; x <= 60; x += 6) c.lineTo(x, (x * x) / 36 - 50)
          c.stroke()
          c.beginPath()
          c.moveTo(-76, 50)
          c.lineTo(76, 50)
          c.moveTo(0, 60)
          c.lineTo(0, -64)
          c.stroke()
        },
        10: () => {
          c.beginPath()
          c.arc(0, 0, 56, 0, 7)
          c.stroke()
          c.beginPath()
          for (const a of [0.3, 2.4, 4.4]) c.lineTo(Math.cos(a) * 56, Math.sin(a) * 56)
          c.closePath()
          c.stroke()
        },
        11: () => {
          c.beginPath()
          for (let x = -110; x <= 110; x += 5) c.lineTo(x, Math.sin(x / 18) * 36)
          c.stroke()
        },
        12: () => {
          c.beginPath()
          for (let a = 0; a < 17; a += 0.2)
            c.lineTo(Math.cos(a) * (3 + a * 3.6), Math.sin(a) * (3 + a * 3.6))
          c.stroke()
        },
      }[w.n]
      for (const [x, y, s] of [
        [150, 190, 1],
        [410, 320, 1.05],
        [660, 190, 1],
        [900, 320, 1.05],
      ]) {
        c.save()
        c.translate(x, y)
        c.scale(s * 0.9, s * 0.9)
        D()
        c.restore()
      }
    }
    const t = new THREE.CanvasTexture(c0)
    t.colorSpace = THREE.NoColorSpace
    t.minFilter = THREE.LinearMipmapLinearFilter
    t.generateMipmaps = true
    t.anisotropy = 4
    return t
  }

  /* what stands on each world: big simple things from its own mathematics */
  function dress(k, w) {
    const P = (c, m = {}) =>
      w.built
        ? { c, ink: '#13212c', ...m, w: (m.w ?? 1) * 0.55, edge: m.edge ? 0.35 : m.edge }
        : {
            c: mixHex(SLATE, w.hue, 0.62),
            tc: mixHex(SLATE, w.hue, 0.8),
            ink: CHALK,
            edgeInk: CHALK,
            w: 0.62,
            edge: 0.5,
            ...m,
          }
    const on = (lat, lon, s, f) => {
        k.push()
          .ry(lon)
          .rx(PI / 2 - lat)
          .move(0, 0.985, 0)
          .size(s)
        f()
        k.pop()
      },
      cube = (x, y, z, s = 0.2, o = {}) => k.box(x, y, z, s, s, s, P('#fff', o))
    const D = {
      1: () => {
        on(0.75, 0.3, 1, () => {
          ;[1, 2, 3, 4].forEach((n, i) => {
            for (let j = 0; j < n; j++) cube(-0.32 + i * 0.21, j * 0.17, 0, 0.17)
          })
        })
        on(0.2, 2.6, 1, () => {
          for (let j = 0; j < 5; j++) cube(0, j * 0.17, 0, 0.17)
        })
        on(0.1, 4.5, 1, () => {
          k.cyl(0, 0, 0, 0.2, 0.02, 0.4, 12, P('#fff'))
        })
      },
      2: () => {
        on(0.8, 0.4, 1, () => {
          k.box(0, 0, 0, 0.34, 0.62, 0.3, P('#fff'))
          k.push().move(0, 0.44, 0.17)
          k.slab(disc(0.22, 20), -0.03, 0.04, P('#fff'))
          k.seg([0, 0, 0.05], [0, 0.15, 0.05], CHALK, 0.8)
          k.seg([0, 0, 0.05], [0.1, -0.04, 0.05], CHALK, 0.8)
          k.pop()
        })
        on(0.2, 2.5, 1, () => {
          for (let i = 0; i < 4; i++) k.cyl(0, i * 0.07, 0, 0.2, 0.2, 0.07, 16, P('#fff'))
        })
        on(0.1, 4.4, 1, () => k.box(0, 0, 0, 0.16, 0.75, 0.05, P('#fff')))
      },
      3: () => {
        on(0.75, 0.3, 1, () => {
          for (let i = 0; i < 4; i++)
            for (let j = 0; j < 3; j++)
              k.push()
                .move(-0.36 + i * 0.24, 0, -0.24 + j * 0.24)
                .cyl(0, 0, 0, 0.09, 0.01, 0.24, 8, P('#fff'))
                .pop()
        })
        on(0.1, 2.6, 1, () => {
          ;[0.2, 0.45, 0.32].forEach((h, i) =>
            k.box(-0.22 + i * 0.2, 0, 0, 0.16, h, 0.16, P('#fff')),
          )
        })
        on(0.2, 4.6, 1, () => {
          for (let i = 0; i < 2; i++)
            for (let j = 0; j < 3; j++) cube(-0.1 + i * 0.2, 0, -0.2 + j * 0.2, 0.16)
        })
      },
      5: () => {
        on(0.8, 0.3, 1, () => {
          for (let i = 0; i < 3; i++)
            for (let j = 0; j < 3; j++)
              for (let l = 0; l < 3; l++)
                if (i + j + l < 5 && !(j === 2 && l === 2))
                  cube(-0.18 + i * 0.18, j * 0.18, -0.18 + l * 0.18, 0.18)
        })
        on(0.1, 2.6, 1, () => {
          for (let i = 0; i < 4; i++) cube(0, i * 0.18, 0, 0.18)
          cube(0.18, 0, 0, 0.18)
        })
        on(0.15, 4.5, 0.9, () => k.box(0, 0, 0, 0.5, 0.3, 0.3, P('#fff')))
      },
      6: () => {
        on(0.85, 0.3, 1, () => {
          k.box(0, 0, 0, 0.3, 0.06, 0.2, P('#fff'))
          k.box(0, 0.06, 0, 0.06, 0.5, 0.06, P('#fff'))
          k.push().move(0, 0.54, 0).rz(0.2)
          k.box(0, 0, 0, 0.8, 0.05, 0.06, P('#fff'))
          k.pop()
          for (const [x, y, r] of [
            [-0.38, 0.22, 0.15],
            [0.38, 0.4, 0.1],
          ]) {
            k.lathe(
              x,
              y,
              0,
              [
                [0.02, 0],
                [r, 0.05],
                [r + 0.02, 0.1],
              ],
              12,
              P('#fff'),
            )
            k.ball(x, y + 0.15, 0, r * 0.75, P('#fff', { n: 10, m: 6 }))
          }
        })
        on(0.1, 2.6, 1, () =>
          k.cyl(0, 0, 0, 0.34, 0.01, 0.42, 4, P('#fff', { round: false, turn: PI / 4 })),
        )
        on(0.1, 4.4, 1, () => {
          for (let i = 0; i < 4; i++)
            k.box(-0.27 + i * 0.18, 0, 0, 0.15, 0.12 + i * 0.12, 0.15, P('#fff'))
        })
      },
      7: () => {
        on(0.8, 0.4, 1, () => {
          k.push().move(0, 0.46, 0)
          k.slab(disc(0.4, 24), -0.05, 0.05, P('#fff'))
          k.slab(disc(0.26, 20), 0.05, 0.09, P('#fff'))
          k.slab(disc(0.1, 14), 0.09, 0.13, P('#fff'))
          k.pop()
          k.box(0, 0, 0, 0.12, 0.1, 0.12, P('#fff'))
        })
        on(0.1, 2.6, 1, () => {
          k.push().ry(0.5)
          k.box(0, 0, 0, 0.32, 0.32, 0.32, P('#fff'))
          for (const [x, y] of [
            [-0.08, 0.24],
            [0, 0.16],
            [0.08, 0.08],
          ])
            k.push().move(x, y, 0.165).face(disc(0.03, 8), 0, CHALK).pop()
          k.pop()
        })
        on(0.1, 4.5, 1, () => {
          k.cyl(0, 0, 0, 0.2, 0.2, 0.35, 16, P('#fff'))
        })
      },
      8: () => {
        on(0.8, 0.3, 1, () => {
          k.slab(
            [
              [-0.4, 0],
              [0.42, 0],
              [0.42, 0.6],
            ],
            -0.14,
            0.14,
            P('#fff'),
          )
        })
        on(0.1, 2.6, 1, () => {
          k.box(-0.12, 0, 0, 0.22, 0.22, 0.22, P('#fff'))
          k.box(0.14, 0, 0, 0.3, 0.3, 0.3, P('#fff'))
        })
        on(0.1, 4.5, 1, () =>
          k.lathe(
            0,
            0,
            0,
            [
              [0.2, 0],
              [0.12, 0.2],
              [0.2, 0.45],
            ],
            16,
            P('#fff'),
          ),
        )
      },
      9: () => {
        on(0.85, 0.2, 1, () => {
          const p = []
          for (let i = 0; i <= 14; i++) {
            const x = -1 + i / 7
            p.push([x * 0.55, 0.62 * (1 - x * x), 0])
          }
          k.tube(p, 0.045, 7, P('#fff', { edge: 0 }))
          for (const x of [-0.3, 0, 0.3])
            k.rod([x, 0, 0], [x, 0.62 * (1 - (x / 0.55) ** 2), 0], 0.02, 5, P('#fff', { edge: 0 }))
          k.box(0, 0.0, 0, 1.05, 0.04, 0.16, P('#fff'))
        })
        on(0.1, 2.7, 1, () => {
          for (let i = 0; i < 5; i++)
            k.box(-0.3 + i * 0.15, 0, 0, 0.12, 0.05 * 2 ** i * 0.5, 0.12, P('#fff'))
        })
        on(0.1, 4.5, 1, () => k.cyl(0, 0, 0, 0.02, 0.26, 0.4, 16, P('#fff')))
      },
      10: () => {
        on(0.85, 0.2, 1, () => {
          k.cyl(-0.3, 0, 0.05, 0.2, 0.01, 0.5, 16, P('#fff'))
          k.ball(0.08, 0.2, 0.18, 0.2, P('#fff', { n: 16, m: 9 }))
          k.cyl(0.36, 0, -0.08, 0.17, 0.17, 0.42, 16, P('#fff'))
        })
        on(0.1, 2.6, 1, () => {
          k.push().move(0, 0.28, 0)
          k.lathe(
            0,
            -0.28,
            0,
            [
              [0.01, 0],
              [0.28, 0.28],
              [0.01, 0.56],
            ],
            4,
            P('#fff', { smooth: 0 }),
          )
          k.pop()
        })
        on(0.1, 4.5, 1, () => k.cyl(0, 0, 0, 0.26, 0.26, 0.3, 6, P('#fff', { round: false })))
      },
      11: () => {
        for (let i = 0; i < 40; i++) {
          const a = (i / 40) * 2 * PI,
            b = ((i + 1) / 40) * 2 * PI,
            g = (a) => {
              const y = 0.2 * Math.sin(a * 6),
                r = 1.13
              return [Math.sin(a) * r, y, Math.cos(a) * r]
            }
          k.rod(g(a), g(b), 0.035, 6, P('#fff', { edge: 0 }))
        }
        on(1.2, 0.2, 1, () => {
          for (let i = 0; i < 5; i++)
            k.box(
              -0.28 + i * 0.14,
              0,
              0,
              0.11,
              0.12 + 0.3 * Math.abs(Math.sin(i * 0.8 + 0.6)),
              0.11,
              P('#fff'),
            )
        })
      },
      12: () => {
        on(0.95, 0.3, 1, () => {
          let r = 0.05,
            a = 0
          for (let i = 0; i < 17; i++) {
            const x = Math.cos(a) * r * 1.1,
              z = Math.sin(a) * r * 1.1,
              s = 0.05 + i * 0.0105
            k.push()
              .move(x, i * 0.012, z)
              .ry(-a)
            k.box(0, 0, 0, s, s * 1.1, s, P('#fff', { w: 0.5 }))
            k.pop()
            a += 0.72
            r += 0.026
          }
        })
        on(0, 2.5, 1, () => {
          for (let i = 0; i < 5; i++)
            k.box(
              -0.3 + 0.6 * (1 - 0.5 ** i),
              0,
              0,
              0.3 * 0.5 ** i,
              0.5 * 0.5 ** (i * 0.6),
              0.16,
              P('#fff'),
            )
        })
        on(0.1, 4.5, 1, () => {
          k.rod([0, 0, 0], [0, 0.4, 0], 0.03, 6, P('#fff', { edge: 0 }))
          k.cyl(0, 0.4, 0, 0.09, 0.01, 0.16, 8, P('#fff'))
        })
      },
      4: () => {
        const house = (s, c, r) => {
            k.push().size(s)
            k.box(0, 0, 0, 0.26, 0.2, 0.2, P(c, { edge: 0.5 }))
            k.push()
              .move(0, 0.2, 0)
              .ry(PI / 2)
            k.slab(
              [
                [-0.14, 0],
                [0.14, 0],
                [0, 0.15],
              ],
              -0.16,
              0.16,
              P(r, { edge: 0.5 }),
            )
            k.pop()
            k.face(
              [
                [-0.03, 0],
                [0.03, 0],
                [0.03, 0.1],
                [-0.03, 0.1],
              ],
              0.103,
              '#4a2114',
            )
            k.pop()
          },
          tree = (x, z, s = 1) =>
            k
              .push()
              .move(x, 0, z)
              .size(s)
              .cyl(0, 0, 0, 0.025, 0.025, 0.08, 6, P('#a5642f', { w: 0.4 }))
              .ball(0, 0.16, 0, 0.1, P('#4f9f57', { n: 9, m: 6 }))
              .pop()
        on(1.32, 0.1, 1.15, () => {
          k.box(0.0, 0, -0.06, 0.17, 0.5, 0.17, P('#fdf0d0', { edge: 0.5 }))
          k.cyl(0, 0.5, -0.06, 0.16, 0.01, 0.18, 4, P('#d0644a', { round: false, turn: PI / 4 }))
          k.push()
            .move(0, 0.38, 0.03)
            .slab(disc(0.06, 14), 0, 0.012, P('#fffdf6', { w: 0.4 }))
            .pop()
          k.push().move(-0.28, 0, 0.02).ry(0.4)
          house(1, '#fff6dd', '#e0564a')
          k.pop()
          k.push().move(0.27, 0, 0.03).ry(-0.3)
          house(1.05, '#fff6dd', '#4fb0a6')
          k.pop()
          tree(-0.12, 0.2)
          tree(0.14, 0.22, 0.8)
          tree(0.42, -0.12)
        })
        on(0.28, 1.35, 1, () => {
          k.cyl(0, 0, 0, 0.1, 0.07, 0.46, 12, P('#fffdf6', { side: ['#fffdf6'] }))
          k.cyl(0, 0.18, 0, 0.092, 0.085, 0.1, 12, P('#e0564a'))
          k.cyl(0, 0.46, 0, 0.075, 0.075, 0.1, 10, P('#fbc84a'))
          k.cyl(0, 0.56, 0, 0.1, 0.01, 0.1, 10, P('#e0564a'))
          tree(0.2, 0.05)
          tree(-0.18, -0.1, 0.8)
        })
        on(0.1, 5.35, 1, () => {
          house(1.1, '#e8c9a0', '#a5642f')
          k.cyl(0.16, 0, -0.04, 0.045, 0.04, 0.42, 9, P('#d0644a'))
          tree(-0.26, 0.05)
          tree(-0.2, -0.2, 0.9)
        })
        on(-0.25, 3.1, 1, () => {
          for (const [x, z] of [
            [0, 0],
            [0.2, 0.08],
            [-0.18, 0.1],
            [0.05, 0.24],
          ])
            tree(x, z)
        })
        on(0.75, 3.4, 1, () => {
          house(1, '#fff6dd', '#fbc84a')
          tree(0.25, 0)
        })
        on(0.35, 4.3, 1, () => {
          tree(0, 0, 1.2)
          tree(0.18, 0.1)
          tree(-0.16, 0.14, 0.9)
        })
      },
    }
    D[w.n]()
  }

  const spots = WORLDS.map((w, i) => {
    const g = new THREE.Group(),
      spin = new THREE.Group(),
      ink = w.built ? '#0c1424' : CHALK
    scene.add(g)
    g.add(spin)
    const tex = paintBall(w),
      b = new THREE.Mesh(ballGeo, ballMat(tex)),
      rim = new THREE.Mesh(ballGeo, rimMat(ink))
    if (!w.built) rim.material.uniforms.g.value = 0.022
    spin.add(b, rim)
    const k = new Kit()
    dress(k, w)
    spin.add(R.build(k, { cast: false, receive: false }))
    let halo = null,
      puffs = null
    if (w.built) {
      halo = new THREE.Mesh(plane(1.62), glowMat('#54c6e6', 1))
      halo.frustumCulled = false
      g.add(halo)
      puffs = new THREE.Group()
      g.add(puffs)
      for (let j = 0; j < 5; j++) {
        const c = new Kit(),
          a = j * 1.31
        c.push()
          .ry(a)
          .rx(PI / 2 - [0.35, -0.25, 0.62, 0.05, -0.45][j])
          .move(0, 1.24, 0)
        for (const [x, z, r] of [
          [0, 0, 0.13],
          [0.14, 0.02, 0.1],
          [-0.14, 0.03, 0.09],
        ])
          c.ball(x, 0, z, r, { c: '#ffffff', ink: '#6f86a8', n: 10, m: 6, sy: 0.6, w: 0.55 })
        c.pop()
        puffs.add(R.build(c, { cast: false, receive: false }))
      }
    }
    g.scale.setScalar(w.size)
    spin.rotation.set(0.12, i * 1.1 + (w.built ? -0.2 - 3.3 : 0), 0)
    return { w, i, g, spin, halo, puffs, rim, vel: 0, hop: 0 }
  })
  spots[3].spin.rotation.y = -0.25

  /* the route from world to world: small chalk dots */
  let trail = null
  const NIGHT_ROAD = '#9fb2d6'
  function place() {
    const wide = W > H * 1.35
    L.wide = wide
    L.ppu = wide ? clamp(H / 5.2, 58, 120) : clamp(Math.min(W / 5.3, H / 8.6), 58, 112)
    const zig = [-0.95, 0.8, -0.55, 1, -1, 0.55, -0.85, 0.95, -0.6, 0.85, -1, 0.35]
    const S = wide ? 2.7 : W > 620 ? 1.98 : 2.22,
      A = wide ? Math.max(0.12, H / 2 / L.ppu - 1.75) : Math.min(2.7, W / 2 / L.ppu - 1.32)
    spots.forEach((s, i) => {
      const u = (i - 3) * S,
        v = zig[i] * A
      s.g.position.set(wide ? u : v, wide ? v : u, 0)
    })
    L.min = wide ? spots[0].g.position.x : spots[0].g.position.y
    L.max = wide ? spots[11].g.position.x : spots[11].g.position.y
    if (trail) {
      scene.remove(trail)
      free(trail)
    }
    const k = new Kit(),
      pt = (t) => {
        const i = Math.floor(t),
          f = t - i,
          q = (j) => spots[clamp(j, 0, 11)].g.position,
          a = q(i - 1),
          b = q(i),
          c = q(i + 1),
          d = q(i + 2),
          C = (p0, p1, p2, p3) =>
            0.5 *
            (2 * p1 +
              (p2 - p0) * f +
              (2 * p0 - 5 * p1 + 4 * p2 - p3) * f * f +
              (3 * p1 - p0 - 3 * p2 + p3) * f * f * f)
        return [C(a.x, b.x, c.x, d.x), C(a.y, b.y, c.y, d.y)]
      }
    let acc = 0,
      last = pt(0)
    for (let t = 0; t < 11; t += 0.01) {
      const p = pt(t)
      acc += Math.hypot(p[0] - last[0], p[1] - last[1])
      last = p
      if (acc > 0.24) {
        acc = 0
        if (
          spots.some(
            (s) => Math.hypot(s.g.position.x - p[0], s.g.position.y - p[1]) < s.w.size * 1.2,
          )
        )
          continue
        k.push().move(p[0], p[1], -1.6).face(disc(0.045, 8), 0, NIGHT_ROAD).pop()
      }
    }
    trail = R.build(k, { cast: false, receive: false })
    scene.add(trail)
  }
  const L = { wide: false, ppu: 70, min: 0, max: 0 }

  /* the ship and its crew */
  const ship = makeShip(R)
  scene.add(ship)
  const hero = ship.hero
  ship.scale.setScalar(1)
  hero.setLamp(1)
  ship.set(0.6, 0, 0)
  const MENU = { x: 0, y: -46 }
  const sh = { x: MENU.x, y: MENU.y, s: 1, tx: 0, ty: 0, ts: 1, yaw: 0.34, vx: 0, vy: 0 }

  /* the camera: each view says where it looks and how close; moves glide between them */
  let view = 'menu',
    near = null,
    scroll = 0,
    vel = 0,
    move = null,
    t = 0,
    drag = null,
    lost = false
  const menuShot = () => {
    const wide = W > H * 1.35,
      p = wide
        ? clamp(H / 6.6, 44, 120)
        : clamp(Math.min(W / 4.9, H / (W > H * 0.8 ? 9.9 : 8.6)), 56, 140)
    return {
      x: MENU.x,
      y: MENU.y + 1.25,
      ppu: p,
      ox: wide ? -W * 0.22 : 0,
      oy: wide ? 0 : H * 0.085,
    }
  }
  const mapShot = () =>
    L.wide
      ? { x: scroll, y: 0.05, ppu: L.ppu, ox: 0, oy: 0 }
      : { x: 0, y: scroll, ppu: L.ppu, ox: 0, oy: 0 }
  const nearShot = (s) => {
    const p = s.g.position,
      wide = W > H * 1.35
    return {
      x: p.x,
      y: p.y + 0.12,
      ppu: clamp(Math.min(W / 3.3, H / (wide ? 3.4 : 4.6)), 70, 210) / Math.sqrt(s.w.size),
      ox: wide ? -W * 0.17 : 0,
      oy: wide ? 0 : H * 0.1,
    }
  }
  const shot = () => (view === 'menu' ? menuShot() : near ? nearShot(near) : mapShot())
  function look(s) {
    V.x = s.x
    V.y = s.y
    V.ppu = s.ppu
    V.ox = s.ox
    V.oy = s.oy
    const w = W / s.ppu / 2,
      h = H / s.ppu / 2,
      ox = s.ox / s.ppu,
      oy = s.oy / s.ppu
    cam.left = -w - ox
    cam.right = w - ox
    cam.top = h - oy
    cam.bottom = -h - oy
    cam.updateProjectionMatrix()
    cam.position.set(s.x, s.y + Math.sin(TILT) * 80, Math.cos(TILT) * 80)
    cam.lookAt(s.x, s.y, 0)
    cam.updateMatrixWorld()
  }
  const go = (ms, from = { ...V }) => {
    if (calm) ms = 1
    return new Promise((ok) => {
      move?.ok()
      move = { from, t: 0, ms, ok }
    })
  }
  const v3 = new THREE.Vector3(),
    onScreen = (x, y, z) => {
      v3.set(x, y, z).project(cam)
      return { x: ((v3.x + 1) / 2) * W, y: ((1 - v3.y) / 2) * H }
    }

  function shipHome() {
    if (view === 'menu') return { x: MENU.x, y: MENU.y, s: 1 }
    const s = near || spots[at - 1],
      p = s.g.position,
      r = s.w.size
    if (near)
      return {
        x: p.x + r * (W > H * 1.35 ? 1.32 : 1.02),
        y: p.y + r * (W > H * 1.35 ? 0.75 : 1.12),
        s: 0.26,
      }
    const side = L.wide ? 0 : p.x > 0 ? -1 : 1
    return L.wide
      ? { x: p.x - r * 1.12, y: p.y + r * 0.72, s: 0.33 }
      : { x: p.x + side * r * 1.42, y: p.y + r * 0.42, s: 0.36 }
  }

  /* names: small buttons under each world, so a thumb, a keyboard or a reader can use them */
  const tags = document.createElement('div')
  tags.className = 'tags'
  host.append(tags)
  const tagEls = spots.map((s) => {
    const b = document.createElement('button')
    b.type = 'button'
    b.className = 'tag' + (s.w.built ? ' built' : '')
    b.textContent = 'World ' + s.w.n
    b.setAttribute(
      'aria-label',
      'World ' +
        s.w.n +
        (s.w.name ? ', ' + s.w.name : '') +
        ', grade ' +
        s.w.n +
        (s.w.built ? '' : ', not built yet'),
    )
    b.onclick = () => pick(s)
    b.onfocus = () => {
      if (view === 'stars' && !near && b.matches(':focus-visible')) aim(s)
    }
    tags.append(b)
    return b
  })
  const aim = (s) => {
    const p = s.g.position
    vel = 0
    goal = L.wide ? p.x : p.y
  }
  let goal = null

  function pick(s) {
    if (view !== 'stars' || near === s || fly || (carry && move)) return
    near = s
    s.hop = 1
    vel = 0
    goal = null
    go(620)
    onPick?.(s.w, s)
  }
  function unpick() {
    if (!near) return false
    const p = near.g.position
    scroll = clamp(L.wide ? p.x : p.y, L.min, L.max)
    near = null
    go(520)
    onPick?.(null)
    return true
  }

  /* a finger on the map scrolls it; on a near world it turns the world */
  const pts = new Map()
  cv.addEventListener('pointerdown', (e) => {
    if (view !== 'stars' || (move && move.lock)) return
    try {
      cv.setPointerCapture(e.pointerId)
    } catch {
      // a finger that has already gone
    }
    pts.set(e.pointerId, 1)
    if (pts.size > 1) {
      drag = null
      return
    }
    drag = {
      x: e.clientX,
      y: e.clientY,
      sx: e.clientX,
      sy: e.clientY,
      far: false,
      t: performance.now(),
      was: Math.abs(vel) > 40,
    }
    vel = 0
    goal = null
    e.preventDefault()
  })
  cv.addEventListener('pointermove', (e) => {
    if (!drag) return
    const dx = e.clientX - drag.x,
      dy = e.clientY - drag.y,
      now = performance.now()
    if (!drag.far && Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) < 9) return
    drag.far = true
    const dt = Math.max(4, now - drag.t)
    drag.x = e.clientX
    drag.y = e.clientY
    drag.t = now
    if (near) {
      near.spin.rotation.y += dx * 0.0085
      near.spin.rotation.x = clamp(near.spin.rotation.x + dy * 0.006, -0.7, 0.9)
      near.vel = (dx / dt) * 8.5
    } else {
      const d = L.wide ? -dx : dy,
        over = (scroll < L.min && d < 0) || (scroll > L.max && d > 0) ? 0.35 : 1
      scroll += (d / L.ppu) * over
      vel = lerp(vel, (d / dt) * 1000, 0.5)
    }
  })
  const lift = (e) => {
    pts.delete(e.pointerId)
    if (!drag) return
    const d = drag
    drag = null
    if (fly || (carry && move)) return
    if (d.far) {
      if (performance.now() - d.t > 90) vel = 0
      return
    }
    if (e.type !== 'pointerup' || d.was) return
    let best = null,
      bd = 1e9
    for (const s of spots) {
      const p = s.g.position,
        q = onScreen(p.x, p.y, 0),
        r = Math.hypot(q.x - e.clientX, q.y - e.clientY)
      if (r < Math.max(34, s.w.size * V.ppu * 1.12) && r < bd) {
        bd = r
        best = s
      }
    }
    if (near) {
      if (best === near) {
        near.hop = 1
        if (near.w.built) onPick?.(near.w, near, true)
      } else unpick()
      return
    }
    if (best) pick(best)
  }
  cv.addEventListener('pointerup', lift)
  cv.addEventListener('pointercancel', lift)
  cv.addEventListener(
    'wheel',
    (e) => {
      if (view !== 'stars' || near) return
      e.preventDefault()
      scroll = clamp(scroll + ((L.wide ? 1 : -1) * (e.deltaY || e.deltaX)) / L.ppu, L.min, L.max)
    },
    { passive: false },
  )
  cv.addEventListener('webglcontextlost', () => {
    lost = true
  })
  watchContext(
    cv,
    ended.signal,
    () => onLost?.(),
    () => {
      lost = false
    },
  )

  /* frames */
  let prev = 0,
    slow = 0,
    haste = 1,
    fly = null,
    carry = null
  const step = (dt) => {
    t += dt
    if (view === 'stars' && !near && !drag) {
      if (goal != null) {
        scroll = lerp(scroll, goal, 1 - Math.exp(-dt * 7))
        if (Math.abs(goal - scroll) < 0.01) goal = null
      } else {
        scroll += (vel / L.ppu) * dt
        vel *= Math.exp(-dt * 2.6)
        const c = clamp(scroll, L.min, L.max)
        if (c !== scroll) {
          vel *= Math.exp(-dt * 12)
          scroll = lerp(scroll, c, 1 - Math.exp(-dt * 9))
        }
      }
    }
    const far = shot()
    if (move) {
      move.t += dt * 1000
      const k = ease(clamp(move.t / move.ms, 0, 1)),
        f = move.from
      look({
        x: lerp(f.x, far.x, k),
        y: lerp(f.y, far.y, k),
        ppu: Math.exp(lerp(Math.log(f.ppu), Math.log(far.ppu), k)),
        ox: lerp(f.ox, far.ox, k),
        oy: lerp(f.oy, far.oy, k),
      })
      if (move.t >= move.ms) {
        const m = move
        move = null
        m.ok()
      }
    } else if (!hold) look(far)
    for (const s of spots) {
      if (!(drag && near === s)) {
        s.spin.rotation.y += dt * ((calm ? 0 : s.w.built ? 0.16 : 0.1) + s.vel)
        s.vel *= Math.exp(-dt * 2.2)
        if (near !== s) s.spin.rotation.x = lerp(s.spin.rotation.x, 0.12, 1 - Math.exp(-dt * 3))
      }
      if (s.puffs) s.puffs.rotation.y -= calm ? 0 : dt * 0.07
      s.hop = Math.max(0, s.hop - dt * 1.9)
      const j = 1 + (calm ? 0 : 0.09 * Math.sin((1 - s.hop) * PI * 3) * s.hop)
      s.g.scale.setScalar(s.w.size * j)
      if (s.halo) s.halo.material.uniforms.k.value = 1 + (calm ? 0 : 0.16 * Math.sin(t * 1.7))
    }
    const h = shipHome()
    if (!fly && carry && move) {
      const k = ease(clamp(move.t / move.ms, 0, 1)),
        c = carry,
        ox = sh.x,
        oy = sh.y
      sh.x = lerp(c.x, h.x, k)
      sh.y = lerp(c.y, h.y, k) + (c.lift || 0) * Math.sin(k * PI)
      sh.s = lerp(c.s, h.s, ease(k))
      sh.vx = ((sh.x - ox) / Math.max(dt, 0.001)) * 0.2
      sh.vy = ((sh.y - oy) / Math.max(dt, 0.001)) * 0.2
    } else if (!fly) {
      carry = null
      const k = calm ? 1 : 1 - Math.exp(-dt * (view === 'menu' ? 3 : 4.4)),
        ox = sh.x,
        oy = sh.y
      sh.x = lerp(sh.x, h.x, k)
      sh.y = lerp(sh.y, h.y, k)
      sh.s = lerp(sh.s, h.s, k)
      sh.vx = lerp(sh.vx, (sh.x - ox) / Math.max(dt, 0.001), 0.2)
      sh.vy = lerp(sh.vy, (sh.y - oy) / Math.max(dt, 0.001), 0.2)
    } else fly(dt)
    const bob = calm ? 0 : Math.sin(t * 1.5) * 0.09 * sh.s
    ship.position.set(sh.x, sh.y + bob, sh.z ?? 3)
    ship.scale.setScalar(sh.s)
    const lean = clamp(-sh.vx * 0.05, -0.4, 0.4)
    ship.rotation.set(
      0,
      sh.yaw + (calm ? 0 : Math.sin(t * 0.6) * 0.07),
      lean + (calm ? 0 : Math.sin(t * 1.1) * 0.025),
    )
    ship.want(engine * clamp(0.5 + Math.hypot(sh.vx, sh.vy) * 0.05, 0.35, 1.15))
    hero.setLamp(sh.s < 0.5 ? 0.35 : 1)
    ship.step(t, dt, {})
    skyU.t.value = calm ? 0 : t
    skyU.off.value.set(V.x * 46, V.y * 46)
    const show = view === 'stars' && !near && !fly && !(carry && move)
    tags.classList.toggle('on', show)
    if (show || tags.was) {
      tags.was = show
      spots.forEach((s, i) => {
        const p = s.g.position,
          q = onScreen(p.x, p.y - s.w.size * 1.12, 0)
        const off = q.y < -40 || q.y > H + 60 || q.x < -80 || q.x > W + 80
        const hw = (tagEls[i].hw ??= tagEls[i].offsetWidth / 2) + 8
        if (!off && q.x > 0 && q.x < W) q.x = clamp(q.x, hw, W - hw)
        tagEls[i].style.transform =
          `translate(${q.x.toFixed(1)}px,${q.y.toFixed(1)}px) translate(-50%,0)`
        // One off the screen can still be reached by keyboard or screen reader, and comes into view then (GF-31).
        tagEls[i].classList.toggle('off', off)
      })
    }
  }
  let hold = null,
    engine = 1,
    first = true,
    paused = false
  function frame(n) {
    if (dead) return
    requestAnimationFrame(frame)
    if (document.hidden || lost || (paused && !first)) {
      prev = 0
      return
    }
    if (prev && n - prev < 12.5) return
    const dt = prev ? Math.min(0.3, (n - prev) / 1000) : 0.016
    if (prev && !move) {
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
    hold?.(dt)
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
    skyU.res.value.set(W, H)
    skyU.px.value = dpr
    const f = L.max > L.min ? (scroll - L.min) / (L.max - L.min) : null
    place()
    if (f != null) scroll = lerp(L.min, L.max, clamp(f, 0, 1))
    if (!move && !hold) look(shot())
  }
  addEventListener('resize', size)
  const free = (o) =>
    o.traverse((q) => {
      if (q.isMesh) {
        if (q.geometry !== ballGeo) q.geometry.dispose()
        if (q.material !== R.shell && q.material !== R.lines) q.material.dispose()
      }
    })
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
    gl.dispose()
    gl.forceContextLoss()
    cv.remove()
    tags.remove()
  }

  view = start === 'stars' ? 'stars' : 'menu'
  size()
  if (view === 'stars') {
    const p = spots[at - 1].g.position
    scroll = L.wide ? p.x : p.y
    const h = shipHome()
    Object.assign(sh, { x: h.x, y: h.y, s: h.s })
  }
  look(shot())
  requestAnimationFrame(frame)

  return {
    hero,
    ship,
    worlds: spots,
    pick: (n) => pick(spots[n - 1]),
    unpick,
    get near() {
      return near
    },
    get view() {
      return view
    },
    dispose,
    V,
    pause(v) {
      paused = v
    },
    // the opening's camera: right up against the tail light, then out to the menu
    // the lamp sits still at the middle of the screen, a little above centre; returns where, in pixels
    closeUp() {
      engine = 0
      hero.setMood('calm')
      hold = () => {
        hero.updateWorldMatrix(true, true)
        v3.set(0, 1.14, -0.32).applyMatrix4(hero.matrixWorld)
        look({
          x: v3.x,
          y: v3.y - v3.z * Math.tan(TILT),
          ppu: menuShot().ppu * 3.3,
          ox: 0,
          oy: H * 0.08,
        })
      }
      step(0.001)
      hold()
      return { x: W / 2, y: H * 0.42 }
    },
    async pullOut(ms) {
      hold = null
      engine = 1
      await go(ms)
    },
    async toMenu() {
      fly = hold = null
      sh.z = undefined
      near = null
      view = 'menu'
      onPick?.(null)
      carry = { x: sh.x, y: sh.y, s: sh.s }
      await go(calm ? 1 : 1150)
    },
    async toStars() {
      fly = hold = null
      sh.z = undefined
      view = 'stars'
      carry = { x: sh.x, y: sh.y, s: sh.s, lift: 0.6 }
      near = null
      const p = spots[at - 1].g.position
      scroll = L.wide ? p.x : p.y
      await go(calm ? 1 : 1500)
    },
    // down to a world: the ship dives at it and it fills the view
    land(n) {
      haste = 1
      const s = spots[n - 1]
      near = s
      const from = { x: sh.x, y: sh.y, s: sh.s }
      let a = 0
      sh.z = 4
      return new Promise((ok) => {
        const ms = calm ? 0.05 : 1.5,
          v0 = { ...V }
        move?.ok()
        move = null
        let done = false
        fly = (dt) => {
          a = Math.min(1, a + (dt / ms) * haste)
          const p = s.g.position,
            k = ease(a)
          sh.x = lerp(from.x, p.x, k) + Math.sin(k * PI) * s.w.size * 0.9
          sh.y = lerp(from.y, p.y + s.w.size * 0.2, k) + Math.sin(k * PI) * 0.7
          sh.s = lerp(from.s, 0.07, ease(clamp(a * 1.25 - 0.25, 0, 1)))
          sh.vx = lerp(9, 0, a)
          s.vel = lerp(s.vel, 0.8, 0.1)
          if (a >= 1 && !done) {
            done = true
            ok()
          }
        }
        hold = () => {
          const k = ease(clamp(a * 1.1 - 0.1, 0, 1))
          look({
            x: lerp(v0.x, s.g.position.x, k),
            y: lerp(v0.y, s.g.position.y, k),
            ppu: v0.ppu * (1 + k * k * 2.4),
            ox: lerp(v0.ox, 0, k),
            oy: lerp(v0.oy, 0, k),
          })
        }
      })
    },
    skip() {
      haste = 4
      if (move) move.t = 1e9
    },
  }
}
