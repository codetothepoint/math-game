// How Science Fair's tests play it, by keys and by a finger (specs/stalls/w04-science-fair.md).
import { expect, it } from 'vitest'
import { looksOf } from '../src/stalls/science-fair/view.ts'
import {
  LETTERS,
  ROUNDS,
  winners,
  type Eighths,
  type Fair,
} from '../src/stalls/science-fair/rounds.ts'
import { NAME } from '../src/stalls/science-fair/words.ts'
import type { Work } from '../src/stalls/science-fair/work.ts'
import { LEVELS, type Level } from '../src/stalls/shop/climb.ts'
import type { Rect } from '../src/stalls/shop/kind.ts'
import { seededRandom } from '../src/stalls/shared/random.ts'
import type { Point } from '../src/town-games/stage.ts'
import * as part from '../src/stalls/science-fair/open.ts'
import { markX, middle, plan, type Plan } from '../src/stalls/science-fair/plan.ts'
import { POTS } from '../src/stalls/science-fair/plants.ts'
import { seats } from '../src/stalls/science-fair/plot.ts'
import { standSpot } from '../src/stalls/science-fair/scene.ts'
import { kept, open, run, type Stand } from './shop-stand.ts'

export const SEVEN = {
  wide: [927, 400],
  square: [830, 830],
  tall: [400, 860],
  small: [360, 780],
  tablet: [1180, 820],
  unfolded: [1000, 900],
  upright: [900, 1000],
} as const
export const fairOf = (id: string): Fair => {
  const f = ROUNDS.pool(Number(id[0]) as Level).find((r) => r.id === id)
  if (!f) throw new Error(`no round ${id}`)
  return f
}
export const first = (level: Level): Fair => fairOf(ROUNDS.fixed[level])
export const now = (g: Stand): Fair =>
  fairOf((g.state()['unfinished'] as { id: string } | null)?.id ?? '')

/** The two halves of a height, by their keys. */
export function write(g: Stand, h: Eighths): void {
  const [w, p] = [Math.floor(h / 8), h % 8]
  if (w) g.press(NAME.whole(w))
  if (p) g.press(NAME.part(p))
}
/** `off` is added to the height of a plant, to a letter's place or to a sum. */
export interface Off {
  readonly line?: readonly [i: number, by: number]
  readonly plot?: readonly [i: number, by: number]
  readonly sum?: readonly [i: number, by: number]
  readonly pins?: readonly number[]
}
/** All of a round by keys alone. */
export function solve(g: Stand, off: Off = {}): void {
  const f = now(g)
  const by = (o: readonly [number, number] | undefined, i: number): number =>
    o?.[0] === i ? o[1] : 0
  if (f.level !== 5)
    for (let i = f.given; i < f.heights.length; i++) {
      g.press(NAME.plant(i))
      write(g, (f.heights[i] ?? 0) + by(off.line, i))
    }
  else
    f.sums.forEach((s, i) => {
      if (i) g.press(/^Blue team/)
      write(g, s + by(off.sum, i))
    })
  if (f.plot === 'empty' || f.plot === 'given') {
    g.press('Line plot')
    f.heights.forEach((h, i) => {
      if (f.plot === 'given' && i < f.given) return
      g.press(NAME.letter(i))
      g.press(NAME.mark(i, h + by(off.plot, i)))
    })
  }
  ;(off.pins ?? winners(f)).forEach((who, r) => {
    g.press(NAME.ribbon(f, r))
    g.press(NAME.give(f, r, who))
  })
  if (f.level === 4) write(g, (f.sums[0] ?? 0) + by(off.sum, 0))
}
export const play = (g: Stand): void => {
  // Once more from the start after a miss or a right one: what is there is taken out first.
  const was = g.work<Work>()
  if (was?.pins.every((p) => p !== null)) return
  solve(g)
}
const sure = <T>(is: T | undefined | null): T => {
  if (is === undefined || is === null) throw new Error('not there')
  return is
}
export const letter = (i: number): string => LETTERS[i] ?? ''

// ── by a finger ──
export type Window = readonly [number, number]
/** The shop open on a level's first round, with its plan in the window's own dp. */
export function at(level: Level, window: Window, work: unknown = null, calm = false) {
  const f = first(level)
  const g = open(part, { window, calm, kept: kept(level, f.id, work ? { work, begun: true } : {}) })
  const box = g.root.getElementById('art')?.getAttribute('viewBox') ?? ''
  const [l, t, w, h] = box.split(' ').map(Number) as [number, number, number, number]
  const view = {
    left: l,
    top: t,
    right: l + w,
    bottom: t + h,
    dp: w / window[0],
    tall: false,
    safe: { top: 0, right: 0, bottom: 0, left: 0 },
  }
  const { looks, high } = looksOf(f, seededRandom(7))
  const p = plan({ view }, f, high)
  const px = (q: Point): [number, number] => [(q.x - l) / view.dp, (q.y - t) / view.dp]
  const pot = (i: number): Point => {
    const s = standSpot(p, looks, i, f.given)
    return { x: s.x, y: s.y + (POTS[looks[i]?.size ?? 0][1] * s.inch) / 192 }
  }
  return { g, f, p, px, pot, looks, dp: view.dp }
}
/** A finger that goes there in small steps, and lets go. */
export function pull(
  g: Stand,
  a: [number, number],
  b: [number, number],
  more: PointerEventInit = {},
  drop = true,
): void {
  g.send('down', a, 'art', more)
  for (let i = 1; i <= 8; i++)
    g.send('move', [a[0] + ((b[0] - a[0]) * i) / 8, a[1] + ((b[1] - a[1]) * i) / 8], 'art', more)
  run(0.1)
  if (drop) {
    g.send('up', b, 'art', more)
    run(1.2)
  }
}
export const work = (g: Stand): Work => {
  const is = g.work<Work>()
  if (!is) throw new Error('no work yet')
  return is
}
export const art = (g: Stand): string => g.root.getElementById('art')?.innerHTML ?? ''
export const press = (g: Stand, r: Rect, px: (q: Point) => [number, number]): void => {
  g.tap(px(middle(r)))
}
export const ringOf = (p: Plan): Point => ({ x: p.bench.rim.x, y: p.bench.rim.y + 20 })

/** Every level from its opening to a right round, all of it by drags and presses. A file has a few of the windows. */
export const playsByFinger = (names: readonly string[]): void => {
  for (const [name, window] of Object.entries(SEVEN).filter(([n]) => names.includes(n)))
    for (const pointerType of name === 'wide' ? ['touch', 'mouse'] : ['touch'])
      it(`plays every level through (${name}, ${pointerType})`, () => {
        const more = { pointerType }
        for (const level of LEVELS) {
          const { g, f, p, px, pot } = at(level, window)
          const keys = (h: number): void => {
            if (h >= 8) press(g, sure(p.keys[0]?.[Math.floor(h / 8)]), px)
            if (h % 8) press(g, sure(p.keys[1]?.[(h % 8) - 1]), px)
          }
          if (level < 5)
            for (let i = f.given; i < f.heights.length; i++) {
              const h = sure(f.heights[i])
              pull(g, px(pot(i)), px(ringOf(p)), more)
              expect(work(g).at, `plant ${String(i)}`).toBe(i)
              keys(h)
              expect(work(g).lines[i]).toEqual({
                w: Math.floor(h / 8),
                p: h % 8 || null,
              })
            }
          else
            f.sums.forEach((s, i) => {
              press(g, sure(p.sums[i]).all, px)
              keys(s)
            })
          // The plot opens by itself with the last height, or where that is of whole inches, by its tab.
          if (p.tray && work(g).tab === 'stand') press(g, sure(p.tabs?.[1]), px)
          if (p.tray)
            f.heights.forEach((h, i) => {
              if (work(g).plot[i] !== null) return
              const to = { x: markX(p.plot, h), y: p.plot.y - 60 }
              pull(g, px(middle(sure(p.tray?.cells[i]).tile)), px(to), more)
              expect(work(g).plot[i], `letter ${String(i)}`).toBe(h)
            })
          winners(f).forEach((who, r) => {
            const seat = seats(p.plot, work(g).plot, work(g).order)[who]
            const to =
              level === 5
                ? middle(sure(p.sums[who]).all)
                : f.plot === 'none'
                  ? pot(who)
                  : sure(seat)
            pull(g, px(sure(p.prizes[r]).at), px(to), more)
            expect(work(g).pins[r]).toBe(who)
          })
          if (level === 4) keys(sure(f.sums[0]))
          expect(g.key('Submit').node.disabled).toBe(false)
          g.press('Submit')
          run(14)
          expect(g.line()).toMatch(/^Yes\. /)
          g.game.stop()
        }
      }, 40_000)
}
