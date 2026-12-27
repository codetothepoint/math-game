// Where everything goes in Counting House (specs/stalls/w04-counting-house.md CH-01): the ship across the top with a hold for each
// size, and under each hold its load on the quay, so that what goes up goes into its own place. The same in every window (PT-01).
import type { Layout, Rect } from '../shop/kind.ts'
import { type Size } from '../shop/tens.ts'

export function plan(at: Layout) {
  const { play, corner, shape, view } = at
  const { dp } = view
  const wide = shape === 'wide'
  const tall = shape === 'tall'
  /** The smallest letters. */
  const note = Math.max(20, 13.2 * dp)
  const left = play.x + 6
  const right = play.x + play.w - (wide ? 0 : 4)
  const bottom = play.y + play.h - (wide ? 0 : 8)
  const stern = tall ? 16 : 30
  // The ship's bow with its cabin. In a wide window the big buttons are under it.
  const fore = wide ? right - corner.x + 12 : tall ? 100 : 204
  const col = (right - left - stern - fore) / 4
  // In a small window all four loads as math take two lines.
  const twoLines = tall || (col * 4 + stern) / note < 30
  const boardH = note * (twoLines ? 2.5 : 1.4) + 14
  const flagH = tall ? note * 3.8 + 14 : 0
  const tag = note * 1.45
  /** The ship's side under the holds, where each hold's number is. */
  const lip = Math.max(note * 1.35 + 12, 41)
  const HOOK = 42
  const over = 4 + (tall ? flagH + 12 : 0) + boardH + 14 + HOOK + 4 + lip + 12
  const room = bottom - play.y - over
  /** A crate's side in the ship's holds, where a block just fits. */
  const u = Math.min((room - tag) / 26.6, (col * 0.95) / 13.4)
  // What the quay needs, and what is left over then.
  const cellW = (tall ? (right - left) / 2 : wide ? col : (right - left) / 4) - (tall ? 6 : 0)
  const most = (cellW * (tall ? 0.92 : 0.95)) / 13.4
  const need = tall ? most * 15.5 + 2 * tag + 66 : most * 13.2 + tag
  const extra = Math.max(0, room - 13.5 * u - need)
  /** Where there is height to spare the ship is taller, until two blocks fit on each other at their full size. */
  const more = Math.min(extra * 0.62, 10 * u)
  const high = 13.5 * u + more
  const spare = extra - more
  const board: Rect = {
    x: left + (tall ? 0 : 20),
    y: play.y + 4 + (tall ? flagH + 12 : 0),
    w: stern + col * 4 - (tall ? 0 : 20),
    h: boardH,
  }
  const beam = board.y + board.h
  const rail = beam + 14 + HOOK + spare * 0.24 + 4
  const floor = rail + high
  const water = floor + lip
  /** The quay's edge while the ship is loaded. */
  const edge = water + 12 + spare * 0.2
  const quay = bottom - spare * (tall ? 0.2 : 0.16) - edge
  const keel = water + Math.max(44, 4.6 * u)
  const end = left + stern + col * 4
  const cx = (s: Size): number => left + stern + col * (3.5 - s)
  const hold = (s: Size): Rect => ({
    x: cx(s) - col / 2 + 5,
    y: rail,
    w: col - 10,
    h: floor - rail,
  })
  /**
   * A load on the quay: the middle of its foot, a crate's side, and all of its place. The small ones stand nearer to us, or a crate
   * would be a dot (CH-01). Held upright, there is room for two and two.
   */
  const big = Math.min(most, tall ? (quay - 2 * tag - 58) / 15.5 : (quay - tag + 1) / 13.1)
  const back = tag + 34 + 2.5 * big
  const spot = (s: Size): { x: number; y: number; u: number; cell: Rect } => {
    const side = [
      Math.min(big * 2.9, 46),
      Math.min((cellW * 0.9) / 10.34, big * 1.6),
      Math.min(most, big * 1.25),
      big,
    ][s]
    const at = u && side ? side : big
    if (!tall) {
      const x = wide ? cx(s) : left + cellW * (3.5 - s)
      return {
        x,
        y: edge + quay - tag + 1,
        u: at,
        cell: { x: x - cellW / 2, y: edge, w: cellW, h: bottom - edge },
      }
    }
    const x = s % 2 ? left + cellW / 2 : right - cellW / 2
    const low = edge + quay - (s > 1 ? back : 0)
    const from = s > 1 ? edge : edge + quay - back
    return {
      x,
      y: low - tag + 1,
      u: at,
      cell: { x: x - cellW / 2, y: from, w: cellW, h: (s > 1 ? low : bottom) - from },
    }
  }
  const flagW = Math.min(tall ? 236 : 226, tall ? 236 : fore - 20)
  const flag: Rect = tall
    ? { x: right - flagW, y: play.y + 2, w: flagW, h: flagH }
    : { x: end + 14, y: play.y + 4, w: flagW, h: Math.max(note * 3.9 + 12, beam - play.y + 10) }
  const deck = tall ? rail + high * 0.44 : Math.max(rail + high * 0.47, flag.y + flag.h + 66)
  /** How far the flag comes down its mast when it is over. */
  const low = Math.max(0, deck - (tall ? 62 : 66) - 34 - flag.h - flag.y)
  const boatH = Math.min(170, edge - 12 - flag.y - flag.h)
  /** The small ship of CH-17. */
  const boat: Rect = tall
    ? { x: left, y: play.y + 4, w: right - flagW - left - 26, h: flagH + 4 }
    : { x: end + 26, y: edge - 6 - boatH, w: right - end - 30, h: boatH }
  const horizon = play.y + (tall ? 34 : 44)
  // The result: the ship is further out, with a card beside it or under it (CH-10).
  const gap = 14
  const foot = play.y + play.h
  const beside = wide && play.h < play.w * 0.7
  /** In a small window Again would lie over the card's foot. */
  const under = left + play.w * 0.52 > view.right - view.safe.right * dp - 300 * dp
  const share = tall ? 0.36 : 0.42
  const card: Rect = beside
    ? {
        x: left,
        y: play.y + 4,
        w: play.w * (under ? 0.58 : 0.52),
        h: (under ? corner.y - 4 - play.y : play.h) - 6,
      }
    : {
        x: left,
        y: play.y + play.h * share,
        w: right - left,
        h: (wide ? corner.y - 4 - play.y : play.h) - play.h * share - 4,
      }
  const away: Rect = beside
    ? {
        x: card.x + card.w + gap,
        y: play.y,
        w: right - card.x - card.w - gap,
        h: corner.y - play.y - 8,
      }
    : { x: left + 8, y: play.y, w: right - left - 16, h: card.y - play.y - gap }
  return {
    dp,
    wide,
    tall,
    note,
    left,
    right,
    bottom,
    foot,
    col,
    u,
    tag,
    lip,
    low,
    board,
    beam,
    rail,
    floor,
    water,
    edge,
    spot,
    keel,
    end,
    deck,
    cx,
    hold,
    flag,
    boat,
    horizon,
    card,
    away,
    view,
  }
}
export type Plan = ReturnType<typeof plan>
