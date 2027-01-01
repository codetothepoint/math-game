// A town game up close, for the tests: a pretend window, a clock the test turns by hand, and a finger.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { StallGame } from '../../src/stalls/types.ts'
import { untilBegun } from '../../src/town-games/opening.ts'
import type { TownGameModule } from '../../src/town-games/types.ts'

let frames: FrameRequestCallback[] = []
let clock = 0
/** The pretend window. */
export const screen: { size: [w: number, h: number] } = { size: [400, 850] }
let games: StallGame[] = []

beforeEach(() => {
  frames = []
  clock = 0
  screen.size = [400, 850]
  games = []
  vi.stubGlobal('requestAnimationFrame', (f: FrameRequestCallback) => frames.push(f))
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(
    () => new DOMRect(0, 0, ...screen.size),
  )
})
/** The real one, whatever a test puts in its place. */
const later = globalThis.setTimeout
afterEach(async () => {
  for (const g of games) g.stop()
  games = []
  frames = []
  document.body.innerHTML = ''
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  // the pretend browser lets go of what was open only once it has had a turn: without one, a file of many games fills the memory
  await new Promise((done) => later(done, 0))
})

/** Whether anything is still moving. */
export const moving = (): boolean => frames.length > 0
/** Drops every game that is open, and all that was moving. */
export function forget(): void {
  games = []
  frames = []
}
export function run(seconds: number): void {
  for (let i = 0; i < seconds * 50; i++) {
    clock += 20
    const now = frames
    frames = []
    for (const f of now) f(clock)
  }
}

export function open(part: TownGameModule, { calm = false, kept = null as string | null } = {}) {
  const box = document.createElement('div')
  document.body.append(box)
  const played: string[] = []
  const steps: (number | undefined)[] = []
  const wrote: string[] = []
  const aside: string[] = []
  let shows = true // its opening line
  const line = untilBegun(
    {
      calm,
      read: () => kept,
      write: (text) => {
        wrote.push(text)
      },
      setAside: (text) => {
        aside.push(text)
      },
      play: (sound, step) => {
        played.push(sound)
        steps.push(step)
      },
    },
    () => {
      shows = false
    },
  )
  const game = part.open(box, line.host)
  shows = line.opened()
  games.push(game)
  const root = box.shadowRoot as ShadowRoot
  const art = root.getElementById('art') as unknown as SVGSVGElement
  const send = (type: string, x: number, y: number, more: PointerEventInit = {}): void => {
    art.dispatchEvent(
      new PointerEvent(`pointer${type}`, {
        pointerId: 1,
        isPrimary: true,
        clientX: x,
        clientY: y,
        bubbles: true,
        ...more,
      }),
    )
  }
  run(0.1)
  /** A key, and where it lies on the window. */
  const key = (name: string | RegExp) => {
    const node = [...root.querySelectorAll('button')].find((b) => {
      const label = b.getAttribute('aria-label') ?? ''
      return typeof name === 'string' ? label === name : name.test(label)
    })
    if (!node) throw new Error(`no key ${String(name)}`)
    const [x = 0, y = 0] = [...node.style.transform.matchAll(/-?[\d.]+/g)].map(Number)
    const [w, h] = [parseFloat(node.style.width), parseFloat(node.style.height)]
    return { node, w, h, x: x + w / 2, y: y + h / 2 }
  }
  const drag = (a: [number, number], b: [number, number]): void => {
    send('down', ...a)
    send('move', (a[0] + b[0]) / 2, (a[1] + b[1]) / 2)
    send('move', ...b)
    send('up', ...b)
  }
  return {
    game,
    root,
    art,
    send,
    key,
    drag,
    played,
    steps,
    seen: (nodes: Iterable<Element>) =>
      [...nodes].filter((n) => n.getAttribute('visibility') !== 'hidden').length,
    wrote,
    aside,
    line: () => shows,
    tap: (x: number, y: number) => {
      send('down', x, y)
      send('up', x, y)
    },
    said: () => root.getElementById('say')?.textContent ?? '',
    last: () => JSON.parse(wrote.at(-1) ?? 'null') as Record<string, unknown> | null,
  }
}

/** TG-28, GF-30: something is behind every corner and side of the window, whatever its shape, and nothing is drawn out of nonsense. */
export function drawnToTheEdges(part: TownGameModule): void {
  for (const shape of [
    [400, 850],
    [850, 380],
    [863, 360],
    [720, 780],
    [780, 720],
    [320, 480],
    [1300, 620],
  ] as const) {
    screen.size = [...shape]
    const { root } = open(part)
    // something is behind every corner and the middle of every side: a background is made of rects that aren't moved or turned
    const [l = 0, t = 0, w = 0, h = 0] = (root.querySelector('#art')?.getAttribute('viewBox') ?? '')
      .split(' ')
      .map(Number)
    const rects = [...root.querySelectorAll('#art rect')]
      .filter((e) => !e.closest('[transform]'))
      .map((e) => ['x', 'y', 'width', 'height'].map((k) => Number(e.getAttribute(k) ?? 0)))
    for (const u of [0.002, 0.5, 0.998])
      for (const v of [0.002, 0.5, 0.998]) {
        const [x, y] = [l + u * w, t + v * h]
        const under = rects.some(
          ([a = 0, b = 0, c = 0, d = 0]) => x >= a && x <= a + c && y >= b && y <= b + d,
        )
        expect(under, `${shape.join(' by ')}: something at ${u}, ${v}`).toBe(true)
      }
    for (const e of root.querySelectorAll('#art *'))
      for (const { name, value } of e.attributes) {
        const what = `${shape.join(' by ')}: ${e.tagName} ${name}="${value}"`
        expect(value, what).not.toMatch(/NaN|undefined|Infinity/)
        if (['width', 'height', 'r', 'rx', 'ry'].includes(name))
          expect(parseFloat(value), what).toBeGreaterThanOrEqual(0)
      }
  }
}

export const WINDOWS = [
  [400, 850],
  [850, 380],
  [720, 780],
  [360, 640],
] as const
/** What holds for every toy and puzzle, whichever town it is in (TG-24 to TG-31, TG-50). */
export function holdUpClose(ALL: readonly (readonly [name: string, part: TownGameModule])[]): void {
  describe('each of them', () => {
    it.each(ALL)(
      'TG-24, GF-31: %s has nothing smaller than a finger or off the window',
      (_, part) => {
        for (const [w, h] of WINDOWS) {
          screen.size = [w, h]
          const { root } = open(part)
          for (const b of root.querySelectorAll('button')) {
            const [x = 0, y = 0] = [...b.style.transform.matchAll(/-?[\d.]+/g)].map(Number)
            const [bw, bh] = [parseFloat(b.style.width), parseFloat(b.style.height)]
            const what = `${String(w)} by ${String(h)}: ${b.getAttribute('aria-label') ?? ''}`
            expect(Math.min(bw, bh), what).toBeGreaterThanOrEqual(48)
            expect(x >= 0 && y >= 0 && x + bw <= w + 0.5 && y + bh <= h + 0.5, what).toBe(true)
          }
        }
      },
    )

    it.each(ALL)(
      'TG-28, GF-30: %s is drawn right to the edges in every window shape',
      (_, part) => {
        drawnToTheEdges(part)
      },
    )

    it.each(ALL)(
      'TG-27, TG-31: %s says its line until play begins, and sets aside what it can’t read',
      (_, part) => {
        expect(open(part).line()).toBe(true)
        const g = open(part, { kept: 'what is this' })
        expect(g.aside).toEqual(['what is this'])
        expect(g.line()).toBe(true)
      },
    )

    it.each(ALL)(
      'TG-25, TG-50: %s shows a first move by itself, and under reduce motion holds still',
      (_, part) => {
        open(part)
        run(1)
        expect(moving()).toBe(true)
      },
    )

    it.each(ALL)('TG-50: %s rests under reduce motion', (_, part) => {
      open(part, { calm: true })
      run(1)
      expect(moving()).toBe(false)
    })
  })
}
