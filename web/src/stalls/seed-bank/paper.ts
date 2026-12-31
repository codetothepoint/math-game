// The paper (specs/stalls/w09-seed-bank.md §3, §6): the player's patch with its empty beds, at level 5 the label with the number
// that isn't true, and once the seasons go by the rule written out (SB-10).
import { chipWide, evenRows, rowAt, type Drawn } from '../shop/board.ts'
import { needs, outcome } from '../shop/goal.ts'
import { chipOf, MEANS } from '../shop/hollow.ts'
import type { Rect } from '../shop/kind.ts'
import { box, dot, f, fitted, path, put, see, text, wide } from '../shop/pen.ts'
import { fitScript, script, scriptSize, type Script, type Size } from '../shop/script.ts'
import { GOAL, GOLD, INK } from '../shop/world-09.ts'
import { soil } from './draw.ts'
import { framed, ruleScript } from './goal.ts'
import { FULL, partsOf, repeats, type Sum } from './grow.ts'
import { cut, middle, type Plan, type Sheet } from './plan.ts'
import { plants, standOf } from './plants.ts'
import type { Fix, Rule } from './rounds.ts'
import { canTurn, isChanged, type FixWork, type Which } from './work.ts'
import { SIGN } from './words.ts'

const SOFT = '#5d4d6b'
const EMPTY = { fill: '#efe6d8', ink: '#cbbba4', w: 1.8 }

/** SB-04. `most`: what the bed can hold, so that the plants don't change their size as more go in. */
export function patch(
  s: Sheet,
  goal: Drawn,
  planted: number,
  bags: boolean,
  ready: boolean,
): string {
  let out = goal.draw(s.goal.x, s.goal.y, s.goal.size)
  out += text(s.title.x, s.title.y, s.title.size, SIGN.yours, { fill: SOFT, at: 'start' })
  s.beds.forEach(({ at, name }, i) => {
    out += text(name.x, name.y, s.size, i ? SIGN.season(i) : SIGN.start, {
      fill: i ? SOFT : INK,
      at: name.at,
    })
    if (i) {
      out += box(at.x, at.y, at.w, at.h, 7, EMPTY)
      // Something will happen here now: it waits for Submit.
      if (ready)
        out += box(at.x, at.y, at.w, at.h, 7, {
          ink: '#8b7a90',
          w: 2,
          more: 'stroke-dasharray="6 6"',
        })
      return
    }
    out += soil(at, '#4a2c22', 1.8)
    if (!planted) return
    const beside = at.w > at.h * 2
    const size = Math.max(13, Math.min(22, at.h * 0.5, 0.36 * at.w))
    const words = String(planted)
    const w = beside ? wide(words, size) + 14 : 0
    const h = beside ? 0 : size + 6
    const room = { x: at.x + 5, y: at.y + 3, w: at.w - 9 - w, h: at.h - 6 - h }
    const { s: k, tiny, at: all } = standOf(planted, bags ? FULL : 8, room)
    out +=
      plants(
        all.map(([x, y]) => ({ x, y, k: 1, young: false })),
        k,
        tiny,
      ) +
      (beside
        ? text(at.x + at.w - 8, at.y + at.h / 2, size, words, { fill: '#fff', at: 'end' })
        : text(at.x + at.w / 2, at.y + at.h - 4 - size / 2, size, words, { fill: '#fff' }))
  })
  return out
}

export interface Written {
  readonly rule: Rule
  readonly turned: boolean
  /** Level 5: it is the label, and not the goal. */
  readonly label: boolean
  /** SB-06: what the player's patch really follows, after a miss. */
  readonly mine: { readonly rule: Rule; readonly turned: boolean } | null
  readonly seasons: number
  readonly sum: Sum
  readonly goal: string
  /** How many seasons of it are written yet, and how much of what it comes to. */
  readonly grown: number
  readonly why: number
  readonly right: boolean
  /** What to look at next, after a miss: in the rule that the patch follows. */
  readonly look: readonly Which[]
}
/** Lines under each other with as much room between them as there is: where the middle of each letter is. */
function stack<K extends string>(
  p: Rect,
  pad: number,
  lines: Readonly<Record<K, readonly [up: number, down: number] | null>>,
): Record<K, number> {
  const all = Object.entries(lines) as [K, readonly [number, number] | null][]
  const there = all.filter(([, it]) => it !== null)
  const high = there.reduce((sum, [, it]) => sum + (it ? it[0] + it[1] : 0), 0)
  const gap = Math.min(20, (p.h - 2 * pad - high) / Math.max(1, there.length - 1))
  let y = p.y + (p.h - high - gap * (there.length - 1)) / 2
  const at = {} as Record<K, number>
  for (const [name, it] of all) {
    at[name] = it ? y + it[0] : y
    if (it) y += it[0] + it[1] + gap
  }
  return at
}
/** SB-10: the rule, and what the player's own numbers come to, a season at a time. */
export function written({ paper: p }: Plan, it: Written): string {
  const pad = p.w < 250 ? 9 : 16
  const [x, w] = [p.x + pad, p.w - 2 * pad]
  const steps: Script[] = [
    [chipOf(it.sum.start, 'much')],
    ...it.sum.each.map((v): Script => [` ${it.sum.sign} `, chipOf(v, 'every')]),
  ]
  const whole = steps.flat()
  const same = it.sum.total === it.goal
  const missed = !it.right && !same
  // SB-06: the goal in its frame, and under it what the patch follows, both from the same left edge.
  const { rule, turned, label, mine } = it
  const frames = (gives: boolean) => ({
    goal: framed({ rule, turned, stand: 'open', gives }),
    got: framed({ rule, turned, stand: 'got', gives }),
    own: mine && framed({ ...mine, stand: 'mine', look: it.look, beside: SIGN.mine, gives }),
  })
  let its = frames(true)
  // Both say what they give, or neither, so that they can be compared.
  if ([its.goal, its.own].some((one) => one && one.size(13).w > w)) its = frames(false)
  const { goal, got, own } = its
  const { line: plain } = ruleScript(rule, turned)
  const ruled = (s: number): readonly Size[] =>
    label ? [scriptSize(plain, s)] : [goal, ...(own ? [own] : [])].map((one) => one.size(s))
  // Everything under each other, or in a low paper what it comes to beside the sum.
  const tall = p.tall
  const row = tall ? Math.min(24, p.h * 0.1) : Math.min(24, p.h * (own ? 0.13 : 0.15))
  const signW = row * 1.4
  // Whichever is longer: what it should come to, or what the player's own does.
  const endW = signW + Math.max(chipWide(it.goal, row), chipWide(it.sum.total, row)) + 6
  const big = tall ? row * 1.06 : row
  const [need] = evenRows(needs(it.goal, GOAL), w, 15)
  const needW = missed && need ? need.w + 14 : 0
  // What is needed is beside it too, where that leaves the sum its size.
  const inline = !tall && scriptSize(whole, Math.max(13, row * 0.85)).w + endW + needW <= w
  const sums = fitScript([whole], { w: tall ? w : w - endW - (inline ? needW : 0) }, row, 13)
  const lines = (s: number) => {
    const [first, second] = ruled(s)
    const over = Math.max(first?.up ?? 0, s * 0.67)
    const roomy = label && tall && p.h > 190
    return {
      head: roomy ? ([6, 6] as const) : null,
      rule: [over, Math.max(first?.down ?? 0, s * 0.67)] as const,
      mine: second ? ([second.up, second.down] as const) : null,
      line: tall && (!missed || p.h > 250) ? ([1, 1] as const) : null,
      after: tall && !(own && p.h < 260) ? ([6, 6] as const) : null,
      sum: [sums * 0.67, sums * 0.67] as const,
      end: tall ? ([big * 0.67, big * 0.67] as const) : null,
      need: missed && !inline ? ([10, 10] as const) : null,
    }
  }
  const edge = p.h > 190 ? 14 : own ? 5 : 8
  const most =
    label || !own
      ? tall
        ? Math.min(38, p.h * (missed ? 0.135 : 0.15))
        : Math.min(28, p.h * 0.2)
      : Math.min(24, p.h * 0.125)
  let size = most
  const tight = (): boolean => {
    const all = Object.values(lines(size)).filter((v) => v !== null)
    const high = all.reduce((sum, [a, b]) => sum + a + b, 0) + 4 * (all.length - 1)
    return ruled(size).some((r) => r.w > w) || high > p.h - 2 * edge
  }
  while (size > 13 && tight()) size = Math.max(13, size - 0.5)
  const set = lines(size)
  const at = stack(p, edge, set)
  let out = ''
  const middleX = (wide: number): number => x + (w - wide) / 2
  const rx = middleX(Math.max(...ruled(size).map((r) => r.w)))
  if (set.head) out += text(p.x + p.w / 2, at.head, 15.5, SIGN.label, { fill: SOFT })
  if (label) out += script(plain, rx, at.rule, size)
  else {
    // It turns solid gold when the patch has followed it.
    const k = it.right ? it.why : 0
    out += see(1 - k, goal.draw(rx, at.rule, size)) + see(k, got.draw(rx, at.rule, size))
    if (own) out += see(it.why, own.draw(rx, at.mine, size))
  }
  if (set.line) out += path(`M${f(x)} ${f(at.line)}H${f(x + w)}`, { ink: '#d9cbb4', w: 2 })
  if (set.after)
    out += text(p.x + p.w / 2, at.after, 15.5, SIGN.after(it.seasons), { fill: MEANS.times })
  const sumW = scriptSize(whole, sums).w
  let sx = middleX(tall ? sumW : sumW + endW + (inline ? needW : 0))
  const y = at.sum
  steps.forEach((part, k) => {
    out += see(Math.max(0, Math.min(1, (it.grown - k - 0.5) * 3)), script(part, sx, y, sums))
    sx += scriptSize(part, sums).w
  })
  const total = signW + chipWide(it.sum.total, big)
  const ex = tall ? p.x + p.w / 2 - total / 2 - 8 : sx
  out += see(
    it.why,
    outcome({
      x: ex,
      y: tall ? at.end : y,
      right: x + w + 4,
      size: big,
      small: 15,
      sign: { room: signW, size: big * 1.5 },
      need: it.goal,
      got: it.right ? 1 : 0,
      comes: it.right ? null : { text: it.sum.total, about: it.sum.equals === '≈', seen: 1 },
      not: false,
      says: tall ? [SIGN.plants] : [],
      look: same ? { ...GOAL, miss: INK } : GOAL,
    }),
  )
  if (missed && need) {
    const [nx, ny] = inline ? [sx + total + 14, y] : [middleX(need.w), at.need]
    out += see(it.why, rowAt(need, nx, ny, 15, { ink: SOFT, edge: INK }))
  }
  return out
}

// ── the label ──
export interface Label {
  readonly size: number
  /** The line of it: the left edge and the middle. */
  readonly x: number
  readonly y: number
  readonly numbers: Readonly<Record<Which, Rect>>
  readonly less: Rect
  readonly more: Rect
  readonly hint: { readonly x: number; readonly y: number; readonly w: number }
  /** Where its name goes, with room for that. */
  readonly title: { readonly x: number; readonly y: number } | null
}
const PLATE = 1.5
/** SB-25: the rule in big numbers that can be pressed, and under it, or beside it, two arrows. */
export function labelOf({ paper: p }: Plan, round: Fix): Label {
  const { form } = partsOf(round.label)
  const pad = p.w < 250 ? 8 : 12
  const w = p.w - 2 * pad
  const plate = (s: number): number => Math.max(38, s * PLATE)
  const lineW = (s: number): number => 2 * plate(s) + tailW(s, form) + wide(' + ', s)
  const highOf = (s: number): number => plate(s) + (form === 'power' ? s * 0.35 : 0)
  const fit = (room: number, most: number, high = Infinity): number => {
    let s = most
    while (s > 15 && (lineW(s) > room || highOf(s) > high)) s -= 0.5
    return s
  }
  // Arrows beside it, where the paper is wide and low and the rule is still big enough.
  const arrows = 2 * 56 + 8
  const flat = !p.tall && fit(w - arrows - 14, 32) >= 18
  if (flat) {
    const size = fit(w - arrows - 14, 36)
    const all = lineW(size)
    const x = p.x + pad + (w - arrows - 14 - all) / 2 + 2
    const y = p.y + p.h / 2 + (form === 'power' ? size * 0.2 : 0) + (p.h > 130 ? 6 : 0)
    const at = {
      x: p.x + p.w - pad - arrows,
      y: p.y + (p.h - 60) / 2 + (p.h > 130 ? 8 : 0),
      w: arrows,
      h: 58,
    }
    const [less = at, more = at] = cut(at, 2, 1, 8)
    return {
      ...{ size, x, y, less, more },
      title: p.h > 130 ? { x: p.x + p.w / 2, y: p.y + 15 } : null,
      numbers: numbersAt(x, y, size, plate(size)),
      hint: { x: at.x + at.w / 2, y: at.y - 13, w: arrows },
    }
  }
  // SB-25: "Tap a number" has its room before the label's name has.
  const named = p.h > 178
  const arrowH = Math.min(62, Math.max(48, p.h * 0.26))
  const low = {
    x: p.x + pad + w * 0.06,
    y: p.y + p.h - arrowH - (named ? 12 : 4),
    w: w * 0.88,
    h: arrowH,
  }
  const [less = low, more = low] = cut(low, 2, 1, 10)
  const top = p.y + (named ? 30 : 3)
  const room = low.y - 20 - top
  const size = fit(w, 36, room)
  const all = lineW(size)
  const y = top + (room + highOf(size) - plate(size)) / 2
  const x = p.x + (p.w - all) / 2
  return {
    ...{ size, x, y, less, more },
    title: named ? { x: p.x + p.w / 2, y: p.y + 18 } : null,
    numbers: numbersAt(x, y, size, plate(size)),
    hint: { x: p.x + p.w / 2, y: low.y - 11, w },
  }
}
/** Between a number and its exponent: the ring round the number, where that is the one tapped, has its room. */
const clear = (s: number): number => Math.max(5, s * 0.16)
const tailW = (s: number, form: 'power' | 'line'): number =>
  scriptSize(tail(form), s).w + (form === 'power' ? clear(s) : 0)
const tail = (form: 'power' | 'line'): Script => {
  const seasons = chipOf(SIGN.seasons, 'times')
  return form === 'power' ? [{ up: [seasons] }] : [' × ', seasons]
}
function numbersAt(x: number, y: number, s: number, w: number): Label['numbers'] {
  const at = (nx: number): Rect => ({ x: nx, y: y - w / 2, w, h: w })
  return { start: at(x), by: at(x + w + wide(' + ', s)) }
}
/** What each number's finger room is: 48 across at least, and never into the other's. */
export const grab = (r: Rect): Rect => {
  const [dx, dy] = [Math.max(0, 50 - r.w) / 2, Math.max(0, 50 - r.h) / 2]
  return { x: r.x - dx, y: r.y - dy, w: r.w + 2 * dx, h: r.h + 2 * dy }
}
export function label(
  l: Label,
  round: Fix,
  work: FixWork,
  pop: number,
  held: Which | null,
): string {
  const { form, sign } = partsOf(round.label)
  const printed = { start: round.label.start, by: repeats(round.label) }
  const s = l.size
  let out = ''
  if (l.title) out += text(l.title.x, l.title.y, 15.5, SIGN.label, { fill: SOFT })
  for (const which of ['start', 'by'] as const) {
    const r = l.numbers[which]
    const { x, y } = middle(r)
    const on = work.picked === which
    const new1 = isChanged(round, work, which)
    const k = (on || !work.picked ? 1 + 0.12 * pop : 1) * (held === which ? 1.12 : 1)
    const face =
      box(-r.w / 2 + 1.5, -r.h / 2 + 3, r.w, r.h, 10, { fill: 'rgba(40,25,50,.2)' }) +
      box(-r.w / 2, -r.h / 2, r.w, r.h, 10, {
        fill: on ? '#ffeec4' : '#fff',
        ink: on ? GOLD : '#8b7a90',
        w: on ? 4.4 : 2.2,
        more: on ? '' : 'stroke-dasharray="5 5"',
      }) +
      (on ? box(-r.w / 2 - 2.5, -r.h / 2 - 2.5, r.w + 5, r.h + 5, 12, { ink: INK, w: 1.6 }) : '') +
      text(0, 0, s * 1.12, String(work[which]), { fill: INK })
    out += put(x, y, k, face)
    // What was printed there, crossed out.
    if (new1) {
      const [ox, oy] = [r.x + 3, r.y - 9]
      out +=
        dot(ox, oy, 13, { fill: '#f4ead6', ink: '#8b7a90', w: 1.6 }) +
        text(ox, oy, 17, String(printed[which]), { fill: '#8b7a90' }) +
        path(`M${f(ox - 9)} ${f(oy + 7)}l18 -14`, { ink: '#c0392b', w: 2.2 })
    }
  }
  const first = l.numbers.start
  out += text(first.x + first.w + wide(' + ', s) / 2, l.y, s, sign)
  const { by } = l.numbers
  out += script(
    tail(form),
    by.x + by.w + (form === 'power' ? clear(s) : 0),
    l.y - (form === 'power' ? s * 0.12 : 0),
    s,
  )
  out += turner(l.less, -1, canTurn(work, -1)) + turner(l.more, 1, canTurn(work, 1))
  if (work.picked) {
    // From the number to the arrows that change it.
    const r = l.numbers[work.picked]
    if (l.less.y > r.y + r.h) {
      const [x, y] = [r.x + r.w / 2, r.y + r.h + 5]
      if (l.less.y - y > 9)
        out += path(`M${f(x - 6)} ${f(y)}h12l-6 7z`, { fill: GOLD, ink: INK, w: 1.6 })
    }
  } else {
    const size = fitted([SIGN.tap], 15, 14, l.hint.w)
    out += text(l.hint.x, l.hint.y, size, SIGN.tap, { fill: SOFT })
  }
  return out
}
function turner(r: Rect, by: 1 | -1, on: boolean): string {
  const { x, y } = middle(r)
  const k = Math.min(1.2, r.h / 48)
  return see(
    on ? 1 : 0.4,
    box(r.x, r.y + 4, r.w, r.h - 2, 12, { fill: '#2b4458' }) +
      box(r.x, r.y, r.w, r.h - 3, 12, { fill: '#4f7388', ink: '#2b4558', w: 2.2 }) +
      put(
        x,
        y - 1,
        k,
        path(by > 0 ? 'M-12 7L0 -7L12 7z' : 'M-12 -7L0 7L12 -7z', {
          fill: '#fff',
          ink: '#fff',
          w: 4,
        }),
      ),
  )
}
