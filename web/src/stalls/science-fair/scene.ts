// How a round of Science Fair is drawn while it is played (specs/stalls/w04-science-fair.md §2): layer by layer, and only what has
// changed.
import type { Point, Stage } from '../../town-games/stage.ts'
import {
  emptyBay,
  glass,
  ringBack,
  ringFront,
  ruleSign,
  rulerArt,
  standArt,
  tabsArt,
} from './bench.ts'
import { bookArt, padArt, type LineLook } from './book.ts'
import { goat } from './goat.ts'
import { at, CUT, n, patch } from './pen.ts'
import { BASE, foot, markX, type Plan } from './plan.ts'
import { contestant, POTS, type Look, type Pose } from './plants.ts'
import { flag, landing, letterArt, paperArt, seatBadge, seats } from './plot.ts'
import { hueOf, prizeCard, rosette, teamCard, wonCard } from './ribbon.ts'
import { INCH, LETTERS, type Eighths, type Fair } from './rounds.ts'
import {
  allWritten,
  isFixed,
  lineOf,
  litOf,
  litSlot,
  ribbonsLit,
  valueOf,
  type Work,
} from './work.ts'

/** Where a plant is drawn: its rim, and how much an inch is there. */
export interface Spot extends Point {
  readonly inch: number
}
export const potFoot = (look: Look, inch: number): number => (POTS[look.size][1] * inch) / BASE
/** Its rim, where it stands on its foot. */
export const standSpot = (p: Plan, looks: readonly Look[], i: number, given: number): Spot => {
  const s = p.stand.spots[i - given] ?? { x: -999, y: 0 }
  const look = looks[i]
  return { x: s.x, y: s.y - (look ? potFoot(look, p.stand.inch) : 0), inch: p.stand.inch }
}
export const rulerSpot = ({ bench }: Plan): Spot => ({ ...bench.rim, inch: bench.inch })

export type Held = {
  readonly what: 'plant' | 'letter' | 'ribbon'
  readonly i: number
  readonly at: Point
} | null
export interface Seen {
  readonly fair: Fair
  readonly work: Work
  readonly looks: readonly Look[]
  readonly spots: readonly Spot[]
  readonly held: Held
  /** Who or what would get what is in hand: a plant, a team, or a mark of the plot. */
  readonly over: number | null
  readonly picked: { readonly what: 'ribbon' | 'letter'; readonly i: number } | null
  /** How far the string and the glass have come. */
  readonly string: number
  /** 0 to 1 and back, for what waits to be done. */
  readonly pulse: number
  /** The plot is what comes next. */
  readonly next: boolean
  readonly poses: ReadonlyMap<number, Pose>
  readonly ticks: ReadonlySet<number>
  /** The judge is at work: no buttons, and nothing waits. */
  readonly ended: boolean
  readonly chew: number
}
/** A letter that nobody holds, over its mark. */
export const seatsNow = (s: Seen, p: Plan): (Point | null)[] =>
  seats(
    p.plot,
    s.work.plot.map((h, i) => (s.held?.what === 'letter' && s.held.i === i ? null : h)),
  )

export function makeScene(stage: Stage, root: SVGGElement) {
  const layer = (): SVGGElement => stage.group(root)
  const [back, plantsG, near, paper, desk, prizesG, goatG, heldG] = Array.from(
    { length: 8 },
    layer,
  ) as [
    SVGGElement,
    SVGGElement,
    SVGGElement,
    SVGGElement,
    SVGGElement,
    SVGGElement,
    SVGGElement,
    SVGGElement,
  ]
  const plantGs = LETTERS.map(() => stage.group(plantsG))
  const drawn = new WeakMap<Element, string>()
  function put(g: Element, svg: string): void {
    if (drawn.get(g) === svg) return
    drawn.set(g, svg)
    g.innerHTML = svg
  }
  const arts = new Map<string, string>()
  function plantArt(s: Seen, i: number, pose: Pose): string {
    const look = s.looks[i]
    if (!look) return ''
    const key = [s.fair.id, i, JSON.stringify(look), JSON.stringify(pose)].join()
    const known = arts.get(key)
    if (known !== undefined) return known
    if (arts.size > 200) arts.clear()
    const svg = contestant(look, (s.fair.heights[i] ?? 0) / INCH, BASE, pose)
    arts.set(key, svg)
    return svg
  }
  /** A ribbon on a plant's pot, at the right of its letter. */
  function pinned(s: Seen, i: number): string {
    const look = s.looks[i]
    if (!look || s.fair.level === 5) return ''
    return s.work.pins
      .map((who, r) => {
        if (who !== i || (s.held?.what === 'ribbon' && s.held.i === r)) return ''
        const [w, h] = POTS[look.size]
        return at(w / 2 - 4, h * 0.42, rosette(hueOf(s.fair, r)), 0.9)
      })
      .join('')
  }
  function drawPlants(s: Seen): void {
    const shows = s.work.tab === 'stand' && s.fair.plot !== 'all'
    plantsG.style.display = shows ? '' : 'none'
    plantGs.forEach((g, i) => {
      const spot = s.spots[i]
      const own =
        shows && spot && i >= s.fair.given && !(s.held?.what === 'plant' && s.held.i === i)
      if (!own) {
        put(g, '')
        return
      }
      const hot = s.over === i && s.held?.what === 'ribbon'
      const pose =
        s.poses.get(i) ??
        (hot || s.picked?.what === 'ribbon' ? { mood: 'glad', arms: hot ? 1 : 0.3 } : {})
      put(g, plantArt(s, i, pose) + pinned(s, i))
      g.setAttribute('transform', placed(spot))
    })
  }
  const placed = (q: Spot): string =>
    `translate(${n(q.x)} ${n(q.y)}) scale(${String(Math.round((q.inch / BASE) * 1000) / 1000)})`
  function drawBench(s: Seen, p: Plan): void {
    const shows = s.work.tab === 'stand' && s.fair.plot !== 'all'
    const here = s.work.at
    const holds = s.held?.what === 'plant'
    const empty = here === null || (holds && s.held.i === here)
    const held = here === null || empty ? undefined : s.looks[here]
    const pot = held ? POTS[held.size][0] : null
    const waits = !s.ended && (holds || (empty && s.work.lines.every((l) => l === null)))
    put(
      back,
      (shows
        ? standArt(p.stand) +
          rulerArt(p.bench) +
          ringBack(p.bench, waits ? (holds ? 1 : 0.2 + s.pulse * 0.5) : 0, pot) +
          (empty && !s.ended ? emptyBay(p.bench, s.pulse) : '')
        : '') + tabsArt(p, s.work.tab, s.next ? s.pulse : 0),
    )
    const h = here === null ? undefined : s.fair.heights[here]
    put(
      near,
      shows
        ? (h !== undefined && !empty && s.string > 0
            ? glass(p.bench, h, s.string)
            : ruleSign(p.bench)) +
            ringFront(p.bench, pot) +
            (h !== undefined && !empty && s.string > 0 ? ruleSign(p.bench) : '')
        : '',
    )
  }
  function drawPlot(s: Seen, p: Plan): void {
    if (s.work.tab !== 'plot') {
      put(paper, '')
      return
    }
    const spots = seatsNow(s, p)
    const letters = spots
      .map((q, i) => {
        if (!q) return ''
        const hot = s.held?.what === 'ribbon' && s.over === i && s.fair.level !== 5
        const lit = hot || (s.picked?.what === 'letter' && s.picked.i === i)
        const r =
          s.fair.level === 5
            ? -1
            : s.work.pins.findIndex(
                (who, k) => who === i && !(s.held?.what === 'ribbon' && s.held.i === k),
              )
        return (
          (lit
            ? `<rect x="${n(q.x - p.plot.w / 2 - 4)}" y="${n(q.y - p.plot.h / 2 - 4)}" width="${n(p.plot.w + 8)}" height="${n(p.plot.h + 8)}" rx="9" fill="#ffc93c"/>`
            : '') +
          at(q.x, q.y, letterArt(s.fair, p.plot, i, isFixed(s.fair, i))) +
          (r >= 0 ? seatBadge(q, p.plot, hueOf(s.fair, r)) : '')
        )
      })
      .join('')
    const h = s.held?.what === 'letter' ? s.over : null
    put(
      paper,
      (h === null ? '' : '') +
        paperArt(p.plot) +
        (h === null ? '' : landing(p.plot, h, p.plot.paper.y + 44)) +
        letters,
    )
  }
  function drawDesk(s: Seen, p: Plan): void {
    const { fair, work } = s
    const lit = s.ended ? null : litOf(fair, work)
    const all = work.sums.map((v, i) => {
      const sum = p.sums[i]
      const on = lit?.what === 'sum' && lit.i === i
      if (!sum) return ''
      return fair.level === 5
        ? teamCard(sum, i as 0 | 1, v, on, s.held?.what === 'ribbon' && s.over === i)
        : wonCard(sum, v, on)
    })
    const looks = fair.heights.map((_, i): LineLook => {
      const given = i < fair.given ? (fair.heights[i] ?? null) : null
      const written = lineOf(fair, work, i) !== null
      const r = work.pins.findIndex(
        (who, k) => who === i && !(s.held?.what === 'ribbon' && s.held.i === k),
      )
      const gone = work.plot[i] !== null || (s.held?.what === 'letter' && s.held.i === i)
      return {
        slot: work.lines[i] ?? null,
        given,
        lit: lit?.what === 'line' && lit.i === i,
        tile:
          fair.plot === 'none' || isFixed(fair, i)
            ? 'none'
            : gone
              ? 'gone'
              : written
                ? 'here'
                : 'waits',
        ribbon: r >= 0 ? hueOf(fair, r) : null,
        ticked: s.ticks.has(i),
        hot:
          (s.held?.what === 'ribbon' && s.over === i) ||
          (s.picked?.what === 'letter' && s.picked.i === i),
      }
    })
    patch(
      desk,
      (fair.level === 5 ? '' : bookArt(p.book, fair, looks)) +
        CUT +
        all.join(CUT) +
        CUT +
        (s.ended ? '' : padArt(p, litSlot(fair, work), lit !== null)),
    )
    patch(
      prizesG,
      p.prizes
        .map((prize, r) => {
          const has = work.pins[r] !== null || (s.held?.what === 'ribbon' && s.held.i === r)
          return prizeCard(prize, {
            hue: hueOf(fair, r),
            lit: ribbonsLit(fair, work),
            gone: has,
            picked: s.picked?.what === 'ribbon' && s.picked.i === r,
            pulse: s.ended ? 0 : s.pulse,
          })
        })
        .join(CUT) +
        CUT +
        teamBadge(s, p),
    )
  }
  /** At level 5 the ribbon is on a team's card. */
  function teamBadge(s: Seen, p: Plan): string {
    const who = s.work.pins[0]
    const sum = s.fair.level === 5 && who !== null && who !== undefined ? p.sums[who] : undefined
    if (!sum || s.held?.what === 'ribbon') return ''
    return at(sum.all.x + sum.all.w - 6, sum.all.y + 15, rosette('gold'), 0.62)
  }
  function drawGoat(s: Seen, p: Plan): void {
    if (s.fair.level !== 5) {
      put(goatG, '')
      return
    }
    const r = p.goat
    const k = Math.min(r.w / 164, r.h / 146, 1.3)
    put(goatG, at(r.x + (r.w > 200 ? 76 * k : r.w / 2 - 16 * k), foot(r) - 2, goat(s.chew), k))
  }
  function drawHeld(s: Seen, p: Plan): void {
    const { held } = s
    heldG.style.display = held ? '' : 'none'
    if (!held) {
      put(heldG, '')
      return
    }
    if (held.what === 'plant') {
      const spot = s.spots[held.i]
      if (!spot) return
      put(heldG, plantArt(s, held.i, { mood: 'glad', arms: 0.5 }) + pinned(s, held.i))
      heldG.setAttribute('transform', placed(spot))
      return
    }
    if (held.what === 'ribbon') {
      put(heldG, rosette(hueOf(s.fair, held.i)))
      heldG.setAttribute('transform', `translate(${n(held.at.x)} ${n(held.at.y)}) scale(1.1)`)
      return
    }
    // Over the plot it says which mark it is over.
    const over = s.over
    const x = markX(p.plot, over ?? INCH)
    const top = held.at.y - p.plot.h / 2
    put(
      heldG,
      at(held.at.x, held.at.y, letterArt(s.fair, p.plot, held.i, false), 1.12) +
        (over === null
          ? ''
          : at(
              held.at.x - x,
              0,
              flag(
                { h: over, y: top - 3 },
                { ...p.plot, paper: { ...p.plot.paper, x: p.plot.paper.x - held.at.x + x } },
              ),
            )),
    )
    heldG.setAttribute('transform', 'translate(0 0)')
  }
  return {
    draw(s: Seen, p: Plan): void {
      drawBench(s, p)
      drawPlants(s)
      drawPlot(s, p)
      drawDesk(s, p)
      drawGoat(s, p)
      drawHeld(s, p)
    },
    /** What fades as the picture of why comes: everything but the goat. */
    fade(k: number): void {
      for (const g of [back, plantsG, near, paper, desk, prizesG, heldG]) {
        g.style.opacity = k >= 1 ? '' : k.toFixed(2)
        g.style.visibility = k <= 0 ? 'hidden' : ''
      }
    },
    goat: goatG,
    forget(): void {
      arts.clear()
    },
  }
}
export type Scene = ReturnType<typeof makeScene>
export { allWritten, valueOf }
export type { Eighths }
