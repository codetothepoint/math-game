import * as THREE from 'three'
import { Kit } from '../../drawing/kit.js'
import { FAIR, FLAGS, cut } from './parts.js'
// Whatever at Fourfair moves by itself, all of it drawn together (../../drawing/kit.js, parts): flags on the tents, strings of flags,
// washing, goats, the band. None of it throws a shadow.

/** Everything that moves, in one drawing. add(f, under) makes a part of what f draws; moves(f) has f(t, dt, who) at every picture. */
export function makeLive(R, out) {
  const parts = R.parts(),
    steps = []
  return {
    add(f, under) {
      const k = new Kit()
      f(k)
      const node = parts.add(k)
      if (under) under.add(node)
      return node
    },
    /** A place that parts can be hung on. */
    hold(x = 0, y = 0, z = 0, a = 0) {
      const o = new THREE.Object3D()
      o.position.set(x, y, z)
      o.rotation.y = a
      parts.root.add(o)
      return o
    },
    moves: (f) => steps.push(f),
    /** Nothing is added after this. */
    done() {
      parts.join()
      parts.root.name = 'live'
      out.root.add(parts.root)
      out.moving.push((t, dt, who) => {
        for (const f of steps) f(t, dt, who)
        parts.sync()
      })
      parts.sync()
    },
  }
}

/** A long flag with two tails on a rod, at the top of a tent. It flies to the east, as the smoke does. */
export function flag(
  { live, slim },
  x,
  y,
  z,
  { h = 1.5, long = 1.5, wide = 0.62, c, d = FAIR.cream, ink, late = 0 },
) {
  slim.rod([x, y, z], [x, y + h, z], 0.035, 6, { c: FAIR.brass, ink: FAIR.brassI, w: 0.7 })
  slim.ball(x, y + h + 0.05, z, 0.085, { c: FAIR.brass, ink: FAIR.brassI, n: 8, m: 5, w: 0.7 })
  const N = 4,
    l = long / N,
    pole = live.hold(x, y + h - 0.06, z, 0.35),
    nodes = []
  for (let i = 0; i < N; i++) {
    const [w0, w1] = [i, i + 1].map((j) => (wide / 2) * (1 - (0.3 * j) / N)),
      m = -wide / 2,
      last = i === N - 1
    const node = live.add(
      (k) => {
        const p = last
          ? [[0, m - w0], [l * 1.2, m - w1], [l * 0.35, m], [l * 1.2, m + w1], [0, m + w0]] // prettier-ignore
          : [[-0.01, m - w0], [l + 0.01, m - w1], [l + 0.01, m + w1], [-0.01, m + w0]] // prettier-ignore
        cut(k, p, -0.018, 0.018, { c, ink, w: last ? 0.7 : 0.8 })
        if (last) return
        for (const s of [-1, 1]) {
          k.push()
          if (s < 0) k.ry(Math.PI).move(-l, 0, 0)
          k.face([[-0.01, m - w0 * 0.34], [l + 0.01, m - w1 * 0.34], [l + 0.01, m + w1 * 0.34], [-0.01, m + w0 * 0.34]], 0.021, d) // prettier-ignore
          k.pop()
        }
      },
      nodes[i - 1] ?? pole,
    )
    if (i) node.position.x = l
    nodes.push(node)
  }
  live.moves((t) => {
    pole.rotation.y = 0.35 + Math.sin(t * 0.7 + late) * 0.16
    nodes.forEach((n, i) => {
      n.rotation.y = Math.sin(t * 3.4 + late - i * 1.05) * (0.1 + i * 0.09)
    })
  })
}

/** A string of 12 flags between two places, [x, y, z] each, hanging `sag` in the middle. It swings a little. */
export function bunting({ live }, a, b, { sag = 0.5, n = 12, late = 0, size = 0.36 } = {}) {
  const d = b.map((v, i) => v - a[i]),
    flat = Math.hypot(d[0], d[2]),
    node = live.hold(...a, Math.atan2(-d[2], d[0]))
  const y = (t) => d[1] * t - 4 * sag * t * (1 - t)
  const part = live.add((k) => {
    const N = 16
    k.path(Array.from({ length: N + 1 }, (_, i) => [(flat * i) / N, y(i / N), 0]), '#6b4a34', 0.7) // prettier-ignore
    const w = Math.min(size * 0.9, (flat / n) * 0.8)
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n,
        [u, v] = [flat * t, y(t)],
        s = Math.atan2(y(t + 0.02) - y(t - 0.02), flat * 0.04)
      k.push().move(u, v, 0).rz(s)
      k.slab([[-w / 2, 0], [w / 2, 0], [0, -size]], -0.012, 0.012, { c: FLAGS[i % 4], ink: FAIR.ink, edge: 0, w: 0.6 }) // prettier-ignore
      k.pop()
    }
  }, node)
  live.moves((t) => {
    part.rotation.x = Math.sin(t * 1.6 + late) * 0.22 + Math.sin(t * 3.7 + late * 2) * 0.07
  })
}
