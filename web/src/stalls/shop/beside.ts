// What an open tool would hide, said beside it (specs/stalls/w09-hollow-shops.md HS-20a): a small card with the numbers that only the
// scene has. All in dp from the window's corner, like the rest of the frame.
import { LEAST, PANEL, panelIn } from '../../tools/place.ts'
import { INK, widthOf } from '../bakery/view/writing.js'
import type { Fact, Rect } from './kind.ts'

export interface Beside {
  /** What the panel opens in. */
  readonly room: Rect
  /** Null where it hides nothing, or in the lowest window of all, where there is no room for it. */
  readonly card: Card | null
}
export interface Card {
  readonly box: Rect
  readonly cells: readonly Rect[]
  readonly size: number
  /** The middle of its heading, where there is room for one. */
  readonly head: number | null
}
/** Between the panel and the card, and round what is on it. */
const CLEAR = 8
const [PAD, GAP] = [6, 5]
/** Its letters, and the height of a row of them and of the heading. */
const [MOST, LEASTSIZE] = [18, 12]
const ROW = 1.18
const HEAD = 19
/** The panel gives of its own height to what is under it, down to this, before anything is said twice. */
const FAIR = 236

const over = (a: Rect, b: Rect): boolean =>
  a.x < b.x + b.w + 3 && b.x < a.x + a.w + 3 && a.y < b.y + b.h + 3 && b.y < a.y + a.h + 3
/** The rows under the first one are a little smaller. */
export const under = (size: number): number => Math.max(LEASTSIZE, size * 0.88)

function cardIn(at: Rect, facts: readonly Fact[], title: string): Card | null {
  const rows = Math.max(...facts.map((q) => q.lines.length))
  const widest = (k: number): number =>
    Math.max(...facts.map((q) => widthOf(q.lines[k] ?? '', 1, 700)))
  const [first, rest] = [
    widest(0),
    Math.max(0, ...Array.from({ length: rows - 1 }, (_, k) => widest(k + 1))),
  ]
  const setIn = (head: number): Card | null => {
    let best: Card | null = null
    const [w, h] = [at.w - 2 * PAD, at.h - 2 * PAD - head]
    for (let cols = 1; cols <= facts.length; cols++) {
      const down = Math.ceil(facts.length / cols)
      const cell = {
        w: Math.min(150, (w - (cols - 1) * GAP) / cols),
        h: Math.min(66, (h - (down - 1) * GAP) / down),
      }
      let size = MOST
      const high = (): number => ROW * (size + (rows - 1) * under(size)) + 3
      const long = (): number => Math.max(first * size, rest * under(size)) + 8
      while (size >= LEASTSIZE && (high() > cell.h || long() > cell.w)) size -= 0.5
      if (size < LEASTSIZE || (best && size <= best.size)) continue
      const deep = Math.min(cell.h, high() + 10)
      const box = {
        x: at.x + at.w - (cols * cell.w + (cols - 1) * GAP + 2 * PAD),
        y: at.y,
        w: cols * cell.w + (cols - 1) * GAP + 2 * PAD,
        h: down * deep + (down - 1) * GAP + 2 * PAD + head,
      }
      // In the middle of its room across, and at the top of it.
      const x = at.x + (at.w - box.w) / 2
      best = {
        box: { ...box, x },
        size,
        head: head ? at.y + PAD + head / 2 - 1 : null,
        cells: facts.map((_, i) => {
          const row = Math.floor(i / cols)
          const mine = Math.min(cols, facts.length - row * cols)
          const from = x + (box.w - mine * cell.w - (mine - 1) * GAP) / 2
          return {
            x: from + (i % cols) * (cell.w + GAP),
            y: at.y + PAD + head + row * (deep + GAP),
            w: cell.w,
            h: deep,
          }
        }),
      }
    }
    return best
  }
  return (title ? setIn(HEAD) : null) ?? setIn(0)
}

/** `scene`: where the panel opens, at its right end. `facts`: what the scene alone says, and where. */
export function besideTool(scene: Rect, facts: readonly Fact[], title: string): Beside {
  const usual = panelIn(scene)
  const hidden = facts.filter((q) => over(q.at, usual))
  if (hidden.length === 0) return { room: scene, card: null }
  // All of it is lower down: the panel is a little lower itself.
  const low = Math.min(...hidden.map((q) => q.at.y)) - 4 - scene.y
  if (low >= FAIR) return { room: { ...scene, h: low }, card: null }
  let best: { room: Rect; card: Card; good: number } | null = null
  const tried = (room: Rect, at: Rect, less: number): void => {
    if (at.w < 60 || at.h < 30) return
    const card = cardIn(at, facts, title)
    if (!card) return
    const good = Math.min(card.size, 16) - less + (card.head === null && title ? -2 : 0)
    if (!best || good > best.good) best = { room, card, good }
  }
  for (const w of [PANEL.w, LEAST.w]) {
    const left = scene.w - w - CLEAR
    tried({ ...scene, x: scene.x + left + CLEAR, w }, { ...scene, w: left }, w === PANEL.w ? 0 : 1)
  }
  for (const h of [PANEL.h, 250, 230, 212, LEAST.h]) {
    const y = scene.y + h + CLEAR
    tried({ ...scene, h }, { ...scene, y, h: scene.y + scene.h - y }, (PANEL.h - h) / 32)
  }
  // Widened by the loop above, which the compiler can't see.
  const found = best as { room: Rect; card: Card } | null
  return found ?? { room: scene, card: null }
}

const n = (v: number): string => v.toFixed(1)
export function besideSvg(
  { box, cells, size, head }: Card,
  facts: readonly Fact[],
  title: string,
  { ink = INK as string, paper = '#fffdf4' } = {},
): string {
  const line = (x: number, y: number, z: number, words: string, fill: string): string =>
    `<text x="${n(x)}" y="${n(y + z * 0.35)}" text-anchor="middle" font-size="${n(z)}" fill="${fill}">${words}</text>`
  return (
    `<rect x="${n(box.x + 2)}" y="${n(box.y + 5)}" width="${n(box.w)}" height="${n(box.h)}" rx="12" fill="${ink}" fill-opacity=".24"/>` +
    `<rect x="${n(box.x)}" y="${n(box.y)}" width="${n(box.w)}" height="${n(box.h)}" rx="12" fill="${paper}" stroke="${ink}" stroke-width="2.4"/>` +
    (head === null ? '' : line(box.x + box.w / 2, head, 14, title, ink)) +
    cells
      .map((c, i) => {
        const q = facts[i]
        if (!q) return ''
        const less = under(size)
        const all = ROW * (size + (q.lines.length - 1) * less)
        let y = c.y + (c.h - all) / 2
        return (
          `<rect x="${n(c.x)}" y="${n(c.y)}" width="${n(c.w)}" height="${n(c.h)}" rx="7" fill="${ink}" fill-opacity=".08"/>` +
          q.lines
            .map((words, k) => {
              const z = k ? less : size
              y += ROW * z
              return line(c.x + c.w / 2, y - (ROW * z) / 2, z, words, q.inks[k] ?? ink)
            })
            .join('')
        )
      })
      .join('')
  )
}
