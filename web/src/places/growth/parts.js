// What the buildings of Halflife Hollow are made of: old stone, new glass in it, and gold wherever something has been mended
// (specs/design/world-09/growth/halflife-hollow.md §2, specs/design/world-09/look.md §2).
import { arch, ccw, disc, rrect } from '../../drawing/kit.js'
import { C, cut, newKit } from '../world-09/look.js'

const PI = Math.PI
const STONE = { ink: C.stoneI }

/**
 * Where a tap on a roof lands, for stall() (../town/parts.js): a slice at a time, so that it keeps to the slope and what can be
 * seen past a corner of the roof is not the roof. gable: its ridge runs from front to back. lean: it is higher at the back.
 */
const SLICES = 4
const slices = (h, up, f) =>
  Array.from({ length: SLICES }, (_, i) => {
    const at = (n) => h + (up * n) / SLICES
    return [...f(at(i + 0.5)), at(i + 1), i ? at(i) : h - 0.15]
  })
export const overGable = (w, d, h, rise) =>
  slices(h, rise + 0.25, (y) => {
    const half = Math.max(0.2, (w / 2) * (1 - (y - h) / rise) + 0.3)
    return [-half, half, -d - 0.35, 0.35]
  })
export const overLean = (w, d, h, rise) =>
  slices(h, rise + 0.2, (y) => {
    const front = 0.32 - ((y - h - 0.18) * (d + 0.64)) / rise
    return [-w / 2 - 0.32, w / 2 + 0.32, -d - 0.32, Math.min(0.32, front)]
  })

/** The Hollow's own parts, on top of those every town is made of (../town/parts.js). */
export function makeStoneAndGlass(town) {
  const { R, out, paint, word, spotFrame } = town

  /** A board with a name on it. Its lettering can be read from the side it faces. */
  function sign(k, x, y, z, w, h, text, o = {}) {
    k.slab(rrect(w, h, 0.1, 3, x, y + h / 2), z - 0.05, z + 0.05, {
      c: o.c ?? C.warm,
      ink: o.ink ?? C.stoneI,
    })
    paint(k, x, y + h / 2, z + 0.056, w - 0.12, h - 0.08, word(text, o.t ?? C.ink, 0.72))
    const [a, b] = [(w - 0.12) / 2, (h - 0.08) / 2]
    out.signs.push({
      text,
      corners: [
        [-a, -b],
        [a, -b],
        [a, b],
        [-a, b],
      ].map(([u, v]) => k.P([x + u, y + h / 2 + v, z + 0.056])),
    })
  }

  function win(k, x, y, w, h, o = {}) {
    const ink = o.ink ?? C.stoneI,
      f = o.f ?? C.white
    k.push().move(x, y, 0)
    k.slab(
      o.arch ? arch(w + 0.2, h + 0.14, 9, 0, -0.06) : rrect(w + 0.2, h + 0.2, 0.05, 1, 0, h / 2),
      -0.02,
      0.07,
      { c: f, ink, edge: 0.4, w: 0.8 },
    )
    k.face(o.arch ? arch(w, h, 9) : rrect(w, h, 0.03, 1, 0, h / 2), 0.076, o.c ?? C.glass)
    if (o.bars !== 0) k.seg([0, 0, 0.08], [0, h - 0.02, 0.08], ink, 0.6)
    k.seg([-w * 0.32, h * 0.45, 0.082], [-w * 0.08, h * 0.74, 0.082], '#ffffff', 0.9)
    if (o.sill !== 0) k.box(0, -0.17, 0.08, w + 0.34, 0.1, 0.2, { c: f, ink, edge: 0.4, w: 0.8 })
    k.pop()
  }

  /**
   * A flat stone in front of a door. It lies as the ground does, a finger over whatever leads to it, so that nothing covers it: or
   * level, that high.
   */
  function doorstep(k, shape, level) {
    const base = k.P([0, 0, 0])[1],
      top = ccw(shape)
        .reverse()
        .map(([x, z]) => {
          const [X, , Z] = k.P([x, 0, z])
          return [x, level ?? spotFrame(X, Z).y - base + 0.034, z]
        }),
      n = top.length
    k.solid(
      [...top, ...top.map(([x, , z]) => [x, -0.14, z])],
      [top.map((_, i) => i), ...top.map((_, i) => [i, n + i, n + ((i + 1) % n), (i + 1) % n])],
      { c: C.warm, ...STONE, edge: 0 },
    )
  }

  /** An arched way in, with a leaf that swings (../town/play.js). in: the dark behind it. */
  function doorway(k, id, x, w, h, o = {}) {
    k.push().move(x, 0, 0)
    k.slab(arch(w + 0.36, h + 0.2, 11), -0.02, 0.1, { c: o.frame ?? C.stone, ...STONE })
    k.face(arch(w, h, 11), 0.105, o.in ?? C.slateI)
    k.path(
      arch(w, h, 11).map((p) => [...p, 0.11]),
      C.stoneI,
      0.7,
      true,
    )
    doorstep(k, rrect(w + 0.8, 0.7, 0.1, 2, 0, 0.28), o.step)
    const hinge = k.P([-w / 2, 0, 0.12]),
      yaw = Math.atan2(-k.M[6], k.M[0])
    k.pop()
    leaf(id, hinge, yaw, (d) => {
      const panel = arch(w - 0.04, h - 0.02, 11, w / 2, 0.01)
      if (o.glass) {
        cut(d, panel, [arch(w - 0.3, h - 0.34, 9, w / 2, 0.2)], 0, 0.08, { c: o.c, ink: o.ink })
        for (const z of [0.045, 0.035])
          d.push()
            .move(z > 0.04 ? 0 : w, 0, z)
            .ry(z > 0.04 ? 0 : PI)
            .face(arch(w - 0.3, h - 0.34, 9, w / 2, 0.2), 0, C.glass2)
            .pop()
        d.seg([w * 0.34, h * 0.4, 0.05], [w * 0.52, h * 0.66, 0.05], '#ffffff', 0.9)
        d.seg([w / 2, 0.2, 0.05], [w / 2, h - 0.16, 0.05], C.white, 0.9)
      } else {
        d.slab(panel, 0, 0.08, { c: o.c, ink: o.ink })
        for (const u of [0.33, 0.67])
          d.seg([w * u, 0.06, 0.084], [w * u, h - 0.24, 0.084], o.ink, 0.45)
        d.slab(disc(w * 0.17, 14, w / 2, h * 0.68), 0.06, 0.1, { c: C.stone, ink: o.ink, w: 0.7 })
        d.face(disc(w * 0.115, 12, w / 2, h * 0.68), 0.105, C.gold2)
      }
      d.ball(w * 0.86, h * 0.43, 0.12, 0.05, { c: C.gold, ink: C.goldI, n: 7, m: 4, w: 0.8 })
    })
  }
  /** Something that swings on its left edge when a door opens. */
  function leaf(id, hinge, yaw, draw) {
    const d = newKit()
    draw(d)
    const g = R.build(d, { cast: false, receive: false })
    g.position.set(...hinge)
    g.rotation.y = yaw
    out.root.add(g)
    out.doors[id] = { g, yaw, a: 0, to: 0 }
  }
  /** A plain door for the back of a building: it doesn't open, and is no way in. */
  function backDoor(k, x, w, h, c, ink, deep = 0.6) {
    k.push().move(x, 0, 0)
    k.slab(rrect(w + 0.24, h + 0.14, 0.05, 1, 0, (h + 0.14) / 2), -0.02, 0.06, {
      c: C.stone,
      ...STONE,
    })
    k.face(rrect(w, h, 0.03, 1, 0, h / 2), 0.066, c)
    for (const u of [-0.17, 0.17]) k.seg([u * w, 0.04, 0.07], [u * w, h - 0.04, 0.07], ink, 0.5)
    k.ball(w * 0.36, h * 0.46, 0.09, 0.05, { c: C.gold, ink: C.goldI, n: 6, m: 4, w: 0.7 })
    k.plate(rrect(w + 0.5, deep, 0.06, 1, 0, deep / 2), -0.14, 0.03, {
      c: C.stone2,
      ...STONE,
      edge: 0,
    })
    k.pop()
  }

  /** Four walls on a plinth, their front at z = 0. The plinth goes a little way into the ground, for it is never quite level. */
  function walls(k, w, d, h, c, o = {}) {
    k.box(0, -0.4, -d / 2, w, h + 0.4, d, { c, ink: o.ink ?? C.stoneI })
    k.box(0, -0.4, -d / 2, w + 0.16, 0.68, d + 0.16, { c: C.stone2, ...STONE })
  }
  /** A roof with one slope, higher at the back. */
  function lean(k, w, d, h, rise, c, o = {}) {
    const e = 0.32,
      ink = o.ink ?? C.slateI,
      [a, b, y0, y1] = [-w / 2 - e, w / 2 + e, 0.02, rise]
    k.push().move(0, h, -d / 2)
    const [z0, z1] = [d / 2 + e, -d / 2 - e]
    k.solid(
      [0, 0.18].flatMap((t) => [
        [a, y0 + t, z0],
        [b, y0 + t, z0],
        [b, y1 + t, z1],
        [a, y1 + t, z1],
      ]),
      [
        [3, 2, 1, 0],
        [4, 5, 6, 7],
        [0, 1, 5, 4],
        [1, 2, 6, 5],
        [2, 3, 7, 6],
        [3, 0, 4, 7],
      ],
      { c, ink, edge: 0.62 },
    )
    for (let x = a + 0.55; x < b - 0.1; x += 0.55)
      k.seg([x, y0 + 0.195, z0], [x, y1 + 0.195, z1], ink, 0.35)
    k.pop()
    const top = (z) => h + ((rise - 0.02) * (e - z)) / (d + 2 * e)
    // what is left between the walls and the roof
    for (const s of [-1, 1]) {
      k.push()
        .move(s * (w / 2 - 0.07), 0, 0)
        .ry(PI / 2)
      cut(
        k,
        [
          [0, h - 0.02],
          [d, h - 0.02],
          [d, top(-d) + 0.02],
          [0, top(0) + 0.02],
        ],
        [],
        -0.07,
        0.07,
        { c: o.wall, ...STONE },
      )
      k.pop()
    }
    k.box(0, h - 0.02, -d + 0.07, w, top(-d) - h + 0.03, 0.14, { c: o.wall, ...STONE })
    return top
  }
  /** A roof with two slopes, its ridge from front to back. */
  function gable(k, w, d, h, rise, c, o = {}) {
    const e = 0.32,
      ink = o.ink ?? C.clayI
    cut(
      k,
      [
        [-w / 2, h - 0.02],
        [w / 2, h - 0.02],
        [0, h + rise],
      ],
      [],
      -d,
      0,
      { c: o.wall, ...STONE },
    )
    const L = Math.hypot(w / 2, rise) + e,
      a = Math.atan2(rise, w / 2)
    for (const s of [-1, 1]) {
      k.push()
        .move(0, h + rise + 0.05, -d / 2)
        .rz(-s * a)
      k.box((s * L) / 2, 0, 0, L, 0.16, d + 0.7, { c, ink })
      for (let x = 0.42; x < L - 0.1; x += 0.42)
        k.seg([s * x, 0.165, -d / 2 - 0.35], [s * x, 0.165, d / 2 + 0.35], ink, 0.35)
      k.pop()
    }
  }
  /** Gold stone where a wall has been mended: [x, y, width, height]. */
  function mend(k, patches, z = 0.012) {
    for (const [x, y, w, h] of patches) {
      const p = rrect(w, h, 0.02, 1, x, y)
      k.face(p, z, C.gold2)
      k.path(
        p.map((v) => [...v, z + 0.005]),
        C.goldI,
        0.6,
        true,
      )
    }
  }
  /** A pipe from the eaves to the ground. */
  const pipe = (k, x, h, z = 0.09) => {
    k.rod([x, 0.06, z], [x, h, z], 0.055, 6, { c: C.steel, ink: C.steelI, w: 0.7 })
    for (const y of [h * 0.35, h * 0.8])
      k.box(x, y, z - 0.03, 0.17, 0.06, 0.14, { c: C.steel, ink: C.steelI, w: 0.6 })
  }
  /** A bin for the back yard. */
  const bin = (k, x, z, c, h = 0.85) => {
    k.box(x, 0, z, 0.56, h, 0.56, { c, ink: C.ink, w: 0.8 })
    k.box(x, h, z, 0.64, 0.09, 0.64, { c: C.stone3, ink: C.ink, w: 0.8 })
  }
  return { sign, win, doorway, doorstep, leaf, backDoor, walls, lean, gable, mend, pipe, bin }
}
