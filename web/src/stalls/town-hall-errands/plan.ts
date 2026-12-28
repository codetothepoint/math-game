// Where everything is in Town Hall Errands, for any window (specs/stalls/w04-octus-shops.md SH-30): the story's tags over the
// adding machine, its paper, and the order.
import type { Layout, Rect } from '../shop/kind.ts'

/** A tag as it is drawn, before it is made to fit. */
export const TAG = { w: 164, h: 144 } as const
const clamp = (v: number, a: number, b: number): number => Math.max(a, Math.min(b, v))

export interface Plan {
  readonly at: Layout
  readonly dp: number
  readonly low: number
  /** The story's tags where they hang, and how big they are drawn there and in the machine. */
  readonly tags: readonly Rect[]
  readonly k: number
  readonly machine: Rect
  readonly left: Rect
  readonly right: Rect
  readonly slotK: number
  /** The four keys, as `+ −` over `× ÷`. */
  readonly keys: readonly Rect[]
  readonly equals: { readonly x: number; readonly y: number; readonly s: number }
  readonly paper: Rect
  readonly order: Rect
  /** The number on the order, and where its three readings open. */
  readonly number: Rect
  readonly three: readonly Rect[]
  /** How far the string goes. */
  readonly string: readonly [from: number, to: number]
  /** The desk's top. */
  readonly desk: number
}

export function plan(at: Layout, count: number): Plan {
  const { play, corner, shape, view } = at
  const { dp } = view
  const tall = shape === 'tall'
  const wide = shape === 'wide'
  const gap = tall ? 12 : 10
  const low = play.y + play.h
  const finger = 50 * dp

  // The order: at the right, or under the machine at the right.
  const orderW = tall ? play.w * 0.5 : clamp(play.w * 0.265, Math.max(3 * finger + 34, 216), 330)
  const main: Rect = tall ? play : { ...play, w: play.w - orderW - 16 }
  // Where a window is high enough, the story has the whole of its width.
  const over = !tall && play.h > play.w * 0.6
  const strip: Rect = over ? play : main
  /** Its paper hangs down in front of the desk, and the machine has the width. */
  const hangs = tall || over
  const rows = tall && count > 3 ? 2 : 1
  const cols = Math.ceil(count / rows)
  const k = Math.min(
    (strip.w - gap * (Math.max(cols, tall ? 3 : 4) - 1)) / Math.max(cols, tall ? 3 : 4) / TAG.w,
    (play.h * (tall ? 0.36 : over && !wide ? 0.28 : 0.4) - 26 - gap * (rows - 1)) / rows / TAG.h,
    1.45,
  )
  const [tw, th] = [TAG.w * k, TAG.h * k]
  const top = play.y + (tall ? 18 : 22)
  const tags = Array.from({ length: count }, (_, i): Rect => {
    const row = Math.floor(i / cols)
    const here = row < rows - 1 ? cols : count - cols * (rows - 1)
    const w = here * tw + (here - 1) * gap
    return {
      x: strip.x + (strip.w - w) / 2 + (i % cols) * (tw + gap),
      y: top + row * (th + gap + 6),
      w: tw,
      h: th,
    }
  })
  const under = top + rows * th + (rows - 1) * (gap + 6)

  // The machine: a slot, the keys, a slot, "=", and its paper beside it or under it.
  const crank = 46
  const area: Rect = tall
    ? { x: play.x + 4, y: under + 20, w: play.w - 8, h: (low - under) * 0.45 }
    : { x: main.x, y: under + 16, w: main.w, h: low - under - 16 - (wide ? 10 : 4) }
  const paperW = tall ? play.w * 0.44 : over ? area.w * 0.44 : clamp(area.w * 0.25, 150, 240)
  const mw = Math.min(area.w - crank - (hangs ? 6 : paperW + 8), 760)
  const eq = tall ? 0 : clamp(mw * 0.09, 34, 60)
  const pad = clamp(mw * 0.034, 16, 24)
  const key = Math.max(finger - 1, Math.min(92, mw * 0.12))
  const keysW = key * 2 + 10
  const slotK = Math.min(
    (mw - pad * 2 - keysW - (tall ? 40 : 52) - eq) / 2 / TAG.w,
    (area.h * (over ? 0.62 : 1) - 74) / TAG.h,
    1.35,
  )
  const [sw, sh] = [TAG.w * slotK, TAG.h * slotK]
  const inner = Math.max(sh, keysW)
  const mh = Math.min(area.h, inner + 100)
  const whole = crank + mw + (hangs ? 0 : paperW + 8)
  const mx = area.x + (area.w - whole) / 2 + crank
  const my = area.y + (over ? 14 : (area.h - mh) * (tall ? 0.3 : 0.6))
  const machine: Rect = { x: mx, y: my, w: mw, h: mh }
  const mid = my + (mh - 34) / 2 + 12
  const spare = mw - pad * 2 - sw * 2 - keysW - eq
  const between = spare / (tall ? 2 : 3)
  const left: Rect = { x: mx + pad, y: mid - sh / 2, w: sw, h: sh }
  const kx = left.x + sw + between
  const right: Rect = { x: kx + keysW + between, y: mid - sh / 2, w: sw, h: sh }
  const keys = [0, 1, 2, 3].map((i): Rect => ({
    x: kx + (i % 2) * (key + 10),
    y: mid - key - 5 + Math.floor(i / 2) * (key + 10),
    w: key,
    h: key,
  }))
  const paper: Rect = tall
    ? { x: play.x + 6, y: my + mh - 6, w: paperW, h: low - my - mh - 4 }
    : over
      ? {
          x: mx + mw - paperW - 24,
          y: my + mh - 6,
          w: paperW,
          h: low + (wide ? 0 : 26) - my - mh - 6,
        }
      : { x: mx + mw - 6, y: my - 6, w: paperW + 6, h: mh - 24 }
  const oy = tall ? my + mh + 18 : over ? under + 22 : play.y + 6
  const order: Rect = {
    x: play.x + play.w - orderW,
    y: oy,
    w: orderW,
    h: (tall ? low - 4 : wide ? corner.y - 14 : low - 8) - oy,
  }
  const box = clamp(order.h * 0.3, 74, 130)
  const number: Rect = {
    x: order.x + 22,
    y: order.y + order.h - box - 20,
    w: order.w - 44,
    h: box,
  }
  const tw3 = (order.w - 28) / 3
  const th3 = clamp(order.h * 0.42, 1.4 * finger, 190)
  const three = [0, 1, 2].map((i): Rect => ({
    x: order.x + 14 + i * tw3 + 2,
    y: order.y + order.h - th3 - 16,
    w: tw3 - 4,
    h: th3,
  }))
  return {
    at,
    dp,
    low,
    tags,
    k,
    machine,
    left,
    right,
    slotK,
    keys,
    equals: { x: right.x + sw + between / 2 + eq / 2, y: mid, s: eq },
    paper,
    order,
    number,
    three,
    string:
      tall || over ? [view.left - 9, view.right + 9] : [main.x - 6, play.x + play.w - orderW - 6],
    desk: my + mh - 12,
  }
}
