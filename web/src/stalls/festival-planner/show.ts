// What a result shows in Festival Planner (specs/stalls/w04-festival-planner.md §3): the boards with everything on them as long as it is,
// the people who came, and the sum. All of it is worked out from how long it has been going.
import { lerp, type Step } from '../../town-games/stage.ts'
import type { Rect, Shop } from '../shop/kind.ts'
import { confetti, move } from '../shop/look.ts'
import { sprites } from '../town-hall-errands/sprites.ts'
import { marks, scaleOf, under } from './along.ts'
import { between, board, card, CLOSED, sign, slate } from './boards.ts'
import { crowd } from './crowd.ts'
import type { Job, Verdict, Work } from './job.ts'
import { spots, type BoardAt, type Plan } from './plan.ts'
import { goodsShow } from './show-goods.ts'
import { raceShow } from './show-race.ts'
import { stageShow } from './show-stage.ts'
import { sumCard } from './sum.ts'
import { ticket } from './ticket.ts'
import { beat, part, script, smooth, stepsOf, type Script } from './timing.ts'

export interface Showing {
  begin(j: Job, w: Work, v: Verdict, plan: () => Plan): readonly Step[]
  /** The window changed: all of it as it is now. */
  draw(): void
  clear(): void
}

export function makeShow(shop: Shop, root: SVGGElement): Showing {
  const { stage } = shop
  const layer = (): SVGGElement => stage.group(root)
  const [boardG, signG, cardG, backG, midG, markG, frontG, sumG] = [
    layer(),
    layer(),
    layer(),
    layer(),
    layer(),
    layer(),
    layer(),
    layer(),
  ]
  const make = (g: SVGGElement) => sprites(g, (parent) => stage.group(parent))
  const to = { back: make(backG), mid: make(midG), front: make(frontG) }
  const drawn = new WeakMap<Element, string>()
  const put = (g: SVGGElement, svg: string, seen = 1): void => {
    g.style.opacity = seen < 1 ? seen.toFixed(2) : ''
    if (drawn.get(g) === svg) return
    drawn.set(g, svg)
    g.innerHTML = svg
  }
  let now: Script | null = null
  let plan: (() => Plan) | null = null
  let t = 0
  let last: Plan | null = null
  /** The sums, for the plan that is drawn. */
  let cards: readonly { readonly svg: string; readonly h: number }[] | null = null

  /** The boards where they are at a moment. */
  function boardsAt(p: Plan, k: number): readonly BoardAt[] {
    const [a, b] = p.boards
    const { after } = p
    if (after)
      return p.boards.map((at, i) => {
        const to = after[i] ?? at
        const mix = (r: Rect, q: Rect): Rect => ({
          x: lerp(r.x, q.x, k),
          y: lerp(r.y, q.y, k),
          w: lerp(r.w, q.w, k),
          h: lerp(r.h, q.h, k),
        })
        return {
          ...to,
          all: mix(at.all, to.all),
          in: mix(at.in, to.in),
          sign: mix(at.sign, to.sign),
        }
      })
    if (!now || !a || !b || !p.card || b.all.y <= a.all.y) return p.boards
    // One over the other they go up to where the card was, and come apart for what is written under the first.
    const up = (p.card.y - a.sign.y) * k
    const foot = a.all.y + a.all.h + (under(now, a, 0, p.dp) + 5) * p.dp
    const by = up + Math.max(0, foot - b.sign.y) * k
    const shift = (at: BoardAt, dy: number): BoardAt => {
      const down = (r: Rect): Rect => ({ ...r, y: r.y + dy })
      return { ...at, all: down(at.all), in: down(at.in), sign: down(at.sign) }
    }
    return [shift(a, up), shift(b, by)]
  }
  function frame(): void {
    if (!now || !plan) return
    const p = plan()
    if (p !== last) {
      for (const s of Object.values(to)) s.clear()
      last = p
      cards = null
    }
    const { dp } = p
    const { j } = now
    const view = shop.at().view
    const goods = j.unit !== 'min' && j.kind !== 'race'
    const go = smooth(part(t, now.go))
    const boards = boardsAt(p, go)
    const low = p.how === 'low'
    // Where the boards end up, and not where they are on the way.
    const stood = boardsAt(p, 1)
    for (const s of Object.values(to)) s.begin()
    const up = smooth(part(t, now.curtain))
    const fade = 1 - part(t, { at: 0, for: 0.3 })

    // ── what was there before ──
    if (goods) {
      const seen = 1 - part(t, now.go)
      put(boardG, seen > 0 ? p.boards.map((at) => board(j, at, dp, CLOSED)).join('') : '', seen)
      put(signG, p.boards.map((at) => sign(at, dp)).join(''))
    } else {
      const how = { ...CLOSED, up: Math.round(up * 24) / 24, dark: 0.6, bare: true }
      put(boardG, boards.map((at) => board(j, at, dp, how)).join(''))
      put(
        signG,
        boards.map((at) => sign(at, dp)).join('') +
          (p.between && !p.between.under && (!p.snug || fade > 0) ? between(j, p, '') : ''),
      )
    }
    const stacked = !low && p.boards.length > 1 && stood[1]?.all.x === stood[0]?.all.x
    // On the smallest phones held sideways the slate is where the buttons and the people come.
    const goes = low ? p.snug : stacked
    const kept = goes ? fade : low && t >= now.why.at ? 0 : 1
    const passing = stacked || (p.snug && !low && fade > 0)
    put(
      cardG,
      kept > 0
        ? (p.card ? card(p.card, dp) : '') + slate(p) + (passing ? between(j, p, '') : '')
        : '',
      kept,
    )

    // ── the tickets go to their places ──
    const paper =
      goods || j.kind === 'race'
        ? 1 - part(t, { at: 0.35, for: 0.4 })
        : 1 - part(t, { at: 0.95, for: 0.3 })
    if (paper > 0)
      j.boards.forEach((_, b) => {
        const at = boards[b]
        if (!at) return
        const sc = scaleOf(now as Script, at, b, dp)
        const row = (now as Script).w.on[b] ?? []
        const s = spots(p, j, b, row.length, (now as Script).w.before)
        let k = 0
        for (const q of (now as Script).turns.filter((c) => c.b === b)) {
          const from = q.i === null ? s.pin : s.at[k++]
          const f = q.i === null ? p.pin : p.faces[q.i]
          if (!from || !f) continue
          const g = goods || j.kind === 'race' ? 0 : go
          const r = {
            x: from.x + (sc.x + q.from * sc.z - from.x) * g,
            w: from.w + (q.n * sc.z - from.w) * g,
          }
          to.mid.put(
            `ticket${String(b)}:${String(q.i)}`,
            r.x,
            at.in.y,
            ticket(f, Math.max(20 * dp, r.w), from.h, p.style, q.i === null ? 'home' : 'here'),
            1,
            0,
            paper,
          )
        }
      })
    if (fade > 0)
      p.homes.forEach((r, i) => {
        const f = p.faces[i]
        if (f && !now?.w.on.some((b) => b.includes(i)))
          to.back.put(
            `home${String(i)}`,
            0,
            0,
            move(r.x, r.y, ticket(f, r.w, r.h, p.style, 'home')),
            1,
            0,
            fade,
          )
      })

    // ── the result itself ──
    const bottom = view.bottom - (view.safe.bottom + (low ? 4 : 8)) * dp
    const floor = low ? bottom : p.floor
    const right = view.right - (view.safe.right + 304) * dp
    const left = p.boards[0]?.all.x ?? 0
    const low1 = Math.max(
      ...stood.map(
        (at, b) => at.all.y + at.all.h + (goods ? 0 : under(now as Script, at, b, dp)) * dp,
      ),
    )
    const wide = low ? right - left : Math.max(...boards.map((at) => at.all.x + at.all.w)) - left
    const sum = part(t, now.why)
    // Beside the stage in a low window, under each of two that are beside each other, and else under all of it.
    const size = (low ? 20 : 21) * dp
    const under1 = {
      x: left,
      y: low1 + 6 * dp,
      w: wide,
      h: Math.max(60 * dp, p.floor - low1 - 8 * dp),
    }
    const [a, c] = stood
    cards ??=
      low || goods || !a || !c || c.all.y > a.all.y
        ? [
            sumCard(
              now,
              j.boards.map((_, b) => b),
              low ? 'over' : 'before',
              low
                ? p.sum
                : goods
                  ? // Clear of the buttons, where those are at its side.
                    {
                      ...under1,
                      y: p.floor - 66 * dp,
                      h: 66 * dp,
                      w: p.floor > p.corner.y ? Math.min(wide, right - left) : wide,
                    }
                  : under1,
              dp,
              size,
              !low,
            ),
          ]
        : stood.map((at, b) =>
            sumCard(
              now as Script,
              [b],
              'none',
              { ...under1, x: at.all.x, w: at.all.w },
              dp,
              size,
              true,
            ),
          )
    const deep = Math.max(...cards.map((q) => q.h))
    if (goods) {
      const top = p.boards[0]?.all.y ?? 0
      const r = low
        ? p.snug
          ? { x: left, y: top, w: p.sum.x - left - 8 * dp, h: p.sum.y + p.sum.h - top }
          : { x: left, y: top, w: right - left, h: bottom - top - 2 * dp }
        : { x: left, y: top, w: wide, h: p.floor - 76 * dp - top }
      goodsShow(now, p, r, t, to)
      put(markG, '')
    } else {
      if (j.kind === 'race') raceShow(now, p, boards, t, to)
      else stageShow(now, p, boards, t, to)
      put(markG, boards.map((at, b) => marks(now as Script, at, b, t, dp)).join(''))
      const sad = now.ends.some((e) => t >= e.at + 0.1 && e.end !== 'just')
      const joy = now.joy ? part(t, now.joy) : 0
      const free = floor - low1 - (low ? 3 * dp : deep + 14 * dp)
      // Where the sum needs all the room there is, they go home when it comes.
      const stay = free >= 50 * dp
      const rows = Math.min(100 * dp, stay ? free : Math.max(58 * dp, floor - low1 - 6 * dp))
      // They stand clear of the buttons, where those are at their side.
      const room = floor > p.corner.y ? Math.min(wide, right - left) : wide
      crowd(to.back, { x: left + 6 * dp, y: floor - rows, w: room - 12 * dp, h: rows }, dp, {
        up: smooth(part(t, { at: 0.3, for: 0.5 })),
        feel: joy > 0 ? 'glad' : sad ? 'sad' : 'calm',
        beat: joy > 0 && joy < 1 ? beat(t) : 0,
        fling: joy,
        seen: stay ? 1 : 1 - sum,
      })
    }
    if (now.joy) {
      const joy = part(t, now.joy)
      if (joy > 0 && joy < 1)
        to.front.put(
          'paper',
          shop.at().play.x + shop.at().play.w / 2,
          floor,
          confetti(joy, shop.at().play.w, floor - view.top),
          1,
        )
    }
    put(sumG, sum > 0 ? cards.map((q) => q.svg).join('') : '', sum)
    for (const s of Object.values(to)) s.end()
  }
  return {
    begin(j, w, v, at) {
      now = script(j, w, v)
      plan = at
      t = 0
      return stepsOf(
        now,
        (at1) => {
          t = at1
          frame()
        },
        shop.play,
      )
    },
    draw: frame,
    clear() {
      now = null
      last = null
      for (const s of Object.values(to)) s.clear()
      for (const g of [boardG, signG, cardG, markG, sumG]) put(g, '')
    },
  }
}
