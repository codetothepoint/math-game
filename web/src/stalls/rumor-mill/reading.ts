// RM-43: what stands beside the open calculator where there is no room for the cards with all their places: only the two rules, or
// the tables of level 3, with every event on the tray. Taking a ticket up puts the calculator away.
import { PANEL } from '../calculator/calculator.ts'
import { chipWide } from '../shop/board.ts'
import type { Rect } from '../shop/kind.ts'
import { wide } from '../shop/pen.ts'
import { fitScript } from '../shop/script.ts'
import type { CardPlan, Frame } from './plan.ts'
import type { Job } from './rounds.ts'
import { rowsOfRule, type RuleHow } from './rule.ts'
import { SIGN, tableOf } from './words.ts'

export interface Reading {
  /** What the calculator opens in. It is as big as the calculator where that gives of its own size. */
  readonly room: Rect
  readonly boxes: readonly [Rect, Rect]
  /** Low cards, which have only the name and the rule. */
  readonly strips: boolean
  /** Where the tickets lie, or the calendar hangs; or null for where they always do. */
  readonly tray: Rect | null
  /** The calculator's button is under what stands there: it is closed by its own cross. */
  readonly hides: boolean
}
const clamp = (v: number, a: number, b: number): number => Math.max(a, Math.min(b, v))
const rect = (x: number, y: number, w: number, h: number): Rect => ({ x, y, w, h })
/** What is left clear beside the calculator. */
const CLEAR = 8
/** The least that it gives its own size up to: in a wide window its width, and in one held upright its height. */
const LEANEST = 284
const LOWEST = 224
/** Beside it a card is this wide at least, and wants to be so wide. */
const NARROW = 150
const FAIR = 176
/** A strip with its name over its rule, and the tray's height with tickets, and with their tags over them. */
const TWO = 47
const TICKET = 50
const TAGGED = 68

const over = (r: Rect, gap: number): readonly [Rect, Rect] => {
  const h = (r.h - gap) / 2
  return [rect(r.x, r.y, r.w, h), rect(r.x, r.y + h + gap, r.w, h)]
}

/** Null in the lowest phone on its side with a notch, where the calculator lies over the cards. */
export function reading(frame: Frame, job: Job, dp: number): Reading | null {
  const { scene, paper, up, inside } = frame
  const [pw, ph] = [PANEL.w * dp, PANEL.h * dp]
  const send = job.kind === 'send'
  if (up) {
    // The calculator, the two rules, and the tickets.
    const all = paper.y + paper.h - scene.y
    const h = clamp(all - CLEAR - (send ? 166 : 104) * dp, LOWEST * dp, ph)
    const left = all - h - CLEAR
    // With room over them for which way each was sent, where that can be.
    const deep = send ? (left >= 144 ? clamp(left * 0.36, TAGGED, 84) : TICKET) : 0
    const y = scene.y + h + CLEAR
    const rules = left - (send ? deep + 6 : 0)
    return {
      room: rect(scene.x, scene.y, scene.w, h < ph ? h : all),
      boxes: over(rect(scene.x, y, scene.w, rules), 4),
      strips: true,
      tray: send ? rect(paper.x, y + rules + 6, paper.w, left - rules - 6) : rect(paper.x, y, 0, 0),
      hides: false,
    }
  }
  if (frame.shape !== 'wide' && scene.h < 215) {
    // In the smallest square one the calculator has the paper's height as well, and the tickets lie under it.
    const all = paper.y + paper.h - scene.y
    const w = Math.min(pw, paper.w)
    const h = Math.min(ph, all - (send ? CLEAR + 56 * dp : 0))
    const y = scene.y + h + CLEAR
    return {
      room: rect(scene.x, scene.y, w, h),
      boxes: over(rect(scene.x + w + CLEAR, scene.y, scene.w - w - CLEAR, scene.h), CLEAR),
      strips: false,
      tray: rect(scene.x, y, send ? w : 0, send ? scene.y + all - y : 0),
      hides: false,
    }
  }
  const w = clamp(scene.w - CLEAR - FAIR * dp, LEANEST * dp, pw)
  if (scene.w - w - CLEAR >= NARROW * dp)
    return {
      room: w < pw ? rect(scene.x + scene.w - w, scene.y, w, scene.h) : scene,
      boxes: over(rect(scene.x, scene.y, scene.w - w - CLEAR, scene.h), CLEAR),
      strips: false,
      tray: null,
      hides: false,
    }
  // The calculator has all of the cards' place, and the rules a part of the tickets'.
  const least = 2 * TWO + 5 + 6 + (send ? 54 : 0)
  if (!inside || paper.h < least) return null
  const spare = paper.h - least
  const rules = 2 * TWO + 5 + Math.min(spare * 0.35, 30)
  const y = paper.y + rules + 6
  const under = paper.y + paper.h - y
  return {
    room: scene,
    boxes: over(send || under >= 76 ? { ...paper, h: rules } : paper, 5),
    strips: true,
    tray: send || under >= 76 ? rect(paper.x, y, paper.w, under) : rect(paper.x, y, 0, 0),
    hides: true,
  }
}

/** The name and the rule in a low card: beside each other, or one over the other where that is too long. */
export function strip(box: Rect, job: Job): CardPlan {
  const pad = box.h < 44 ? 4 : 5
  const table = job.level === 3
  const size = clamp(box.h * 0.27, 14.5, 18)
  // Both cards are set alike, so that the two rules stand under each other.
  const name = Math.max(...([0, 1] as const).map((c) => wide(SIGN.card(job, c), size)))
  const plan = (rule: Rect, how: RuleHow, y: number): CardPlan => ({
    box,
    title: { x: box.x + pad + 5, y, size },
    says: null,
    picture: null,
    rule,
    how,
    slots: [],
  })
  const fits = (w: number, how: RuleHow): boolean =>
    table
      ? job.ways.every((way) =>
          tableOf(way).every(
            (t, i) => chipWide(String(i + 1), 12) + 4 + wide(t.text, 13) < w / 3 - 6,
          ),
        )
      : job.ways.every((way) => fitScript(rowsOfRule(way, how), { w: w - 12 }, 16, 8) >= 14)
  const x = box.x + pad + 5 + name + 9
  const beside = rect(x, box.y + pad, box.x + box.w - pad - x, box.h - 2 * pad)
  const mid = box.y + box.h / 2
  if (fits(beside.w, 'one')) return plan(beside, 'one', mid)
  if (box.h < TWO || (!table && fits(beside.w, 'short'))) return plan(beside, 'short', mid)
  const top = size + 3
  const under = rect(box.x + pad, box.y + top, box.w - 2 * pad, box.h - top - 4)
  return plan(under, fits(under.w, 'one') ? 'one' : 'short', box.y + 3 + size / 2)
}
