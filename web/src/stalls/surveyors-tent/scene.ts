// How a round of Surveyor's Tent is drawn while it is played (specs/stalls/w04-surveyors-tent.md SV-01 to SV-08).
import type { Shop } from '../shop/kind.ts'
import { list } from './card.ts'
import type { Sheet } from './sheet.ts'
import { dial, marks as ring, sweep } from './compass.ts'
import { peek, sit } from './dog.ts'
import {
  crossings,
  dots,
  glow,
  grass,
  handle,
  laid as tied,
  MOLE,
  peg,
  reach,
  string,
} from './field.ts'
import { barn, chest } from './finds.ts'
import type { Held, Way } from './hold.ts'
import { landmark } from './landmarks.ts'
import { along, apart, type Spot } from './lay.ts'
import { mole } from './mole.ts'
import { at, name, STRING } from './pen.ts'
import type { Plan } from './plan.ts'
import { pulls, seenChest, settled, STEP, turned, type Find, type Work } from './rounds.ts'
import { WHERE } from './words.ts'

/** What there is to draw. */
export interface Now {
  readonly find: Find
  readonly plan: Plan
  readonly card: Sheet
  readonly work: Work
  readonly active: number
  readonly held: Held | null
  /** Where each string is drawn, on its way to where it is. */
  readonly seen: readonly Way[]
  readonly clock: number
  /** How long the rooster has still to crow, from 1 to 0. */
  readonly crow: number
  /** How long the round has been there without a touch. */
  readonly called: number
}
export interface Scene {
  draw(now: Now): void
  /** Nothing of the round is left under what a result shows. */
  clear(): void
  /** The grass, and the strings that were laid already. */
  ground(now: Now): string
}
const clamp = (v: number, a: number, b: number): number => Math.max(a, Math.min(b, v))

export function makeScene(shop: Shop): Scene {
  const { stage } = shop
  const playG = stage.group()
  const [groundG, dialG, stringG, ringG, markG, glowG, handleG, cardG, dogG] = Array.from(
    { length: 9 },
    () => stage.group(playG),
  ) as [
    SVGGElement,
    SVGGElement,
    SVGGElement,
    SVGGElement,
    SVGGElement,
    SVGGElement,
    SVGGElement,
    SVGGElement,
    SVGGElement,
  ]
  const drawn = new WeakMap<Element, string>()
  /** A layer is only drawn again when what it is made from is different. */
  function once(g: Element, from: readonly unknown[], svg: () => string): void {
    const key = from.join('|')
    if (drawn.get(g) === key) return
    drawn.set(g, key)
    g.innerHTML = svg()
  }

  /** Nothing of the round is left under what a result shows. */
  function clear(): void {
    for (const g of playG.children) {
      drawn.delete(g)
      if (g.firstChild) g.replaceChildren()
    }
  }

  const markAt = (on: Now, i: number): Spot => on.plan.marks[i] ?? { x: 0, y: 0 }
  /** Every string as it stands: pulled, or laid already to the chest that can be seen. */
  const laid = (on: Now, i: number): number | null => {
    const f = on.find
    if (pulls(f, i)) return on.work.at[i] ?? null
    const c = seenChest(f)
    return f.marks[i]?.to[c] ?? null
  }
  function drawGround(on: Now): void {
    const f = on.find
    const { field, marks, chests, mark, chest: chest1, barn: b, mole: hill } = on.plan
    once(groundG, [f.id, f.level, ...Object.values(field), mark], () => {
      const all = [
        ...marks,
        ...chests,
        ...(b ? [{ x: b.x + b.w / 2, y: b.y + b.h / 2 }] : []),
        { x: hill.x, y: hill.y - 20 },
      ]
      const c = chests[seenChest(f)]
      let s = grass(field, all, 46)
      f.marks.forEach((_, i) => {
        const d = laid(on, i)
        const to = c ?? null
        if (pulls(f, i) || d === null || !to) return
        const { far, barn: stop } = reach(on.plan, i, d)
        const from = markAt(on, i)
        const end = stop ? far : apart(from, to) - chest1 - 5
        s += tied(from, d, end, i)
        const e = along(from, d, end)
        if (!stop) s += peg(e.x, e.y)
      })
      // SV-19: what the mole knows already.
      const known = f.job === 'mixed' ? f.marks[0]?.to[1] : null
      if (c && typeof known === 'number') {
        const from = markAt(on, 0)
        s += dots(
          along(from, known, mark + 9),
          along(from, known, apart(from, c) - chest1 - 2),
          MOLE,
        )
      }
      return s
    })
  }
  /** The chest that is in sight. */
  function drawChest(on: Now): string {
    const c = on.plan.chests[seenChest(on.find)]
    return c
      ? at(
          c.x,
          c.y + on.plan.chest * 0.42,
          chest(0, on.find.job === 'mixed' ? '2' : ''),
          on.plan.chest / 30,
        )
      : ''
  }
  function drawCompass(on: Now): void {
    const f = on.find
    const { r } = on.plan
    const m = markAt(on, on.active)
    const mine = on.held?.what === 'string' && on.held.i === on.active
    const d = laid(on, on.active)
    const deg =
      d === null && !mine ? null : pulls(f, on.active) ? turned(on.seen[on.active]?.deg ?? 0) : d
    const lit =
      mine && pulls(f, on.active)
        ? settled(on.held && 'deg' in on.held ? on.held.deg : 0, STEP[on.find.level])
        : null
    once(dialG, [f.id, on.active, deg?.toFixed(1), r, m.x, m.y], () => dial(m.x, m.y, r, deg))
    once(
      ringG,
      [f.id, on.active, deg?.toFixed(1), lit, r, m.x, m.y],
      () => sweep(m.x, m.y, r, deg) + ring(m.x, m.y, r, STEP[on.find.level] === 5 ? 5 : 10, lit),
    )
  }
  function drawStrings(on: Now): void {
    const f = on.find
    const from = on.seen.flatMap((s, i) =>
      pulls(f, i) ? [s.deg.toFixed(2), s.reach.toFixed(1)] : [],
    )
    const { mark, marks, r, barn: b, mole: hill } = on.plan
    once(stringG, [f.id, mark, marks[0]?.x, marks[0]?.y, ...from], () =>
      f.marks
        .map((_, i) =>
          pulls(f, i) ? string(markAt(on, i), on.seen[i]?.deg ?? 0, on.seen[i]?.reach ?? 0, i) : '',
        )
        .join(''),
    )
    const size = r < 58 ? 11.5 : clamp(r * 0.2, 14, 25)
    once(
      markG,
      [
        f.id,
        mark,
        r,
        marks[0]?.x,
        marks[0]?.y,
        on.active,
        on.crow.toFixed(2),
        b?.x,
        hill.x,
        hill.shown,
      ],
      () =>
        drawChest(on) +
        (b ? at(b.x, b.y, barn(b.w, b.h, on.crow)) : '') +
        f.marks
          .map((m, i) =>
            landmark(
              m.kind,
              markAt(on, i).x,
              markAt(on, i).y,
              mark,
              STRING[i] ?? '',
              i === on.active ? r : 0,
              size,
            ),
          )
          .join('') +
        (hill.shown
          ? at(hill.x, hill.y, mole('ask'), hill.k) +
            name(hill.x, hill.y - 54 * hill.k - 11, r < 60 ? 12 : hill.k < 1 ? 13.5 : 14.5, WHERE)
          : ''),
    )
  }
  function drawLive(on: Now): void {
    const f = on.find
    const moving = on.held?.what === 'string'
    const all = moving ? crossings(on.plan, seenAt(on)) : crossings(on.plan, on.work.at)
    // Each is only drawn again when something has changed that can be seen.
    const beat = shop.calm ? 0 : Math.round(Math.sin(on.clock * 4) * 2.4) / 2
    once(glowG, [beat, ...all.flatMap(({ at: a }) => [a.x.toFixed(1), a.y.toFixed(1)])], () =>
      all.map(({ at: a }) => glow(a.x, a.y, beat)).join(''),
    )
    const wave =
      shop.calm || on.called > 9 || on.work.at.some((d) => d !== null)
        ? 0
        : Math.round(Math.max(0, Math.sin(on.called * 3.4)) ** 2 * 8) / 8
    const handles = f.marks.flatMap((_, i) => {
      const s = on.seen[i]
      if (!pulls(f, i) || !s) return []
      const mine = on.held?.what === 'string' && on.held.i === i && on.held.moved
      const a = along(markAt(on, i), s.deg, s.out)
      return [
        {
          i,
          x: a.x,
          y: a.y,
          mine,
          deg: s.deg,
          k: mine ? 1.12 : 1 + (i === on.active ? wave * 0.1 : 0),
        },
      ]
    })
    once(
      handleG,
      handles.flatMap((o) => [o.x.toFixed(1), o.y.toFixed(1), o.mine, o.k]),
      () => handles.map((o) => at(o.x, o.y, handle(o.i, o.mine, o.deg), o.k)).join(''),
    )
  }
  /** Where the strings really are while one is being turned: the held one between its places as well. */
  const seenAt = (on: Now): (number | null)[] =>
    on.work.at.map((d, i) => (on.held?.what === 'string' && on.held.i === i ? on.held.deg : d))
  function drawCard(on: Now): void {
    const f = on.find
    const { card, small, dog } = on.plan
    const roll =
      on.held?.what === 'wheel' ? { mark: on.held.i, by: clamp(on.held.by, -7, 7) } : null
    once(
      cardG,
      [f.id, f.level, ...Object.values(card), ...on.work.wrote, on.active, roll?.by.toFixed(1)],
      () => list(card, on.card, f, small, { work: on.work, active: on.active, roll }),
    )
    const blink = on.clock % 4.3 > 4.15
    once(dogG, [dog.x, dog.y, dog.k, dog.over, blink], () =>
      at(dog.x, dog.y, dog.over ? peek('wait', blink) : sit('wait', 0, blink), dog.k),
    )
  }

  return {
    draw(on) {
      drawGround(on)
      drawStrings(on)
      drawCompass(on)
      drawLive(on)
      drawCard(on)
    },
    clear,
    ground(on) {
      drawn.delete(groundG)
      drawGround(on)
      return groundG.innerHTML
    },
  }
}
