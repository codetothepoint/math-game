// Slide Repair on the keys, and for a screen reader (SH-33): where each key is, and what it is called.
import type { Key, Point } from '../../town-games/stage.ts'
import type { Rect, Shop } from '../shop/kind.ts'
import type { Desk } from './desk.ts'
import { go, knobOf } from './ground.ts'
import { rect } from './plan.ts'
import * as w from './rounds.ts'
import { gripAt } from './scene.ts'
import { spotOf } from './spots.ts'
import { knobAt } from './tool.ts'
import { NAME } from './words.ts'

/** Makes them all; what it answers puts them in their places. */
export function keysOf(shop: Shop, desk: Desk): () => void {
  const { stage } = shop
  const { d, now, made, p, live, corners, step } = desk
  const { dock, turnTo, nextSide, tapPiece, turnTab, pull, nudge } = desk
  const key = (press: () => void): Key => stage.key('', press)
  const layKeys = [0, 1].map((i) =>
    key(() => {
      dock(i)
    }),
  )
  const turnKey = key(() => {
    nextSide()
  })
  const onKey = key(() => {
    turnTo(d.tool.turn + step(), false)
  })
  const backKey = key(() => {
    turnTo(d.tool.turn - step(), false)
  })
  const pieceKeys = [0, 1, 2, 3, 4, 5].map((i) =>
    key(() => {
      tapPiece(i)
    }),
  )
  const tabKeys = [0, 1].map((i) =>
    key(() => {
      turnTab(i === 1)
    }),
  )
  const flatKey = key(() => {
    pull(made().steep - 5)
  })
  const steepKey = key(() => {
    pull(made().steep + 5)
  })
  const lessKey = key(() => {
    nudge(-1)
  })
  const moreKey = key(() => {
    nudge(1)
  })
  function placeKeys(): void {
    const [s, m, q] = [now(), made(), p()]
    const live1 = live()
    const set = (
      k: Key,
      r: Rect | null | undefined,
      name: string,
      down?: boolean,
      can = true,
    ): void => {
      k.node.hidden = !live1 || !r
      k.on(live1 && !!r && can)
      if (r) k.at(r.x, r.y, r.w, r.h)
      k.name(name)
      if (down !== undefined) k.pressed(down)
    }
    const yard = !m.bench
    const g = q.ground
    const about = (c: Point, r: number): Rect => rect(c.x - r, c.y - r, r * 2, r * 2)
    layKeys.forEach((k, i) => {
      set(k, yard && corners()[i] ? about(spotOf(g, i), 26) : null, NAME.lay(s, i), d.on === i)
    })
    const t = knobAt(d.tool, g.r)
    set(turnKey, yard ? about(t, knobOf(g.r).r) : null, NAME.turn, undefined, d.on !== null)
    set(onKey, yard ? about(go(d.tool, d.tool.turn + 60, g.r * 0.6), 24) : null, NAME.on)
    set(backKey, yard ? about(go(d.tool, d.tool.turn + 120, g.r * 0.6), 24) : null, NAME.back)
    pieceKeys.forEach((k, i) => {
      set(k, yard ? q.on.cards[i] : null, NAME.piece(s.rack[i] ?? 0), m.picks.includes(i))
    })
    tabKeys.forEach((k, i) => {
      set(k, q.on.tabs?.[i as 0 | 1], NAME.tabs[i] ?? '', m.bench === (i === 1))
    })
    const grip1 = s.job === 'build' ? gripAt(g, s) : null
    const [least, most] = w.tilts(s)
    const beside = (by: number): Rect | null =>
      grip1 &&
      (s.pull === 'foot'
        ? about({ x: grip1.x + by * 30, y: grip1.y }, 24)
        : about({ x: grip1.x, y: grip1.y - by * 30 }, 24))
    set(flatKey, beside(-1), NAME.flatter, undefined, m.steep > least)
    set(steepKey, beside(1), NAME.steeper, undefined, m.steep < most)
    set(lessKey, m.bench ? q.on.less : null, NAME.less, undefined, m.bend > w.TIGHTEST)
    set(moreKey, m.bench ? q.on.more : null, NAME.more, undefined, m.bend < w.STRAIGHT)
  }

  return placeKeys
}
