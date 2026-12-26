import { gap, height } from './town.js'
// Where feet and wheels can go in the town: three maps of its ground, a quarter of a step to a cell (TS-43 to TS-46).

const clamp = (v, a, b) => Math.max(a, Math.min(b, v))
// Everyone takes up a round of floor: r is its radius. room is how much clear floor they need round their middle.
export const SIZE = {
  person: { r: 0.44, room: 0.5 },
  wheels: { r: 0.5, room: 0.56 },
  push: { r: 0.84, room: 0.9 },
}

/** b, w and p: where someone on foot, on wheels, or pushing something can't be. */
export function makeFloors(town) {
  const G = { x0: -32.5, z0: -27.5, s: 0.25, nx: 330, nz: 256, b: null, w: null, p: null }
  G.b = new Uint8Array(G.nx * G.nz)
  function cell(x, z) {
    return (
      clamp(Math.round((z - G.z0) / G.s), 0, G.nz - 1) * G.nx +
      clamp(Math.round((x - G.x0) / G.s), 0, G.nx - 1)
    )
  }
  const spot = (c) => [G.x0 + (c % G.nx) * G.s, G.z0 + ((c / G.nx) | 0) * G.s]
  const cellsNear = (o, m, f) => {
    const R = (o.r ?? Math.hypot(o.w, o.d)) + m,
      a = Math.max(0, Math.floor((o.x - R - G.x0) / G.s)),
      b = Math.min(G.nx - 1, Math.ceil((o.x + R - G.x0) / G.s)),
      c = Math.max(0, Math.floor((o.z - R - G.z0) / G.s)),
      d = Math.min(G.nz - 1, Math.ceil((o.z + R - G.z0) / G.s))
    for (let j = c; j <= d; j++)
      for (let i = a; i <= b; i++) if (gap(o, G.x0 + i * G.s, G.z0 + j * G.s) < m) f(j * G.nx + i)
  }
  {
    const joined = (b) => {
      const seen = new Uint8Array(b.length),
        st = [cell(2.7, 3.4)]
      seen[st[0]] = 1
      while (st.length) {
        const c = st.pop(),
          i = c % G.nx,
          j = (c / G.nx) | 0
        for (const [p, q] of [
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
        ]) {
          const u = i + p,
            v = j + q,
            n = v * G.nx + u
          if (u >= 0 && v >= 0 && u < G.nx && v < G.nz && !seen[n] && !b[n]) {
            seen[n] = 1
            st.push(n)
          }
        }
      }
      for (let i = 0; i < seen.length; i++) if (!seen[i]) b[i] = 1
      return b
    }
    const steps = new Uint8Array(G.b.length)
    for (let k = 0; k < steps.length; k++) steps[k] = town.steps(...spot(k)) ? 1 : 0
    // three floors: walking, on wheels, and pushing something. Wheels never take the steps
    for (const [g, room, wheels] of [
      ['b', SIZE.person.room, 0],
      ['w', SIZE.wheels.room, 1],
      ['p', SIZE.push.room, 1],
    ]) {
      const b = new Uint8Array(steps.length)
      for (let k = 0; k < b.length; k++) b[k] = town.blocked(...spot(k), room)
      for (const o of town.solids)
        cellsNear(o, room, (k) => {
          b[k] = 1
        })
      for (const id of ['pizza', 'fabric', 'coins', 'tags', 'bulk']) {
        const [x, z] = town.keepers[id]
        cellsNear({ x, z, r: 0.5 }, room, (k) => {
          b[k] = 1
        })
      }
      if (wheels)
        for (let k = 0; k < b.length; k++) {
          const [x, z] = spot(k),
            e = 0.2
          if (
            steps[k] ||
            (!b[k] &&
              Math.max(
                Math.abs(height(x + e, z) - height(x - e, z)),
                Math.abs(height(x, z + e) - height(x, z - e)),
              ) /
                (2 * e) >
                0.14)
          )
            b[k] = 1
        }
      G[g] = joined(b)
    }
  }
  /** The closest cell to a point that is free on this floor, leaving out any in `bad`. */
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
  return { G, cell, spot, cellsNear, nearest }
}
