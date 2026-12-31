// What holds for how every one of Halflife Hollow's shops looks (specs/stalls/w09-hollow-shops.md §5): nothing that is read touches
// anything else that is read, or a button, or is off the window or too small, at every level, before and after a right and a wrong
// answer, in the windows CR-57 names.
import { describe, expect, it } from 'vitest'
import { LEVELS } from '../src/stalls/shop/climb.ts'
import type { Kind } from '../src/stalls/shop/kind.ts'
import { LABEL, openShop } from '../src/stalls/shop/shop.ts'
import type { Round } from '../src/stalls/shop/state.ts'
import { ALL, NONE, NOTCHED, type Size } from './culture-stand.ts'
import { inkOf, kept, open, run, type Ink, type Stand } from './shop-stand.ts'
import type { Edges } from '../src/town-games/stage.ts'

export type Spot = readonly [x: number, y: number, w: number, h: number]
/** Something written, in the window's own pixels. */
export interface Seen {
  readonly words: string
  readonly size: number
  readonly spot: Spot
}
/** All that is written on a layer, and where in the window. `bare`: the words alone, without the chip they are on. */
export function seen(g: Stand, layer: string, bare = false): Seen[] {
  const node = g.root.getElementById(layer)
  if (!node) return []
  const [l = 0, t = 0, w = 1] = (node.getAttribute('viewBox') ?? '').split(/[ ,]+/).map(Number)
  const wide = document.body.firstElementChild ? node.getBoundingClientRect().width : 1
  const k = wide / w
  const of = (i: Ink): Spot => (bare ? null : i.on?.spot) ?? i.spot
  return inkOf(node).map((i) => {
    const [x, y, iw, ih] = of(i)
    return { words: i.words, size: i.size * k, spot: [(x - l) * k, (y - t) * k, iw * k, ih * k] }
  })
}
export const clash = (a: Spot, b: Spot, by = 1): boolean =>
  a[0] + a[2] > b[0] + by &&
  b[0] + b[2] > a[0] + by &&
  a[1] + a[3] > b[1] + by &&
  b[1] + b[3] > a[1] + by

export interface Looked<R extends Round> {
  /** Plays the round to its right answer, by whatever means the shop has, and stops before Submit. */
  readonly right: (g: Stand, round: R) => void
  /** And to a miss. `which`: 0, 1, 2 for different kinds of it. */
  readonly miss: (g: Stand, round: R, which: number) => void
  /** Two pieces of writing that may touch, or one that may be small. */
  readonly may?: (a: string, b: string | null) => boolean
  /** The windows it is looked at in, where that isn't all of CR-57's. */
  readonly windows?: readonly Size[]
  /** What the keeper says of a right one and of a miss, where it isn't "Yes. " and "Not yet. " (HS-11). */
  readonly says?: readonly [right: RegExp, miss: RegExp]
  /** The names of the button that ends the round, and of the one that gives a miss back, where they aren't the frame's (SH-36). */
  readonly called?: readonly [submit: RegExp, again: RegExp]
  /** The rounds of a level that are looked at beside the first, each from another of its three steps: with fewer than 3 it is another step in every window. */
  readonly rounds?: number
}
/** Every fault of what is on the screen now. */
export function faults(
  g: Stand,
  [W, H]: Size,
  safe: Edges,
  may: (a: string, b: string | null) => boolean = () => false,
): string[] {
  const out: string[] = []
  const all = [...seen(g, 'art'), ...seen(g, 'board'), ...seen(g, 'ui')]
  const own = g.big()
  const labels = own.map((b) => b.node.getAttribute('aria-label'))
  const buttons = [...own, ...['Calculator', 'Notepad'].flatMap((name) => g.all(name))]
  buttons.forEach((a, i) => {
    const name = String(a.node.getAttribute('aria-label'))
    if (Math.min(a.w, a.h) < 48) out.push(`${name} is small`)
    if (
      a.x < safe.left - 1 ||
      a.y < safe.top - 1 ||
      a.x + a.w > W - safe.right + 1 ||
      a.y + a.h > H - safe.bottom + 1
    )
      out.push(`${name} is off the window`)
    for (const b of buttons.slice(i + 1))
      if (clash([a.x, a.y, a.w, a.h], [b.x, b.y, b.w, b.h]))
        out.push(`${name} on ${String(b.node.getAttribute('aria-label'))}`)
  })
  const bar: Spot[] = [
    [safe.left + 4, safe.top + 4, 52, 50],
    [W - safe.right - 56, safe.top + 4, 52, 50],
  ]
  all.forEach((a, i) => {
    const [x, y, w, h] = a.spot
    if (
      x < safe.left - 1 ||
      y < safe.top - 1 ||
      x + w > W - safe.right + 1 ||
      y + h > H - safe.bottom + 1
    )
      out.push(`"${a.words}" is off the window`)
    if (a.size < 11.9 && !may(a.words, null)) out.push(`"${a.words}" is only ${a.size.toFixed(1)}`)
    for (const b of all.slice(i + 1))
      if (clash(a.spot, b.spot) && !may(a.words, b.words) && !may(b.words, a.words))
        out.push(`"${a.words}" on "${b.words}"`)
    for (const b of bar) if (clash(a.spot, b)) out.push(`"${a.words}" under the bar`)
    if (labels.includes(a.words)) return
    for (const b of buttons)
      if (clash(a.spot, [b.x, b.y, b.w, b.h]))
        out.push(`"${a.words}" on ${String(b.node.getAttribute('aria-label'))}`)
  })
  return out
}
export function nothingTouches<R extends Round>(
  kind: Kind<R>,
  { right, miss, may, windows, says, called, rounds = 3 }: Looked<R>,
): void {
  const [yes, no] = says ?? [/^Yes\. /, /^Not yet\. /]
  const [send, back] = called ?? [LABEL.submit, LABEL.again]
  const part = {
    open: (box: HTMLElement, host: Parameters<typeof openShop>[1]) =>
      openShop(box, host, kind as unknown as Kind<Round>),
  }
  const all: readonly (readonly [Size, Edges])[] = [
    ...(windows ?? ALL).map((w) => [w, NONE] as const),
    ...(windows ? [] : NOTCHED),
  ]
  describe('nothing the player reads touches anything else it reads', () => {
    all.forEach(([window, safe], nth) => {
      it(`in a window of ${window.join(' by ')}${safe === NONE ? '' : ' with a notch'}`, () => {
        const bad = new Map<string, string>()
        const look = (g: Stand, where: string): void => {
          for (const f of faults(g, window, safe, may)) if (!bad.has(f)) bad.set(f, where)
        }
        for (const level of LEVELS) {
          const pool = kind.rounds.pool(level)
          const first = pool.find((r) => r.id === kind.rounds.fixed[level])
          const some = [
            first,
            // One from each part of the pool, from its easiest rounds to its hardest, and others in every window.
            ...Array.from({ length: rounds }, (_, i) => {
              const part = pool.length / 3
              return pool[Math.floor(((i + nth) % 3) * part + ((nth * 7 + level * 3 + 1) % part))]
            }),
          ].filter((r) => r !== undefined)
          some.forEach((round, i) => {
            const fresh = (): Stand =>
              open(part, { window, safe, calm: true, kept: kept(level, round.id) })
            const end = (g: Stand, way: RegExp): void => {
              g.press(send)
              run(0.7)
              g.tap([window[0] / 2, window[1] / 2])
              run(0.2)
              // What is looked at is what the shop's test says it is.
              expect(g.line(), round.id).toMatch(way)
            }
            const g = fresh()
            look(g, `${round.id} at first`)
            right(g, round)
            run(0.6)
            look(g, `${round.id} before a right one`)
            end(g, yes)
            look(g, `${round.id} right`)
            g.game.stop()
            const h = fresh()
            miss(h, round, i + nth)
            run(0.6)
            look(h, `${round.id} before a miss`)
            end(h, no)
            look(h, `${round.id} missed`)
            // HS-12: and as it is given back.
            h.press(back)
            run(0.6)
            look(h, `${round.id} again`)
            h.game.stop()
          })
        }
        expect([...bad].map(([f, where]) => `${f}: ${where}`)).toEqual([])
      }, 30_000)
    })
  })
}
