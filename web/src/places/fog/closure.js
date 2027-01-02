// A road closed by the fog (specs/towns-and-stalls.md TS-63): a bar across it, and beside it a board that says why, with a lantern for
// every stall it takes. A lit one is a stall done well. On a world's map and at a town's edge it is the same, only bigger there.
import * as THREE from 'three'
import { Kit, rrect } from '../../drawing/kit.js'

const WOOD = { c: '#d39351', ink: '#5e3112' },
  POST = { c: '#a5642f', ink: '#5e3112' },
  IRON = { c: '#3d6a72', ink: '#174b48' },
  WHITE = { c: '#fffaf0', ink: '#5e3112' }
/** The room between two lanterns. */
const APART = 0.78

/** Words on a flat picture, w by h, as big as they fit. */
export function lettering(words, w, h, { color = '#7a2f1c', font = 'Fredoka', dots = 110 } = {}) {
  const cv = document.createElement('canvas')
  cv.width = Math.round(w * dots)
  cv.height = Math.round(h * dots)
  const c = cv.getContext('2d'),
    map = new THREE.CanvasTexture(cv)
  const paint = () => {
    c.clearRect(0, 0, cv.width, cv.height)
    c.fillStyle = color
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    words.forEach((line, i) => {
      const { text, tall = 0.84 / words.length, y = (i + 0.53) / words.length, tint } = line
      let px = cv.height * tall
      c.font = `700 ${px}px ${line.font ?? font}`
      px *= Math.min(1, (cv.width * 0.94) / c.measureText(text).width)
      c.font = `700 ${px}px ${line.font ?? font}`
      if (tint) c.fillStyle = tint
      c.fillText(text, cv.width / 2, cv.height * y)
      c.fillStyle = color
    })
    map.needsUpdate = true
  }
  paint()
  map.colorSpace = THREE.NoColorSpace
  map.premultiplyAlpha = true
  map.anisotropy = 4
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(w, h),
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.CustomBlending,
      blendSrc: THREE.OneFactor,
      blendDst: THREE.OneMinusSrcAlphaFactor,
      uniforms: { map: { value: map } },
      vertexShader:
        'varying vec2 vU;void main(){vU=uv;vec4 p=modelViewMatrix*vec4(position,1.);p.z+=.02;gl_Position=projectionMatrix*p;}',
      fragmentShader:
        'uniform sampler2D map;varying vec2 vU;void main(){gl_FragColor=texture2D(map,vU);}',
    }),
  )
  mesh.paint = paint
  return mesh
}

/** A lantern's light: two flat rings that always face the player. */
function makeGlow() {
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(1, 1),
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { much: { value: 0 } },
      vertexShader:
        'varying vec2 v;void main(){v=uv*2.-1.;vec4 p=modelViewMatrix*vec4(0.,0.,0.,1.);p.xy+=v*.5*length(modelMatrix[0].xyz);p.z+=.3;gl_Position=projectionMatrix*p;}',
      fragmentShader:
        'uniform float much;varying vec2 v;void main(){float r=length(v),a=step(r,.97)*.2+step(r,.66)*.26;gl_FragColor=vec4(1.,.87,.46,a*much);}',
    }),
  )
  mesh.renderOrder = 4
  return mesh
}

/** What hangs from the board, round so that its light is seen from above as well. Its ring is at its own (0, 0, 0). */
function lantern(k, lit, fine) {
  const glass = lit ? { c: '#ffe27a', ink: '#8a5a10' } : { c: '#8d9ca4', ink: IRON.ink }
  k.seg([0, -0.1, 0], [0, 0.02, 0], IRON.ink, 1)
  k.lathe(
    0,
    -0.62,
    0,
    [
      [0.13, 0],
      [0.235, 0.12],
      [0.265, 0.26],
      [0.225, 0.4],
      [0.12, 0.5],
    ],
    12,
    { ...glass, w: 0.9 },
  )
  if (fine) {
    // seen from close by: a little roof, and thin iron all round the glass
    k.cyl(0, -0.17, 0, 0.21, 0.05, 0.13, 10, IRON)
    for (let i = 0; i < 6; i++) {
      const a = ((i + 0.5) / 6) * 2 * Math.PI,
        out = [[0.14, -0.61], [0.242, -0.5], [0.272, -0.36], [0.232, -0.22], [0.15, -0.14]] // prettier-ignore
      k.path(out.map(([r, y]) => [Math.sin(a) * r, y, Math.cos(a) * r]), IRON.ink, 0.55) // prettier-ignore
    }
  } else k.cyl(0, -0.14, 0, 0.13, 0.07, 0.07, 8, IRON)
  k.cyl(0, -0.69, 0, 0.12, 0.14, 0.08, 8, IRON)
}

/**
 * bar: [x, z, to x, to z], from the post it turns on to the one it lies on. board: [x, z, turn]. lanterns: how many. size: how big a
 * unit of its own is. back: how far the board leans back, to be read from above. line: how wide an outline is. fine: it is
 * seen from close by, and from behind. lift(x, z): how high the ground is.
 */
export function makeClosure(
  R,
  {
    bar,
    board,
    lanterns,
    size = 1,
    back = 0,
    line = 0.05,
    fine = false,
    lift = () => 0,
    calm = false,
  },
) {
  const root = new THREE.Group(),
    kit = () => new Kit({ line: line / size }),
    put = (parent, k, o) => {
      const g = R.build(k, o)
      parent.add(g)
      return g
    },
    stand = (x, z, turn = 0) => {
      const g = new THREE.Group()
      g.position.set(x, lift(x, z), z)
      g.rotation.y = turn
      g.scale.setScalar(size)
      root.add(g)
      return g
    }
  // the bar lies over the whole width of the road, and stands up out of the way of every wheel
  const [x, z, ex, ez] = bar,
    across = stand(x, z, -Math.atan2(ez - z, ex - x)),
    far = Math.hypot(ex - x, ez - z) / size,
    posts = kit()
  posts.box(0, 0, 0, 0.24, 0.66, 0.24, WHITE)
  posts.box(-0.26, 0.28, 0, 0.3, 0.34, 0.3, IRON)
  posts.box(far, 0, 0, 0.15, 0.5, 0.15, WHITE)
  put(across, posts)
  const arm = new THREE.Group(),
    stripes = kit(),
    n = Math.max(5, Math.round(far * 5) | 1)
  arm.position.y = 0.58
  for (let i = 0; i < n; i++)
    stripes.rod([(i / n) * far, 0, 0], [((i + 1) / n) * far, 0, 0], 0.08, 7, {
      c: i % 2 ? '#fffdf6' : '#e0564a',
      ink: '#6b1a14',
    })
  across.add(arm)
  put(arm, stripes)

  const wide = Math.max(2.9, lanterns * APART + 0.7),
    foot = stand(...board),
    sign = new THREE.Group(),
    frame = kit(),
    side = wide / 2 - 0.2
  for (const s of [-1, 1]) frame.box(s * side, -0.3, -0.06, 0.16, 2.4, 0.14, POST)
  frame.slab(rrect(wide, 0.8, 0.1, 3, 0, 1.7), 0, 0.1, WOOD)
  frame.face(rrect(wide - 0.18, 0.62, 0.07, 3, 0, 1.7), 0.104, '#fff6e0')
  frame.rod([-side, 1.1, 0.1], [side, 1.1, 0.1], 0.045, 6, IRON)
  sign.rotation.x = -back
  foot.add(sign)
  const words = lettering([{ text: 'Too foggy!' }], 2.7, 0.62),
    behind = fine && lettering([{ text: 'Too foggy!' }], 2.7, 0.62)
  words.position.set(0, 1.7, 0.12)
  sign.add(words)
  if (behind) {
    // where the view turns all the way round, the board says it on its back as well
    frame.push().move(0, 0, -0.12).ry(Math.PI)
    frame.slab(rrect(wide, 0.8, 0.1, 3, 0, 1.7), 0, 0.1, WOOD)
    frame.face(rrect(wide - 0.18, 0.62, 0.07, 3, 0, 1.7), 0.104, '#fff6e0')
    frame.pop()
    behind.position.set(0, 1.7, -0.24)
    behind.rotation.y = Math.PI
    sign.add(behind)
  }
  put(sign, frame)
  const lamps = Array.from({ length: lanterns }, (_, i) => {
    const g = new THREE.Group()
    g.position.set((i - (lanterns - 1) / 2) * APART, 1.08, 0.14)
    g.scale.setScalar(1.45)
    g.rotation.x = back // they hang straight down
    sign.add(g)
    const [off, on] = [false, true].map((lit) => {
        const k = new Kit({ line: line / size / 1.45 })
        lantern(k, lit, fine)
        return put(g, k, { cast: false })
      }),
      glow = makeGlow()
    glow.position.set(0, -0.36, 0.1)
    glow.visible = false
    g.add(glow)
    on.visible = false
    return { g, off, on, glow, much: 0, since: 0 }
  })
  let lit = 0
  return {
    root,
    lanterns,
    /** The middle of the board and its lanterns, for a tap, and how far across it is. */
    middle: [board[0], lift(board[0], board[1]) + 1.2 * size, board[1]],
    across: wide * size,
    get lit() {
      return lit
    },
    /** The board's words again, once their letters are here. */
    paint() {
      words.paint()
      if (behind) behind.paint()
    },
    /** So many of them are lit. Those that weren't flare up, unless it is how they were found. */
    light(many, found = false) {
      lamps.forEach((l, i) => {
        const on = i < many
        if (on && !l.on.visible) l.since = found || calm ? 9 : 0
        l.on.visible = l.glow.visible = on
        l.off.visible = !on
      })
      lit = Math.min(many, lanterns)
    },
    /** The bar: 0 across the road, 1 up. */
    raise(k) {
      arm.rotation.z = k * 1.35
    },
    step(t, dt) {
      lamps.forEach((l, i) => {
        if (!l.on.visible) return
        l.since += dt
        const flare = Math.max(0, 1 - l.since / 0.9),
          breath = calm ? 0 : Math.sin(t * 1.7 + i * 2.1) * 0.03
        l.glow.scale.setScalar(1.05 * (1 + flare * 1.1 + breath))
        l.glow.material.uniforms.much.value = Math.min(1, l.since / 0.15)
        l.g.scale.setScalar(1.45 * (1 + Math.sin(Math.min(1, l.since / 0.5) * Math.PI) * 0.16))
      })
    },
  }
}
