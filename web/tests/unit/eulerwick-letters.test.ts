// specs/games/w04-compass-point.md, "What each number and thing": every word and number on the screen of one of Eulerwick's puzzles is
// at least 13 dp high, in all seven windows, keeps to its card, and is on no other.
import { describe, expect, it } from 'vitest'
import * as light from '../../src/town-games/bouncing-light/light.ts'
import * as caves from '../../src/town-games/bouncing-light/open.ts'
import { sheetFor } from '../../src/town-games/fair.ts'
import { layOf } from '../../src/town-games/bouncing-light/lay.ts'
import * as table from '../../src/town-games/fold-and-snip/open.ts'
import * as paper from '../../src/town-games/fold-and-snip/paper.ts'
import { PICTURES } from '../../src/town-games/fold-and-snip/pictures.ts'
import * as lanes from '../../src/town-games/lamplighter/lanes.ts'
import { MAPS } from '../../src/town-games/lamplighter/maps.ts'
import * as green from '../../src/town-games/lamplighter/open.ts'
import * as cart from '../../src/town-games/right-turns/cart.ts'
import * as rights from '../../src/town-games/right-turns/open.ts'
import { ORDERS } from '../../src/town-games/right-turns/orders.ts'
import type { TownGameModule } from '../../src/town-games/types.ts'
import { wideOf } from '../shop-stand.ts'
import { delivered, lit, made, walkedFrom } from './eulerwick-solve.ts'
import { EACH, type Game } from './fourfair-hand.ts'
import { open, screen } from './up-close.ts'

const LEAST = 13

interface Word {
  readonly words: string
  /** How high its letters are, in dp. */
  readonly size: number
  readonly turned: boolean
  /** From the foot of its letters to the top of a big one, on the window. */
  readonly box: readonly [x0: number, y0: number, x1: number, y1: number]
}
/** What is written in the drawing, and the boxes that nothing moves or turns. */
function written(g: Game): { all: Word[]; boxes: Word['box'][] } {
  const [l = 0, t = 0, w = 1] = (g.art.getAttribute('viewBox') ?? '').split(' ').map(Number)
  const dp = w / screen.size[0]
  const seen = (e: Element): boolean => !e.closest('[visibility="hidden"]')
  const on = (x0: number, y0: number, x1: number, y1: number) =>
    [(x0 - l) / dp, (y0 - t) / dp, (x1 - l) / dp, (y1 - t) / dp] as const
  const all = [...g.art.querySelectorAll('text')].filter(seen).map((e): Word => {
    const is = (k: string): number => Number(e.getAttribute(k))
    let [x, y, k, turned] = [is('x'), is('y'), 1, false]
    for (let up = e.parentElement; up && up.id !== 'art'; up = up.parentElement) {
      const steps = [...(up.getAttribute('transform') ?? '').matchAll(/(\w+)\(([^)]*)\)/g)]
      for (const [, what, by = ''] of steps.toReversed()) {
        const [a = 0, b] = by.split(/[ ,]+/).map(Number)
        if (what === 'scale') [x, y, k] = [x * a, y * (b ?? a), k * a]
        if (what === 'translate') [x, y] = [x + a, y + (b ?? 0)]
        if (what === 'rotate') turned = true
      }
    }
    const size = is('font-size') * k
    const half = wideOf(e.textContent, size) / 2
    const box = on(x - half, y - size * 0.7, x + half, y)
    return { words: e.textContent, size: size / dp, turned, box }
  })
  const boxes = [...g.art.querySelectorAll('rect')]
    .filter((e) => seen(e) && !e.closest('[transform]'))
    .map((e) => {
      const [x = 0, y = 0, w = 0, h = 0] = ['x', 'y', 'width', 'height'].map((k) => Number(e.getAttribute(k))) // prettier-ignore
      return on(x, y, x + w, y + h)
    })
  return { all, boxes }
}
function legible(part: TownGameModule, kept: string, what: string): string[] {
  const g = open(part, { kept, calm: true })
  const { all, boxes } = written(g)
  expect(all.length, what).toBeGreaterThan(1)
  for (const w of all) {
    const at = `${what}: ${w.words}`
    expect(w.size, at).toBeGreaterThanOrEqual(LEAST)
    if (w.turned) continue
    const [x0, y0, x1, y1] = w.box
    // the smallest box under it is the card, or the sign, that it is on
    const [cx, cy] = [(x0 + x1) / 2, (y0 + y1) / 2]
    const [card] = boxes
      .filter(([a, b, c, d]) => cx > a && cx < c && cy > b && cy < d)
      .sort((p, q) => (p[2] - p[0]) * (p[3] - p[1]) - (q[2] - q[0]) * (q[3] - q[1]))
    if (!card) throw new Error(`${at} is on nothing`)
    expect(Math.min(x0 - card[0], card[2] - x1), `${at}, to the side`).toBeGreaterThan(2)
    expect(Math.min(y0 - card[1], card[3] - y1), `${at}, over and under`).toBeGreaterThan(2)
    expect(Math.min(x0, y0, screen.size[0] - x1, screen.size[1] - y1), `${at}, in the window`).toBeGreaterThan(0) // prettier-ignore
    for (const o of all)
      if (o !== w && !o.turned) expect(o.box[0] < x1 && x0 < o.box[2] && o.box[1] < y1 && y0 < o.box[3], `${at}, on ${o.words}`).toBe(false) // prettier-ignore
  }
  g.game.stop()
  return all.map((w) => w.words)
}
/** A walk that can go no further with lamps still dark, if the map has one. */
function stuck(w: lanes.Walk): lanes.Walk | null {
  if (lanes.isStuck(w)) return w
  for (const lane of lanes.isDone(w) ? [] : lanes.open(w)) {
    const on = stuck(lanes.go(w, lane))
    if (on) return on
  }
  return null
}

describe.each(EACH)('in a window of %s', (size) => {
  it('CO-106: what Lamplighter says can be read', () => {
    screen.size = [...size]
    const said: string[] = []
    // the first, the town itself, and one to pick the start of
    for (const map of [0, 1, MAPS.findIndex((_, i) => lanes.fresh(i).start === null)]) {
      const from = walkedFrom(map).find((s) => s.way)
      const set = lanes.setOut(lanes.fresh(map), from?.start ?? 0)
      const all = [lanes.fresh(map), stuck(set), { ...set, way: from?.way ?? [] }]
      for (const w of all) if (w) said.push(...legible(green, lanes.write(w), `map ${String(map)}`))
    }
    expect(said.join(' ')).toMatch(/Tap a circle for.*No new lane here/)
    expect(said).toContain('Every lamp is lit!')
  })

  it('CO-202, CO-203: what Bouncing light says can be read, whoever comes out', () => {
    screen.size = [...size]
    light.BOARDS.forEach((b, board) => {
      const done = lit(board, b.mirrors)[0] as light.Play
      for (const play of [light.fresh(board), light.takeBack(done, 0), done])
        legible(caves, light.write(play), `hollow ${String(board)}`)
    })
  })

  it('CO-301, CO-302, CO-305: what Fold and snip says can be read, on the folds’ cards too', () => {
    screen.size = [...size]
    const said = new Set<string>()
    PICTURES.forEach((_, i) => {
      const done = made(i)
      const less = done.cut.slice(1)
      // what is said on the way is the same for every picture
      const on = [done, { ...done, open: false }, { ...done, open: false, cut: less }, { ...done, cut: less }] // prettier-ignore
      for (const play of [paper.fresh(i), ...on.slice(0, i < 3 ? 4 : 1)])
        for (const w of legible(table, paper.write(play), `picture ${String(i)}`)) said.add(w)
    })
    for (const w of ['2', '3', 'Tap again to put back', 'No snips left.', 'the red squares']) expect([...said], w).toContain(w) // prettier-ignore
  })

  it('CO-901, CO-903, CO-904: what Right turns only says can be read', () => {
    screen.size = [...size]
    const said = ORDERS.flatMap(
      (_, i) =>
      [cart.fresh(i), delivered(i), ...(i === 2 ? [cart.go(cart.fresh(2), 'right')] : [])].flatMap((t) => legible(rights, cart.write(t), `order ${String(i)}`)), // prettier-ignore
    )
    expect(said.join(' ')).toMatch(/Right turns only.*Straight on.*fine, too\..*Ice cream.*for Inge.*Delivered!.*No way on\.\s+Take a step back\./) // prettier-ignore
  })

  it('CO-201: Hasan, turban and all, is clear of the tray of every hollow', () => {
    const { sheet } = sheetFor(size[0], size[1], { top: 0, right: 0, bottom: 0, left: 0 })
    light.BOARDS.forEach((b, board) => {
      const { box, hasan } = layOf(sheet, b)
      const [x, y, k] = hasan
      const beside = x - 31 * k - (box[0] + box[2])
      const under = y - 124 * k - (box[1] + box[3])
      expect(Math.max(beside, under), `hollow ${String(board)}`).toBeGreaterThan(3)
    })
  })
})
