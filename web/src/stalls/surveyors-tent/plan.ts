// Where everything in Surveyor's Tent goes (specs/stalls/w04-surveyors-tent.md §2 and §6, specs/stalls/w04-fair-shops.md FR-03). One
// unit of the drawing is one dp, from the safe corner of the window. Two ways to stand: with the card in a column at the right, and
// Radhanath looking over the top of it, or, on a phone held upright, with the card under the field and him under that.
import type { Edges, Fit, Point, View } from '../../town-games/stage.ts'
import { submitAt } from '../../tools/place.ts'
import type { Layout, Name, Place, Rect, Shape } from '../shop/kind.ts'
import { apart, barnSize, chestOf, hits, lay, markOf, OUT, type Lay, type Spot } from './lay.ts'
import { pulls, ROUNDS, seenChest, type Find } from './rounds.ts'

export const rect = (x: number, y: number, w: number, h: number): Rect => ({ x, y, w, h })
const clamp = (v: number, a: number, b: number): number => Math.max(a, Math.min(b, v))
export const fit = (w: number, h: number, safe: Edges): Fit => [
  w - safe.left - safe.right,
  h - safe.top - safe.bottom,
  0,
  0,
  0,
]

const BAR = 58
const EDGE = 8
interface Frame {
  readonly tall: boolean
  /** SV-30: one of the smallest phones. */
  readonly small: boolean
  readonly keeper: Place['keeper']
  readonly say: Place['say']
  readonly buttons: Readonly<Record<Name, Rect>>
  readonly forReal: Rect
  readonly field: Rect
  /** The card's room: a round's own card may be lower. */
  readonly card: Rect
  /** The dog's feet while she waits, or the edge she looks over. */
  readonly dog: Point & { readonly k: number; readonly over: boolean }
}

/** How high the card is, held upright: the least that its rows need, and a little more where there is room. */
const cardHigh = (job: Find['job'], roomy: number, tiny: boolean): number => {
  const [least, most] = {
    dig: [88, 124],
    both: [140, 172],
    write: [178, 204],
    mixed: [132, 166],
  }[job] as [number, number]
  if (tiny && job === 'write') return 140
  return tiny && job === 'both' ? 122 : clamp(roomy, least, most)
}

function frame(v: View, shape: Shape, job: Find['job']): Frame {
  const { safe } = v
  const [w, h] = [v.right - safe.right, v.bottom - safe.bottom]
  const [W, H] = [v.right - v.left, v.bottom - v.top]
  const [across, high] = [w - safe.left, h - safe.top]
  const send = submitAt(
    W,
    H,
    safe,
    54,
    shape === 'tall' ? (across < 350 ? 176 : 186) : clamp(across * 0.22, 180, 204),
  )
  const submit = rect(v.left + send.x, v.top + send.y, send.w, send.h)
  const foot = submit.y + submit.h
  if (shape !== 'tall') {
    const low = high < 560
    const small = across < 700 || high < 350
    // A number that is written stands between two buttons, and needs more room than one that is read.
    const least = job === 'write' || job === 'mixed' ? 177 : 172
    const col = clamp(across * 0.245, low ? least : clamp(across * 0.3, least, 222), 290)
    const x = w - EDGE - col
    const field = rect(EDGE, BAR + 2, x - 12 - EDGE, h - BAR - 9)
    const half = (col - 8) / 2
    const row = (y: number): Pick<Frame['buttons'], 'again' | 'next'> => ({
      again: rect(x, y, half + 4, 54),
      next: rect(x + half + 12, y, half - 4, 54),
    })
    if (low) {
      const top = BAR + clamp((high - 320) * 0.5, 30, 60)
      // With a notch, or in the lowest of them, there is hardly any room between the buttons and him, so he makes some.
      const tight = across < 600
      const k = tight ? 0.85 : (top - 6) / 68
      const learnW = tight ? 94 : small ? 112 : 150
      const realW = tight ? 70 : small ? 82 : 104
      const learnHow = rect(62, 5, learnW, 48)
      const forReal = rect(62 + learnW + 8, 7, realW, 42)
      const face = tight ? w - 56 - 38 * k : x + col * 0.3
      const from = forReal.x + realW + (tight ? 6 : 10)
      return {
        tall: false,
        small,
        keeper: { x: face, y: top + 41 * k, k, phi: -0.35, cut: top + 1 },
        say: {
          ...(tight
            ? rect(from, 2, face - 32 * k - from, 57)
            : rect(from, 3, face - 34 * k - from, 54)),
          rows: 3,
          size: 17,
          least: tight ? 10 : small ? 10.5 : 14,
          tail: 'right',
          to: { x: face - 20 * k, y: tight ? 50 : 34 },
        },
        buttons: { submit, learnHow, ...row(foot - 54) },
        forReal,
        field,
        card: rect(x, top, col, submit.y - (small ? 6 : 10) - top),
        dog: { x: x + col * (tight ? 0.16 : 0.76), y: top, k: small ? 0.5 : 0.72, over: true },
      }
    }
    const cardH = clamp(high * 0.44, 236, 420)
    const top = submit.y - 16 - cardH
    const sayH = clamp((top - BAR) * 0.42, 84, 140)
    const k = Math.min((top - BAR - sayH - 22) / 60, col / 92)
    const face = x + col * 0.36
    const learnX = clamp((x - 156 - 108 - 8) / 2, 62, 400)
    return {
      tall: false,
      small,
      keeper: { x: face, y: top + 46 * k, k, phi: 0.2, cut: top + 1 },
      say: {
        ...rect(x, top - 60 * k - sayH - 14, col, sayH),
        rows: 5,
        size: 20,
        least: 14,
        tail: 'down',
        to: { x: face, y: top - 58 * k },
      },
      buttons: { submit, learnHow: rect(learnX, 5, 156, 48), ...row(foot - 54) },
      forReal: rect(learnX + 164, 7, 108, 42),
      field,
      card: rect(x, top, col, cardH),
      dog: { x: x + col * 0.8, y: top, k: 1, over: true },
    }
  }
  const slim = w < 380
  const small = high < 700
  const room = w - 124
  const realW = clamp(room * 0.4, 80, 108)
  const learnW = Math.min(156, room - realW - 8)
  const learnX = 62 + (room - learnW - realW - 8) / 2
  const nextW = slim ? 126 : 150
  const next = rect(w - 14 - nextW, foot - 54, nextW, 54)
  const k = small ? 1.2 : slim ? 1.5 : 1.7
  const x = 34.5 * k
  const sayH = small ? 48 : 56
  const low = foot - 54 - 8 - sayH
  const cardH = cardHigh(job, (high - BAR) * 0.2, high < 600)
  const card = rect(EDGE, low - 8 - cardH, w - 2 * EDGE, cardH)
  return {
    tall: true,
    small,
    keeper: { x, y: h + 40 * k, k, phi: 0.45 },
    say: {
      ...rect(x + 28 * k, low, w - EDGE - x - 28 * k, sayH),
      rows: 3,
      size: 18,
      least: small ? 11 : 13.5,
      tail: 'left',
      to: { x: x + 20 * k, y: low + sayH - 14 },
    },
    buttons: {
      submit,
      learnHow: rect(learnX, 5, learnW, 48),
      next,
      again: rect(next.x - 10 - 108, foot - 54, 108, 54),
    },
    forReal: rect(learnX + learnW + 8, 7, realW, 42),
    field: rect(EDGE, BAR + 1, w - 2 * EDGE, card.y - 8 - BAR - 1),
    card,
    dog: { x: (x + 30 * k + submit.x) / 2, y: foot + 2, k: slim ? 0.62 : 0.76, over: false },
  }
}

export function place(v: View, shape: Shape): Place {
  const f = frame(v, shape, 'dig')
  const { submit } = f.buttons
  return {
    play: f.field,
    corner: rect(submit.x, submit.y, v.right - submit.x, v.bottom - submit.y),
    keeper: f.keeper,
    say: f.say,
    buttons: f.buttons,
    forReal: f.forReal,
    clears: true,
  }
}

export interface Plan extends Frame {
  readonly view: View
  /** The compass: its rim. */
  readonly r: number
  /** Everything in the window's own units. */
  readonly marks: readonly Spot[]
  readonly chests: readonly Spot[]
  readonly barn: Rect | null
  /** The strings that are laid already, from a landmark to the chest in sight. */
  readonly laid: readonly (readonly [Spot, Spot])[]
  /** Round a landmark, and round a chest. */
  readonly mark: number
  readonly chest: number
  /** SV-30: nothing had to come closer than it should. */
  readonly roomy: boolean
  /** SV-08: where the mole looks out, how big its hill is, and whether there was a clear place for it. */
  readonly mole: Spot & { readonly shown: boolean; readonly k: number }
}

/** The field's own biggest and smallest compass. */
export function sizes(f: Find, w: number, h: number, small: boolean): readonly [number, number] {
  const most = Math.round(
    clamp(Math.min(w * 0.24, h * 0.27), 66, 200) * (f.job === 'mixed' ? 1.12 : 1),
  )
  return [most, small ? 54 : w < 360 ? 60 : 64]
}
const made = new Map<string, Lay>()
function laid(f: Find, w: number, h: number, small: boolean): Lay {
  const key = [f.id, f.level, Math.round(w), Math.round(h)].join('|')
  let it = made.get(key)
  if (!it) {
    const [most, least] = sizes(f, w, h, small)
    // On the smallest phones the compass gets smaller before things stand on each other.
    it =
      lay(f, w, h, most, least, 24) ??
      lay(f, w, h, least, 44, 38) ??
      lay(f, w, h, least, 40) ??
      undefined
    if (!it) throw new Error(`no room for ${f.id} in ${String(w)} by ${String(h)}`)
    if (made.size > 1200) made.clear()
    made.set(key, it)
  }
  return it
}

/** A place for the mole's hill, clear of every compass, chest and string. */
function burrow(f: Find, l: Lay, k: number): Spot | null {
  const [w, h] = l.size
  const box = l.barn ? barnSize(w, h) : null
  let best: { at: Spot; room: number } | null = null
  // As high as it is with its word over it, which has letters of its own size.
  const [bw, bh] = [Math.max(l.r < 60 ? 0 : 56, 64 * k), 54 * k + 24]
  for (let x = bw / 2 + 8; x <= w - bw / 2 - 8; x += 9)
    for (let y = bh + 8; y <= h - 14; y += 9) {
      const at = { x, y: y - bh / 2 }
      const clear = (p: Spot, by: number): number =>
        Math.hypot(
          Math.max(0, Math.abs(p.x - at.x) - bw / 2),
          Math.max(0, Math.abs(p.y - at.y) - bh / 2),
        ) - by
      let least = Math.min(
        ...l.marks.map((m) => clear(m, l.r + OUT + 4)),
        ...l.chests.map((c) => clear(c, chestOf(l.r) + 4)),
        l.barn && box ? apart(l.barn, at) - Math.hypot(...box) / 2 - 46 * k : 99,
      )
      for (const [i, m] of f.marks.entries())
        for (const [c, d] of m.to.entries()) {
          const [p, q] = [l.marks[i], l.chests[c]]
          if (d === null || !p || !q) continue
          const hit = hits(p, d, at, [bw + 10, bh + 10])
          if (hit !== null && hit < apart(p, q)) least = -1
        }
      // Low down, and near the side, where there is a choice.
      const score = Math.min(least, 16) + (y / h) * 8
      if (least >= 0 && (!best || score > best.room)) best = { at: { x, y }, room: score }
    }
  return best?.at ?? null
}

const plans = new WeakMap<View, Map<string, Plan>>()
export function plan(at: Pick<Layout, 'view' | 'shape'>, f: Find): Plan {
  const { view, shape } = at
  const key = `${shape}|${String(f.level)}|${f.id}`
  const known = plans.get(view)?.get(key)
  if (known) return known
  const q = frame(view, shape, f.job)
  const { field } = q
  const l = laid(f, field.w, field.h, q.small)
  const here = (p: Spot): Spot => ({ x: p.x + field.x, y: p.y + field.y })
  const [bw, bh] = barnSize(field.w, field.h)
  // Smaller where there is no place for it otherwise, and on the smallest phones.
  const size = f.job === 'write' || f.job === 'mixed' ? (l.r < 60 ? [0.8] : [1, 0.9, 0.8]) : []
  const hill = size
    .map((k) => ({ k, at: burrow(f, l, k) }))
    .find((b): b is { k: number; at: Spot } => b.at !== null)
  const sight = l.chests[seenChest(f)]
  const it: Plan = {
    ...q,
    view,
    r: l.r,
    marks: l.marks.map(here),
    chests: l.chests.map(here),
    barn: l.barn ? rect(field.x + l.barn.x - bw / 2, field.y + l.barn.y - bh / 2, bw, bh) : null,
    laid: f.marks.flatMap((_, i) => {
      const from = l.marks[i]
      return sight && from && !pulls(f, i) ? [[here(from), here(sight)] as const] : []
    }),
    mark: markOf(l.r),
    chest: chestOf(l.r),
    roomy: l.slack === 0,
    mole: hill
      ? { ...here(hill.at), k: hill.k, shown: true }
      : { x: field.x + field.w * 0.5, y: field.y + field.h - 12, k: 0.8, shown: false },
  }
  const all = plans.get(view) ?? new Map<string, Plan>()
  all.set(key, it)
  plans.set(view, all)
  return it
}
/** The first round there is, for what has to be drawn before any. */
export const firstOf = (): Find => {
  const [f] = ROUNDS.pool(1)
  if (!f) throw new Error('no rounds')
  return f
}
export const fieldOf = (v: View, shape: Shape, job: Find['job']): Rect => frame(v, shape, job).field
