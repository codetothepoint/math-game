// One of the seven shops, open on a pretend window, with a clock the test turns by hand (specs/stalls/w04-octus-shops.md §9).
import { vi } from 'vitest'
import { makePen, type Drawn } from './drawn-words.ts'
import type { StallGame, StallHost, StallModule } from '../src/stalls/types.ts'
import { withTools } from '../src/tools/open.ts'
import type { makeTools } from '../src/tools/tools.ts'
import type { Edges } from '../src/town-games/stage.ts'

/** A folded phone held sideways, the unfolded one, and a folded one held upright (SH-30); a small phone, and a tablet. */
export const WINDOWS = {
  wide: [927, 400],
  square: [830, 830],
  tall: [400, 860],
  small: [360, 780],
  tablet: [1180, 820],
} as const
type Size = readonly [w: number, h: number]

/** How wide each letter is in Fredoka and in Kalam, in hundredths of its size. */
const LETTERS =
  ' !(),-.0123456789:?=×−≈°ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyzñé’$%+/÷'
const FREDOKA =
  '24 25 36 36 22 40 22 57 38 57 57 55 49 52 52 54 52 22 48 45 49 54 54 38 71 61 63 66 60 61 72 65 24 53 60 57 81 67 72 60 78 60 54 64 68 73 95 69 64 60 56 55 50 55 54 42 55 56 25 23 51 31 79 57 56 54 54 43 46 43 57 58 74 54 58 55 57 54 22 44 78 49 49 47'
const KALAM =
  '39 48 48 53 26 53 24 51 30 58 55 55 51 54 47 59 51 25 61 67 43 60 76 42 63 62 62 67 55 54 60 65 31 49 60 55 76 63 62 55 66 60 55 54 60 53 79 59 56 65 51 57 49 54 49 44 48 56 26 26 49 27 82 55 46 54 52 36 47 45 49 42 71 47 52 48 55 45 35 59 99 60 28 60'
const table = (s: string): ReadonlyMap<string | undefined, number> =>
  new Map(s.split(' ').map((w, i) => [LETTERS[i], Number(w) / 100]))
const [print, hand] = [table(FREDOKA), table(KALAM)]
export const wideOf = (words: string, size: number, byHand = false): number =>
  // A space that no row ends at is as wide as any other.
  [...words.replaceAll('\u00a0', ' ')].reduce(
    (sum, c) => sum + ((byHand ? hand : print).get(c) ?? 0.6) * size,
    0,
  )
const CANVASES: readonly string[] = ['room', 'work', 'live']
const pens = new WeakMap<HTMLCanvasElement, ReturnType<typeof makePen>>()
/**
 * Words are as wide in the test as the game's own fonts have them. The drawing's ruler is made once, as its file is read, so
 * this is called before that (`vi.hoisted`), and what it answers puts back what was there.
 */
export function letters(): () => void {
  const real = HTMLCanvasElement.prototype.getContext
  let [size, byHand] = [16, false]
  // The same few words are measured over and over: how wide each is at a size of 1.
  const known = [new Map<string, number>(), new Map<string, number>()] as const
  const fonts = new Map<string, readonly [size: number, byHand: boolean]>()
  const ruler = {
    set font(f: string) {
      const one =
        fonts.get(f) ??
        ([parseFloat(/([\d.]+)px/.exec(f)?.[1] ?? '16'), f.includes('Kalam')] as const)
      fonts.set(f, one)
      ;[size, byHand] = one
    },
    measureText(t: string) {
      const all = known[byHand ? 1 : 0]
      const one = all.get(t) ?? wideOf(t, 1, byHand)
      all.set(t, one)
      return { width: one * size }
    },
  }
  HTMLCanvasElement.prototype.getContext = (() => ruler) as unknown as typeof real
  return () => {
    HTMLCanvasElement.prototype.getContext = real
  }
}

type Spot = readonly [x: number, y: number, w: number, h: number]
export interface Ink {
  readonly words: string
  readonly fill: string
  readonly size: number
  /** From the foot of a letter to the top of a big one. */
  readonly spot: Spot
  /** The chip or the pill it is on, where it is on one: a box drawn just before it. */
  readonly on: { readonly spot: Spot; readonly fill: string } | null
}
/** What is written in a drawing and can be seen, and where. */
export function inkOf(from: Element): Ink[] {
  const out: Ink[] = []
  const walk = (el: Element, x0: number, y0: number, k0: number, seen: number): void => {
    for (const c of el.children) {
      if (c.getAttribute('aria-hidden')) continue
      const t = c.getAttribute('transform') ?? ''
      const [, dx = 0, dy = 0] = (/translate\(([-\d.]+) ([-\d.]+)\)/.exec(t) ?? []).map(Number)
      const k = k0 * Number(/scale\(([\d.]+)\)/.exec(t)?.[1] ?? 1)
      const [x, y] = [x0 + dx * k0, y0 + dy * k0]
      const shows = seen * Number(c.getAttribute('opacity') ?? 1)
      if (c.tagName.toLowerCase() !== 'text') {
        walk(c, x, y, k, shows)
        continue
      }
      if (shows <= 0.5) continue
      const num = (e: Element, a: string): number => Number(e.getAttribute(a)) * k
      const words = c.textContent
      const size = num(c, 'font-size')
      const w = wideOf(words, size, (c.getAttribute('font-family') ?? '').includes('Kalam'))
      const at = c.getAttribute('text-anchor')
      const left = x + num(c, 'x') - (at === 'middle' ? w / 2 : at === 'end' ? w : 0)
      const spot: Spot = [left, y + num(c, 'y') - size * 0.71, w, size * 0.71]
      const was = c.previousElementSibling
      const under: Spot | null =
        was?.tagName.toLowerCase() === 'rect'
          ? [x + num(was, 'x'), y + num(was, 'y'), num(was, 'width'), num(was, 'height')]
          : null
      // The words stand in the middle of what they are on.
      const own =
        under !== null &&
        at === 'middle' &&
        Math.abs(under[0] + under[2] / 2 - left - w / 2) < 1 &&
        Math.abs(under[1] + under[3] / 2 - spot[1] - spot[3] / 2) < size * 0.15
      out.push({
        words,
        size,
        fill: c.getAttribute('fill') ?? '',
        spot,
        on: under && own ? { spot: under, fill: was?.getAttribute('fill') ?? '' } : null,
      })
    }
  }
  walk(from, 0, 0, 1, 1)
  return out
}

/** SH-01: what the keeper's words lie over: each thing written in the scene, and each button of the shop's own. */
export function underLine(g: Stand): string[] {
  const card = g.root.querySelector('#line rect')
  const art = g.root.getElementById('art')
  if (!card || !art) return []
  const at = (name: string): number => Number(card.getAttribute(name))
  const [x, y, w, h] = [at('x'), at('y'), at('width'), at('height')]
  const meets = ([X, Y, W, H]: Spot): boolean =>
    X < x + w - 1 && x < X + W - 1 && Y < y + h - 1 && y < Y + H - 1
  // The scene has units of its own, and the line and the buttons are in the window's.
  const [left = 0, top = 0, wide = 1] = (art.getAttribute('viewBox') ?? '').split(' ').map(Number)
  const k = art.getBoundingClientRect().width / wide
  return [
    ...inkOf(art)
      .filter(({ spot: [X, Y, W, H] }) => meets([(X - left) * k, (Y - top) * k, W * k, H * k]))
      .map((it) => it.words),
    ...g
      .all(/./)
      .filter((b) => meets([b.x, b.y, b.w, b.h]))
      .map((b) => b.node.getAttribute('aria-label') ?? ''),
  ]
}

/** Where a word stands in the window, as a browser has it: from under its line to over its big letters. */
export function wordBox(node: Element, [W, H]: Size): DOMRect {
  const size = Number(node.getAttribute('font-size') ?? 0)
  const wide = wideOf(
    node.textContent,
    size,
    (node.getAttribute('font-family') ?? '').includes('Kalam'),
  )
  const anchor = node.getAttribute('text-anchor')
  const at = (name: string): number => Number(node.getAttribute(name) ?? 0)
  let [x, y] = [at('x') - (anchor === 'middle' ? wide / 2 : anchor === 'end' ? wide : 0), at('y')]
  y -= size * 0.95
  let [w, h] = [wide, size * 1.2]
  for (let up: Element | null = node; up; up = up.parentElement) {
    if (up.tagName.toLowerCase() === 'svg') {
      const [l = 0, t = 0, all = W, high = H] = (up.getAttribute('viewBox') ?? '')
        .split(/[ ,]+/)
        .filter(Boolean)
        .map(Number)
      return new DOMRect(((x - l) * W) / all, ((y - t) * H) / high, (w * W) / all, (h * H) / high)
    }
    // Moved, turned and sized by turns, the last one first.
    const steps = [...(up.getAttribute('transform') ?? '').matchAll(/(\w+)\(([^)]*)\)/g)]
    for (const [, what, how = ''] of steps.toReversed()) {
      const [a = 0, b] = how.split(/[ ,]+/).filter(Boolean).map(Number)
      if (what === 'translate') [x, y] = [x + a, y + (b ?? 0)]
      if (what === 'scale') [x, y, w, h] = [x * a, y * (b ?? a), w * a, h * (b ?? a)]
    }
    if (up.tagName.toLowerCase() === 'g' && w < 0) [x, w] = [x + w, -w]
  }
  return new DOMRect(x, y, w, h)
}

let frames: FrameRequestCallback[] = []
let clock = 0
let size: Size = WINDOWS.tall
let edges: Edges | null = null
let games: StallGame[] = []
let make: typeof makeTools | null = null

export function setUp(): void {
  frames = []
  clock = 0
  games = []
  make = null
  vi.stubGlobal('Path2D', function (): object {
    return new Proxy({}, { get: () => () => undefined })
  })
  vi.stubGlobal('requestAnimationFrame', (f: FrameRequestCallback) => frames.push(f))
  const rect = (): DOMRect => new DOMRect(0, 0, ...size)
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(rect)
  vi.spyOn(SVGElement.prototype, 'getBoundingClientRect').mockImplementation(function (
    this: SVGElement,
  ) {
    return this.tagName.toLowerCase() === 'text' ? wordBox(this, size) : rect()
  })
  // The first stalls draw on the canvases of a page of their own, and what they write there is looked at.
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(function (
    this: HTMLCanvasElement,
  ) {
    if (!CANVASES.includes(this.id)) return null
    const own = pens.get(this) ?? makePen()
    pens.set(this, own)
    return own.pen
  } as unknown as typeof HTMLCanvasElement.prototype.getContext)
  const styles = globalThis.getComputedStyle
  vi.stubGlobal('getComputedStyle', (el: Element) => {
    if (el.id !== 'safe' || !edges) return styles(el)
    const { top, right, bottom, left } = edges
    return {
      top: `${String(top)}px`,
      right: `${String(right)}px`,
      bottom: `${String(bottom)}px`,
      left: `${String(left)}px`,
    }
  })
}
/** For the shops of Halflife Hollow, which have the game's tools over them (TS-59). */
export async function setUpHollow(): Promise<void> {
  setUp()
  // Not before `letters` has been called: it brings the drawing's ruler with it.
  make = (await import('../src/tools/tools.ts')).makeTools
}
export async function tidy(): Promise<void> {
  for (const g of games) g.stop()
  document.body.innerHTML = ''
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  // Whatever a weak reference was read from is held until the engine is next idle, which it never is between tests that wait for
  // nothing: a file that opens a shop a thousand times would keep them all.
  await new Promise((done) => setTimeout(done))
}
/** 20 pictures a second: the longest step a stall takes at once (stage.ts), so the fewest pictures it has to hold up with. */
const FRAME = 50
export function run(seconds: number): void {
  for (let left = Math.ceil(seconds * 50 - 1e-9) * 20; left > 0; left -= FRAME) {
    clock += Math.min(FRAME, left)
    const now = frames
    frames = []
    for (const f of now) f(clock)
  }
}

/** A shop's stored state with a round on the go. */
export const kept = (level: number, id: string, more: object = {}, state: object = {}): string =>
  JSON.stringify({
    v: 1,
    level,
    climb: 0,
    fall: 0,
    run: 0,
    stars: 0,
    reachedLevel4: false,
    lastVisitDay: '2999-01-01',
    dayCheck: null,
    met: [1, 2, 3, 4, 5],
    lastId: null,
    ...state,
    unfinished: { level, id, seed: 7, fixed: false, counts: 'all', work: null, ...more },
  })

/** The window gets another size, as a phone that is turned does. */
export function turned(window: Size): void {
  size = window
  vi.stubGlobal('innerWidth', window[0])
  vi.stubGlobal('innerHeight', window[1])
  globalThis.dispatchEvent(new Event('resize'))
}
export interface Open {
  readonly window?: Size
  /** What a notch and the bar for going home take of it. */
  readonly safe?: Edges
  readonly calm?: boolean
  readonly kept?: string | null
  /** Its world, which says which tools it has: without it they are World 9's. */
  readonly world?: number
  /** What was in the tools, and who is told what is in them now. */
  readonly tools?: { read(): string | null; write(text: string | null): void }
}
export function open(
  part: StallModule,
  { window = WINDOWS.tall, safe, calm = false, kept = null, tools, world = 9 }: Open = {},
) {
  size = window
  edges = safe ?? null
  // The first stalls ask the page itself how big it is.
  vi.stubGlobal('innerWidth', window[0])
  vi.stubGlobal('innerHeight', window[1])
  const box = document.createElement('div')
  document.body.append(box)
  const played: string[] = []
  const wrote: string[] = []
  const aside: string[] = []
  const bars: { hidden: boolean }[] = []
  const host: StallHost = {
    calm,
    read: () => kept,
    write: (text) => {
      wrote.push(text)
    },
    setAside: (text) => {
      aside.push(text)
    },
    play: (sound) => {
      played.push(sound)
    },
    topBar: (bar) => {
      bars.push(bar)
    },
  }
  const notes: (string | null)[] = []
  const game =
    make === null
      ? part.open(box, host)
      : withTools(part, make, world)(box, host, {
          read: () => tools?.read() ?? null,
          write: (text) => {
            notes.push(text)
            tools?.write(text)
          },
          changed: () => undefined,
        })
  games.push(game)
  const root = box.shadowRoot as ShadowRoot
  /** The tools' own layer, right over the stall's. */
  const layer = make === null ? null : (box.nextElementSibling?.shadowRoot ?? null)
  const nodes = (): HTMLButtonElement[] => [
    ...root.querySelectorAll('button'),
    ...(layer && !(layer.host as HTMLElement).hidden
      ? [...layer.querySelectorAll('button')].filter((b) => !b.closest('[hidden]'))
      : []),
  ]
  const send = (
    type: string,
    [x, y]: readonly [number, number],
    on = 'art',
    more: PointerEventInit = {},
  ): void => {
    root.getElementById(on)?.dispatchEvent(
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
  const labels = (): string[] =>
    nodes()
      .filter((b) => !b.hidden && !b.closest('[inert]'))
      .map((b) => b.getAttribute('aria-label') ?? '')
  const all = (name: string | RegExp) =>
    nodes()
      .filter((b) => {
        const label = b.getAttribute('aria-label') ?? ''
        return (
          (typeof name === 'string' ? label === name : name.test(label)) &&
          !b.hidden &&
          !b.closest('[inert]')
        )
      })
      .map((node) => {
        const [dx = 0, dy = 0] = [...node.style.transform.matchAll(/-?[\d.]+/g)].map(Number)
        const [x, y] = [
          dx + (parseFloat(node.style.left) || 0),
          dy + (parseFloat(node.style.top) || 0),
        ]
        const [w, h] = [parseFloat(node.style.width), parseFloat(node.style.height)]
        return { node, x, y, w, h, middle: [x + w / 2, y + h / 2] as const }
      })
  const words = (id: string): string =>
    [...(root.getElementById(id)?.querySelectorAll('text') ?? [])]
      .map((t) => t.textContent)
      .join(' ')
  /** The frame's own big buttons, whatever they are called (SH-36). */
  const big = () => all(/./).filter((b) => b.node.classList.contains('real'))
  const key = (name: string | RegExp) => {
    const found = all(name)[0]
    if (!found) throw new Error(`no key ${String(name)} among ${labels().join(' | ')}`)
    return found
  }
  return {
    game,
    root,
    send,
    all,
    big,
    key,
    labels,
    played,
    wrote,
    aside,
    bars,
    layer,
    notes,
    /** What is written on its canvases, where it draws on those. */
    drawn: (): (Drawn & { readonly size: number })[] =>
      [...root.querySelectorAll('canvas')].flatMap((c) =>
        (pens.get(c)?.words ?? []).map((w) => ({ ...w, size: w.spot[3] / 0.72 })),
      ),
    /** What the calculator's display has written, and what the tools say to a screen reader. */
    display: () => layer?.getElementById('display')?.textContent ?? '',
    toolSaid: () => layer?.getElementById('say')?.textContent ?? '',
    /** The calculator, by its head. */
    dragPanel(dx: number, dy: number) {
      const head = layer?.querySelector('#calc:not([hidden]) .head')
      const to = (type: string, x: number, y: number): void => {
        head?.dispatchEvent(
          new PointerEvent(`pointer${type}`, {
            ...{ pointerId: 7, clientX: x, clientY: y, bubbles: true, composed: true },
          }),
        )
      }
      to('down', 300, 100)
      to('move', 300 + dx / 2, 100 + dy / 2)
      to('move', 300 + dx, 100 + dy)
      to('up', 300 + dx, 100 + dy)
    },
    /** Where the open calculator is, in the window. */
    panel(): { readonly x: number; readonly y: number; readonly w: number; readonly h: number } {
      const node = layer?.querySelector<HTMLElement>('#calc:not([hidden])')
      if (!node) throw new Error('no calculator is open')
      const [x = 0, y = 0] = [...node.style.transform.matchAll(/-?[\d.]+/g)].map(Number)
      return { x, y, w: parseFloat(node.style.width), h: parseFloat(node.style.height) }
    },
    /** Where the parts of the open notepad are, and how big a dp of its page is. */
    pad() {
      const spot = (id: string): Spot => {
        const node = layer?.querySelector<HTMLElement>(`#pad:not([hidden]) #${id}`)
        if (!node) throw new Error('no notepad is open')
        const { left, top, width, height } = node.style
        return [parseFloat(left), parseFloat(top), parseFloat(width), parseFloat(height)]
      }
      const how = layer?.getElementById('page')?.style.transform ?? ''
      return {
        head: spot('tools'),
        body: spot('wood'),
        page: spot('paper'),
        foot: spot('turn'),
        scale: Number(/scale\(([\d.]+)\)/.exec(how)?.[1]),
      }
    },
    /** By keyboard, or a screen reader's double tap. */
    press(name: string | RegExp) {
      key(name).node.click()
      run(0.04)
    },
    tap(at: readonly [number, number]) {
      send('down', at)
      send('up', at)
      run(0.04)
    },
    drag(a: readonly [number, number], b: readonly [number, number]) {
      send('down', a)
      send('move', [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2])
      send('move', b)
      send('up', b)
      run(0.04)
    },
    said: () => root.getElementById('say')?.textContent ?? '',
    line: () => words('line'),
    /** What the round is for, in a shop with a board for it. */
    goal: () => words('goal'),
    state: () => JSON.parse(wrote.at(-1) ?? 'null') as Record<string, unknown>,
    work: <W>(): W | null =>
      (JSON.parse(wrote.at(-1) ?? 'null') as { unfinished: { work: W } | null } | null)?.unfinished
        ?.work ?? null,
  }
}
export type Stand = ReturnType<typeof open>
