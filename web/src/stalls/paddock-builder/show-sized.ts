// What a result shows at level 4 (specs/stalls/w04-paddock-builder.md PB-19): the animals try the paddock's size, and then the roll runs out all
// the way round it. It closes, or it stops short and one of them strolls off, or what is over winds up round Wangari.
import { box, path } from '../../town-games/draw.ts'
import type { Point } from '../../town-games/stage.ts'
import { MADE } from '../shop/look.ts'
import { at, beast } from './beasts.ts'
import { boxOf, colorOf, onShelf, orderCard, shelfCard } from './cards.ts'
import { across, down, post, roll, tag, WOOD } from './fence.ts'
import { bare, farSide, hedge, hedgeTag, rule } from './ground.ts'
import type { Ground } from './plan.ts'
import { herdAt, HEAD, roundAsk, roundMath, sizeAsk, sizeMath } from './words.ts'
import { rollOf, round } from './rounds.ts'
import { along } from './show.ts'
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

const ease = (t: number): number => t * t * (3 - 2 * t)
const lerp = (a: number, b: number, t: number): number => a + (b - a) * t

/** The fence so far, `n` yards of it: down the hedge first, along the rule, up the far side, and back along the top. */
function laid(
  g: Ground,
  long: number,
  far: number,
  n: number,
): { back: string; front: string; end: Point } {
  const { x, foot, s } = g
  const [top, right] = [foot - long * s, x + far * s]
  const part = (from: number, most: number): number => Math.max(0, Math.min(most, n - from))
  const [a, b, c, d] = [
    part(0, long),
    part(long, far),
    part(long + far, long),
    part(2 * long + far, far),
  ]
  const back = (d > 0 ? across(right - d * s, top, d, s) : '') + (n > 0 ? post(x, top, s) : '')
  const front =
    down(x, top, a, s) +
    (c > 0 ? down(right, foot - c * s, c, s) : '') +
    (b > 0 ? across(x, foot, b, s) : '') +
    (n >= long ? post(x, foot + 1, s) : '') +
    (n >= long + far ? post(right, foot + 1, s) : '') +
    (n >= 2 * long + far ? post(right, top, s) : '')
  const end =
    d > 0
      ? { x: right - d * s, y: top }
      : c > 0
        ? { x: right, y: foot - c * s }
        : b > 0
          ? { x: x + b * s, y: foot }
          : { x, y: top + a * s }
  return { back, front, end }
}
/** Where there is no fence, once the roll is used up: what of the way round is still open. */
function open(g: Ground, long: number, far: number, n: number): string {
  const { x, foot, s } = g
  const [top, right] = [foot - long * s, x + far * s]
  const from = (a: number, most: number): number => Math.max(0, Math.min(most, n - a))
  const [c, d] = [from(long + far, long), from(2 * long + far, far)]
  const b = from(long, far)
  let way = ''
  if (b < far) way += `M${String(x + b * s)} ${String(foot)}H${String(right)}`
  if (c < long) way += `M${String(right)} ${String(foot - c * s)}V${String(top)}`
  if (d < far) way += `M${String(right - d * s)} ${String(top)}H${String(x)}`
  return (
    path(way, { ink: '#fff', w: 8 }) +
    path(way, { ink: '#d9402f', w: 4.4, more: 'stroke-dasharray="10 8"' })
  )
}
/** So many turns of fence round somebody, the part of each that is in front of them. */
export function wound(x: number, y: number, k: number, turns: number): string {
  let s = ''
  for (let i = 0; i < Math.ceil(turns); i++) {
    const t = Math.min(1, turns - i)
    const [rx, ry, high] = [(25 + (i % 2) * 2) * k, 7 * k, 19 * k]
    const cy = y - (7 + i * 15) * k
    const many = 13
    for (let j = 0; j < many * t; j++) {
      const a = Math.PI * ((j + 0.5) / many)
      const [px, py] = [x - Math.cos(a) * rx, cy + Math.sin(a) * ry]
      const w = Math.max(3, 4.4 * k * (0.4 + 0.6 * Math.sin(a)))
      s += path(
        `M${(px - w / 2).toFixed(1)} ${py.toFixed(1)}v${(-high + w * 0.5).toFixed(1)}l${(w / 2).toFixed(1)} ${(-w * 0.6).toFixed(1)}l${(w / 2).toFixed(1)} ${(w * 0.6).toFixed(1)}V${py.toFixed(1)}Z`,
        { fill: WOOD.fill, ink: WOOD.edge, w: 2 },
      )
    }
    if (t >= 1)
      for (const q of [0.34, 0.68])
        s += path(
          `M${(x - rx).toFixed(1)} ${(cy - high * q).toFixed(1)}A${rx.toFixed(1)} ${ry.toFixed(1)} 0 0 0 ${(x + rx).toFixed(1)} ${(cy - high * q).toFixed(1)}`,
          { ink: '#6b7683', w: 2 },
        )
  }
  return s
}

export function showSized(given: Given): Showing {
  const { shop, layer, near, pen, work, end, plan } = given
  const herd = herdAt(pen, 0)
  const who = herd.who
  const [has, way] = [rollOf(pen, work), round(pen, work)]
  const far = work.far
  const over = Math.max(0, has - way)

  const walk = Array.from({ length: herd.n }, () => 0)
  let grid = 0
  let ran = 0
  let coil = 0
  let stroll = 0
  let joy = 0
  let squeeze = 0
  let hop = 0

  const lines: Line[] = []
  if (end.sized) lines.push({ head: HEAD.size, math: sizeMath(pen), ok: true, mine: true })
  else lines.push({ head: HEAD.size, math: sizeAsk(pen), ok: false, mine: true })
  if (end.closed) lines.push({ head: HEAD.round, math: roundMath(pen, far), ok: true })
  else if (end.sized) lines.push({ head: HEAD.round, math: roundAsk(pen, far), ok: false })
  const math = [...lines.map(() => 0), 0]

  const { all, put } = layers(given, layer, 6)
  const seat = troupe(shop, all[2])
  const nearBy = layers(given, near, 1)
  const small = end.kind === 'small'

  function sprite(i: number): Sprite | null {
    const t = walk[i] ?? 0
    if (t <= 0) return null
    const { ground: g } = plan()
    const [bw, bh, mid] = boxOf(who)
    const [w, h] = [far * g.s, pen.side * g.s]
    const cols = Math.max(1, Math.min(herd.n, Math.round(Math.sqrt((herd.n * w) / h))))
    const rows = Math.ceil(herd.n / cols)
    const inRow = Math.floor(i / cols) === rows - 1 ? herd.n - (rows - 1) * cols : cols
    // They are as big whatever the paddock is: in one that is too small there is hardly room.
    const k = Math.min(
      0.92,
      (g.s * 3.6) / bw + 0.12,
      small ? 0.86 : (h * 0.92) / rows / bh,
      small ? 0.86 : (w * 0.96) / cols / bw,
    )
    const top = g.foot - h
    const to = {
      x: g.x + (w * ((i % cols) + 0.5)) / inRow - mid * k * 0.6,
      y: Math.min(
        g.foot - 3,
        top + (h * (Math.floor(i / cols) + 1)) / rows - Math.max(4, (h / rows - bh * k) * 0.42),
      ),
    }
    const from = { x: plan().w + 50, y: top - 4 }
    const gone = stroll > 0 && i === herd.n - 1
    // Out over the open side, and on to the good grass beyond where there is some.
    const out: Point[] =
      far <= 15
        ? [
            to,
            { x: g.x + w * 0.7, y: top - 2 },
            { x: g.x + w + 20, y: top },
            { x: g.x + w + 48, y: top + h * 0.62 },
          ]
        : [to, { x: g.x + w * 0.4, y: top + 8 }, { x: g.x + w * 0.62, y: top - 6 }]
    const p = gone
      ? along(out, ease(stroll))
      : along([from, { x: g.x + Math.min(w * 0.7, w - 6), y: top - 2 }, to], ease(t))
    const arrived = t >= 1 && !gone
    const beat = arrived && joy > 0 && joy < 1 ? Math.sin(((joy * 3 + i * 0.21) % 1) * Math.PI) : 0
    const moving = !arrived && !(gone && stroll >= 1)
    const step = moving ? Math.floor((((gone ? stroll : t) * 4) % 1) * 4) / 4 : null
    const how = beat > 0.35 ? 'kick' : arrived && !small && joy <= 0 && grid > 0 ? 'lie' : 'stand'
    const mood = gone
      ? stroll >= 1
        ? 'sly'
        : 'glad'
      : arrived && small && grid > 0
        ? 'sad'
        : joy > 0
          ? 'glad'
          : 'calm'
    const puff =
      small && squeeze > 0 && squeeze < 1 ? Math.sin(squeeze * Math.PI * 6 + i * 2) * 3 : 0
    return {
      id: String(i),
      look: [how, mood, step].join(),
      svg: () => beast(who, { how, mood, scarf: colorOf(i), ...(step === null ? {} : { step }) }),
      x: p.x + puff,
      y: p.y - beat * 10,
      k,
      back: gone ? false : arrived ? i % 2 === 1 : p.dx < 0,
    }
  }

  function draw(): void {
    const q = plan()
    const { ground: g } = q
    const [w, h] = [far * g.s, pen.side * g.s]
    const top = g.foot - h
    const where = Object.values(g)
    put(0, [...where, Math.round(grid * pen.side), grid > 0 && grid < 1], () => {
      let s = bare(g, pen.side, far)
      // The squares were there all the time: they come up row by row.
      const shown = Math.round(grid * pen.side)
      let d = ''
      for (let r = 0; r < shown; r++) {
        d += `M${g.x.toFixed(1)} ${(top + r * g.s).toFixed(1)}h${w.toFixed(1)}`
        for (let c = 1; c < far; c++)
          d += `M${(g.x + c * g.s).toFixed(1)} ${(top + r * g.s).toFixed(1)}v${g.s.toFixed(1)}`
      }
      if (d) s += path(d, { ink: '#d9f7b8', w: 1.6 })
      if (grid > 0 && grid < 1)
        s += box(g.x, top + Math.max(0, shown - 1) * g.s, w, g.s, 2, {
          fill: 'rgba(255,255,255,.45)',
          ink: MADE,
          w: 2.4,
        })
      return s + hedge(g, pen.side) + rule(g, far)
    })
    const yards = Math.min(ran, way)
    // Yard by yard, while the roll itself runs on.
    const set = yards >= Math.min(has, way) - 1e-6 ? yards : Math.floor(yards)
    const fence = laid(g, pen.side, far, set)
    const { end: tip } = laid(g, pen.side, far, yards)
    put(1, [...where, set], () => fence.back)
    seat(walk.flatMap((_, i) => sprite(i) ?? []))
    const gap = has < way && ran >= has - 1e-6
    put(3, [...where, set, gap], () => {
      // Each side has its yards on it as soon as the fence has gone along it.
      const letters = Math.max(14, Math.min(17, g.s * 0.5))
      const done = (n: number): boolean => set >= n - 1e-6
      return (
        (set < pen.side + far && !gap
          ? `<g opacity=".55">${farSide(g, pen.side, far, far)}</g>`
          : '') +
        (gap ? open(g, pen.side, far, set) : '') +
        fence.front +
        (done(pen.side) ? tag(g.x - 6, g.foot - h / 2, pen.side, letters) : hedgeTag(g, pen.side)) +
        (done(pen.side + far) ? tag(g.x + w / 2, g.foot - 2, far, letters) : '') +
        (done(2 * pen.side + far) ? tag(g.x + w + 6, g.foot - h / 2, pen.side, letters) : '') +
        (done(way) ? tag(g.x + w / 2, top - 6, far, letters) : '')
      )
    })
    put(4, [...where, yards.toFixed(1), coil.toFixed(2), hop.toFixed(2)], () => {
      if (hop <= 0) return ''
      // The roll itself, thinner with every yard. What is over goes on to Wangari.
      const left = has - yards
      const k = Math.min(0.95, g.s / 24 + 0.12)
      const from = onShelf(q.shelf, pen.rolls.length)[work.pick ?? 0]
      const start = from ? { x: from.x + from.w / 2, y: from.y + from.h * 0.7 } : tip
      if (hop < 1) {
        const p = {
          x: lerp(start.x, g.x, ease(hop)),
          y: lerp(start.y, top, ease(hop)) - Math.sin(hop * Math.PI) * 60,
        }
        return at(p.x, p.y, roll(1), k)
      }
      if (coil > 0) {
        const p = {
          x: lerp(tip.x, q.keeper.x + 30 * q.keeper.k, ease(Math.min(1, coil * 2.4))),
          y: lerp(tip.y, Math.min(q.h - 8, q.keeper.y), ease(Math.min(1, coil * 2.4))),
        }
        return coil < 0.42 ? at(p.x, p.y, roll(left / has), k) : ''
      }
      if (left <= 0.01 && yards >= way - 0.01) return ''
      return at(tip.x, tip.y + 3, roll(Math.max(0, left / has), left > 0.5), k)
    })
    const settled = math.some((t) => t > 0)
    put(
      5,
      [
        settled,
        math.map((t) => t.toFixed(1)).join(),
        hop > 0,
        ...Object.values(q.why),
        ...Object.values(q.shelf),
      ],
      () =>
        settled
          ? whyCard(q.why, lines, '', math)
          : orderCard(q.order, pen) +
            shelfCard(q.shelf, pen, work.pick, hop > 0 ? work.pick : null),
    )
    nearBy.put(0, [Math.round(coil * 24), ...where, ...Object.values(q.keeper)], () => {
      const { safe } = q.view
      return at(
        safe.left,
        safe.top,
        coil > 0.4 ? wound(q.keeper.x, q.keeper.y, q.keeper.k, ((coil - 0.4) / 0.6) * 3) : '',
      )
    })
  }

  // ── when ──
  const { steps, step } = score(given)
  walk.forEach((_, i) => {
    step(
      0.1 + i * 0.22,
      0.9,
      (t) => (walk[i] = Math.max(0.001, t)),
      ...(i % 2 ? [] : [['patter'] as const]),
    )
  })
  let last = 0.1 + (herd.n - 1) * 0.22 + 0.95
  step(last, pen.side * 0.09, (t) => (grid = Math.max(0.001, t)), ['tick'])
  last += pen.side * 0.09 + 0.1
  if (small) step(last, 0.8, (t) => (squeeze = t), [who === 'sheep' ? 'baa' : 'bleat'])
  step(last, 0.3, () => undefined, end.sized ? ['ding'] : ['wobble'])
  last += end.sized ? 0.35 : 0.8
  step(last, 0.45, (t) => (hop = Math.max(0.001, t)), ['hop'])
  last += 0.45
  const runs = 1.9 * Math.min(1, has / way)
  step(last, runs, (t) => (ran = t * Math.min(has, way)), ['slide'])
  for (let i = 0.2; i < runs; i += 0.24) step(last + i, 0, () => undefined, ['clack'])
  last += runs + 0.05
  if (end.closed) {
    step(last, 0.2, () => undefined, ['snap'])
    last += 0.25
  } else if (over) {
    step(last, 1.5, (t) => (coil = Math.max(0.001, t)), ['windup'])
    last += 1.55
  } else {
    step(last, 1.3, (t) => (stroll = Math.max(0.001, t)), ['patter'])
    last += 1.35
  }
  if (end.right) {
    step(last, 1.2, (t) => (joy = Math.max(0.001, t)), ['bleat'], ['star'])
    last += 1.2
  }
  lines.forEach((_, i) => {
    step(last, 0.25, (t) => (math[i] = Math.max(0.01, t)), ['write'])
    last += 0.3
  })
  return { steps, draw }
}
