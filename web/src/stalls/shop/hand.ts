// SH-01a: the hand that shows a first move, and which side it comes from: from below, or from beside where that would cover
// a number or a word that is being pointed at.
import type { Point } from '../../town-games/stage.ts'
import type { Box } from '../bakery/view/layout.js'

/** Its fingertip is at 0, 0 and points up. */
export const HAND =
  '<g transform="scale(.95) translate(.5 20.5)"><path d="M-7 14V-14a6.5 6.5 0 0 1 13 0V3l12 3q7 2 6 9l-3 14q-2 9 -11 9H4q-6 0 -10 -5L-19 18q-3 -5 1 -8t9 0z" fill="#fffdf4" stroke="#2b2230" stroke-width="3" stroke-linejoin="round"/><path d="M6 4v9M13 6v8" stroke="#2b2230" stroke-width="2.4" stroke-linecap="round"/></g>'

/** The places on it that count as covered, from its tip: down the finger, and over the palm. */
const SPOTS: readonly Point[] = [
  ...[8, 20].map((y) => ({ x: 0, y })),
  ...[30, 41, 52].flatMap((y) => [-14, -2, 10, 20].map((x) => ({ x, y }))),
]
/** The ways it may come from, in degrees round its tip, and what each costs beside a spot that covers something. */
const TURNS = [0, 35, -35, 70, -70, 105, -105] as const
const TURN = 0.8
/** The tip goes no further than this from what it points at, to be at the edge of a number and not on it. */
const STEP = 26
const GAP = 3

const inside = (r: Box, p: Point, by = 0): boolean =>
  p.x > r.x - by && p.x < r.x + r.w + by && p.y > r.y - by && p.y < r.y + r.h + by

/** The words that can be seen in a drawing, from the corner of the window. */
export function wordsIn(drawing: Element, corner: Point): Box[] {
  const seen = (from: Element): boolean => {
    for (let node: Element | null = from; node && node !== drawing; node = node.parentElement) {
      const its = (name: string): string =>
        (node as SVGElement).style.getPropertyValue(name) || (node?.getAttribute(name) ?? '')
      if (its('display') === 'none' || (its('opacity') && Number(its('opacity')) < 0.2))
        return false
    }
    return true
  }
  return [...drawing.querySelectorAll('text')].flatMap((node) => {
    if (!node.textContent.trim() || !seen(node)) return []
    const r = node.getBoundingClientRect()
    if (r.width < 1 || r.height < 1) return []
    return [{ x: r.left - corner.x, y: r.top - corner.y, w: r.width, h: r.height }]
  })
}

/** Back along the way it comes from, until it is off the words it would stand on. */
function clear(at: Point, turn: number, words: readonly Box[]): Point {
  const a = (turn * Math.PI) / 180
  const back = (d: number): Point => ({ x: at.x - Math.sin(a) * d, y: at.y + Math.cos(a) * d })
  for (let d = 0; d <= STEP; d += 2) {
    const p = back(d)
    if (!words.some((r) => inside(r, p, GAP))) return p
  }
  return at
}
const covers = (at: Point, turn: number, words: readonly Box[]): number => {
  const a = (turn * Math.PI) / 180
  const [s, c] = [Math.sin(a), Math.cos(a)]
  return SPOTS.filter((p) => {
    const q = { x: at.x + p.x * c - p.y * s, y: at.y + p.x * s + p.y * c }
    return words.some((r) => inside(r, q, GAP))
  }).length
}

export interface Way {
  readonly from: Point
  readonly to: Point
  readonly turn: number
}
/**
 * Where the hand goes from and to, and the way it is turned, so that it covers the fewest words where it stands still: at
 * both ends, and a little on the way. All in the window's pixels.
 */
export function wayOf(from: Point, to: Point, words: readonly Box[], within: Box): Way {
  let best: { way: Way; cost: number } | null = null
  for (const turn of TURNS) {
    const [a, b] = [clear(from, turn, words), clear(to, turn, words)]
    const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }
    const out = [a, b].filter((p) => {
      const r = (turn * Math.PI) / 180
      return !inside(within, { x: p.x - Math.sin(r) * 44, y: p.y + Math.cos(r) * 44 })
    }).length
    const cost =
      covers(a, turn, words) * 2 +
      covers(b, turn, words) * 2 +
      covers(mid, turn, words) * 0.5 +
      out * 30 +
      (Math.abs(turn) / 35) * TURN
    if (!best || cost < best.cost) best = { way: { from: a, to: b, turn }, cost }
  }
  return best?.way ?? { from, to, turn: 0 }
}
