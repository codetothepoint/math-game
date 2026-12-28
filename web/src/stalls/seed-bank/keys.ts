// The Seed Bank by keyboard and by ear (specs/stalls/w09-seed-bank.md SB-41): the bed is a slider, and all the rest are buttons.
import type { Key, Stage } from '../../town-games/stage.ts'
import type { Rect } from '../shop/kind.ts'
import { FULL } from './grow.ts'
import type { Label } from './paper.ts'
import type { Bench } from './plan.ts'
import type { Fix, Grow } from './rounds.ts'
import {
  canBag,
  canTurn,
  plant,
  room,
  type Beans,
  type FixWork,
  type GrowWork,
  type Which,
} from './work.ts'
import { NAME } from './words.ts'

/** What the keys do, and what they are about. */
export interface Doing {
  readonly live: () => boolean
  /** Whether there is anything to press: not once the seasons go by. */
  readonly open: () => boolean
  readonly growing: () => { readonly r: Grow; readonly w: GrowWork } | null
  readonly fixing: () => { readonly r: Fix; readonly w: FixWork } | null
  setBed(next: GrowWork): void
  pressBag(i: number): void
  pick(i: number): void
  choose(which: Which): void
  turnBy(by: 1 | -1): void
}
export interface Keys {
  /** Says what each is now. */
  name(): void
  place(bench: (r: Grow) => Bench, label: (r: Fix) => Label): void
}
export function makeKeys(stage: Stage, of: Doing): Keys {
  const live = (act: () => void) => (): void => {
    if (of.live()) act()
  }
  const bedKey = stage.key(
    NAME.bed,
    live(() => {
      const g = of.growing()
      if (g) of.setBed(plant(g.r, g.w, g.w.start < room(g.r) ? g.w.start + 1 : 0))
    }),
  )
  bedKey.node.setAttribute('role', 'slider')
  bedKey.node.setAttribute('aria-valuemin', '0')
  bedKey.node.addEventListener('keydown', (e) => {
    const by = {
      ArrowLeft: -1,
      ArrowDown: -1,
      ArrowRight: 1,
      ArrowUp: 1,
      PageUp: 10,
      PageDown: -10,
    }[e.key]
    const to = { Home: 0, Delete: 0, Backspace: 0, End: FULL }[e.key]
    if ((by === undefined && to === undefined) || e.ctrlKey || e.metaKey || e.altKey) return
    e.preventDefault()
    const g = of.growing()
    if (!g || !of.live()) return
    const step = by && Math.abs(by) === 10 && g.r.bed === 'holes' ? Math.sign(by) * 2 : (by ?? 0)
    of.setBed(plant(g.r, g.w, to ?? g.w.start + step))
    stage.wake()
  })
  const BAGS: readonly Beans[] = [10, 1, -10, -1]
  const bagKeys = BAGS.map((by, i) =>
    stage.key(
      NAME.bag(by),
      live(() => {
        of.pressBag(i)
      }),
    ),
  )
  const cardKeys = [0, 1, 2, 3].map((i) =>
    stage.key(
      '',
      live(() => {
        of.pick(i)
      }),
    ),
  )
  const numberKeys = (['start', 'by'] as const).map((which) => ({
    which,
    key: stage.key(
      '',
      live(() => {
        of.choose(which)
      }),
    ),
  }))
  const turnKeys = ([-1, 1] as const).map((by) => ({
    by,
    key: stage.key(
      by > 0 ? NAME.up : NAME.down,
      live(() => {
        of.turnBy(by)
      }),
    ),
  }))
  const there = (key: Key, yes: boolean): void => {
    key.node.hidden = !yes
  }
  function name(): void {
    const g = of.growing()
    const f = of.fixing()
    // Once the seasons go by there is nothing left to press here.
    const now = of.open()
    there(bedKey, now && g !== null)
    if (g) {
      const { node } = bedKey
      node.setAttribute('aria-valuemax', String(room(g.r)))
      node.setAttribute('aria-valuenow', String(g.w.start))
      node.setAttribute('aria-valuetext', NAME.planted(g.w.start))
    }
    BAGS.forEach((by, i) => {
      const key = bagKeys[i]
      if (!key) return
      there(key, now && g?.r.bed === 'bags')
      key.on(g !== null && canBag(g.r, g.w, by))
    })
    cardKeys.forEach((key, i) => {
      const it = g?.r.cards[i]
      there(key, now && it !== undefined)
      if (!it) return
      key.name(NAME.card(it))
      key.pressed(g?.w.card === i)
    })
    for (const { which, key } of numberKeys) {
      there(key, now && f !== null)
      if (!f) continue
      key.name(NAME.number(which, f.w[which]))
      key.pressed(f.w.picked === which)
    }
    for (const { by, key } of turnKeys) {
      there(key, now && f !== null)
      if (f) key.on(canTurn(f.w, by))
    }
  }
  const put1 = (key: Key | undefined, r: Rect | undefined): void => {
    if (key && r) key.at(r.x, r.y, r.w, r.h)
  }
  function place(bench: (r: Grow) => Bench, label: (r: Fix) => Label): void {
    const g = of.growing()
    const f = of.fixing()
    if (g) {
      const t = bench(g.r)
      put1(bedKey, t.soil)
      t.bags.forEach(({ at }, i) => {
        put1(bagKeys[i], at)
      })
      t.cards.forEach((c, i) => {
        put1(cardKeys[i], c)
      })
    }
    if (f) {
      const t = label(f.r)
      for (const { which, key } of numberKeys) put1(key, t.numbers[which])
      for (const { by, key } of turnKeys) put1(key, by > 0 ? t.more : t.less)
    }
  }
  return { name, place }
}
