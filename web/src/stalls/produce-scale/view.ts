// The Produce Scale up close (specs/stalls/w04-produce-scale.md): a balance with something on one pan, a rack of brass weights that
// all look alike, and a slate that writes down what the balance showed.
import { box, oval, path } from '../../town-games/draw.ts'
import { ease, lerp, type Finger, type Point, type Step } from '../../town-games/stage.ts'
import type { Judged, Kind, Layout, Rect, Shop, ShopGame } from '../shop/kind.ts'
import { GIVEN, move, sign, wall } from '../shop/look.ts'
import { art } from './lessons.ts'
import { THINGS, type Thing } from './produce.ts'
import { inOrder, judge, ROUNDS, worth, type Rack, type Verdict } from './rounds.ts'
import { LESSONS, NAME, OPENING, RESULT } from './words.ts'

const CHALK = '#f6f2e6'
const ANSWER = '#ffe08a'
/** How long a weight is in the air, and when the slate writes after it lands, in seconds. */
const AIR = 0.32
const WRITES = 1
const SETTLED = 2.6
const s1 = (v: number): string => v.toFixed(1)

function plan(at: Layout, round: Rack) {
  const { play, corner, shape, view } = at
  const n = round.weights.length
  const finger = 49 * view.dp
  const wide = shape === 'wide'
  const tall = shape === 'tall'
  const across = (wide ? corner.x - 14 : play.x + play.w - 10) - play.x - 10
  const rows = across / n - 8 >= finger ? 1 : 2
  const most = Math.ceil(n / rows)
  const deep = rows === 2 ? 2 * (finger + 14) + 34 : 136
  const zone: Rect = { x: play.x + 10, y: play.y + play.h - deep, w: across, h: deep }
  const edge = zone.y - 20
  const high = edge - play.y
  const slateH = tall ? Math.min(round.tries === 1 ? 190 : 250, high * 0.44) : high - 26
  const slate: Rect = tall
    ? { x: play.x + play.w * 0.12, y: play.y + 16, w: play.w * 0.76, h: slateH }
    : {
        x: play.x + play.w * 0.62,
        y: play.y + 8,
        w: play.w * 0.38 - 6,
        h: Math.min(slateH, round.tries === 1 ? 240 : 330),
      }
  const b: Rect = tall
    ? { x: play.x, y: slate.y + slate.h + 14, w: play.w, h: edge - slate.y - slate.h - 14 }
    : { x: play.x, y: play.y + 4, w: play.w * 0.6, h: high - 4 }
  const lines = round.tries + 1
  const each = (slate.h - 26) / lines
  const line = (i: number): Rect => ({
    x: slate.x + 12,
    y: slate.y + 13 + i * each,
    w: slate.w - 24,
    h: each,
  })
  // The balance: a beam on a post, and two pans on chains.
  const pivot: Point = { x: b.x + b.w / 2, y: b.y + 34 + b.h * 0.08 }
  const arm = Math.min(b.w * 0.29, b.h * 0.62)
  const drop = Math.max(60, b.h * 0.62 - arm * 0.1)
  const pan = Math.min(arm * 0.68, 96)
  /** How far the beam can lean before a pan is on the counter. */
  const tilt = Math.asin(Math.max(0.12, Math.min(0.9, (edge - 24 - pivot.y - drop) / arm)))
  const pitch = Math.min(across / most, 134)
  const w = Math.min(pitch - 8, 112)
  const h = Math.min(rows === 2 ? finger + 6 : 92, w * 1.02)
  /** Where the weight in this place of the rack stands: the middle of its foot. `room` is how much of the rack's length there is. */
  const spot = (k: number, room = 1): Rect => {
    const row = Math.floor(k / most)
    const count = row === rows - 1 ? n - most * row : most
    const step = pitch * room
    const mid = zone.x + (zone.w * room) / 2
    return {
      x: mid + ((k % most) - (count - 1) / 2) * step - (w * room) / 2,
      y: zone.y + zone.h - 16 - h - (rows - 1 - row) * (h + 14),
      w: w * room,
      h,
    }
  }
  /** What of the rack Again leaves free, beside Next. */
  const free = wide ? Math.min(1, (zone.w - 128 * view.dp) / zone.w) : 1
  /** A weight on the pan is the same size however many are on the rack. */
  const big = Math.min(104, pan * 1.4)
  /** The answer line, never lower than a finger. */
  const reach = Math.max(6, (finger - each) / 2)
  return {
    most: tilt,
    reach,
    big,
    zone,
    edge,
    slate,
    line,
    b,
    pivot,
    arm,
    drop,
    pan,
    spot,
    free,
    w,
    h,
    tall,
  }
}

function room(at: Layout): string {
  const { view } = at
  return wall(view, view.bottom - (at.shape === 'wide' ? 40 : 60), {
    wall: '#bfe0a8',
    stripe: '#cfeabb',
    panel: '#8a6a4a',
    groove: '#6e5238',
    floor: '#a9714a',
  })
}

/** A brass weight with its number. They are all the same size, so only the number tells them apart (PS-01). */
function weight(r: Rect, name: string, ink = GIVEN, glow = false): string {
  const { x, y, w, h } = r
  const top = y + h * 0.26
  return (
    path(
      `M${s1(x + w * 0.5)} ${s1(y)}m${s1(-w * 0.13)} 0h${s1(w * 0.26)}q${s1(w * 0.07)} ${s1(h * 0.08)} ${s1(-w * 0.05)} ${s1(h * 0.16)}L${s1(x + w * 0.58)} ${s1(top)}H${s1(x + w * 0.42)}L${s1(x + w * 0.42)} ${s1(y + h * 0.16)}q${s1(-w * 0.12)} ${s1(-h * 0.08)} ${s1(-w * 0.05)} ${s1(-h * 0.16)}Z`,
      { fill: '#f0c04a', ink: '#6b4409', w: 4 },
    ) +
    path(
      `M${s1(x + w * 0.16)} ${s1(top)}H${s1(x + w * 0.84)}Q${s1(x + w)} ${s1(y + h * 0.5)} ${s1(x + w)} ${s1(y + h)}H${s1(x)}Q${s1(x)} ${s1(y + h * 0.5)} ${s1(x + w * 0.16)} ${s1(top)}Z`,
      { fill: glow ? '#ffe27a' : '#e8b64c', ink: glow ? '#c23b14' : '#6b4409', w: glow ? 6 : 4.5 },
    ) +
    path(`M${s1(x + w * 0.12)} ${s1(y + h * 0.86)}V${s1(y + h * 0.6)}`, {
      ink: 'rgba(255,255,255,.6)',
      w: 5,
    }) +
    sign(x + w / 2, y + h * 0.66, name, Math.min(40, h * 0.42, w * 0.37), ink)
  )
}
/** The beam's swing, so many seconds after a weight lands: it dips, goes past, comes back, and settles. */
const sway = (from: number, to: number, s: number): number =>
  s <= 0
    ? from
    : s >= SETTLED
      ? to
      : to +
        ((from - to) * Math.cos(6.4 * s) - 0.12 * Math.sin(6.4 * s)) *
          Math.exp(-2.1 * s) *
          (1 - (s / SETTLED) ** 4)

interface Work {
  readonly tries: readonly number[]
  readonly answer: number | null
  /** Which weight stands in each place of the rack (PS-05). */
  readonly order: readonly number[]
}
function read(work: unknown, r: Rack): Work | null {
  if (typeof work !== 'object' || work === null) return null
  const { tries, answer, order } = work as Record<keyof Work, unknown>
  const n = r.weights.length
  const is = (i: unknown): i is number =>
    typeof i === 'number' && Number.isInteger(i) && i >= 0 && i < n
  const some = (list: unknown): list is number[] =>
    Array.isArray(list) && list.every(is) && new Set(list).size === list.length
  if (!some(tries) || !some(order) || order.length !== n || tries.length > r.tries) return null
  if (answer !== null && !is(answer)) return null
  const found = tries.indexOf(r.answer)
  if (found >= 0 && (found !== tries.length - 1 || answer !== r.answer)) return null
  return { tries, answer, order }
}

function make(shop: Shop): ShopGame<Rack> {
  const { stage } = shop
  const [counterG, slateG, scaleG, rackG, flyG] = Array.from({ length: 5 }, () =>
    stage.group(),
  ) as [SVGGElement, SVGGElement, SVGGElement, SVGGElement, SVGGElement]
  let round: Rack | null = null
  let work: Work = { tries: [], answer: null, order: [] }
  let thing: Thing | null = null
  /** The answer line is asked for before the tries are used up (PS-03). */
  let asking = false
  /** The weight on its way to the pan, and what the balance does when it lands. */
  let act: { i: number; from: Point; angle: number; t: number } | null = null
  let held: { i: number; at: Point; moved: boolean } | null = null
  let end: Verdict | null = null
  // What the result shows.
  let final: { t: number; from: Point; angle: number } | null = null
  let toss = 0
  let ribbon = 0
  let sorted = 0

  const p = () => {
    if (!round) throw new Error('no round')
    return plan(shop.at(), round)
  }
  const name = (i: number): string => round?.weights[i] ?? ''
  const found = (): boolean => !!round && work.tries.includes(round.answer)
  const full = (): boolean => !!round && (work.tries.length >= round.tries || found())
  /** PS-03: a tap puts a weight on the answer line, and not on the pan. */
  const answering = (): boolean => full() || asking || work.answer !== null
  const onPan = (): number | null =>
    final ? work.answer : work.answer === work.tries.at(-1) ? null : (work.tries.at(-1) ?? null)
  /** Which weight the pan shows: a found answer stays on it as well. */
  const shown = (): number | null => (final ? work.answer : (work.tries.at(-1) ?? null))
  /** How far the beam leans: more for a bigger difference. Over 0, the thing's side is down. */
  function lean(i: number | null): number {
    if (!round) return 0
    // An empty pan is higher than any weight leaves it, and a swing past it has some room.
    const all = Math.min(0.31, p().most * 0.86)
    if (i === null) return all
    const off = worth(name(round.answer)) - worth(name(i))
    return off === 0
      ? 0
      : Math.sign(off) * all * (0.23 + 0.55 * Math.sqrt(Math.min(1, Math.abs(off) / 150)))
  }
  const angle = (): number => {
    const { most } = p()
    const now = final
      ? sway(final.angle, lean(work.answer), final.t - AIR)
      : act
        ? sway(act.angle, lean(act.i), act.t - AIR)
        : lean(shown())
    return Math.max(-most, Math.min(most, now))
  }
  const ends = (a: number) => {
    const { pivot, arm } = p()
    const [dx, dy] = [Math.cos(a) * arm, Math.sin(a) * arm]
    return {
      left: { x: pivot.x - dx, y: pivot.y + dy },
      right: { x: pivot.x + dx, y: pivot.y - dy },
    }
  }
  const panAt = (): Point => {
    const { right } = ends(angle())
    return { x: right.x, y: right.y + p().drop }
  }

  const keys = Array.from({ length: 7 }, (_, k) =>
    stage.key('', () => {
      const i = work.order[k]
      if (i !== undefined) choose(i)
    }),
  )
  const slateKey = stage.key(NAME.slate, () => tapSlate())

  function drawCounter(): void {
    const { play, view, shape } = shop.at()
    const { edge, zone } = p()
    const x = play.x - (shape === 'wide' ? 6 : 24)
    const w = view.right - x + 20
    let grooves = ''
    for (let gx = x + 70; gx < x + w; gx += 118)
      grooves += `M${s1(gx)} ${s1(edge + 20)}V${s1(view.bottom)}`
    const { spot } = p()
    const one = spot(0)
    counterG.innerHTML =
      box(x, edge, w, view.bottom - edge + 20, 6, { fill: '#b9783f', ink: '#5a2f14' }) +
      path(grooves, { ink: 'rgba(70,35,10,.3)', w: 5 }) +
      box(x - 8, edge - 8, w + 16, 20, 9, { fill: '#f3cf98', ink: '#5a2f14' }) +
      box(zone.x, zone.y, zone.w, zone.h - 2, 16, { fill: '#7a4a26', ink: '#4a2810' }) +
      (one.y + one.h < zone.y + zone.h - 40
        ? path(`M${s1(zone.x + 6)} ${s1(one.y + one.h + 5)}h${s1(zone.w - 12)}`, {
            ink: '#c98d52',
            w: 9,
          })
        : '') +
      path(`M${s1(zone.x + 6)} ${s1(zone.y + zone.h - 11)}h${s1(zone.w - 12)}`, {
        ink: '#c98d52',
        w: 9,
      })
  }

  /** What was tried, the answer, and at the end where it belongs. */
  function drawSlate(): void {
    const at = p()
    const { slate: s } = at
    const now = round
    const good = thing
    if (!now || !good) return
    let html =
      box(s.x - 9, s.y - 9, s.w + 18, s.h + 18, 14, { fill: '#c98d52', ink: '#5a2f14' }) +
      box(s.x, s.y, s.w, s.h, 8, { fill: '#33544c', ink: '#1d332e', w: 4 })
    const row = (r: Rect) => {
      const size = Math.min(46, r.h * 0.6, r.w * 0.125)
      const y = r.y + r.h / 2
      const mid = r.x + r.w / 2
      return { size, y, mid, icon: Math.min(0.86, (r.h - 10) / 100, size / 46) }
    }
    const small = (x: number, y: number, k: number): string =>
      oval(x, y, 47 * k, 45 * k, { fill: '#e9efe2', w: 0 }) +
      move(x, y + 1, good.art, ` scale(${(k * 0.78).toFixed(3)})`)
    const slot = (x: number, y: number, size: number, on: boolean): string =>
      box(x - size * 1.15, y - size * 0.68, size * 2.3, size * 1.36, 10, {
        ink: on ? '#ff9dbb' : 'rgba(246,242,230,.55)',
        w: on ? 6 : 3,
        more: on ? '' : 'stroke-dasharray="7 8"',
      })
    for (let i = 0; i < now.tries; i++) {
      const { size, y, mid, icon } = row(at.line(i))
      const tried = work.tries[i]
      const writing = act !== null && i === work.tries.length - 1 && act.t < AIR + WRITES
      if (tried !== undefined && !writing) {
        const v = judge(now, tried)
        html +=
          sign(mid - size * 2.1, y, name(tried), size, CHALK) +
          sign(mid, y, v === 'right' ? '=' : v === 'light' ? '<' : '>', size, CHALK) +
          small(mid + size * 1.9, y, icon)
      } else
        html +=
          slot(mid - size * 2.1, y, size, shop.live() && !answering() && i === work.tries.length) +
          sign(mid, y, '?', size, 'rgba(246,242,230,.55)') +
          small(mid + size * 1.9, y, icon)
    }
    const last = at.line(now.tries)
    html += path(`M${s1(last.x + 4)} ${s1(last.y)}h${s1(last.w - 8)}`, {
      ink: 'rgba(246,242,230,.6)',
      w: 4,
    })
    const { size, y, mid, icon } = row(last)
    if (sorted > 0) {
      // PS-10: the thing between its neighbors on the rack.
      const list = inOrder(now)
      const k = list.indexOf(now.answer)
      const near = [list[k - 1], now.answer, list[k + 1]].filter((i) => i !== undefined)
      const s2 = Math.min(size, last.w / (near.length * 3.1))
      near.forEach((i, j) => {
        const x = mid + (j - (near.length - 1) / 2) * s2 * 3.05
        if (j) html += sign(x - s2 * 1.52, y, '<', s2, CHALK)
        html += sign(x, y, name(i), s2, i === now.answer ? ANSWER : CHALK)
      })
    } else {
      html += small(mid - size * 1.9, y, icon) + sign(mid, y, '=', size, CHALK)
      const coming = act !== null && found() && act.t < AIR + WRITES
      html +=
        work.answer === null || coming
          ? slot(mid + size * 2.1, y, size, shop.live() && answering())
          : sign(mid + size * 2.1, y, name(work.answer), size, ANSWER)
    }
    slateG.innerHTML = html
    slateKey.at(last.x, last.y, last.w, last.h)
    slateKey.on(shop.live() && !found())
    slateKey.name(
      work.answer !== null
        ? NAME.slateHas(name(work.answer))
        : answering()
          ? NAME.slateNext
          : NAME.slate,
    )
  }

  function drawScale(): void {
    const at = p()
    const { pivot, arm, drop, pan, edge } = at
    const a = angle()
    const { left, right } = ends(a)
    const good = thing
    if (!good) return
    const foot = edge - 6
    const post =
      path(
        `M${s1(pivot.x - 74)} ${s1(foot)}Q${s1(pivot.x - 60)} ${s1(foot - 26)} ${s1(pivot.x - 14)} ${s1(foot - 30)}L${s1(pivot.x - 8)} ${s1(pivot.y)}H${s1(pivot.x + 8)}L${s1(pivot.x + 14)} ${s1(foot - 30)}Q${s1(pivot.x + 60)} ${s1(foot - 26)} ${s1(pivot.x + 74)} ${s1(foot)}Z`,
        { fill: '#c78f2a', ink: '#5a3608' },
      ) +
      path(`M${s1(pivot.x - 3)} ${s1(pivot.y + 24)}L${s1(pivot.x - 7)} ${s1(foot - 36)}`, {
        ink: '#f3d07a',
        w: 5,
      })
    // The needle shows level against a mark on the post.
    const needle =
      box(pivot.x - 24, pivot.y + 30, 48, 9, 4, { fill: '#fffaf0', ink: '#5a3608', w: 3 }) +
      path(`M${s1(pivot.x)} ${s1(pivot.y + 28)}v12`, { ink: '#2f8f55', w: 5 }) +
      `<g transform="rotate(${s1((-a * 180) / Math.PI)} ${s1(pivot.x)} ${s1(pivot.y)})">${path(`M${s1(pivot.x)} ${s1(pivot.y)}v38`, { ink: '#c23b14', w: 5 })}</g>`
    const beam =
      `<g transform="rotate(${s1((-a * 180) / Math.PI)} ${s1(pivot.x)} ${s1(pivot.y)})">` +
      path(
        `M${s1(pivot.x - arm)} ${s1(pivot.y - 5)}Q${s1(pivot.x)} ${s1(pivot.y - 34)} ${s1(pivot.x + arm)} ${s1(pivot.y - 5)}V${s1(pivot.y + 6)}Q${s1(pivot.x)} ${s1(pivot.y - 6)} ${s1(pivot.x - arm)} ${s1(pivot.y + 6)}Z`,
        { fill: '#e8b64c', ink: '#5a3608' },
      ) +
      '</g>' +
      oval(pivot.x, pivot.y - 8, 13, 13, { fill: '#f3d07a', ink: '#5a3608', w: 4.5 })
    const dish = (q: Point): string => {
      const y = q.y + drop
      return (
        path(
          `M${s1(q.x)} ${s1(q.y)}L${s1(q.x - pan * 0.92)} ${s1(y)}M${s1(q.x)} ${s1(q.y)}L${s1(q.x + pan * 0.92)} ${s1(y)}`,
          { ink: '#7a5a2a', w: 3.5, more: 'stroke-dasharray="2 6"' },
        ) +
        path(
          `M${s1(q.x - pan)} ${s1(y)}H${s1(q.x + pan)}Q${s1(q.x + pan * 0.7)} ${s1(y + 25)} ${s1(q.x)} ${s1(y + 25)}T${s1(q.x - pan)} ${s1(y)}Z`,
          { fill: '#e8b64c', ink: '#5a3608' },
        ) +
        path(`M${s1(q.x - pan * 0.6)} ${s1(y + 10)}h${s1(pan * 0.5)}`, { ink: '#f8dc93', w: 5 }) +
        oval(q.x, q.y, 5, 5, { fill: '#f3d07a', ink: '#5a3608', w: 3 })
      )
    }
    const k = Math.min(1.35, (pan * 1.5) / 100, (drop - 14) / 100)
    const up = Math.sin(toss * Math.PI)
    const thingAt: Point = { x: left.x, y: left.y + drop - 40 * k - 1 - up * drop * 0.8 }
    let html = post + needle + beam + dish(left) + dish(right)
    html += move(
      thingAt.x,
      thingAt.y,
      good.art + (ribbon > 0 ? bow(ribbon) : ''),
      ` rotate(${s1(up * 24)}) scale(${k.toFixed(3)})`,
    )
    const i = shown()
    const flying = final ? final.t < AIR : act !== null && act.t < AIR
    if (i !== null && !flying) {
      const q = panAt()
      const [w, h] = [at.big, at.big * 0.9]
      html += weight({ x: q.x - w / 2, y: q.y - h - 1, w, h }, name(i))
    }
    scaleG.innerHTML = html
  }
  const bow = (t: number): string =>
    `<g transform="translate(0 -30) scale(${s1(ease(t))})">` +
    path('M0 0Q-34 -26 -36 0Q-34 24 0 0Q34 -26 36 0Q34 24 0 0Z', { fill: '#e8628f', w: 4.5 }) +
    path('M-3 4L-16 34M3 4L16 34', { w: 11 }) +
    path('M-3 4L-16 34M3 4L16 34', { ink: '#e8628f', w: 5 }) +
    oval(0, 0, 9, 9, { fill: '#ff9dbb', w: 4 }) +
    '</g>'

  function drawRack(): void {
    const at = p()
    const now = round
    const good = thing
    if (!now || !good) return
    let html = ''
    const list = sorted > 0 ? inOrder(now) : []
    const g = ease(sorted)
    const mix = (a: Rect, b: Rect): Rect => ({
      x: lerp(a.x, b.x, g),
      y: lerp(a.y, b.y, g) - Math.sin(g * Math.PI) * 16,
      w: lerp(a.w, b.w, g),
      h: a.h,
    })
    work.order.forEach((i, k) => {
      const from = at.spot(k)
      const away =
        sorted === 0 &&
        (i === onPan() ||
          i === work.answer ||
          (act !== null && act.i === i) ||
          (held?.moved && held.i === i))
      if (away) {
        html += box(from.x + 6, from.y + from.h * 0.3, from.w - 12, from.h * 0.7, 10, {
          ink: 'rgba(255,240,210,.35)',
          w: 3,
          more: 'stroke-dasharray="7 8"',
        })
        return
      }
      const r = sorted > 0 ? mix(from, at.spot(list.indexOf(i), at.free)) : from
      const it = sorted > 0 && i === now.answer
      if (it) {
        const s = Math.min(0.5, (r.w / 100) * 0.62)
        html +=
          `<g opacity="${s1(g)}">` +
          oval(r.x + r.w / 2, r.y - 40 * s - 1, 50 * s, 48 * s, {
            fill: '#e9efe2',
            ink: '#c23b14',
            w: 4,
          }) +
          move(r.x + r.w / 2, r.y - 40 * s, good.art, ` scale(${(s * 0.76).toFixed(3)})`) +
          '</g>'
      }
      html += weight(r, name(i), GIVEN, it)
    })
    rackG.innerHTML = html
    keys.forEach((key, k) => {
      const i = work.order[k]
      key.node.hidden = i === undefined
      if (i === undefined) return
      const r = at.spot(k)
      key.at(r.x, r.y, r.w, r.h)
      const used = i === onPan() || i === work.answer
      key.on(shop.live() && !used && !found())
      key.name(used ? NAME.used(name(i)) : answering() ? NAME.answer(name(i)) : NAME.try(name(i)))
    })
  }
  function drawFly(): void {
    const at = p()
    let html = ''
    const air = (i: number, from: Point, t: number): void => {
      const q = panAt()
      const k = ease(Math.min(1, t / AIR))
      const y = lerp(from.y, q.y, k) - Math.sin(k * Math.PI) * 40
      const [w, h] = [lerp(at.w, at.big, k), lerp(at.h, at.big * 0.9, k)]
      html += weight({ x: lerp(from.x, q.x, k) - w / 2, y: y - h, w, h }, name(i))
    }
    if (act && act.t < AIR) air(act.i, act.from, act.t)
    if (final && final.t < AIR && work.answer !== null) air(work.answer, final.from, final.t)
    if (held?.moved)
      html += weight(
        { x: held.at.x - at.w / 2, y: held.at.y - at.h * 0.8, w: at.w, h: at.h },
        name(held.i),
      )
    flyG.innerHTML = html
  }
  function draw(): void {
    drawCounter()
    drawSlate()
    drawScale()
    drawRack()
    drawFly()
    shop.people([])
  }

  const foot = (i: number): Point => {
    const r = p().spot(work.order.indexOf(i))
    return { x: r.x + r.w / 2, y: r.y + r.h }
  }
  function choose(i: number, from = foot(i)): void {
    if (!shop.live() || !round || found() || i === onPan() || i === work.answer) return
    if (answering()) answer(i)
    else tryIt(i, from)
  }
  function tryIt(i: number, from: Point): void {
    const now = round
    if (!now || full()) return
    const before = angle()
    const v = judge(now, i)
    const had = work.answer
    work = {
      ...work,
      tries: [...work.tries, i],
      answer: v === 'right' ? i : null,
    }
    act = shop.calm ? null : { i, from, angle: before, t: 0 }
    const gone = had !== null && v !== 'right' ? ` ${NAME.slate}` : ''
    shop.play('clack')
    if (!shop.calm) shop.play('creak')
    done(NAME[v](name(i), thing?.name ?? '') + (v === 'right' ? ` ${NAME.is(name(i))}` : gone))
  }
  function answer(i: number): void {
    work = { ...work, answer: i }
    asking = false
    shop.play('chalk')
    done(NAME.is(name(i)))
  }
  function done(said: string): void {
    drawSlate()
    drawScale()
    drawRack()
    drawFly()
    shop.changed()
    shop.say(said)
    stage.wake()
  }
  /** The answer line: taps ask for it, or give the answer back. */
  function tapSlate(): void {
    if (!shop.live() || found()) return
    if (work.answer !== null) {
      work = { ...work, answer: null }
      shop.play('cloth')
      done(NAME.slate)
      return
    }
    if (full()) return
    asking = !asking
    shop.play('tick')
    drawSlate()
    drawRack()
    shop.say(asking ? NAME.slateNext : NAME.slate)
  }
  const within = (r: Rect, q: Point, by = 0): boolean =>
    q.x > r.x - by && q.x < r.x + r.w + by && q.y > r.y - by && q.y < r.y + r.h + by
  /** The place in the rack under the finger. */
  const placeAt = (q: Point, by = 4): number =>
    work.order.findIndex((_, k) => within(p().spot(k), q, by))
  let slateDown = false
  const finger: Finger = {
    down(q) {
      held = null
      slateDown = false
      if (!shop.live() || !round) return
      const i = work.order[placeAt(q)]
      if (i !== undefined && i !== onPan() && i !== work.answer && !found())
        held = { i, at: q, moved: false }
      else slateDown = within(p().line(round.tries), q, p().reach)
    },
    move(q, start) {
      if (!held) return
      held.at = q
      if (!held.moved && Math.hypot(q.x - start.x, q.y - start.y) > 14) {
        held.moved = true
        shop.play('lift')
        shop.begun()
        drawRack()
      }
      if (held.moved) drawFly()
    },
    up(q, far) {
      const h = held
      held = null
      if (!h) {
        if (slateDown && !far) tapSlate()
        slateDown = false
        return
      }
      if (!h.moved) {
        choose(h.i)
        return
      }
      const at = p()
      const over = placeAt(q)
      const from: Point = { x: q.x, y: q.y + at.h * 0.2 }
      const { y } = at.line(round?.tries ?? 1)
      const free = !full()
      // A line for a try is a try; the line under them is the answer.
      if (within(at.slate, q, 12) && (q.y > y - 4 || !free)) answer(h.i)
      else if (within(at.slate, q, 12)) tryIt(h.i, from)
      else if (within({ ...at.b, x: at.pivot.x - 20, w: at.b.w / 2 + 40 }, q) && free)
        tryIt(h.i, from)
      else if (over >= 0 && work.order[over] !== h.i) {
        const order = [...work.order]
        const mine = order.indexOf(h.i)
        order[mine] = order[over] ?? h.i
        order[over] = h.i
        work = { ...work, order }
        shop.play('slide')
        drawRack()
        drawFly()
        shop.changed()
      } else {
        shop.play('back')
        drawRack()
        drawFly()
      }
    },
    cancel() {
      held = null
      slateDown = false
      if (round) draw()
    },
  }

  return {
    begin(next, was) {
      round = next
      const random = shop.looks()
      const weighs = worth(next.weights[next.answer] ?? '0')
      const fit = THINGS.filter((it) => it.from <= weighs && weighs <= it.to)
      thing = fit[Math.floor(random() * fit.length)] ?? null
      work = read(was, next) ?? {
        tries: [],
        answer: null,
        order: next.weights.map((_, i) => i),
      }
      asking = false
      act = held = final = end = null
      toss = ribbon = sorted = 0
    },
    told: () => {
      const now = round
      if (!now) return ''
      const it = thing?.name ?? ''
      return [
        NAME.on(it),
        NAME.rack(work.order.map(name), now.tries - work.tries.length),
        ...work.tries.map((i) => NAME[judge(now, i)](name(i), it)),
        ...(work.answer === null ? [] : [NAME.is(name(work.answer))]),
      ].join(' ')
    },
    work: () => work,
    ready: () => work.answer !== null,
    submit(): Judged {
      const now = round
      const i = work.answer
      if (!now || i === null) throw new Error('no answer')
      const verdict = judge(now, i)
      end = verdict
      held = null
      const there = work.tries.at(-1) === i
      const line = p().line(now.tries)
      const start = act ? lean(act.i) : angle()
      act = null
      final = {
        // Under reduce motion it is there, and still (SH-34).
        t: shop.calm ? AIR + SETTLED : there ? AIR : 0,
        from: { x: line.x + line.w * 0.68, y: line.y + line.h * 0.9 },
        angle: there ? 0.07 : start,
      }
      const first = final.t
      drawSlate()
      drawRack()
      drawFly()
      const steps: Step[] = [
        {
          at: 0,
          for: Math.max(0.1, SETTLED + AIR - first),
          show: (t) => {
            if (final) final = { ...final, t: first + t * (SETTLED + AIR - first) }
            drawScale()
            drawFly()
          },
        },
        {
          at: AIR,
          sound: () => {
            shop.play(verdict === 'right' ? 'clack' : verdict === 'light' ? 'boing' : 'thump')
          },
        },
      ]
      let at = SETTLED - 0.6
      if (verdict === 'heavy')
        steps.push({
          at: AIR + 0.05,
          for: 0.8,
          show: (t) => {
            toss = t < 1 ? t : 0
            drawScale()
          },
        })
      if (verdict === 'right') {
        steps.push(
          {
            at,
            sound: () => {
              shop.play('bell')
            },
          },
          {
            at: at + 0.15,
            for: 0.5,
            show: (t) => {
              ribbon = Math.max(0.01, t)
              drawScale()
            },
          },
        )
        at += 0.6
      }
      steps.push({
        at,
        for: 1,
        sound: () => {
          shop.play('slide')
        },
        show: (t) => {
          sorted = Math.max(0.01, t)
          drawRack()
          drawSlate()
        },
      })
      const it = thing?.name ?? ''
      return {
        right: verdict === 'right',
        line: RESULT[end],
        steps,
        told: `${NAME[verdict](name(i), it)}${verdict === 'right' ? '' : ` ${NAME.why(it, name(now.answer))}`}`,
      }
    },
    finger,
    layout: draw,
    frame(dt) {
      if (!act) return false
      const was = act.t
      act.t += dt
      if (was < AIR + WRITES && act.t >= AIR + WRITES) {
        shop.play('chalk')
        drawSlate()
      }
      if (act.t >= AIR + SETTLED) act = null
      drawScale()
      if (was < AIR) {
        drawFly()
        drawRack()
      }
      return act !== null
    },
    hint() {
      const now = round
      if (!now || held || work.tries.length > 0 || work.answer !== null) return null
      // PS-15: the middle one is the one to try.
      const list = inOrder(now)
      const r = p().spot(work.order.indexOf(list[Math.floor(list.length / 2)] ?? 0))
      const q = panAt()
      return [
        { x: r.x + r.w / 2, y: r.y + r.h / 2 },
        { x: q.x, y: q.y - 20 },
      ]
    },
    rest() {
      finger.cancel?.()
    },
  }
}

export const SCALE: Kind<Rack> = {
  name: 'Produce Scale',
  keeper: ['produce', 'Emmy'],
  opening: OPENING,
  rounds: ROUNDS,
  learn: { lessons: LESSONS, art },
  room,
  make,
}
