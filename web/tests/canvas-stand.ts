// What a stall that draws on canvas is played on in the unit tests: a page in happy-dom with a clock of its own. There is no
// canvas, so the drawing goes to a stand-in that only takes it; the pictures are looked at by eye.
import { afterEach, beforeEach, vi } from 'vitest'
import type { StallGame, StallModule, TopBar } from '../src/stalls/types.ts'

const nothing = (): void => undefined
const Path = function (): object {
  return new Proxy({}, { get: () => nothing })
}
/** Every word drawn since the test began. */
export const drawn: string[] = []
/** Each word with its own color and that of the shape it was drawn on, where one was filled just before it. */
export const written: { text: string; ink: unknown; on: unknown }[] = []
/** Every color a line was drawn in. */
export const inks = new Set<unknown>()
function pen(): CanvasRenderingContext2D {
  let size = 10
  let on: unknown = null
  const all: Record<string, unknown> = {
    fill: () => {
      on = all['fillStyle']
    },
    fillText: (t: string) => {
      drawn.push(t)
      written.push({ text: t, ink: all['fillStyle'], on })
      on = null
    },
    measureText: (t: string) => ({ width: t.length * size * 0.55 }),
    createLinearGradient: () => ({ addColorStop: () => undefined }),
    globalAlpha: 1,
  }
  return new Proxy(all, {
    get: (o, k: string) => (k in o ? o[k] : () => undefined),
    set: (o, k: string, v: unknown) => {
      if (k === 'strokeStyle') inks.add(v)
      if (k === 'font') size = Number(/ ([\d.]+)px/.exec(String(v))?.[1] ?? size)
      o[k] = v
      return true
    },
  }) as unknown as CanvasRenderingContext2D
}

export interface Stand {
  readonly game: StallGame
  readonly sounds: string[]
  readonly bars: TopBar[]
  /** What the stall has stored. */
  text(): string | null
  key(name: string | RegExp): HTMLButtonElement
  names(): string[]
  press(name: string | RegExp, key: string, shift?: boolean): void
  click(name: string | RegExp): void
  tap(x: number, y: number): void
  drag(from: readonly [number, number], to: readonly [number, number], done?: boolean): void
  box(name: string | RegExp): { x: number; y: number; w: number; h: number }
  said(): string
  /** What a finger does: 'pointerdown', 'pointermove' or 'pointerup'. */
  send(type: string, x: number, y: number, finger?: number): void
  focused(): string | null | undefined
}

/** The window. */
export const size = { W: 850, H: 880 }
let games: StallGame[] = []
/** Opens a stall on what is stored for it, `calm` under reduce motion. */
export function openOn(stall: StallModule, text: string | null = null, calm = false): Stand {
  const kept = { text }
  const sounds: string[] = []
  const bars: TopBar[] = []
  const host = document.createElement('div')
  document.body.append(host)
  const game = stall.open(host, {
    calm,
    read: () => kept.text,
    write: (s) => {
      kept.text = s
    },
    setAside: () => undefined,
    play: (effect) => {
      sounds.push(effect)
    },
    topBar: (b) => {
      bars.push(b)
    },
  })
  games.push(game)
  const root = host.shadowRoot!
  const canvas = root.getElementById('live')!
  canvas.setPointerCapture = () => undefined
  const all = (): HTMLButtonElement[] => [
    ...root.querySelectorAll<HTMLButtonElement>('#keys button'),
  ]
  const fits = (b: Element, name: string | RegExp): boolean => {
    const label = b.getAttribute('aria-label') ?? ''
    return typeof name === 'string' ? label === name : name.test(label)
  }
  const key = (name: string | RegExp): HTMLButtonElement => {
    const found = all().find((b) => fits(b, name))
    if (!found) throw new Error(`no ${String(name)} among ${names().join(' | ')}`)
    return found
  }
  const names = (): string[] => all().map((b) => b.getAttribute('aria-label') ?? '')
  const send = (type: string, x: number, y: number, pointerId = 1): void => {
    canvas.dispatchEvent(
      new PointerEvent(type, { clientX: x, clientY: y, pointerId, button: 0, bubbles: true }),
    )
  }
  const box = (name: string | RegExp) => {
    const { left, top, width, height } = key(name).style
    return { x: parseFloat(left), y: parseFloat(top), w: parseFloat(width), h: parseFloat(height) }
  }
  return {
    game,
    sounds,
    bars,
    text: () => kept.text,
    key,
    names,
    box,
    send,
    focused: () => root.activeElement?.getAttribute('aria-label'),
    said: () => root.getElementById('say')!.textContent.replace('\u00a0', ''),
    press(name, k, shiftKey = false) {
      const b = key(name)
      b.focus()
      b.dispatchEvent(new KeyboardEvent('keydown', { key: k, shiftKey, bubbles: true }))
    },
    click(name) {
      key(name).click()
    },
    tap(x, y) {
      send('pointerdown', x, y)
      send('pointerup', x, y)
    },
    drag([x0, y0], [x1, y1], done = true) {
      send('pointerdown', x0, y0)
      for (let i = 1; i <= 6; i++)
        send('pointermove', x0 + ((x1 - x0) * i) / 6, y0 + ((y1 - y0) * i) / 6)
      if (done) send('pointerup', x1, y1)
    },
  }
}
export const middle = ({ x, y, w, h }: { x: number; y: number; w: number; h: number }) =>
  [x + w / 2, y + h / 2] as const
/** The upper half of a wheel: one more. */
export const more = ({ x, y, w, h }: { x: number; y: number; w: number; h: number }) =>
  [x + w / 2, y + h * 0.25] as const

/** Before and after each test of a file that plays on it. */
export function onStand(): void {
  beforeEach(() => {
    vi.useFakeTimers({
      toFake: [
        'setTimeout',
        'clearTimeout',
        'setInterval',
        'clearInterval',
        'performance',
        'requestAnimationFrame',
        'cancelAnimationFrame',
        'Date',
      ],
    })
    vi.setSystemTime(new Date(2000, 0, 1, 12))
    vi.stubGlobal('Path2D', Path)
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(() => pen() as never)
    Object.assign(size, { W: 850, H: 880 })
    drawn.length = written.length = 0
    inks.clear()
    // happy-dom trips over a focused element that has been taken away; a browser says that nothing has the focus.
    const focused = Object.getOwnPropertyDescriptor(ShadowRoot.prototype, 'activeElement')!.get!
    vi.spyOn(ShadowRoot.prototype, 'activeElement', 'get').mockImplementation(function (
      this: ShadowRoot,
    ) {
      try {
        return focused.call(this) as Element | null
      } catch {
        return null
      }
    })
    vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockImplementation(() => size.W)
    vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockImplementation(() => size.H)
  })
  afterEach(() => {
    for (const g of games) g.stop()
    games = []
    document.body.replaceChildren()
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
    vi.useRealTimers()
  })
}
