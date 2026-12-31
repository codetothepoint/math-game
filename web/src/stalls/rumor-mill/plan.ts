// Where everything is in the Rumor Mill, for any window (specs/stalls/w09-rumor-mill.md §6): the two cards, the tickets, the slider
// of level 5, and the graph and the list that take their places.
import type { View } from '../../town-games/stage.ts'
import type { Rect, Shape } from '../shop/kind.ts'
import { wide } from '../shop/pen.ts'
import { fitScript } from '../shop/script.ts'
import { splitOf, type Split } from '../shop/split.ts'
import type { Job } from './rounds.ts'
import { ruleScript, type RuleHow } from './rule.ts'
import { SIGN } from './words.ts'
import type { Card } from './work.ts'

export interface CardPlan {
  readonly box: Rect
  readonly title: { readonly x: number; readonly y: number; readonly size: number }
  /**
   * What it does, or what its table counts, a line each, with the middle of the first at y. None where there is no room: a rule says
   * the same.
   */
  readonly says: {
    readonly lines: readonly string[]
    readonly x: number
    readonly y: number
    readonly size: number
    readonly step: number
  } | null
  readonly picture: Rect | null
  /** The rule's paper, or the table's (RM-22). */
  readonly rule: Rect
  readonly how: RuleHow
  readonly slots: readonly Rect[]
}
export interface Slider {
  readonly box: Rect
  readonly from: number
  readonly to: number
  /** The middle of the rail, of the numbers under it, and of the day over the knob. */
  readonly rail: number
  readonly numbers: number
  /** The numbers' letters, and where "day" before them starts. */
  readonly size: number
  readonly axis: number
  readonly says: number
  readonly knob: number
}
export interface Plan extends Frame {
  readonly cards: readonly [CardPlan, CardPlan]
  /** The tickets' tray, or what the page of the calendar hangs in (RM-24). */
  readonly tray: Rect
  /** The words over the tickets. */
  readonly head: { readonly x: number; readonly y: number; readonly size: number }
  /** Each ticket's own place on the tray. */
  readonly homes: readonly Rect[]
  readonly slider: Slider | null
  readonly graph: Rect
  readonly list: Rect
}
const FINGER = 48

const clamp = (v: number, a: number, b: number): number => Math.max(a, Math.min(b, v))
const rect = (x: number, y: number, w: number, h: number): Rect => ({ x, y, w, h })
const end = (r: Rect): number => r.y + r.h

function cardOf(box: Rect, job: Job, card: Card): CardPlan {
  const send = job.kind === 'send'
  const pad = box.w < 200 ? 7 : 10
  const gap = box.w < 330 ? 5 : 7
  const table = job.level === 3
  const cols = (box.w >= 290 && box.h < 260) || box.h < 190 ? 4 : 2
  const rows = send ? 4 / cols : 0
  const k = clamp(Math.min(box.w / 300, box.h / (!send ? 178 : cols === 4 ? 225 : 300)), 0.8, 1.35)
  const [title, size] = [Math.max(16, 19 * k), Math.max(box.w < 200 ? 13 : 14, 14.5 * k)]
  const all = SIGN.says(job, card)
  // The two cards stand side by side, so they have their rows at the same heights.
  const longest = Math.max(...([0, 1] as const).map((c) => SIGN.says(job, c).length))
  const step = size * 1.26
  const top = pad + title * 1.08
  const inner = box.w - 2 * pad
  const narrow =
    !table &&
    box.w < 240 &&
    job.ways.some((w) => fitScript([ruleScript(w)], { w: inner - 14 }, 16, 10) < 15.5)
  const usual = narrow ? 64 : clamp(box.h * (send ? 0.17 : 0.3), 36, 58 * k) * (table ? 1.35 : 1)
  const least = send ? rows * FINGER + (rows - 1) * gap + gap : 0
  // Where not all of it has room the words go first, since the rule says the same, and then the name's own row.
  const need = (n: number): number => top + n * step + 5 + usual + least + pad
  const bare = need(longest) > box.h
  const lines = bare ? [] : all
  const head = top + (bare ? 0 : longest * step) + 5
  const high = bare && narrow ? Math.min(82, usual + box.h - need(0)) : usual
  const name = wide(SIGN.card(job, card), title)
  const slotsAt = (y: number, h: number): Rect[] =>
    send
      ? [0, 1, 2, 3].map((i) => {
          const w = (inner - gap * (cols - 1)) / cols
          return rect(
            box.x + pad + (i % cols) * (w + gap),
            y + Math.floor(i / cols) * (h + gap),
            w,
            h,
          )
        })
      : []
  if (need(0) > box.h || (bare && !narrow && cols === 4)) {
    // The rule is beside the name, and has all there is to know in it.
    const deep = send ? clamp(box.h - 2 * pad - gap - FINGER, 30, 52) : box.h - 2 * pad
    const left = box.x + pad + 2
    const mid = box.y + pad + deep / 2
    // What the table counts is under the name in two rows, or after it; the lowest window of all has no room for it.
    const [counts = '', small] = [table ? all[0] : '', 13]
    const rows1 = counts.split(/ (?=so )/)
    const under = table && deep >= 46
    const after = table && !under && inner - name - 18 - wide(counts, small) >= 220
    const x =
      box.x + pad + 12 + (after ? name + 6 + wide(counts, small) : Math.max(name, under ? 48 : 0))
    const slot = box.h - 2 * pad - gap - deep
    return {
      box,
      title: { x: left, y: under ? mid - small * 1.12 : mid, size: title },
      says: under
        ? { lines: rows1, x: left, y: mid + small * 0.2, size: small, step: small * 1.14 }
        : after
          ? { lines: [counts], x: left + name + 8, y: mid + 1, size: small, step: 0 }
          : null,
      picture: null,
      rule: rect(x, box.y + pad, box.x + box.w - pad - x, deep),
      how: job.ways.some(
        (w) => fitScript([ruleScript(w)], { w: box.x + box.w - pad - x - 12 }, 15, 8) < 13.5,
      )
        ? 'short'
        : 'one',
      slots: slotsAt(box.y + pad + deep + gap, slot),
    }
  }
  const most = cols === 4 ? 78 : clamp(box.h * 0.235, FINGER, 100)
  const slot = send ? Math.min(most, (box.h - head - high - pad - gap * rows) / rows) : 0
  const slots = send ? rows * slot + (rows - 1) * gap : 0
  const first = box.y + box.h - pad - slots
  const rule = rect(box.x + pad, first - (send ? gap : 0) - high, inner, high)
  // The picture has what the words leave of the head: under them in a card high enough for that, and else beside them.
  const under = box.y + head + 4
  const from = Math.max(name, ...lines.map((t) => wide(t, size) * 0.97)) + 12
  const picture =
    rule.y - under > 96
      ? rect(box.x + pad, under, inner, rule.y - under - 6)
      : rect(box.x + pad + from, box.y + pad - 2, inner - from, rule.y - box.y - pad - 3)
  return {
    box,
    title: { x: box.x + pad + 3, y: box.y + pad + title * 0.56, size: title },
    says: lines.length
      ? { lines, x: box.x + pad + 3, y: box.y + top + step * 0.56, size, step }
      : null,
    picture: picture.w >= 66 && picture.h >= 44 ? picture : null,
    rule,
    how: narrow ? 'two' : 'one',
    slots: slotsAt(first, slot),
  }
}
function homesOf(area: Rect): Rect[] {
  const cols = area.w / area.h > 2.4 ? 4 : area.w / area.h < 0.72 && area.h > 420 ? 1 : 2
  const gap = area.w < 260 || area.h < 100 ? 6 : 13
  const [w, h] = [area.w / cols, area.h / (4 / cols)]
  const high = Math.min(h - gap, cols === 1 ? 112 : 92)
  const wide1 = Math.min(w - gap, cols === 1 ? 200 : 134, high * 2.1)
  return [0, 1, 2, 3].map((i) =>
    rect(
      area.x + ((i % cols) + 0.5) * w - wide1 / 2,
      area.y + (Math.floor(i / cols) + 0.5) * h - high / 2,
      wide1,
      high,
    ),
  )
}
function sliderOf(box: Rect, last: number): Slider {
  const knob = Math.min(24, box.w / 14)
  const size = Math.min(16, Math.max(13, box.h * 0.15))
  const axis = box.x + 8
  return {
    box,
    size,
    axis,
    from: axis + wide(SIGN.axis, size) + 7 + wide('1', size) / 2,
    to: box.x + box.w - 32,
    rail: box.y + box.h * 0.54,
    numbers: box.y + box.h - Math.max(13, box.h * 0.15),
    says: box.y + box.h * 0.17,
    knob: last > 14 ? Math.min(knob, 22) : knob,
  }
}

/** What the frame round the shop has to know, which is the same in every round (../shop/kind.ts `Place`). */
export interface Frame extends Split {
  /** Everything is one under the other. */
  readonly up: boolean
}
export function frameOf(view: View, shape: Shape): Frame {
  const { dp } = view
  const across = view.right - view.left - (view.safe.left + view.safe.right) * dp
  const split = splitOf(view, shape, {
    deep: shape === 'tall' ? [0.15, 104, 132] : [0.21, 112, 180],
    // In the smallest window with a notch the cards need what the tickets can spare.
    ...(across < 500 ? { col: [0.3, 204, 360] as const } : {}),
  })
  return { ...split, up: shape === 'tall' }
}

export function planOf(view: View, shape: Shape, job: Job): Plan {
  const frame = frameOf(view, shape)
  const { scene, paper, up } = frame
  const send = job.kind === 'send'
  // Two cards with room for four tickets don't fit side by side in the smallest windows either.
  const stack = up || scene.w < 290 || (send && scene.h < 215)
  const gap = 8
  const deep = send ? 0 : clamp(scene.h * 0.34, 96, 150)
  const cards = scene.h - (send ? 0 : deep + gap)
  const boxes: readonly [Rect, Rect] = stack
    ? [
        rect(scene.x, scene.y, scene.w, (cards - gap) / 2),
        rect(scene.x, scene.y + (cards + gap) / 2, scene.w, (cards - gap) / 2),
      ]
    : [
        rect(scene.x, scene.y, (scene.w - gap) / 2, cards),
        rect(scene.x + (scene.w + gap) / 2, scene.y, (scene.w - gap) / 2, cards),
      ]
  // The list needs more room than the tickets did.
  const deeper = up
    ? clamp((end(paper) - scene.y) * 0.36, 146, 224)
    : paper.w < 440
      ? Math.max(paper.h, 150)
      : paper.h
  return {
    ...frame,
    cards: [cardOf(boxes[0], job, 0), cardOf(boxes[1], job, 1)],
    tray: paper,
    head: { x: paper.x + paper.w / 2, y: paper.y + 19, size: paper.w < 300 ? 17 : 18 },
    homes: homesOf(rect(paper.x + 4, paper.y + 30, paper.w - 8, paper.h - 34)),
    slider: send ? null : sliderOf(rect(scene.x, end(scene) - deep, scene.w, deep), job.last),
    graph:
      shape === 'wide'
        ? scene
        : rect(scene.x, scene.y, scene.w, end(paper) - deeper - 10 - scene.y),
    list: shape === 'wide' ? paper : rect(paper.x, end(paper) - deeper, paper.w, deeper),
  }
}
