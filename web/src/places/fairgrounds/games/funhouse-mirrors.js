import * as THREE from 'three'
import { isRead, MIRRORS, next } from '../../../town-games/funhouse-mirrors/mirrors.ts'
import { makeAster } from '../../../drawing/aster.js'
import { rrect } from '../../../drawing/kit.js'
import { People } from '../../hearthbake/people.js'
import { SPOTS, YAW } from '../land.js'
import { FAIR } from '../parts.js'
import { spotAt } from './spot.js'
// Three tall mirrors at the front of the mirror tent (specs/games/w04-fairgrounds.md FF-501 to FF-503). Each is a shallow box with an open
// front. What stands before it stands in it a second time, turned round, made taller or shorter or head over heels, flat against its
// back, and cut to its edge: AST-3R with every joint where its own are, and people as they are drawn from the other side.
export const read = (text) => (isRead(text) ? text : null)
const S = SPOTS.mirrors,
  F = spotAt(S),
  OUT = 0.62, // how far before the tent's front the glass is
  STAND = 1.45,
  DEEP = 0.34,
  FLAT = 0.09, // how deep what is in a mirror is, beside how deep it is
  BACK = 0.2, // how far behind the glass the middle of somebody is at most, however far off: before the mirror's back
  FRAME = 0.13,
  REACH = 4.2 // from how far out somebody is seen in one
/** Each: where along the front, how wide and high its glass, how round its corners, how high it hangs. */
const GLASS = [
  { u: -2.15, w: 1.5, h: 2.86, r: 0.6, y: 0.1 },
  { u: 0, w: 1.72, h: 1.34, r: 0.5, y: 0.1 },
  { u: 2.15, w: 1.62, h: 1.98, r: 0.81, y: 0.24 },
]
const COLORS = [
  [FAIR.yellow, FAIR.yellowD, FAIR.yellowI],
  [FAIR.teal, FAIR.tealD, FAIR.tealI],
  [FAIR.red, FAIR.redD, FAIR.redI],
]
const [AX, AZ] = F.w(0, -0.9)
export const at = { x: AX, z: AZ },
  near = 10
export const solids = GLASS.map(({ u, w }) => {
  const [x, z] = F.w(u, OUT - 0.18)
  return { x, z, a: S.a, w: w / 2 + FRAME + 0.03, d: 0.3 }
})
/** Where AST-3R stands before each. */
export const PLACES = GLASS.map(({ u }) => F.w(u, OUT + STAND))
export const boxes = GLASS.map(({ u, w, h, y }) => {
  const [x, z] = F.w(u, OUT - 0.18)
  return { x, z, a: S.a, w: w / 2 + FRAME, d: 0.3, y, h: h + FRAME }
})

export function still(k) {
  k.move(S.x - AX, 0, S.z - AZ).ry(S.a)
  GLASS.forEach(({ u, w, h, r, y }, i) => {
    const [c, dark, ink] = COLORS[i],
      inner = rrect(w, h, r, 7, 0, y + h / 2),
      outer = rrect(w + 2 * FRAME, h + 2 * FRAME, r + FRAME, 7, 0, y + h / 2),
      n = inner.length,
      side = (p, z) => p.map(([a, b]) => [a, b, z])
    k.push().move(u, 0, OUT)
    // the back of the box, seen from behind as well
    k.slab(outer, -DEEP - 0.09, -DEEP - 0.02, { c: dark, ink })
    k.face(inner, -DEEP - 0.012, '#cfeaf4')
    // a gleam across it
    for (const [a, b, lean] of [
      [-0.3, -0.12, 0.34],
      [-0.04, 0.03, 0.34],
    ]) {
      const [lo, hi] = [y + h * 0.16, y + h * 0.86]
      k.face([[a * w - lean * w * 0.5, lo], [b * w - lean * w * 0.5, lo], [b * w + lean * w * 0.5, hi], [a * w + lean * w * 0.5, hi]], -DEEP - 0.006, '#e6f6fb') // prettier-ignore
    }
    // its frame, all the way from the back to the front
    k.solid(
      [...side(inner, 0.05), ...side(outer, 0.05), ...side(inner, -DEEP - 0.02), ...side(outer, -DEEP - 0.02)],
      inner.flatMap((_, j) => {
        const m = (j + 1) % n
        return [
          [j, n + j, n + m, m],
          [m, 2 * n + m, 2 * n + j, j],
          [n + j, 3 * n + j, 3 * n + m, n + m],
        ]
      }),
      { c: (f) => [c, '#8fb4c4', dark][f % 3], ink },
    ) // prettier-ignore
    k.path(side(inner, 0.055), ink, 0.7, true)
    // knobs on it, and a foot at each side
    for (let j = 0; j < 14; j++) {
      const [a, b] = rrect(w + FRAME, h + FRAME, r + FRAME / 2, 7, 0, y + h / 2)[Math.floor(((j + 0.5) * n) / 14)] // prettier-ignore
      k.ball(a, b, 0.06, 0.036, { c: '#fffaf0', ink, n: 6, m: 4, w: 0.45 })
    }
    for (const s of [-1, 1]) k.box(s * w * 0.32, 0, -0.14, 0.2, y + 0.06, 0.62, { c: dark, ink, w: 0.8 }) // prettier-ignore
    k.pop()
  })
}

/** Everything in a drawing, in the order it was put together, without the meshes that a kit's shape is made of. */
const joints = (o, all = []) => {
  all.push(o)
  for (const c of o.children)
    if (!(o.kit && c.isMesh && c.geometry.getAttribute('col'))) joints(c, all)
  return all
}
const CUT = { x: { value: new THREE.Matrix4() }, box: { value: new THREE.Vector4(1, 1, 1, 0.1) } }
/** The same material, drawn only where the glass is. */
function cut(m, uniforms = CUT) {
  const c = m.clone()
  c.defines = { ...m.defines }
  c.uniforms = { ...m.uniforms, glassAt: uniforms.x, glass: uniforms.box }
  // where it is on the glass: across it, and up it from its middle
  const on = 'varying vec4 vGlass;uniform mat4 glassAt;'
  c.vertexShader = m.vertexShader.replace('void main(){', `${on}void main(){`).replace(/}\s*$/, m.defines?.PARTS ? 'vGlass=glassAt*modelMatrix*its()*vec4(position,1.);}' : 'vGlass=glassAt*modelMatrix*vec4(position,1.);}') // prettier-ignore
  c.fragmentShader = m.fragmentShader.replace('void main(){', 'varying vec4 vGlass;uniform vec4 glass;void main(){vec2 qG=abs(vGlass.xy-vec2(0.,glass.z))-glass.xy+glass.w;if(length(max(qG,0.))+min(max(qG.x,qG.y),0.)>glass.w)discard;') // prettier-ignore
  return c
}

export function make({ scene, town, render, add, calm, play, keep, player }) {
  let cur = -1, // the mirror that AST-3R was last sent to, or none yet
    t = 99,
    glint = 9,
    pleased = true,
    hero = null,
    pairs = null,
    folk = [],
    yaw = YAW
  town.moving.push((_, __, all) => {
    folk = all ?? []
  })
  /** The world as a mirror has it: turned round at the glass, and as tall as it makes things. */
  const seenIn = GLASS.map(({ u }, i) => {
    const { tall, over } = MIRRORS[i],
      [x, z] = F.w(u, OUT),
      there = new THREE.Matrix4().makeRotationY(S.a).setPosition(x, 0, z),
      { y, h } = GLASS[i],
      top = y + h * 0.93
    return new THREE.Matrix4()
      .multiply(there)
      .multiply(new THREE.Matrix4().makeTranslation(0, over ? top : y - 0.02, -0.12))
      .multiply(new THREE.Matrix4().makeScale(over ? -1 : 1, over ? -tall : tall, -FLAT))
      .multiply(there.clone().invert())
  })
  /** How far out from the glass it has to come, so that one that stands so far off isn't behind the mirror's back. */
  const out = new THREE.Matrix4(),
    nearer = (me) => {
      const by = Math.max(0, 0.12 + FLAT * (F.own(me.x, me.z)[1] - OUT) - BACK)
      return out.makeTranslation(Math.sin(S.a) * by, 0, Math.cos(S.a) * by)
    }
  const backTo = GLASS.map(({ u }) => {
    const [x, z] = F.w(u, OUT)
    return new THREE.Matrix4().makeRotationY(S.a).setPosition(x, 0, z).invert()
  })

  // ── AST-3R a second time: the same shapes, all in one drawing ──
  const parts = render.parts(),
    holder = new THREE.Group()
  holder.matrixAutoUpdate = false
  const twin = makeAster({
    build(kit) {
      const node = parts.add(kit)
      node.kit = true
      node.body = {}
      return node
    },
  })
  parts.root.add(holder)
  holder.add(twin)
  parts.join().children.forEach((mesh) => {
    const m = (mesh.material = cut(mesh.material))
    // turned round, their faces go the other way about, and three can't tell from where they are kept
    if (m.side === THREE.FrontSide) m.side = THREE.BackSide
    m.vertexShader = m.vertexShader.replace('objectNormal=mat3(I)*objectNormal;', 'objectNormal=transpose(inverse(mat3(I)))*objectNormal;') // prettier-ignore
  })
  scene.add(parts.root)
  /** The first time it is wanted: which joint of its own each joint of the second one goes by. */
  function pair() {
    hero = scene.children.find((o) => o.pose && o.setMood)
    if (!hero) return
    const [own, its] = [joints(hero), joints(twin)]
    pairs = own.length === its.length ? its.map((o, i) => [o, own[i]]) : []
    for (const [o, from] of pairs) {
      if (!o.isMesh) continue
      // its face, and its name on its chest; the glow of its lamp isn't needed
      o.visible = !!from.material.uniforms.map
      o.material = cut(from.material)
      o.userData.paper = o.visible
    }
  }

  // ── people: one at a time in each mirror ──
  const SEEN = 0.0186, // as in ../../hearthbake/figures.js
    [CW, CH, FOOT] = [132, 152, 13]
  const cards = GLASS.map(({ w, h, r, y }, i) => {
    const cv = document.createElement('canvas')
    ;[cv.width, cv.height] = [CW, CH]
    const map = new THREE.CanvasTexture(cv)
    map.colorSpace = THREE.NoColorSpace
    map.premultiplyAlpha = true
    const plain = new THREE.ShaderMaterial({
        side: THREE.DoubleSide,
        uniforms: { map: { value: map } },
        vertexShader:
          'varying vec2 vU;void main(){vU=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
        fragmentShader:
          'uniform sampler2D map;varying vec2 vU;void main(){vec4 t=texture2D(map,vU);if(t.a<.35)discard;gl_FragColor=vec4(t.rgb*vec3(.93,.96,.98),1.);}',
      }),
      card = new THREE.Mesh(new THREE.PlaneGeometry(CW * SEEN, CH * SEEN), cut(plain, { x: { value: backTo[i] }, box: { value: new THREE.Vector4(w / 2, h / 2, y + h / 2, r) } })) // prettier-ignore
    card.visible = false
    card.onBeforeRender = (_, __, camera) => {
      const e = camera.matrixWorld.elements
      yaw = Math.atan2(e[8], e[10])
    }
    scene.add(card)
    return { card, pen: cv.getContext('2d'), map, last: '' }
  })
  const shine = add((k) => {
    k.face([[0, -0.2], [0.035, -0.035], [0.2, 0], [0.035, 0.035], [0, 0.2], [-0.035, 0.035], [-0.2, 0], [-0.035, -0.035]], 0, '#ffffff') // prettier-ignore
  })

  function people(now, me) {
    cards.forEach((c, i) => {
      const { u, w, y, h } = GLASS[i],
        { tall, over } = MIRRORS[i]
      let best = null
      for (const p of folk) {
        if (p === me || p.hero || !p.spec || p.inside || p.fig?.visible === false) continue
        const [a, v] = F.own(p.x, p.z)
        if (v < OUT + 0.3 || v > OUT + REACH || Math.abs(a - u) > w / 2 + 0.6) continue
        if (!best || v < best.v) best = { p, a, v }
      }
      c.card.visible = !!best
      if (!best) return
      const { p, a } = best,
        // from the other side, as the mirror sees them: turned round, and what is right is left
        phi = p.dir - (Math.PI + 2 * S.a - yaw),
        step = p.moving ? ((p.step * 0.92) / (p.spec.size || 1)) % 1 : null,
        key = [p.id, Math.round(phi / 0.7854), step === null ? `i${Math.round(now * 2) % 12}` : Math.round(step * 14)].join() // prettier-ignore
      if (key !== c.last) {
        c.last = key
        c.pen.setTransform(1, 0, 0, 1, 0, 0)
        c.pen.clearRect(0, 0, CW, CH)
        c.pen.setTransform(1, 0, 0, 1, CW / 2, CH - FOOT)
        People.draw(c.pen, p.spec, { phi, step, blink: false, mood: 'calm', wave: false, carry: p.push ? 'push' : null, t: now }) // prettier-ignore
        c.map.needsUpdate = true
      }
      const [x, z] = F.w(a, OUT - DEEP + 0.03 + 0.02 * (1 - best.v / (OUT + REACH))),
        up = (CH / 2 - FOOT) * SEEN * tall
      c.card.position.set(x, over ? y + h * 0.95 - up : y - 0.02 + up, z)
      c.card.rotation.y = S.a
      c.card.scale.set(over ? 1 : -1, over ? -tall : tall, 1)
    })
  }
  /** Which mirror AST-3R is in, if it is before one. */
  function mine(me) {
    const [a, v] = F.own(me.x, me.z)
    if (v < OUT + 0.3 || v > OUT + REACH) return -1
    return GLASS.findIndex(({ u, w }) => Math.abs(a - u) < Math.min(1.075, w / 2 + 0.55))
  }
  return {
    boxes: () => boxes.map((b) => ({ ...b, y: at.y + b.y })),
    show() {},
    /** It goes to look in the next one. */
    get beside() {
      return PLACES[next(cur)]
    },
    touch(me) {
      const to = next(cur),
        [x, z] = PLACES[to]
      if (Math.hypot(me.x - x, me.z - z) > 1) return '' // it could not get there
      cur = to
      keep('1')
      me.face = S.a + Math.PI
      t = 0
      pleased = false
      play(['boing', 'pop', 'wobble'][cur])
      player('puzzled', 1.3)
      return MIRRORS[cur].said
    },
    // a glint goes over one of them
    stir() {
      glint = 0
      play('shine')
    },
    /** A mirror shows whoever stands before it, in Explore too: there is AST-3R itself. */
    step(now, dt, me, there) {
      t += dt
      glint += dt
      if (!pairs) pair()
      if (!pleased && t > 1.3) {
        pleased = true
        player('glad', 2.2)
        play('star')
      }
      people(now, me)
      const i = hero && pairs.length ? mine(there) : -1
      parts.root.visible = i >= 0
      if (i >= 0) {
        hero.updateMatrixWorld()
        for (const [o, from] of pairs) {
          if (o === twin) continue
          o.position.copy(from.position)
          o.quaternion.copy(from.quaternion)
          o.scale.copy(from.scale)
          if (o.isMesh) o.visible = o.userData.paper && from.visible
          else o.visible = from.visible
        }
        twin.position.copy(hero.position)
        twin.quaternion.copy(hero.quaternion)
        holder.matrix.copy(seenIn[i]).premultiply(nearer(there))
        holder.matrixWorldNeedsUpdate = true
        CUT.x.value.copy(backTo[i])
        const { w, h, r, y } = GLASS[i]
        CUT.box.value.set(w / 2, h / 2, y + h / 2, r)
        parts.sync()
      }
      const g = glint / 0.9,
        { u, w, h, y } = GLASS[1]
      shine.visible = g < 1 && !calm
      if (shine.visible) {
        const [x, z] = F.w(u - w * 0.3 + g * w * 0.6, OUT + 0.08)
        shine.position.set(x, at.y + y + h * (0.3 + 0.45 * g), z)
        shine.rotation.set(0, S.a, g * 3, 'YXZ')
        shine.scale.setScalar(Math.sin(g * Math.PI) * 1.5 || 0.001)
      }
    },
    dispose() {
      parts.dispose()
      for (const { map } of cards) map.dispose()
    },
  }
}
