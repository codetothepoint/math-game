// The ground of Halflife Hollow: the road, the green on both sides of it, the walls of layered rock between one turn and the next,
// and the Culture Room's terrace (specs/design/world-09/growth/halflife-hollow.md §3).
import { C, lerp } from '../world-09/look.js'
import { S, strata } from '../world-09/land.js'
import {
  DOWN,
  END,
  FLOOR,
  JOIN,
  LAST,
  RAMP,
  STALLS,
  START,
  STOP,
  TERRACE,
  TURN,
  WALK,
  angle,
  half,
  height,
  level,
  reach,
  rim,
  wall,
} from './land.js'
import { CURB, MOUTHS, WAYS } from './ways.js'

const PAVE = '#f0dfbf',
  EDGING = '#d3bb93',
  WALKWAY = '#f3e6cb',
  LINE = '#a98a6c'
/** So short are the pieces that a curve is drawn in, in places: too short for a corner to show between two of them. */
const FINE = 0.02
/** How far the land goes: past every edge of every screen (TS-46). */
const FAR = 230
const mix = (a, b, t) =>
  '#' +
  [1, 3, 5]
    .map((i) =>
      Math.round(lerp(parseInt(a.slice(i, i + 2), 16), parseInt(b.slice(i, i + 2), 16), t))
        .toString(16)
        .padStart(2, '0'),
    )
    .join('')
/** Green where the channel's water comes, and sand by the rim. */
const green = (i) =>
  mix(S.top, S.sage, Math.round(Math.min(1, Math.max(0, (i + 0.85) / 0.9)) * 12) / 12)

/** Every place where the picture of the ground changes, and enough between them for a curve. */
const places = (from, to, step, ...more) => {
  const n = Math.round((to - from) / step),
    all = [...more.filter((v) => v > from && v < to)]
  for (let k = 0; k <= n; k++) {
    const v = from + ((to - from) * k) / n
    if (!more.some((m) => Math.abs(m - v) < step * 0.35) || k === 0 || k === n) all.push(v)
  }
  return all.sort((a, b) => a - b)
}
const point = (i, r, y) => {
  const t = angle(i)
  return [Math.cos(t) * r, y, -Math.sin(t) * r]
}

export function buildGround(town) {
  const { zone, out } = town
  const k = zone()
  // sees that a strip lies face up
  const flat = (a, b, r0, r1, y0, y1, c) =>
    k.solid(
      [point(a, r0(a), y0), point(b, r0(b), y1), point(b, r1(b), y1), point(a, r1(a), y0)],
      [[0, 3, 2, 1]],
      { flat: 1, c },
    )
  const inner = (i) => reach(i) - half(i),
    outer = (i) => reach(i) + half(i),
    at = (v) => () => v,
    // the green beside the road's first yards widens until it meets the wall under the rim
    meadow = (i) => outer(i) + (rim(0) - outer(0)) * Math.max(0, 1 + i) ** 1.6,
    next = (f) => (i) => f(i + TURN)

  /* ---- all of it, a slice at a time: from far outside to the middle ---- */
  // where the cable car hangs there is a hole in the rim for it
  const pit = {
    i: STOP.i + TURN,
    r0: STOP.r - STOP.back + 0.02,
    r1: STOP.r - STOP.back + 2.5,
    a: 0.043,
  }
  // the road's own paving starts just under the end of its first yards
  const PAVED = JOIN - 0.01
  const cuts = [
    0,
    PAVED,
    WALK.i0,
    WALK.down,
    WALK.i1 - TURN,
    DOWN - TURN,
    pit.i - pit.a,
    pit.i + pit.a,
    END - 2 * TURN,
  ]
  const js = places(START, START + TURN, FINE, ...cuts)
  js.slice(1).forEach((b, n) => {
    const a = js[n],
      i = (a + b) / 2,
      ya = level(a),
      yb = level(b),
      hole = Math.abs(i - pit.i) < pit.a
    // the land round it
    const edge = i < 0 ? outer : rim
    if (hole) {
      flat(a, b, edge, at(pit.r0), 0, 0, S.top)
      flat(a, b, at(pit.r1), at(60), 0, 0, S.top)
      flat(a, b, at(pit.r0), at(pit.r1), -0.9, -0.9, C.slate2)
      k.solid(
        [point(a, pit.r1, 0), point(b, pit.r1, 0), point(b, pit.r1, -0.9), point(a, pit.r1, -0.9)],
        [
          [0, 1, 2, 3],
          [3, 2, 1, 0],
        ],
        { flat: 1, c: S.redD },
      )
      for (const [j, on] of [
        [a, js[n - 1]],
        [b, js[n + 2]],
      ])
        if (Math.abs((j + on) / 2 - pit.i) > pit.a)
          k.solid(
            [
              point(j, pit.r0, 0),
              point(j, pit.r1, 0),
              point(j, pit.r1, -0.9),
              point(j, pit.r0, -0.9),
            ],
            [
              [0, 1, 2, 3],
              [3, 2, 1, 0],
            ],
            { flat: 1, c: S.rose },
          )
    } else if (i < 0) {
      flat(a, b, outer, meadow, 0, 0, green(i))
      flat(a, b, meadow, at(60), 0, 0, S.top)
    } else flat(a, b, edge, at(60), 0, 0, S.top)
    flat(a, b, at(60), at(FAR), 0, 0, S.top)
    // this turn of the road and the green outside it
    const turn = (i, a, b, edgeOut, edgeIn, ya, yb) => {
      if (edgeOut) flat(a, b, outer, edgeOut, ya, yb, green(i))
      flat(a, b, inner, outer, ya, yb, i < PAVED ? S.top : PAVE)
      flat(a, b, edgeIn, inner, ya, yb, green(i))
    }
    if (i > 0) {
      const low = i > WALK.i0 ? wall : rim
      if (i > WALK.i0) flat(a, b, wall, rim, height(...spot(a, 1)), height(...spot(b, 1)), WALKWAY)
      turn(i, a, b, low, next(wall), ya, yb)
    } else {
      const top = i + TURN < WALK.i1
      if (top) {
        flat(a, b, next(wall), next(rim), walkAt(a + TURN), walkAt(b + TURN), WALKWAY)
        turn(i, a, b, null, next(rim), 0, 0)
      } else turn(i, a, b, null, next(wall), 0, 0)
    }
    // the next one in, and what is inside the last
    const [p, q] = [a + TURN, b + TURN],
      j = i + TURN
    if (j < DOWN) {
      turn(j, p, q, wall, next(wall), level(p), level(q))
      flat(p, q, at(0.001), next(wall), FLOOR, FLOOR, S.sage)
    } else flat(p, q, at(0.001), wall, FLOOR, FLOOR, S.sage)
  })
  /** Just outside the wall at that place: on the walk along the rim. */
  function spot(i, out) {
    const [x, , z] = point(i, wall(i) + out, 0)
    return [x, z]
  }
  function walkAt(i) {
    return i >= WALK.i1 ? 0 : TERRACE.y * (1 - Math.max(0, (i - WALK.down) / (WALK.i1 - WALK.down)))
  }

  /* ---- the road's edging, which no other way has (TS-50), and the path that goes on in the same curve on the floor ---- */
  const ways = zone()
  const strip = (i0, i1, from, to, up, c, line, more = []) => {
    const is = places(i0, i1, FINE, ...more)
    is.slice(1).forEach((b, n) => {
      const a = is[n]
      ways.solid(
        [
          point(a, from(a), level(a) + up),
          point(b, from(b), level(b) + up),
          point(b, to(b), level(b) + up),
          point(a, to(a), level(a) + up),
        ],
        [[0, 3, 2, 1]],
        { flat: 1, c },
      )
    })
    if (line)
      for (const f of line)
        ways.path(
          is.map((i) => point(i, f(i), level(i) + up + 0.006)),
          LINE,
          0.7,
        )
  }
  strip(DOWN - 0.01, LAST, inner, outer, 0.008, PAVE)
  // the edging is open wherever a way goes through (./ways.js). On both sides of it the edging runs out to a point, where the line
  // along the way goes on
  const WIDE = 0.16,
    RUNS_OUT = 0.8
  for (const [side, at] of [
    [-1, inner],
    [1, outer],
  ]) {
    const open = MOUTHS.filter((m) => m.side === side).sort((a, b) => a.i0 - b.i0)
    let i = JOIN
    for (const { i0, i1 } of [...open, { i0: LAST }]) {
      const ends = [i, i0].filter((v) => v !== JOIN && v !== LAST),
        // the bend there takes more pieces
        more = ends.flatMap((e) =>
          [0.2, 0.4, 0.6, 0.8, 1].map(
            (t) => e + ((e === i ? 1 : -1) * t * RUNS_OUT) / (reach(e) * 1.32),
          ),
        ),
        within = (v) => {
          const off = Math.min(
            1,
            ...ends.map((e) => (Math.abs(v - e) * reach(v) * 1.32) / RUNS_OUT),
          )
          return at(v) - side * WIDE * off * (2 - off)
        }
      strip(i, i0, ...(side > 0 ? [within, at] : [at, within]), 0.014, EDGING, [at, within], more)
      i = i1
    }
  }
  // its first yards and its last, which are no spiral, with the same edging
  for (const { rows, seen } of WAYS.filter((w) => w.road)) {
    const lay = (pick, up, c) =>
        rows.slice(1).forEach((b, i) => {
          const [p, q] = [pick(rows[i]), pick(b)]
          p.slice(1).forEach((_, n) =>
            ways.solid(
              [p[n], p[n + 1], q[n + 1], q[n]].map(([x, z]) => [x, height(x, z) + up, z]),
              [[0, 1, 2, 3]],
              { flat: 1, c },
            ),
          )
        }),
      toward = (a, b, l) => {
        const t = l / Math.hypot(b[0] - a[0], b[1] - a[1])
        return a.map((v, c) => v + (b[c] - v) * t)
      }
    lay((row) => row, 0.008, PAVE)
    for (const k of [0, -1]) {
      const pair = (row) => {
        const [a, b] = [row.at(k), row.at(-1 - k)],
          c = toward(a, b, WIDE)
        return k ? [c, a] : [a, c]
      }
      lay(pair, 0.014, EDGING)
      for (const n of [0, 1])
        ways.path(
          seen(rows.map((row) => pair(row)[n])).map(([x, z]) => [x, height(x, z) + 0.02, z]),
          LINE,
          0.7,
        )
    }
  }

  /* ---- the walls, cut through the layers that all of Equilibria has ---- */
  const rock = zone()
  const cliff = (f, from, to, curb = () => 0) => {
    // it is cut wherever the ground above it or below it jumps, as at the terrace's two ends, for each piece to stand on its own ground
    const [low, high] = [-0.05, 0.05].map((n) => (i) => {
        const [x, , z] = point(i, f(i) + n, 0)
        return height(x, z)
      }),
      jumps = []
    for (const h of [low, high])
      for (let a = from; a < to; a += 0.01) {
        let b = a + 0.01
        if (Math.abs(h(b) - h(a)) < 0.12) continue
        let c = a
        while (b - c > 1e-5) {
          const m = (b + c) / 2
          if (Math.abs(h(m) - h(c)) > Math.abs(h(b) - h(m))) b = m
          else c = m
        }
        if (![WALK.i0, WALK.down, DOWN, ...jumps].some((i) => Math.abs(i - b) < 1e-3)) jumps.push(b)
      }
    const js = places(from, to, 0.03, WALK.i0, WALK.down, DOWN, ...jumps)
    let run = []
    const done = () => {
      if (run.length > 1) solids(run)
      run = []
    }
    js.slice(1).forEach((b, n) => {
      const a = js[n],
        e = 1e-4,
        ends = [
          [a, a + e],
          [b, b - e],
        ].map(([i, near]) => {
          const [x, , z] = point(near, 1, 0)
          const h = (r) => height(x * r, z * r)
          return { i, r: f(i), lo: h(f(near) - 0.05), hi: h(f(near) + 0.05) }
        }),
        [p, q] = ends
      if (Math.max(p.hi - p.lo, q.hi - q.lo) < 0.05) return done()
      const lo = Math.min(p.lo, q.lo),
        hi = Math.max(p.hi, q.hi),
        clip = (y, e) => Math.min(e.hi, Math.max(e.lo - 0.02, y)),
        face = (y0, y1, out, c) =>
          rock.solid(
            [
              point(p.i, p.r - out, clip(y0, p)),
              point(q.i, q.r - out, clip(y0, q)),
              point(q.i, q.r - out, clip(y1, q)),
              point(p.i, p.r - out, clip(y1, p)),
            ],
            [[3, 2, 1, 0]],
            { flat: 1, c },
          ),
        ledge = (y, r0, r1, c) =>
          rock.solid(
            [
              point(p.i, p.r - r0, clip(y, p)),
              point(q.i, q.r - r0, clip(y, q)),
              point(q.i, q.r - r1, clip(y, q)),
              point(p.i, p.r - r1, clip(y, p)),
            ],
            [[0, 1, 2, 3]],
            { flat: 1, c },
          )
      const layers = strata(lo - 0.02, hi, 1.25),
        // the harder ones stand out a little
        stands = (n) => [0.05, 0, 0.09, 0.02, 0.06][n % 5]
      layers.forEach(([y0, y1, c, n], m) => {
        const o = stands(n)
        face(y0, y1, o, c)
        ledge(y1, 0, o, c)
        if (m && y0 > Math.max(p.lo, q.lo))
          rock.seg(
            point(p.i, p.r - Math.max(o, stands(n - 1)) - 0.005, clip(y0, p)),
            point(q.i, q.r - Math.max(o, stands(n - 1)) - 0.005, clip(y0, q)),
            S.ink,
            0.5,
          )
      })
      for (const [y, w, o] of [
        ['hi', 1.15, stands(layers.at(-1)[3])],
        ['lo', 0.8, 0.09],
      ])
        rock.seg(point(p.i, p.r - o, p[y] + 0.015), point(q.i, q.r - o, q[y] + 0.015), S.ink, w)
      // a band of the top layer along the edge, or a curb where people pass
      const h = curb((a + b) / 2)
      if (h)
        rock.solid(
          [p, q].flatMap((e) => [
            point(e.i, e.r, e.hi),
            point(e.i, e.r + CURB, e.hi),
            point(e.i, e.r + CURB, e.hi + h),
            point(e.i, e.r, e.hi + h),
          ]),
          [
            [0, 3, 7, 4],
            [3, 2, 6, 7],
            [2, 1, 5, 6],
            // and its two ends
            ...(n && curb((js[n - 1] + a) / 2) ? [] : [[0, 1, 2, 3]]),
            ...(n + 2 < js.length && curb((b + js[n + 2]) / 2) ? [] : [[4, 7, 6, 5]]),
          ],
          { c: C.stone, ink: C.stoneI, edge: 0.5, w: 0.8 },
        )
      else
        rock.solid(
          [
            point(p.i, p.r - 0.02, p.hi + 0.02),
            point(q.i, q.r - 0.02, q.hi + 0.02),
            point(q.i, q.r + 0.24, q.hi + 0.02),
            point(p.i, p.r + 0.24, p.hi + 0.02),
          ],
          [[0, 3, 2, 1]],
          { flat: 1, c: S.grey },
        )
      if (!run.length) run.push(p)
      run.push(q)
      if (run.length > 1 && (q.i - run[0].i) * 1.309 * q.r > 1.1) {
        solids(run)
        run = [q]
      }
    })
    done()
  }
  /** What stops feet and wheels at a wall, above it and below. */
  const solids = (run) => {
    const [a, b] = [run[0], run.at(-1)].map((e) => point(e.i, e.r + 0.08, 0)),
      l = Math.hypot(b[0] - a[0], b[2] - a[2])
    out.solids.push({
      ...{ x: (a[0] + b[0]) / 2, z: (a[2] + b[2]) / 2, w: l / 2 + 0.03, d: 0.17 },
      a: Math.atan2(-(b[2] - a[2]), b[0] - a[0]),
      wall: true,
    })
  }
  cliff(rim, 0, WALK.i1)
  cliff(wall, WALK.i0, DOWN + TURN, (j) => (j < WALK.i1 || (j > 10.25 && j < 11.8) ? 0.24 : 0))

  /* ---- the Culture Room's terrace ---- */
  {
    const { f } = STALLS.culture,
      { x0, x1, z1, y } = TERRACE,
      paving = zone(),
      up = 0.012
    // back to the rock behind it
    const back = (u) => {
      let v = z1
      while (height(...f.w(Math.min(u, x1 - TERRACE.fade), v - 0.1)) === y && v > -14) v -= 0.1
      return v
    }
    const N = 24,
      us = Array.from({ length: N + 1 }, (_, i) => lerp(x0, x1, i / N)),
      P = (
        u,
        v,
        h = Math.min(y + 0.05, height(...f.w(Math.min(u, x1 - 0.01), v > 0 ? v - 0.01 : v + 0.5))) +
          up,
      ) => {
        const [x, z] = f.w(u, v)
        return [x, h, z]
      }
    us.slice(1).forEach((b, i) => {
      const a = us[i]
      paving.solid(
        [P(a, z1), P(b, z1), P(b, back(b - 0.01) + 0.03), P(a, back(a + 0.01) + 0.03)],
        [[0, 1, 2, 3]],
        { flat: 1, c: C.warm },
      )
    })
    const over = (u, v) => P(u, v).map((c, i) => (i === 1 ? c + 0.006 : c))
    for (let u = x0 + 1.6; u < x1; u += 1.6)
      paving.seg(over(u, z1), over(u, back(u)), C.stone3, 0.4)
    // the ramp to the door, from the road: its paving is one of the ways (./garden.js). Its joints run up it: lines across would look
    // like steps (TS-43)
    const { x0: a, x1: b } = RAMP
    // they go on from the terrace's
    for (const u of [2, 3.6]) {
      const joint = []
      for (let v = RAMP.z0; v < RAMP.z1 + 1; v += 0.1) {
        const [x, z] = f.w(u, v)
        if (Math.hypot(x, z) < outer(STALLS.culture.i - 0.1)) break
        joint.push([x, height(x, z) + 0.018, z])
      }
      paving.path(joint, C.stone3, 0.4)
    }
    // its edge: a low wall in front and at the west end, open at the ramp and at the east end, where the road is as high
    const edge = (p, q, h = 0.3) => {
      const [m, l] = [[(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], Math.hypot(q[0] - p[0], q[1] - p[1])],
        [x, z] = f.w(...m),
        t = Math.abs(q[0] - p[0]) > Math.abs(q[1] - p[1]) ? 0 : Math.PI / 2
      paving
        .push()
        .move(f.x, 0, f.z)
        .ry(f.a)
        .move(m[0], y - 0.6, m[1])
        .ry(t)
      paving.box(0, 0, 0, l, 0.6 + h, 0.3, { c: C.stone, tc: C.warm, ink: C.stoneI })
      paving.pop()
      out.solids.push({ x, z, w: l / 2, d: 0.15, a: f.a + t })
    }
    edge([x0, z1 - 0.15], [a - 0.15, z1 - 0.15])
    edge([b + 0.15, z1 - 0.15], [x1 - 1.5, z1 - 0.15])
    // and down both sides of the ramp for as long as there is a drop
    for (const u of [a - 0.15, b + 0.15]) edge([u, z1 - 0.3], [u, z1 + 1.1])
    let v = z1
    while (height(...f.w(x0 - 0.1, v)) < y - 0.05) v -= 0.1
    edge([x0 + 0.15, z1 - 0.3], [x0 + 0.15, v])
  }
}
