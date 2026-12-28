// Town Hall Errands up close (specs/stalls/w04-town-hall-errands.md): the story on tags along a string, Maryam's adding machine
// on its desk, and the order with its empty number.
import { CAST } from '../../places/cogsworth/cast.js'
import { box, path } from '../../town-games/draw.ts'
import { ease, near, type Finger, type Key, type Point } from '../../town-games/stage.ts'
import type { Judged, Kind, Rect, Shop, ShopGame } from '../shop/kind.ts'
import { MADE, sign } from '../shop/look.ts'
import { comma } from '../shop/tens.ts'
import { fair } from './fair.ts'
import { at } from './folk.ts'
import { desk, room } from './hall.ts'
import { art } from './lessons.ts'
import { body, keys as signs, paper, rowAt, undoAt, wheel, works } from './machine.ts'
import { plan, TAG, type Plan } from './plan.ts'
import { judge, OPS, ROUNDS, sum, type Answer, type Errand, type Op } from './rounds.ts'
import { PICTURES } from './real.ts'
import { answerTag, big, hole, peg, said, sheet, tag } from './tags.ts'
import { done, NOTHING, numberOf, read, used, type Read, type Work } from './work.ts'
import { WAY, wayTo } from './way.ts'
import { footOf, LESSONS, NAME, OPENING, openingOf, READ, REAL, RESULT } from './words.ts'

const s1 = (v: number): string => v.toFixed(1)
/** How long the machine takes, in seconds: down, round and up. */
const CRANK = 0.95
const COUGH = 0.75
const READS: readonly Read[] = ['full', 'more', 'rest']

/** Where something is drawn: its corner, and how big. */
interface Spot {
  x: number
  y: number
  k: number
}
type Held =
  | { readonly what: 'tag'; readonly i: number; at: Point; readonly by: Point; moved: boolean }
  | { readonly what: 'answer'; at: Point; readonly by: Point; moved: boolean }

const inside = (r: Rect, p: Point, by = 0): boolean =>
  p.x > r.x - by && p.x < r.x + r.w + by && p.y > r.y - by && p.y < r.y + r.h + by

function make(shop: Shop): ShopGame<Errand> {
  const { stage } = shop
  const playG = stage.group()
  const layer = (): SVGGElement => stage.group(playG)
  const [stringG, wheelG, bodyG, worksG, signsG, paperG, orderG] = [
    layer(),
    layer(),
    layer(),
    layer(),
    layer(),
    layer(),
    layer(),
  ] as const
  /** What a tag leaves on the string while it is in the machine, and the tags themselves. */
  const shadowGs = Array.from({ length: 5 }, layer)
  const tagGs = Array.from({ length: 5 }, layer)
  const [answerG, puffG, pegsG, wayG] = [layer(), layer(), layer(), layer()] as const
  const show = fair(shop, stage.group())

  const drawn = new WeakMap<Element, string>()
  function put(g: Element, svg: string): void {
    if (drawn.get(g) === svg) return
    drawn.set(g, svg)
    g.innerHTML = svg
  }
  let round: Errand | null = null
  let work: Work = NOTHING
  let held: Held | null = null
  let ended = false
  /** Seconds since the machine began to turn, or to cough; what went into it, and what it has still to be heard doing. */
  let crank: {
    t: number
    from: readonly [a: number | null, b: number]
    op: number
    rang: boolean
  } | null = null
  let cough: { t: number } | null = null
  let turns = 0
  /** Seconds that something has been waiting to be pressed or hung up. */
  let beat = 0
  const spots: Spot[] = []
  const answerAt: Spot = { x: 0, y: 0, k: 1 }

  const now = (): Errand => {
    if (!round) throw new Error('no round')
    return round
  }
  let kept: { key: string; plan: Plan } | null = null
  function p(): Plan {
    const l = shop.at()
    const { left, top, right, bottom } = l.view
    const key = [left, top, right, bottom, now().tags.length].join()
    if (kept?.key !== key) kept = { key, plan: plan(l, now().tags.length) }
    return kept.plan
  }
  const sums = (): { lines: ReturnType<typeof lines>; answer: Answer | null } => ({
    lines: lines(),
    answer: done(now(), work)?.answer ?? null,
  })
  const lines = () => done(now(), work)?.lines ?? []
  const full = (): boolean => work.right !== null && (work.left !== null || !!sums().answer)
  const busy = () => (crank && crank.t < CRANK ? crank : null)
  /** TE-09: an answer lies there by itself, and the order has no number yet. */
  const invites = (): boolean =>
    !!sums().answer && work.hung === null && work.right === null && !busy() && !ended
  /** The keys bob, or the order asks for a number. */
  const waits = (): boolean => !shop.calm && shop.live() && (invites() || (full() && !busy()))
  const number = (): number | null => numberOf(work, sums().answer)

  // ── where things go ──
  function home(i: number): Spot {
    const q = p()
    const slot = work.left === i ? q.left : work.right === i ? q.right : null
    if (slot) return { x: slot.x, y: slot.y, k: q.slotK }
    const r = q.tags[i] ?? q.left
    return { x: r.x, y: r.y, k: q.k }
  }
  function snap(): void {
    now().tags.forEach((_, i) => (spots[i] = home(i)))
    const { left, slotK } = p()
    Object.assign(answerAt, { x: left.x, y: left.y, k: slotK })
  }
  /** Things on their way to where they belong. */
  function glide(dt: number): boolean {
    let going = false
    const to = (s: Spot, t: Spot): void => {
      if (Math.hypot(s.x - t.x, s.y - t.y) + Math.abs(s.k - t.k) * 100 < 0.6 || shop.calm) {
        Object.assign(s, t)
        return
      }
      going = true
      s.x = near(s.x, t.x, dt, 16)
      s.y = near(s.y, t.y, dt, 16)
      s.k = near(s.k, t.k, dt, 16)
    }
    const { left, slotK } = p()
    now().tags.forEach((_, i) => {
      const s = spots[i]
      if (s && !(held?.what === 'tag' && held.i === i && held.moved)) to(s, home(i))
    })
    if (!(held?.what === 'answer' && held.moved)) to(answerAt, { x: left.x, y: left.y, k: slotK })
    return going
  }

  // ── drawing ──
  function drawOrder(q: Plan): void {
    const e = now()
    const { answer } = sums()
    const n = number()
    const open = work.hung !== null && !!answer?.rest
    const hand = held?.what === 'answer' && held.moved ? held : null
    const over = hand !== null
    const asks = over || invites()
    const lit = hand !== null && inside(q.order, hand.at, 20)
    const head = q.order.y + 34 + Math.min(35, q.order.w * 0.135) * 2.1
    const foot = open ? (q.three[0]?.y ?? 0) : q.number.y
    let out = sheet(e, q.order, foot - head - 12)
    if (open)
      out += q.three
        .map((r, i) => {
          const how = READS[i] ?? 'full'
          const on = work.hung === how
          const value = numberOf({ ...work, hung: how }, answer) ?? 0
          const mid = r.x + r.w / 2
          return (
            box(r.x, r.y + 5, r.w, r.h - 5, 14, { fill: on ? '#0d4274' : '#b9a68a', w: 0 }) +
            box(r.x, r.y, r.w, r.h - 6, 14, {
              fill: on ? MADE : '#fffdf6',
              ink: on ? '#0d4274' : '#8a6a48',
              w: 4.5,
            }) +
            big(mid, r.y + r.h * 0.33, r.w - 12, comma(value), 52, on ? '#fff' : MADE) +
            said(
              mid,
              r.y + r.h * 0.72,
              r.w - 8,
              READ[how as keyof typeof READ],
              Math.max(21, 13.4 * q.dp),
              on ? '#fff' : '#4a3b2c',
            )
          )
        })
        .join('')
    else {
      const r = q.number
      out +=
        n === null
          ? hole(r, lit || asks ? MADE : '#b98a2c', lit ? '#dcecff' : '#fffdf6') +
            sign(r.x + r.w / 2, r.y + r.h / 2, '?', r.h * 0.62, asks ? '#7fb0de' : '#dcc690')
          : box(r.x, r.y, r.w, r.h, 16, { fill: '#e8f3ff', ink: MADE, w: 5 }) +
            big(r.x + r.w / 2, r.y + r.h / 2, r.w - 24, comma(n), r.h * 0.78, MADE)
    }
    if (lit)
      out += box(q.order.x - 5, q.order.y - 5, q.order.w + 10, q.order.h + 10, 20, {
        ink: MADE,
        w: 6,
      })
    put(orderG, out)
  }
  function draw(): void {
    if (!round || ended) return
    const q = p()
    const e = round
    const { lines, answer } = sums()
    const at1 = busy()
    // The string the story hangs from, over its rows of tags.
    const rows = [...new Set(q.tags.map((t) => t.y))]
    put(
      stringG,
      rows
        .map((y) => {
          const [x0, x1] = q.string
          return path(
            `M${s1(x0)} ${s1(y - 10)}Q${s1((x0 + x1) / 2)} ${s1(y - 2)} ${s1(x1)} ${s1(y - 10)}`,
            {
              ink: '#8a6a48',
              w: 5,
            },
          )
        })
        .join(''),
    )
    const wide = {
      x: q.machine.x - 64,
      y: q.desk,
      w: q.at.shape === 'tall' ? q.at.view.right - q.machine.x + 90 : q.order.x - q.machine.x + 50,
      h: 24,
    }
    put(bodyG, desk(wide, q.at.view.bottom) + body(q))
    const c = at1 ? Math.min(1, at1.t / 0.7) : 0
    const ring = crank ? Math.min(1, Math.max(0, (crank.t - 0.62) / 0.5)) : 1
    put(wheelG, wheel(q, turns + ease(c)))
    put(worksG, works(q, turns + ease(c), ring))
    put(paperG, paper(q, lines, at1 ? Math.max(0, (at1.t - 0.6) / 0.3) : 1))
    drawOrder(q)
    const gone = used(work)
    shadowGs.forEach((g, i) => {
      const [t, r] = [e.tags[i], q.tags[i]]
      if (!t || !r) {
        put(g, '')
        return
      }
      put(g, tag(e, t, true))
      g.setAttribute('transform', `translate(${s1(r.x)} ${s1(r.y)}) scale(${q.k.toFixed(3)})`)
    })
    put(pegsG, q.tags.map((r) => peg(r.x + r.w / 2, r.y)).join(''))
    // Down into the machine, and up out of it again as one.
    const sink = at1 ? 1 - ease(Math.min(1, at1.t / 0.3)) : 0
    e.tags.forEach((t, i) => {
      const g = tagGs[i]
      const s = spots[i]
      if (!g || !s) return
      put(g, tag(e, t))
      const going = at1?.from.includes(i)
      const hand = held?.what === 'tag' && held.i === i && held.moved ? held : null
      const hidden = gone.includes(i) && !(going && sink > 0)
      g.style.display = hidden ? 'none' : ''
      if (hidden) return
      if (hand) {
        const k = Math.max(q.k, q.slotK) * 1.06
        g.setAttribute(
          'transform',
          `translate(${s1(hand.at.x - hand.by.x * TAG.w * k)} ${s1(hand.at.y - hand.by.y * TAG.h * k)}) rotate(-4) scale(${k.toFixed(3)})`,
        )
        return
      }
      const down = going ? sink : 1
      const slot = at1?.from[0] === i ? q.left : q.right
      const [x, y, k] = going ? [slot.x, slot.y, q.slotK] : [s.x, s.y, s.k]
      g.setAttribute(
        'transform',
        `translate(${s1(x)} ${s1(y + (1 - down) * TAG.h * k)}) scale(${k.toFixed(3)} ${(k * down).toFixed(3)})`,
      )
    })
    for (const g of tagGs.slice(e.tags.length)) g.style.display = 'none'
    // The answer, in the slot on the left. While the machine works, the one before it goes down there.
    const old = at1 && at1.from[0] === null ? (lines.at(-1)?.a ?? 0) : null
    const up = at1 ? Math.max(0, Math.min(1, (at1.t - 0.6) / 0.35)) : 1
    const was1 = old !== null && sink > 0
    const shown = !!answer && (was1 || up > 0)
    answerG.style.display = shown ? '' : 'none'
    if (answer && shown) {
      put(answerG, answerTag(was1 ? { n: old ?? 0, rest: 0 } : answer))
    }
    lively(was1 ? sink : up < 1 ? up * (1 + 0.24 * Math.sin(up * Math.PI)) : 1)
    // A cough: it shakes, and lets off three puffs.
    const t = cough ? cough.t / COUGH : 1
    const shake = t < 0.6 ? Math.sin(t * 60) * 5 * (1 - t) : 0
    for (const g of [wheelG, bodyG, worksG, signsG])
      g.setAttribute('transform', `translate(${s1(shake)} 0)`)
    put(
      puffG,
      t < 1
        ? [0, 1, 2]
            .map((i) => {
              const u = Math.max(0, Math.min(1, t * 1.5 - i * 0.16))
              return u <= 0 || u >= 1
                ? ''
                : `<g opacity="${(1 - u * u).toFixed(2)}">${at(
                    q.machine.x + q.machine.w / 2 + (i - 1) * 46 * (0.6 + u),
                    q.machine.y - 26 - u * 60,
                    path(
                      'M-24 8Q-34 -8 -18 -14Q-12 -28 4 -22Q22 -26 23 -8Q32 8 14 12Q-4 18 -24 8Z',
                      { fill: '#e6e2ea', ink: '#8b8f9d', w: 4 },
                    ),
                    0.6 + u * 0.8,
                  )}</g>`
            })
            .join('')
        : '',
    )
  }
  /** What moves for as long as it waits for the player: the keys, the answer, and its way to the order. `high`: how far it is up. */
  function lively(high = 1): void {
    const q = p()
    const at1 = busy()
    const still = shop.calm
    const bob = (i: number): number =>
      still ? 0 : Math.max(0, Math.sin(((beat * 1.1 - i * 0.12) % 1) * Math.PI * 2)) ** 1.5
    put(signsG, signs(q, full() && !at1, at1 && at1.t < 0.25 ? at1.op : null, bob))
    const asks = invites()
    const { x, y, k } = answerAt
    if (held?.what === 'answer' && held.moved) {
      answerG.setAttribute(
        'transform',
        `translate(${s1(held.at.x - held.by.x * TAG.w * k)} ${s1(held.at.y - held.by.y * TAG.h * k)}) rotate(-4) scale(${(k * 1.06).toFixed(3)})`,
      )
      put(wayG, '')
      return
    }
    // It lies loosely on the slot, and lifts a little.
    const lift = asks && !still ? 3 + 3 * Math.sin(beat * 3.2) : 0
    answerG.setAttribute(
      'transform',
      `translate(${s1(x)} ${s1(y + (1 - high) * TAG.h * k - lift)}) scale(${k.toFixed(3)} ${(k * high).toFixed(3)})`,
    )
    put(wayG, asks ? wayTo(q, still ? null : beat % WAY) : '')
  }

  // ── keys ──
  const tagKeys: Key[] = tagGs.map((_, i) =>
    stage.key('', () => {
      tapTag(i)
    }),
  )
  const opKeys: Key[] = OPS.map((op) =>
    stage.key(NAME.key[op], () => {
      press(op)
    }),
  )
  const undoKey = stage.key('', () => {
    undo()
  })
  const orderKey = stage.key('', () => {
    tapOrder()
  })
  const threeKeys: Key[] = READS.map((r) =>
    stage.key('', () => {
      choose(r)
    }),
  )
  function placeKeys(): void {
    const e = now()
    const q = p()
    const live = shop.live() && !ended
    const { lines, answer } = sums()
    const both = full()
    const gone = used(work)
    tagKeys.forEach((key, i) => {
      const t = e.tags[i]
      key.node.hidden = ended || !t || gone.includes(i)
      if (!t) return
      const inSlot = work.left === i || work.right === i
      const s = home(i)
      key.at(s.x, s.y, TAG.w * s.k, TAG.h * s.k)
      key.name(inSlot ? NAME.take(e, t) : NAME.tag(e, t))
      key.on(live && (inSlot || !both))
    })
    opKeys.forEach((key, i) => {
      const r = q.keys[i]
      key.node.hidden = ended || !r
      if (r) key.at(r.x, r.y, r.w, r.h)
      key.on(live && both)
    })
    const last = lines.at(-1)
    undoKey.node.hidden = ended || !last
    if (last) {
      const r = rowAt(q.paper, lines.length - 1)
      undoKey.at(r.x, r.y, r.w, r.h)
      undoKey.name(NAME.undo(last))
      undoKey.on(live)
    }
    const open = work.hung !== null && !!answer?.rest
    orderKey.node.hidden = ended || open
    orderKey.at(q.order.x, q.order.y, q.order.w, q.order.h)
    orderKey.on(live && !!answer)
    orderKey.name(answer && work.hung === null ? NAME.hang(answer) : NAME.order(e, number()))
    threeKeys.forEach((key, i) => {
      const r = q.three[i]
      key.node.hidden = ended || !open || !r
      if (!r || !answer) return
      key.at(r.x, r.y, r.w, r.h)
      key.name(NAME.three(answer)[i] ?? '')
      key.pressed(work.hung === READS[i])
      key.on(live)
    })
  }
  function refresh(): void {
    if (!round) return
    placeKeys()
    draw()
    if (waits()) stage.wake()
  }

  // ── moves ──
  const can = (): boolean => shop.live() && round !== null && !ended
  function set(next: Work, words: string): void {
    work = next
    beat = 0
    if (crank && crank.t < CRANK) crank = { ...crank, t: CRANK }
    refresh()
    shop.changed()
    shop.say(words)
    stage.wake()
  }
  /** A tag of the story into a slot: the one named, or the first that is free. */
  function slotIn(i: number, where: 'left' | 'right' | null): void {
    const { answer } = sums()
    const t = now().tags[i]
    if (!t) return
    const out: Work = {
      ...work,
      left: work.left === i ? null : work.left,
      right: work.right === i ? null : work.right,
    }
    const side: 'left' | 'right' | null =
      where === 'left' && answer
        ? 'right'
        : (where ?? (out.left === null && !answer ? 'left' : out.right === null ? 'right' : null))
    if (side === null) {
      shop.play('back')
      refresh()
      return
    }
    // Whatever stood there goes back to the story, or over to the slot this one came from.
    const was = out[side]
    const from = work.left === i ? 'left' : work.right === i ? 'right' : null
    const next = { ...out, [side]: i }
    if (was !== null && from && from !== side) next[from] = was
    shop.play('card')
    set(next, NAME.slotted(t.n, side === 'left'))
  }
  function takeOut(i: number): void {
    const t = now().tags[i]
    if (!t) return
    shop.play('back')
    set(
      {
        ...work,
        left: work.left === i ? null : work.left,
        right: work.right === i ? null : work.right,
      },
      NAME.out(t.n),
    )
  }
  function tapTag(i: number): void {
    if (!can()) return
    if (work.left === i || work.right === i) takeOut(i)
    else slotIn(i, null)
  }
  function press(op: Op): void {
    if (!can()) return
    const { answer } = sums()
    const { left, right } = work
    if (right === null || (left === null && !answer)) return
    const tags = now().tags
    const a = answer ?? { n: tags[left ?? 0]?.n ?? 0, rest: 0 }
    const to = sum(a, op, tags[right]?.n ?? 0)
    if (!to) {
      // TE-04: the tags of the story go back; an answer stays.
      cough = { t: shop.calm ? COUGH : 0 }
      shop.play('sneeze')
      set({ ...work, left: null, right: null }, NAME.cough)
      return
    }
    const steps = [...work.steps, [op, right] as const]
    const next: Work = {
      first: work.steps.length ? work.first : left,
      steps,
      left: null,
      right: null,
      hung: null,
    }
    shop.play('cog')
    turns = Math.round(turns)
    set(next, NAME.did({ a: a.n, op, b: tags[right]?.n ?? 0, to }))
    crank = {
      t: shop.calm ? CRANK : 0,
      from: [answer ? null : left, right],
      op: OPS.indexOf(op),
      rang: false,
    }
    refresh()
    stage.wake()
  }
  function undo(): void {
    if (!can()) return
    const { lines } = sums()
    const last = lines.at(-1)
    const step = work.steps.at(-1)
    if (!last || !step) return
    const steps = work.steps.slice(0, -1)
    shop.play('chalk')
    const { left, slotK } = p()
    set(
      {
        first: steps.length ? work.first : null,
        steps,
        left: steps.length ? null : work.first,
        right: step[1],
        hung: null,
      },
      NAME.undone(last),
    )
    Object.assign(answerAt, { x: left.x, y: left.y, k: slotK })
    snap()
    refresh()
  }
  function hang(): void {
    const { answer } = sums()
    if (!answer) return
    shop.play(answer.rest ? 'pop' : 'write')
    set(
      { ...work, hung: answer.rest ? 'open' : 'full' },
      answer.rest ? NAME.which : NAME.hung(answer.n),
    )
  }
  function choose(how: Read): void {
    if (!can()) return
    shop.play('write')
    const next = { ...work, hung: how }
    set(next, NAME.hung(numberOf(next, sums().answer) ?? 0))
  }
  function tapOrder(): void {
    const { answer } = sums()
    if (!can() || !answer) return
    if (work.hung === null) hang()
    else if (!answer.rest) {
      shop.play('back')
      set({ ...work, hung: null }, NAME.off)
    }
  }
  /** What is under a finger that can be taken. */
  function under(a: Point): Held | null {
    const q = p()
    const by = (r: Rect): Point => ({ x: (a.x - r.x) / r.w, y: (a.y - r.y) / r.h })
    const gone = used(work)
    for (const [i] of now().tags.entries()) {
      if (gone.includes(i)) continue
      const s = home(i)
      const r = { x: s.x, y: s.y, w: TAG.w * s.k, h: TAG.h * s.k }
      if (inside(r, a, 4)) return { what: 'tag', i, at: a, by: by(r), moved: false }
    }
    if (sums().answer && inside(q.left, a, 4))
      return { what: 'answer', at: a, by: by(q.left), moved: false }
    return null
  }
  const finger: Finger = {
    down(a) {
      held = can() ? under(a) : null
    },
    move(a) {
      if (!held) return
      if (!held.moved) {
        held.moved = true
        if (crank && crank.t < CRANK) crank = { ...crank, t: CRANK }
        shop.play('lift')
        shop.begun()
      }
      held.at = a
      draw()
    },
    up(a, far) {
      const h = held
      held = null
      if (!can()) return
      const q = p()
      if (h?.moved && far) {
        const k = h.what === 'tag' ? Math.max(q.k, q.slotK) * 1.06 : q.slotK
        const spot = { x: a.x - h.by.x * TAG.w * k, y: a.y - h.by.y * TAG.h * k, k }
        // Where most of it is, not only the finger.
        const mid = { x: spot.x + (TAG.w * k) / 2, y: spot.y + (TAG.h * k) / 2 }
        const on = (r: Rect, by = 0): boolean => inside(r, a, by) || inside(r, mid, by)
        if (h.what === 'answer') {
          if (on(q.order, 16)) {
            hang()
            return
          }
          Object.assign(answerAt, spot)
          shop.play('back')
          refresh()
          return
        }
        spots[h.i] = spot
        const [l, r] = [on(q.left, 14), on(q.right, 14)]
        const nearer =
          l && r
            ? mid.x < (q.left.x + q.right.x + q.right.w) / 2
              ? 'left'
              : 'right'
            : l
              ? 'left'
              : 'right'
        if (l || r) slotIn(h.i, nearer)
        else if (inside(q.machine, a, 6) && work.left !== h.i && work.right !== h.i)
          slotIn(h.i, null)
        else if (work.left === h.i || work.right === h.i) takeOut(h.i)
        else {
          shop.play('back')
          refresh()
        }
        return
      }
      // What a drag leaves when the window changes under it is no tap.
      if (far) return
      if (h?.what === 'tag') {
        tapTag(h.i)
        return
      }
      if (h) {
        if (work.hung === null) hang()
        return
      }
      const { answer, lines } = sums()
      // The arrow reaches out over the paper's edge, so it comes before what is beside it (TE-05).
      if (lines.length) {
        const arrow = undoAt(q.paper, lines.length - 1)
        if (Math.hypot(a.x - arrow.x, a.y - arrow.y) < Math.max(arrow.r + 2, 24 * q.dp)) {
          undo()
          return
        }
      }
      if (work.hung !== null && answer?.rest) {
        const i = q.three.findIndex((r) => inside(r, a, 4))
        const how = READS[i]
        if (how) choose(how)
        return
      }
      if (inside(q.order, a)) {
        tapOrder()
        return
      }
      const op = OPS[q.keys.findIndex((r) => inside(r, a, 4))]
      if (op) {
        press(op)
        return
      }
      if (lines.length && inside(rowAt(q.paper, lines.length - 1), a, 6)) undo()
    },
    cancel() {
      if (!held) return
      held = null
      if (round && !ended) refresh()
    },
  }

  return {
    begin(next, was) {
      round = next
      work = read(was, next) ?? NOTHING
      held = null
      ended = false
      crank = cough = null
      turns = beat = 0
      playG.style.display = ''
      show.clear()
      kept = null
    },
    opening: () => (round ? openingOf(round) : OPENING),
    foot: () => (round ? footOf(round) : REAL.foot),
    told: () => (round ? NAME.job(round) : ''),
    work: () => work,
    ready: () => round !== null && number() !== null,
    submit(): Judged {
      const e = now()
      const n = number() ?? 0
      const how = judge(e, n)
      held = null
      ended = true
      placeKeys()
      return {
        right: how === 'right',
        line: RESULT[how],
        steps: show.begin(e, n, how, playG),
        told: NAME.end(e, n),
      }
    },
    finger,
    layout() {
      held = null
      if (!round) return
      if (ended) {
        placeKeys()
        show.draw()
        return
      }
      snap()
      refresh()
    },
    frame(dt) {
      if (ended) show.frame()
      if (!round || ended) return false
      let going = glide(dt)
      if (crank) {
        if (crank.t < 1.2) {
          going = true
          crank = { ...crank, t: crank.t + dt }
          if (!crank.rang && crank.t > 0.62) {
            crank = { ...crank, rang: true }
            shop.play('bell')
          }
        } else {
          crank = null
          turns = 0
        }
      }
      if (cough) {
        going = true
        cough = cough.t < COUGH ? { t: cough.t + dt } : null
      }
      if (going) draw()
      const more = waits()
      if (more) {
        beat += dt
        if (!going) lively()
      }
      return going || more
    },
    hint() {
      if (!round || held) return null
      const { tags, left, slotK } = p()
      const r = tags[0]
      return r
        ? [
            { x: r.x + r.w / 2, y: r.y + r.h * 0.6 },
            { x: left.x + (TAG.w * slotK) / 2, y: left.y + (TAG.h * slotK) / 2 },
          ]
        : null
    },
    rest() {
      finger.cancel?.()
    },
  }
}

export const ERRANDS: Kind<Errand> = {
  name: 'Town Hall Errands',
  keeper: ['maryam', 'Maryam'],
  cast: CAST,
  opening: OPENING,
  rounds: ROUNDS,
  learn: { lessons: LESSONS, art },
  story: {
    title: REAL.title,
    panels: REAL.cards.map((c, i) => ({ ...c, art: PICTURES[i] ?? '' })),
    foot: REAL.foot,
  },
  room,
  make,
}
