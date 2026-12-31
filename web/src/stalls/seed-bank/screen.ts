// What the Seed Bank has on the screen while it is played (specs/stalls/w09-seed-bank.md §2, §3, §6): where everything is in this window,
// and each part of it drawn again when it has changed.
import { ease, type Point } from '../../town-games/stage.ts'
import { card as sheet } from '../shop/hollow.ts'
import type { Drawn } from '../shop/board.ts'
import type { Rect, Shop } from '../shop/kind.ts'
import { box, put, see } from '../shop/pen.ts'
import { GOLD } from '../shop/world-09.ts'
import { bag as bagArt, bench, card, cardSize, DARK, hole } from './draw.ts'
import { field } from './field.ts'
import { framed } from './goal.ts'
import { bedsOf, FULL, type Outcome } from './grow.ts'
import { label, labelOf, patch, written, type Label } from './paper.ts'
import {
  benchOf,
  fieldOf,
  middle,
  planOf,
  sheetOf,
  type Bench,
  type Field,
  type Plan,
  type Sheet,
} from './plan.ts'
import { bean, standOf, type Stand } from './plants.ts'
import type { Fix, Grow, Seed } from './rounds.ts'
import { canBag, type FixWork, type GrowWork, type Which, type Work } from './work.ts'
import { SIGN } from './words.ts'

const clamp = (v: number, a: number, b: number): number => Math.max(a, Math.min(b, v))
/** How far over the finger a card or a bag is held, in dp. */
export const OVER = 34

export type Held =
  | { readonly what: 'bed'; readonly was: number; readonly from: number }
  | {
      readonly what: 'card' | 'bag'
      readonly i: number
      readonly from: Point
      at: Point
      over: boolean
      far: boolean
    }
  | { readonly what: 'number'; readonly which: Which; readonly was: FixWork; readonly y: number }
/** How far the seasons have come (§3). */
export interface Show {
  /** The work's own drawing goes, and the beds come. */
  turn: number
  grown: number
  split: number
  met: number
  why: number
}
export interface State {
  readonly round: Seed | null
  readonly work: Work | null
  readonly held: Held | null
  readonly show: Show | null
  readonly came: Outcome | null
  /** How far each bean has come down, and each card is lit. */
  readonly beans: readonly number[]
  readonly lit: readonly number[]
  /** Where a card or a bag that was let go is on its way back from. */
  readonly back: { what: 'card' | 'bag'; i: number; dx: number; dy: number; k: number } | null
  /** A bag that was just pressed, and a number that was just turned. */
  readonly press: { i: number; k: number } | null
  readonly pop: number
  /** A tap on the earth of level 4 points to the bags. */
  readonly nudge: number
}
/** The round with what the player has made of it, for each of the two kinds. */
export const growingIn = ({ round, work }: State): { r: Grow; w: GrowWork } | null =>
  round?.kind === 'grow' && work?.kind === 'grow' ? { r: round, w: work } : null
export const fixingIn = ({ round, work }: State): { r: Fix; w: FixWork } | null =>
  round?.kind === 'fix' && work?.kind === 'fix' ? { r: round, w: work } : null

export interface Screen {
  readonly plan: () => Plan
  readonly bench: (r: Grow) => Bench
  readonly label: (r: Fix) => Label
  /** Whether the rule on the paper says what it gives. */
  readonly gives: (r: Seed) => boolean
  draw(now: State): void
  /** The window or the round is another one: everything is somewhere else. */
  forget(): void
}
export function makeScreen(shop: Shop): Screen {
  const G = (): SVGGElement => shop.stage.group()
  const on = { back: G(), bed: G(), cards: G(), paper: G(), field: G(), top: G() }
  const drawn = new Map<SVGGElement, string>()
  function paint(g: SVGGElement, html: string): void {
    if (drawn.get(g) === html) return
    drawn.set(g, html)
    g.innerHTML = html
  }
  let s: State

  let plan: Plan | null = null
  let table: Bench | null = null
  let paper: Sheet | null = null
  let tag: Label | null = null
  let beds: Field | null = null
  let stand: Stand | null = null
  let size: number | null = null
  const p = (): Plan => (plan ??= planOf(shop.at().view, shop.at().shape))
  const b = (r: Grow): Bench => (table ??= benchOf(p(), r.bed))
  const l = (r: Fix): Label => (tag ??= labelOf(p(), r))
  /** SB-05: while the player works, nothing in it says which number is the start. */
  const goalNow = ({ rule, turned }: Grow, gives: boolean): Drawn =>
    framed({ rule, turned, stand: 'open', known: false, gives })
  const sheetNow = (r: Grow): Sheet =>
    (paper ??= sheetOf(p(), r.seasons, (gives) => goalNow(r, gives)))
  /** The names of the two rows come with the second one. */
  const rows = (): Field =>
    (beds ??= fieldOf(
      p(),
      s.round?.seasons ?? 3,
      s.round?.kind === 'fix' ? 1 : ease(s.show?.split ?? 0),
    ))
  const dp = (): number => shop.at().view.dp
  const growing = (): ReturnType<typeof growingIn> => growingIn(s)
  const fixing = (): ReturnType<typeof fixingIn> => fixingIn(s)

  /** SB-24: where each of a hundred s.beans goes. */
  const spots = (r: Grow): Stand => {
    const { soil } = b(r)
    return (stand ??= standOf(FULL, FULL, {
      x: soil.x + 5,
      y: soil.y + 4,
      w: soil.w - 10,
      h: soil.h - 8,
    }))
  }
  function drawBed(r: Grow, w: GrowWork): void {
    const t = b(r)
    if (r.bed === 'holes') {
      paint(
        on.bed,
        t.holes
          .map((h, i) => hole(h, s.beans[i] ?? 0, s.held?.what === 'bed' && i < w.start))
          .join(''),
      )
      return
    }
    const { at, s: z } = spots(r)
    const k = z * 0.92
    let out = at
      .map(([x, y], i) => {
        const down = s.beans[i] ?? 0
        const by = y - 5 * z
        return down > 0
          ? bean(x, by - (1 - down) * 18, k * (0.8 + 0.2 * down), 20 + ((i * 7) % 5) * 5)
          : `<circle cx="${x.toFixed(1)}" cy="${by.toFixed(1)}" r="${(1.6 * z).toFixed(1)}" fill="${DARK}"/>`
      })
      .join('')
    if (s.held?.what === 'bag')
      out += box(t.soil.x, t.soil.y, t.soil.w, t.soil.h, 9, {
        ink: GOLD,
        w: s.held.over ? 5 : 3,
        more: 'stroke-dasharray="9 7"',
      })
    t.bags.forEach(({ by, at: a }, i) => {
      const away = s.held?.what === 'bag' && s.held.i === i && s.held.far
      const big = s.press?.i === i ? s.press.k * 2 : by > 0 ? s.nudge : 0
      out += bagArt(a, by, canBag(r, w, by), big, away ? 'plate' : undefined)
    })
    paint(on.bed, out)
  }
  /** A card or a bag in hand, or on its way s.back. */
  function shift(what: 'card' | 'bag', i: number, r: Rect): Rect | null {
    const h = s.held
    if (h?.what === what && h.i === i && h.far) {
      const { whole } = p()
      return {
        ...r,
        x: clamp(r.x + h.at.x - h.from.x, whole.x + 3, whole.x + whole.w - r.w - 3),
        y: clamp(r.y + h.at.y - h.from.y - OVER * dp(), whole.y + 3, whole.y + whole.h - r.h - 3),
      }
    }
    return s.back?.what === what && s.back.i === i
      ? { ...r, x: r.x + s.back.dx * s.back.k, y: r.y + s.back.dy * s.back.k }
      : null
  }
  function drawCards(r: Grow, w: GrowWork): void {
    let [out, top] = ['', '']
    const [any] = b(r).cards
    const letters = any ? (size ??= cardSize(any, r.cards)) : 14
    // The one that is picked is on top of the others.
    const order = [0, 1, 2, 3].sort((x, y) => Number(x === w.card) - Number(y === w.card))
    for (const i of order) {
      const [at, it] = [b(r).cards[i], r.cards[i]]
      if (!at || !it) continue
      const moved = shift('card', i, at)
      const down = s.held?.what === 'card' && s.held.i === i && !s.held.far
      const k = s.lit[i] ?? 0
      if (!moved) {
        out += card(down ? { ...at, y: at.y - 2 } : at, it, k, letters, down ? 0.4 : 0)
        continue
      }
      // Its place is kept.
      out += box(at.x, at.y, at.w, at.h, 11, {
        fill: 'rgba(40,25,50,.08)',
        ink: 'rgba(51,41,74,.4)',
        w: 2,
        more: 'stroke-dasharray="7 7"',
      })
      const m = middle(moved)
      const big = s.held ? 1.05 : 1 + 0.05 * (s.back?.k ?? 0)
      top += put(
        m.x,
        m.y,
        big,
        card({ x: -at.w / 2, y: -at.h / 2, w: at.w, h: at.h }, it, k, letters, 1),
      )
    }
    b(r).bags.forEach(({ by, at }, i) => {
      const moved = shift('bag', i, at)
      if (moved && s.held?.what === 'bag') top += bagArt(moved, by, true, 3, 'bag')
    })
    paint(on.cards, out)
    paint(on.top, top)
  }
  function drawPaper(): void {
    const go = s.show
    const at = p().paper
    const g = growing()
    const f = fixing()
    let out = sheet(at)
    if (s.held?.what === 'card' && s.held.far)
      out += box(at.x - 1, at.y - 1, at.w + 2, at.h + 2, 13, {
        ink: GOLD,
        w: s.held.over ? 6 : 3.4,
        more: 'stroke-dasharray="10 8"',
      })
    const gone = go ? clamp(1 - go.turn * 2, 0, 1) : 1
    if (g)
      out += see(
        gone,
        patch(
          sheetNow(g.r),
          goalNow(g.r, sheetNow(g.r).gives),
          g.w.start,
          g.r.bed === 'bags',
          g.w.start > 0 && g.w.card !== null,
        ),
      )
    if (f)
      out += see(
        gone,
        label(l(f.r), f.r, f.w, s.pop, s.held?.what === 'number' ? s.held.which : null),
      )
    if (go && s.came && s.round) {
      const { result, sum, goal, right } = s.came
      const rule = f
        ? { start: f.w.start, season: s.came.season }
        : s.round.kind === 'grow'
          ? s.round.rule
          : null
      if (rule)
        out += see(
          clamp(go.turn * 2 - 1, 0, 1),
          written(p(), {
            rule,
            turned: s.round.kind === 'grow' && s.round.turned,
            label: f !== null,
            mine: right || f ? null : s.came.follows,
            seasons: s.round.seasons,
            sum,
            goal,
            grown: go.grown,
            why: go.why,
            right,
            look:
              right || f
                ? []
                : result === 'start'
                  ? ['start']
                  : result === 'both'
                    ? ['start', 'by']
                    : ['by'],
          }),
        )
    }
    paint(on.paper, out)
  }
  function drawField(): void {
    const go = s.show
    const f = fixing()
    if (!f && !go) {
      paint(on.field, '')
      return
    }
    if (!f && go && go.split > 0) beds = null
    const real = f ? bedsOf(f.r.grew.start, f.r.grew.season, f.r.seasons) : []
    const it = s.came
    paint(
      on.field,
      see(
        f ? 1 : ease(go?.turn ?? 0),
        field(rows(), {
          mine: it?.mine ?? real,
          grown: go?.grown ?? 0,
          does: it?.season ?? { by: 'plus', add: 0 },
          asked: it?.asked ?? real,
          askedDoes: it?.askedSeason ?? f?.r.grew.season ?? { by: 'plus', add: 0 },
          real: f !== null,
          split: ease(go?.split ?? 0),
          straw: f?.r.covered ? 1 - (go?.met ?? 0) : 0,
          met: go?.met ?? 0,
          right: it?.right ?? false,
          calm: shop.calm,
          look: f !== null && it?.right === false,
          heads: f ? [SIGN.byLabel, SIGN.grew] : [SIGN.yours, SIGN.asked],
        }),
      ),
    )
  }
  function draw(now: State): void {
    s = now
    const g = growing()
    const gone = s.show !== null && s.show.turn >= 1
    paint(on.back, g && !gone ? bench(b(g.r)) : '')
    if (g && !gone) {
      drawBed(g.r, g.w)
      drawCards(g.r, g.w)
    } else for (const at of [on.bed, on.cards, on.top]) paint(at, '')
    drawPaper()
    drawField()
  }
  return {
    plan: p,
    bench: b,
    label: l,
    gives: (r) => r.kind === 'grow' && sheetNow(r).gives,
    draw,
    forget() {
      plan = table = paper = tag = beds = stand = size = null
    },
  }
}
