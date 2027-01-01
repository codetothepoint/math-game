import * as THREE from 'three'
import { BEACH, CLIFF, DOWN, SHORE, WATER, ashore, inland, sand } from './land.js'
import { EW, face3, fill, seeded, strip } from './parts.js'
// The edge of Eulerwick's bluff (specs/design/world-04/compass-point/eulerwick.md §3): white chalk in flat bands with the grass hanging
// over it, the beach at its foot, and the open sea.

/** A line of points, and beside each which way is out to sea. */
const outward = (line) =>
  line.map((p, i) => {
    const [a, b] = [line[Math.max(0, i - 1)], line[Math.min(line.length - 1, i + 1)]],
      l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1
    return { p, n: [(b[1] - a[1]) / l, -(b[0] - a[0]) / l] }
  })
const off = ({ p, n }, d, y) => [p[0] + n[0] * d, y, p[1] + n[1] * d]
/** How far from the middle it is drawn with care. */
const CLOSE = 74
const close = ([x, z]) => Math.hypot(x - 4, z) < CLOSE
/** The part of the shore that is a beach, as a piece of its line. */
const beach = () => {
  const on = SHORE.map(([x, z]) => inland(x, z) < -1.2 && Math.hypot(x, z) < 90)
  return [on.indexOf(true) - 4, on.lastIndexOf(true) + 4]
}

/** Where the way down goes out over the edge there is none to see. */
const crossed = ([x, z]) => DOWN.line.some(({ p }) => Math.hypot(p[0] - x, p[1] - z) < DOWN.w)

export function buildCoast(town) {
  const q = seeded(911)
  cliffs(town, q)
  shingle(town, q)
  sea(town.out)
}

/* ---- the chalk ---- */
/** How far out and how far down each band goes; the next begins where it ends. */
const BANDS = [
  [0, -0.034, EW.chalk],
  [0.06, -0.42, EW.chalkS],
  [0.2, -0.47, EW.chalk],
  [0.26, -0.86, EW.chalkD],
  [0.42, -0.92, EW.chalkS],
  [0.5, -1.5, EW.chalk],
  [0.68, -1.58, EW.chalkD],
  [0.76, -2.5, EW.chalkD],
]
function cliffs({ zone }, q) {
  const k = zone(),
    near = outward(CLIFF),
    // far off every other point will do
    at = near.filter(({ p }, i) => close(p) || i % 4 === 0)
  for (let j = 1; j < BANDS.length; j++) {
    const [d0, y0] = BANDS[j - 1],
      [d1, y1, c] = BANDS[j],
      wave = (i, y) => (y && at[i] ? Math.sin(at[i].p[0] * 0.5 + at[i].p[1] * 0.37 + y * 9) * 0.07 : 0) // prettier-ignore
    const rows = [
      [d0, y0],
      [d1, y1],
    ].map(([d, y]) => at.map((o, i) => off(o, d + wave(i, y), y + (y > -2.4 ? wave(i, y) : 0))))
    strip(k, rows[0], rows[1], (i) => [at[i].n[0], 0.15, at[i].n[1]], BANDS[j - 1][2] ?? c)
    if (j % 2 === 0) for (let i = 1; i < at.length; i++) if (close(at[i].p)) k.seg(rows[1][i - 1], rows[1][i], EW.chalkL, 0.45) // prettier-ignore
  }
  // cracks down it, and blocks that have come off and lie at its foot in the sea
  near.forEach((o, i) => {
    if (!close(o.p) || i % 3) return
    const t = q()
    if (t < 0.5) k.path([off(o, 0.09, -0.3 - q() * 0.3), off(near[i - 1] ?? o, 0.32, -0.8), off(o, 0.56, -1.2 - q() * 0.6)], EW.chalkL, 0.5) // prettier-ignore
    if (t > 0.86 && ashore(...o.p) < 0.9) {
      const s = 0.4 + q() * 0.5,
        [x, , z] = off(o, 1.1 + q() * 0.6, 0)
      k.ball(x, WATER + s * 0.1, z, s, { c: q() < 0.5 ? EW.chalk : EW.chalkS, ink: '#8a7d63', n: 7, m: 4, sy: 0.7, sx: 1.2, smooth: 0 }) // prettier-ignore
    }
  })
  // the grass hangs over it in tongues, no two as long
  let far = 0
  const rim = near.filter(({ p }) => close(p))
  for (let i = 2; i < rim.length; i += 2) {
    if (crossed(rim[i - 1].p)) continue
    const [a, b] = [rim[i - 2], rim[i]],
      long = 0.16 + q() * 0.26,
      [u, v] = [off(a, 0.02, -0.03), off(b, 0.02, -0.03)],
      out = [(a.n[0] + b.n[0]) / 2, 0.3, (a.n[1] + b.n[1]) / 2],
      mix = (t, d, y) => [0, 1, 2].map((m) => (m === 1 ? y : u[m] * (1 - t) + v[m] * t + out[m] * d)) // prettier-ignore
    const p = [u, mix(0.1, 0.1, -long * 0.6), mix(0.34, 0.13, -long), mix(0.66, 0.13, -long * 0.9), mix(0.92, 0.1, -long * 0.5), v] // prettier-ignore
    face3(k, p, out, far++ % 2 ? '#8fc578' : '#9fd184')
    k.path(p, '#4d8a4a', 0.5)
  }
  for (let i = 1; i < at.length; i++) if (!crossed(at[i].p)) k.seg(off(at[i - 1], 0.01, -0.026), off(at[i], 0.01, -0.026), '#4d8a4a', 0.8) // prettier-ignore
}

/* ---- the beach ---- */
function shingle(town, q) {
  const { zone } = town,
    k = zone(),
    [i0, i1] = beach(),
    line = outward(SHORE).slice(i0, i1),
    row = (d, y) => line.map((o) => off(o, -d, y)),
    up = [0, 1, 0],
    rows = [
      [-1.4, WATER - 0.3],
      [0, WATER],
      [1.1, WATER + 0.143],
      [1.5, WATER + 0.195],
      [3.6, WATER + 0.468],
      [6, BEACH],
    ].map(([d, y]) => row(d, y))
  ;[EW.wet, EW.wet, '#e3c892', EW.sandD, EW.sand].forEach((c, j) => strip(k, rows[j], rows[j + 1], up, c)) // prettier-ignore
  // the flat of it goes in under the bluff
  const under = CLIFF.filter((p) => close(p)).map((_, i, all) => off(outward(all)[i], -4, 0))
  const inner = row(5.9, BEACH).map(([x, , z]) => [x, z]),
    [a, b] = [inner[0], inner.at(-1)],
    back = under.map(([x, , z]) => [x, z]),
    nearest = (p) => back.reduce((m, v, i) => (Math.hypot(v[0] - p[0], v[1] - p[1]) < Math.hypot(back[m][0] - p[0], back[m][1] - p[1]) ? i : m), 0) // prettier-ignore
  fill(k, [...inner, ...back.slice(nearest(a), nearest(b) + 1).reverse()], BEACH - 0.004, EW.sand)
  for (const [j, c] of [
    [2, '#b8925a'],
    [4, '#e2c486'],
  ])
    k.path(rows[j].map(([x, y, z]) => [x, y + 0.006, z]), c, j === 2 ? 0.55 : 0.4) // prettier-ignore

  /* what the sea has left on it */
  const free = (x, z, m) => ashore(x, z) > m && inland(x, z) < -1.4 - m
  let n = 0
  for (let i = 0; i < 1400 && n < 150; i++) {
    const [x, z] = [26 + q() * 36, -14 + q() * 72]
    if (!free(x, z, 0.5) || town.keepClear?.(x, z, 0.3)) continue
    const y = sand(x, z) + 0.008,
      s = q()
    n++
    if (s < 0.5) {
      // where the wind has combed it
      const l = 0.5 + q() * 0.7
      k.path([[x - l, y, z + 0.1], [x - l * 0.3, y, z - 0.06], [x + l * 0.3, y, z + 0.06], [x + l, y, z - 0.1]], '#e0c184', 0.5) // prettier-ignore
    } else if (s < 0.76) shell(k, x, y, z, q() * 6.28, 0.09 + q() * 0.07, ['#ffd9c9', '#fffaf0', '#f5b9a6', '#e9d3f2'][(q() * 4) | 0]) // prettier-ignore
    else k.ball(x, y + 0.02, z, 0.07 + q() * 0.09, { c: ['#cfc6b8', '#a9b2ba', '#e9e2d3'][(q() * 3) | 0], ink: '#6b6258', n: 6, m: 3, sy: 0.55, w: 0.5 }) // prettier-ignore
  }
}
/** A scallop shell lying on the sand: a fan with five ribs. */
function shell(k, x, y, z, a, s, c) {
  const at = (t, d) => [x + Math.cos(a + t) * d, z + Math.sin(a + t) * d],
    rim = [-1.1, -0.66, -0.22, 0.22, 0.66, 1.1].map((t) => at(t, s * (Math.abs(t) > 1 ? 1.5 : 1.8)))
  k.floor([at(3.14, s * 0.3), ...rim], y, c)
  k.path([at(3.14, s * 0.3), ...rim].map(([u, v]) => [u, y + 0.006, v]), '#8a5a4a', 0.5, true) // prettier-ignore
  for (const p of rim.slice(1, 5)) k.seg([at(3.14, s * 0.2)[0], y + 0.006, at(3.14, s * 0.2)[1]], [p[0], y + 0.006, p[1]], '#b98874', 0.35) // prettier-ignore
}

/* ---- the sea: flat blue with slow, rounded strokes, as the water of the other towns; paler by the land, with a white edge that comes
   and goes ---- */
function sea(out) {
  const g = new THREE.PlaneGeometry(460, 460).rotateX(-Math.PI / 2),
    u = { t: { value: 0 } },
    vertexShader =
      'attribute float across;attribute float along;varying vec2 vP;varying vec2 vA;void main(){vec4 p=modelMatrix*vec4(position,1.);vP=p.xz;vA=vec2(across,along);gl_Position=projectionMatrix*viewMatrix*p;}',
    // the strokes lie across the usual view
    strokes = `uniform float t;varying vec2 vP;varying vec2 vA;float h(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*4375.5);}
     float stroke(vec2 w){vec2 o=vec2(w.x-w.y,w.x+w.y)*.7071;vec2 q=vec2(o.x*1.3+sin(o.y*.3)*.2,(o.y-t*.35)*.4);vec2 i=floor(q),f=fract(q);float r=h(i);float len=.2+.2*r;vec2 d=vec2(f.x-.5,f.y-.5);d.x*=1.35;d.y=max(abs(d.y)-len*.6,0.)*3.;
      return (1.-smoothstep(.07,.10,length(d)))*step(.66,r)*(smoothstep(0.,.25,sin(t*.7+r*40.)*.5+.6));}`
  for (const name of ['across', 'along']) g.setAttribute(name, new THREE.BufferAttribute(new Float32Array(g.attributes.position.count), 1)) // prettier-ignore
  const deep = new THREE.Mesh(
    g,
    new THREE.ShaderMaterial({
      uniforms: u,
      vertexShader,
      fragmentShader: `${strokes}
     void main(){vec3 c=vec3(.345,.690,.870);
      c=mix(c,vec3(.302,.655,.850),smoothstep(.1,.3,sin(vP.x*.11+sin(vP.y*.07)*1.7)*sin(vP.y*.09+1.)-.2));
      gl_FragColor=vec4(mix(c,vec3(.80,.94,.985),stroke(vP)),1.);}`,
    }),
  )
  deep.position.y = WATER
  deep.name = 'water'
  // along the land
  const line = outward(SHORE).filter(({ p }, i) => Math.hypot(...p) < 130 && i % 2 === 0),
    pos = [],
    across = [],
    along = []
  let far = 0
  line.forEach((o, i) => {
    if (i) far += Math.hypot(o.p[0] - line[i - 1].p[0], o.p[1] - line[i - 1].p[1])
    for (const d of [0, 1]) {
      pos.push(...off(o, d ? 4.6 : -0.5, 0.008))
      across.push(d)
      along.push(far)
    }
  })
  const s = new THREE.BufferGeometry(),
    set = (n, a, m) => s.setAttribute(n, new THREE.BufferAttribute(new Float32Array(a), m))
  set('position', pos, 3)
  set('across', across, 1)
  set('along', along, 1)
  const idx = []
  for (let i = 1; i < line.length; i++) idx.push(2 * i - 2, 2 * i - 1, 2 * i, 2 * i, 2 * i - 1, 2 * i + 1) // prettier-ignore
  s.setIndex(idx)
  const surf = new THREE.Mesh(
    s,
    new THREE.ShaderMaterial({
      uniforms: u,
      side: THREE.DoubleSide,
      vertexShader,
      fragmentShader: `${strokes}
     void main(){float d=vA.x*5.1-.5,w=sin(vA.y*.9)*.16+sin(vA.y*.37+1.)*.22;
      float pale=2.9+w*1.6+sin(vA.y*.23+t*.3)*.25;if(d>pale)discard;
      vec3 c=mix(vec3(.545,.840,.915),vec3(.440,.770,.900),step(1.5+w,d));
      float in1=.34+w*.5+sin(t*.8+vA.y*.16)*.3,k=.20+.08*sin(vA.y*1.7);
      float foam=step(d,in1+k)*step(-.6,d);
      float in2=1.55+w+sin(t*.8+vA.y*.16+1.9)*.3;foam=max(foam,step(abs(d-in2),.07)*step(.15,sin(vA.y*.8+2.*sin(vA.y*.21))));
      c=mix(c,vec3(.97,.995,1.),foam);gl_FragColor=vec4(mix(c,vec3(.86,.965,.99),stroke(vP)*(1.-foam)*.6),1.);}`,
    }),
  )
  surf.position.y = WATER
  surf.name = 'surf'
  out.root.add(deep, surf)
  out.moving.push((t) => {
    u.t.value = t
  })
}
