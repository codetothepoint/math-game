import * as THREE from 'three'
import { disc } from '../../drawing/kit.js'
import { C } from '../town/parts.js'
import { LANDING, bank, farBank } from './land.js'
import { WHEEL } from './parts.js'
import { BRIDGE } from './ways.js'
// The great river along the east of Evenwheel, the landing stage with the steamer tied up at it, and the bridge the road out goes over
// (TS-43, TS-55; specs/design/world-04/cogsworth/evenwheel.md §3).
export const WATER = -0.78
export function buildLanding(town) {
  const { out, zone, slim, moor, board, q } = town
  const k = zone(),
    { z, w, x1 } = LANDING,
    x0 = bank(z) - 0.5,
    post = { c: C.woodD, ink: C.woodI, tc: C.woodL }

  /* ---- the stage, level with the way and with the deck ---- */
  k.box((x0 + x1) / 2, -0.42, z, x1 - x0, 0.43, w * 2, {
    c: '#d9a566',
    ink: C.woodI,
    tc: '#e6bd84',
  })
  for (let x = x0 + 0.4; x < x1; x += 0.42)
    k.seg([x, 0.016, z - w], [x, 0.016, z + w], '#a5743f', 0.5)
  for (const s of [-1, 1]) {
    for (const x of [bank(z) + 0.9, x1 - 0.15]) {
      k.cyl(x, -1.2, z + s * (w - 0.15), 0.19, 0.19, 1.9, 9, post)
      out.solids.push({ x, z: z + s * (w - 0.15), r: 0.22 })
    }
    k.lathe(x1 - 0.5, 0, z + s * (w - 0.75), [[0.14, 0], [0.12, 0.3], [0.2, 0.36], [0.17, 0.46], [0.05, 0.5]], 10, { c: WHEEL.brass, ink: WHEEL.brassI }) // prettier-ignore
    out.solids.push({ x: x1 - 0.5, z: z + s * (w - 0.75), r: 0.2 })
  }

  /* ---- the gate says where you are, from both sides ---- */
  const gx = bank(z) - 1.6
  for (const s of [-1, 1]) {
    const v = z + s * 2.35
    slim.box(gx, 0, v, 0.32, 3.4, 0.32, { c: WHEEL.green, ink: WHEEL.greenI })
    k.box(gx, 0, v, 0.56, 0.34, 0.56, { c: C.stone, ink: C.stoneL })
    out.solids.push({ x: gx, z: v, w: 0.28, d: 0.28, a: 0 })
    // on each post a cog stands on its edge
    slim.push().move(gx, 3.74, v).ry(Math.PI / 2) // prettier-ignore
    slim.slab(disc(0.24, 12), -0.05, 0.05, { c: WHEEL.brass, ink: WHEEL.brassI, w: 0.8 })
    for (let i = 0; i < 8; i++) {
      slim.push().rz((i * Math.PI) / 4)
      slim.box(0, 0.2, 0, 0.1, 0.12, 0.1, { c: WHEEL.brass, ink: WHEEL.brassI, w: 0.7 })
      slim.pop()
    }
    slim.face(disc(0.09, 8), 0.055, WHEEL.brassI)
    slim.pop()
  }
  for (const a of [-Math.PI / 2, Math.PI / 2]) {
    k.push().move(gx, 2.92, z).ry(a).move(0, 0, 0.004) // prettier-ignore
    board(k, 0, 0, 0, 4.36, 0.94, 'Evenwheel', { rim: WHEEL.green, ink: WHEEL.greenI, c: WHEEL.cream, t: WHEEL.greenI }) // prettier-ignore
    k.pop()
  }
  moor({ edge: [x1, z], face: Math.PI / 2, lie: 0, stand: [x1 - 1.05, z] })

  bridge(k, out)
  reeds(k, q)
  water(out)
}

/** A bridge of brick with two arches, as level as the road on both sides of it. */
function bridge(k, out) {
  const { x0, x1, z, w } = BRIDGE,
    long = x1 - x0,
    stone = { c: WHEEL.cream, ink: C.stoneL }
  k.floor([[x0, z - w], [x1, z - w], [x1, z + w], [x0, z + w]], 0.004, '#f3dcae') // prettier-ignore
  for (let x = x0 + 0.7; x < x1; x += 0.7)
    k.seg([x, 0.01, z - w], [x, 0.01, z + w], '#cfa873', 0.45)
  for (const s of [-1, 1]) {
    // each side of it, with the arches cut out: strips from the curve up to the road
    const n = 28,
      top = (x) => {
        const u = ((x - x0 - 1) / (long - 2)) * 2,
          v = (u - Math.floor(u)) * 2 - 1
        return u <= 0 || u >= 2 || Math.abs(v) > 0.86
          ? -1.2
          : -1.2 + 0.95 * Math.sqrt(1 - (v / 0.86) ** 2)
      }
    for (let i = 0; i < n; i++) {
      const [a, b] = [x0 + (long * i) / n, x0 + (long * (i + 1)) / n],
        y = [top(a), top(b)]
      k.solid(
        [[a, y[0], z + s * w], [b, y[1], z + s * w], [b, 0.05, z + s * w], [a, 0.05, z + s * w]], // prettier-ignore
        [[0, 1, 2, 3], [3, 2, 1, 0]], // prettier-ignore
        { flat: 1, c: WHEEL.brick },
      )
      if (y[0] > -1.19 || y[1] > -1.19) k.seg([a, y[0], z + s * (w + 0.01)], [b, y[1], z + s * (w + 0.01)], C.brickI, 0.9) // prettier-ignore
    }
    k.box((x0 + x1) / 2, 0, z + s * (w - 0.12), long, 0.62, 0.3, { c: WHEEL.brick, ink: C.brickI })
    k.box((x0 + x1) / 2, 0.62, z + s * (w - 0.12), long + 0.1, 0.14, 0.44, stone)
    for (const x of [x0, (x0 + x1) / 2, x1]) {
      k.box(x, -0.02, z + s * (w - 0.1), 0.62, 0.98, 0.62, stone)
      k.ball(x, 1.14, z + s * (w - 0.1), 0.22, { c: WHEEL.brass, ink: WHEEL.brassI, n: 10, m: 7 })
    }
  }
  out.shades.push({ x: (x0 + x1) / 2, z, w: long / 2, d: 0.1, a: 0, y0: 0, y1: 0.7 })
}

function reeds(k, q) {
  const at = [[-26, 0], [-20, 1], [-11, 0], [-3, 1], [4, 0], [20.5, 0], [24, 1], [29, 0], [36, 1], [40, 0], [-31, 1]] // prettier-ignore
  for (const [z, far] of at)
    for (let i = 0; i < 9; i++) {
      const v = z + (q() - 0.5) * 1.6,
        u = far ? farBank(v) - 0.6 - q() * 0.5 : bank(v) + 0.6 + q() * 0.5,
        h = 0.8 + q() * 0.6
      k.seg([u, WATER, v], [u + 0.08, h - 0.7, v], '#4f8a46', 0.9)
      if (i % 2) k.rod([u + 0.08, h - 0.75, v], [u + 0.09, h - 0.48, v], 0.055, 5, { c: '#9a5a2c', ink: C.woodI, w: 0.5 }) // prettier-ignore
    }
  // a few lilies by the bank
  for (const [z, d] of [
    [-7.5, 1],
    [-8.4, 1.9],
    [21.8, 1.2],
    [22.9, 2],
    [27, 1.1],
  ]) {
    // prettier-ignore
    const u = bank(z) + d
    k.floor(disc(0.34, 10, u, z, 0.3, 5.9), WATER + 0.02, '#6fbb63')
    k.path(disc(0.34, 10, u, z, 0.3, 5.9).map(([a, b]) => [a, WATER + 0.03, b]), C.leafI, 0.6, true) // prettier-ignore
    if (d < 1.5)
      k.ball(u, WATER + 0.12, z, 0.12, { c: '#ffb3c6', ink: '#8a3a4a', n: 7, m: 4, w: 0.6 })
  }
}

/** The water: flat blue with slow, rounded strokes, as in every town on it. */
function water(out) {
  const g = new THREE.PlaneGeometry(60, 304).rotateX(-Math.PI / 2),
    u = { t: { value: 0 } },
    sea = new THREE.Mesh(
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
  sea.position.set(44, WATER, 0)
  sea.name = 'water'
  out.root.add(sea)
  out.moving.push((t) => {
    u.t.value = t
  })
}
