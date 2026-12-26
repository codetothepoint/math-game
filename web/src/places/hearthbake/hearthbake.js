// Hearthbake at play: the camera, walking, townspeople, doors, and what is behind them.
// specs/towns-and-stalls.md TS-25, TS-43 to TS-47; specs/game-flow.md GF-07, GF-27, GF-28.
import * as THREE from 'three'
import { makeAster } from '../../drawing/aster.js'
import { Kit, SUN, disc, makeRender } from '../../drawing/kit.js'
import { makeScope, watchContext } from '../../drawing/scope.js'
import { buildCountry } from './country.js'
import { CAM_FAR, PITCH, makeFigures } from './figures.js'
import css from './hearthbake.css?inline'
import { SIZE, makeFloors } from './floors.js'
import { setOut } from './games/index.js'
import { People } from './people.js'
import { Rooms } from './rooms.js'
import { BRIDGE, buildTown, gap, height } from './town.js'

// The town's own short names for its doors, and the stall behind each (specs/worlds/world-04.yaml).
export const STALL_OF = {
  bakery: 'bakery',
  pizza: 'pizza-counter',
  fabric: 'fabric-shop',
  juice: 'juice-stand',
  produce: 'produce-scale',
}
const DOOR_OF = Object.fromEntries(Object.entries(STALL_OF).map(([door, stall]) => [stall, door]))
const HTML = `<canvas id="view" role="img" tabindex="-1"></canvas>
<svg id="wait" viewBox="-37 -37 74 74" aria-label="Loading"><circle r="29" fill="none" stroke="#13212c" stroke-width="15"/><circle r="29" fill="none" stroke="#45bdb1" stroke-width="9"/><path d="M0 -23V23M-20 -11.5L20 11.5M-20 11.5L20 -11.5" stroke="#13212c" stroke-width="7"/><path d="M0 -23V23M-20 -11.5L20 11.5M-20 11.5L20 -11.5" stroke="#fbc23f" stroke-width="3.4"/><circle r="8.5" fill="#fdedc8" stroke="#13212c" stroke-width="3"/><circle r="3" fill="#45bdb1"/></svg>
<nav id="doors" aria-label="Places"></nav>
<p id="people"></p>
<p id="heard" aria-live="polite"></p>
<div id="tags"></div>
<p id="opening" class="gone" aria-live="polite"></p>
<div id="hint">Tap a stall to go in</div>
<button id="usual" type="button" aria-label="Turn the view back" hidden><svg viewBox="-24 -24 48 48" aria-hidden="true"><circle r="19" fill="#fdedc8" stroke="#4a2318" stroke-width="3"/><g id="arrow"><path d="M0 -13L9 9L0 4.500L-9 9Z" fill="#f2654f" stroke="#4a2318" stroke-width="2" stroke-linejoin="round"/></g></svg></button>
<div id="room" hidden>
<div id="stage"><canvas id="room-art"></canvas><div id="live"></div><svg id="busy" hidden viewBox="-37 -37 74 74" aria-label="Loading"><circle r="29" fill="none" stroke="#13212c" stroke-width="15"/><circle r="29" fill="none" stroke="#45bdb1" stroke-width="9"/><path d="M0 -23V23M-20 -11.5L20 11.5M-20 11.5L20 -11.5" stroke="#13212c" stroke-width="7"/><path d="M0 -23V23M-20 -11.5L20 11.5M-20 11.5L20 -11.5" stroke="#fbc23f" stroke-width="3.4"/><circle r="8.5" fill="#fdedc8" stroke="#13212c" stroke-width="3"/><circle r="3" fill="#45bdb1"/></svg><div id="card" hidden><div id="who"></div><div id="line"></div></div></div></div>
<div id="iris" hidden></div>`

export function makeHearthbake(host, env) {
  const { document, page, signal, addEventListener, requestAnimationFrame, setTimeout, over } =
    makeScope(host, css, HTML)
  const isGame = (id) => !(id in STALL_OF),
    built = (door) => isGame(door) || env.isBuilt(STALL_OF[door])
  const $ = (id) => document.getElementById(id),
    clamp = (v, a, b) => Math.max(a, Math.min(b, v)),
    lerp = (a, b, t) => a + (b - a) * t,
    ease = (t) => t * t * (3 - 2 * t)
  const { calm } = env
  $('view').setAttribute(
    'aria-label',
    `${env.name}, a small market town seen from above. Tap a stall to go in. Arrow keys move, and with Shift they turn the view.`,
  )
  const gl = new THREE.WebGLRenderer({
    canvas: $('view'),
    antialias: true,
    powerPreference: 'high-performance',
  })
  THREE.ColorManagement.enabled = false
  gl.outputColorSpace = THREE.LinearSRGBColorSpace
  gl.setClearColor(0xa5d48c)
  gl.shadowMap.enabled = true
  gl.shadowMap.type = THREE.PCFShadowMap
  gl.shadowMap.autoUpdate = false
  watchContext(
    $('view'),
    signal,
    () => env.onLost?.(),
    () => {
      gl.shadowMap.needsUpdate = true
    },
  )
  const scene = new THREE.Scene(),
    R = makeRender(),
    F = makeFigures(),
    town = buildTown(R)
  scene.add(town.root)
  // the town's own games (specs/town-games.md): in place before anyone looks for a way to walk
  const games = setOut({
      ...{ scene, render: R, town, calm, ...env.games },
      person(id, mood, secs, wait = 0) {
        const w = folk.find((f) => f.id === id)
        if (w) later(() => Object.assign(w, { mood, moodT: secs }), wait)
      },
      player(mood, secs, lamp) {
        feel(mood, secs)
        if (!lamp) return
        hero.setLamp(1)
        lampUntil = now + secs
      },
    }),
    placeOf = (id) => town.stalls[id] ?? games.get(id)
  const country = buildCountry(R, town)
  scene.add(country.root)
  const sun = new THREE.DirectionalLight(0xffffff, 1)
  sun.position.set(SUN[0] * 60 + 4, SUN[1] * 60, SUN[2] * 60 + 2)
  sun.target.position.set(4, 0, 2)
  sun.castShadow = true
  const sz = Math.min(4096, gl.capabilities.maxTextureSize)
  sun.shadow.mapSize.set(sz, sz)
  Object.assign(sun.shadow.camera, {
    left: -38,
    right: 38,
    top: 34,
    bottom: -34,
    near: 1,
    far: 130,
  })
  sun.shadow.bias = -0.0015
  sun.shadow.normalBias = 0.015
  scene.add(sun, sun.target)
  gl.shadowMap.needsUpdate = true
  document.fonts
    ?.load('700 40px Fredoka')
    .then(() => Promise.all([document.fonts.load('700 40px Kalam', '3')]))
    .then(() => {
      town.paintSigns()
      hero.repaint()
    })
    .catch(() => {})

  /* ───────── camera ───────── */
  // It looks down at one slant from wherever the player has turned it to: V.yaw is how far round that is from the usual view.
  const YAW = Math.PI / 4,
    cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, CAM_FAR)
  const V = {
    x: env.at ? env.at[0] : 2.4,
    z: env.at ? env.at[1] : 1,
    y: 0.8,
    yaw: 0,
    zoom: 1,
    W: 1,
    H: 1,
    ppu: 50,
    in: 0,
    spin: 0,
    to: null,
    k: calm ? 1 : 0.62,
  } // k grows from a wide first look to the walking view
  let dpr = Math.min(2, devicePixelRatio || 1)
  function size() {
    V.W = innerWidth
    V.H = innerHeight
    gl.setPixelRatio(dpr)
    gl.setSize(V.W, V.H, false)
    if (room) paintRoom()
  }
  const wide = () => Math.max(V.H / 46, V.W / 62) // never so far out that the land runs short
  function aim() {
    const base = clamp(Math.min(V.W, V.H) / 14.2, 30, 62)
    V.zoom = Math.max(V.zoom, Math.min(1, wide() / base))
    V.ppu = Math.max(wide(), base * V.zoom * V.k) * (1 + V.in * 1.3)
    const w = V.W / V.ppu / 2,
      h = V.H / V.ppu / 2
    cam.left = -w
    cam.right = w
    cam.top = h
    cam.bottom = -h
    cam.updateProjectionMatrix()
    const a = YAW + V.yaw,
      c = Math.cos(PITCH) * 110
    cam.position.set(V.x + Math.sin(a) * c, V.y + Math.sin(PITCH) * 110, V.z + Math.cos(a) * c)
    cam.lookAt(V.x, V.y, V.z)
    cam.updateMatrixWorld()
  }
  /** The same turn, at most half way round. */
  const near0 = (a) => Math.atan2(Math.sin(a), Math.cos(a))
  /** Turns the view by itself, the short way, to a yaw. */
  const turnTo = (yaw) => {
    V.spin = 0
    V.to = V.yaw + near0(yaw - V.yaw)
    if (calm) V.yaw = V.to
  }
  function turnStep(dt) {
    if (V.to != null) {
      V.yaw = lerp(V.yaw, V.to, 1 - Math.exp(-dt * 6))
      if (Math.abs(V.to - V.yaw) < 0.004) {
        V.yaw = V.to
        V.to = null
      }
    } else if (!drag && V.spin) {
      // it runs on a little when the finger lets go
      V.yaw += V.spin * dt
      V.spin *= Math.exp(-dt * 4.5)
      if (Math.abs(V.spin) < 0.03) V.spin = 0
    }
    if (!drag && !pinch && V.to == null) V.yaw = near0(V.yaw)
    const off = near0(V.yaw)
    $('arrow').setAttribute('transform', `rotate(${((off * 180) / Math.PI).toFixed(1)})`)
    if (Math.abs(off) > 0.1) away = true
    else if (Math.abs(off) < 0.02) away = false
    showUsual()
  }
  /** The button back to the usual view: its arrow points the way that view looks. */
  let away = false
  function showUsual() {
    const b = $('usual'),
      hide = !away || !!room
    if (hide === b.hidden) return
    if (hide && b.getRootNode().activeElement === b && !room)
      $('view').focus({ preventScroll: true })
    b.hidden = hide
  }
  const v3 = new THREE.Vector3(),
    onScreen = (x, y, z) => {
      v3.set(x, y, z).project(cam)
      return { x: ((v3.x + 1) / 2) * V.W, y: ((1 - v3.y) / 2) * V.H }
    }

  /* ───────── where feet and wheels can go ───────── */
  const { G, cell, spot, cellsNear } = makeFloors(town)
  function nearest(x, z, b = G.b, bad) {
    const c = cell(x, z),
      no = (k) => b[k] || (bad && bad.has(k))
    if (!no(c)) return c
    let best = c,
      bd = 1e9
    for (let k = 0; k < b.length; k++)
      if (!b[k]) {
        const dx = G.x0 + (k % G.nx) * G.s - x,
          dz = G.z0 + ((k / G.nx) | 0) * G.s - z,
          d = dx * dx + dz * dz
        if (d < bd && !no(k)) {
          bd = d
          best = k
        }
      }
    return best
  }
  const clear = (a, b, g = G.b, bad) => {
    const d = Math.hypot(b[0] - a[0], b[1] - a[1]),
      n = Math.ceil(d / 0.06)
    for (let i = 0; i <= n; i++) {
      const k = cell(a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n)
      if (g[k] || (bad && bad.has(k))) return false
    }
    return true
  }
  const gs = new Float64Array(G.b.length),
    done = new Uint8Array(G.b.length),
    ps = new Int32Array(G.b.length)
  function route(from, to, b = G.b, avoid = [], r = 0.44) {
    const bad = new Set()
    for (const o of avoid) {
      if (Math.hypot(o.x - from[0], o.z - from[1]) < r + o.r + 0.1) continue
      cellsNear({ x: o.x, z: o.z, r: 0 }, r + o.r + 0.1, (k) => bad.add(k))
    }
    const s = nearest(...from, b),
      e = nearest(...to, b, bad),
      g = gs.fill(1e9),
      p = ps.fill(-1),
      shut = done.fill(0),
      [ex, ez] = spot(e),
      h = [],
      push = (f, c) => {
        let i = h.push([f, c]) - 1
        while (i) {
          const q = (i - 1) >> 1
          if (h[q][0] <= h[i][0]) break
          ;[h[q], h[i]] = [h[i], h[q]]
          i = q
        }
      },
      pop = () => {
        const t = h[0],
          l = h.pop()
        if (h.length) {
          h[0] = l
          let i = 0
          for (;;) {
            let a = i * 2 + 1
            if (a >= h.length) break
            if (a + 1 < h.length && h[a + 1][0] < h[a][0]) a++
            if (h[i][0] <= h[a][0]) break
            ;[h[a], h[i]] = [h[i], h[a]]
            i = a
          }
        }
        return t
      }
    g[s] = 0
    push(0, s)
    while (h.length) {
      const [, c] = pop()
      if (c === e) break
      if (shut[c]) continue
      shut[c] = 1
      const i = c % G.nx,
        j = (c / G.nx) | 0
      for (let x = -1; x < 2; x++)
        for (let y = -1; y < 2; y++) {
          if (!x && !y) continue
          const u = i + x,
            v = j + y
          if (u < 0 || v < 0 || u >= G.nx || v >= G.nz) continue
          const n = v * G.nx + u
          if (b[n] || bad.has(n) || (x && y && (b[j * G.nx + u] || b[v * G.nx + i]))) continue
          const d = g[c] + Math.hypot(x, y)
          if (d < g[n]) {
            g[n] = d
            p[n] = c
            const [X, Z] = spot(n)
            push(d + Math.hypot(X - ex, Z - ez) / G.s, n)
          }
        }
    }
    if (p[e] < 0 && e !== s) return []
    const o = []
    for (let c = e; c >= 0; c = p[c]) o.unshift(spot(c))
    const out = []
    let a = [...from]
    for (let i = 1; i < o.length;) {
      let j = o.length - 1
      while (j > i && !clear(a, o[j], b, bad)) j--
      out.push(o[j])
      a = o[j]
      i = j + 1
    }
    if (out.length && !b[cell(...to)] && !bad.has(cell(...to))) out[out.length - 1] = [...to]
    return out.length ? out : [spot(e)]
  }

  /* ───────── in the shade of a building? ───────── */
  const inShape = (s, X, Y, Z) => {
    if (s.r != null) return (X - s.x) ** 2 + (Y - s.y) ** 2 + (Z - s.z) ** 2 < s.r * s.r
    if (Y < s.y0 || Y > s.y1) return false
    const c = Math.cos(s.a),
      n = Math.sin(s.a),
      x = X - s.x,
      z = Z - s.z
    return Math.abs(x * c - z * n) < s.w && Math.abs(x * n + z * c) < s.d
  }
  const along = (x, y, z, D, far, step) => {
    const near = town.shades.filter((s) => Math.abs(s.x - x) < 13 && Math.abs(s.z - z) < 13)
    for (let d = 0.35; d < far; d += step)
      for (const s of near) if (inShape(s, x + D[0] * d, y + D[1] * d, z + D[2] * d)) return true
    return false
  }
  const lit = (x, z, y = 0.9) => (along(x, y, z, SUN, 11, 0.45) ? 0 : 1)

  /* ───────── anyone who moves ───────── */
  const agents = [],
    timers = [],
    later = (f, s) => timers.push([s, f])
  const seen = (o) => o.hero || o.fig.visible,
    turn = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k
  class Walker {
    constructor(x, z, v) {
      this.x = x
      this.z = z
      this.v = v
      this.dir = YAW
      this.face = null
      this.path = []
      this.step = 0
      this.moving = false
      this.y = height(x, z)
      this.then = null
      this.vx = this.vz = 0
      this.stuck = 0
      this.lean = 0
      this.as('person')
      agents.push(this)
    }
    as(k) {
      this.r = SIZE[k].r
      this.grid = k === 'person' ? G.b : k === 'wheels' ? G.w : G.p
      return this
    }
    standing() {
      return agents.filter((o) => o !== this && seen(o) && !o.inside && !o.path.length)
    }
    go(to, then) {
      this.free = true
      this.to = to
      this.path = route([this.x, this.z], to, this.grid, this.standing(), this.r)
      this.then = then || null
      this.face = null
      this.stuck = 0
    }
    walkTo(p) {
      this.free = true
      this.to = p
      this.path = [p]
      this.then = null
      this.face = null
    }
    line(pts, then) {
      this.free = false
      this.path = pts
      this.then = then || null
      this.face = null
      this.stuck = 0
    } // straight through a doorway
    // one step: try straight ahead, then a little to either side, and never closer to anyone than two bodies
    walk(dt) {
      const v = this.v * (this.hurry || 1)
      this.moving = false
      this.vx = this.vz = 0
      if (this.path.length) {
        let [tx, tz] = this.path[0],
          l = Math.hypot(tx - this.x, tz - this.z)
        while (
          this.free &&
          this.path.length > 1 &&
          (l < 0.12 || (l < 0.9 && clear([this.x, this.z], this.path[1], this.grid)))
        ) {
          this.path.shift()
          ;[tx, tz] = this.path[0]
          l = Math.hypot(tx - this.x, tz - this.z)
        }
        const d = Math.min(v * dt, l),
          aim = Math.atan2(tx - this.x, tz - this.z),
          others = agents.filter(
            (o) => o !== this && seen(o) && !o.inside && Math.hypot(o.x - this.x, o.z - this.z) < 4,
          )
        let best = null,
          bc = 1.9
        const stuckIn = this.grid[cell(this.x, this.z)]
        if (l < 0.004) {
          best = { a: 0, x: tx, z: tz }
        } else
          for (const a of this.free && others.length
            ? [0, 0.3, -0.3, 0.6, -0.6, 0.95, -0.95, 1.35, -1.35, 1.8, -1.8]
            : [0]) {
            const s = Math.sin(aim + a),
              c = Math.cos(aim + a),
              x = this.x + s * d,
              z = this.z + c * d
            if (
              this.free &&
              !stuckIn &&
              (a || this.off) &&
              (this.grid[cell(x, z)] ||
                (a && this.grid[cell(this.x + s * 0.45, this.z + c * 0.45)]))
            )
              continue
            let cost = Math.abs(a) * 0.62 - (a > 0 ? 0.05 : 0) + Math.abs(a - this.lean) * 0.12,
              ok = true
            for (const o of others) {
              const n = Math.hypot(o.x - x, o.z - z),
                was = Math.hypot(o.x - this.x, o.z - this.z)
              const near = this.r + o.r
              if (n < near && n <= was) {
                ok = false
                break
              }
              // where will we both be in the next second or so?
              const rx = o.x - x,
                rz = o.z - z,
                ux = o.vx - s * v,
                uz = o.vz - c * v,
                q = ux * ux + uz * uz,
                t =
                  this.free && q > 1e-6
                    ? clamp(
                        -(rx * ux + rz * uz) / q,
                        0,
                        Math.min(1.3, 0.25 + l / v + (this.path.length > 1 ? 1 : 0)),
                      )
                    : 0,
                m = Math.hypot(rx + ux * t, rz + uz * t)
              if (t > 0 && m < near + 0.1) cost += (near + 0.1 - m) * (1.9 - t) * 1.7
            }
            if (ok && cost < bc) {
              bc = cost
              best = { a, x, z }
            }
          }
        if (this.re > 0) this.re -= dt
        if (best) {
          if (best.a) this.off = true
          if (
            this.free &&
            this.off &&
            !(this.re > 0) &&
            (this.off = !clear([best.x, best.z], this.path[0], this.grid))
          ) {
            this.off = false
            this.re = 0.2
            const t = this.then
            const p = route([best.x, best.z], this.to, this.grid, this.standing(), this.r)
            if (p.length) this.path = p
            this.then = t
          }
          if (l > 0.02) this.want = Math.atan2(best.x - this.x, best.z - this.z) || 0
          if (Math.hypot(best.x - this.x, best.z - this.z) < 1e-5) this.want = this.want ?? aim
          this.vx = (best.x - this.x) / dt
          this.vz = (best.z - this.z) / dt
          this.x = best.x
          this.z = best.z
          this.lean = best.a
          this.moving = true
          this.step += Math.hypot(this.vx, this.vz) * dt
          if (best.a === 0 && d >= l - 1e-6) this.path.shift()
        }
        // no way on: ask, wait, then find another way round
        const pl = this.path.length
          ? Math.hypot(this.path[0][0] - this.x, this.path[0][1] - this.z) + this.path.length * 3
          : 0
        if (best && (this.last == null || pl < this.last - 0.01 || pl > this.last + 1.5)) {
          this.stuck = Math.max(0, this.stuck - dt * 2)
          this.last = pl
        } else this.stuck += dt
        if (!best) this.lean = 0
        if (this.stuck > 0.5)
          for (const o of others)
            if (
              ((o.plan && !o.busy) || (o.hero && this.busy)) &&
              !o.path.length &&
              Math.hypot(o.x - this.x, o.z - this.z) < 1.3 + this.r
            )
              makeWay(o, this)
        if (this.free && this.stuck > 0.9 && this.path.length) {
          this.stuck = 0.35
          const t = this.then,
            p = route([this.x, this.z], this.to, this.grid, others.concat(this.standing()), this.r)
          if (p.length) {
            this.path = p
            this.last = null
          }
          this.then = t
          this.tries = (this.tries || 0) + 1
          if (!this.hero && this.tries > 4 && !this.busy) {
            this.path = []
            this.then = null
            this.rest = 0.4
            this.tries = 0
            this.carry = null
          }
        }
      } else this.tries = 0
      if (!this.path.length) {
        this.last = null
        if (this.then) {
          const f = this.then
          this.then = null
          f()
        }
      }
      if (this.face != null && !this.path.length) this.want = this.face
      if (this.want != null)
        this.dir = turn(this.dir, this.want, 1 - Math.exp(-dt * (this.hero ? 9 : 11)))
      this.y = lerp(this.y, height(this.x, this.z), 1 - Math.exp(-dt * 18))
    }
  }
  // someone resting is in the way: they step aside to the nearest free place off that line
  function makeWay(o, by) {
    const a = Math.atan2(by.path[0]?.[0] - by.x || 0, by.path[0]?.[1] - by.z || 1)
    let best = null,
      bd = 1e9
    for (let i = 0; i < 16; i++)
      for (const r of [1.1, 1.7, 2.4]) {
        const t = (i / 16) * 6.283,
          x = o.x + Math.sin(t) * r,
          z = o.z + Math.cos(t) * r
        if (
          o.grid[cell(x, z)] ||
          agents.some(
            (p) => p !== o && seen(p) && Math.hypot(p.x - x, p.z - z) < p.r + o.r + 0.35,
          ) ||
          !clear([o.x, o.z], [x, z], o.grid)
        )
          continue
        const off = Math.abs((x - by.x) * Math.cos(a) - (z - by.z) * Math.sin(a)),
          c = r + Math.max(0, 1.3 - off) * 4
        if (c < bd) {
          bd = c
          best = [x, z]
        }
      }
    if (best) {
      o.walkTo(best)
      o.rest = Math.max(o.rest || 0, 1.5)
    }
  }

  /* ───────── AST-3R ───────── */
  // where the player left it, or the square; a spot it can no longer stand on becomes the nearest one it can
  const startAt = () =>
    !env.at
      ? [2.7, 3.4]
      : G.w[cell(env.at[0], env.at[1])]
        ? spot(nearest(env.at[0], env.at[1], G.w))
        : env.at.slice(0, 2)
  const hero = makeAster(R),
    me = new Walker(...startAt(), 3.3).as('wheels')
  me.hero = true
  hero.rotation.order = 'YXZ'
  me.dir = me.want = env.at?.[2] ?? 0.6
  scene.add(hero)
  const heroShade = F.shadow(0.95, 1.25)
  scene.add(heroShade)
  // where anything solid and wider than a post hides it, its shape shows through: teal dots on cream, that nothing in the town is coloured like
  const showing = (push, colour, dots) =>
    new THREE.ShaderMaterial({
      side: push ? THREE.DoubleSide : THREE.FrontSide,
      depthFunc: THREE.GreaterDepth,
      depthWrite: false,
      vertexShader: `${push ? 'attribute vec3 mit;' : ''}void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position${push ? '+mit*1.6' : ''},1.);gl_Position.z-=${((2 * 0.7) / CAM_FAR).toFixed(6)};}`,
      fragmentShader: `uniform float s;void main(){${dots ? 'vec2 q=mod(gl_FragCoord.xy/s,vec2(5.));if(length(q-2.5)>2.05)discard;' : ''}gl_FragColor=vec4(${colour},1.);}`,
      uniforms: { s: { value: 1 } },
    })
  const rim = showing(true, '1.,.96,.86', false),
    dots = showing(false, '.09,.42,.42', true)
  const dotted = []
  {
    const add = []
    hero.traverse((o) => {
      if (!o.kit) return
      const shell = o.children.find((c) => c.geometry?.attributes.mit)
      for (const [of, material, order] of [
        [shell, rim, -1.5],
        [o.body, dots, -1],
      ])
        if (of) {
          const m = new THREE.Mesh(of.geometry, material)
          m.renderOrder = order
          add.push([o, m])
        }
    })
    for (const [o, m] of add) {
      o.add(m)
      dotted.push(m)
    }
    for (const root of [town.root, country.root])
      root.traverse((o) => {
        if (o.isMesh && !o.material.transparent) o.renderOrder = -2
      })
    town.slim.traverse((o) => (o.renderOrder = 0))
  }
  let moodUntil = 0,
    lampUntil = 0
  const feel = (m, s = 2.2) => {
    hero.setMood(m)
    moodUntil = now + s
  }
  let now = 0

  /* ───────── the townspeople ───────── */
  const folk = []
  function person(id, x, z, o = {}) {
    const spec = People.CAST[id],
      w = new Walker(x, z, o.v || 1.35)
    if (spec.chair) w.as('wheels')
    if (o.push) {
      w.as('push')
      w.push = PUSH[o.push]()
      scene.add(w.push)
    }
    w.id = id
    w.spec = spec
    w.fig = F.person(spec)
    w.yOff = o.y
    w.home = [x, z]
    w.dir = w.want = w.face = o.face ?? YAW
    w.blink = Math.random() * 3
    w.waveT = 0
    w.cool = 0
    w.rest = o.rest || 0
    w.plan = o.plan || null
    w.shade = 1
    w.lit = lit(x, z)
    w.age = Math.random() * 9
    scene.add(w.fig)
    folk.push(w)
    return w
  }
  // what people push about town, made like AST-3R and the buildings, out of solid shapes
  const pushed = (f) => {
      const g = new THREE.Group(),
        b = new Kit()
      f(b)
      g.add(R.build(b, { cast: false }))
      g.wheels = []
      return g
    },
    wheel = (g, x, y, z, r, c, ink) => {
      const k = new Kit()
      k.push().ry(Math.PI / 2)
      k.slab(disc(r, 16), -0.035, 0.035, { c, ink, edge: 0, w: 0.8 })
      k.slab(disc(r * 0.62, 14), -0.045, 0.045, { c: '#fffaf0', ink, edge: 0, flat: 1 })
      for (let i = 0; i < 3; i++) {
        k.push().rz((i * Math.PI) / 3)
        k.box(0, -r * 0.7, 0, 0.035, r * 1.4, 0.1, { c, ink, flat: 1 })
        k.pop()
      }
      k.pop()
      const m = R.build(k, { cast: false })
      m.position.set(x, y, z)
      m.r = r
      g.add(m)
      g.wheels.push(m)
    }
  const PUSH = {
    pram() {
      const T = '#7cc7e8',
        D = '#4e9cc4',
        I = '#16335c',
        g = pushed((k) => {
          for (const s of [-1, 1]) {
            k.rod([s * 0.2, 0.2, -0.24], [s * 0.17, 0.62, 0.16], 0.026, 5, {
              c: '#6d8490',
              ink: '#13212c',
              w: 0.6,
            })
            k.rod([s * 0.2, 0.2, 0.3], [s * 0.17, 0.62, -0.12], 0.026, 5, {
              c: '#6d8490',
              ink: '#13212c',
              w: 0.6,
            })
            k.rod([s * 0.2, 0.62, -0.3], [s * 0.2, 1.02, -0.62], 0.026, 5, {
              c: '#6d8490',
              ink: '#13212c',
              w: 0.6,
            })
          }
          k.rod([-0.22, 1.02, -0.62], [0.22, 1.02, -0.62], 0.036, 6, {
            c: '#a5642f',
            ink: '#5e3112',
            w: 0.7,
          })
          k.soft(0, 0.72, 0.02, 0.25, 0.2, 0.42, 0.55, {
            c: T,
            ink: I,
            n: 16,
            m: 8,
            at: (x, y) => (y > 0.45 ? '#fff6ee' : y < -0.5 ? D : T),
          })
          k.push().move(0, 0.84, 0.2).rx(0.25)
          k.soft(0, 0.08, 0, 0.265, 0.27, 0.25, 0.8, { c: D, ink: I, n: 14, m: 8 })
          k.pop()
          k.ball(0, 0.94, -0.06, 0.12, { c: '#c98a5e', ink: '#532a15', n: 10, m: 6, w: 0.7 })
          k.ball(0, 0.99, -0.03, 0.115, { c: '#fbd05a', ink: '#7d4a0c', n: 10, m: 6, w: 0.6 })
          k.soft(0, 0.88, -0.24, 0.2, 0.07, 0.17, 0.6, {
            c: '#fbd05a',
            ink: '#7d4a0c',
            n: 12,
            m: 6,
            w: 0.7,
          })
        })
      for (const s of [-1, 1]) {
        wheel(g, s * 0.235, 0.17, -0.26, 0.17, '#2c3a44', '#13212c')
        wheel(g, s * 0.235, 0.17, 0.3, 0.17, '#2c3a44', '#13212c')
      }
      return g
    },
    cart() {
      const g = pushed((k) => {
        k.box(0, 0.34, 0.02, 0.62, 0.3, 0.86, { c: '#4fb0a6', ink: '#174b48', tc: '#a5642f' })
        for (const s of [-1, 1])
          k.rod([s * 0.22, 0.5, -0.38], [s * 0.22, 0.98, -0.8], 0.032, 6, {
            c: '#a5642f',
            ink: '#5e3112',
            w: 0.7,
          })
        k.rod([-0.24, 0.98, -0.8], [0.24, 0.98, -0.8], 0.036, 6, {
          c: '#a5642f',
          ink: '#5e3112',
          w: 0.7,
        })
        k.box(0, 0, -0.3, 0.08, 0.34, 0.08, { c: '#a5642f', ink: '#5e3112', w: 0.7 })
        for (const [x, y, z, s] of [
          [-0.13, 0.6, 0.2, 0.62],
          [0.15, 0.6, 0.1, 0.6],
          [-0.02, 0.6, -0.2, 0.62],
        ]) {
          k.push().move(x, y, z).size(s)
          k.lathe(
            0,
            0,
            0,
            [
              [0.3, 0],
              [0.36, 0.12],
              [0.34, 0.36],
              [0.22, 0.5],
              [0.27, 0.6],
            ],
            11,
            { c: '#e8ccb0', ink: '#4a2114', w: 0.8 },
          )
          k.pop()
        }
      })
      for (const s of [-1, 1]) wheel(g, s * 0.37, 0.27, 0.14, 0.27, '#d39351', '#5e3112')
      return g
    },
  }
  const K = town.keepers,
    ST = town.stalls
  person('pizza', ...K.pizza, { face: ST.pizza.f.a + 0.35 })
  person('fabric', ...K.fabric, { face: ST.fabric.f.a - 0.2 })
  person('juice', K.juice[0], K.juice[1], { y: K.juice[2], face: YAW - 0.5 })
  person('produce', ...K.produce, { face: ST.produce.f.a - 0.2 })
  const ada = person('ada', ...K.ada, { face: 0.45, v: 1.6, rest: 7, plan: 'ada' })
  person('walker1', 5.0, -7.6, { plan: 'stroll', v: 1.4, push: 'cart' })
  person('walker2', -3.0, 9.2, { plan: 'stroll', rest: 2, v: 1.25, push: 'pram' })
  person('walker3', 12.6, 3.8, { plan: 'stroll', rest: 0.5, v: 1.85 })
  person('walker4', 4.0, 3.9, { plan: 'stroll', rest: 0.2, v: 1.9 })
  person('walker5', -9.3, -1.0, { plan: 'stroll', rest: 1, v: 1.05 })
  const DOORS = ['bakery', 'pizza', 'fabric']
  const pick = (a) => a[(Math.random() * a.length) | 0]
  // not left standing where someone has to pass: doorways, counters, the bridge
  const onWay = (w) =>
    !Object.values(ST).some((s) => Math.hypot(s.stand[0] - w.x, s.stand[1] - w.z) < 1.4) &&
    !(w.x > BRIDGE.x0 - 1 && w.x < BRIDGE.x1 + 1 && Math.abs(w.z - BRIDGE.z) < 2)
  const free = (p, w, m0 = 0.9) =>
    agents.every((o) => {
      const m = m0 + w.r
      return (
        o === w ||
        !seen(o) ||
        (Math.hypot(o.x - p[0], o.z - p[1]) > m &&
          !(o.path.length && o.to && Math.hypot(o.to[0] - p[0], o.to[1] - p[1]) < m))
      )
    })
  const doorFree = (id, w) => {
    const d = town.doors[id],
      s = ST[id]
    return (
      target !== id &&
      (!d.user || d.user === w) &&
      Math.hypot(me.x - s.stand[0], me.z - s.stand[1]) > 1.9
    )
  }
  function through(id, w, inside) {
    // in at a door, a while inside, out again when nobody is on the step
    const s = ST[id],
      d = town.doors[id]
    if (!doorFree(id, w)) {
      w.rest = 0.5
      return
    }
    const deep = [s.door[0] + Math.sin(s.face) * 0.8, s.door[1] + Math.cos(s.face) * 0.8]
    d.user = w
    d.to = 1
    w.busy = true
    w.face = s.face
    w.at = { p: s.door, y: height(...s.stand), a: s.face + Math.PI, w: s.dw, h: s.dh }
    later(
      () =>
        w.line([[...s.door], deep], () => {
          w.fig.visible = false
          w.inside = id
          d.to = 0
          d.user = null
          w.rest = inside
          const leave = () => {
            if (!doorFree(id, w) || !free(s.stand, w, 0.86)) {
              w.rest = 0.4
              w.next = leave
              return
            }
            d.user = w
            d.to = 1
            w.rest = 9
            later(() => {
              if (!free(s.stand, w, 0.5)) {
                d.to = 0
                d.user = null
                w.next = leave
                w.rest = 0.6
                return
              }
              w.fig.visible = true
              w.inside = null
              w.dir = w.want = s.face + Math.PI
              w.line([[...s.door], [...s.stand]], () => {
                d.to = 0
                d.user = null
                w.at = null
                w.busy = false
                w.rest = 0
              })
            }, 0.3)
          }
          w.next = leave
        }),
      0.34,
    )
  }
  function call(w, id, then) {
    const k = folk.find((f) => f.id === id),
      p = town.serve[id]
    if (!free(p, w)) {
      w.rest = 0.6
      return false
    }
    w.go(p, () => {
      w.face = Math.atan2(k.x - w.x, k.z - w.z)
      then(k)
    })
    return true
  }
  let lastSpot = new Map()
  function plan(w) {
    if (w.next) {
      const f = w.next
      w.next = null
      f()
      return
    }
    if (w.plan === 'stroll') {
      const r = Math.random()
      if (r < 0.34 && !w.push) {
        const id = pick(DOORS)
        if (doorFree(id, w) && free(ST[id].stand, w))
          w.go([...ST[id].stand], () => through(id, w, 2.5 + Math.random() * 4))
        else w.rest = 0.3
      } else if (r < 0.6) {
        const id = pick(['juice', 'produce', 'pizza', 'fabric'])
        call(w, id, (k) => {
          w.rest = 3 + Math.random() * 3
          k.waveT = 1.4
        })
      } else {
        const o = town.spots.filter(
          (b) =>
            lastSpot.get(w) !== b &&
            free(b, w, 1.15) &&
            !w.grid[cell(...b)] &&
            Math.hypot(b[0] - w.x, b[1] - w.z) < 19,
        )
        if (!o.length) {
          w.rest = 0.5
          return
        }
        const b = pick(o)
        lastSpot.set(w, b)
        w.go([...b], () => {
          w.face = YAW + (Math.random() - 0.5) * 2
          w.rest = 2 + Math.random() * 4
        })
      }
    } else if (w.plan === 'ada') {
      // Ada takes bread round to the other stalls
      if (room === 'bakery') return void (w.rest = 1)
      if (!w.carry) {
        if (doorFree('bakery', w) && free(ST.bakery.stand, w)) {
          w.carry = 'soon'
          w.go([...ST.bakery.stand], () => {
            through('bakery', w, 2)
            if (!w.busy) w.carry = null
          })
        } else w.rest = 0.8
      } else {
        w.carry = 'bread'
        const id = pick(['juice', 'produce', 'pizza', 'fabric'])
        call(w, id, (k) => {
          w.rest = 2.2
          w.next = () => {
            w.carry = null
            k.waveT = 1.6
            w.waveT = 1.2
            w.rest = 1.6
            w.next = () =>
              w.go([...K.ada], () => {
                w.face = 0.45
                w.rest = 6 + Math.random() * 4
              })
          }
        })
      }
    }
  }

  /* ───────── doors, taps and going in ───────── */
  let room = null,
    busy = false,
    doorway = false, // on its way through a door
    going = false, // on its way in, when the view turns by itself and not by the player
    target = null,
    used = false,
    stall = null
  const ring = (() => {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        uniforms: { k: { value: 0 } },
        vertexShader:
          'varying vec2 vU;void main(){vU=uv*2.-1.;vec4 p=modelViewMatrix*vec4(position,1.);p.z+=.1;gl_Position=projectionMatrix*p;}',
        fragmentShader:
          'uniform float k;varying vec2 vU;void main(){float r=length(vU),R=mix(.35,.8,k);float a=smoothstep(.17,.13,abs(r-R));float b=smoothstep(.085,.05,abs(r-R));gl_FragColor=vec4(mix(vec3(.29,.13,.09),vec3(1.,.99,.95),b),a*(1.-k*k));}',
      }),
    )
    m.renderOrder = 2
    m.visible = false
    scene.add(m)
    return m
  })()
  let ringT = 9
  const mark = (x, z) => {
    ring.position.set(x, height(x, z) + 0.04, z)
    ring.visible = true
    ringT = 0
  }
  const iris = $('iris')
  function wipe(from, to, at, ms) {
    return new Promise((ok) => {
      const t0 = performance.now(),
        far = Math.hypot(V.W, V.H)
      iris.hidden = false
      const f = () => {
        const t = Math.min(1, (performance.now() - t0) / (calm ? 90 : ms)),
          r = lerp(from, to, ease(t)) * far
        iris.style.background = `radial-gradient(circle at ${at.x}px ${at.y}px,transparent ${r}px,#3a2118 ${r + 1.5}px)`
        if (t < 1) requestAnimationFrame(f)
        else {
          if (to >= 1) iris.hidden = true
          ok()
        }
      }
      f()
    })
  }
  const wait = (ms) => new Promise((r) => setTimeout(r, ms))
  // The square's stones by name: once round, ringing every one (TG-15).
  function lap(id) {
    // a stone at a time, so that going round someone never cuts the lap short
    const way = games.get(id).live.lap(me.x, me.z),
      on = (i) => i < way.length && me.go(way[i], () => on(i + 1))
    target = null
    on(0)
  }
  // A tiny touch goes off at once, wherever AST-3R is, and AST-3R looks (TG-14).
  function touch(id) {
    const { at, live } = games.get(id),
      heard = $('heard')
    if (!me.path.length) me.face = Math.atan2(at.x - me.x, at.z - me.z)
    const said = live.touch(me)
    // the same words again are said again: to a screen reader they are new
    if (said) heard.textContent = heard.textContent === said ? `${said}\u00a0` : said
  }
  // A tiny touch's opening line, over it while AST-3R is beside it and nobody has set it off yet (TG-27). The town's own hint and
  // people's names go first: one thing at a time.
  let opening = null,
    lineW = 0,
    lineH = 0,
    lineUp = 0, // how far it is lifted, to be clear of AST-3R
    lineGap = 0 // one fades before the next comes
  function sayOpening(dt) {
    const node = $('opening'),
      quiet = !room && !busy && !tagOf.size && $('hint').classList.contains('gone'),
      near = quiet ? games.beside(me, opening) : null,
      g = near === opening || (!opening && lineGap <= 0) ? near : null,
      fresh = g !== opening
    lineGap = opening ? 0.6 : lineGap - dt
    if (fresh) {
      opening = g
      node.classList.toggle('gone', !g)
      if (g) {
        node.textContent = g.opening
        lineW = node.offsetWidth
        lineH = node.offsetHeight
      }
    }
    if (!g) {
      // It is always there to a screen reader, which reads what is put in it; faded, there is nothing in it to find.
      if (lineGap <= 0 && node.textContent) node.textContent = ''
      return
    }
    const p = onScreen(g.at.x, g.at.y + g.high + 0.25, g.at.z),
      foot = onScreen(me.x, me.y, me.z),
      head = onScreen(me.x, me.y + 1.9, me.z).y - 6
    p.x = clamp(p.x, lineW / 2 + 8, V.W - lineW / 2 - 8)
    const hides = Math.abs(p.x - foot.x) < lineW / 2 + 24 && p.y > head && p.y - lineH < foot.y + 6,
      up = hides ? p.y - head : 0
    lineUp = fresh ? up : lerp(lineUp, up, 1 - Math.exp(-dt * 9))
    p.y = clamp(p.y - lineUp, lineH + 66, V.H - 80)
    node.style.transform = `translate(${p.x.toFixed(1)}px,${p.y.toFixed(1)}px) translate(-50%,-100%)`
  }
  function touchFirst() {
    if (!used) {
      used = true
      $('hint').classList.add('gone')
      // someone new to the town who hasn't found it by then is told once that the view turns
      if (env.newcomer)
        later(() => {
          if (turned || room || busy) return
          $('hint').textContent = 'Drag to look around'
          $('hint').classList.remove('gone')
          later(() => $('hint').classList.add('gone'), 5)
        }, 7)
    }
  }
  function visit(id) {
    const s = placeOf(id)
    target = id
    mark(...s.stand)
    feel('curious', 0.9)
    me.go(s.stand, () => {
      if (target === id) enter(id)
    })
  }
  async function enter(id) {
    if (busy) return
    const dr = town.doors[id]
    if (dr?.user && dr.user !== me) {
      // someone is coming out: roll back off the step, and go in once they're through
      const s = town.stalls[id],
        o = [1.9, 2.4, 3]
          .flatMap((r) =>
            [0.7, -0.7, 1.2, -1.2, 0].map((a) => [
              s.door[0] - Math.sin(s.face + a) * r * 1.2,
              s.door[1] - Math.cos(s.face + a) * r * 1.2,
            ]),
          )
          .find(
            (p) =>
              !G.w[cell(...p)] &&
              agents.every((q) => q === me || !seen(q) || Math.hypot(q.x - p[0], q.z - p[1]) > 1.3),
          )
      me.go(o || [2.7, 3.4], () => {
        me.face = s.face
      })
      const again = () => {
        if (target !== id || busy || room) return
        if (dr.user) later(again, 0.25)
        else
          me.go(s.stand, () => {
            if (target === id) enter(id)
          })
      }
      later(again, 0.5)
      return
    }
    busy = true
    me.path = []
    const s = placeOf(id),
      d = town.doors[id]
    me.face = s.face
    // From here on the player doesn't turn it. Gone in from behind the shop, the view comes round until its door shows.
    going = true
    drag = pinch = null
    V.spin = 0
    const yaw = V.to ?? V.yaw,
      off = near0(YAW + yaw - (s.face + Math.PI)),
      most = 0.85
    if (!isGame(id) && Math.abs(off) > most) {
      turnTo(yaw - off + Math.sign(off) * most)
      await wait(calm ? 0 : 520)
    }
    await wait(180)
    const y = height(...s.stand) + 1
    if (d) {
      d.user = me
      d.to = 1
      await wait(260)
      doorway = true
      me.line([
        [s.door[0], s.door[1]],
        [s.door[0] + Math.sin(s.face) * 0.9, s.door[1] + Math.cos(s.face) * 0.9],
      ])
      zoomTo = 1
      await wait(430)
    } else {
      feel('glad', 1.4)
      const k = folk.find((f) => f.id === id)
      if (k) k.waveT = 1.5
      zoomTo = 1
      await wait(620)
    }
    await wipe(1, 0, onScreen(s.door[0], y, s.door[1]), 520)
    if (id === 'bakery') {
      ada.held = ada.fig.visible
      ada.fig.visible = false
    }
    openRoom(id)
    going = false
    await wipe(0, 1, { x: V.W / 2, y: V.H * 0.5 }, 520)
    busy = false
  }
  async function leave() {
    if (busy || !room) return
    busy = true
    const id = room,
      s = placeOf(id),
      d = town.doors[id]
    await wipe(1, 0, { x: V.W / 2, y: V.H * 0.5 }, 420)
    closeRoom()
    if (id === 'bakery') {
      ada.fig.visible = ada.held || !ada.inside
    }
    if (d) {
      d.to = 1
      d.a = 1
      doorway = true
      me.x = s.door[0] + Math.sin(s.face) * 0.7
      me.z = s.door[1] + Math.cos(s.face) * 0.7
      me.dir = me.want = s.face + Math.PI
    }
    aim()
    stepAll(0.016)
    await wipe(0, 1, onScreen(s.door[0], height(...s.stand) + 1, s.door[1]), 520)
    zoomTo = 0
    if (d) {
      me.line([[s.stand[0], s.stand[1]]], () => {
        doorway = false
        d.to = 0
        d.user = null
        me.face = YAW + V.yaw
        feel('glad', 1.8)
        busy = false
      })
    } else {
      me.face = YAW + V.yaw
      feel('glad', 1.6)
      busy = false
    }
    target = null
    last = 0
  }
  let zoomTo = 0,
    idle = 0

  /* rooms */
  const cvR = $('room-art')
  let roomT = 0
  function openRoom(id) {
    room = id
    env.onRoom?.(STALL_OF[id] ?? null)
    keys.clear()
    $('view').inert = $('doors').hidden = true // the town is behind it
    $('room').hidden = false
    showUsual()
    $('room').className = built(id) ? 'live' : ''
    if (built(id)) {
      $('card').hidden = true
      openStall(id)
    } else {
      $('card').hidden = false
      $('who').textContent = People.CAST[id].name
      $('line').textContent = 'This game isn’t built yet'
      paintRoom()
    }
  }
  function closeRoom() {
    stall?.stop()
    stall = null
    if (isGame(room)) games.show(room)
    $('live').replaceChildren()
    $('room').hidden = true
    $('view').inert = $('doors').hidden = false
    room = null
    showUsual()
    env.onRoom?.(null)
  }
  function paintRoom() {
    if (room && !built(room))
      Rooms.draw(cvR, room, People.CAST[room], {
        phi: 0,
        mood: 'glad',
        wave: roomT < 2.4,
        t: roomT,
        blink: roomT % 3.4 > 3.26,
      })
  }
  // a built stall, running inside the town. Its part is usually loaded by now; until it is, a small wheel turns
  async function openStall(id) {
    const box = page.createElement('div')
    box.className = 'stall'
    $('live').replaceChildren(box)
    const here = () => room === id && box.isConnected
    $('busy').hidden = false
    try {
      const s = await (isGame(id) ? env.openGame(id, box) : env.openStall(STALL_OF[id], box))
      if (!here()) {
        s.stop()
        return
      }
      stall = s
    } catch (e) {
      if (here()) env.onStallFailed(e, () => here() && openStall(id))
    } finally {
      if (here()) $('busy').hidden = true
    }
  }

  // the same doors for a keyboard or a screen reader, by name (GF-31)
  for (const id in town.stalls) {
    const b = page.createElement('button')
    b.type = 'button'
    b.textContent = env.nameOf(STALL_OF[id]) + (built(id) ? '' : ', not built yet')
    b.onclick = () => {
      if (busy || room || env.isBusy()) return
      touchFirst()
      visit(id)
    }
    $('doors').append(b)
  }
  for (const { id, name, stand } of games.list) {
    const b = page.createElement('button')
    b.type = 'button'
    b.textContent = name
    b.onclick = () => {
      if (busy || room || env.isBusy()) return
      touchFirst()
      if (stand) visit(id)
      else if (games.get(id).live.touch) touch(id)
      else lap(id)
    }
    $('doors').append(b)
  }
  // A tap on someone only shows their name (TS-47), so a screen reader is told the names all at once.
  $('people').textContent = `People here: ${folk.map((f) => f.spec.name).join(', ')}.`

  /* taps, turning and zooming */
  const ptr = new Map()
  let drag = null,
    pinch = null,
    turned = false
  const view = $('view')
  /** The player has turned the view, so nothing needs to say that it turns. */
  const found = () => {
    touchFirst()
    turned = true
    $('hint').classList.add('gone')
  }
  const rayAt = (sx, sy) => {
    const o = new THREE.Vector3((sx / V.W) * 2 - 1, 1 - (sy / V.H) * 2, -1).unproject(cam),
      d = new THREE.Vector3(0, 0, -1).transformDirection(cam.matrixWorld)
    return { o, d }
  }
  // is a building or a tree in front of that point of the ray?
  const covered = (o, d, far) => {
    for (let t = (9.5 - o.y) / d.y; t < far - 0.3; t += 0.2)
      if (town.shades.some((s) => inShape(s, o.x + d.x * t, o.y + d.y * t, o.z + d.z * t)))
        return true
    return false
  }
  function tap(sx, sy) {
    if (busy || room) return
    touchFirst()
    // someone standing there?
    let best = null,
      bw = null,
      bd = 1e9
    const near = (x, y, z, w, h, f, who) => {
      const p = onScreen(x, y, z),
        q = onScreen(x, y + h, z)
      if (sx > p.x - w * V.ppu && sx < p.x + w * V.ppu && sy < p.y + 6 && sy > q.y - 4) {
        const d = Math.abs(sx - p.x) + Math.abs(sy - (p.y + q.y) / 2) * 0.5
        if (d < bd) {
          bd = d
          best = f
          bw = who
        }
      }
    }
    near(
      me.x,
      me.y,
      me.z,
      0.55,
      1.35,
      () => {
        feel('glad', 1.8)
      },
      me,
    )
    for (const w of folk)
      if (w.fig.visible)
        near(
          w.x,
          w.yOff ?? w.y,
          w.z,
          0.42,
          1.95,
          () => {
            if (w.id === 'juice' || w.id === 'produce') return visit(w.id)
            w.waveT = 1.8
            w.said = 2.6
            if (w.plan && !w.busy && onWay(w)) w.hold = 1.8
            me.path = []
            me.then = null
            target = null
            const a = Math.atan2(w.x - me.x, w.z - me.z)
            me.face = a
            feel('curious', 1.6)
          },
          w,
        )
    const { o, d } = rayAt(sx, sy)
    let hit = null,
      ht = 1e9
    // more: how much bigger than it is a thing counts, on every side
    const at = (id, B, more = 0) => {
      const low = (B.y ?? 0) - more,
        c = Math.cos(B.a),
        n = Math.sin(B.a),
        X = o.x - B.x,
        Z = o.z - B.z
      let a = -1e9,
        b = 1e9
      for (const [p, q, lo, hi] of [
        [X * c - Z * n, d.x * c - d.z * n, -B.w - more, B.w + more],
        [o.y, d.y, low, low + B.h + 2 * more],
        [X * n + Z * c, d.x * n + d.z * c, -B.d - more, B.d + more],
      ]) {
        const t1 = (lo - p) / q,
          t2 = (hi - p) / q
        a = Math.max(a, Math.min(t1, t2))
        b = Math.min(b, Math.max(t1, t2))
      }
      if (a < b && a < ht && !(isGame(id) && covered(o, d, a))) {
        ht = a
        hit = id
      }
    }
    const boxes = games.list.flatMap((g) =>
      (g.live.boxes?.() ?? (g.box ? [g.box] : [])).map((b) => [g.id, b]),
    )
    for (const s of Object.values(town.stalls)) at(s.id, s.box)
    for (const [id, b] of boxes) at(id, b)
    // Nothing right under the finger: then a game near enough to it, so that a small one is as big to touch as a finger
    // needs it (GF-31).
    if (!hit && !best) {
      const half = 24 / V.ppu
      for (const [id, b] of boxes) at(id, b, Math.max(0, half - Math.min(b.w, b.d, b.h / 2)))
    }
    // the nearer one gets the tap: a person behind a stall doesn't
    if (
      best &&
      !(
        hit &&
        bw &&
        (bw.x - o.x) * d.x + ((bw.yOff ?? bw.y) + 1 - o.y) * d.y + (bw.z - o.z) * d.z > ht + 0.9
      )
    )
      return best()
    if (hit) return placeOf(hit).stand ? visit(hit) : touch(hit)
    let x, z
    for (const h of [1, 0.8, 0.6, 0.45, 0.3, 0.15, 0]) {
      const t = (h - o.y) / d.y
      x = o.x + d.x * t
      z = o.z + d.z * t
      if (height(x, z) >= h - 0.1) break
    }
    // on a building or a tower: what counts is its foot, not the ground hidden behind it
    {
      const t0 = (9.5 - o.y) / d.y,
        t1 = (0.2 - o.y) / d.y
      for (let t = t0; t < t1; t += 0.2) {
        const X = o.x + d.x * t,
          Y = o.y + d.y * t,
          Z = o.z + d.z * t,
          b = town.shades.find((s) => s.r == null && s.y1 - s.y0 > 1.5 && inShape(s, X, Y, Z))
        if (b) {
          const m = Math.min(b.w, b.d)
          x = b.x + Math.sin(YAW + V.yaw) * m * 1.27
          z = b.z + Math.cos(YAW + V.yaw) * m * 1.27
          break
        }
      }
    }
    const rang = games.tapped(x, z),
      p = G.w[cell(x, z)] ? spot(nearest(x, z, G.w)) : [x, z]
    if (Math.hypot(p[0] - me.x, p[1] - me.z) < 0.5) {
      me.path = []
      me.then = target = null
      me.face = Math.atan2(x - me.x, z - me.z)
      feel(rang ? 'glad' : 'puzzled', 1.5)
      return
    }
    target = null
    mark(...p)
    me.go(p, () => {})
    if (me.path.length) feel('calm', 0)
  }
  // One finger turns the view, all the way round if the player likes: a swipe across the screen is about a third of the way. A
  // touch that hardly moves is a tap. Two fingers zoom, and turn it too.
  const apartNow = () => {
    const [a, b] = [...ptr.values()]
    return { d: Math.hypot(a.x - b.x, a.y - b.y), a: Math.atan2(b.y - a.y, b.x - a.x) }
  }
  /** Two fingers count from where they are, each time there are two again. */
  const grip = () => {
    if (ptr.size !== 2) return null
    const { d, a } = apartNow()
    return { d: Math.max(d, 1) / V.zoom, a }
  }
  const pull = () => 2.9 / clamp(V.W, 360, 900)
  view.addEventListener('pointerdown', (e) => {
    view.setPointerCapture?.(e.pointerId)
    ptr.set(e.pointerId, { x: e.clientX, y: e.clientY })
    e.preventDefault()
    if (going) return
    V.spin = 0
    V.to = null
    drag =
      ptr.size === 1
        ? { x: e.clientX, y: e.clientY, yaw: V.yaw, far: false, at: e.clientX, t: e.timeStamp }
        : null
    pinch = grip()
  })
  view.addEventListener('pointermove', (e) => {
    const p = ptr.get(e.pointerId)
    if (!p) return
    p.x = e.clientX
    p.y = e.clientY
    if (going) return
    if (ptr.size === 2 && pinch) {
      const { d, a } = apartNow()
      V.zoom = clamp(d / pinch.d, 0.5, 1.9)
      V.yaw += near0(a - pinch.a)
      pinch.a = a
      found()
      return
    }
    if (!drag) return
    const dx = e.clientX - drag.x,
      dy = e.clientY - drag.y
    if (!drag.far && Math.hypot(dx, dy) > 11) {
      drag.far = true
      // it starts from here, so that the view doesn't jump
      drag.x = drag.at = e.clientX
      drag.t = e.timeStamp
      return
    }
    if (!drag.far) return
    V.yaw = drag.yaw - (e.clientX - drag.x) * pull()
    const ms = e.timeStamp - drag.t
    if (ms > 8) {
      V.spin = lerp(V.spin, (-(e.clientX - drag.at) * pull() * 1000) / ms, 0.45)
      drag.at = e.clientX
      drag.t = e.timeStamp
    }
  })
  const up = (e) => {
    const had = ptr.delete(e.pointerId)
    if (had && drag && !drag.far && e.type === 'pointerup') tap(e.clientX, e.clientY)
    if (drag?.far) {
      found()
      // held still before letting go: it stays where it is
      V.spin =
        calm || e.type !== 'pointerup' || e.timeStamp - drag.t > 90 ? 0 : clamp(V.spin, -5, 5)
    }
    drag = null
    pinch = going ? null : grip()
  }
  view.addEventListener('pointerup', up)
  view.addEventListener('pointercancel', up)
  view.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault()
      V.zoom = clamp(V.zoom * Math.exp(-e.deltaY * 0.0012), 0.5, 1.9)
    },
    { passive: false },
  )
  $('usual').addEventListener('click', () => {
    if (!going) turnTo(0)
  })
  // keys: arrows walk, for a keyboard, and with Shift the left and right ones turn the view
  const keys = new Set(),
    from = (e) => e.composedPath()[0] // the button inside the town, not the town
  addEventListener('keydown', (e) => {
    if (
      /^Arrow/.test(e.key) &&
      !room &&
      !env.isBusy() &&
      !from(e)?.closest?.('input,button,[role=dialog]')
    ) {
      e.preventDefault()
      if (e.shiftKey) {
        keys.clear() // it was walking until Shift came down
        const way = { ArrowLeft: -1, ArrowRight: 1 }[e.key],
          to = V.to ?? V.yaw
        // held down, it goes on turning, never so far ahead that the short way is the other one
        if (!way || going || (e.repeat && (calm || Math.abs(to - V.yaw) > 0.5))) return
        found()
        turnTo(to + (way * Math.PI) / 8)
        return
      }
      touchFirst()
      keys.add(e.key)
    }
  })
  addEventListener('keydown', (e) => {
    if (
      e.key === 'Enter' &&
      !e.repeat && // held on a button that has gone, it is still that button's
      !room &&
      !busy &&
      !env.isBusy() &&
      (from(e) === page.body || from(e) === host || from(e) === view)
    ) {
      const n = [...Object.values(town.stalls), ...games.list].find(
        (s) => s.stand && Math.hypot(s.stand[0] - me.x, s.stand[1] - me.z) < 1.6,
      )
      if (n) visit(n.id)
    }
  })
  addEventListener('keyup', (e) => keys.delete(e.key))
  addEventListener('blur', () => keys.clear())
  document.addEventListener('visibilitychange', () => keys.clear())

  /* ───────── each frame ───────── */
  const tags = $('tags'),
    tagOf = new Map()
  function stepAll(dt) {
    now += dt
    turnStep(dt)
    if (keys.size && !busy) {
      const r = (keys.has('ArrowRight') ? 1 : 0) - (keys.has('ArrowLeft') ? 1 : 0),
        u = (keys.has('ArrowUp') ? 1 : 0) - (keys.has('ArrowDown') ? 1 : 0),
        a = YAW + V.yaw
      if (r || u) {
        const dx = r * Math.cos(a) - u * Math.sin(a),
          dz = -r * Math.sin(a) - u * Math.cos(a),
          l = Math.hypot(dx, dz),
          to = [me.x + (dx / l) * 0.4, me.z + (dz / l) * 0.4]
        target = null
        if (!G.w[cell(...to)]) me.walkTo(to)
        else
          for (const t of [
            [to[0], me.z],
            [me.x, to[1]],
          ])
            if (!G.w[cell(...t)]) {
              me.walkTo(t)
              break
            }
      }
    }
    for (let i = 0; i < timers.length; i++)
      if ((timers[i][0] -= dt) <= 0) {
        const f = timers.splice(i--, 1)[0][1]
        f()
      }
    {
      const ox = me.x,
        oz = me.z,
        od = me.dir
      let l = 0,
        a = [me.x, me.z]
      for (const p of me.path) {
        l += Math.hypot(p[0] - a[0], p[1] - a[1])
        a = p
      }
      me.hurry = lerp(me.hurry || 1, l > 4.5 ? 1.36 : 1, 1 - Math.exp(-dt * 3))
      me.walk(dt)
      const dx = me.x - ox,
        dz = me.z - oz,
        go = dx * Math.sin(me.dir) + dz * Math.cos(me.dir),
        e = 0.34,
        s = Math.sin(me.dir),
        c = Math.cos(me.dir),
        slope = clamp(
          (height(me.x + s * e, me.z + c * e) - height(me.x - s * e, me.z - c * e)) / (2 * e),
          -0.25,
          0.25,
        )
      me.tip = lerp(me.tip || 0, -Math.atan(slope), 1 - Math.exp(-dt * 10))
      if (lampUntil && now > lampUntil) {
        lampUntil = 0
        hero.setLamp(0.16)
      }
      if (moodUntil && now > moodUntil) {
        moodUntil = 0
        hero.setMood('calm')
      }
      hero.position.set(me.x, me.y + 0.03, me.z)
      hero.rotation.set(me.tip, me.dir, 0)
      hero.pose(now, dt, {
        moving: me.moving,
        speed: me.v,
        go,
        turn: Math.atan2(Math.sin(me.dir - od), Math.cos(me.dir - od)),
      })
      heroShade.position.set(me.x, me.y + 0.035, me.z)
      heroShade.rotation.y = me.dir
    }
    const yaw = YAW + V.yaw
    dots.uniforms.s.value = dpr
    for (const m of dotted) m.visible = !doorway // the wall it is passing through doesn't count
    // redraw at most a few people a frame, taking turns, so a busy square never makes it stutter
    let budget = 3
    if (folk.length) folk.push(folk.shift())
    for (const w of folk) {
      if (w.said > 0) w.said -= dt
      if (w.waveT > 0) w.waveT -= dt
      if (w.moodT > 0) w.moodT -= dt
      if (w.cool > 0) w.cool -= dt
      w.blink -= dt
      if (w.blink < -0.14) w.blink = 2 + Math.random() * 3.5
      if (w.hold > 0) {
        w.hold -= dt
        w.vx = w.vz = 0
        w.moving = false
      } else {
        w.walk(dt)
        if (w.plan && !w.path.length && !w.then && (w.rest -= dt) <= 0 && (!w.busy || w.next))
          plan(w)
      }
      const dm = Math.hypot(w.x - me.x, w.z - me.z)
      if (!w.moving && w.cool <= 0 && dm < 2.3 && w.fig.visible && w.carry !== 'bread') {
        w.waveT = 1.6
        w.cool = 14
      }
      const bx = w.x - (w.push ? Math.sin(w.dir) * 0.5 : 0),
        bz = w.z - (w.push ? Math.cos(w.dir) * 0.5 : 0)
      w.fig.position.set(bx, w.yOff ?? (w.push ? height(bx, bz) : w.y), bz)
      if (w.push) {
        const g = w.push,
          s = Math.sin(w.dir),
          c = Math.cos(w.dir),
          x = w.x + s * 0.32,
          z = w.z + c * 0.32
        g.position.set(x, height(x, z) + 0.02, z)
        g.rotation.order = 'YXZ'
        g.rotation.set(
          -Math.atan((height(x + s * 0.3, z + c * 0.3) - height(x - s * 0.3, z - c * 0.3)) / 0.6),
          w.dir,
          0,
        )
        if (w.moving) {
          const v = Math.hypot(w.vx, w.vz) * dt
          for (const q of g.wheels) q.rotation.x += v / q.r
        }
      }
      if (!w.fig.visible) continue
      const p = onScreen(w.x, w.y + 1, w.z)
      const off = p.x < -90 || p.x > V.W + 90 || p.y < -140 || p.y > V.H + 140
      if (off) continue
      w.age += dt
      if ((w.look = (w.look || 0) - dt) < 0) {
        w.look = 0.25
        w.lit = lit(w.x, w.z, (w.yOff ?? w.y) + 0.9)
      }
      w.shade = lerp(w.shade, w.lit, 1 - Math.exp(-dt * 7))
      w.fig.setShade(w.shade)
      w.fig.setDoor(w.at || null)
      const wv = w.waveT > 0 && !w.moving
      let face = w.dir
      if ((wv || w.hold > 0) && dm < 3.4) face = Math.atan2(me.x - w.x, me.z - w.z)
      if (
        w.fig.show(
          {
            phi: face - yaw,
            step: w.moving ? ((w.step * 0.92) / (w.spec.size || 1)) % 1 : null,
            blink: w.blink < 0,
            mood: wv || w.said > 0 ? 'glad' : w.moodT > 0 ? w.mood : 'calm',
            wave: wv,
            carry: w.push ? 'push' : w.carry === 'bread' ? 'bread' : null,
            t: w.age,
          },
          yaw,
          budget > 0,
        )
      )
        budget--
    }
    for (const id in town.doors) {
      const d = town.doors[id]
      d.a = lerp(d.a, d.to, 1 - Math.exp(-dt * 9))
      d.g.rotation.y = d.yaw - d.a * 1.75
    }
    for (const f of town.moving) f(now, dt, agents)
    games.step(now, dt, me)
    if (ringT < 9) {
      ringT += dt
      ring.material.uniforms.k.value = (ringT % 0.75) / 0.75
      ring.visible = (me.path.length > 0 || ringT < 0.7) && !room
      ring.scale.setScalar(1.15)
      if (!ring.visible) ringT = 9
    }
    if (target && !busy && !room && !me.path.length && !me.then) {
      if ((idle += dt) > 1.6) {
        idle = 0
        const id = target,
          s = placeOf(id)
        if (!town.doors[id]?.user)
          me.go(s.stand, () => {
            if (target === id) enter(id)
          })
      }
    } else idle = 0
    // follow, but keep some of the town in view
    V.k = lerp(V.k, now > 0.9 ? 1 : V.k, 1 - Math.exp(-dt * 1.7))
    V.in = lerp(V.in, zoomTo, 1 - Math.exp(-dt * 4.2))
    const f = lerp(0.9, 1, V.in),
      b = 0.78 * (1 - V.in),
      tx = me.x * f + 2 * (1 - f) - Math.sin(yaw) * b,
      tz = me.z * f - Math.cos(yaw) * b,
      kk = 1 - Math.exp(-dt * 4)
    V.x = lerp(V.x, tx, kk)
    V.z = lerp(V.z, tz, kk)
    V.y = lerp(V.y, me.y + 1.0, kk)
    for (const w of folk) {
      let t = tagOf.get(w)
      if (w.said > 0 && w.fig.visible) {
        if (!t) {
          t = document.createElement('div')
          t.className = 'tag'
          t.textContent = w.spec.name
          tags.append(t)
          tagOf.set(w, t)
        }
        const p = onScreen(w.x, (w.yOff ?? w.y) + 2.35, w.z),
          hw = t.offsetWidth / 2 + 8
        p.x = clamp(p.x, hw, V.W - hw)
        p.y = Math.max(p.y, 46)
        t.style.transform = `translate(${p.x.toFixed(1)}px,${p.y.toFixed(1)}px) translate(-50%,-100%)`
      } else if (t) {
        t.remove()
        tagOf.delete(w)
      }
    }
  }
  let last = 0,
    slow = 0,
    shown = 0
  function frame(t) {
    requestAnimationFrame(frame)
    if (document.hidden) {
      last = 0
      return
    }
    if (room && !busy) {
      last = 0
      if (!built(room)) {
        const d = (t - (frame.r || t)) / 1000
        frame.r = t
        roomT += Math.min(0.1, d)
        const k = roomT < 2.6 ? 18 : 4
        if (((roomT * k) | 0) !== frame.k) {
          frame.k = (roomT * k) | 0
          paintRoom()
        }
      }
      return
    }
    frame.r = 0
    if (!room) roomT = 0
    if (last && t - last < 12.5) return
    const dt = last ? Math.min(0.3, (t - last) / 1000) : 0.016
    // if the phone struggles, draw a little softer
    if (last && !busy && now > 3) {
      const ms = t - last
      if (ms > 27 && ms < 200) {
        if (++slow > 45 && dpr > 1.1) {
          dpr = Math.max(1, dpr - 0.35)
          slow = 0
          size()
        }
      } else slow = Math.max(0, slow - 0.5)
    }
    last = t
    // A slow phone draws fewer pictures of the same movement: it is stepped in small pieces, never slowed down.
    for (let left = dt; left > 1e-6; left -= 0.05) stepAll(Math.min(0.05, left))
    aim()
    sayOpening(dt)
    gl.render(scene, cam)
    if (!shown++) {
      host.classList.add('ready')
      env.onReady()
    }
  }
  addEventListener('resize', size)
  document.addEventListener('visibilitychange', () => {
    last = 0
  })
  size()
  aim()

  // back in the stall the player left
  const back = env.stall && DOOR_OF[env.stall]
  if (back) {
    const s = town.stalls[back],
      p = G.w[cell(...s.stand)] ? spot(nearest(...s.stand, G.w)) : s.stand
    me.x = p[0]
    me.z = p[1]
    me.y = height(me.x, me.z)
    V.x = me.x
    V.z = me.z
    V.k = 1
    touchFirst()
    stepAll(0.016)
    if (back === 'bakery') {
      ada.held = ada.fig.visible
      ada.fig.visible = false
    }
    aim()
    gl.render(scene, cam)
    shown = 1
    host.classList.add('ready')
    openRoom(back)
    setTimeout(() => env.onReady(), 30)
  } else if (env.at) V.k = 1
  requestAnimationFrame(frame)
  return {
    where: () => ({
      x: +me.x.toFixed(2),
      z: +me.z.toFixed(2),
      dir: +me.dir.toFixed(2),
      stall: (room && STALL_OF[room]) || null,
      game: room && isGame(room) ? room : null,
    }),
    busy: () => busy,
    stall: () => stall,
    leaveStall: leave,
    arrive() {
      me.go([2.7, 3.4])
    },
    stop() {
      stall?.stop()
      stall = null
      over()
      games.dispose()
      scene.traverse((q) => {
        q.geometry?.dispose?.()
        const m = q.material
        if (m) {
          for (const u in m.uniforms || {})
            if (m.uniforms[u].value?.isTexture) m.uniforms[u].value.dispose()
          m.dispose?.()
        }
        q.shadow?.map?.dispose?.()
      })
      gl.dispose()
      gl.forceContextLoss()
    },
    // for tests and measuring only
    probe: {
      me,
      folk,
      town,
      V,
      cam,
      gl,
      visit,
      tap,
      onScreen,
      G,
      cell,
      agents,
      gap,
      stepAll,
      step: (s, dt = 0.033) => {
        for (let i = 0; i < s / dt; i++) stepAll(dt)
        aim()
        gl.render(scene, cam)
      },
    },
  }
}
