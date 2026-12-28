// The things in the Rumor Mill (specs/stalls/w09-rumor-mill.md RM-01, RM-02, RM-10, RM-22, RM-24), as SVG text: the two cards with
// their rules, a ticket at any size, the tray, the slider with the calendar, and the list of how many each event reached.
import { chip, CHIP, chipWide } from '../shop/board.ts'
import type { Rect } from '../shop/kind.ts'
import { card as panel, chipOf, MEANS, tick } from '../shop/hollow.ts'
import { box, dot, f, fitted, path, put, see, text, wide, type Line } from '../shop/pen.ts'
import { fitScript, script, scriptSize, type Script } from '../shop/script.ts'
import { GOLD, INK, PAPER } from '../shop/world-09.ts'
import { CROWD, hang, HUGE, icon, PHONE, PRESS, paperOf } from './icons.ts'
import type { CardPlan, Plan, Slider } from './plan.ts'
import { comparedOn, daysAround, rowsOf, type Compared, type Row, type Way } from './reach.ts'
import { EVENTS, type DayJob, type Job, type SendJob, type TownEvent } from './rounds.ts'
import { rowsOfRule, type RuleHow } from './rule.ts'
import { SIGN, tableOf, unnamed } from './words.ts'
import type { Card, Work } from './work.ts'

export const SOFT = '#5f4e6d'
const CARD = '#f3ecf4'
const TRAY = '#8a6a86'
const DASH = '#a493b0'
/**
 * RM-12: the two lines of the graph, and what stands for them elsewhere: flyers (or Way A), and the post (or Way B). White chalk in
 * dashes with square marks, and green chalk with round ones, so that no color has to be seen; and neither is one of HS-02's.
 */
export interface Chalk {
  readonly ink: string
  /** The same on paper. */
  readonly dark: string
  readonly dash: string | null
}
export const CHALK: Readonly<Record<Way['kind'], Chalk>> = {
  adds: { ink: '#f6ecd9', dark: '#5f5a5c', dash: '15 9' },
  multiplies: { ink: '#b4e06c', dark: '#55861f', dash: null },
}
export const chalkOf = (job: Job, card: Card): Chalk =>
  CHALK[unnamed(job) ? (card ? 'multiplies' : 'adds') : job.ways[card].kind]
export const colorOf = (job: Job, card: Card): string => chalkOf(job, card).ink
/** A point of one of them: square or round, as its line is dashed or not. */
export const markOf = (c: Chalk, x: number, y: number, r: number, l: Line): string =>
  c.dash ? box(x - r * 0.9, y - r * 0.9, r * 1.8, r * 1.8, r * 0.3, l) : dot(x, y, r, l)

const light = (inner: string): string => `<g font-weight="500">${inner}</g>`
export const inside = ({ x, y, w, h }: Rect, by: number): Rect => ({
  x: x + by,
  y: y + by,
  w: w - 2 * by,
  h: h - 2 * by,
})

// ── a ticket ──
/** The longest name of an event, in its smallest letters. */
const LONGEST = (): number => Math.max(...EVENTS.map((e) => wide(SIGN.event(e), 12)))
/** The ways to set a ticket, the roomiest first: they are tried until one fits. */
export function ticket(
  { what, day }: TownEvent,
  { x, y, w, h }: Rect,
  k = 1,
  turn = 0,
  lifted = false,
  reads = false,
): string {
  const name = SIGN.event(what)
  const [cx, cy] = [w / 2, h / 2]
  const r = Math.min(9, h * 0.12)
  let s =
    box((lifted ? 7 : 3) - cx, (lifted ? 11 : 4) - cy, w, h, r, {
      fill: `rgba(40,25,50,${lifted ? '.34' : '.26'})`,
    }) + box(-cx, -cy, w, h, r, { fill: paperOf(what), ink: INK, w: 2.2 })
  const days = String(day)
  if (reads && h < 50 && LONGEST() > w - 5) {
    // Beside the calculator in the smallest windows: its picture stands for its name.
    const words = SIGN.day(day)
    const [z, high] = [12.5, 12.5 * CHIP]
    const pic = Math.min(26, h - high - 5)
    s +=
      icon(what, 0, -cy + 2.5 + pic / 2, pic / 27) +
      chip(-chipWide(words, z) / 2, cy - 2.5 - high / 2, z, chipOf(words, 'times'), INK)
    return put(x + cx, y + cy, k, s, turn)
  }
  const room = w - 8
  const size = fitted([name], Math.min(w < 86 ? 13 : 17, h * 0.22), 12, room)
  const one = wide(name, size) <= w - 5
  const step = one ? 1.14 : 1
  // "on" and its day on a chip, the same as under the graph and over the table of level 3 (RM-02); or the chip alone.
  const alone: Script = [chipOf(SIGN.day(day), 'times')]
  const line: Script = [`${SIGN.on} `, ...alone]
  const rows = one ? [name] : name.split(' ')
  const head = rows.length * size * step
  const top = -cy + (h >= 60 ? h * 0.09 : one ? 4 : 2.5)
  s += rows.map((t, i) => text(0, top + size * step * (0.5 + i) + size * 0.04, size, t)).join('')
  const from = top + head
  const deep = cy - from - (one ? 3 : 2)
  const mid = from + deep / 2
  // The picture, and beside it the day, or under it; or the day by itself.
  const pic = Math.min(deep * 0.92, w * 0.32, 40)
  const least = h < 60 ? 14 : 26
  /** What is left for the picture. Two tickets of a size are set alike, whatever their days. */
  const beside = (its: Script, z: number): number =>
    Math.min(pic, w - (h < 60 ? 8 : 16) - 6 - scriptSize(its, z).w - wide('20', z) + wide(days, z))
  const most = Math.min(16, Math.max(12.5, size))
  const said = [most, 15, 14].find((z) => z <= most && beside(line, z) >= least)
  const small = said ?? most
  const its = said ? line : alone
  const [full, bare] = [scriptSize(line, small).w, scriptSize(alone, small).w]
  const next = (used: number): number => (w - used) / 2 - cx
  const more = wide('20', small) - wide(days, small)
  const long = said ? full : bare
  const own = beside(its, small)
  if (own >= least && deep >= small * CHIP) {
    const at = next(own + 6 + long)
    s += icon(what, at + own / 2, mid, own / 27) + script(its, at + own + 6, mid, small)
  } else if (deep >= small * CHIP + 24 && bare <= w - 4) {
    const high = Math.min(30, deep - small * CHIP - 4)
    s +=
      icon(what, 0, from + high / 2 + 1, high / 27) +
      script(alone, -bare / 2, cy - 4 - (small * CHIP) / 2, small)
  } else if (full + more <= room) s += script(line, -full / 2, mid, small)
  else if (bare <= w - 4) s += script(alone, -bare / 2, mid, small)
  else s += chip(-chipWide(days, small) / 2, mid, small, chipOf(days, 'times'), INK)
  return put(x + cx, y + cy, k, s, turn)
}
/** RM-43: which way it was sent, on its upper edge. */
export function tag({ x, y, w }: Rect, words: string): string {
  const size = 12.5
  const long = wide(words, size) + 12
  return (
    box(x + (w - long) / 2, y - 14, long, 16.5, 7, { fill: PAPER, ink: INK, w: 1.8 }) +
    text(x + w / 2, y - 5.6, size, words)
  )
}
/** A place for one. */
export const empty = ({ x, y, w, h }: Rect, ink: string = DASH, w1 = 2.2): string =>
  box(x + 1, y + 1, w - 2, h - 2, Math.min(9, h * 0.12), {
    ink,
    w: w1,
    more: 'stroke-dasharray="6 6"',
  })

// ── the cards ──
const GAP = 7
/** How high it is with letters of a size. */
const deepOf = (lines: readonly Script[], size: number): number =>
  lines.reduce(
    (sum, line) => {
      const it = scriptSize(line, size)
      return sum + it.up + it.down
    },
    GAP * (lines.length - 1),
  )
function sizeFor(r: Rect, way: Way, how: RuleHow): number {
  const lines = rowsOfRule(way, how)
  let size = fitScript(lines, { w: r.w - 12 }, how === 'two' ? 20 : 25, 12)
  while (size > 12 && deepOf(lines, size) > r.h - (r.h < 44 ? 3 : 9)) size -= 0.5
  return size
}
/** `most`: the letters of the two rules are about as big as each other, however long they are. */
function rule(r: Rect, way: Way, how: RuleHow, most: number): string {
  const size = Math.min(most, sizeFor(r, way, how))
  const all = rowsOfRule(way, how).map((line) => ({ line, it: scriptSize(line, size) }))
  let y = r.y + (r.h - deepOf(rowsOfRule(way, how), size)) / 2
  let s = paper(r)
  for (const { line, it } of all) {
    // What stands over the line of its letters and what hangs under it, together in the middle of the paper.
    s += script(line, r.x + (r.w - it.w) / 2, y + it.up, size)
    y += it.up + it.down + GAP
  }
  return s
}
const paper = (r: Rect): string => box(r.x, r.y, r.w, r.h, 9, { fill: PAPER, ink: INK, w: 2 })
/** The same in one row, each day's number before its people. */
function lowTable(r: Rect, all: ReturnType<typeof tableOf>): string {
  const w = r.w / all.length
  const mid = r.y + r.h / 2
  // Its people as big as they can be beside their day.
  let size = Math.min(17, r.h * 0.5)
  while (size > 13 && all.some(({ text: t }) => chipWide('3', 12) + 4 + wide(t, size) > w - 12))
    size -= 0.5
  return (
    paper(r) +
    all
      .map(({ text: t }, i) => {
        const day = String(i + 1)
        const its = chipWide(day, 12)
        const at = r.x + (i + 0.5) * w - (its + 4 + wide(t, size)) / 2
        return (
          chip(at, mid, 12, chipOf(day, 'times'), INK) +
          text(at + its + 4, mid, size, t, { at: 'start' })
        )
      })
      .join('')
  )
}
/** RM-22: the first three days, and not a word about how it goes on. */
function table(r: Rect, way: Way): string {
  const all = tableOf(way)
  const w = r.w / all.length
  if (r.h < 44) return lowTable(r, all)
  const size = fitted(
    all.map((t) => t.text),
    Math.min(26, r.h * 0.42),
    14,
    w - 10,
  )
  // "day 1", or in a narrow card its number.
  const most = Math.min(15, Math.max(12.5, r.h * 0.22))
  const small = [most, 13.5, 12.5].find((z) => z <= most && chipWide('day 3', z) <= w - 7)
  const [a, b] = [r.y + r.h * 0.29, r.y + r.h * 0.71]
  let s = paper(r)
  all.forEach(({ day, text: t }, i) => {
    const x = r.x + (i + 0.5) * w
    const [said, z] = small ? [day, small] : [String(i + 1), 13]
    if (i)
      s += path(`M${f(r.x + i * w)} ${f(r.y + 7)}V${f(r.y + r.h - 7)}`, { ink: '#d9cbdc', w: 2 })
    s += chip(x - chipWide(said, z) / 2, a, z, chipOf(said, 'times'), INK) + text(x, b, size, t)
  })
  return s
}
/** `glow`: from 0 to 1, something is held that would go here. `t`: what its picture is doing. */
export function wayCard(
  p: CardPlan,
  job: Job,
  card: Card,
  glow: number,
  t: number,
  free: number,
): string {
  const way = job.ways[card]
  const b = p.box
  let s = panel(b, { fill: CARD })
  if (glow > 0)
    s += see(
      glow,
      box(b.x, b.y, b.w, b.h, 12, { fill: '#fff6dc', ink: INK, w: 2.8 }) +
        box(b.x + 4, b.y + 4, b.w - 8, b.h - 8, 9, { ink: '#d9982a', w: 3.4 }),
    )
  s += text(p.title.x, p.title.y, p.title.size, SIGN.card(job, card), { at: 'start' })
  const { says } = p
  if (says)
    s += light(
      SIGN.says(job, card)
        .map((line, i) =>
          text(p.title.x, says.y + i * says.step, says.size, line, { fill: SOFT, at: 'start' }),
        )
        .join(''),
    )
  if (p.picture) {
    const { x, y, w, h } = p.picture
    const art = unnamed(job)
      ? CROWD
      : way.kind === 'multiplies'
        ? PHONE
        : job.level === 4 || way.by >= 1000
          ? HUGE
          : PRESS
    s += hang(art, x, y, w, h, t)
  }
  s += unnamed(job)
    ? table(p.rule, way)
    : rule(p.rule, way, p.how, sizeFor(p.rule, job.ways[card ? 0 : 1], p.how) * 1.18)
  p.slots.forEach((r, i) => {
    s += empty(r, glow > 0 && i === free ? '#b9781a' : DASH, glow > 0 && i === free ? 3 : 2.2)
  })
  return s
}
export function tray({ tray: r, head, homes }: Plan, job: Job, glow: number): string {
  if (!r.w) return ''
  let s = panel(r, { fill: TRAY })
  if (glow > 0) s += see(glow, box(r.x + 4, r.y + 4, r.w - 8, r.h - 8, 9, { ink: GOLD, w: 3 }))
  if (job.kind === 'day') return s
  if (head) {
    const inner = head.x > r.x + r.w * 0.3
    s += text(head.x, head.y, head.size, SIGN.tickets, {
      fill: PAPER,
      at: inner ? 'middle' : 'start',
    })
  }
  return s + homes.map((h) => empty(h, 'rgba(255,250,240,.34)', 2)).join('')
}

// ── level 5 (RM-24) ──
export const dayAt = (s: Slider, last: number, x: number): number =>
  1 + ((x - s.from) / (s.to - s.from)) * (last - 1)
export const xOf = (s: Slider, last: number, day: number): number =>
  s.from + ((s.to - s.from) * (day - 1)) / (last - 1)
/** The rail with its days. */
export function rail(
  s: Slider,
  job: DayJob,
  day: number | null,
  shown: number,
  dp: number,
): string {
  const { box: b } = s
  const x = (d: number): number => xOf(s, job.last, d)
  const each = x(2) - x(1)
  const size = Math.min(16, Math.max(12.5, b.h * 0.15))
  const every = each >= 21 * dp ? 1 : each >= 12 * dp ? 2 : 5
  let out = panel(b, { fill: CARD })
  out +=
    box(s.from - 13, s.rail - 7, s.to - s.from + 26, 14, 7, { fill: '#d5c8dc', ink: INK, w: 2.2 }) +
    box(s.from - 11, s.rail - 5, Math.max(0, shown - s.from) + 11, 10, 5, {
      fill: day === null ? '#d5c8dc' : MEANS.times,
    })
  for (let d = 1; d <= job.last; d++) {
    const on = d === day
    const far =
      d === 1 || d === job.last || (d % every === 0 && Math.min(d - 1, job.last - d) >= every * 0.8)
    // Under the knob it is on the pill, so the row under the rail stays as it is.
    if (day !== null || d > 3)
      out += dot(x(d), s.rail, 2.6, { fill: day !== null && d <= day ? '#fff' : '#8b7a99' })
    if (far) out += text(x(d), s.numbers, size, String(d), { fill: on ? MEANS.times : SOFT })
  }
  return out
}
export function knob(s: Slider, x: number, day: number | null, held: boolean): string {
  const r = s.knob * (held ? 1.12 : 1)
  const y = s.rail
  let out = ''
  if (day !== null) {
    const size = 18
    const it = SIGN.day(day)
    const w = chipWide(it, size)
    const at = Math.max(s.box.x + 6, Math.min(s.box.x + s.box.w - 6 - w, x - w / 2))
    out += path(`M${f(x - 6)} ${f(s.says + 8)}h12L${f(x)} ${f(s.says + 19)}z`, {
      fill: MEANS.times,
      ink: INK,
      w: 1.8,
    })
    out += chip(at, s.says, size, chipOf(it, 'times'), INK)
  }
  out +=
    dot(x + 1, y + (held ? 6 : 3.5), r, { fill: 'rgba(40,25,50,.3)' }) +
    dot(x, y, r, { fill: PAPER, ink: INK, w: 2.8 }) +
    dot(x, y, r * 0.66, { fill: MEANS.times, ink: INK, w: 1.8 }) +
    path(
      `M${f(x - r * 0.22)} ${f(y - r * 0.26)}l${f(-r * 0.24)} ${f(r * 0.26)}l${f(r * 0.24)} ${f(r * 0.26)}M${f(x + r * 0.22)} ${f(y - r * 0.26)}l${f(r * 0.24)} ${f(r * 0.26)}l${f(-r * 0.24)} ${f(r * 0.26)}`,
      { ink: '#fff', w: 2.4 },
    )
  // Until it has been moved it says that it can be.
  if (day === null)
    out += [0, 1, 2]
      .map((i) =>
        see(
          0.9 - i * 0.26,
          path(`M${f(x + r + 9 + i * 12)} ${f(y - 7)}l7 7l-7 7`, { ink: MEANS.times, w: 3.6 }),
        ),
      )
      .join('')
  return out
}
/** The page of a calendar with the day on it. */
export function calendar(r: Rect, day: number | null, flip: number): string {
  const w = Math.min(r.w * 0.8, r.h * 1.2, 220)
  const h = Math.min(r.h * 0.84, w * 0.92)
  const [x, y] = [r.x + (r.w - w) / 2, r.y + (r.h - h) / 2 + 3]
  const band = Math.max(24, h * 0.24)
  const size = fitted([SIGN.save], Math.min(20, band * 0.62), 12.5, w - 16)
  let s =
    box(x + 4, y + 7, w, h, 10, { fill: 'rgba(40,25,50,.3)' }) +
    box(x + 3, y + 4, w - 6, h, 10, { fill: '#e6dccb', ink: INK, w: 2 }) +
    box(x, y, w, h, 10, { fill: PAPER, ink: INK, w: 2.6 }) +
    path(
      `M${f(x + 1)} ${f(y + band)}V${f(y + 10)}q0 -9 9 -9H${f(x + w - 10)}q9 0 9 9V${f(y + band)}z`,
      { fill: '#c4705a' },
    ) +
    path(`M${f(x)} ${f(y + band)}h${f(w)}`, { ink: INK, w: 2.2 }) +
    text(x + w / 2, y + band / 2 + 2, size, SIGN.save, { fill: '#fff' })
  for (const dx of [0.2, 0.8])
    s += box(x + w * dx - 3, y - 6, 6, 13, 3, { fill: '#cfd6df', ink: INK, w: 1.8 })
  const mid = y + band + (h - band) / 2
  if (day === null)
    return s + text(x + w / 2, mid, (h - band) * 0.62, SIGN.none, { fill: '#a493b0' })
  const [a, b] = [Math.min(20, (h - band) * 0.24), (h - band) * 0.56]
  const k = 1 + 0.12 * Math.sin(Math.min(1, flip) * Math.PI)
  return (
    s +
    text(x + w / 2, mid - b * 0.52 - a * 0.06, Math.max(12.5, a), SIGN.axis, { fill: SOFT }) +
    put(x + w / 2, mid + a * 0.62, k, text(0, 0, b, String(day), { fill: MEANS.times }))
  )
}

// ── how many each reached (RM-10) ──
/** What says that it could have reached more: an arrow up. */
const more = (x: number, y: number, r: number): string =>
  dot(x, y, r, { fill: '#fff', ink: '#b9472f', w: 2.2 }) +
  path(
    `M${f(x)} ${f(y + r * 0.5)}V${f(y - r * 0.46)}M${f(x - r * 0.42)} ${f(y - r * 0.06)}L${f(x)} ${f(y - r * 0.5)}L${f(x + r * 0.42)} ${f(y - r * 0.06)}`,
    { ink: '#b9472f', w: r * 0.27 },
  )
/** `seen`: how much of each row is there yet, and `why`: of its mark. */
export function list(
  r: Rect,
  job: SendJob,
  work: Work,
  seen: readonly number[],
  why: number,
): string {
  const rows = rowsOf(job, work)
  // In two columns where the longest of them has room for that.
  const widest = Math.max(
    ...rows.map(
      (row) =>
        Math.max(
          wide(SIGN.event(row.what), 14) + wide(row.text, 17),
          wide(SIGN.by(job, row.card), 13) + wide(SIGN.other(job, row.card, row.otherText), 13),
        ) + 60,
    ),
  )
  const two = r.h < 190 && (r.w - 18) / 2 >= widest
  const cols = two ? 2 : 1
  const small = Math.min(15.5, Math.max(12.5, r.h * 0.075))
  const lead = small * 1.75
  const deep = 4 / cols
  // Its words go first where the rows would be low.
  const head = (r.h - lead - 28) / deep < 36 ? 0 : lead
  let s = panel(r)
  if (head)
    s += text(r.x + 14, r.y + head * 0.6 + 2, small, SIGN.reached, { fill: SOFT, at: 'start' })
  const gap = 6
  const [w, h] = [
    (r.w - 12 - gap * (cols - 1)) / cols,
    (r.h - head - 10 - gap * (4 / cols - 1)) / (4 / cols),
  ]
  rows.forEach((row, i) => {
    const [col, line] = two ? [i % 2, Math.floor(i / 2)] : [0, i]
    const at = { x: r.x + 6 + col * (w + gap), y: r.y + head + 5 + line * (h + gap), w, h }
    s += see(seen[i] ?? 0, one(at, job, row, why))
  })
  return s
}
function one(r: Rect, job: SendJob, row: Row, why: number): string {
  const { x, y, w, h } = r
  const mid = y + h / 2
  const mark = Math.min(11, h * 0.25)
  const size = Math.min(16.5, Math.max(12.5, h * 0.36))
  const small = Math.min(14.5, Math.max(12.5, h * 0.31))
  const [a, b] = [mid - h * 0.21, mid + h * 0.22]
  const missed = !row.most && why > 0
  const name = SIGN.event(row.what)
  const right = x + w - mark * 2 - 13
  const other = SIGN.other(job, row.card, row.otherText)
  const own = SIGN.by(job, row.card)
  const need = Math.max(
    wide(name, size) + 10 + wide(row.text, size + 2),
    missed ? wide(own, small) + 10 + wide(other, small) : 0,
  )
  const pic = Math.min(h * 0.8, 36, w - (x + w - right) - need - 14)
  const from = x + (pic >= 18 ? pic + 13 : 9)
  let s = box(x, y, w, h, 9, {
    fill: paperOf(row.what),
    ink: missed && why > 0.5 ? '#b9472f' : INK,
    w: missed && why > 0.5 ? 3.2 : 2,
  })
  if (pic >= 18) s += icon(row.what, x + 7 + pic / 2, mid, pic / 28)
  s += text(from, a, size, name, { at: 'start' })
  // In the lowest window of all the other way's number has its place at a miss.
  const both = from + wide(own, small) + 6 + wide(other, small) <= right
  s += see(missed && !both ? 1 - why : 1, light(text(from, b, small, own, { at: 'start' })))
  const big = Math.max(13, Math.min(21, h * 0.46))
  const k = missed ? why : 0
  s += see(
    1 - k,
    text(
      right,
      mid,
      Math.min(big, fitted([row.text], big, 13, right - from - wide(name, size) - 8)),
      row.text,
      { at: 'end' },
    ),
  )
  s += see(
    k,
    text(right, a, size + 1, row.text, { at: 'end' }) +
      text(right, b, small, other, { at: 'end', fill: '#8a2f1d' }),
  )
  return (
    s + see(why, row.most ? tick(x + w - mark - 7, mid, mark) : more(x + w - mark - 7, mid, mark))
  )
}

/** RM-24: both numbers on the day before and on the day that was picked, the higher one marked. */
export function compared(r: Rect, job: DayJob, work: Work, seen: number, why: number): string {
  const day = work.kind === 'day' ? (work.day ?? 1) : 1
  const days = daysAround(day)
  const across = r.w > r.h * 1.5 && days.length > 1
  const gap = 8
  const n = days.length
  const [w, h] = across
    ? [(r.w - 14 - gap * (n - 1)) / n, r.h - 14]
    : [r.w - 14, Math.min(120, (r.h - 14 - gap * (n - 1)) / n)]
  const down = across ? 0 : (r.h - 14 - n * h - (n - 1) * gap) / 2
  // The name over its number where there is no room for both beside each other.
  const small = Math.min(16, Math.max(12.5, h * 0.17))
  const two = days.some((d) => {
    const { flyers, post } = comparedOn(job, d)
    return [flyers, post].some(
      (t, way) => wide(SIGN.line(job, way ? 1 : 0), small) + 8 + wide(t, 13.5) > w - 42,
    )
  })
  let s = panel(r)
  days.forEach((d, i) => {
    const at = {
      x: r.x + 7 + (across ? i * (w + gap) : 0),
      y: r.y + 7 + down + (across ? 0 : i * (h + gap)),
      w,
      h,
    }
    s += see(seen, pair(at, job, comparedOn(job, d), d === day, why, two))
  })
  return s
}
function pair(r: Rect, job: Job, c: Compared, picked: boolean, why: number, two: boolean): string {
  const size = Math.min(19, Math.max(12.5, r.h * 0.17))
  const small = Math.min(16, size)
  let s =
    box(r.x, r.y, r.w, r.h, 10, {
      fill: picked ? '#e4ebf5' : '#f4eef2',
      ink: INK,
      w: picked ? 2.8 : 1.8,
    }) + chip(r.x + 9, r.y + r.h * 0.19, small, chipOf(SIGN.day(c.day), 'times'), INK)
  const both = [
    ['flyers', c.flyers, 0],
    ['post', c.post, 1],
  ] as const
  const room = r.w - 42
  both.forEach(([who, t, way], i) => {
    const y = r.y + r.h * ((two ? 0.48 : 0.51) + i * (two ? 0.34 : 0.29))
    const high = r.h * (two ? 0.33 : 0.27)
    const name = SIGN.line(job, way)
    if (c.ahead === who)
      s += see(
        why,
        box(r.x + 5, y - high / 2, r.w - 10, high, 7, { fill: '#fbe7b3', ink: '#a8741a', w: 2 }),
      )
    const up = two ? r.h * 0.07 : 0
    const its = two
      ? fitted([t], 15, 12.5, room)
      : fitted([t], size, 13, room - wide(name, small) - 8)
    s +=
      markOf(chalkOf(job, way), r.x + 18, y - up, 5.5, {
        fill: colorOf(job, way),
        ink: INK,
        w: 1.8,
      }) +
      text(r.x + 30, y - up, small, name, { at: 'start' }) +
      text(two ? r.x + 30 : r.x + r.w - 12, y + up * 1.05, its, t, { at: two ? 'start' : 'end' })
  })
  return s
}
