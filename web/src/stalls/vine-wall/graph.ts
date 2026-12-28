// What comes of a round (specs/stalls/w09-vine-wall.md §3, VW-10, VW-23, VW-24): the photos' vines at their real days with a
// string from tip to tip, the same strings over level 4's squares, and level 5's bars against the line they have to beat.
import { ease, type Point } from '../../town-games/stage.ts'
import { chipWide, chip, CHIP } from '../shop/board.ts'
import type { Rect } from '../shop/kind.ts'
import { MEANS } from '../shop/hollow.ts'
import { box, dot, f, oval, path, put, see, text, wide } from '../shop/pen.ts'
import { GOLD, INK, MISS } from '../shop/world-09.ts'
import { barsOf, stringsOf, type Stretch } from './average.ts'
import { about, NIGHT, PALE, pin, STEM, string, vine } from './draw.ts'
import { barsPlan, graphOf, squaresOf, type Bars, type Graph, type Squares } from './plan.ts'
import type { AverageRound, CurveRound, PhotoRound, RuleRound } from './rounds.ts'
import { place, under, type Put as Placed, type Want } from './tags.ts'
import { SIGN } from './words.ts'

/** How far each part of the result has got, from 0 to 1. */
export interface Show {
  /** The photos on their way to their days. */
  slide: number
  /** Each string between neighbors, or each day's bar. */
  readonly each: number[]
  /** The player's own, with its number. */
  mine: number
  /** Whether it is right. */
  met: number
  /** And why. */
  why: number
}
export const nothing = (many: number): Show => ({
  slide: 0,
  each: Array.from({ length: many }, () => 0),
  mine: 0,
  met: 0,
  why: 0,
})

/** A number on its way to its string. */
interface Tag {
  readonly words: string
  readonly size: number
  readonly put: Placed
  readonly mine: boolean
  /** Which of the strings between neighbors it is on, or null for the player's own and for the goal. */
  readonly of: number | null
  readonly goal?: true
}
export interface Strings {
  readonly spots: readonly Point[]
  readonly all: readonly Stretch[]
  readonly theirs: Stretch
  readonly tags: readonly Tag[]
  /**
   * Level 3, after a miss: from the end of the player's string to where one as steep as was asked would have ended. Not the
   * string itself, which might run right through the tip that was the answer.
   */
  readonly goal: readonly [Point, Point] | null
  readonly right: boolean
}
const mid = (a: Point, b: Point, k: number): Point => ({
  x: a.x + (b.x - a.x) * k,
  y: a.y + (b.y - a.y) * k,
})
/** Every string's number, at the biggest size at which none lies on another. */
function tagged(
  spots: readonly Point[],
  { all, theirs }: { readonly all: readonly Stretch[]; readonly theirs: Stretch },
  area: Rect,
  sizes: readonly (readonly [mine: number, others: number, short: boolean])[],
  say: (s: Stretch, short: boolean) => string,
  right: boolean,
  goal: { readonly line: readonly [Point, Point]; readonly words: string } | null = null,
  more: readonly Rect[] = [],
): readonly Tag[] {
  const at = (i: number): Point => spots[i] ?? { x: 0, y: 0 }
  const strings = all.map((s) => [at(s.from), at(s.to)] as const)
  const own = [at(theirs.from), at(theirs.to)] as const
  // The two tips of a right one need room for their flowers.
  const boxes = spots.map(({ x, y }, i) => {
    const r = right && (i === theirs.from || i === theirs.to) ? 17 : 8
    return { x: x - r, y: y - r, w: 2 * r, h: 2 * r }
  })
  boxes.push(...more)
  if (goal) boxes.push({ x: goal.line[1].x - 9, y: goal.line[1].y - 9, w: 18, h: 18 })
  let best: { tags: readonly Tag[]; cost: number } | null = null
  for (const [big, small, short] of sizes) {
    const wants: (Want & Omit<Tag, 'put'>)[] = []
    const add = (
      words: string,
      size: number,
      [from, to]: readonly [Point, Point],
      more: Pick<Tag, 'mine' | 'of' | 'goal'>,
    ): void => {
      wants.push({ w: chipWide(words, size), h: size * CHIP, from, to, words, size, ...more })
    }
    add(say(theirs, false), big, own, { mine: true, of: null })
    if (goal) add(goal.words, small, goal.line, { mine: false, of: null, goal: true })
    all.forEach((s, i) => {
      if (s.from !== theirs.from || s.to !== theirs.to)
        add(say(s, short), small, strings[i] ?? own, { mine: false, of: i })
    })
    const lines = [...strings, own, ...(goal ? [goal.line] : [])]
    const { all: puts, cost } = place(wants, { area, boxes, strings: lines })
    const tags = wants.map(({ words, size, mine, of, goal: g }, i): Tag => {
      const put = puts[i] ?? { x: 0, y: 0, tie: null }
      return { words, size, put, mine, of, ...(g ? { goal: g } : {}) }
    })
    if (!best || cost < best.cost - 900) best = { tags, cost }
    if (cost < 700) break
  }
  return best?.tags ?? []
}

export interface Grown extends Strings {
  readonly graph: Graph
}
export function grownOf(
  scene: Rect,
  round: PhotoRound | AverageRound,
  pins: readonly number[],
  right: boolean,
): Grown {
  const graph = graphOf(scene, round)
  const both = stringsOf(round, pins)
  const { photos } = round
  const spots = photos.map((p) => ({ x: graph.x(p.day), y: graph.y(p.cm) }))
  const [a, b] = [photos[both.theirs.from], photos[both.theirs.to]]
  // Not where that is off the graph.
  const should = round.ask === 'average' && a && b ? a.cm + round.goal * (b.day - a.day) : 99
  const goal =
    round.ask === 'average' && !right && b && should <= 42
      ? {
          line: [
            { x: graph.x(b.day), y: graph.y(b.cm) },
            { x: graph.x(b.day), y: graph.y(should) },
          ] as const,
          words: `${String(round.goal)} a day`,
        }
      : null
  const area = {
    x: graph.left - 6,
    y: scene.y + 7,
    w: scene.x + scene.w - 7 - graph.left + 6,
    h: graph.base - scene.y - 10,
  }
  const k = Math.min(1.15, Math.max(0.8, scene.w / 600))
  const tags = tagged(
    spots,
    both,
    area,
    [
      [Math.max(16.5, 20 * k), Math.max(13.5, 16 * k), false],
      [Math.max(15, 18 * k), Math.max(13, 14.5 * k), false],
      [17, 14, false],
      [16, 14, true],
      [14, 13, true],
      [13, 12, true],
    ],
    (s, short) => (short ? SIGN.short(s) : SIGN.each(s)),
    right,
    goal,
  )
  return { graph, spots, ...both, tags, goal: goal?.line ?? null, right }
}
/** The lines of the graph and what is along them. `days`: those that have a photo. */
export function axes(g: Graph, days: readonly number[], k: number): string {
  let lines = ''
  let s = ''
  for (const v of [10, 20, 30, 40]) {
    lines += `M${f(g.left - 12)} ${f(g.y(v))}H${f(g.right + 12)}`
    s += text(g.left - 18, g.y(v), g.size * 0.94, v === 40 ? '40 cm' : String(v), {
      fill: NIGHT.words,
      at: 'end',
    })
  }
  let ticks = ''
  const roomy = (g.right - g.left) / g.last > g.size * 1.5
  for (let d = 0; d <= g.last; d++) {
    const on = days.includes(d)
    ticks += `M${f(g.x(d))} ${f(g.base)}v5`
    if (on || roomy)
      s += text(g.x(d), g.base + g.size * 1.15, on ? g.size * 1.08 : g.size * 0.94, String(d), {
        fill: on ? '#fff' : 'rgba(207,220,218,.6)',
      })
  }
  s += text(g.left - 18, g.base + g.size * 1.15, g.size, 'day', { fill: '#fff', at: 'end' })
  return see(
    k,
    path(lines, { ink: NIGHT.line, w: 1.5 }) +
      path(`M${f(g.left - 16)} ${f(g.base)}H${f(g.right + 14)}${ticks}`, {
        ink: '#efe6d4',
        w: 2.2,
      }) +
      s,
  )
}
/** A vine at its day. */
export const standing = (g: Graph, day: number, cm: number): string =>
  vine(g.x(day), g.base, cm, g.u, Math.max(0.5, Math.min(0.9, g.u / 6)))

/** Petals round a dot, which is the middle of the flower. */
function flower(x: number, y: number, k: number): string {
  if (k <= 0) return ''
  let s = ''
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * 2 * Math.PI + 0.3
    s += put(
      x + Math.cos(a) * 10 * k,
      y + Math.sin(a) * 10 * k,
      k,
      oval(0, 0, 7.4, 5, { fill: i % 2 ? '#f3d9ec' : '#e6bfe0', ink: '#6b4470', w: 1.7 }),
      (a * 180) / Math.PI,
    )
  }
  return s
}
/** The strings and their numbers. `light`: on paper, not on the dark. */
export function strung(it: Strings, show: Show, light: boolean): string {
  const at = (i: number): Point => it.spots[i] ?? { x: 0, y: 0 }
  let s = ''
  it.all.forEach((one, i) => {
    const k = show.each[i] ?? 0
    if (k <= 0) return
    const [a, b] = [at(one.from), at(one.to)]
    const to = mid(a, b, k)
    const d = `M${f(a.x)} ${f(a.y)}L${f(to.x)} ${f(to.y)}`
    s +=
      path(d, { ink: light ? '#fffdf6' : '#16303c', w: 5.4 }) +
      path(d, { ink: light ? '#4b5a70' : '#e6eded', w: 2.6 })
  })
  const [a, b] = [at(it.theirs.from), at(it.theirs.to)]
  if (it.goal && show.why > 0) {
    const [from, to] = it.goal
    s += see(
      show.why,
      path(`M${f(from.x)} ${f(from.y)}L${f(to.x)} ${f(to.y)}`, {
        ink: GOLD,
        w: 3,
        more: 'stroke-dasharray="2 7"',
      }) + dot(to.x, to.y, 6, { fill: NIGHT.fill, ink: GOLD, w: 3 }),
    )
  }
  const thick = 3.4 + 2.4 * show.mine
  if (show.slide >= 1) {
    const won = it.right ? show.met : 0
    if (won > 0)
      s += path(`M${f(a.x)} ${f(a.y)}L${f(b.x)} ${f(b.y)}`, {
        ink: '#ffe9ae',
        w: 7 + 13 * won,
        more: `stroke-opacity="${f(0.5 * won)}"`,
      })
    s += string(a, b, 0, thick)
  }
  it.spots.forEach(({ x, y }, i) => {
    const own = i === it.theirs.from || i === it.theirs.to
    // The two tips of a right one come into flower.
    if (own && it.right) s += flower(x, y, ease(Math.min(1, show.why * 1.6)))
    s += see(
      show.slide >= 1 ? 1 : 0,
      dot(x, y, own ? 7 : 5, { fill: own ? GOLD : PALE, ink: INK, w: 2.2 }),
    )
  })
  for (const t of it.tags) {
    // A right one says why with the others; a miss has the others last, and they are what to look at next.
    const k = t.goal ? show.why : t.mine ? show.mine : (show.each[t.of ?? 0] ?? 0)
    if (k < 0.5) continue
    const pop = Math.min(1, (k - 0.5) * 2)
    const w = chipWide(t.words, t.size)
    const { x, y, tie } = t.put
    if (tie)
      s += see(
        pop,
        path(`M${f(x)} ${f(y)}L${f(tie.x)} ${f(tie.y)}`, {
          ink: light ? '#7c8798' : '#9fb7bd',
          w: 1.6,
        }) + dot(tie.x, tie.y, 2.4, { fill: light ? '#7c8798' : '#9fb7bd' }),
      )
    const won = t.mine && it.right && show.met > 0
    const lost = t.mine && !it.right && show.met > 0
    const look = t.goal
      ? { fill: '#fff3d6', ink: '#8f5d0e', open: true }
      : won
        ? { fill: GOLD, ink: INK }
        : t.mine
          ? { fill: '#fff', ink: lost ? MISS : INK }
          : { fill: light ? '#4c7186' : '#4f7388', ink: '#fff' }
    // After a miss the others light up for a moment, one after the other.
    const beat = !t.mine && !t.goal && !it.right ? Math.sin(Math.PI * Math.min(1, show.why)) : 0
    const grow =
      (0.6 + 0.4 * pop) * (1 + 0.14 * beat + (won ? 0.12 * Math.sin(Math.PI * show.met) : 0))
    const inner = t.words.startsWith('≈')
      ? chip(-w / 2, 0, t.size, { ...look, chip: '' }, INK).replace(
          /width="[\d.]+"/,
          `width="${f(w)}"`,
        ) +
        about(-w / 2 + t.size * 0.78, 0, t.size * 1.25, look.ink) +
        text(w / 2 - t.size * 0.4, 0, t.size, t.words.slice(2), { fill: look.ink, at: 'end' })
      : chip(-w / 2, 0, t.size, { chip: t.words, ...look }, INK)
    s += see(
      pop,
      `<g transform="translate(${f(x)} ${f(y)})${grow === 1 ? '' : ` scale(${String(Math.round(grow * 100) / 100)})`}">${inner}</g>`,
    )
  }
  return s
}

export interface Climbed extends Strings {
  readonly squares: Squares
  /** The middle of each dot's letter, clear of the strings where it can be. */
  readonly letters: readonly Point[]
}
export function climbedOf(
  scene: Rect,
  round: CurveRound,
  pins: readonly number[],
  right: boolean,
): Climbed {
  const squares = squaresOf(scene, round)
  const both = stringsOf(round, pins)
  const spots = round.dots.map((d) => squares.at(d))
  const { sheet } = squares
  const area = { x: sheet.x + 5, y: sheet.y + 5, w: sheet.w - 10, h: sheet.h - 10 }
  const k = Math.min(1.1, Math.max(0.8, scene.w / 600))
  const lines = [...both.all, both.theirs].map(
    (s) => [spots[s.from] ?? { x: 0, y: 0 }, spots[s.to] ?? { x: 0, y: 0 }] as const,
  )
  const far = squares.size * 0.95
  const side = squares.size * 0.9
  const letters = spots.map(({ x, y }) => {
    const ways = [
      [-1, -1],
      [1, 1],
      [0, -1.35],
      [0, 1.35],
    ].map(([a = 0, b = 0]) => ({ x: x + a * far, y: y + b * far }))
    const busy = (p: Point): number =>
      lines.reduce(
        (sum, [a, b]) =>
          sum + under({ x: p.x - side / 2, y: p.y - side / 2, w: side, h: side }, a, b),
        0,
      )
    return ways.reduce((a, b) => (busy(b) < busy(a) ? b : a))
  })
  const tags = tagged(
    spots,
    both,
    area,
    [
      [Math.max(15, 18 * k), Math.max(13, 15 * k), false],
      [16, 14, false],
      [14.5, 13, false],
      [13, 12, false],
    ],
    SIGN.squares,
    right,
    null,
    letters.map((p) => ({ x: p.x - side / 2, y: p.y - side / 2, w: side, h: side })),
  )
  return { squares, letters, spots, ...both, tags, goal: null, right }
}
/** How far up and how far along each stretch goes, along the lines of the paper. */
export function legs(it: Climbed, show: Show): string {
  const at = (i: number): Point => it.spots[i] ?? { x: 0, y: 0 }
  return it.all
    .map((one, i) => {
      const [a, b] = [at(one.from), at(one.to)]
      return see(
        Math.min(1, show.each[i] ?? 0),
        path(`M${f(a.x)} ${f(a.y)}H${f(b.x)}`, { ink: MEANS.times, w: 3 }) +
          path(`M${f(b.x)} ${f(a.y)}V${f(b.y)}`, { ink: MEANS.much, w: 3 }),
      )
    })
    .join('')
}

// ── level 5 ──
export interface Grew {
  readonly bars: Bars
  readonly round: RuleRound
  readonly picked: number
  readonly right: boolean
}
export const grewOf = (
  scene: Rect,
  round: RuleRound,
  pins: readonly number[],
  right: boolean,
): Grew => {
  const picked = pins[0] ?? 0
  return { bars: barsPlan(scene, round, picked), round, picked, right }
}
/** The line to beat, and the days along the bottom. */
export function ground({ bars: b, picked }: Grew, k: number): string {
  const col = b.x(1) - b.x(0)
  let s = ''
  let ticks = ''
  for (let d = 0; d <= 8; d++) {
    ticks += `M${f(b.x(d))} ${f(b.base)}v6`
    const on = d === picked || d === picked + 1
    s += text(b.x(d), b.base + b.size * 1.2, b.size * (on ? 1.08 : 0.94), String(d), {
      fill: on ? '#fff' : NIGHT.words,
    })
  }
  s += text(b.x(0) - Math.min(col * 0.5, 14), b.base + b.size * 1.2, b.size, 'day', {
    fill: '#fff',
    at: 'end',
  })
  return see(
    k,
    path(`M${f(b.left - 10)} ${f(b.base)}H${f(b.right + 8)}${ticks}`, { ink: '#efe6d4', w: 2.2 }) +
      s,
  )
}
export function barred({ bars: b, round, picked, right }: Grew, show: Show, calm: boolean): string {
  const col = b.x(1) - b.x(0)
  const w = col * 0.62
  const y = b.y(round.goal)
  let s = ''
  let numbers = ''
  barsOf(round, [picked]).forEach(({ day, grew }) => {
    const k = show.each[day] ?? 0
    if (k <= 0) return
    const x = b.x(day) + (col - w) / 2
    const over = grew > b.most
    const top = b.base - (b.base - b.y(grew)) * k
    const own = day === picked
    const won = own && right && show.met > 0
    const [fill, light, ink] = won
      ? [GOLD, '#fbe3a6', '#7a4a18']
      : [STEM.fill, STEM.leaves[1], STEM.edge]
    if (won)
      s += box(x - 6, top - 6, w + 12, b.base - top + 6, 8, {
        fill: '#ffe9ae',
        more: 'fill-opacity=".45"',
      })
    s += path(
      `M${f(x)} ${f(b.base)}V${f(top + 4)}Q${f(x)} ${f(top)} ${f(x + 4)} ${f(top)}H${f(x + w - 4)}Q${f(x + w)} ${f(top)} ${f(x + w)} ${f(top + 4)}V${f(b.base)}z`,
      { fill, ink, w: 2.2 },
    )
    if (b.base - top > 14)
      s += path(`M${f(x + w * 0.22)} ${f(b.base - 7)}V${f(top + 8)}`, { ink: light, w: 3 })
    // Broken off, where it goes on far over the top.
    if (over && k >= 1) {
      const [z, q] = [top + 16, w / 4]
      const there = `l${f(q)} -6l${f(q)} 6l${f(q)} -6l${f(q)} 6`
      const back = `l${f(-q)} -6l${f(-q)} 6l${f(-q)} -6l${f(-q)} 6`
      s +=
        path(`M${f(x - 1.6)} ${f(z)}h1.6${there}h1.6v7h-1.6${back}h-1.6z`, { fill: NIGHT.fill }) +
        path(`M${f(x)} ${f(z)}${there}M${f(x)} ${f(z + 7)}${there}`, { ink, w: 2 })
    }
    if (k > 0.6) {
      const words = String(grew)
      const size = Math.max(12, Math.min(b.size * (own ? 1.3 : 1.05), (col - 2) / wide(words, 1)))
      // The broken ones are all as high: where they are close together, every other number is a row up.
      const up = over && wide(words, size) > col - 3 && (picked - day) % 2 ? size * 1.02 : 0
      // Over its bar; but where the line runs there, in the bar's own top.
      const above = top - size * 0.72 - up
      const inside = Math.abs(above - y) < size * 0.62 && b.base - top > size * 1.5
      numbers += text(x + w / 2, inside ? top + size * 0.85 : above, size, words, {
        fill: inside ? (won ? INK : '#fff') : won ? GOLD : '#fff',
        ...(inside ? {} : { halo: NIGHT.fill }),
      })
    }
  })
  // The line lies over the bars, so that what comes through it is plain; its number is at its left end.
  const beat = !calm && show.why > 0 && show.why < 1 ? Math.sin(Math.PI * show.why) : 0
  const words = SIGN.line(round.goal)
  const size = b.size * 0.94
  const cw = chipWide(words, size)
  s +=
    path(`M${f(b.left - 10)} ${f(y)}H${f(b.right + 8)}`, { ink: '#16303c', w: 5 + 2 * beat }) +
    path(`M${f(b.left - 10)} ${f(y)}H${f(b.right + 8)}`, {
      ink: GOLD,
      w: 2.8 + 2.4 * beat,
      more: 'stroke-dasharray="9 7"',
    }) +
    chip(b.left - 8 - cw, y, size, { chip: words, fill: GOLD, ink: INK }, INK)
  const own = show.each[picked] ?? 0
  const grew = barsOf(round, [picked]).at(-1)?.grew ?? 0
  const top = b.base - (b.base - b.y(grew)) * own
  // Clear of a broken top, and of a number that is in the bar.
  const inside = Math.abs(top - b.size * 0.94 - y) < b.size * 0.85
  const low = grew > b.most ? 38 : inside ? b.size * 1.7 + 9 : 14
  return s + numbers + pin(b.x(picked) + col / 2, Math.min(top + low, b.base - 4), 0.95)
}
