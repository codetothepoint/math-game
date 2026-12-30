// Where everything is in Town Hall Errands, for any window (specs/stalls/w04-octus-shops.md SH-30, w04-town-hall-errands.md
// TE-01 to TE-04): the story's cards, the lawn, and the pad with the job and the tally.
import type { Layout, Rect } from '../shop/kind.ts'
import type { Card, Errand } from './rounds.ts'

const clamp = (v: number, a: number, b: number): number => Math.max(a, Math.min(b, v))

/** The pad, with room for the longest tally that its errand can have. */
export interface Pad {
  readonly all: Rect
  /** The job, and the box with its number. */
  readonly head: Rect
  readonly box: Rect
  /** Where "Tally" is written, where there is room for it. */
  readonly label: Rect | null
  /** The room for the lines, and how much of it the buttons under one of them take. */
  readonly tally: Rect
  readonly panel: number
  /** No line is higher than this. */
  readonly most: number
}
export interface Plan {
  /** What everything here is measured in: a dp, or somewhat more on a big screen. */
  readonly dp: number
  readonly cards: readonly Rect[]
  readonly lawn: Rect
  readonly pad: Pad
}
/**
 * The most lines a story can come to: a card in equal groups writes two where another comes before it, and what holds them
 * never does (TE-03).
 */
export const mostLines = ({ cards }: Pick<Errand, 'cards'>): number =>
  cards.length +
  (cards.some((c) => c.each !== null) && cards.filter((c) => c.what !== 'size').length > 1 ? 1 : 0)

/** How much wider a card in equal groups is than the others. */
const WIDE = 1.45
function cardsIn(r: Rect, cards: readonly Card[], rows: number, gap: number): Rect[] {
  const per = Math.ceil(cards.length / rows)
  const h = (r.h - gap * (rows - 1)) / rows
  return cards.map((_, i) => {
    const row = Math.floor(i / per)
    const here = cards.slice(row * per, (row + 1) * per)
    const part = (c: Card): number => (c.each === null ? 1 : WIDE)
    const all = here.reduce((sum, c) => sum + part(c), 0)
    const one = Math.min((r.w - gap * (here.length - 1)) / all, h * (rows > 1 ? 1.7 : 1.32))
    const before = here.slice(0, i - row * per).reduce((sum, c) => sum + part(c) * one + gap, 0)
    const wide = one * all + gap * (here.length - 1)
    const c = cards[i]
    return {
      x: r.x + (r.w - wide) / 2 + before,
      y: r.y + row * (h + gap),
      w: one * (c ? part(c) : 1),
      h,
    }
  })
}

/**
 * How high a line is in a tally of so many, `open` where the buttons of one are out: as high as there is room for, and never
 * higher than in the shortest one.
 */
export const lineOf = ({ tally, panel, most }: Pad, lines: number, open: boolean): number =>
  Math.min((tally.h - (open ? panel : 0)) / Math.max(1, lines), (tally.h - panel) / 2, most)

function padIn(all: Rect, dp: number, lines: number): Pad {
  const edge = 9 * dp
  const panel = 58 * dp
  const least = 17 * dp
  const label = 22 * dp
  // The job has what the lines leave it, and a line is never lower than its letters.
  const head = clamp(
    all.h - panel - edge - lines * (lines > 4 ? 19.5 : lines > 3 ? 23 : 30) * dp - label,
    41 * dp,
    104 * dp,
  )
  const free = all.h - head - panel - edge
  const named = (free - label) / lines >= least
  const top = all.y + head + (named ? label : 4 * dp)
  const number = clamp(all.w * 0.36, 74 * dp, 118 * dp)
  return {
    all,
    head: { ...all, h: head },
    box: {
      x: all.x + all.w - number - 9 * dp,
      y: all.y + 8 * dp,
      w: number,
      h: head - 15 * dp,
    },
    label: named ? { x: all.x, y: all.y + head, w: all.w, h: label } : null,
    tally: { x: all.x, y: top, w: all.w, h: all.y + all.h - top - edge },
    panel,
    most: 40 * dp,
  }
}

export function plan({ play, corner, shape, view }: Layout, e: Errand): Plan {
  const { cards } = e
  const lines = mostLines(e)
  // On a big screen everything is bigger too.
  const dp = view.dp * (shape === 'tall' ? 1 : clamp(play.h / view.dp / 520, 1, 1.35))
  const gap = 8 * dp
  if (shape === 'tall') {
    const rows = cards.length > 3 ? 2 : 1
    const top = clamp(play.h * (rows > 1 ? 0.3 : 0.23), 0, (rows > 1 ? 230 : 165) * dp)
    const low = clamp(play.h * 0.41, (126 + lines * 24) * dp, 330 * dp)
    return {
      dp,
      cards: cardsIn({ ...play, h: top }, cards, rows, gap),
      lawn: { ...play, y: play.y + top + gap, h: play.h - top - low - 2 * gap },
      pad: padIn({ ...play, y: play.y + play.h - low, h: low }, dp, lines),
    }
  }
  // Room for four buttons side by side on the pad, each as wide as a finger.
  const w = clamp(play.w * 0.31, 222 * dp, 300 * dp)
  const x = play.x + play.w - w
  const foot = shape === 'wide' ? corner.y - 4 * dp : play.y + play.h
  // Where a window is high enough, the story has the whole of its width.
  const over = play.h > play.w * 0.6 && play.h > 440 * dp
  const story = over ? play : { ...play, w: play.w - w - gap }
  // Side by side they are too thin to read on a small phone.
  const rows = cards.length > 2 && story.w < (cards.length + 0.5) * 78 * dp ? 2 : 1
  const top = clamp(play.h * (over ? 0.27 : rows > 1 ? 0.46 : 0.41), 0, 210 * dp)
  const under = play.y + top + gap
  const padTop = over ? under : play.y
  return {
    dp,
    cards: cardsIn({ ...story, h: top }, cards, rows, gap),
    lawn: { x: play.x, y: under, w: play.w - w - gap, h: play.y + play.h - under },
    pad: padIn({ x, y: padTop, w, h: Math.min(foot - padTop, 420 * dp) }, dp, lines),
  }
}
