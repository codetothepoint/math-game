import * as THREE from 'three'
import { disc } from '../../drawing/kit.js'
import { C } from '../town/parts.js'
import { BRIDGE, LANDING, bank, farBank } from './land.js'
import { pole } from './canvas.js'
import { flag } from './live.js'
import { FAIR } from './parts.js'
// The great river along the west of Fourfair, the landing stage with the steamer tied up at it, the arch over the way in, and the bridge
// the road to Evenwheel goes over (TS-43, TS-55; specs/design/world-04/fairgrounds/fourfair.md §3).
export const WATER = -0.78

export function buildLanding(town) {
  const { out, zone, moor, q } = town,
    k = zone(),
    { z, w, x0 } = LANDING,
    x1 = bank(z) + 0.5,
    post = { c: C.woodD, ink: C.woodI, tc: C.woodL }

  /* ---- the stage, level with the way and with the deck ---- */
  k.box((x0 + x1) / 2, -0.42, z, x1 - x0, 0.43, w * 2, { c: '#d9a566', ink: C.woodI, tc: '#e6bd84' }) // prettier-ignore
  for (let x = x0 + 0.4; x < x1; x += 0.42)
    k.seg([x, 0.016, z - w], [x, 0.016, z + w], '#a5743f', 0.5)
  for (const s of [-1, 1]) {
    for (const x of [bank(z) - 0.9, x0 + 0.15]) {
      k.cyl(x, -1.2, z + s * (w - 0.15), 0.19, 0.19, 1.9, 9, post)
      out.solids.push({ x, z: z + s * (w - 0.15), r: 0.22 })
    }
    k.lathe(x0 + 0.5, 0, z + s * (w - 0.75), [[0.14, 0], [0.12, 0.3], [0.2, 0.36], [0.17, 0.46], [0.05, 0.5]], 10, { c: FAIR.brass, ink: FAIR.brassI }) // prettier-ignore
    out.solids.push({ x: x0 + 0.5, z: z + s * (w - 0.75), r: 0.2 })
  }
  gate(town, bank(z) + 2.6, z)
  moor({ edge: [x0, z], face: -Math.PI / 2, lie: 0, stand: [x0 + 1.05, z] })

  bridge(k, out)
  reeds(k, q)
  water(out)
}

/** The arch over the way in: two striped poles, a curved board with the town's name on both sides, and a round of canvas over it. */
function gate(town, gx, z) {
  const { zone, out, board } = town,
    k = zone(),
    H = 3.7,
    U = 2.45
  k.push().move(gx, 0, z).ry(Math.PI / 2) // prettier-ignore
  for (const s of [-1, 1]) {
    k.box(s * U, 0, 0, 0.62, 0.36, 0.62, { c: C.stone, ink: C.stoneL })
    pole(k, s * U, 0, H, { r: 0.13, y: 0.36, d: s < 0 ? FAIR.red : FAIR.blue, ink: s < 0 ? FAIR.redI : FAIR.blueI }) // prettier-ignore
  }
  // the canvas between the poles, in the tents' four colors, hangs from a bow of wood
  const n = 12,
    at = (i, r) => {
      const t = Math.PI * (1 - i / n)
      return [Math.cos(t) * (U - 0.12), 3.36 + Math.sin(t) * r]
    }
  const cols = [FAIR.red, FAIR.cream, FAIR.yellow, FAIR.cream, FAIR.teal, FAIR.cream, FAIR.blue]
  const m = 7
  for (let i = 0; i < m; i++) {
    const p = [[0, 3.3]]
    for (let j = 0; j <= 3; j++) p.push(at(((i + j / 3) * n) / m, 1.25))
    k.slab(p, -0.05, 0.05, { c: cols[i], ink: FAIR.ink, edge: 0, w: 0.75 })
  }
  k.tube(Array.from({ length: n + 1 }, (_, i) => [...at(i, 1.3), 0]), 0.07, 6, { c: C.woodL, ink: C.woodI, w: 0.8 }) // prettier-ignore
  k.ball(0, 4.76, 0, 0.18, { c: FAIR.brass, ink: FAIR.brassI, n: 10, m: 6 })
  for (const a of [0, Math.PI]) {
    k.push().ry(a).move(0, 0, 0.07) // prettier-ignore
    board(k, 0, 3.02, 0, 4.5, 0.96, 'Fourfair', { rim: FAIR.yellow, ink: FAIR.redI, c: FAIR.cream, t: '#b5341f' }) // prettier-ignore
    k.pop()
  }
  k.pop()
  for (const s of [-1, 1])
    out.solids.push({ x: gx, z: z + s * U, w: 0.31, d: 0.31, a: 0, gate: true })
  flag(town, gx, 4.88, z, { h: 0.75, long: 0.95, wide: 0.42, c: FAIR.red, d: FAIR.cream, ink: FAIR.redI, late: 5 }) // prettier-ignore
}

/** A bridge of brick with two arches, as level as the road on both sides of it. */
function bridge(k, out) {
  const { x0, x1, z, w } = BRIDGE,
    long = x1 - x0,
    stone = { c: FAIR.cream, ink: C.stoneL }
  k.floor([[x0, z - w], [x1, z - w], [x1, z + w], [x0, z + w]], 0.012, '#f3dcae') // prettier-ignore
  for (let x = x0 + 0.7; x < x1; x += 0.7)
    k.seg([x, 0.018, z - w], [x, 0.018, z + w], '#cfa873', 0.45)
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
        { flat: 1, c: '#cf6a4c' },
      )
      if (y[0] > -1.19 || y[1] > -1.19) k.seg([a, y[0], z + s * (w + 0.01)], [b, y[1], z + s * (w + 0.01)], C.brickI, 0.9) // prettier-ignore
    }
    k.box((x0 + x1) / 2, 0, z + s * (w - 0.12), long, 0.62, 0.3, { c: '#cf6a4c', ink: C.brickI })
    k.box((x0 + x1) / 2, 0.62, z + s * (w - 0.12), long + 0.1, 0.14, 0.44, stone)
    for (const x of [x0, (x0 + x1) / 2, x1]) {
      k.box(x, -0.02, z + s * (w - 0.1), 0.62, 0.98, 0.62, stone)
      k.ball(x, 1.14, z + s * (w - 0.1), 0.22, { c: FAIR.brass, ink: FAIR.brassI, n: 10, m: 7 })
    }
  }
  out.shades.push({ x: (x0 + x1) / 2, z, w: long / 2, d: 0.1, a: 0, y0: 0, y1: 0.7 })
}

function reeds(k, q) {
  const at = [[-29, 0], [-24, 1], [-17, 0], [-13, 0], [-2, 1], [3, 0], [11, 0], [15, 1], [22, 0], [27, 1], [33, 0], [40, 1], [-31, 1]] // prettier-ignore
  for (const [z, far] of at)
    for (let i = 0; i < 9; i++) {
      const v = z + (q() - 0.5) * 1.6,
        u = far ? farBank(v) + 0.6 + q() * 0.5 : bank(v) - 0.6 - q() * 0.5,
        h = 0.8 + q() * 0.6
      k.seg([u, WATER, v], [u + 0.08, h - 0.7, v], '#4f8a46', 0.9)
      if (i % 2) k.rod([u + 0.08, h - 0.75, v], [u + 0.09, h - 0.48, v], 0.055, 5, { c: '#9a5a2c', ink: C.woodI, w: 0.5 }) // prettier-ignore
    }
  // a few lilies by the bank
  for (const [z, d] of [
    [6.2, 1.1],
    [7.3, 1.9],
    [18.2, 1.2],
    [19.3, 2],
    [-20.6, 1.1],
    [-21.5, 1.8],
  ]) {
    // prettier-ignore
    const u = bank(z) - d
    k.floor(disc(0.34, 10, u, z, 0.3, 5.9), WATER + 0.02, '#6fbb63')
    k.path(disc(0.34, 10, u, z, 0.3, 5.9).map(([a, b]) => [a, WATER + 0.03, b]), C.leafI, 0.6, true) // prettier-ignore
    if (d < 1.5)
      k.ball(u, WATER + 0.12, z, 0.12, { c: '#ffb3c6', ink: '#8a3a4a', n: 7, m: 4, w: 0.6 })
  }
}

/** The water: flat blue with slow, rounded strokes, as in every town on it. */
function water(out) {
  const g = new THREE.PlaneGeometry(64, 306).rotateX(-Math.PI / 2),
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
  sea.position.set(-54, WATER, 0)
  sea.name = 'water'
  out.root.add(sea)
  out.moving.push((t) => {
    u.t.value = t
  })
}
