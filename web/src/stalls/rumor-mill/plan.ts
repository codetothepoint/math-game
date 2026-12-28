// Where everything is in the Rumor Mill, for any window (specs/stalls/w09-rumor-mill.md §6): the two cards, the tickets, the slider
// of level 5, the calculator, and the graph and the list that take their places. While the calculator is open the cards make way for
// it (RM-43), and where there is no room for all of them only their rules do (./reading.ts).
import type { View } from '../../town-games/stage.ts'
import { PANEL } from '../calculator/calculator.ts'
import type { Rect, Shape } from '../shop/kind.ts'
import { wide } from '../shop/pen.ts'
import { fitScript } from '../shop/script.ts'
import { splitOf, type Split } from '../shop/split.ts'
import { reading, strip } from './reading.ts'
import type { Job } from './rounds.ts'
import { ruleScript, type RuleHow } from './rule.ts'
import { SIGN } from './words.ts'
import type { Card } from './work.ts'

export interface CardPlan {
  readonly box: Rect
  readonly title: { readonly x: number; readonly y: number; readonly size: number }
  /** What it does, a line each, with the middle of the first at y. None where there is no room: the rule says the same. */
  readonly says: { readonly y: number; readonly size: number; readonly step: number } | null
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
  readonly says: number
  readonly knob: number
}
export interface Plan extends Frame {
  readonly cards: readonly [CardPlan, CardPlan]
  readonly tray: Rect
  /** The words over the tickets, or null where there is no room for them. */
  readonly head: { readonly x: number; readonly y: number; readonly size: number } | null
  /** Each ticket's own place on the tray. */
  readonly homes: readonly Rect[]
  readonly slider: Slider | null
  /** What the calculator opens in, and may be dragged about in. */
  readonly room: Rect
  /** Where the page of the calendar hangs (RM-24). */
  readonly page: Rect
  readonly graph: Rect
  readonly list: Rect
  /** RM-43: only the rules are there beside the calculator, and `homes` is where every ticket lies, sent or not. */
  readonly reads: boolean
  /** Over each ticket there is room to say which way it was sent. */
  readonly tags: boolean
}
/** What is left clear beside the calculator's panel. */
const CLEAR = 8
const FINGER = 48
const STRIP = 104

const clamp = (v: number, a: number, b: number): number => Math.max(a, Math.min(b, v))
const rect = (x: number, y: number, w: number, h: number): Rect => ({ x, y, w, h })
const end = (r: Rect): number => r.y + r.h

/** `stacked`: one over the other beside the calculator, where every bit of its width is its places'. `reads`: it has none. */
function cardOf(box: Rect, job: Job, card: Card, stacked: boolean, reads = false): CardPlan {
  const send = job.kind === 'send' && !reads
  const pad = box.w < 200 || (stacked && box.w < 230) ? 7 : 10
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
  const high =
    bare && narrow
      ? Math.min(82, usual + box.h - need(0))
      : reads
        ? usual + clamp(box.h - need(lines.length), 0, 22)
        : usual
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
    const x = box.x + pad + name + 12
    const slot = box.h - 2 * pad - gap - deep
    return {
      box,
      title: { x: box.x + pad + 2, y: box.y + pad + deep / 2, size: title },
      says: null,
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
    says: lines.length ? { y: box.y + top + step * 0.56, size, step } : null,
    picture: !reads && picture.w >= 66 && picture.h >= 44 ? picture : null,
    rule,
    how: narrow ? 'two' : 'one',
    slots: slotsAt(first, slot),
  }
}
/** `over`: what is left clear over each of them. */
function homesOf(area: Rect, over = 0): Rect[] {
  const cols = area.w / area.h > 2.4 ? 4 : area.w / area.h < 0.72 && area.h > 420 ? 1 : 2
  const gap = area.w < 260 || area.h < 100 ? 6 : 13
  const [w, h] = [area.w / cols, area.h / (4 / cols)]
  const high = Math.min(h - gap - over, cols === 1 ? 112 : 92)
  const wide1 = Math.min(w - gap, cols === 1 ? 200 : 134, high * 2.1)
  return [0, 1, 2, 3].map((i) =>
    rect(
      area.x + ((i % cols) + 0.5) * w - wide1 / 2,
      area.y + (Math.floor(i / cols) + 0.5) * h - high / 2 + over / 2,
      wide1,
      high,
    ),
  )
}
function sliderOf(box: Rect, last: number): Slider {
  const knob = Math.min(24, box.w / 14)
  return {
    box,
    from: box.x + 32,
    to: box.x + box.w - 32,
    rail: box.y + box.h * 0.54,
    numbers: box.y + box.h - Math.max(13, box.h * 0.15),
    says: box.y + box.h * 0.17,
    knob: last > 14 ? Math.min(knob, 22) : knob,
  }
}

/** What the frame round the shop has to know, which is the same in every round (../shop/kind.ts `Place`), and the calculator. */
export interface Frame extends Split {
  readonly calc: Rect
  /** Everything is one under the other. */
  readonly up: boolean
  /** The calculator's button is on the tray. */
  readonly inside: boolean
}
export function frameOf(view: View, shape: Shape): Frame {
  const { dp } = view
  const across = view.right - view.left - (view.safe.left + view.safe.right) * dp
  const split = splitOf(view, shape, {
    deep: shape === 'tall' ? [0.15, 104, 132] : [0.21, 112, 180],
    // In the smallest window with a notch the cards need what the tickets can spare.
    ...(across < 500 ? { col: [0.3, 204, 360] as const } : {}),
  })
  const { scene, paper, buttons } = split
  const s = buttons.submit
  // Over Submit, where that is beside the paper.
  if (shape !== 'wide' && paper.w < scene.w - 20) {
    const h = clamp(paper.h * 0.32, FINGER, 54)
    const y = paper.y + h + 14
    const deep = { y, h: Math.min(66, end(paper) - y - 2) }
    return {
      ...split,
      calc: rect(s.x, paper.y, s.w, h),
      buttons: {
        ...buttons,
        submit: { ...s, ...deep },
        again: { ...buttons.again, ...deep },
        next: { ...buttons.next, ...deep },
      },
      up: false,
      inside: false,
    }
  }
  // On the tray in a small window, where the way to the real world is beside Submit; and else beside Submit itself.
  if (shape === 'wide' && s.w < 190)
    return {
      ...split,
      calc: rect(paper.x + paper.w - 58, paper.y + 5, 52, FINGER - 2),
      up: false,
      inside: true,
    }
  const w = 60 * dp
  return {
    ...split,
    calc: rect(s.x, s.y, w, s.h),
    buttons: { ...buttons, submit: rect(s.x + w + 10, s.y, s.w - w - 10, s.h) },
    up: shape === 'tall',
    inside: false,
  }
}

/** RM-43: the rules beside the calculator, and everything else as it is without it. */
function besideOf(plan: Plan, job: Job, dp: number): Plan | null {
  const it = reading(plan, job, dp)
  if (!it) return null
  const [tray, head] = it.tray ? [it.tray, null] : [plan.tray, plan.head]
  const top = head ? head.y - tray.y + 11 : 3
  const area = rect(tray.x + 4, tray.y + top, tray.w - 8, tray.h - top - 3)
  const set = (over: number): readonly Rect[] => (tray.w ? homesOf(area, over) : [])
  const tagged = set(TAG)
  // A name of two words is in two rows on a narrow one.
  const tags = tagged.every((r) => r.h >= (r.w >= 78 ? 43 : 50))
  const cards = ([0, 1] as const).map((c) =>
    it.strips ? strip(it.boxes[c], job) : cardOf(it.boxes[c], job, c, true, true),
  ) as [CardPlan, CardPlan]
  return {
    ...plan,
    cards,
    tray,
    head,
    homes: tags ? tagged : set(0),
    slider: null,
    page: it.tray ?? plan.page,
    room: it.room,
    calc: it.hides ? rect(plan.calc.x, plan.calc.y, 0, 0) : plan.calc,
    reads: true,
    tags,
  }
}
/** How far over a ticket its tag stands out. */
const TAG = 12

/** `open`: the calculator is. */
export function planOf(view: View, shape: Shape, job: Job, open: boolean): Plan {
  const { dp } = view
  const frame = frameOf(view, shape)
  const { scene, paper, calc, up, inside } = frame
  const send = job.kind === 'send'
  // From the scene's top to the big button's, in a window held upright.
  const all = up ? end(paper) - scene.y : scene.h
  const [pw, ph] = [PANEL.w * dp + CLEAR, PANEL.h * dp + CLEAR]
  let place = scene
  let tray: Rect = paper
  // Nor do two cards with room for four tickets fit side by side in the smallest windows.
  let stack = up || scene.w < 290 || (send && scene.h < 215)
  let head = true
  let low = false
  if (open && !up && scene.w - pw >= 218) {
    const least = send ? 2 * 96 + 8 : STRIP + 2 * 48 + 16
    if (scene.h >= least) {
      place = rect(scene.x, scene.y, scene.w - pw, scene.h)
      stack = true
    }
  } else if (open) {
    const left = all - ph
    const row = send ? FINGER + 14 : 0
    const least = send ? 2 * 94 + 6 + 8 + row : STRIP + 2 * 50 + 14
    if (left >= least) {
      place = rect(scene.x, scene.y + ph, scene.w, left - (send ? row + 8 : 0))
      tray = rect(paper.x, end(paper) - row, paper.w, row)
      head = false
      low = !send
    }
  }
  const gap = 8
  const deep = send ? 0 : clamp(place.h * 0.34, STRIP - 8, 150)
  const cards = place.h - (send ? 0 : deep + gap)
  const boxes: readonly [Rect, Rect] = stack
    ? [
        rect(place.x, place.y, place.w, (cards - gap) / 2),
        rect(place.x, place.y + (cards + gap) / 2, place.w, (cards - gap) / 2),
      ]
    : [
        rect(place.x, place.y, (place.w - gap) / 2, cards),
        rect(place.x + (place.w + gap) / 2, place.y, (place.w - gap) / 2, cards),
      ]
  const title = inside ? FINGER + 6 : head ? 30 : 0
  const area = rect(tray.x + 4, tray.y + title, tray.w - 8, tray.h - title - (head ? 4 : 0))
  // The list needs more room than the tickets did.
  const over = frame.shape !== 'wide' && !up
  const deeper = up
    ? clamp(all * 0.36, 146, 224)
    : over && paper.w < 440
      ? Math.max(paper.h, 150)
      : paper.h
  const plan: Plan = {
    ...frame,
    cards: [
      cardOf(boxes[0], job, 0, open && place !== scene),
      cardOf(boxes[1], job, 1, open && place !== scene),
    ],
    tray: low ? rect(tray.x, tray.y, 0, 0) : tray,
    head: head
      ? inside
        ? { x: tray.x + 12, y: calc.y + calc.h / 2, size: 15 }
        : { x: tray.x + tray.w / 2, y: tray.y + 19, size: tray.w < 300 ? 17 : 18 }
      : null,
    homes: homesOf(area),
    slider: send ? null : sliderOf(rect(place.x, end(place) - deep, place.w, deep), job.last),
    page: inside ? rect(tray.x, tray.y, tray.w - 56, tray.h) : tray,
    room: up ? rect(scene.x, scene.y, scene.w, all) : scene,
    graph:
      frame.shape === 'wide'
        ? scene
        : rect(scene.x, scene.y, scene.w, end(paper) - deeper - 10 - scene.y),
    list: frame.shape === 'wide' ? paper : rect(paper.x, end(paper) - deeper, paper.w, deeper),
    reads: false,
    tags: false,
  }
  return (open && place === scene ? besideOf(plan, job, dp) : null) ?? plan
}
