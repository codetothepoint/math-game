// specs/towns-and-stalls.md TS-34, TS-61: on every page of the lessons of Eulerwick's shops, what is written in the picture keeps to
// the picture and is on no other, upright and sideways; and on Surveyor's Tent's compass each tag is where its number is (SV-25, SV-26).
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { lessonPage } from '../../src/stalls/bakery/view/lesson.js'
import type { LessonArt } from '../../src/stalls/bakery/view/lesson.js'
import type { Box } from '../../src/stalls/bakery/view/layout.js'
import * as glass from '../../src/stalls/stained-glass/lessons.ts'
import * as glassWords from '../../src/stalls/stained-glass/words.ts'
import * as kites from '../../src/stalls/kite-shop/lessons.ts'
import * as kiteWords from '../../src/stalls/kite-shop/words.ts'
import * as light from '../../src/stalls/lighthouse/lessons.ts'
import * as lightWords from '../../src/stalls/lighthouse/words.ts'
import * as ramp from '../../src/stalls/skate-ramp/lessons.ts'
import * as rampWords from '../../src/stalls/skate-ramp/words.ts'
import * as roads from '../../src/stalls/road-crew/lessons.ts'
import * as roadWords from '../../src/stalls/road-crew/words.ts'
import * as slide from '../../src/stalls/slide-repair/lessons.ts'
import * as slideWords from '../../src/stalls/slide-repair/words.ts'
import * as tent from '../../src/stalls/surveyors-tent/lessons.ts'
import * as tentWords from '../../src/stalls/surveyors-tent/words.ts'
import { setUp, tidy, wideOf } from '../shop-stand.ts'

beforeEach(setUp)
afterEach(tidy)

/** The seven windows, the phone that the owner saw a tag go astray on, and small ones. */
const SIZES = [
  [927, 400],
  [830, 830],
  [400, 860],
  [360, 780],
  [1180, 820],
  [1000, 900],
  [900, 1000],
  [440, 860],
  [360, 640],
  [640, 360],
  [320, 568],
  [568, 320],
] as const
const SHOPS = {
  lighthouse: { art: light.art, lessons: lightWords.LESSONS },
  'surveyors-tent': { art: tent.art, lessons: tentWords.LESSONS },
  'slide-repair': { art: slide.art, lessons: slideWords.LESSONS },
  'skate-ramp': { art: ramp.art, lessons: rampWords.LESSONS },
  'road-crew': { art: roads.art, lessons: roadWords.LESSONS },
  'kite-shop': { art: kites.art, lessons: kiteWords.LESSONS },
  'stained-glass': { art: glass.art, lessons: glassWords.LESSONS },
} as const

interface Seen {
  readonly words: string
  readonly size: number
  readonly x0: number
  readonly y0: number
  readonly x1: number
  readonly y1: number
}
type Turn = readonly [number, number, number, number, number, number]
const times = (a: Turn, b: Turn): Turn => [
  a[0] * b[0] + a[2] * b[1],
  a[1] * b[0] + a[3] * b[1],
  a[0] * b[2] + a[2] * b[3],
  a[1] * b[2] + a[3] * b[3],
  a[0] * b[4] + a[2] * b[5] + a[4],
  a[1] * b[4] + a[3] * b[5] + a[5],
]
function turnOf(text: string): Turn {
  let m: Turn = [1, 0, 0, 1, 0, 0]
  for (const [, kind, list = ''] of text.matchAll(/(\w+)\(([^)]*)\)/g)) {
    const [a = 0, b, c] = list
      .trim()
      .split(/[\s,]+/)
      .map(Number)
    if (kind === 'translate') m = times(m, [1, 0, 0, 1, a, b ?? 0])
    else if (kind === 'scale') m = times(m, [a, 0, 0, b ?? a, 0, 0])
    else if (kind === 'rotate') {
      const [cos, sin] = [Math.cos((a * Math.PI) / 180), Math.sin((a * Math.PI) / 180)]
      m = times(m, [1, 0, 0, 1, b ?? 0, c ?? 0])
      m = times(m, [cos, sin, -sin, cos, 0, 0])
      m = times(m, [1, 0, 0, 1, -(b ?? 0), -(c ?? 0)])
    } else throw new Error(`No ${String(kind)} here yet`)
  }
  return m
}
/** What is written in a picture, and the frames round it: a frame's words are ''. */
function seen(art: string): Seen[] {
  const top = document.createElement('div')
  top.innerHTML = `<svg>${art}</svg>`
  const out: Seen[] = []
  const walk = (e: Element, m: Turn, shown: number): void => {
    const num = (name: string, or = 0): number => Number(e.getAttribute(name) ?? or)
    const here = times(m, turnOf(e.getAttribute('transform') ?? ''))
    const k = shown * num('opacity', 1)
    if (k < 0.05) return
    const put = (x: number, y: number, w: number, h: number, words: string, size = 0): void => {
      const at = [
        [x, y],
        [x + w, y],
        [x, y + h],
        [x + w, y + h],
      ].map(([a = 0, b = 0]) => [
        here[0] * a + here[2] * b + here[4],
        here[1] * a + here[3] * b + here[5],
      ])
      const [xs, ys] = [at.map((p) => p[0] ?? 0), at.map((p) => p[1] ?? 0)]
      const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)]
      out.push({ words, size: size * Math.hypot(here[0], here[1]), x0, x1, y0, y1 })
    }
    const kind = e.tagName.toLowerCase()
    if (kind === 'text' && !e.getAttribute('aria-hidden')) {
      const words = e.textContent
      const [size, anchor] = [num('font-size'), e.getAttribute('text-anchor')]
      const w = wideOf(words, size)
      const back = anchor === 'middle' ? w / 2 : anchor === 'end' ? w : 0
      if (words.trim()) put(num('x') - back, num('y') - size * 0.72, w, size * 0.74, words, size)
    }
    if (kind === 'rect' && e.getAttribute('rx') === '8')
      put(num('x'), num('y'), num('width'), num('height'), '')
    for (const c of e.children) walk(c, here, k)
  }
  walk(top.firstElementChild!, [1, 0, 0, 1, 0, 0], 1)
  return out
}
function page(
  id: keyof typeof SHOPS,
  book: number,
  nth: number,
  [W, H]: readonly [number, number],
) {
  const shop = SHOPS[id]
  let [box, drawn]: [Box | null, string] = [null, '']
  const art: LessonArt = (b, p, a, t, calm) => {
    box = a
    return (drawn = shop.art(b, p, a, t, calm))
  }
  const safe = { top: 0, right: 0, bottom: 0, left: 0 }
  lessonPage({ book, page: nth }, 9000, { W, H, safe }, false, { lessons: shop.lessons, art })
  return { box: box as unknown as Box, seen: seen(drawn) }
}

describe('the pictures of Eulerwick’s lessons', () => {
  for (const id of Object.keys(SHOPS) as (keyof typeof SHOPS)[])
    it(`TS-61: what is written keeps to the picture and is on no other, at ${id}`, () => {
      for (const size of SIZES)
        SHOPS[id].lessons.forEach((pages, book) => {
          pages.forEach((_, nth) => {
            const { box, seen: all } = page(id, book, nth, size)
            const where = `${String(size)}, lesson ${String(book + 1)} page ${String(nth + 1)}`
            // The pale panel is 10 wider than the picture's box on each side, and 4 higher.
            for (const s of all) {
              const over = Math.max(
                box.x - 8 - s.x0,
                s.x1 - (box.x + box.w + 8),
                box.y - 3 - s.y0,
                s.y1 - (box.y + box.h + 3),
              )
              expect(over, `${where}: “${s.words}” past the picture’s edge`).toBeLessThanOrEqual(0)
            }
            const words = all.filter((s) => s.words)
            words.forEach((a, i) => {
              expect(a.size, `${where}: “${a.words}”`).toBeGreaterThan(9)
              for (const b of words.slice(i + 1)) {
                const w = Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0)
                const h = Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0)
                expect(Math.min(w, h), `${where}: “${a.words}” on “${b.words}”`).toBeLessThan(1.5)
              }
            })
          })
        })
    })
})

describe('the arrow round Surveyor’s Tent’s compass', () => {
  it('SV-25: goes on with the slice and waits only before a letter', () => {
    const a = { x: 26, y: 70, w: 388, h: 600 }
    /** How far round its end is, from its own curve: where the last of the rim's arcs ends. */
    const end = (t: number): number | null => {
      const art = tent.art(0, 1, a, t, false)
      const face = /<circle cx="([\d.]+)" cy="([\d.]+)"/.exec(art)!
      const arc =
        /<path d="M[\d.]+ [\d.]+A[\d.]+ [\d.]+ 0 [01] 1 ([\d.]+) ([\d.]+)"[^>]*stroke-width="4.4"/.exec(
          art,
        )
      if (!arc) return null
      const [x, y] = [Number(arc[1]) - Number(face[1]), Number(face[2]) - Number(arc[2])]
      return ((Math.atan2(x, y) * 180) / Math.PI + 360) % 360
    }
    let last = 12
    for (let t = 300; t < 3200; t += 8) {
      const now = end(t)
      if (now === null) continue
      expect(now, `at ${String(t)}`).toBeGreaterThan(last - 1)
      expect(now - last, `at ${String(t)}`).toBeLessThan(14)
      last = now
    }
    expect(last).toBeGreaterThan(258)
    expect(last).toBeLessThan(268)
  })
})

describe('the tags round Surveyor’s Tent’s compass', () => {
  const middle = (s: Seen): readonly [number, number] => [(s.x0 + s.x1) / 2, (s.y0 + s.y1) / 2]
  /** Degrees from North of a tag, from the middle of the compass, and how far off it is against the letters. */
  const aim = (all: readonly Seen[], words: string): readonly [number, number] => {
    const of = (w: string): readonly [number, number] => middle(all.find((s) => s.words === w)!)
    const [n, s, e] = [of('N'), of('S'), of('E')]
    const [cx, cy] = [n[0], (n[1] + s[1]) / 2]
    const [x, y] = of(words)
    return [
      ((Math.atan2(x - cx, cy - y) * 180) / Math.PI + 360) % 360,
      Math.hypot(x - cx, y - cy) / (e[0] - cx),
    ]
  }
  const off = (a: number, b: number): number => Math.abs(((a - b + 540) % 360) - 180)
  for (const size of SIZES)
    it(`SV-25, SV-26: each is by its own place on the rim, and outside it, in ${String(size)}`, () => {
      const tags = [
        [0, 0, '360°', 0, 1],
        [0, 1, '45°', 45, 9],
        [0, 1, '90°', 90, 1],
        [0, 1, '180°', 180, 1],
        [0, 1, '270°', 270, 1],
        [1, 2, '045', 45, 9],
      ] as const
      for (const [book, nth, words, deg, slack] of tags) {
        const [at, far] = aim(page('surveyors-tent', book, nth, size).seen, words)
        expect.soft(off(at, deg), `${words} at ${String(Math.round(at))}°`).toBeLessThan(slack)
        expect.soft(far, words).toBeGreaterThan(1.1)
        expect.soft(far, words).toBeLessThan(1.85)
      }
    })
})
