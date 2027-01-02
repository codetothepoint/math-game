import * as THREE from 'three'
import { makeAster } from '../../drawing/aster.js'
import { SUN, makeRender } from '../../drawing/kit.js'
import { watchContext } from '../../drawing/scope.js'
import { makeShip } from '../../drawing/ship.js'
import { makeClosure } from '../fog/closure.js'
import { makeFog } from '../fog/fog.js'
// What every world's map does (specs/towns-and-stalls.md §3.2): the ship lands, the player moves the map about and picks a town, and
// the world's own transport takes AST-3R there. A world gives its land, its towns' places and its ride.

const PI = Math.PI
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v)),
  lerp = (a, b, t) => a + (b - a) * t,
  ease = (t) => t * t * (3 - 2 * t)

/**
 * A world's map. Of the world it takes:
 *   towns, homes (where AST-3R waits at each stop, [x, z]), faces (which way), nameAt (where a town's name stands), pins (where the
 *   pin over each built town points, by its id)
 *   port: its place and turn, y the pad's height, size and shade the ship's, door how far out and how high, foot of its ramp, walk
 *   from there to its stop
 *   sky, sun, wash, light(R), shadow, pitch, high (whether heights count in where the view looks)
 *   open: how big a unit is, in pixels, where the view opens closer than all of it
 *   land: how far the towns and their names reach. edge: as far as there is anything to see
 *   hero: AST-3R's size. floorAt(x, z): how high its wheels are there
 *   build({ scene, R, S, calm, moving }): draws the world and gives its ride: name, park(spot), go(from, to), its legs, each
 *   with the ways on and off, what each moment of it does and what the ride does first (before), if anything, seat() where
 *   AST-3R is in it, and step(t, dt, { rush, busy })
 *   fog: for each town that can be closed, the line of points round the land that the fog lies on with it. gates: for each road that can
 *   be closed, by 'from>to', its bar and its board (../fog/closure.js). fogLift(x, z): how high the land under the fog is as a whole.
 *   ground(x, z): how high it is at a place
 * A town may say how high it lies (y) and how close the view comes to it (close).
 */
export function makeWorldMap(
  host,
  {
    calm = false,
    spot = 'spaceport',
    isOpen = () => true,
    roads = () => [],
    lit: litOn = () => 0,
    onPick,
    onReady,
    onLost,
    onStep,
  } = {},
  world,
) {
  const { towns: TOWNS, port: PORT, homes: HOME, land: LAND, edge: EDGE, floorAt } = world
  const ended = new AbortController()
  const cv = document.createElement('canvas')
  cv.className = 'space'
  host.append(cv)
  // the world's own evening light, over its picture and under everything written (specs/design/world-09/look.md §3)
  const wash = world.wash && document.createElement('div')
  if (wash) {
    wash.className = 'layer'
    wash.style.background = world.wash
    wash.style.pointerEvents = 'none'
    host.append(wash)
  }
  const gl = new THREE.WebGLRenderer({
    canvas: cv,
    antialias: true,
    powerPreference: 'high-performance',
  })
  THREE.ColorManagement.enabled = false
  gl.outputColorSpace = THREE.LinearSRGBColorSpace
  gl.setClearColor(world.sky)
  gl.shadowMap.enabled = true
  gl.shadowMap.type = THREE.PCFShadowMap
  gl.shadowMap.autoUpdate = false
  const scene = new THREE.Scene(),
    R = makeRender()
  world.light?.(R)
  let W = 1,
    H = 1,
    dpr = Math.min(2, devicePixelRatio || 1),
    dead = false,
    lost = false
  const sun = new THREE.DirectionalLight(0xffffff, 1),
    way = world.sun ?? SUN
  sun.position.set(way[0] * 60, way[1] * 60, way[2] * 60)
  sun.castShadow = true
  const sz = Math.min(2048, gl.capabilities.maxTextureSize)
  sun.shadow.mapSize.set(sz, sz)
  Object.assign(sun.shadow.camera, { near: 1, far: 130, ...world.shadow })
  sun.shadow.bias = -0.0015
  sun.shadow.normalBias = 0.02
  scene.add(sun, sun.target)
  /** Where everything is: AST-3R, which way it looks, how high the ship is, and what the ride keeps here for itself. */
  const S = {
    ship: 0,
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
  const moving = [],
    carrier = world.build({ scene, R, S, calm, moving })
  const ship = makeShip(R, { cast: false })
  ship.scale.setScalar(PORT.size)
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
  const shipShade = shade(PORT.shade),
    heroShade = shade(world.hero)
  function put(where) {
    S.on = 'ground'
    ;[S.hx, S.hz] = HOME[where]
    S.hy = floorAt(S.hx, S.hz)
    S.big = 1
    S.where = where
    S.dir = world.faces(where)
    carrier.park(where)
    S.ship = 0
    ship.set(0, 1, 0)
    ship.hero.visible = false
  }

  /* camera */
  const PITCH = world.pitch,
    YAW = 0,
    // how far north a thing's height puts it in the picture, on land where that matters
    rise = world.high ? 1 / Math.tan(PITCH) : 0,
    cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 300),
    V = { x: 0, z: 0, ppu: 30, oy: 0 }
  let near = null,
    move = null,
    follow = null,
    t = 0,
    busyNow = false
  // The map is laid out for a wide window (GF-30), and all of it fits in one. Where the towns would be too small to make out, it
  // opens close enough to see them, round AST-3R, and is moved about with a finger and brought closer with two.
  const wide = () => W > H * 1.35,
    tilt = Math.sin(PITCH),
    fit = () => Math.min(W / (LAND.x1 - LAND.x0), H / ((LAND.z1 - LAND.z0) * tilt)),
    // no further out than there is land and sea to fill the window
    least = () => Math.max(fit(), W / (EDGE.x1 - EDGE.x0), H / ((EDGE.z1 - EDGE.z0) * tilt)),
    home = () => Math.max(least(), (world.open ?? 22) * Math.min(1, H / 480)),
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
  /** A closed town is looked at from where its road is closed: there is nothing to see of it but fog. */
  const gateShot = (way, n) => {
    const [x, , z] = way.middle,
      to = [n.x - x, n.z - z],
      far = Math.hypot(...to),
      on = Math.min(1, 2.2 / far)
    return {
      x: x + to[0] * on,
      z: z + to[1] * on,
      ppu: clamp(Math.min(W / (wide() ? 15 : 9), H / (wide() ? 9 : 15)), 26, 90),
      oy: wide() ? 0 : H * 0.14,
      ox: wide() ? -W * 0.17 : 0,
    }
  }
  const nearShot = (n) => {
    const way = n.id && !open(n) && doorTo(n.id)
    if (way) return gateShot(way, n)
    const [across, down, upright, least] = n.close ?? [6.4, 6.2, 9, 44],
      p = clamp(Math.min(W / across, H / (wide() ? down : upright)), least, 120)
    return {
      x: n.x,
      z: n.z - (n.y ?? 0) * rise,
      ppu: p,
      oy: wide() ? 0 : H * 0.1,
      ox: wide() ? -W * 0.16 : 0,
    }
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
      PORT.x + Math.sin(PORT.turn) * PORT.door[0],
      PORT.z + Math.cos(PORT.turn) * PORT.door[0],
      PORT.door[1],
    ],
    shipFoot = () => PORT.foot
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
    await roll([...PORT.walk, HOME.spaceport], 2.8)
    S.want = 0.5
    hero.setMood('curious')
    await run(350, () => {})
    hero.setMood('calm')
    busyNow = false
  }
  /** To another stop: aboard, along the line and off again, on the world's own ride. */
  async function ride(to) {
    const from = S.where
    if (busyNow || from === to || !(to in HOME)) return
    busyNow = true
    rush = 1
    near = view = null
    hero.setMood('glad')
    follow = () => ({
      x: S.hx,
      z: S.hz - 0.6 - S.hy * rise,
      ppu: nearShot(PORT).ppu * 0.72,
      oy: 0,
      ox: 0,
    })
    glide(700)
    const legs = carrier.go(from, to)
    for (const leg of legs) {
      if (leg.before) await run(leg.before.ms, leg.before.at)
      await roll(leg.on, 2.4)
      S.on = carrier.name
      hero.setMood('calm')
      await run(leg.ms, leg.at)
      S.on = 'ground'
      hero.setMood('glad')
      if (leg === legs.at(-1)) S.where = to
      await roll(leg.off, 2.6)
    }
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
      await roll([...[...PORT.walk].reverse(), PORT.foot.slice(0, 2)], 3.4)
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
  const tag = {},
    tags = document.createElement('div')
  tags.className = 'tags'
  host.append(tags)
  /** Whether the player can go there: it is built, and open to them (TS-62). */
  const open = (n) => !!n.built && isOpen(n.id)
  for (const n of TOWNS) {
    const b = document.createElement('button')
    b.type = 'button'
    b.className = 'tag day' + (open(n) ? ' built' : '')
    b.textContent = n.name
    const closed = open(n) ? '' : n.built ? ', in the fog' : ', not built yet'
    b.setAttribute('aria-label', n.name + closed)
    b.onclick = () => pick(n)
    tags.append(b)
    tag[n.id] = b
  }
  /** The edges of the screen that a camera or a rounded corner takes. */
  const safe = { t: 0, r: 0, b: 0, l: 0 }
  /** Over each town that can be gone into. */
  const pin = ({ id }, i) => {
    const el = document.createElement('div')
    el.className = 'pin'
    el.innerHTML =
      '<svg viewBox="0 0 40 48" aria-hidden="true"><path d="M20 45C8 30 3 24 3 17a17 17 0 0 1 34 0c0 7-5 13-17 28z" fill="#fbc84a" stroke="#4a2318" stroke-width="3.4" stroke-linejoin="round"/><circle cx="20" cy="17.500" r="6.500" fill="#fff" stroke="#4a2318" stroke-width="3"/></svg>'
    tags.append(el)
    return { el, at: world.pins[id], i }
  }
  const pins = TOWNS.filter(open).map(pin)

  /* what is closed: fog over its land, and a bar over the road there, with a lantern for every stall it takes (TS-63) */
  const shut = TOWNS.filter((n) => n.built && !open(n)),
    round = (n) =>
      Array.from({ length: 20 }, (_, i) => {
        const a = (i / 20) * 2 * PI
        return [n.x + Math.cos(a) * 4.6, n.z + Math.sin(a) * 3.8]
      }),
    lift = world.fogLift ?? (() => 0),
    fog =
      shut.length > 0 &&
      makeFog(
        shut.map((n) => ({ id: n.id, line: world.fog?.[n.id] ?? round(n) })),
        { lift, calm },
      ),
    doors = new Map()
  if (fog) {
    scene.add(fog.mesh)
    for (const n of shut) fog.set(n.id, 0)
  }
  /** The road to a closed town that the player has come furthest along, if it can be seen. */
  const doorTo = (id) =>
    [...doors.values()]
      .filter((d) => d.to === id && d.root.visible)
      .sort((a, b) => b.lit / b.lanterns - a.lit / a.lanterns)[0]
  const tell = (d) =>
    d.b.setAttribute(
      'aria-label',
      `The road to ${TOWNS.find((n) => n.id === d.to).name}: too foggy. Lanterns lit: ${d.lit} of ${d.lanterns}`,
    )
  /** The bar on a road, once it is where the player can come to it. */
  function door({ from, to, takes, lit }) {
    const key = `${from}>${to}`,
      place = world.gates?.[key]
    if (!place || doors.has(key)) return doors.get(key)
    const d = makeClosure(R, {
        ...place,
        lanterns: takes,
        size: 0.95,
        back: 0.42,
        lift: world.ground,
        calm,
      }),
      b = document.createElement('button')
    b.type = 'button'
    b.className = 'sign'
    b.onclick = () => pick(TOWNS.find((n) => n.id === to))
    tags.append(b)
    d.light(lit, true)
    scene.add(d.root)
    Object.assign(d, { b, from, to })
    tell(d)
    doors.set(key, d)
    gl.shadowMap.needsUpdate = true
    return d
  }
  for (const r of roads()) door(r)
  /** What the player has earned since the map was drawn: lanterns are lit, and where that was the last one the fog goes (TS-64). */
  async function refresh() {
    rush = 1 // one tap hurries all of it
    const now = roads(),
      opened = shut.filter((n) => open(n) && fog.gone(n.id) < 1),
      all = [...doors.values()]
    /** The view goes to a road, and its lanterns are lit one at a time. */
    const light = async (d, lit) => {
      await turnTo(d)
      while (d.lit < lit) {
        d.light(d.lit + 1)
        onStep?.('lantern', d.lit)
        await run(650, () => {})
      }
      tell(d)
      await run(350, () => {})
    }
    const turnTo = async (d, n = TOWNS.find(({ id }) => id === d.to)) => {
      busyNow = true
      near = view = null
      const shot = { ...(d ? gateShot(d, n) : nearShot(n)), ox: 0, oy: 0 }
      follow = () => shot
      await glide(700)
    }
    // one that only came a step nearer, and then each that opens, by the road that opened it where there is one
    for (const d of all) {
      const r = now.find(({ from, to }) => doors.get(`${from}>${to}`) === d)
      if (r && r.lit > d.lit) await light(d, r.lit)
    }
    for (const n of opened) {
      const mine = all.filter((d) => d.to === n.id),
        by = mine.find((d) => litOn(d.from, d.to) >= d.lanterns)
      if (by && by.lit < by.lanterns) await light(by, by.lanterns)
      else await turnTo(by ?? mine[0], n)
      onStep?.('open')
      await run(700, (k) => {
        for (const d of mine) d.raise(ease(k))
      })
      await run(2600, (k) => fog.set(n.id, k))
      for (const d of mine) {
        d.root.visible = false
        d.b.remove()
      }
      tag[n.id].classList.add('built')
      tag[n.id].setAttribute('aria-label', n.name)
      tag[n.id].hw = tag[n.id].hh = undefined
      pins.push(pin(n, pins.length))
      gl.shadowMap.needsUpdate = true
    }
    for (const r of now) door(r)
    if (follow) {
      follow = null
      await glide(700)
    }
    busyNow = false
  }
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
      const p = onScreen(n.x, (n.y ?? 0) + 0.5, n.z),
        d = Math.hypot(p.x - e.clientX, (p.y - e.clientY) * 1.1)
      if (d < Math.max(40, 2.4 * V.ppu) && d < bd) {
        bd = d
        best = n
      }
    }
    if (near) {
      if (best === near && open(near)) onPick?.(near, true)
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
    carrier.step(t, dt, { rush, busy: busyNow })
    const y = S.ship
    ship.position.set(
      PORT.x + (y > 0 ? y * 1.6 : 0),
      PORT.y + y * 13 + (y > 0 && !calm ? Math.sin(t * 2) * 0.05 * y : 0),
      PORT.z - y * 2,
    )
    ship.rotation.set(0, PORT.turn, y * 0.12)
    shipShade.position.set(PORT.x + y * 1.6, PORT.y + 0.03, PORT.z - y * 2)
    shipShade.scale.setScalar(PORT.shade * (1 - 0.45 * Math.min(1, y * 2)))
    ship.step(t, dt, {})
    if (S.on === carrier.name) [S.hx, S.hz, S.hy, S.want] = carrier.seat()
    const d0 = S.dir
    if (S.want != null)
      S.dir +=
        Math.atan2(Math.sin(S.want - S.dir), Math.cos(S.want - S.dir)) *
        (1 - Math.exp(-dt * 9 * rush))
    const mv = Math.hypot(S.hx - (S.px ?? S.hx), S.hz - (S.pz ?? S.hz))
    S.px = S.hx
    S.pz = S.hz
    hero.position.set(S.hx, S.hy, S.hz)
    hero.scale.setScalar(lerp(ship.crew * PORT.size, world.hero, S.big))
    hero.rotation.set(0, S.dir, 0)
    if (S.on === carrier.name && S.swing) hero.quaternion.premultiply(S.swing)
    hero.pose(t, dt, {
      moving: S.go,
      speed: 2.6,
      go: S.go ? mv / world.hero : 0,
      turn: Math.atan2(Math.sin(S.dir - d0), Math.cos(S.dir - d0)),
    })
    heroShade.visible = hero.visible
    heroShade.position.set(S.hx, S.hy + 0.01, S.hz)
    fog?.step?.(t)
    for (const d of doors.values()) {
      if (!d.root.visible) continue
      d.step(t, dt)
      const p = onScreen(...d.middle),
        w = Math.max(48, d.across * V.ppu + 8),
        h = Math.max(48, 2.5 * V.ppu)
      d.b.style.width = `${w.toFixed(1)}px`
      d.b.style.height = `${h.toFixed(1)}px`
      d.b.style.transform = `translate(${p.x.toFixed(1)}px,${p.y.toFixed(1)}px) translate(-50%,-50%)`
    }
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
      const p = onScreen(...world.nameAt(n)),
        town = onScreen(n.x, n.y ?? 0, n.z),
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
    carrier.dispose?.()
    if (fog) fog.dispose()
    gl.dispose()
    gl.forceContextLoss()
    cv.remove()
    wash?.remove()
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
    refresh,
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
