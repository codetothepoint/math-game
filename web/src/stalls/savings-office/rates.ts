// One rate that works more than once (specs/stalls/w09-savings-office.md §2, §3): the slider, the stacks that grow or shrink with
// it, and what came of it, a year at a time.
import {
  ease,
  lerp,
  near,
  type Finger,
  type Key,
  type Point,
  type Step,
} from '../../town-games/stage.ts'
import type { Shop } from '../shop/kind.ts'
import { box, f, fitted, path, see, text } from '../shop/pen.ts'
import { pillWide } from '../shop/hollow.ts'
import { GOLD } from '../shop/world-09.ts'
import { firstStack, outcome, type Outcome } from './compound.ts'
import {
  arrows,
  BRIGHT,
  caption,
  frame,
  note,
  panel,
  paper,
  pig,
  slider,
  stack,
  thing,
  unknown,
  won,
  type Piece,
} from './draw.ts'
import { layers, slides, type Part } from './part.ts'
import { notchX, planOf, stacksOf, tallest, type Plan, type Stacks } from './plan.ts'
import { isFirstEver, notchOf, rateAt, type RateRound } from './rounds.ts'
import { NAME, SIGN, whyOf } from './words.ts'
import { percentOf, slide, type RateWork } from './work.ts'

const clamp = (v: number, a: number, b: number): number => Math.max(a, Math.min(b, v))
/** From the middle of the knob, in dp: anywhere nearer it is taken as it is, and from further off it comes to the finger. */
const GRAB = 28
/** How far a notch draws in a knob that is held near it. */
const PULL = 0.6
const LIFT = 8

/** How high the arrows are, and whether the goal's amount has room beside its line. */
interface Arrow {
  readonly y: number
  readonly beside: boolean
}
interface Show {
  /** How far the view has drawn back, so that all of it fits. */
  back: number
  /** How many stacks have been made, the one on its way in part. */
  made: number
  /** What it is over or short by, or the gold; and then why. */
  met: number
  why: number
}

export function makeRates(shop: Shop, change: (work: RateWork) => void): Part<RateRound, RateWork> {
  const { stage } = shop
  const on = layers(stage, ['still', 'stacks', 'arrows', 'says', 'slider', 'paper'] as const)
  let round: RateRound | null = null
  let work: RateWork | null = null
  let plan: Plan | null = null
  let place: Stacks | null = null
  let held: { readonly off: number; to: number } | null = null
  /** Where the knob is drawn, in notches: it glides to where it is set. */
  let shown = 0
  let show: Show | null = null
  let stale = true

  const n = (): RateRound => {
    if (!round) throw new Error('no round')
    return round
  }
  const w = (): RateWork => {
    if (!work) throw new Error('no round')
    return work
  }
  const p = (): Plan => (plan ??= planOf(shop.at().view, shop.at().shape))
  const s = (): Stacks => (place ??= stacksOf(p(), n()))

  // ── the stacks ──
  /** Units to one start: as much as there is room for, and less once the last stack goes past that. */
  function units(o: Outcome): readonly [now: number, end: number] {
    const most = tallest(n())
    return [s().high / most, s().high / Math.max(most, o.stacks.at(-1)?.tall ?? 0)]
  }
  const unit = (o: Outcome): number => lerp(...units(o), ease(show?.back ?? 0))
  /** All that is in a stack after so many years, the last year's part as far as `k`. */
  function pieces(o: Outcome, years: number, k = 1): Piece[] {
    const r = n()
    const tall = (i: number): number => o.stacks[i]?.tall ?? 0
    const change = o.stacks[years]?.change?.text ?? ''
    if (r.level === 5) {
      const [was, is] = [tall(years - 1), tall(years)]
      const now = lerp(was, is, k)
      if (years === 0) return [{ from: 0, to: 1, kind: 'much', words: o.stacks[0]?.text ?? '' }]
      return [
        { from: 0, to: now, kind: 'much', words: k > 0.5 ? (o.stacks[years]?.text ?? '') : '' },
        { from: now, to: was, kind: 'lost', words: k > 0.5 ? SIGN.change(r, change) : '' },
      ]
    }
    const out: Piece[] = [{ from: 0, to: 1, kind: 'much', words: o.stacks[0]?.text ?? '' }]
    for (let i = 1; i <= years; i++) {
      const [a, b] = [tall(i - 1), tall(i)]
      const part = i === years ? k : 1
      out.push({
        from: a,
        to: lerp(a, b, part),
        kind: 'new',
        words: part > 0.6 ? SIGN.change(r, o.stacks[i]?.change?.text ?? '') : '',
      })
    }
    return out
  }
  /** SO-10: the same as an even share so many times over, and what growing the growth added. */
  function evenly(o: Outcome, percent: number): Piece[] | null {
    const r = n()
    const { even } = o
    if (!even || r.level === 5) return null
    const each = percent / 100
    const end = o.stacks.at(-1)?.tall ?? 0
    const out: Piece[] = [{ from: 0, to: 1, kind: 'much', words: o.stacks[0]?.text ?? '' }]
    for (let i = 0; i < r.times; i++)
      out.push({
        from: 1 + i * each,
        to: 1 + (i + 1) * each,
        kind: 'new',
        words: SIGN.change(r, even.each),
      })
    out.push({
      from: 1 + r.times * each,
      to: end,
      kind: 'extra',
      words: SIGN.change(r, even.rest.text),
    })
    return out
  }
  /** What lies over the line in a piece of its own. */
  function cut(all: readonly Piece[], goal: number, end: number): Piece[] {
    const under = all
      .filter((q) => q.from < goal - 1e-9 && q.kind !== 'lost')
      .map((q) => (q.to > goal ? { ...q, to: goal } : q))
    return [...under, { from: goal, to: end, kind: 'over', words: '' }]
  }
  const percentAt = (notch: number): number => n().slider.from + notch * n().slider.gap

  function drawStacks(): void {
    const a = s()
    const r = n()
    const percent = percentOf(r, w())
    const o = outcome(r, percent)
    const u = unit(o)
    const last = r.times
    const goalY = a.base - o.goalTall * u
    const arrow = arrowsAt(o)
    const x = (k: number): number => a.xs[k] ?? 0
    const now = show
    const made = now ? now.made : 0
    let out = stack(x(0), a.w, a.base, u, pieces(o, 0))
    let tops = ''
    const total = (k: number, tall: number, words: string, seen: number): void => {
      if (r.level === 5 || k === last) return
      // It may be wider than the stack, but where an arrow's rate is beside it.
      const y = a.base - tall * u - 12
      const beside = a.under === null && y + 10 > arrow.y - a.rate * 1.44 - 16 && y - 10 < arrow.y
      const size = fitted([words], 17, 1, a.w + (beside ? 0 : Math.min(16, a.gap * 0.35)))
      if (size >= 12.5) tops += see(seen, caption(x(k) + a.w / 2, y, words, size))
    }
    if (!now) {
      // SO-02: the first one goes with the knob, and nobody has worked out the others.
      const each = percentAt(shown) / 100
      const first = firstStack(r, percent)
      const tall = r.level === 5 ? 1 - each : 1 + each
      out += stack(
        x(1),
        a.w,
        a.base,
        u,
        r.level === 5
          ? [
              { from: 0, to: tall, kind: 'much', words: first.text },
              { from: tall, to: 1, kind: 'lost', words: SIGN.change(r, first.change) },
            ]
          : [
              { from: 0, to: 1, kind: 'much', words: o.stacks[0]?.text ?? '' },
              { from: 1, to: tall, kind: 'new', words: SIGN.change(r, first.change) },
            ],
      )
      total(1, tall, first.text, 1)
    }
    for (let k = now ? 1 : 2; k <= last; k++) {
      // Of its own time the first part is the way over from the one before, and the rest is the growing.
      const its = clamp(made - (k - 1), 0, 1)
      if (its <= 0) {
        if (k < last) out += unknown(a, k, Math.min(a.high * 0.62, u * 0.9), 1)
        else out += frame(a, goalY, 1, o.goal, arrow.beside)
        continue
      }
      const over = clamp(its / 0.42, 0, 1)
      const grow = ease(clamp((its - 0.42) / 0.58, 0, 1))
      const at = lerp(x(k - 1), x(k), ease(over))
      if (k === last) out += frame(a, goalY, (1 - over) * 0.9, o.goal, arrow.beside)
      if (k === last && grow >= 1) continue
      const from =
        r.level === 5 ? pieces(o, k - 1).filter((q) => q.kind !== 'lost') : pieces(o, k - 1)
      out +=
        over < 1 ? stack(at, a.w, a.base, u, from) : stack(x(k), a.w, a.base, u, pieces(o, k, grow))
      total(k, o.stacks[k]?.tall ?? 0, o.stacks[k]?.text ?? '', grow)
    }
    if (now && made >= last) out += ending(o, u, now, percent)
    paintAll(out, tops, goalY, o, arrow, !!now && made >= last - 0.6)
  }
  /** The last stack, once it is all there: on the line, over it or short of it. */
  function ending(o: Outcome, u: number, now: Show, percent: number): string {
    const a = s()
    const r = n()
    const x = a.xs[r.times] ?? 0
    const end = o.stacks.at(-1)?.tall ?? 0
    const met = ease(now.met)
    const all = pieces(o, r.times)
    const draw = (list: readonly Piece[]): string =>
      stack(
        x,
        a.w,
        a.base,
        u,
        o.verdict === 'high' && met > 0 ? cut(list, o.goalTall, end) : list,
        LIFT * met,
      )
    // What the last year took makes way for what is said about the line.
    const own =
      met > 0
        ? all.flatMap((q) =>
            q.kind !== 'lost' ? [q] : o.verdict === 'right' ? [{ ...q, words: '' }] : [],
          )
        : all
    const parts = evenly(o, percent)
    let out = parts && now.why >= 1 ? '' : draw(own)
    if (parts && now.why > 0) out += see(ease(now.why), draw(parts))
    const [y0, y1] = [a.base - o.goalTall * u, a.base - end * u]
    if (o.verdict === 'low' && met > 0)
      out += see(
        met,
        box(x, y0, a.w, y1 - y0 - 1, 1, { fill: 'rgba(244,189,78,.34)' }) +
          path(`M${f(x)} ${f(y0)}V${f(y1 - 2)}M${f(x + a.w)} ${f(y0)}V${f(y1 - 2)}`, {
            ink: BRIGHT,
            w: 2.4,
            more: 'stroke-dasharray="4 5"',
          }),
      )
    if (o.verdict === 'right' && met > 0) {
      const flash = now.met < 1 ? now.met : 0
      out +=
        box(x - 2, y1 - 2, a.w + 4, a.base - y1 + 3, 4, { ink: GOLD, w: 5 * met }) +
        (flash
          ? box(
              x - 4 - 22 * flash,
              y1 - 4 - 22 * flash,
              a.w + 8 + 44 * flash,
              a.base - y1 + 4 + 22 * flash,
              12,
              {
                ink: GOLD,
                w: 5 * (1 - flash) + 0.5,
                more: `opacity="${f(1 - flash)}"`,
              },
            )
          : '')
    }
    return out
  }
  /** The line of the goal, what is written about it, and the arrows. */
  function paintAll(
    stacks: string,
    tops: string,
    goalY: number,
    o: Outcome,
    arrow: Arrow,
    over: boolean,
  ): void {
    const a = s()
    const r = n()
    const x = a.xs[r.times] ?? 0
    const won1 = o.verdict === 'right' && (show?.met ?? 0) > 0
    let line = ''
    if (over)
      line += path(
        `M${f(x - 12)} ${f(goalY)}H${f(Math.min(x + a.w + 12, a.panel.x + a.panel.w - 4))}`,
        {
          ink: BRIGHT,
          w: 3.2,
          more: won1 ? '' : 'stroke-dasharray="7 6"',
        },
      )
    if (arrow.beside && !won1)
      line += text(
        x - 17,
        goalY + (over && o.verdict === 'high' ? 9 : 2),
        fitted([o.goal], 20, 14, a.gap - 22),
        o.goal,
        {
          fill: BRIGHT,
          at: 'end',
          halo: '#2c5061',
        },
      )
    on.stacks(stacks + decor(r, unit(o)) + line + tops)
    on.arrows(
      arrows(a, SIGN.rate(r, percentOf(r, w())), arrow.y, show ? show.made : -1, r.level === 3),
    )
    on.says(says(o, goalY))
  }
  /**
   * Where the arrows are between the stacks, and whether the goal's amount is there too: they are clear of it, and of what a
   * result says. Where the panel is too low for both, the amount goes into its frame.
   */
  function between(o: Outcome, u: number, played: boolean): Arrow {
    const a = s()
    const goalY = a.base - o.goalTall * u
    const tall = a.rate * 1.44 + 16
    // Over the last stack is what it is off by, on a pill that can be wider than the stack.
    const end = a.base - (o.stacks.at(-1)?.tall ?? 0) * u
    const top = Math.min(goalY, end - (o.verdict === 'high' ? LIFT : 0))
    const spots = Array.from({ length: 17 }, (_, k) => a.base - (0.14 + 0.05 * k) * a.high)
      .filter((y) => y - tall > a.band + 13 && (!played || top - 6 < y - tall || top - 34 > y + 8))
      .toSorted(
        (p, q) => Math.abs(p - a.base + 0.36 * a.high) - Math.abs(q - a.base + 0.36 * a.high),
      )
    const clear = spots.find((y) => goalY + 22 < y - tall || goalY - 12 > y + 8)
    const some = spots[0] ?? a.base - 0.14 * a.high
    return {
      y: a.beside && clear !== undefined ? clear : some,
      beside: a.beside && clear !== undefined,
    }
  }
  /** From where they are while the knob moves to where they are at the end. */
  function arrowsAt(o: Outcome): Arrow {
    const [u, end] = units(o)
    const now = between(o, u, false)
    if (!show) return now
    const then = between(o, end, true)
    return { y: lerp(now.y, then.y, ease(show.back)), beside: now.beside && then.beside }
  }
  /** What a result says in the scene: by how much, or that it is right, and why. */
  function says(o: Outcome, goalY: number): string {
    const now = show
    if (!now || now.met <= 0) return ''
    const a = s()
    const r = n()
    const percent = percentOf(r, w())
    const x = (a.xs[r.times] ?? 0) + a.w / 2
    const end = a.base - (o.stacks.at(-1)?.tall ?? 0) * unit(o)
    const top = Math.min(goalY, end - (o.verdict === 'high' ? LIFT : 0))
    const why = whyOf(r, percent)
    const all = o.even?.all === true && a.why.on
    const [l, right] = [a.panel.x + 8, a.panel.x + a.panel.w - 8]
    const size = a.panel.w < 420 ? 14 : 16
    let out = ''
    let edge = right
    // Over the last stack, but clear of the arrows and of the stack before it.
    const its = arrowsAt(o)
    const before = (a.xs[r.times - 1] ?? 0) + a.w + 4
    const level = (half: number, mid: number): number => {
      const y = top - 20
      const on = a.under === null && its.y - a.rate * 1.44 - 16 < y + 13 && its.y + 8 > y - 13
      const beside = mid - half < (a.xs[r.times] ?? 0) - 9
      return (on && beside) || (r.level === 5 && mid - half < before) ? a.band : y
    }
    if (o.verdict === 'right') {
      const words = o.goal
      const half = pillWide(words, size + 2) / 2
      const mid = clamp(x + 6, l + half + 26, right - half)
      out +=
        note(mid, level(half + 26, mid), words, size + 2, 'right') +
        won(mid - half - 14, level(half + 26, mid))
    } else if (o.off && !(all && now.why > 0)) {
      const words = o.verdict === 'high' ? SIGN.over(o.off) : SIGN.short(o.off)
      const half = pillWide(words, size) / 2
      const mid = clamp(x, l + half, right - half)
      edge = mid - half - 10
      out += note(mid, level(half, mid), words, size, o.verdict === 'high' ? 'over' : 'short')
    }
    out = see(ease(now.met), out)
    if (why && now.why > 0) {
      const down = r.level === 5
      const wide1 = (down ? right : Math.min(edge, x - a.w / 2 - 26)) - l
      const letters = a.why.on
        ? fitted([why], 16, 13, wide1 * 0.94)
        : fitted([why], a.track.tight ? 13.5 : 15, 12.5, a.why.w * 0.93)
      const half = pillWide(why, letters) / 2
      if (a.why.on) {
        const mid = down ? Math.min(x, right - half) : l + wide1 - half
        out += see(
          ease(now.why),
          note(mid, a.why.y, why, letters, 'why') +
            (all
              ? down
                ? arrow([x, a.why.y + letters * 0.8 + 2], [x, top - 6])
                : arrow([mid + half + 3, a.why.y], [x - a.w / 2 - 3, top + 2])
              : ''),
        )
      } else out += see(ease(now.why), note(a.why.x + a.why.w / 2, a.why.y, why, letters, 'why'))
    }
    return out
  }
  const arrow = (
    [x0, y0]: readonly [number, number],
    [x1, y1]: readonly [number, number],
  ): string => {
    const turn = Math.atan2(y1 - y0, x1 - x0)
    const tip = (d: number): string =>
      `${f(x1 - Math.cos(turn + d) * 8)} ${f(y1 - Math.sin(turn + d) * 8)}`
    return path(`M${f(x0)} ${f(y0)}L${f(x1)} ${f(y1)}M${tip(0.6)}L${f(x1)} ${f(y1)}L${tip(-0.6)}`, {
      ink: '#fffaf0',
      w: 3,
    })
  }
  /** What stands about where there is room for it (HS-06). */
  function decor(r: RateRound, u: number): string {
    const a = s()
    const x = (a.xs[0] ?? 0) + a.w / 2
    if (r.thing) return a.thing ? thing(r.thing, x, a.base - u, a.thing) : ''
    // Sameera's pig, on the money there is now.
    const k = Math.min(1, a.w / 76)
    return r.level < 3 && a.panel.h >= 220 && a.w > 60 && a.base - u - a.band > 22 + 48 * k
      ? pig(x, a.base - u, k)
      : ''
  }

  function drawSlider(): void {
    const hidden = !s().why.on && (show?.why ?? 0) > 0 && whyOf(n(), percentOf(n(), w())) !== null
    on.slider(
      slider(s().track, n(), {
        at: shown,
        on: w().at,
        held: held !== null,
        live: show === null,
        label: !hidden,
      }),
    )
  }
  function draw(): void {
    if (!round || !work) return
    stale = false
    drawStacks()
    drawSlider()
    const right = outcome(round, percentOf(round, work)).verdict === 'right'
    const k = ease(show?.why ?? 0)
    on.paper(
      paper(p().paper, round, {
        percent: percentOf(round, work),
        came: right ? 0 : k,
        got: right ? k : 0,
      }),
    )
  }

  // ── what the player does ──
  function set(at: number, sound = true): void {
    const next = slide(n(), w(), at)
    stale = true
    if (next.at === w().at && w().moved) return
    if (sound) shop.play('tick')
    work = next
    name()
    change(next)
  }
  const notchAt = (x: number): number => {
    const t = s().track
    return ((x - t.left) / (t.right - t.left)) * (n().slider.notches - 1)
  }
  const finger: Finger = {
    down(q) {
      const t = s().track
      const dp = shop.at().view.dp
      const b = t.strip
      if (q.y < b.y - 6 * dp || q.y > b.y + b.h + 20 * dp || q.x < t.left - 36 * dp) return
      const x = notchX(t, n(), w().at)
      held = { off: Math.abs(q.x - x) < GRAB * dp ? x - q.x : 0, to: shown }
      shop.play('lift')
      shop.begun()
      stale = true
    },
    move(q) {
      if (!held) return
      held.to = clamp(notchAt(q.x + held.off), 0, n().slider.notches - 1)
      if (Math.round(held.to) !== w().at || !w().moved) set(held.to)
      stale = true
    },
    up(q, far) {
      const h = held
      held = null
      stale = true
      // A tap brings the knob to its notch, or picks the one it is on.
      if (h && !far) set(notchAt(q.x))
    },
    cancel() {
      held = null
      stale = true
    },
  }

  // ── the keyboard and the screen reader (SO-41) ──
  const key: Key = slides(stage, '', (way) => {
    if (!shop.live() || !round) return
    const last = n().slider.notches - 1
    // A press goes one notch on, and from the last one round to the first.
    if (way === 'press') set(w().at < last ? w().at + 1 : 0)
    else set(way === 'first' ? 0 : way === 'last' ? last : w().at + way)
  })
  key.node.hidden = true
  function name(): void {
    key.node.hidden = !round
    if (!round || !work) return
    key.name(NAME.slider(round))
    key.node.setAttribute('aria-valuemin', String(round.slider.from))
    key.node.setAttribute('aria-valuemax', String(rateAt(round.slider, round.slider.notches - 1)))
    key.node.setAttribute('aria-valuenow', String(percentOf(round, work)))
    key.node.setAttribute('aria-valuetext', NAME.value(round, work))
  }

  // ── how it is played out (§3) ──
  function steps(): Step[] {
    const r = n()
    const o = outcome(r, percentOf(r, w()))
    const now: Show = { back: 0, made: 0, met: 0, why: 0 }
    show = now
    held = null
    shown = w().at
    stale = true
    const out: Step[] = []
    const add = (
      at: number,
      lasts: number,
      move: (k: number) => void,
      sound?: () => void,
    ): void => {
      out.push({
        at,
        for: lasts,
        show(k) {
          move(k)
          stale = true
        },
        ...(sound ? { sound } : {}),
      })
    }
    add(
      0,
      0.5,
      (k) => (now.back = k),
      () => {
        shop.play('button')
      },
    )
    let t = 0.35
    for (let k = 1; k <= r.times; k++) {
      const last = k === r.times
      const lasts = last ? 1.25 : r.times > 3 ? 0.6 : 0.85
      add(
        t,
        lasts,
        (q) => (now.made = Math.max(now.made, k - 1 + (last ? 1 - (1 - q) ** 1.5 : q))),
        () => {
          shop.play('slide')
        },
      )
      // SO-42: a coin and a note for each, higher as it grows.
      add(
        t + lasts * (last ? 0.62 : 0.72),
        0,
        () => undefined,
        () => {
          shop.play('coin')
          shop.play('stone', clamp(r.level === 5 ? 7 - 2 * k : 1 + 2 * k, 0, 9))
        },
      )
      t += lasts + 0.05
    }
    t += 0.1
    add(
      t,
      0.55,
      (k) => (now.met = Math.max(1e-3, k)),
      () => {
        shop.play(o.verdict === 'right' ? 'bell' : o.verdict === 'high' ? 'pop' : 'thump')
      },
    )
    t += 0.65
    add(
      t,
      0.6,
      (k) => (now.why = Math.max(1e-3, k)),
      () => {
        shop.play(o.verdict === 'right' ? 'shine' : 'write')
      },
    )
    return out
  }

  return {
    begin(next, kept) {
      round = next
      work = kept
      held = show = null
      shown = kept.at
      plan = place = null
      stale = true
      name()
    },
    end() {
      round = work = null
      held = show = null
      on.clear()
      name()
    },
    layout() {
      held = null
      plan = place = null
      if (!round) return
      on.still(panel(s(), n()))
      const b = s().track
      key.at(b.left - 24, b.strip.y, b.right - b.left + 48, b.strip.h)
      draw()
    },
    frame(dt) {
      const aim = held ? held.to + (Math.round(held.to) - held.to) * PULL : w().at
      const next = shop.calm ? aim : near(shown, aim, dt, held ? 30 : 15)
      const going = next !== shown
      shown = next
      if (going || stale) draw()
      return going
    },
    steps,
    finger,
    hint(): readonly [Point, Point] | null {
      const r = n()
      if (!isFirstEver(r) || held) return null
      const t = s().track
      const y = t.y + 4
      return [
        { x: notchX(t, r, 0), y },
        { x: notchX(t, r, notchOf(r)), y },
      ]
    },
  }
}
