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
import { bookArt, padArt, trayArt, type LineLook } from './book.ts'
import { goat } from './goat.ts'
import { at, away, CUT, n, patch } from './pen.ts'
import { BASE, foot, markX, POINT, rect, type Plan, type Sum } from './plan.ts'
import { contestant, hookOf, POTS, type Look, type Pose } from './plants.ts'
import {
  flag,
  flagBeside,
  landing,
  letterArt,
  lettersArt,
  paperArt,
  seatBadge,
  seatOver,
  seats,
  type Seat,
} from './plot.ts'
import { hueOf, prizeCard, rosette, teamCard, wonCard } from './ribbon.ts'
import { INCH, LETTERS, type Eighths, type Fair } from './rounds.ts'
import { briefly, forWhom, teamOf } from './words.ts'
import {
  allWritten,
  asksAmount,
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

/** Where the ribbon hangs on a team's card: at its left edge, before the team's name, or at the end of a long one. */
export const teamBadgeAt = ({ all }: Sum): Point =>
  all.w > 300
    ? { x: all.x + all.w - 11, y: all.y + 17 }
    : { x: all.x - 4, y: all.y + all.h / 2 - 7 }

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
  /** The plot is what comes next, and how brightly its tab says so, once. */
  readonly next: boolean
  readonly glow: number
  readonly poses: ReadonlyMap<number, Pose>
  readonly ticks: ReadonlySet<number>
  /** The judge is at work: no buttons, and nothing waits. */
  readonly ended: boolean
  readonly chew: number
}
/** A letter that nobody holds, over its mark. */
export const seatsNow = (s: Seen, p: Plan): (Seat | null)[] =>
  seats(
    p.plot,
    s.work.plot.map((h, i) => (s.held?.what === 'letter' && s.held.i === i ? null : h)),
    s.work.order,
    s.held?.what === 'letter' ? s.over : null,
  )

/** Where a letter in hand would stand: on those that are over that mark already. */
export function landsAt({ held, over, work }: Seen, p: Plan): Seat | null {
  if (held?.what !== 'letter' || over === null) return null
  return seatOver(p.plot, over, work.plot.filter((h, i) => h === over && i !== held.i).length)
}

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
  function plantArt(s: Seen, i: number, pose: Pose, big: number, ringed = false): string {
    const look = s.looks[i]
    if (!look) return ''
    const key = [s.fair.id, i, JSON.stringify(look), JSON.stringify(pose), big, ringed].join()
    const known = arts.get(key)
    if (known !== undefined) return known
    if (arts.size > 200) arts.clear()
    const svg = contestant(look, (s.fair.heights[i] ?? 0) / INCH, BASE, pose, big, ringed)
    arts.set(key, svg)
    return svg
  }
  /** A ribbon on a plant's pot. */
  function pinned(s: Seen, i: number, big: number): string {
    const look = s.looks[i]
    if (!look || s.fair.level === 5) return ''
    return s.work.pins
      .map((who, r) => {
        if (who !== i || (s.held?.what === 'ribbon' && s.held.i === r)) return ''
        const [x, y] = hookOf(look.size, s.work.at === i)
        return at(
          x + Math.sign(x) * (big > 1 ? 17 * big - 6 : 0),
          y,
          rosette(hueOf(s.fair, r)),
          0.9 * Math.min(big, 1.4),
        )
      })
      .join('')
  }
  /** SN-07: how much bigger its letter is where its pot is drawn small. */
  const bigger = (p: Plan, inch: number): number =>
    p.frame.small ? Math.max(1, (14 * BASE) / inch / 34) : 1
  function drawPlants(s: Seen, p: Plan): void {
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
      const big = bigger(p, spot.inch)
      put(g, plantArt(s, i, pose, big, big > 1 && s.work.at === i) + pinned(s, i, big))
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
        : '') + tabsArt(p, s.work.tab, s.glow, s.next),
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
    const letters = lettersArt(s.fair, p.plot, spots, (i) => {
      const hot = s.held?.what === 'ribbon' && s.over === i && s.fair.level !== 5
      const lit = hot || (s.picked?.what === 'letter' && s.picked.i === i)
      const q = spots[i]
      return lit && q
        ? {
            under: `<rect x="${n(q.x - p.plot.w / 2 - 5)}" y="${n(q.y - q.h / 2 - 5)}" width="${n(p.plot.w + 10)}" height="${n(q.h + 10)}" rx="10" fill="#ffc93c"/>`,
          }
        : {}
    })
    const ribbons =
      s.fair.level === 5
        ? ''
        : s.work.pins
            .map((who, k) =>
              who === null || (s.held?.what === 'ribbon' && s.held.i === k)
                ? ''
                : seatBadge(spots, who, p.plot, hueOf(s.fair, k)),
            )
            .join('')
    const to = landsAt(s, p)
    put(
      paper,
      paperArt(p.plot) + (to === null ? '' : landing(p.plot, to, p.plot.top)) + letters + ribbons,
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
        ? teamCard(
            sum,
            i as 0 | 1,
            teamOf(fair, i),
            v,
            on,
            s.held?.what === 'ribbon' && s.over === i
              ? 'would'
              : s.held?.what === 'ribbon' || s.picked?.what === 'ribbon'
                ? 'can'
                : 'no',
          )
        : // One thing at a time: it waits for the ribbon before it is lit.
          wonCard(sum, v, on && work.pins.every((who) => who !== null))
    })
    const looks = fair.heights.map((_, i): LineLook => {
      const given = i < fair.given ? (fair.heights[i] ?? null) : null
      const r = work.pins.findIndex(
        (who, k) => who === i && !(s.held?.what === 'ribbon' && s.held.i === k),
      )
      return {
        slot: work.lines[i] ?? null,
        given,
        lit: lit?.what === 'line' && lit.i === i,
        ribbon: r >= 0 ? hueOf(fair, r) : null,
        ticked: s.ticks.has(i),
        hot: s.held?.what === 'ribbon' && s.over === i,
      }
    })
    // In the Line plot view the letters wait here, and after them what is asked about the plot. The judge reads the ledger.
    const plots = p.tray !== null && work.tab === 'plot' && !s.ended
    const asks = asksAmount(fair, work)
    patch(
      desk,
      plots && p.tray && !asks
        ? trayArt(
            p.tray,
            fair.heights.map((_, i) => ({
              height: lineOf(fair, work, i),
              where:
                s.held?.what === 'letter' && s.held.i === i
                  ? 'hand'
                  : work.plot[i] !== null
                    ? 'plot'
                    : 'here',
              picked: s.picked?.what === 'letter' && s.picked.i === i,
            })),
          )
        : (fair.level === 5 || asks ? '' : bookArt(p.book, fair, looks)) +
            CUT +
            (fair.level === 5 || asks ? all.join(CUT) : '') +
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
            words: p.frame.small && p.set === 'row' ? briefly(fair, r) : forWhom(fair, r),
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
    return at(
      teamBadgeAt(sum).x,
      teamBadgeAt(sum).y,
      rosette('gold'),
      sum.all.w > 300 ? 0.58 : 0.54,
    )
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
      const big = bigger(p, spot.inch)
      put(heldG, plantArt(s, held.i, { mood: 'glad', arms: 0.5 }, big) + pinned(s, held.i, big))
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
    // It never covers its place: it is held over that, and under the heading.
    const to = landsAt(s, p)
    const { h } = p.plot
    const clear = to
      ? Math.max(to.y - (to.h + h * 1.08) / 2 - POINT - 2, p.plot.top + 2 + h / 2)
      : Infinity
    const y = Math.min(held.at.y, clear)
    const top = y - p.plot.h / 2
    // It is as big as in the tray at first, and as big as on the plot by the time it is there.
    const cell = p.tray?.cells[held.i]
    const t = p.tray ? Math.min(1, away(p.tray.all, held.at) / 50) : 1
    const mix = (a: number, b: number): number => a + (b - a) * t
    const own = rect(
      0,
      0,
      mix(cell?.tile.w ?? p.plot.w, p.plot.w),
      mix(cell?.tile.h ?? p.plot.h, p.plot.h),
    )
    put(
      heldG,
      at(
        held.at.x,
        y,
        letterArt(s.fair, { ...p.plot, w: own.w, h: own.h }, held.i, false, true),
        1.08,
      ) +
        (over === null
          ? ''
          : top - 53 < p.plot.top - 2
            ? flagBeside(over, held.at.x, y, p.plot)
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
      drawPlants(s, p)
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
