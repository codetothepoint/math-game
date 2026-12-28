import { ShapeUtils, Vector2 } from 'three'
import { ccw, disc } from '../../drawing/kit.js'
import { C } from '../town/parts.js'
import { TOOTH } from './land.js'
// What Evenwheel's things share: its colors, flat shapes of any outline, cogs of stone and of brass, rows of tiles, fences
// (specs/design/world-04/cogsworth/evenwheel.md §2).

export const WHEEL = {
  brass: '#e8b23c',
  brassL: '#f7d06a',
  brassI: '#6e4606',
  green: '#3e8e7a',
  greenL: '#5bab95',
  greenI: '#123f36',
  red: '#c8452f',
  redL: '#dc6148',
  redI: '#561409',
  cream: '#fff3d6',
  creamI: '#8a6a3c',
  brick: '#cf6a4c',
  soil: '#9a6a42',
  soilI: '#5a3518',
  lawn: '#96cd7a',
  /** Warm stone, by turns round the ring; the darker stone round the teeth; and the lines between slabs. */
  stone: ['#fbe5b6', '#f5c896'],
  joint: ['#d9b77c', '#d59c66'],
  dark: '#a27850',
  ink: '#6b4526',
}
/** The four colors of the tile band that every town of Tessera has. */
export const BAND = ['#2f9c93', '#fff3d9', '#d95b45', '#fbc84a']

/** A flat patch of any outline, lying on the ground, at a height. */
export function fill(k, outline, y, c) {
  const p = ccw(outline),
    faces = ShapeUtils.triangulateShape(
      p.map(([x, z]) => new Vector2(x, z)),
      [],
    )
  return k.solid(
    p.map(([x, z]) => [x, y, z]),
    faces.map(([a, b, d]) => [d, b, a]),
    { flat: 1, c },
  )
}
/** A line lying on the ground. */
export const rule = (k, p, y, c, w = 0.6, close = false) =>
  k.path(
    p.map(([x, z]) => [x, y, z]),
    c,
    w,
    close,
  )
/** Points on a circle round a middle, from one way out to another. */
export const arcOf = (x, z, r, a, b, n) =>
  Array.from({ length: n + 1 }, (_, i) => {
    const t = a + ((b - a) * i) / n
    return [x + Math.cos(t) * r, z + Math.sin(t) * r]
  })

/** The outline of a cog, square in the shoulder: r is where it touches the next one. scale: how big its teeth are beside the stone ones. */
export function cogOutline(teeth, r, turn = 0, scale = 1) {
  const p = [],
    step = (Math.PI * 2) / teeth,
    [r0, r1] = [r - TOOTH.deep * scale, r + TOOTH.out * scale]
  for (let i = 0; i < teeth; i++) {
    const a = turn + i * step,
      at = (r, t) => p.push([Math.cos(a + t * step) * r, Math.sin(a + t * step) * r])
    at(r0, -TOOTH.foot / 2)
    at(r1, -TOOTH.tip / 2)
    at(r1, TOOTH.tip / 2)
    at(r0, TOOTH.foot / 2)
    // the bottom of a gap follows the circle
    at(r0, 0.5)
  }
  return p
}
/**
 * A cog's round and its teeth, standing on the plane, its middle at the origin. Each tooth is a piece of its own: an outline with corners that
 * go in, as a cog's does, can't be filled as one face. small: its teeth have no outline but the line along their tops.
 */
export function toothed(k, teeth, r, z0, z1, { small, ...o }) {
  const size = r / (teeth * 0.3),
    outline = cogOutline(teeth, r, 0, size),
    root = r - TOOTH.deep * size
  k.slab(disc(root, teeth * 2), z0, z1, { ...o, edge: 0 })
  for (let i = 0; i < teeth; i++) {
    const [a, b, c, d] = outline.slice(i * 5, i * 5 + 4),
      // a little way into the round, so that no line shows between them
      foot = ([x, y]) => [x * (1 - (0.12 * size) / root), y * (1 - (0.12 * size) / root)]
    k.slab([foot(a), a, b, c, d, foot(d)], z0, z1, { ...o, edge: 0, flat: small })
  }
  k.path(
    outline.map(([x, y]) => [x, y, z1 + 0.004]),
    o.ink,
    (o.w ?? 1) * 0.67,
    true,
  )
}
/** A brass cog standing on the plane, its middle at the origin, z0 to z1 thick. teeth and r as the stone ones; holes between its spokes. */
export function brassCog(k, teeth, r, { z0 = 0, z1 = 0.12, spokes = 5, c = WHEEL.brass } = {}) {
  const size = r / (teeth * 0.3),
    ink = WHEEL.brassI
  toothed(k, teeth, r, z0, z1, { c, sc: '#b97f1c', ink, w: 0.6 })
  const inner = r - 0.95 * size - r * 0.1,
    hub = r * 0.24
  for (let i = 0; i < spokes; i++) {
    const p = pane(hub, inner, (i * 2 * Math.PI) / spokes, ((i + 1) * 2 * Math.PI) / spokes, {
      side: r * 0.07,
      round: r * 0.09,
      n: 8,
    })
    k.face(p, z1 + 0.003, '#7a4a2c')
    k.path(
      p.map(([x, y]) => [x, y, z1 + 0.005]),
      ink,
      0.5,
      true,
    )
  }
  k.slab(disc(r * 0.15, 12), z1, z1 + 0.06, { c: WHEEL.brassL, ink, edge: 0.4, w: 0.6 })
}

/**
 * What lies between two spokes: from radius a to radius b, between the ways out t0 and t1, `side` clear of the middle of each spoke, with
 * its corners rounded.
 */
export function pane(a, b, t0, t1, { side, round, n = 20 }) {
  const p = [],
    [oa, ob] = [Math.asin(side / a), Math.asin(side / b)],
    at = (r, t) => [Math.cos(t) * r, Math.sin(t) * r],
    turn = (from, corner, to) => {
      for (let i = 0; i <= 5; i++) {
        const t = i / 5,
          s = 1 - t
        p.push([0, 1].map((k) => s * s * from[k] + 2 * s * t * corner[k] + t * t * to[k]))
      }
    },
    along = (t, r, s) => at(r, t + s * Math.asin(side / r)),
    arc = (r, u, v) => {
      for (let i = 1; i < n; i++) p.push(at(r, u + ((v - u) * i) / n))
    },
    [ra, rb] = [round / a, round / b]
  turn(along(t0, b - round, 1), at(b, t0 + ob), at(b, t0 + ob + rb))
  arc(b, t0 + ob + rb, t1 - ob - rb)
  turn(at(b, t1 - ob - rb), at(b, t1 - ob), along(t1, b - round, -1))
  if (t1 - t0 - 2 * oa > 2.4 * ra) {
    turn(along(t1, a + round, -1), at(a, t1 - oa), at(a, t1 - oa - ra))
    arc(a, t1 - oa - ra, t0 + oa + ra)
    turn(at(a, t0 + oa + ra), at(a, t0 + oa), along(t0, a + round, 1))
  } else turn(along(t1, a + round, -1), at(a, (t0 + t1) / 2), along(t0, a + round, 1))
  return p
}

/** The band of four-color tiles, round a middle: r to its inner edge. */
export function tileRound(k, x, z, r, y) {
  const n = Math.round((r * Math.PI * 2) / 0.27 / 4) * 4
  fill(k, arcOf(x, z, r + 0.29, 0, Math.PI * 2, 48).slice(1), y, '#7a5a3c')
  for (let i = 0; i < n; i++) {
    const at = (t, d) => {
      const a = ((i + t) / n) * Math.PI * 2
      return [x + Math.cos(a) * d, z + Math.sin(a) * d]
    }
    k.floor(
      [at(0.06, r + 0.03), at(0.94, r + 0.03), at(0.94, r + 0.26), at(0.06, r + 0.26)],
      y + 0.004,
      BAND[i % 4],
    )
  }
}

/** What is chalked on the sign by a door: short lines, one over another. A function draws its own part of the board. */
export const chalk = (lines) => (c, w, h) => {
  c.fillStyle = c.strokeStyle = '#fffaf0'
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  lines.forEach((t, i) => {
    const y = h * (0.5 + (i - (lines.length - 1) / 2) * 0.3)
    if (typeof t === 'function') return t(c, w, h, y)
    c.font = `700 ${h * (t.length > 6 ? 0.19 : t.length > 4 ? 0.24 : 0.3)}px Kalam, "Comic Sans MS", cursive`
    c.fillText(t, w / 2, y)
  })
}

/** A wooden fence through some points: posts and two rails. It is solid. close: back to where it began. */
export function fence(town, k, p, { c = C.white, ink = C.woodI, h = 0.72, step = 1.15 } = {}) {
  p.slice(1).forEach((b, i) => {
    const a = p[i],
      L = Math.hypot(b[0] - a[0], b[1] - a[1]),
      n = Math.max(1, Math.round(L / step)),
      at = (t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t],
      turn = Math.atan2(-(b[1] - a[1]), b[0] - a[0])
    town.out.solids.push({ x: (a[0] + b[0]) / 2, z: (a[1] + b[1]) / 2, w: L / 2, d: 0.08, a: turn })
    for (let j = 0; j <= n; j++) {
      if (j === n && i < p.length - 2) continue
      const [x, z] = at(j / n)
      k.push().move(x, 0, z).ry(turn)
      k.box(0, 0, 0, 0.15, h + 0.12, 0.13, { c, ink, w: 0.75, edge: 0 })
      k.pop()
    }
    for (const y of [0.34, 0.8])
      k.rod([a[0], h * y, a[1]], [b[0], h * y, b[1]], 0.045, 4, { c, ink, w: 0.65 })
  })
}
