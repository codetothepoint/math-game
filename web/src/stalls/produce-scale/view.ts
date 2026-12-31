// The Produce Scale up close (specs/stalls/w04-produce-scale.md): Emmy's crates in one stack on a cart, each with its weight on it,
// to be put in order with the heaviest at the bottom.
import { box } from '../../town-games/draw.ts'
import { ease, lerp, near, type Finger, type Point, type Step } from '../../town-games/stage.ts'
import type { Judged, Kind, Layout, Rect, Shop, ShopGame } from '../shop/kind.ts'
import { confetti, LIT, move, plaque, sign, wall, WARM } from '../shop/look.ts'
import {
  butterfly,
  cart,
  cartHigh,
  chain,
  crate,
  pounds,
  splats,
  spray,
  type Build,
} from './crates.ts'
import { goodsFor, type Good } from './goods.ts'
import { art } from './lessons.ts'
import { inOrder, ROUNDS, squashed, worth, type Stack } from './rounds.ts'
import { LABEL, LESSONS, NAME, OPENING, RESULT } from './words.ts'

/** How much of its height a crate loses under a heavier one. */
const DEEP = 0.46
/** How far the crates over a flat one lean, in degrees, from the first up: the higher ones lean back again, or they would fall. */
const LEAN = [5, 7, 2, -3] as const
/** What only says which is which. */
const SOFT = '#8a6a4a'
const s1 = (v: number): string => v.toFixed(1)

function plan(at: Layout, n: number) {
  const { play, corner, shape, view } = at
  const { dp } = view
  const right = play.x + play.w
  // In a low window the math is beside the stack, and not over it, so that the crates stay as high as they can (PS-05).
  const beside = shape === 'wide' ? play.h < 660 : shape === 'square' && play.h < 400 * dp
  const wheel = beside ? 15 : 22
  const low = play.y + play.h - cartHigh(wheel) - (beside ? 6 : 18)
  // In a big wide window the bars go on over the buttons, so the cart stands a little higher.
  const base = shape === 'wide' && !beside ? Math.min(low, corner.y - 24) : low
  /** The math's own letters, and the small ones under it. */
  const small = Math.max(beside ? 18 : 20, 13.2 * dp)
  const head = beside ? 0 : 62 + small + 56
  // What is in the top one stands higher than what is pressed under another.
  const pitch = Math.min(beside ? 150 : 172, (base - play.y - head) / (n + 0.34))
  const build: Build = {
    w: shape === 'tall' ? 244 : Math.max(228, Math.min(300, play.w * 0.27)),
    h: pitch * 0.78,
    peek: pitch * 0.22,
    least: 13.2 * dp,
  }
  const { w } = build
  /** Where the middle of the stack is while it is played with, and where the cart rolls to, to make room for the reason. */
  const mid = play.x + play.w * (shape === 'tall' ? 0.54 : beside ? 0.42 : 0.5)
  const end = play.x + (shape === 'tall' ? 18 : 30) + w / 2
  const slot = (k: number): number => base - k * pitch
  const x = end + w / 2 + (shape === 'tall' ? 62 : 70)
  const left = right - 8 - x
  // In a wide window the last crate's bar ends before Again. Where that leaves it too short, and in a low square window, the bars
  // stand closer together on a card with the math, each with its number (PS-10).
  const again = view.right - view.safe.right * dp - 306 * dp
  const close = beside && (shape === 'square' || again - x < 130 * dp)
  const bars = beside && !close ? again - x : left
  const math: Rect = close
    ? {
        x: x - 26,
        y: play.y + 4,
        w: right - 4 - x + 26,
        h: Math.min(corner.y, play.y + play.h) - play.y - 10,
      }
    : beside
      ? { x: again + 22, y: 0, w: right - 4 - again - 22, h: 0 }
      : { x: play.x + 10, y: play.y + 4, w: play.w - 20, h: 0 }
  return {
    play,
    corner,
    beside,
    close,
    wheel,
    base,
    small,
    pitch,
    build,
    mid,
    end,
    slot,
    x,
    bars,
    math,
    dp,
  }
}

function room(at: Layout): string {
  const { base, wheel } = plan(at, 3)
  return wall(at.view, base + cartHigh(wheel) - 12, {
    wall: '#bfe3b4',
    stripe: '#cdebc3',
    panel: '#f0d3a2',
    groove: '#d5ae72',
    floor: '#a9714a',
  })
}

interface Work {
  /** Which of the round's crates stands in each place, from the bottom up. */
  readonly order: readonly number[]
  readonly moved: boolean
}
const asTheyCame = (n: number): number[] => Array.from({ length: n }, (_, i) => i)
function read(work: unknown, n: number): Work | null {
  if (typeof work !== 'object' || work === null) return null
  const { order, moved } = work as Record<keyof Work, unknown>
  if (!Array.isArray(order) || order.length !== n || typeof moved !== 'boolean') return null
  const all = order as unknown[]
  if (!asTheyCame(n).every((i) => all.includes(i))) return null
  // Crates that stand elsewhere have been moved, whatever it says.
  return { order: all as number[], moved: moved || all.some((v, i) => v !== i) }
}

/** Down in no time, a little too far, and back up to where it stays: from 0 to 1. */
const slam = (t: number): number =>
  t <= 0
    ? 0
    : t >= 1
      ? 1
      : t < 0.16
        ? ease(t / 0.16) * 1.3
        : 1 + 0.3 * Math.cos((t - 0.16) * 13) * Math.exp(-(t - 0.16) * 5)
/** Over to one side, and swinging until it stays there: from 0 to 1. */
const topple = (t: number): number =>
  t <= 0 ? 0 : t >= 1 ? 1 : 1 - Math.cos(t * 15) * Math.exp(-t * 3.2) * (1 - t)

/** What the result shows, each from 0 to 1 but for those that every place in the stack has. */
interface Show {
  jolt: number
  press: number[]
  fear: number[]
  flat: number[]
  bounce: number
  roll: number
  fly: number
  cheer: number
  why: number
}
const still = (): Show => ({
  jolt: 0,
  press: [],
  fear: [],
  flat: [],
  bounce: 0,
  roll: 0,
  fly: 0,
  cheer: 0,
  why: 0,
})

function make(shop: Shop): ShopGame<Stack> {
  const { stage } = shop
  const [splatG, cartG, slotG, stackG, juiceG, whyG, topG] = Array.from({ length: 7 }, () =>
    stage.group(),
  ) as [SVGGElement, SVGGElement, SVGGElement, SVGGElement, SVGGElement, SVGGElement, SVGGElement]
  let round: Stack | null = null
  let goods: Good[] = []
  let work: Work = { order: [], moved: false }
  /** A crate taken by a tap, waiting for the one whose place it gets (PS-02). */
  let picked: number | null = null
  /** The crate under the finger: where on it the finger is, and the place it would go. */
  let held: { i: number; from: Point; at: Point; moved: boolean; to: number } | null = null
  /** Each crate: where its foot is, how far out it stands, and how long ago it landed, in seconds. */
  let crates: { g: SVGGElement; y: number; out: number; land: number; drawn: string }[] = []
  let ended = false
  let flat: readonly number[] = []
  let show = still()

  const p = () => plan(shop.at(), round?.weights.length ?? 3)
  const weight = (i: number): string => round?.weights[i] ?? ''
  const good = (i: number): Good => {
    const g = goods[i]
    if (!g) throw new Error('no such crate')
    return g
  }
  const stacked = (): string[] => work.order.map(weight)
  // From the top down, as they are seen and read; `k` counts from the bottom.
  const keys = [4, 3, 2, 1, 0].map((k) => ({
    k,
    key: stage.key('', () => {
      const i = work.order[k]
      if (i !== undefined) tap(i)
    }),
  }))

  /** Where each place's crate would be, with the one in hand taken out and put where it would go. */
  function order(): readonly number[] {
    if (!held?.moved) return work.order
    const rest = work.order.filter((i) => i !== held?.i)
    rest.splice(held.to, 0, held.i)
    return rest
  }
  /** The stack while it is played with: every crate over its place, but for the one in hand. */
  function drawPlay(): void {
    const { build, mid, slot, base, wheel } = p()
    cartG.innerHTML = move(mid, base, cart(build.w, wheel, 0))
    splatG.innerHTML = juiceG.innerHTML = whyG.innerHTML = topG.innerHTML = ''
    crates.forEach((c, i) => {
      const inHand = held?.moved === true && held.i === i
      paint(i, 1, inHand || picked === i)
      const dip = Math.max(0, 1 - c.land / 0.32)
      const squish = 1 - 0.13 * Math.sin(dip * Math.PI) * dip
      if (inHand && held) {
        const [x, y] = [held.at.x - held.from.x, held.at.y - held.from.y]
        place(c.g, x, y, 3)
      } else place(c.g, mid + c.out, c.y, 0, 2 - squish, squish)
    })
    slotG.innerHTML =
      held?.moved === true
        ? box(mid - build.w / 2, slot(held.to) - build.h, build.w, build.h, 9, {
            fill: 'rgba(255,255,255,.45)',
            ink: '#2f8fd6',
            w: 5,
            more: 'stroke-dasharray="12 10"',
          })
        : ''
  }
  const place = (g: SVGGElement, x: number, y: number, turn: number, sx = 1, sy = 1): void => {
    g.setAttribute(
      'transform',
      `translate(${s1(x)} ${s1(y)}) rotate(${turn.toFixed(2)}) scale(${sx.toFixed(3)} ${sy.toFixed(3)})`,
    )
  }
  /** A crate is only drawn again when something about it has changed. */
  function paint(i: number, high: number, lit: boolean): void {
    const c = crates[i]
    if (!c) return
    const { build } = p()
    const as = [high.toFixed(3), lit, build.w, build.h].join()
    if (c.drawn === as) return
    c.drawn = as
    c.g.innerHTML = crate(build, weight(i), good(i), high, lit)
  }
  /** Each crate lies over the one under it, and the one in hand over all of them. */
  function overlay(): void {
    const last = picked ?? (held?.moved ? held.i : null)
    const all = order().filter((i) => i !== last)
    for (const i of last === null ? all : [...all, last]) {
      const g = crates[i]?.g
      if (g) stackG.append(g)
    }
  }

  /** Where the crate in every place stands as the result goes by: its foot, its lean, and what is left of its height. */
  function pose(now = show) {
    const { build, mid, end, base, pitch } = p()
    const n = work.order.length
    const lowest = flat[0] ?? n
    const roll = ease(now.roll)
    // The whole cart starts with a jolt, and an uncertain stack sways as it rolls.
    const shake = now.jolt > 0 && now.jolt < 1 ? Math.sin(now.jolt * 26) * 9 * (1 - now.jolt) : 0
    const x0 = lerp(mid, end, roll) + shake
    const over = topple(now.flat[lowest] ?? 0)
    const sway = flat.length > 0 ? Math.sin(now.roll * Math.PI * 5) * (1 - now.roll) * 2.2 : 0
    const few = n > 4 ? 0.8 : 1
    let [x, y] = [x0, base]
    return work.order.map((i, j) => {
      const fear = now.fear[j] ?? 0
      const scared = fear > 0 && fear < 1
      const high =
        1 -
        DEEP * slam(now.flat[j] ?? 0) -
        (scared ? 0.1 * ease(fear) : 0) -
        // Each one gives a little as the next settles on it.
        0.07 * Math.sin(Math.PI * (now.press[j + 1] ?? 0))
      const above = j - lowest - 1
      const lean = above >= 0 ? (LEAN[above] ?? 0) * few * over + sway * (above + 1) : 0
      // Things that have just been thrown up come down again.
      const hop =
        Math.abs(Math.sin(Math.PI * 2 * now.bounce)) * (1 - now.bounce) * (j + 1) * pitch * 0.045 +
        Math.max(0, Math.sin(now.jolt * Math.PI)) * j * pitch * 0.02
      const at = {
        i,
        x: x + (scared ? Math.sin(fear * 60) * 3.5 : 0) + (above >= 0 ? over * 7 : 0),
        y: y - hop,
        turn: lean,
        high,
      }
      const up =
        build.h * high + build.peek * (flat.includes(j) ? 1 - 0.45 * slam(now.flat[j] ?? 0) : 1)
      const a = (lean * Math.PI) / 180
      ;[x, y] = [
        at.x - (scared ? Math.sin(fear * 60) * 3.5 : 0) + Math.sin(a) * up,
        y - Math.cos(a) * up,
      ]
      return at
    })
  }
  function drawEnd(): void {
    const { build, mid, end, base, wheel } = p()
    const all = pose()
    const roll = ease(show.roll)
    const x = lerp(mid, end, roll)
    const shake =
      show.jolt > 0 && show.jolt < 1 ? Math.sin(show.jolt * 26) * 9 * (1 - show.jolt) : 0
    slotG.innerHTML = ''
    cartG.innerHTML = move(x + shake, base, cart(build.w, wheel, ((x - mid) / wheel) * 57.3))
    for (const { i, x: cx, y, turn, high } of all) {
      paint(i, high, false)
      const g = crates[i]?.g
      if (g) place(g, cx, y, turn)
    }
    // The juice: out of the sides, onto the wall, and gone again when the reason comes.
    let [drops, stains] = ['', '']
    for (const j of flat) {
      const t = show.flat[j] ?? 0
      const i = work.order[j]
      if (t <= 0 || i === undefined) continue
      // On the wall behind where it happened, while the cart rolls on.
      const y = base - j * p().pitch - build.h * 0.4
      if (t < 1)
        drops += move(
          mid,
          y,
          spray(t * 1.1, build.w, build.w * 0.85, Math.max(0.5, build.peek / 45), good(i)),
        )
      if (t > 0.3) stains += move(mid, y, splats(build.w, build.w * 0.5, good(i)))
    }
    splatG.innerHTML = stains
    splatG.setAttribute('opacity', (1 - show.why).toFixed(2))
    juiceG.innerHTML = drops
    drawTop(all.at(-1))
    drawWhy()
  }
  /** On a stack that stands: a butterfly, which comes along while the cart rolls, and the confetti. */
  function drawTop(top: { x: number; y: number } | undefined): void {
    const { build, play } = p()
    let s = ''
    if (show.fly > 0 && top) {
      const t = ease(show.fly)
      const away = 1 - t
      const y = top.y - build.h - build.peek * 1.25
      const x = top.x + away * (play.w * 0.4) + Math.sin(show.fly * 11) * 46 * away
      const flap = show.fly < 1 ? Math.abs(Math.sin(show.fly * 34)) : 0.8
      s += move(
        x,
        Math.max(play.y + 40, y - away * 90 - Math.abs(Math.sin(show.fly * 9)) * 40 * away),
        butterfly(flap),
        ` rotate(${s1(away * 24)}) scale(${Math.max(0.8, Math.min(1.15, build.h / 105)).toFixed(2)})`,
      )
    }
    if (show.cheer > 0 && show.cheer < 1)
      s += move(
        play.x + play.w / 2,
        p().base,
        [0, 0.37]
          .map((later) => confetti(show.cheer * 1.4 + later, play.w * 0.94, play.h * 0.94))
          .join(''),
      )
    topG.innerHTML = s
  }
  /** PS-10: every crate's weight beside it as a part of a pound, and the stack as math. */
  function drawWhy(): void {
    if (show.why <= 0) {
      whyG.innerHTML = ''
      return
    }
    const { build, x, bars, small, math, beside, close, corner, play, dp } = p()
    const all = stacked()
    const of = all.some((w) => worth(w) > 100) ? 2 : 1
    const compare = (at: number): '>' | '<' | '=' => {
      const [a, b] = [worth(all[at] ?? '0'), worth(all[at + 1] ?? '0')]
      return a > b ? '>' : a < b ? '<' : '='
    }
    // Beside where each of them ends up, not where it is while it still moves.
    const rest = pose({ ...show, jolt: 1, press: [], fear: [], bounce: 0, roll: 1 })
    const top = rest.at(-1)
    let s = ''
    let rows = rest.map(({ y, high }) => {
      const h = Math.max(20, Math.min(50, build.h * high * 0.62))
      return { x, y: y - (build.h * high) / 2 - h / 2, w: bars, h }
    })
    const sorted = all.every((_, i) => i === all.length - 1 || compare(i) !== '<')
    /** What the ends of the math are, by its first number and its last, and never out of the card. */
    const ends = (at: { readonly first: number; readonly last: number }, y0: number, y1: number) =>
      (sorted
        ? ([
            [LABEL.bottom, at.first, y0, 7.7],
            [LABEL.top, at.last, y1, 5.6],
          ] as const)
        : ([
            [LABEL.low, at.first, y0, 3.4],
            [LABEL.high, at.last, y1, 1.7],
          ] as const)
      )
        .map(([name, by, y, wide]) => {
          const half = (wide * small) / 2 + 12
          const x = Math.max(math.x + half, Math.min(math.x + math.w - half, by))
          return sign(x, y, name, small, SOFT)
        })
        .join('')
    if (close) {
      // One card for all of it.
      const line = 28 * dp
      const inner = { x: math.x + 16, y: math.y + 4, w: math.w - 32, h: line }
      const sum = chain(inner, all, compare, 1, 21 * dp)
      const foot = inner.y + line + small * 0.42
      s += plaque(math.x, math.y, math.w, math.h) + sum.svg + ends(sum, foot, foot)
      const size = 14.5 * dp
      const names = size * 2.45
      const from = foot + small * 0.55
      const each = (math.y + math.h - small * 1.3 - 4 - from) / all.length
      rows = rows.map((_, j) => ({
        x: inner.x + names,
        y: from + (all.length - 1 - j) * each + each * 0.14,
        w: inner.w - names,
        h: each * 0.72,
      }))
      rows.forEach((r, j) => {
        s += sign(inner.x + names / 2 - 6, r.y + r.h / 2, all[j] ?? '', size)
      })
    } else {
      // In one line where that is big enough to read with ease, or in two.
      const pad = 20
      const most = beside ? 34 : 38
      const inner = { x: math.x + pad, y: 0, w: math.w - pad * 2, h: 58 }
      const lines = chain(inner, all, compare, 1, most).size / dp < 15.5 ? 2 : 1
      const high = lines * 56 + small * (lines === 2 ? 2.6 : 1.3) + 12
      const y = beside
        ? play.y + Math.max(8, (corner.y - play.y - high) / 2)
        : Math.max(play.y + 4, (top?.y ?? 0) - build.h - build.peek * 1.6 - high - 64)
      const from = y + 8 + (lines === 2 ? small * 1.2 : 0)
      const sum = chain({ ...inner, y: from, h: lines * 56 }, all, compare, lines, most)
      const foot = y + high - small * 0.85
      s +=
        plaque(math.x, y, math.w, high) +
        sum.svg +
        ends(sum, lines === 2 ? y + small * 0.9 : foot, foot)
    }
    rows.forEach((r, j) => {
      const fine = r.w / of / 100 / dp > 2.5
      s += pounds(r, worth(all[j] ?? '0'), of, ease(show.why), flat.includes(j) ? WARM : LIT, fine)
      if (j > 0) return
      const under = r.y + r.h + small * 0.72
      s += sign(r.x + small * 0.3, under, '0', small)
      if (of === 2) s += sign(r.x + r.w / 2, under, '1', small)
      s += sign(
        r.x + r.w - small * (of === 2 ? 1.9 : 1.75),
        under,
        of === 2 ? LABEL.pounds : LABEL.pound,
        small,
      )
    })
    whyG.innerHTML = s
    whyG.setAttribute('opacity', Math.min(1, show.why * 2.5).toFixed(2))
  }

  function placeKeys(): void {
    const { build, mid, slot, pitch } = p()
    const live = shop.live() && !ended
    const n = work.order.length
    for (const { k, key } of keys) {
      const i = work.order[k]
      key.node.hidden = i === undefined || ended
      if (i === undefined) continue
      key.at(mid - build.w / 2, slot(k) - pitch, build.w, pitch)
      key.on(live)
      key.name(
        picked === null
          ? NAME.take(weight(i), good(i).name, k, n)
          : picked === i
            ? NAME.back(weight(i))
            : NAME.put(weight(picked), weight(i), k, n),
      )
    }
  }
  function draw(): void {
    overlay()
    placeKeys()
    if (ended) drawEnd()
    else drawPlay()
    shop.people([])
  }

  /** The crates' places have changed: they go there, or are there at once. */
  function settle(): void {
    const { slot } = p()
    if (shop.calm)
      order().forEach((i, k) => {
        const c = crates[i]
        if (c) [c.y, c.out, c.land] = [slot(k), i === picked ? out() : 0, 1]
      })
    stage.wake()
  }
  const out = (): number => p().build.w * 0.2
  /** PS-02: a crate goes to a place, and those between make room for it. */
  function put(i: number, to: number): boolean {
    const from = work.order.indexOf(i)
    picked = null
    if (from === to) {
      settle()
      draw()
      return false
    }
    const rest = work.order.filter((other) => other !== i)
    rest.splice(to, 0, i)
    work = { order: rest, moved: true }
    const c = crates[i]
    if (c) c.land = -0.12
    shop.play('dig')
    settle()
    draw()
    shop.changed()
    shop.say(NAME.stack(stacked()))
    return true
  }
  /** By taps: one is taken, and then goes where the next one tapped is. */
  function tap(i: number): void {
    if (!shop.live() || !round) return
    if (picked === null) {
      picked = i
      shop.play('lift')
      shop.begun()
      shop.say(NAME.held(weight(i)))
    } else if (picked === i) {
      picked = null
      shop.play('back')
      shop.say(NAME.left(weight(i)))
    } else {
      put(picked, work.order.indexOf(i))
      return
    }
    settle()
    draw()
  }
  /** The crate at a point: what shows over its edge is part of it, and a finger beside the stack takes the nearest. */
  function at(q: Point): number | null {
    const { build, mid, base, pitch, dp } = p()
    const reach = build.w / 2 + 22 * dp + (picked === null ? 0 : out())
    if (Math.abs(q.x - mid) > reach) return null
    const k = Math.floor((base - q.y) / pitch)
    const n = work.order.length
    if (q.y > base + 14 * dp || q.y < base - (n + 0.4) * pitch) return null
    return work.order[Math.max(0, Math.min(n - 1, k))] ?? null
  }
  const finger: Finger = {
    down(q) {
      held = null
      if (!shop.live() || !round) return
      const i = at(q)
      const c = i === null ? null : crates[i]
      if (i === null || !c) return
      const { mid } = p()
      held = {
        i,
        from: { x: q.x - mid - c.out, y: q.y - c.y },
        at: q,
        moved: false,
        to: work.order.indexOf(i),
      }
    },
    move(q) {
      if (!held) return
      const { base, pitch } = p()
      if (!held.moved) {
        held.moved = true
        picked = null
        shop.play('lift')
        shop.begun()
      }
      held.at = q
      // The place whose middle its own middle is nearest to.
      const foot = q.y - held.from.y
      const to = Math.round((base - foot) / pitch)
      const next = Math.max(0, Math.min(work.order.length - 1, to))
      const room = Math.abs((base - foot) / pitch - held.to)
      // It takes a little more than half a crate, so that a finger on the edge between two doesn't make them jump.
      if (next !== held.to && room > 0.56) {
        held.to = next
        shop.play('tick')
        settle()
      }
      overlay()
      drawPlay()
    },
    up(q, far) {
      const h = held
      held = null
      if (!h) return
      if (!h.moved || !far) {
        tap(h.i)
        return
      }
      const c = crates[h.i]
      const { mid } = p()
      if (c) {
        c.y = q.y - h.from.y
        c.out = q.x - h.from.x - mid
      }
      if (!put(h.i, h.to)) shop.play('back')
    },
    cancel() {
      const was = held
      held = null
      if (picked === null && !was) return
      picked = null
      if (round && !ended) {
        settle()
        draw()
      }
    },
  }

  return {
    begin(next, was) {
      round = next
      const n = next.weights.length
      work = read(was, n) ?? { order: asTheyCame(n), moved: false }
      goods = goodsFor(next.weights, shop.looks())
      held = picked = null
      ended = false
      flat = []
      show = still()
      splatG.setAttribute('opacity', '1')
      stackG.replaceChildren()
      crates = next.weights.map(() => ({
        g: stage.group(stackG),
        y: 0,
        out: 0,
        land: 1,
        drawn: '',
      }))
    },
    told: () => {
      const n = round
      if (!n) return ''
      return NAME.stack(work.order.map((i) => NAME.crate(weight(i), good(i).name)))
    },
    work: () => work,
    ready: () => work.moved,
    submit(): Judged {
      const now = round
      if (!now) throw new Error('no round')
      const all = stacked()
      const n = all.length
      held = picked = null
      flat = squashed(all)
      const right = flat.length === 0
      ended = true
      show = still()
      overlay()
      placeKeys()
      const steps: Step[] = []
      let t = 0.05
      /** One movement of the result, and what it is heard as. */
      const step = (
        at: number,
        lasts: number,
        set: (t: number) => void,
        ...sounds: readonly Parameters<Shop['play']>[0][]
      ): void => {
        steps.push({
          at,
          for: lasts,
          show: (k) => {
            set(k)
            drawEnd()
          },
          sound: () => {
            for (const s of sounds) shop.play(s)
          },
        })
      }
      step(t, 0.45, (k) => (show.jolt = k), 'clack')
      t += 0.4
      // From the bottom up, each presses on the one under it.
      for (let j = 0; j < n - 1; j++) {
        if (!flat.includes(j)) {
          step(t, 0.3, (k) => (show.press[j + 1] = k), 'thump')
          t += 0.24
          continue
        }
        const wait = j === flat[0] ? 0.62 : 0.34
        step(t, wait, (k) => (show.fear[j] = k), 'creak')
        t += wait
        step(t, 1, (k) => (show.flat[j] = k), 'pancake', 'splash')
        t += 0.85
      }
      if (right) {
        step(t + 0.05, 0.6, (k) => (show.bounce = k), 'boing')
        t += 0.7
        step(t, 1.1, (k) => (show.roll = k), 'slide')
        step(t + 0.15, 1.5, (k) => (show.fly = k), 'flap')
        t += 1.65
        step(t, 1.7, (k) => (show.cheer = k), 'bell')
        step(t + 0.1, 0.8, (k) => (show.why = k))
      } else {
        t += 0.5
        step(t, 1, (k) => (show.roll = k), 'slide')
        t += 1.05
        step(t, 0.8, (k) => (show.why = k), 'clack')
      }
      return {
        right,
        line: right ? RESULT.right : RESULT.squash,
        steps,
        told: right
          ? NAME.stands(all)
          : flat.map((j) => NAME.squashed(all[j] ?? '', all[j + 1] ?? '')).join(' '),
      }
    },
    finger,
    layout() {
      held = null
      const { slot } = p()
      work.order.forEach((i, k) => {
        const c = crates[i]
        if (c) [c.y, c.out, c.land] = [slot(k), i === picked ? out() : 0, 1]
      })
      draw()
    },
    frame(dt) {
      if (ended || !round) return false
      const { slot } = p()
      let going = false
      order().forEach((i, k) => {
        const c = crates[i]
        if (!c || (held?.moved && held.i === i)) return
        const [y, x] = [slot(k), i === picked ? out() : 0]
        if (Math.abs(c.y - y) > 0.4 || Math.abs(c.out - x) > 0.4) {
          c.y = near(c.y, y, dt, 17)
          c.out = near(c.out, x, dt, 17)
          going = true
        } else {
          c.y = y
          c.out = x
        }
        if (c.land < 0.32) {
          c.land += dt
          going = true
        }
      })
      if (going) drawPlay()
      return going
    },
    hint() {
      if (!round || work.moved || held || picked !== null) return null
      // The heaviest that isn't in its place yet, from the bottom.
      const now = stacked()
      const to = inOrder(now).findIndex((w, k) => worth(w) !== worth(now[k] ?? '0'))
      const from = now.findIndex((w, k) => k > to && worth(w) === worth(inOrder(now)[to] ?? '0'))
      const { mid, slot, build } = p()
      const y = (k: number): number => slot(k) - build.h * 0.45
      const x = mid + build.w * 0.36
      return [
        { x, y: y(from) },
        { x, y: y(to) - build.h * 0.1 },
      ]
    },
    rest() {
      finger.cancel?.()
    },
  }
}

export const SCALE: Kind<Stack> = {
  name: 'Produce Scale',
  keeper: ['produce', 'Emmy'],
  opening: OPENING,
  rounds: ROUNDS,
  learn: { lessons: LESSONS, art },
  room,
  make,
}
