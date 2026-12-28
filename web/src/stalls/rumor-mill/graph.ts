// The Rumor Mill's graph (specs/stalls/w09-rumor-mill.md §3, RM-11, RM-24): both ways day by day, each event on its day on the line
// it was sent by, and what a miss could have had. Where everything goes is settled once, for the end of it, so that nothing moves
// over while the days go by.
import { card as panel, chipOf } from '../shop/hollow.ts'
import { chip, chipWide } from '../shop/board.ts'
import type { Rect } from '../shop/kind.ts'
import { dot, f, path, see, text, wide } from '../shop/pen.ts'
import { GOLD, INK, PAPER } from '../shop/world-09.ts'
import { comma } from '../shop/tens.ts'
import { colorOf } from './draw.ts'
import {
  better,
  curve,
  daysAround,
  graphOf,
  isRight,
  reached,
  rowsOf,
  type Graph,
} from './reach.ts'
import type { Job } from './rounds.ts'
import { SIGN } from './words.ts'
import type { Card, Work } from './work.ts'

const BOARD = '#2c5061'
const EDGE = '#1f3b48'
const PALE = '#cfd9d6'
type P = readonly [x: number, y: number]
type Spot = readonly [x: number, y: number, w: number, h: number]
interface Word {
  readonly x: number
  readonly y: number
  readonly words: string
  readonly size: number
  readonly fill: string
}
/** A day that something happened on. */
interface Mark {
  readonly day: number
  /** The way it was sent, and the way that reaches more. For a picked day (RM-24) both are the one that is ahead. */
  readonly card: Card
  readonly best: Card
  /** The day that was picked, or an event's: the day before it is smaller. */
  readonly main: boolean
}
export interface Chart {
  readonly box: Rect
  readonly graph: Graph
  readonly job: Job
  readonly right: boolean
  readonly left: number
  readonly end: number
  readonly base: number
  readonly top: number
  readonly size: number
  readonly marks: readonly Mark[]
  readonly chips: readonly {
    readonly x: number
    readonly y: number
    readonly words: string
    readonly size: number
  }[]
  /** "day", before the chips where they have only their numbers. */
  readonly axis: Word | null
  readonly names: readonly Word[]
  readonly over: Word | null
  /** At a miss, how many each way reached: `at` counts the marks. */
  readonly numbers: readonly (Word & { readonly at: number })[]
  /** Where the lines cross. */
  readonly crossing: { readonly day: number; readonly x: number; readonly y: number } | null
  x(day: number): number
  y(people: number): number
}
const clash = (a: Spot, b: Spot): boolean =>
  a[0] < b[0] + b[2] && b[0] < a[0] + a[2] && a[1] < b[1] + b[3] && b[1] < a[1] + a[3]
const spotOf = ({ x, y, words, size }: Word): Spot => {
  const w = wide(words, size)
  return [x - w / 2 - 2, y - size * 0.5, w + 4, size]
}

export function chartOf(r: Rect, job: Job, work: Work): Chart {
  const graph = graphOf(job, work)
  const size = r.w < 420 ? 13 : 14.5
  const right = isRight(job, work)
  const marks: Mark[] =
    job.kind === 'send'
      ? rowsOf(job, work).map(({ day, card }) => ({
          day,
          card,
          best: better(job, day),
          main: true,
        }))
      : daysAround(work.kind === 'day' ? (work.day ?? 1) : 1).map((day, i, all) => ({
          day,
          card: better(job, day),
          best: better(job, day),
          main: i === all.length - 1,
        }))
  const left = r.x + Math.max(...graph.marks.map((m) => wide(m.text, size))) + 18
  const end = r.x + r.w - (r.w < 420 ? 22 : 34)
  const x = (day: number): number =>
    left + ((end - left) * (day - graph.from)) / (graph.to - graph.from)

  // The days under it: "day 3" where all of them fit, or their numbers, in two rows where they are close together.
  const days = marks.map((m) => m.day)
  const under = (day: number, t: string): number =>
    Math.min(x(day), r.x + r.w - 7 - chipWide(t, size) / 2)
  const rowsFor = (words: readonly string[]): number[] => {
    const ends = [-Infinity, -Infinity]
    return words.map((t, i) => {
      const w = chipWide(t, size)
      const from = under(days[i] ?? 0, t) - w / 2
      const row = ends.findIndex((e) => from >= e + 3)
      ends[Math.max(0, row)] = from + w
      return row < 0 ? 9 : row
    })
  }
  const long = days.map(SIGN.day)
  const roomy = rowsFor(long).every((q) => q === 0)
  const words = roomy ? long : days.map(String)
  const rows = rowsFor(words)
  const deep = Math.max(...rows) > 0 ? 2 : 1
  const base = r.y + r.h - 12 - deep * size * 1.55
  const top = r.y + Math.max(24, size * 1.9)
  const y = (people: number): number => base - ((base - top) * people) / graph.top
  const chips = words.map((t, i) => ({
    x: under(days[i] ?? 0, t),
    y: base + 8 + size * (0.68 + (rows[i] ?? 0) * 1.5),
    words: t,
    size,
  }))
  const axis: Word | null = roomy
    ? null
    : {
        x: r.x + 12 + wide(SIGN.axis, size) / 2,
        y: base + 8 + size * 0.68,
        words: SIGN.axis,
        size,
        fill: PALE,
      }

  // What no word may lie on: the lines, the dots, and the words that are there already.
  const taken: Spot[] = []
  const dashes: Spot[] = []
  const line = (card: Card): P[] => {
    const out: P[] = []
    for (let d: number = graph.from; d <= graph.drawn + 1e-9; d += 0.1) {
      const at = y(curve(job.ways[card], d))
      if (at >= r.y - 30) out.push([x(d), at])
    }
    return out
  }
  const lines = [line(0), line(1)] as const
  // Between two points that are far apart, all the way.
  for (const l of lines)
    l.forEach(([ax, ay], i) => {
      const [bx, by] = l[i + 1] ?? [ax, ay]
      const n = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay) / 6))
      for (let k = 0; k < n; k++)
        taken.push([ax + ((bx - ax) * k) / n - 4, ay + ((by - ay) * k) / n - 4, 8, 8])
    })
  const yOf = (card: Card, day: number): number => Math.max(top, y(reached(job.ways[card], day)))
  for (const m of marks) {
    const [a, b] = [yOf(0, m.day), yOf(1, m.day)]
    // What a miss could have had is drawn from the one to the other; under that there are only dashes.
    if (m.card !== m.best) taken.push([x(m.day) - 7, Math.min(a, b), 14, Math.abs(a - b)])
    dashes.push([x(m.day) - 1, Math.min(a, b), 2, base - Math.min(a, b)])
    for (const c of [0, 1] as const) taken.push([x(m.day) - 9, yOf(c, m.day) - 9, 18, 18])
  }
  const people = wide(SIGN.people, size)
  taken.push([left + 4, r.y + 4, people + 12, top - r.y - 4 + size * 0.2])
  const fits = (w: Word): boolean => {
    const s = spotOf(w)
    return (
      s[0] >= left + 4 &&
      s[0] + s[2] <= r.x + r.w - 6 &&
      s[1] >= r.y + 5 &&
      s[1] + s[3] <= base - 3 &&
      !taken.some((t) => clash(s, t))
    )
  }
  const put = (all: readonly Word[]): Word | null => {
    // Beside the dashes where that can be, and else over them.
    const free = all.filter(fits)
    const found = free.find((w) => !dashes.some((d) => clash(spotOf(w), d))) ?? free[0] ?? null
    if (found) taken.push(spotOf(found))
    return found
  }

  // How far the post went, at the top of its last day.
  let over: Word | null = null
  const steep: Card = job.ways[0].kind === 'multiplies' ? 0 : 1
  if (graph.over) {
    const long1 = SIGN.over(graph.over.text, graph.over.day)
    const at = x(graph.over.day)
    const all: Word[] = [long1, graph.over.text].flatMap((t) => {
      const w = wide(t, size)
      const one = (wx: number, wy: number): Word => ({
        x: wx,
        y: wy,
        words: t,
        size,
        fill: colorOf(job, steep),
      })
      return [
        one(Math.min(at, r.x + r.w - 9 - w / 2), r.y + 6 + size * 0.5),
        one(at - 13 - w / 2, top),
        one(at - 13 - w / 2, top + size * 1.2),
        one(at + 13 + w / 2, top),
      ]
    })
    over = put(all)
  }
  // Each line's name, beside it where there is room, from its later end on.
  const named = size + 2.5
  const names = ([0, 1] as const).flatMap((card): Word[] => {
    const t = SIGN.line(job, card)
    const w = wide(t, named)
    const l = lines[card]
    const spots: Word[] = []
    for (const k of [0.62, 0.7, 0.5, 0.8, 0.4, 0.9, 0.3, 0.97, 0.2]) {
      const p = l[Math.round((l.length - 1) * k)]
      if (!p) continue
      const add = (dx: number, dy: number): void => {
        spots.push({ x: p[0] + dx, y: p[1] + dy, words: t, size: named, fill: colorOf(job, card) })
      }
      add(-w / 2 - 12, -4)
      add(-w * 0.3, -named * 1.1)
      add(w / 2 + 12, 6)
      add(w * 0.3, named * 1.1)
      add(0, -named * 1.7)
      add(0, named * 1.7)
    }
    const found = put(spots)
    return found ? [found] : []
  })
  // A miss has both its numbers, wherever they can be read.
  const numbers = marks.flatMap((m, at): (Word & { at: number })[] => {
    if (job.kind === 'send' ? m.card === m.best : false) return []
    return ([0, 1] as const).flatMap((card) => {
      const v = reached(job.ways[card], m.day)
      if (over && card === steep && m.day === graph.over?.day) return []
      const t = comma(v)
      const w = wide(t, size)
      const [px, py] = [x(m.day), yOf(card, m.day)]
      const up = card === m.best ? -1 : 1
      const one = (dx: number, dy: number): Word => ({
        x: px + dx,
        y: py + dy,
        words: t,
        size,
        fill: '#fff',
      })
      const far = 12 + w / 2
      // The higher number over its dot or before it, and the lower one under it or after it, as the lines leave room.
      const near = [
        one(0, up * (size * 0.5 + 11)),
        one(up * far, 0),
        one(up * far, up * size * 0.7),
        one(up * far, up * size * 1.3),
      ]
      const found = put(
        job.kind === 'day'
          ? near
          : [
              one(0, up * (size * 0.5 + 11)),
              one(-far, 0),
              one(far, 0),
              one(-far, up * size * 0.7),
              one(far, up * size * 0.7),
              one(0, -up * (size * 0.5 + 11)),
              one(-far, -up * size * 0.9),
              one(far, -up * size * 0.9),
              ...[1.3, 1.8].flatMap((k) => [
                one(-far, up * size * k),
                one(far, up * size * k),
                one(-far, -up * size * k),
                one(far, -up * size * k),
              ]),
            ],
      )
      return found ? [{ ...found, at }] : []
    })
  })
  let crossing: Chart['crossing'] = null
  if (right) {
    let [a, b] = [job.ahead - 1, job.ahead]
    const gap = (d: number): number => curve(job.ways[steep], d) - curve(job.ways[steep ? 0 : 1], d)
    for (let i = 0; i < 30; i++) {
      const m = (a + b) / 2
      if (gap(m) > 0) b = m
      else a = m
    }
    crossing = { day: a, x: x(a), y: y(curve(job.ways[steep], a)) }
  }
  return {
    box: r,
    graph,
    job,
    right,
    left,
    end,
    base,
    top,
    size,
    marks,
    chips,
    axis,
    names,
    over,
    numbers,
    crossing,
    x,
    y,
  }
}

const word = (w: Word): string => text(w.x, w.y, w.size, w.words, { fill: w.fill, halo: BOARD })
const arrow = (x: number, y: number, fill: string): string =>
  path(`M${f(x)} ${f(y - 11)}l9 12h-5v9h-8v-9h-5z`, { fill, ink: PAPER, w: 2.2 })

/** `day`: how far along the lines are. `lit`: how far each mark is. `why`: from 0 to 1, what it comes to. */
export function chart(c: Chart, day: number, lit: readonly number[], why: number): string {
  const { box: r, graph, job, left, end, base, top, size, x, y } = c
  let s = panel(r, { fill: BOARD })
  const thin = (inner: string): string => `<g font-weight="500">${inner}</g>`
  let axis = ''
  for (const m of graph.marks) {
    s += path(`M${f(left)} ${f(y(m.at))}H${f(end)}`, { ink: 'rgba(220,235,235,.18)', w: 1.4 })
    axis += text(left - 8, y(m.at), size, m.text, { fill: PALE, at: 'end' })
  }
  axis += text(left + 9, r.y + 6 + size * 0.5, size, SIGN.people, { fill: PALE, at: 'start' })
  if (c.axis) axis += word(c.axis)
  s += thin(axis)
  let ticks = ''
  for (let d = graph.from + 1; d <= graph.to; d++) ticks += `M${f(x(d))} ${f(base)}v5`
  s += path(ticks, { ink: 'rgba(239,230,212,.6)', w: 1.6 })
  s += path(`M${f(left)} ${f(r.y + 10)}V${f(base)}H${f(end)}`, { ink: '#efe6d4', w: 2.4 })
  // Each event's day, from the bottom up to the higher of its two dots.
  c.marks.forEach((m, i) => {
    const high = Math.min(
      ...([0, 1] as const).map((w) => Math.max(top, y(reached(job.ways[w], m.day)))),
    )
    s += see(
      0.25 + 0.75 * (lit[i] ?? 0),
      path(`M${f(x(m.day))} ${f(base)}V${f(high)}`, {
        ink: 'rgba(255,255,255,.38)',
        w: 1.7,
        more: 'stroke-dasharray="4 6"',
      }),
    )
  })
  const steep: Card = job.ways[0].kind === 'multiplies' ? 0 : 1
  const order: readonly Card[] = [steep, steep ? 0 : 1]
  /** The higher of the two, or one of them, as far as the board goes. */
  const course = (of: Card | 'higher', to: number): string => {
    const points: string[] = []
    const n = Math.max(1, Math.ceil((to - graph.from) * 24))
    for (let i = 0; i <= n; i++) {
      const d = graph.from + ((to - graph.from) * i) / n
      const [a, b] = [curve(job.ways[0], d), curve(job.ways[1], d)]
      const v = y(of === 'higher' ? Math.max(a, b) : of ? b : a)
      points.push(`${f(x(d))} ${f(Math.max(v, r.y - 40))}`)
      if (v < r.y - 6) break
    }
    return points.length > 1 ? `M${points.join('L')}` : ''
  }
  const upto = Math.min(day, graph.drawn)
  let lines = ''
  // Why: the higher line, all along.
  if (c.crossing && why > 0)
    lines += see(why, path(course('higher', graph.drawn), { ink: 'rgba(255,240,190,.42)', w: 17 }))
  for (const card of order) {
    const d = upto > graph.from ? course(card, upto) : ''
    if (d) lines += path(d, { ink: EDGE, w: 8 }) + path(d, { ink: colorOf(job, card), w: 4.6 })
  }
  // Out of the top it goes on behind the edge.
  s +=
    `<clipPath id="board"><rect x="${f(r.x + 1.4)}" y="${f(r.y + 1.4)}" width="${f(r.w - 2.8)}" height="${f(r.h - 2.8)}" rx="11"/></clipPath>` +
    `<g clip-path="url(#board)">${lines}</g>`
  const { crossing } = c
  if (
    crossing &&
    why > 0 &&
    // It would lie on a dot that is close to it.
    c.marks.every((m) => Math.abs(x(m.day) - crossing.x) > 11)
  ) {
    s += see(why, dot(crossing.x, crossing.y, 13 + 8 * (1 - why), { ink: PAPER, w: 3 }))
  }
  // The dots: full on the line it was sent by, and only a ring on the other.
  c.marks.forEach((m, i) => {
    const k = lit[i] ?? 0
    if (k <= 0) return
    const px = x(m.day)
    const yes = m.card === m.best
    const at = (card: Card): readonly [number, boolean] => {
      const v = y(reached(job.ways[card], m.day))
      return v < top - 1 ? [top, true] : [v, false]
    }
    const other: Card = m.card ? 0 : 1
    const [my, off] = at(m.card)
    const [oy, gone1] = at(other)
    const pop = 1 + 0.7 * Math.sin(Math.min(1, k) * Math.PI)
    // By how much it missed, from what it reached up to what it could have.
    if (job.kind === 'send' && !yes && why > 0) {
      const [from, to] = [my - 10, oy + 11]
      const tip = from + (to - from) * why
      if (from - to > 6)
        s +=
          path(
            `M${f(px)} ${f(from)}V${f(tip)}M${f(px - 6)} ${f(tip + 7)}L${f(px)} ${f(tip)}L${f(px + 6)} ${f(tip + 7)}`,
            { ink: EDGE, w: 7.5 },
          ) +
          path(
            `M${f(px)} ${f(from)}V${f(tip)}M${f(px - 6)} ${f(tip + 7)}L${f(px)} ${f(tip)}L${f(px + 6)} ${f(tip + 7)}`,
            { ink: GOLD, w: 3.6 },
          )
    }
    s += see(
      k,
      gone1
        ? arrow(px, oy, BOARD)
        : dot(px, oy, 5.2, { fill: BOARD, ink: colorOf(job, other), w: 2.6 }),
    )
    const r1 = (m.main ? 8 : 6) * pop
    s += off
      ? arrow(px, my, colorOf(job, m.card))
      : dot(px, my, r1, { fill: colorOf(job, m.card), ink: PAPER, w: 2.6 })
  })
  c.chips.forEach((q, i) => {
    s += see(
      0.55 + 0.45 * (lit[i] ?? 0),
      chip(q.x - chipWide(q.words, q.size) / 2, q.y, q.size, chipOf(q.words, 'times'), INK),
    )
  })
  if (day > graph.from)
    s += c.names.map((w) => see(Math.min(1, (day - graph.from) / 2), word(w))).join('')
  if (c.over && upto >= graph.drawn - 1e-6) s += word(c.over)
  s += c.numbers
    .map((w) => see(Math.min(lit[w.at] ?? 0, job.kind === 'day' ? 1 : why), word(w)))
    .join('')
  return s
}
