import { disc } from '../../drawing/kit.js'
import { FAIR } from './parts.js'
// What at Fourfair looks as if it could be used, and is no game: how each answers a tap (specs/design/world-04/fairgrounds/fourfair.md
// §3). ../town/play.js tells one when it is tapped. Each has
//   id     what it is
//   at     where it is: AST-3R looks there
//   boxes  what a tap on it hits
//   touch  sets it off, and answers what a screen reader says. how: { calm, play }
// Their moving parts are drawn with all else that moves by itself (./live.js), so they add nothing to draw.

export const ease = (t) => t * t * (3 - 2 * t)
export const clamp = (t) => Math.max(0, Math.min(1, t))
/** There, and gone again: how much of something shows, t seconds in, that lasts so long. */
export const swell = (t, long, soft = 0.2) => ease(clamp(t / soft)) * ease(clamp((long - t) / soft))

/** Four pieces of a map that all touch each other, by their places in the list. */
export function fourOf(PIECES) {
  const same = ([a, b], [c, d]) => Math.hypot(a - c, b - d) < 1e-6,
    near = (p, q) =>
      p !== q &&
      p.outline.some((a, i) => {
        const b = p.outline[(i + 1) % p.outline.length]
        return q.outline.some((c, j) => {
          const d = q.outline[(j + 1) % q.outline.length]
          return (same(a, d) && same(b, c)) || (same(a, c) && same(b, d))
        })
      }),
    by = PIECES.map((p, i) => PIECES.flatMap((q, j) => (j > i && near(p, q) ? [j] : [])))
  // of all of them, those whose smallest is the biggest: one always lies in the middle of the other three
  const size = (i) =>
      Math.abs(PIECES[i].outline.reduce((sum, [x, y], j, p) => sum + x * p[(j + 1) % p.length][1] - y * p[(j + 1) % p.length][0], 0)), // prettier-ignore
    least = (four) => Math.min(...four.map(size)),
    all = []
  for (const [a, more] of by.entries())
    for (const b of more)
      for (const c of by[b])
        if (more.includes(c))
          for (const d of by[c]) if (more.includes(d) && by[b].includes(d)) all.push([a, b, c, d])
  return all.sort((p, q) => least(q) - least(p))[0] ?? []
}

/** A color with some white in it. */
const light = (c) =>
  `#${[1, 3, 5].map((i) => Math.round(parseInt(c.slice(i, i + 2), 16) * 0.72 + 255 * 0.28).toString(16)).join('')}`

/** They light up, one after another, on both sides of the map. four: which; f: its frame; mid: how high the middle of its picture is; T: how thick. */
export function lights({ live, out }, four, f, { mid, thick, w, h }) {
  const hold = live.hold(f.x, f.y, f.z, f.a),
    EACH = 0.4,
    LONG = 4 * EACH + 1.6
  const nodes = four.map(({ outline, color }) => {
    const n = outline.length,
      [cx, cy] = [0, 1].map((e) => outline.reduce((sum, p) => sum + p[e] / n, 0)),
      node = live.add((k) => {
        for (const s of [1, -1]) {
          k.push()
          if (s < 0) k.move(0, 0, -thick).ry(Math.PI)
          const p = outline.map(([u, v]) => [(u - cx) * s, v - cy])
          k.slab(p, 0.05, 0.1, { c: '#fffbe8', ink: FAIR.ink, edge: 0, w: 1.5 })
          k.face(p.map(([u, v]) => [u * 0.76, v * 0.76]), 0.104, light(color)) // prettier-ignore
          k.pop()
        }
      }, hold)
    node.position.set(cx, mid + cy, 0)
    node.visible = false
    return node
  })
  let t = 99,
    quiet = false,
    rang = 4,
    how = null
  live.moves((_, dt) => {
    t += dt
    if (!how) return
    nodes.forEach((node, i) => {
      const u = quiet ? t : t - i * EACH
      node.visible = u >= 0 && t < LONG
      if (!node.visible) return
      const k = quiet ? 1 : swell(u, LONG - i * EACH, 0.16)
      // it comes out of the wall a little, and is as big as the piece it lies on
      node.scale.set(1, 1, 0.55 + 0.45 * k)
    })
    while (rang < 4 && (quiet || t >= rang * EACH)) how.play('stone', [1, 3, 5, 7][rang++])
    if (t >= LONG) how = null
  })
  out.answers.push({
    id: 'tiled map',
    at: { x: f.x, z: f.z },
    boxes: () => {
      const [x, z] = f.w(0, -thick / 2)
      return [{ x, z, a: f.a, w: w / 2, d: thick / 2 + 0.1, y: mid - h / 2, h }]
    },
    touch(to) {
      how = to
      quiet = to.calm
      t = 0
      rang = quiet ? 3 : 0
      return 'On the tiled map four pieces light up, one after another. Each of them touches the other three.'
    },
  })
}

/** Somebody is at home in the caravans: a light comes on in the door's window, and smoke out of the chimney. homes: { f, door, pipe }. */
export function atHome({ live, out }, homes) {
  const LONG = 3.2,
    glow = live.add((k) => {
      k.face(disc(0.2, 12, 0, 0.05), 0.012, '#fff3a8')
      k.face([[-0.2, -0.2], [0.2, -0.2], [0.2, 0.05], [-0.2, 0.05]], 0.01, '#fff3a8') // prettier-ignore
    }),
    puffs = [0, 1, 2].map(() =>
      live.add((k) => k.ball(0, 0, 0, 0.2, { c: '#fffaf0', ink: '#8d8a94', n: 9, m: 6, w: 0.6 })),
    )
  let t = 99,
    home = homes[0],
    calm = false
  for (const o of [glow, ...puffs]) o.visible = false
  live.moves((_, dt) => {
    if (t > LONG + 1) return
    t += dt
    const [x, z] = home.f.w(0, home.door[1])
    glow.visible = t < LONG
    glow.position.set(x, home.door[0], z)
    glow.rotation.y = home.f.a
    const [px, pz] = home.f.w(home.pipe[0], home.pipe[2])
    puffs.forEach((puff, i) => {
      const u = calm ? 0.35 + i * 0.2 : (t - 0.25 - i * 0.45) / 1.7
      puff.visible = u > 0 && u < 1 && t < LONG
      if (!puff.visible) return
      // it goes to the east, as the flags do
      puff.position.set(px + u * u * 0.9, home.pipe[1] + 0.1 + u * 1.35, pz - u * 0.15)
      puff.scale.setScalar((0.55 + u * 0.9) * (u > 0.75 ? (1 - u) * 4 : 1) || 0.01)
    })
  })
  homes.forEach((h, i) => {
    out.answers.push({
      id: `caravan ${i + 1}`,
      at: { x: h.f.x, z: h.f.z },
      boxes: () => {
        const [x, z] = h.f.w(0, -h.long / 2)
        return [{ x, z, a: h.f.a, w: h.wide, d: h.long / 2 + 0.2, y: 0, h: h.high }]
      },
      touch(how) {
        home = h
        t = 0
        calm = how.calm
        how.play('steam')
        return 'Somebody is at home in the caravan. A light comes on, and smoke comes out of the chimney.'
      },
    })
  })
}

/** The hare and the badger play a flourish. spots: where they sit; flourish(t): t seconds in. */
export function band({ live, out }, spots, up) {
  const LONG = 1.9,
    notes = [0, 1, 2, 3].map((i) =>
      live.add((k) => {
        const o = { c: [FAIR.red, FAIR.blue, FAIR.yellow, FAIR.teal][i], ink: FAIR.ink, w: 0.6 }
        k.push().rz(0.3)
        k.ball(0, 0, 0, 0.085, { ...o, n: 9, m: 6, sx: 1.35, sz: 0.6 })
        k.pop()
        k.box(0.095, 0.01, 0, 0.03, 0.34, 0.03, { ...o, edge: 0 })
        k.box(0.15, 0.27, 0, 0.13, 0.07, 0.03, { ...o, edge: 0 })
      }),
    )
  for (const o of notes) o.visible = false
  let t = 99,
    calm = false
  live.moves((_, dt) => {
    if (t > LONG + 1.4) return
    t += dt
    notes.forEach((o, i) => {
      const u = calm ? 0.3 + i * 0.12 : (t - 0.12 - i * 0.3) / 1.5,
        { x, z } = spots[1]
      o.visible = u > 0 && u < 1 && t < LONG + 1.3
      if (!o.visible) return
      // out of the horn, and from under the roof into the open on the right of whoever looks
      const right = 0.15 + u * 2.3
      o.position.set(x + right * Math.SQRT1_2, up + 1.85 + u * 0.75 + Math.sin(u * 9 + i) * 0.1, z - right * Math.SQRT1_2) // prettier-ignore
      o.rotation.set(0, Math.PI / 4, calm ? 0 : Math.sin(t * 5 + i) * 0.25, 'YXZ')
      o.scale.setScalar(1.5 * ease(clamp(u * 6)) * ease(clamp((1 - u) * 4)) || 0.01)
    })
  })
  out.answers.push({
    id: 'band',
    at: { x: spots[0].x, z: (spots[0].z + spots[1].z) / 2 },
    boxes: () => spots.map(({ x, z, a }) => ({ x, z, a, w: 0.4, d: 0.42, y: up, h: 1.45 })),
    touch(how) {
      t = 0
      calm = how.calm
      how.play('dance')
      return 'The hare and the badger play a flourish.'
    },
  })
  /** How far into it they are, 0 to 1 and back. */
  return () => (t < LONG ? (calm ? 1 : swell(t, LONG)) : 0)
}
