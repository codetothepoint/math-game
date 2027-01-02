// The fog over what the player can't go to yet (specs/towns-and-stalls.md TS-69): a low bank that lies on a whole stretch of land, in
// flat layers with slow, wandering edges. Nothing shows through it, and what is taller than it stands out of it. It goes away on its
// own side, one stretch at a time, as what it hides opens.
import * as THREE from 'three'

/** How many layers, how high the lowest and the top one lie, and how deep into the fog each begins. Any few together hide all that is under them. */
const LAYERS = 7,
  LOW = 0.08,
  TOP = 1.42,
  layers = Array.from({ length: LAYERS }, (_, i) => {
    const k = i / (LAYERS - 1)
    return { y: LOW + (TOP - LOW) * k ** 0.85, from: -0.9 + 4.5 * k, hides: i ? 0.9 : 0.5 }
  })
/** How far in and out of a stretch's edge its picture tells how far it is. */
const DEEP = 6,
  OUT = 2.5
const clamp = (v, a, b) => Math.max(a, Math.min(b, v))

/** How deep inside a line of points a place is, or how far outside it where that is less than nothing. */
export function depthIn(line, x, z) {
  let [d, inside] = [Infinity, false]
  for (let i = 0, j = line.length - 1; i < line.length; j = i++) {
    const [ax, az] = line[j],
      [bx, bz] = line[i],
      [ux, uz] = [bx - ax, bz - az],
      k = clamp(((x - ax) * ux + (z - az) * uz) / (ux * ux + uz * uz || 1), 0, 1)
    d = Math.min(d, Math.hypot(x - ax - ux * k, z - az - uz * k))
    if (az > z !== bz > z && x < (ux * (z - az)) / uz + ax) inside = !inside
  }
  return inside ? d : -d
}

const N = 128
/** Soft noise that meets itself at its edges: a few slow waves and a few quick ones, in two pictures. */
function makeNoise() {
  const data = new Uint8Array(N * N * 4)
  let seed = 977
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const field = () => {
    const sum = new Float32Array(N * N)
    for (const [cells, much] of [
      [4, 1],
      [8, 0.5],
      [16, 0.22],
    ]) {
      const g = Float32Array.from({ length: cells * cells }, rnd)
      for (let j = 0; j < N; j++)
        for (let i = 0; i < N; i++) {
          const [u, v] = [(i * cells) / N, (j * cells) / N],
            [a, b] = [Math.floor(u), Math.floor(v)],
            [s, t] = [u - a, v - b].map((k) => k * k * (3 - 2 * k)),
            at = (x, y) => g[((b + y) % cells) * cells + ((a + x) % cells)]
          sum[j * N + i] +=
            much *
            ((at(0, 0) * (1 - s) + at(1, 0) * s) * (1 - t) +
              (at(0, 1) * (1 - s) + at(1, 1) * s) * t)
        }
    }
    let [lo, hi] = [Infinity, -Infinity]
    for (const v of sum) [lo, hi] = [Math.min(lo, v), Math.max(hi, v)]
    return sum.map((v) => (v - lo) / (hi - lo))
  }
  const [a, b] = [field(), field()]
  for (let i = 0; i < N * N; i++) data.set([a[i] * 255, b[i] * 255, 0, 255], i * 4)
  return data
}

/**
 * stretches: up to four, each with its id and the line of points [x, z] round the land that it covers. size: how big a unit of the
 * map's is here, so that the fog has the same build in a town as on a map. lift(x, z): how high the ground is that it lies on.
 * grain: how many units a dot of its picture takes.
 */
export function makeFog(stretches, { size = 1, lift = () => 0, grain = 0.25, calm = false } = {}) {
  if (stretches.length > 4) throw new Error('Fog: four stretches at most')
  const all = stretches.flatMap(({ line }) => line),
    room = OUT * size,
    [x0, x1] = [Math.min, Math.max].map((f, i) => f(...all.map((p) => p[0])) + (i ? room : -room)),
    [z0, z1] = [Math.min, Math.max].map((f, i) => f(...all.map((p) => p[1])) + (i ? room : -room)),
    [nx, nz] = [Math.ceil((x1 - x0) / grain), Math.ceil((z1 - z0) / grain)],
    data = new Uint8Array(nx * nz * 4)
  for (let j = 0; j < nz; j++)
    for (let i = 0; i < nx; i++) {
      const [x, z] = [x0 + ((i + 0.5) / nx) * (x1 - x0), z0 + ((j + 0.5) / nz) * (z1 - z0)]
      stretches.forEach(({ line }, s) => {
        const d = depthIn(line, x, z) / size
        data[(j * nx + i) * 4 + s] = Math.round(clamp((d + OUT) / (OUT + DEEP), 0, 1) * 255)
      })
    }
  const picture = (d, w, h, wrap) => {
    const t = new THREE.DataTexture(d, w, h, THREE.RGBAFormat, THREE.UnsignedByteType)
    t.magFilter = t.minFilter = THREE.LinearFilter
    t.wrapS = t.wrapT = wrap
    t.needsUpdate = true
    return t
  }
  const depth = picture(data, nx, nz, THREE.ClampToEdgeWrapping),
    noise = picture(makeNoise(), N, N, THREE.RepeatWrapping)
  // every layer is a sheet over all of it, in small squares where the ground has hills under it
  const [cx, cz] = [Math.ceil((x1 - x0) / (2 * size)), Math.ceil((z1 - z0) / (2 * size))],
    at = [],
    which = [],
    index = []
  layers.forEach((l, n) => {
    const first = at.length / 3
    for (let j = 0; j <= cz; j++)
      for (let i = 0; i <= cx; i++) {
        const [x, z] = [x0 + (i / cx) * (x1 - x0), z0 + (j / cz) * (z1 - z0)]
        at.push(x, l.y * size + lift(x, z), z)
        which.push(n)
      }
    for (let j = 0; j < cz; j++)
      for (let i = 0; i < cx; i++) {
        const a = first + j * (cx + 1) + i,
          b = a + cx + 1
        index.push(a, b, a + 1, a + 1, b, b + 1)
      }
  })
  const shape = new THREE.BufferGeometry()
  shape.setAttribute('position', new THREE.BufferAttribute(new Float32Array(at), 3))
  shape.setAttribute('layer', new THREE.BufferAttribute(new Float32Array(which), 1))
  shape.setIndex(index)
  const gone = new THREE.Vector4(1, 1, 1, 1),
    uniforms = {
      depth: { value: depth },
      noise: { value: noise },
      box: { value: new THREE.Vector4(x0, z0, x1 - x0, z1 - z0) },
      size: { value: size },
      gone: { value: gone },
      t: { value: 0 },
      from: { value: layers.map((l) => l.from) },
      hides: { value: layers.map((l) => l.hides) },
    }
  const mesh = new THREE.Mesh(
    shape,
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      uniforms,
      vertexShader:
        'attribute float layer;varying vec2 v;flat varying int l;void main(){v=position.xz;l=int(layer+.5);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `
    #define FOG
    uniform sampler2D depth,noise;uniform vec4 box,gone;uniform float size,t,from[${LAYERS}],hides[${LAYERS}];
    varying vec2 v;flat varying int l;
    float thick(vec2 p){
      vec4 s=texture2D(depth,(p-box.xy)/box.zw)*${(OUT + DEEP).toFixed(1)}-${OUT.toFixed(1)}-gone*${(OUT + DEEP + 3).toFixed(1)};
      float d=max(max(s.x,s.y),max(s.z,s.w));p/=size;
      float n=texture2D(noise,p*vec2(.03,.055)+t*vec2(.0021,.0006)).r*.62+texture2D(noise,p*vec2(.075,.13)+t*vec2(-.0026,.0012)).g*.38;
      return min(d,3.1)+(n-.5)*min(6.,2.2+max(d,0.)*1.6);}
    void main(){
      float h=thick(v),f=h-from[l];if(f<=0.)discard;
      // lighter where it rises toward the sun, and where it is high
      float k=float(l)/${(LAYERS - 1).toFixed(1)},sun=h-thick(v+vec2(-.35,.5)*size);
      vec3 c=mix(vec3(.80,.865,.895),vec3(.975,.985,.98),clamp(k*.75+.3+sun*.42,0.,1.));
      gl_FragColor=vec4(c,hides[l]*smoothstep(0.,.34,f));}`,
    }),
  )
  mesh.renderOrder = 3
  mesh.visible = false
  const set = (id, k) => {
    gone.setComponent(
      stretches.findIndex((s) => s.id === id),
      k,
    )
    mesh.visible = stretches.some((_, i) => gone.getComponent(i) < 1)
  }
  return {
    mesh,
    /** How much of a stretch's fog is gone: 0 none of it, 1 all of it. */
    set,
    gone: (id) => gone.getComponent(stretches.findIndex((s) => s.id === id)),
    step(t) {
      if (!calm) uniforms.t.value = t
    },
    dispose() {
      depth.dispose()
      noise.dispose()
    },
  }
}
