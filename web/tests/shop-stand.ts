// One of the seven shops, open on a pretend window, with a clock the test turns by hand (specs/stalls/w04-octus-shops.md §9).
import { vi } from 'vitest'
import type { StallGame, StallModule } from '../src/stalls/types.ts'

/** A folded phone held sideways, the unfolded one, and a folded one held upright (SH-30); a small phone, and a tablet. */
export const WINDOWS = {
  wide: [927, 400],
  square: [830, 830],
  tall: [400, 860],
  small: [360, 780],
  tablet: [1180, 820],
} as const
type Size = readonly [w: number, h: number]

let frames: FrameRequestCallback[] = []
let clock = 0
let size: Size = WINDOWS.tall
let games: StallGame[] = []

export function setUp(): void {
  frames = []
  clock = 0
  games = []
  vi.stubGlobal('requestAnimationFrame', (f: FrameRequestCallback) => frames.push(f))
  const rect = (): DOMRect => new DOMRect(0, 0, ...size)
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(rect)
  vi.spyOn(SVGElement.prototype, 'getBoundingClientRect').mockImplementation(rect)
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
export function run(seconds: number): void {
  for (let i = 0; i < seconds * 50; i++) {
    clock += 20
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

export interface Open {
  readonly window?: Size
  readonly calm?: boolean
  readonly kept?: string | null
}
export function open(
  part: StallModule,
  { window = WINDOWS.tall, calm = false, kept = null }: Open = {},
) {
  size = window
  const box = document.createElement('div')
  document.body.append(box)
  const played: string[] = []
  const wrote: string[] = []
  const aside: string[] = []
  const bars: { hidden: boolean }[] = []
  const game = part.open(box, {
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
  })
  games.push(game)
  const root = box.shadowRoot as ShadowRoot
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
    [...root.querySelectorAll('button')]
      .filter((b) => !b.hidden && !b.closest('[inert]'))
      .map((b) => b.getAttribute('aria-label') ?? '')
  const all = (name: string | RegExp) =>
    [...root.querySelectorAll('button')]
      .filter((b) => {
        const label = b.getAttribute('aria-label') ?? ''
        return (
          !b.hidden &&
          !b.closest('[inert]') &&
          (typeof name === 'string' ? label === name : name.test(label))
        )
      })
      .map((node) => {
        const [x = 0, y = 0] = [...node.style.transform.matchAll(/-?[\d.]+/g)].map(Number)
        const [w, h] = [parseFloat(node.style.width), parseFloat(node.style.height)]
        return { node, x, y, w, h, middle: [x + w / 2, y + h / 2] as const }
      })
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
    key,
    labels,
    played,
    wrote,
    aside,
    bars,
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
    line: () =>
      [...(root.getElementById('line')?.querySelectorAll('text') ?? [])]
        .map((t) => t.textContent)
        .join(' '),
    state: () => JSON.parse(wrote.at(-1) ?? 'null') as Record<string, unknown>,
    work: <W>(): W | null =>
      (JSON.parse(wrote.at(-1) ?? 'null') as { unfinished: { work: W } | null } | null)?.unfinished
        ?.work ?? null,
  }
}
export type Stand = ReturnType<typeof open>
