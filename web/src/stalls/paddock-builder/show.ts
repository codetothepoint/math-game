// What a result shows at levels 1 to 3 and 5 (specs/stalls/w04-paddock-builder.md §3, PB-20): they trot in by the gate, lie down each on a patch of
// its own, and what is over blooms; or those with no patch stand at the fence, and one of them finds something else to chew.
import { box, path } from '../../town-games/draw.ts'
import type { Point } from '../../town-games/stage.ts'
import type { Rect } from '../shop/kind.ts'
import { MADE, sign } from '../shop/look.ts'
import { at, beast } from './beasts.ts'
import { boxOf, colorOf, herdCard, herdPlan, rollCard, type Spot } from './cards.ts'
import { across, down, inFront, round as fenceRound } from './fence.ts'
import { edgeLabel, flowers, meadow, patch, squares, wall } from './field.ts'
import { TUFT } from './heads.ts'
import { middle, share, type Cell, type Shared } from './patches.ts'
import type { Field } from './plan.ts'
import { fed, left, NEEDS, rightHalves, type Beast, type Herd } from './rounds.ts'
import { showSized } from './show-sized.ts'
import {
  layers,
  score,
  troupe,
  whyCard,
  type Given,
  type Line,
  type Showing,
  type Sprite,
} from './stagehand.ts'
import {
  CALLED,
  extraOf,
  fenceMath,
  grassMath,
  HEAD,
  herdAt,
  MID,
  MIDDLE,
  MORE,
  needMath,
  OTHER,
} from './words.ts'

export type { Given, Showing } from './stagehand.ts'
export const makeShow = (given: Given): Showing =>
  given.pen.job === 'sized' ? showSized(given) : showHerds(given)

const ease = (t: number): number => t * t * (3 - 2 * t)
const lerp = (a: number, b: number, t: number): number => a + (b - a) * t
/** Along some points at one speed. */
export function along(points: readonly Point[], t: number): Point & { readonly dx: number } {
  const legs = points.slice(1).map((b, i) => {
    const a = points[i] ?? b
    return { a, b, d: Math.hypot(b.x - a.x, b.y - a.y) }
  })
  let go = t * legs.reduce((s, l) => s + l.d, 0)
  for (const { a, b, d } of legs) {
    if (go <= d && d > 0)
      return { x: lerp(a.x, b.x, go / d), y: lerp(a.y, b.y, go / d), dx: b.x - a.x }
    go -= d
  }
  const [z, y] = [points.at(-1), points.at(-2)]
  return { x: z?.x ?? 0, y: z?.y ?? 0, dx: (z?.x ?? 0) - (y?.x ?? 0) }
}
/** The one who has found Wangari's headwrap: in front of her, at the end of it that it has pulled down. `t`: how far it has got. */
export function chewer(given: Given, who: Beast, color: string, t: number, tug: number): string {
  if (t <= 0) return ''
  const { keeper: k, way, why } = given.plan()
  const { safe } = given.plan().view
  const beside = way === 'side' || way === 'wide'
  const size = Math.min(1.5, k.k * (beside ? 0.46 : 0.36))
  const foot = Math.min(k.y, given.plan().h - 5)
  const [wide, , mid] = boxOf(who)
  // Beside her, but clear of the words on the card where that is next to her.
  const most = way === 'wide' ? why.x + 6 - (wide / 2 - mid) * size : Infinity
  const to = beside ? Math.min(most, k.x + 40 * k.k) : k.x + 12 * k.k
  const x = lerp(beside ? to + 40 : to + 90, to, ease(Math.min(1, t * 1.6)))
  // The end of the wrap, from beside her head to its mouth.
  const pull = Math.max(0, Math.min(1, (t - 0.55) * 2.4))
  const from = { x: k.x + (beside ? 21 : 20) * k.k, y: k.y - 92 * k.k }
  const mouth = {
    x: x - 33 * size,
    y: foot - (who === 'goose' ? 52 : who === 'pig' ? 24 : 37) * size,
  }
  const end = { x: lerp(from.x, mouth.x, pull), y: lerp(from.y, mouth.y, pull) }
  const sag = Math.sin(tug * Math.PI * 6) * 3 * (1 - tug)
  const d = `M${from.x.toFixed(1)} ${from.y.toFixed(1)}C${(from.x + 16 + sag).toFixed(1)} ${lerp(from.y, end.y, 0.4).toFixed(1)} ${(end.x - 12 - sag).toFixed(1)} ${lerp(from.y, end.y, 0.7).toFixed(1)} ${end.x.toFixed(1)} ${end.y.toFixed(1)}`
  const cloth =
    pull > 0
      ? path(d, { w: 15 }) +
        path(d, { ink: '#f2bd35', w: 10 }) +
        path(d, { ink: '#3f9b57', w: 3, more: 'stroke-dasharray="7 6"' })
      : ''
  return at(
    safe.left,
    safe.top,
    cloth +
      at(
        x,
        foot,
        `<g transform="scale(-1 1)">${beast(who, { mood: pull >= 1 ? 'sly' : 'calm', scarf: color, jaw: Math.abs(Math.sin(tug * Math.PI * 5)), ...(t < 0.6 ? { step: t * 3 } : {}) })}</g>`,
        size,
      ) +
      (pull >= 1
        ? path(`M${(mouth.x - 5).toFixed(1)} ${(mouth.y - 4).toFixed(1)}l9 9`, {
            ink: '#f2bd35',
            w: 8,
          })
        : ''),
  )
}

interface Goer {
  readonly id: string
  readonly herd: Herd
  readonly j: number
  readonly i: number
  readonly color: string
  /** Its patch, if there is one for it. */
  readonly cells: readonly Cell[] | null
  readonly chews: boolean
  t: number
  /** How far its patch has turned its color. */
  got: number
}

function showHerds(given: Given): Showing {
  const { shop, layer, near, pen, work, end, plan } = given
  const two = pen.job === 'two'
  const has = fed(pen, work)
  const flip = plan().field.turned
  const [cols, rows] = flip ? [work.h, work.w] : [work.w, work.h]
  /** Each kind's part: from which column on, and how many. */
  const parts = two
    ? [
        { from: 0, cols: work.mid },
        { from: work.mid, cols: cols - work.mid },
      ]
    : [{ from: 0, cols }]
  const shared: Shared[] = parts.map((q, j) =>
    share(q.cols, rows, NEEDS[herdAt(pen, j).who], has[j] ?? 0),
  )
  const lost = pen.herds.reduce((s, h, j) => s + h.n - (has[j] ?? 0), 0)
  const goers: Goer[] = pen.herds.flatMap((herd, j) => {
    const q = parts[j]
    // Those who go in first go furthest from the gate.
    const patches = (shared[j]?.patches ?? [])
      .map((cells) => cells.map(([c, r]): Cell => [c + (q?.from ?? 0), r]))
      .toSorted((a, b) => middle(b)[1] * -1 - middle(a)[1] * -1 || middle(a)[0] - middle(b)[0])
    return Array.from({ length: herd.n }, (_, i) => ({
      id: `${String(j)}-${String(i)}`,
      herd,
      j,
      i,
      color: colorOf(i + j * (pen.herds[0]?.n ?? 0)),
      cells: patches[i] ?? null,
      chews: false,
      t: 0,
      got: 0,
    }))
  })
  const outside = goers.filter((g) => !g.cells)
  // PB §3: one of those who are left out. Only one of them goes to her.
  const hungry = outside.at(-1)
  if (hungry) Object.assign(hungry, { chews: true })

  // ── what moves ──
  let gate = 0
  let bloom = 0
  let joy = 0
  let chew = 0
  let tug = 0
  let counted = 0
  let math: number[] = []
  let shut = false

  const side = plan().way === 'side' && !two
  // PB-07: right by the low wall its post would stand before what is written there.
  const first = (): number => (plan().small && pen.job === 'wall' ? 1 : 0)
  const gates = (f: Field): { side: number; front: number[] } =>
    side
      ? {
          side: Math.min(rows - 1, Math.max(first(), Math.round((plan().h * 0.36 - f.y) / f.s))),
          front: [],
        }
      : { side: -1, front: parts.map((q) => q.from + Math.min(q.cols - 1, Math.floor(q.cols / 2))) }
  const sizeIn = (f: Field, who: Beast): number => {
    const [bw, bh] = boxOf(who)
    return Math.min((f.s * Math.sqrt(NEEDS[who]) * 0.96) / bw, (f.s * 1.75) / bh)
  }
  /** Where they stood on their card: worked out once for each window. */
  const stood = new Map<string, readonly Spot[]>()
  function spotsOf(r: Rect, h: Herd): readonly Spot[] {
    const key = [h.who, ...Object.values(r)].join()
    const all = stood.get(key) ?? herdPlan(r, h, extraOf(pen) !== '').spots
    stood.set(key, all)
    return all
  }
  /** Where each of those without a patch stands, and which way it looks. */
  function waits(f: Field, g: Goer): { x: number; y: number; k: number; back: boolean } {
    const mine = outside.filter((o) => o.j === g.j && !o.chews)
    const i = mine.indexOf(g)
    const [bw, bh] = boxOf(g.herd.who)
    const q = plan()
    const x1 = f.x + cols * f.s
    const room = (q.way === 'side' ? q.why.x - 6 : q.w - 4) - x1
    let k = Math.min(sizeIn(f, g.herd.who), 1.05)
    if (!two && room > 46) {
      const high = rows * f.s + f.s * 0.5
      k = Math.min(k, room / bw)
      const per = Math.max(1, Math.floor(high / (bh * k * 0.62)))
      const lines = Math.ceil(mine.length / per)
      const apart = Math.min(bw * k * 0.72, lines > 1 ? (room - bw * k) / (lines - 1) : 0)
      const [c, r] = [Math.floor(i / per), i % per]
      const inLine = Math.min(per, mine.length - c * per)
      return {
        x: x1 + bw * k * 0.36 + 3 + c * apart,
        y:
          f.y +
          (high * (r + 1)) / (inLine + 0.0) -
          (high / inLine) * 0.5 +
          bh * k * 0.42 +
          (c % 2) * 6,
        k,
        back: true,
      }
    }
    // Along the front, before their own part.
    const part = parts[g.j] ?? { from: 0, cols }
    const [a, w] = [f.x + part.from * f.s, part.cols * f.s]
    k = Math.min(k, 0.8)
    const each = Math.min(bw * k * 0.86, w / mine.length)
    return {
      x: a + w / 2 + (i - (mine.length - 1) / 2) * each,
      y: f.y + rows * f.s + 20 + (i % 2) * 7,
      k,
      back: i >= mine.length / 2,
    }
  }
  function sprite(g: Goer): { readonly it: Sprite; readonly inside: boolean } | null {
    const { herds, field: f } = plan()
    const r = herds[g.j]
    const who = g.herd.who
    const spot = r && spotsOf(r, g.herd)[g.i]
    if (!spot || g.t <= 0) return null
    if (g.chews && g.t >= 1) return null
    const open = gates(f)
    const x1 = f.x + cols * f.s
    const foot = f.y + rows * f.s
    const col = open.front[g.j] ?? 0
    const door =
      open.side >= 0
        ? { x: x1, y: f.y + (open.side + 0.9) * f.s }
        : { x: f.x + (col + 0.5) * f.s, y: foot }
    const before = open.side >= 0 ? { x: x1 + f.s * 0.8, y: door.y } : { x: door.x, y: foot + 24 }
    let to: { x: number; y: number; k: number; back: boolean }
    const path0: Point[] = [spot]
    if (g.cells) {
      const [mx, my] = middle(g.cells)
      const k = sizeIn(f, who)
      const [bw, bh, mid] = boxOf(who)
      const part = parts[g.j] ?? { from: 0, cols }
      const [l, wide] = [f.x + part.from * f.s, part.cols * f.s]
      to = {
        // All of it on its own side of the fence.
        x: Math.max(
          l + (bw / 2 - mid) * k,
          Math.min(l + wide - (bw / 2 + mid) * k, f.x + mx * f.s - mid * k),
        ),
        y: Math.min(f.y + my * f.s + bh * k * 0.36, f.y + rows * f.s - 4),
        k,
        back: false,
      }
      if (open.side < 0 && spot.x > x1 && spot.y < foot) path0.push({ x: x1 + 26, y: foot + 26 })
      path0.push(before, door, to)
    } else if (g.chews) {
      const { keeper } = plan()
      to = { x: keeper.x + 70 * keeper.k, y: keeper.y - 5, k: spot.k, back: true }
      path0.push({ x: Math.max(x1 + 20, spot.x - 40), y: foot + 24 }, to)
    } else {
      to = waits(f, g)
      if (two && spot.y < foot) path0.push({ x: x1 + 26, y: foot + 24 })
      path0.push(to)
    }
    const arrived = g.t >= 1
    const p = along(path0, ease(g.t))
    const kicks = arrived && g.cells && joy > 0 && joy < 1
    // They take turns at it.
    const beat = kicks ? Math.sin(((joy * 3 + g.i * 0.17) % 1) * Math.PI) : 0
    const step = Math.floor(((g.t * 4) % 1) * 4) / 4
    const how = !arrived
      ? 'stand'
      : g.cells
        ? beat > 0.35
          ? 'kick'
          : kicks
            ? 'stand'
            : 'lie'
        : 'stand'
    const mood = g.cells
      ? arrived
        ? joy > 0
          ? 'glad'
          : 'calm'
        : 'calm'
      : arrived
        ? 'sad'
        : 'calm'
    const munch = arrived && g.cells !== null && joy <= 0
    const pose = {
      how,
      mood,
      scarf: g.color,
      ...(arrived ? {} : { step }),
      ...(munch ? { bite: TUFT } : {}),
    } as const
    const k = lerp(spot.k, to.k, Math.min(1, g.t * 1.6))
    return {
      inside: g.cells !== null && g.t > 0.55,
      it: {
        id: g.id,
        look: [how, mood, arrived ? 'x' : step, munch].join(),
        svg: () => beast(who, pose),
        x: arrived ? to.x : p.x,
        y: (arrived ? to.y : p.y) - beat * f.s * 0.32,
        k,
        back: arrived ? to.back : p.dx < -2,
      },
    }
  }

  const { all, put } = layers(given, layer, 9)
  const seatIn = troupe(shop, all[3])
  const seatOut = troupe(shop, all[8])
  const nearBy = layers(given, near, 1)

  // ── the math (PB-10, PB-20) ──
  const lines: Line[] = pen.herds.flatMap((h, j): Line[] => {
    const q = parts[j]
    const [c, r] = [q?.cols ?? cols, rows]
    const ok = (has[j] ?? 0) === h.n
    return [
      { head: two ? HEAD.of(CALLED[h.who][1]) : HEAD.grass, math: grassMath(r, c), ok, mine: true },
      { head: HEAD.need, math: needMath(h), ok: false },
    ]
  })
  if (end.right) lines.push({ head: HEAD.fence, math: fenceMath(pen, rows, cols), ok: true })
  const slid = two && rightHalves(pen).some(([w, h]) => w === work.w && h === work.h)
  const note = end.right ? '' : two ? (slid ? MID : OTHER) : MORE
  math = lines.map(() => 0).concat(0)

  function draw(): void {
    const q = plan()
    const { field: f } = q
    const where = Object.values(f)
    const open = gates(f)
    put(
      0,
      where,
      () =>
        squares(f) +
        (q.wall ? wall(q.wall) : '') +
        edgeLabel(q.label.x, q.label.y) +
        meadow(f, cols, rows),
    )
    // In tenths: nobody sees finer steps than that.
    const grown = Math.round(bloom * 10) / 10
    const patches = goers.filter((g) => g.cells && g.got > 0)
    put(
      1,
      [
        ...where,
        patches.map((g) => g.id + String(Math.ceil(g.got * 3))).join(),
        Math.round(bloom * 10),
        Math.ceil(counted),
        counted >= rows,
      ],
      () => {
        let s = ''
        for (const g of patches)
          if (g.cells) s += patch(f, g.cells, g.color, Math.ceil(g.got * 3) / 3)
        if (grown > 0)
          shared.forEach((o, j) => {
            o.spare.forEach(([c, r], i) => {
              s += flowers(
                f.x + (c + (parts[j]?.from ?? 0)) * f.s,
                f.y + r * f.s,
                f.s,
                i,
                grown * 1.6 - (i / Math.max(4, o.spare.length)) * 0.6,
              )
            })
          })
        // The row that is being counted.
        const row = Math.ceil(counted) - 1
        if (counted > 0 && counted < rows)
          s += box(f.x, f.y + row * f.s, cols * f.s, f.s, 3, {
            fill: 'rgba(255,255,255,.45)',
            ink: MADE,
            w: 3,
          })
        return s
      },
    )
    const g = shut ? 0 : Math.round(gate * 8) / 8
    const fence = fenceRound(f.x, f.y, cols, rows, f.s, {
      top: pen.job !== 'wall',
      mid: two ? work.mid : 0,
      ...(open.side >= 0 ? { side: open.side } : { front: open.front }),
    })
    // The back of the fence is under everybody who is inside.
    put(4, where, () => fence.front)
    put(5, [...where, g], () => {
      const [x1, foot] = [f.x + cols * f.s, f.y + rows * f.s]
      return open.side >= 0
        ? down(x1, f.y + open.side * f.s, 1 - g, f.s) +
            across(x1 + 2, f.y + (open.side + 1) * f.s, g, f.s)
        : open.front
            .map(
              (c) =>
                inFront(f.x + c * f.s, foot, 1 - g, f.s) + down(f.x + c * f.s, foot, g * 0.8, f.s),
            )
            .join('')
    })
    const seats = goers.map(sprite)
    put(2, where, () => fence.back)
    seatIn(seats.flatMap((s) => (s?.inside ? [s.it] : [])))
    seatOut(seats.flatMap((s) => (s && !s.inside ? [s.it] : [])))
    // How many squares, row by row.
    put(6, [...where, Math.floor(counted)], () => {
      let s = ''
      // PB-07: they would lie over each other.
      if (q.small && f.s < 16) return s
      for (let r = 0; r < Math.floor(counted); r++)
        for (const [j, p] of parts.entries()) {
          const n = String((r + 1) * p.cols)
          const size = q.small ? Math.max(11, f.s * 0.5) : Math.min(16, f.s * 0.5)
          const w = 12 + n.length * size * 0.58
          const x = two && j === 1 ? f.x + cols * f.s + 4 + w / 2 : f.x - 4 - w / 2
          const y = f.y + (r + 0.5) * f.s
          s +=
            box(x - w / 2, y - size * 0.74, w, size * 1.48, 6, {
              fill: '#fffef8',
              ink: MADE,
              w: 2,
            }) + sign(x, y, n, size, MADE)
        }
      return s
    })
    // The cards: who is still waiting, and then the math in their place.
    const gone = goers.map((o) => (o.t > 0 ? 1 : 0)).join('')
    const settled = math.some((t) => t > 0)
    put(7, [settled, gone, math.map((t) => t.toFixed(1)).join(), ...Object.values(q.why)], () =>
      settled
        ? whyCard(q.why, lines, note, math)
        : pen.herds
            .map((h, j) => {
              const r = q.herds[j]
              const from = j * (pen.herds[0]?.n ?? 0)
              return r
                ? herdCard(
                    r,
                    h,
                    from,
                    (i) => goers.some((o) => o.j === j && o.i === i && o.t > 0),
                    extraOf(pen) !== '',
                  )
                : ''
            })
            .join('') + rollCard(q.roll, left(pen, work), pen.roll, 0, two ? MIDDLE : ''),
    )
    nearBy.put(0, [chew.toFixed(2), tug.toFixed(2), ...Object.values(q.keeper)], () =>
      hungry ? chewer(given, hungry.herd.who, hungry.color, chew, tug) : '',
    )
  }

  // ── when ──
  const { steps, step } = score(given)
  step(0.05, 0.35, (t) => (gate = ease(t)), ['creak'])
  const gap = Math.min(0.3, 2.9 / goers.length)
  const order = two ? goers.toSorted((a, b) => a.i / a.herd.n - b.i / b.herd.n || a.j - b.j) : goers
  let last = 0.35
  order.forEach((g, i) => {
    const [from, lasts] = [0.35 + i * gap, 0.95]
    last = from + lasts
    step(
      from,
      lasts,
      (t) => (g.t = Math.max(0.001, t)),
      ...(i % 3 === 0 ? [['patter'] as const] : []),
    )
    if (g.cells) step(last, 0.22, (t) => (g.got = t), ['pop'])
  })
  last += 0.25
  step(
    last,
    0.2,
    (t) => {
      gate = 1 - t
      if (t >= 1) shut = true
    },
    ['clack'],
  )
  if (end.right) {
    if (shared.some((s) => s.spare.length)) step(last + 0.15, 0.6, (t) => (bloom = t), ['bloom', 3])
    step(last + 0.35, 1.3, (t) => (joy = t), ['bleat'], ['star'])
    last += 1.75
  } else {
    if (lost) {
      step(last, 0.8, (t) => (chew = t), [hungry?.herd.who === 'sheep' ? 'baa' : 'bleat'])
      step(last + 0.8, 0.8, (t) => (tug = t), ['cloth'], ['munch'])
    }
    last += 1.4
  }
  step(last, rows * 0.17, (t) => (counted = t * rows), ['tick'])
  last += rows * 0.17 + 0.1
  math.forEach((_, i) => {
    if (i === lines.length && !note) return
    step(last, 0.25, (t) => (math[i] = Math.max(0.01, t)), ['write'])
    last += 0.28
  })
  return { steps, draw }
}
