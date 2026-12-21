// specs/stalls/w04-bakery.md §4 to §12, §16 ("a full round from job to Next batch; Leave and Menu
// mid-round"): the Bakery mounted in happy-dom with a stub canvas, sound, speech and window, and
// driven through the DOM.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { SceneImages } from '../../src/stalls/bakery/assets.ts'
import type { SoundName, Sounds } from '../../src/stalls/bakery/audio.ts'
import { bakeryBuilder } from '../../src/stalls/bakery/builder.ts'
import {
  allStrings,
  exactCount,
  frac,
  freshState,
  jobLine,
  measureTeachingLine,
  PROPER_LINES,
  readOnTap,
  readSlateLine,
  seededRandom,
  serializeState,
  slateLine,
  SOUND_STORAGE_KEY,
  STALL_STORAGE_KEY,
  startAtLevel,
  startRound,
  startVisit,
  type BakeryState,
  type FlourMeasureId,
  type Round,
} from '../../src/stalls/bakery/logic/index.ts'
import type { Clock } from '../../src/stalls/bakery/motion.ts'
import { mountBakery, type BakeryDeps } from '../../src/stalls/bakery/mount.ts'
import type { Speaker } from '../../src/stalls/bakery/speech.ts'
import { createStore } from '../../src/stalls/bakery/store.ts'

const DAY = new Date(2026, 11, 21, 10, 0, 0)
const SEED = 3

function stubContext(): CanvasRenderingContext2D {
  return new Proxy({} as Record<string, unknown>, {
    get: (target, key) => (key in target ? target[key as string] : () => undefined),
    set: (target, key, value) => {
      target[key as string] = value
      return true
    },
  }) as unknown as CanvasRenderingContext2D
}

function makeCanvas(): HTMLCanvasElement {
  const c = document.createElement('canvas')
  const ctx = stubContext()
  Object.defineProperty(c, 'getContext', { value: () => ctx })
  return c
}

interface FakeWin {
  innerWidth: number
  innerHeight: number
  devicePixelRatio: number
  listeners: Map<string, Set<() => void>>
  fire(type: string): void
}

function fakeWin(width: number, height: number, dpr = 2.55): FakeWin & Window {
  const listeners = new Map<string, Set<() => void>>()
  const w = {
    innerWidth: width,
    innerHeight: height,
    devicePixelRatio: dpr,
    listeners,
    getComputedStyle: (e: Element) => window.getComputedStyle(e),
    document,
    addEventListener: (type: string, fn: () => void) => {
      if (!listeners.has(type)) listeners.set(type, new Set())
      listeners.get(type)?.add(fn)
    },
    removeEventListener: (type: string, fn: () => void) => {
      listeners.get(type)?.delete(fn)
    },
    fire(type: string) {
      for (const fn of listeners.get(type) ?? []) fn()
    },
  }
  return w as unknown as FakeWin & Window
}

const fakeClock: Clock = {
  now: () => Date.now(),
  frame: (cb) => setTimeout(cb, 16) as unknown as number,
  cancelFrame: (id) => {
    clearTimeout(id)
  },
  timer: (cb, ms) => setTimeout(cb, ms) as unknown as number,
  cancelTimer: (id) => {
    clearTimeout(id)
  },
}

function fakeSounds(): Sounds & { played: SoundName[]; bells: number; stopped: boolean } {
  const s = {
    played: [] as SoundName[],
    bells: 0,
    stopped: false,
    unlock: () => undefined,
    setOn: () => undefined,
    play(name: SoundName) {
      s.played.push(name)
    },
    leaveBell() {
      s.bells += 1
    },
    stop() {
      s.stopped = true
    },
  }
  return s
}

function fakeSpeaker(ms: (line: string) => number = () => 300): Speaker & { said: string[] } {
  const pending = new Set<ReturnType<typeof setTimeout>>()
  const s = {
    said: [] as string[],
    speak(line: string, done: () => void) {
      s.said.push(line)
      const t = setTimeout(() => {
        pending.delete(t)
        done()
      }, ms(line))
      pending.add(t)
    },
    cancel() {
      for (const t of pending) clearTimeout(t)
      pending.clear()
    },
  }
  return s
}

const IMAGES = new Proxy({}, { get: () => ({}) }) as SceneImages

interface Game {
  root: HTMLElement
  stop: () => void
  sounds: ReturnType<typeof fakeSounds>
  speaker: ReturnType<typeof fakeSpeaker>
  win: FakeWin & Window
  leaves: number
}

function mount(
  opts: {
    state?: BakeryState
    width?: number
    height?: number
    reduced?: boolean
    speakMs?: (line: string) => number
    dpr?: number
    now?: () => Date
  } = {},
): Game {
  if (opts.state) localStorage.setItem(STALL_STORAGE_KEY, serializeState(opts.state))
  const root = document.createElement('div')
  document.body.append(root)
  const sounds = fakeSounds()
  const speaker = fakeSpeaker(opts.speakMs)
  const win = fakeWin(opts.width ?? 927, opts.height ?? 400, opts.dpr)
  const game: Game = { root, stop: () => undefined, sounds, speaker, win, leaves: 0 }
  const deps: BakeryDeps = {
    win,
    clock: fakeClock,
    random: seededRandom(SEED),
    now: opts.now ?? (() => DAY),
    store: createStore(localStorage),
    sounds,
    speaker,
    reducedMotion: opts.reduced ?? false,
    loadImages: () => Promise.resolve(IMAGES),
    userActivated: () => true,
    makeCanvas,
  }
  game.stop = mountBakery(
    root,
    {
      leave: () => {
        game.leaves += 1
      },
    },
    deps,
  )
  return game
}

/** The round the game draws first, from the same seed and stored state. */
function firstRound(state: BakeryState = freshState()): Round {
  return firstStart(state).round
}
function firstStart(state: BakeryState = freshState()) {
  const v = startVisit(state, '2026-12-21')
  return startRound(v.state, v.visit, seededRandom(SEED))
}

const q = <T extends Element = HTMLElement>(root: ParentNode, id: string): T => {
  const found = root.querySelector<T>(`[data-testid="${id}"]`)
  if (!found) throw new Error(`no ${id}`)
  return found
}
const filled = (root: ParentNode): number => root.querySelectorAll('.bk-slot.bk-filled').length
const stored = (): BakeryState & { stars: number; level: number } =>
  JSON.parse(localStorage.getItem(STALL_STORAGE_KEY) ?? '{}') as BakeryState

beforeEach(() => {
  vi.useFakeTimers()
  localStorage.clear()
  document.body.replaceChildren()
})
afterEach(() => {
  vi.useRealTimers()
})

describe('the Bakery mounted (BK-01, §4)', () => {
  it('a full round: job, fill, undo, Into the bowl, the bake, the jug, the slate, Next batch', async () => {
    const round = firstRound()
    const measure = round.measures[0] ?? 'half'
    const exact = exactCount(round.amount, measure) ?? 0
    const g = mount()
    const { root } = g

    // Job: the caption shows Ada's first line and it is spoken (BK-63, BK-101).
    const caption = q(root, 'caption')
    expect(caption.textContent).not.toBe('')
    expect(g.speaker.said[0]).toBe(caption.textContent)
    // BK-34: the board shows the level's slot count, empty; Into the bowl is off (BK-35).
    expect(root.querySelectorAll('[data-testid="slot"]')).toHaveLength(6)
    expect(q<HTMLButtonElement>(root, 'commit').disabled).toBe(true)
    expect(q(root, 'next').hidden).toBe(true)

    // Build: fill one too many, then tip one back (BK-32, BK-33).
    for (let i = 0; i < exact + 1; i++) q(root, 'source').click()
    expect(filled(root)).toBe(exact + 1)
    expect(g.sounds.played).toContain('tock')
    const slots = root.querySelectorAll<HTMLElement>('[data-testid="slot"]')
    slots[0]?.click()
    expect(filled(root)).toBe(exact)
    expect(q<HTMLButtonElement>(root, 'commit').disabled).toBe(false)

    // Commit (BK-35): the board locks at once.
    q(root, 'commit').click()
    expect(q(root, 'commit').hidden).toBe(true)
    q(root, 'source').click()
    // The outcome is saved at commit (BK-91): the first proper result is ★ (BK-82).
    expect(stored().stars).toBe(1)

    // The beats run, then the why panel, then Next batch (BK-36, BK-50).
    await vi.advanceTimersByTimeAsync(10000)
    expect(g.sounds.played).toEqual(
      expect.arrayContaining(['whump', 'latch', 'crackle', 'chalk', 'chime']),
    )
    expect(q(root, 'panel').hidden).toBe(false)
    expect(root.querySelectorAll('.bk-jug-scoop')).toHaveLength(exact)
    expect(root.querySelectorAll('.bk-jug-line')).toHaveLength(1)
    expect(root.querySelectorAll('.bk-slate-line')).toHaveLength(1) // BK-52: chalked
    expect(root.querySelector('.bk-stars')?.textContent).toBe('★☆☆') // BK-86
    expect(q(root, 'next').hidden).toBe(false)
    expect(g.speaker.said).toContain("That's a proper loaf.")

    // BK-63, tier-adventure §3.6: nothing on screen says wrong, try again, or shouts.
    const shown = [
      root.textContent,
      ...[...root.querySelectorAll('[aria-label]')].map((e) => e.getAttribute('aria-label') ?? ''),
    ].join(' ')
    expect(shown).not.toMatch(/wrong|incorrect|try again|!|score|%/i)

    // Next batch: a new round, the panel closed (BK-53), the board open again.
    q(root, 'next').click()
    expect(q(root, 'panel').hidden).toBe(true)
    expect(q(root, 'next').hidden).toBe(true)
    expect(filled(root)).toBe(0)
    q(root, 'source').click()
    expect(filled(root)).toBe(1)
    g.stop()
  })

  it('Leave mid-bake rings the bell, asks the harness to leave, and stop ends everything', async () => {
    const g = mount()
    const { root } = g
    q(root, 'source').click()
    q(root, 'commit').click()
    await vi.advanceTimersByTimeAsync(300) // partway through the beats
    q(root, 'leave').click()
    expect(g.sounds.bells).toBe(1) // BK-79
    expect(g.leaves).toBe(1)
    g.stop()
    expect(g.sounds.stopped).toBe(true)
    expect(vi.getTimerCount()).toBe(0) // no frames, timers or speech left
    for (const set of g.win.listeners.values()) expect(set.size).toBe(0)
    // Nothing moves after the stop.
    const before = root.innerHTML
    await vi.advanceTimersByTimeAsync(10000)
    expect(root.innerHTML).toBe(before)
  })

  it('a second Leave or Menu tap before the step lands does nothing (BK-79, H-23)', () => {
    const g = mount()
    const prevented: boolean[] = []
    g.root.addEventListener('click', (e) => {
      if ((e.target as Element).closest('[data-testid="menu"]')) prevented.push(e.defaultPrevented)
      e.preventDefault() // happy-dom: keep the test page where it is
    })
    q(g.root, 'leave').click()
    q(g.root, 'leave').click()
    expect(g.leaves).toBe(1) // one history step
    expect(g.sounds.bells).toBe(1) // one bell
    q(g.root, 'menu').click()
    expect(prevented).toEqual([true]) // Menu after Leave: the harness does not go home as well
    g.stop()

    const m = mount()
    const seen: boolean[] = []
    m.root.addEventListener('click', (e) => {
      seen.push(e.defaultPrevented)
      e.preventDefault()
    })
    q(m.root, 'menu').click()
    q(m.root, 'menu').click()
    q(m.root, 'leave').click()
    expect(seen).toEqual([false, true, false]) // the first Menu goes through; the second does not
    expect(m.leaves).toBe(0)
    expect(m.sounds.bells).toBe(0)
    m.stop()
  })

  it('a result line cut short by a read-aloud tap is said again after it (BK-101, BK-64)', async () => {
    const round = firstRound()
    const exact = exactCount(round.amount, round.measures[0] ?? 'half') ?? 0
    const g = mount()
    await vi.advanceTimersByTimeAsync(60000) // the opening said
    for (let i = 0; i < exact; i++) q(g.root, 'source').click()
    q(g.root, 'commit').click()
    const isResult = (t: string | undefined): boolean =>
      t !== undefined && (PROPER_LINES as readonly string[]).includes(t)
    for (let i = 0; i < 100 && !isResult(g.speaker.said.at(-1)); i++)
      await vi.advanceTimersByTimeAsync(50)
    const result = g.speaker.said.at(-1) ?? ''
    expect(isResult(result)).toBe(true)
    expect(q(g.root, 'caption').textContent).toBe(result)
    await vi.advanceTimersByTimeAsync(100) // mid-line
    q(g.root, 'card').click()
    const reading = readOnTap(round.amount, round.unit)
    expect(q(g.root, 'caption').textContent).toBe(reading)
    await vi.advanceTimersByTimeAsync(30000)
    const after = g.speaker.said.slice(g.speaker.said.lastIndexOf(reading) + 1)
    expect(after[0]).toBe(result)
    g.stop()
  })

  it('Menu is a link home that the harness takes back to the first entry (H-23)', async () => {
    const g = mount()
    const menu = q(g.root, 'menu')
    expect(menu.tagName).toBe('A')
    expect(menu.getAttribute('href')).toBe('#/')
    expect(menu.hasAttribute('data-home')).toBe(true)
    await vi.advanceTimersByTimeAsync(500)
    g.stop() // the shell calls this when Menu's step lands
    expect(vi.getTimerCount()).toBe(0)
  })

  it('a miss shows in the bread and never says wrong (BK-40, BK-43)', async () => {
    const round = firstRound()
    const exact = exactCount(round.amount, round.measures[0] ?? 'half') ?? 0
    const g = mount()
    for (let i = 0; i < exact + 2 && i < 6; i++) q(g.root, 'source').click()
    q(g.root, 'commit').click()
    await vi.advanceTimersByTimeAsync(10000)
    const said = g.speaker.said.join(' ')
    expect(said).toMatch(/Not yet/)
    expect(said).not.toMatch(/wrong|incorrect|try again|!/i)
    expect(g.root.querySelectorAll('.bk-slate-line')).toHaveLength(0) // nothing chalked
    expect(stored().stars).toBe(0)
    g.stop()
  })

  it('the sound control turns sound and speech off and is remembered (BK-102)', () => {
    const g = mount()
    const sound = q(g.root, 'sound')
    expect(sound.getAttribute('aria-pressed')).toBe('true')
    sound.click()
    expect(sound.getAttribute('aria-pressed')).toBe('false')
    expect(localStorage.getItem(SOUND_STORAGE_KEY)).toBe('off')
    g.stop()
    const again = mount()
    expect(q(again.root, 'sound').getAttribute('aria-pressed')).toBe('false')
    again.stop()
  })

  it('reduced motion collapses the beats and still reaches Next batch (BK-111)', async () => {
    const round = firstRound()
    const exact = exactCount(round.amount, round.measures[0] ?? 'half') ?? 0
    const g = mount({ reduced: true })
    for (let i = 0; i < exact; i++) q(g.root, 'source').click()
    q(g.root, 'commit').click()
    await vi.advanceTimersByTimeAsync(1500)
    expect(q(g.root, 'next').hidden).toBe(false)
    g.stop()
  })

  it('keyboard focus stays on the sack while it is tapped', () => {
    const g = mount()
    q(g.root, 'source').focus()
    q(g.root, 'source').click()
    expect(document.activeElement).toBe(q(g.root, 'source'))
    g.stop()
  })

  it('tapping the recipe card reads its fraction (BK-61) and shows its drawing (BK-62)', () => {
    const g = mount()
    const card = q(g.root, 'card')
    card.click()
    const round = firstRound()
    expect(g.speaker.said.at(-1)).toMatch(/\.$/)
    if (round.amount.d > 1)
      expect(g.root.querySelector('.bk-card-drawing-box')?.hasAttribute('hidden')).toBe(false)
    g.stop()
  })

  it('a phone held upright shows the turn-sideways message, then plays when turned (BK-74)', () => {
    const g = mount({ width: 412, height: 915 })
    expect(q(g.root, 'sideways').hidden).toBe(false)
    expect(q(g.root, 'bakery').classList.contains('bk-is-sideways')).toBe(true)
    expect(g.root.querySelectorAll('[data-testid="slot"]')).toHaveLength(0) // the round waits
    expect(q(g.root, 'menu')).toBeTruthy()
    expect(q(g.root, 'leave')).toBeTruthy()
    g.win.innerWidth = 915
    g.win.innerHeight = 412
    g.win.fire('resize')
    vi.advanceTimersByTime(20)
    expect(q(g.root, 'sideways').hidden).toBe(true)
    expect(g.root.querySelectorAll('[data-testid="slot"]').length).toBeGreaterThan(0)
    g.stop()
  })

  it('turned upright mid-line, the caption stays readable and the round waits (BK-74)', async () => {
    const g = mount()
    const line = q(g.root, 'caption').textContent
    expect(line).not.toBe('')
    const slots = g.root.querySelectorAll('[data-testid="slot"]').length
    g.win.innerWidth = 412
    g.win.innerHeight = 915
    g.win.fire('resize')
    vi.advanceTimersByTime(20)
    expect(q(g.root, 'sideways').hidden).toBe(false)
    const caption = q(g.root, 'caption')
    expect(caption.hidden).toBe(false)
    expect(caption.textContent).toBe(line)
    // The caption is not inside anything the turn-sideways screen hides, and sits above it.
    expect(caption.closest('.bk-tray, .bk-actions-top, .bk-sideways, [hidden]')).toBeNull()
    const box = q(g.root, 'caption-box')
    const order = [...q(g.root, 'bakery').children]
    expect(order.indexOf(box)).toBeGreaterThan(order.indexOf(q(g.root, 'sideways')))
    // Nothing new starts while upright; turning back finds the same round.
    await vi.advanceTimersByTimeAsync(60000)
    expect(g.root.querySelectorAll('[data-testid="slot"]')).toHaveLength(slots)
    g.win.innerWidth = 927
    g.win.innerHeight = 400
    g.win.fire('resize')
    vi.advanceTimersByTime(20)
    expect(q(g.root, 'sideways').hidden).toBe(true)
    g.stop()
  })

  it('turned upright mid-bake: the bake and why step play out, but no new round or tap starts (BK-74)', async () => {
    const round = firstRound()
    const exact = exactCount(round.amount, round.measures[0] ?? 'half') ?? 0
    const g = mount()
    for (let i = 0; i < exact; i++) q(g.root, 'source').click()
    q(g.root, 'commit').click()
    await vi.advanceTimersByTimeAsync(300) // the bake under way
    g.win.innerWidth = 412
    g.win.innerHeight = 915
    g.win.fire('resize')
    vi.advanceTimersByTime(20)
    expect(q(g.root, 'sideways').hidden).toBe(false)
    await vi.advanceTimersByTimeAsync(10000)
    // The bake and the why step played out behind the message.
    expect(g.sounds.played).toEqual(expect.arrayContaining(['whump', 'latch', 'crackle']))
    expect(g.root.querySelectorAll('.bk-jug-scoop')).toHaveLength(exact)
    expect(q(g.root, 'next').hidden).toBe(false)
    // No new round starts, and no tap does anything.
    const said = g.speaker.said.length
    q(g.root, 'next').click()
    expect(q(g.root, 'panel').hidden).toBe(false)
    expect(q(g.root, 'next').hidden).toBe(false)
    q(g.root, 'card').click()
    q(g.root, 'slate').click()
    expect(g.speaker.said.length).toBe(said)
    // Turned back, Next batch starts the next round.
    g.win.innerWidth = 927
    g.win.innerHeight = 400
    g.win.fire('resize')
    vi.advanceTimersByTime(20)
    q(g.root, 'next').click()
    expect(q(g.root, 'panel').hidden).toBe(true)
    expect(filled(g.root)).toBe(0)
    g.stop()
  })

  it('upright mid-build: the tray, the card and the commit take no tap (BK-74)', () => {
    const g = mount()
    q(g.root, 'source').click()
    g.win.innerWidth = 412
    g.win.innerHeight = 915
    g.win.fire('resize')
    vi.advanceTimersByTime(20)
    const said = g.speaker.said.length
    q(g.root, 'source').click()
    g.root.querySelector<HTMLElement>('.bk-slot.bk-filled')?.click()
    expect(filled(g.root)).toBe(1)
    q(g.root, 'card').click()
    expect(g.speaker.said.length).toBe(said)
    q(g.root, 'commit').click()
    expect(q(g.root, 'commit').hidden).toBe(false) // not in the bowl
    expect(stored().stars).toBe(0)
    g.win.innerWidth = 927
    g.win.innerHeight = 400
    g.win.fire('resize')
    vi.advanceTimersByTime(20)
    q(g.root, 'source').click()
    expect(filled(g.root)).toBe(2)
    g.stop()
  })

  it('one-row windows put the controls top right; two-row windows at the tray end (BK-76)', () => {
    const folded = mount()
    expect(q(folded.root, 'bakery').dataset['rows']).toBe('1')
    const top = q(folded.root, 'actions-top')
    expect(top.hidden).toBe(false)
    expect(top.querySelector('[data-testid="commit"]')).not.toBeNull()
    expect(top.querySelector('[data-testid="next"]')).not.toBeNull()
    // A fixed place under the 56 dp band, not after the caption.
    expect(top.contains(q(folded.root, 'caption'))).toBe(false)
    expect([top.style.top, top.style.left, top.style.width]).toEqual(['56px', '771px', '152px'])
    // Use the jug sits by the caption, which is left of the core on the folded phone.
    const box = q(folded.root, 'caption-box')
    expect(box.dataset['side']).toBe('left')
    expect(box.querySelector('[data-testid="hint"]')).not.toBeNull()
    expect([box.style.left, box.style.top]).toEqual(['4px', '56px'])
    expect(q(folded.root, 'bakery').dataset['keepout']).toBe('clear')
    folded.stop()
    const open = mount({ width: 923, height: 867 })
    expect(q(open.root, 'bakery').dataset['rows']).toBe('2')
    expect(
      open.root.querySelector('.bk-tray-end .bk-actions [data-testid="commit"]'),
    ).not.toBeNull()
    expect(open.root.querySelector('.bk-tray-end .bk-actions [data-testid="hint"]')).not.toBeNull()
    expect(q(open.root, 'actions-top').hidden).toBe(true)
    expect(q(open.root, 'caption-box').dataset['side']).toBe('right')
    open.stop()
  })

  it('CV-12 at run time: a caption over the keeper is reported (BK-76)', async () => {
    const g = mount()
    expect(q(g.root, 'bakery').dataset['keepout']).toBe('clear')
    // Where the browser lays the caption over Ada (world x 300, y 60 on the folded phone).
    const caption = q(g.root, 'caption')
    caption.getBoundingClientRect = () =>
      ({ left: 560, top: 100, width: 200, height: 40, right: 760, bottom: 140 }) as DOMRect
    await vi.advanceTimersByTimeAsync(20000) // the next line shows and the check runs again
    expect(q(g.root, 'bakery').dataset['keepout']).toBe('overlap')
    caption.getBoundingClientRect = () =>
      ({ left: 4, top: 56, width: 300, height: 60, right: 304, bottom: 116 }) as DOMRect
    q(g.root, 'card').click()
    expect(q(g.root, 'bakery').dataset['keepout']).toBe('clear')
    g.stop()
  })

  it('BK-78: the top-left corner holds Menu, Leave, the sound control, then the star meter', () => {
    const g = mount()
    const corner = g.root.querySelector('.bk-corner-left')
    expect(
      [...(corner?.children ?? [])].map((e) => e.getAttribute('data-testid') ?? e.className),
    ).toEqual(['menu', 'leave', 'sound', 'bk-stars'])
    g.stop()
  })

  it("BK-77: the recipe card's fraction is at least 14 dp, folded at 2.55 and at 2.8", () => {
    for (const [w, h, dpr] of [
      [927, 400, 2.55],
      [2364 / 2.8, 1080 / 2.8 - 24, 2.8],
      [923, 867, 373 / 160],
    ] as const) {
      const g = mount({ width: w, height: h, dpr })
      const face = g.root.querySelector<HTMLElement>('.bk-card-face')
      expect(parseFloat(face?.style.fontSize ?? '0'), String(dpr)).toBeGreaterThanOrEqual(14)
      g.stop()
      document.body.replaceChildren()
    }
  })

  it('BK-77: measures carry a 14 dp stamp; the tin cups scale 100, 85, 70 and the scoop 100', () => {
    const s = startAtLevel(freshState(), 5, '2026-12-21')
    const g = mount({ state: s })
    const stamps = g.root.querySelectorAll<HTMLElement>('.bk-measure .bk-stamp')
    expect(stamps.length).toBeGreaterThanOrEqual(2)
    for (const st of stamps) expect(parseFloat(st.style.fontSize)).toBeGreaterThanOrEqual(14)
    const scale: Record<string, string> = {
      half: 'scale(1)',
      third: 'scale(0.85)',
      quarter: 'scale(0.7)',
      eighth: 'scale(1)',
    }
    for (const piece of g.root.querySelectorAll<HTMLElement>('.bk-measure')) {
      const m = piece.dataset['measure'] ?? ''
      expect(piece.querySelector<HTMLElement>('img')?.style.transform, m).toBe(scale[m])
    }
    // In the slots too.
    g.root.querySelector<HTMLElement>('.bk-measure')?.click()
    q(g.root, 'source').click()
    const slotStamp = g.root.querySelector<HTMLElement>('.bk-slot .bk-stamp')
    expect(parseFloat(slotStamp?.style.fontSize ?? '0')).toBeGreaterThanOrEqual(14)
    g.stop()
  })
})

describe('the opening carries on after a tap (BK-64)', () => {
  it('tap the card mid-opening: the reading is said at once, then the job is still said', async () => {
    const start = firstStart()
    const g = mount()
    const first = g.speaker.said[0]
    expect(first).toBe(start.opening.lines[0])
    await vi.advanceTimersByTimeAsync(100) // mid-line
    q(g.root, 'card').click()
    const reading = readOnTap(start.round.amount, start.round.unit)
    expect(q(g.root, 'caption').textContent).toBe(reading)
    const captions: string[] = []
    new MutationObserver(() => captions.push(q(g.root, 'caption').textContent ?? '')).observe(
      q(g.root, 'caption'),
      { childList: true, characterData: true, subtree: true },
    )
    await vi.advanceTimersByTimeAsync(60000)
    const after = g.speaker.said.slice(g.speaker.said.indexOf(reading) + 1)
    // The cut-short line again from its start, then the rest of the opening.
    expect(after).toEqual([...start.opening.lines])
    expect(captions).toContain(start.opening.job)
    // Every teaching flag is stored, now that each line has been said in full.
    for (const t of start.opening.teaching) {
      const taught = stored().taught as unknown as Record<string, unknown> & {
        measures: Record<string, boolean>
      }
      if (t.key in taught.measures) expect(taught.measures[t.key], t.key).toBe(true)
      else expect(taught[t.key], t.key).toBe(true)
    }
    g.stop()
  })

  it('a teaching line cut short is not stored as taught until it is said in full', async () => {
    const start = firstStart()
    const key = start.opening.teaching[0]?.key
    expect(key).toBeDefined()
    const g = mount()
    await vi.advanceTimersByTimeAsync(100)
    q(g.root, 'card').click() // cuts the first teaching line
    expect(JSON.stringify(stored().taught)).not.toContain('true')
    g.stop()
  })

  it('level 5: tap a measure mid-opening; every measure lesson and the job still come', async () => {
    const s = startAtLevel(freshState(), 5, '2026-12-21')
    const start = firstStart(s)
    const g = mount({ state: s })
    await vi.advanceTimersByTimeAsync(100)
    const tapped = g.root.querySelector<HTMLElement>('.bk-measure')
    const m = (tapped?.dataset['measure'] ?? 'half') as FlourMeasureId
    tapped?.click()
    const reading = g.speaker.said.at(-1) ?? ''
    expect(reading).toMatch(/\.$/)
    await vi.advanceTimersByTimeAsync(60000)
    const after = g.speaker.said.slice(g.speaker.said.lastIndexOf(reading) + 1)
    for (const measure of start.round.measures)
      expect(after, measure).toContain(measureTeachingLine(measure as FlourMeasureId))
    expect(after).toContain(jobLine(start.round, true))
    expect(after.at(-1)).toBe(jobLine(start.round, true))
    expect(m).toBeTruthy()
    const taught = stored().taught as unknown as { measures: Record<string, boolean> }
    for (const measure of start.round.measures) expect(taught.measures[measure]).toBe(true)
    g.stop()
  })

  it('a refusal mid-opening is said at once, then the opening carries on (BK-32)', async () => {
    const s = startAtLevel(freshState(), 5, '2026-12-21')
    const start = firstStart(s)
    expect(start.round.measures).toContain('half') // the jug holds 4 halves; the board 8
    const g = mount({ state: s })
    g.root.querySelector<HTMLElement>('[data-measure="half"]')?.click()
    for (let i = 0; i < 5; i++) q(g.root, 'source').click()
    expect(filled(g.root)).toBe(4)
    expect(q(g.root, 'caption').textContent).toBe("That's all the jug holds.")
    await vi.advanceTimersByTimeAsync(60000)
    const after = g.speaker.said.slice(g.speaker.said.lastIndexOf("That's all the jug holds.") + 1)
    expect(after).toEqual([...start.opening.lines])
    g.stop()
  })
})

describe('captions keep pace with a slow voice (BK-101, BK-64)', () => {
  it('10 s on the long card lesson: no flag before the speech ends, the caption stays', async () => {
    const s = startAtLevel(freshState(), 3, '2026-12-21')
    const cardLesson = firstStart(s).opening.teaching[1]
    const g = mount({ state: s, speakMs: (line) => (line === cardLesson?.text ? 10000 : 300) })
    const caption = q(g.root, 'caption')
    let shownAt = -1
    for (let ms = 0; ms < 20000; ms += 100) {
      await vi.advanceTimersByTimeAsync(100)
      const taught = (stored().taught as unknown as { card: boolean }).card
      if (shownAt < 0 && caption.textContent === cardLesson?.text) shownAt = ms
      if (shownAt >= 0 && ms - shownAt < 9900) {
        expect(taught, `${String(ms)} ms`).toBe(false)
        expect(caption.textContent, `${String(ms)} ms`).toBe(cardLesson?.text)
      }
    }
    expect(shownAt).toBeGreaterThanOrEqual(0)
    expect((stored().taught as unknown as { card: boolean }).card).toBe(true)
    g.stop()
  })
})

describe("the card's drawing (BK-62)", () => {
  const drawingShown = (root: ParentNode): boolean =>
    root.querySelector('.bk-card-drawing-box')?.hasAttribute('hidden') === false

  it('shows on every round of the first visit', async () => {
    const s = startAtLevel(freshState(), 3, '2026-12-21') // every egg amount is a fraction
    const g = mount({ state: s })
    expect(drawingShown(g.root)).toBe(true)
    await vi.advanceTimersByTimeAsync(60000) // the card's line long done: still shown
    expect(drawingShown(g.root)).toBe(true)
    q(g.root, 'source').click()
    q(g.root, 'commit').click()
    await vi.advanceTimersByTimeAsync(10000)
    q(g.root, 'next').click()
    expect(drawingShown(g.root)).toBe(true)
    g.stop()
  })

  it('a visit with no round in the oven does not use up the first visit (BK-62)', () => {
    const s = startAtLevel(freshState(), 3, '2026-12-21')
    // Opened upright: no round starts; then left, or reloaded.
    const upright = mount({ state: s, width: 412, height: 915 })
    expect(upright.root.querySelectorAll('[data-testid="slot"]')).toHaveLength(0)
    q(upright.root, 'leave').click()
    upright.stop()
    expect(stored().visited).toBe(false)
    document.body.replaceChildren()
    // Opened in landscape: the first round starts, and is left at once, even half built.
    const landscape = mount()
    expect(drawingShown(landscape.root)).toBe(true)
    q(landscape.root, 'source').click()
    q(landscape.root, 'leave').click()
    landscape.stop()
    expect(stored().visited).toBe(false) // nothing went into the oven
    document.body.replaceChildren()
    // Opened again: still the first visit, so the card's drawing shows.
    const again = mount()
    expect(drawingShown(again.root)).toBe(true)
    q(again.root, 'source').click()
    q(again.root, 'commit').click()
    expect(stored().visited).toBe(true) // its first round has gone into the oven
    again.stop()
    document.body.replaceChildren()
    // The visit after that is not the first.
    const third = mount()
    expect(drawingShown(third.root)).toBe(false)
    third.stop()
  })

  it('after the first visit only a tap on the card brings it back, for that round', async () => {
    const s = startAtLevel(freshState(), 3, '2026-12-21')
    const v = startVisit(s, '2026-12-21')
    // The first visit, already made: a round went into the oven.
    const g = mount({
      state: { ...startRound(v.state, v.visit, seededRandom(1)).state, visited: true },
    })
    expect(drawingShown(g.root)).toBe(false)
    q(g.root, 'card').click()
    expect(drawingShown(g.root)).toBe(true)
    q(g.root, 'source').click()
    q(g.root, 'commit').click()
    await vi.advanceTimersByTimeAsync(10000)
    q(g.root, 'next').click()
    expect(drawingShown(g.root)).toBe(false)
    g.stop()
  })
})

describe('the slate (BK-71a, BK-73)', () => {
  it('a smudged line is a smear with no numerals in its text or name', () => {
    const round = firstRound()
    const a = round.amount
    const s: BakeryState = {
      ...freshState(),
      slate: [{ left: { n: a.n, d: a.d }, right: { n: a.n * 2, d: a.d * 2 }, unit: 'cup' }],
    }
    const g = mount({ state: { ...s, slate: s.slate } })
    const line = g.root.querySelector<HTMLElement>('.bk-slate-line')
    expect(line?.classList.contains('bk-smudged')).toBe(true)
    expect(line?.querySelector('.bk-smear')).not.toBeNull()
    expect(line?.textContent).not.toMatch(/\d/)
    const names = [line, ...(line?.querySelectorAll('*') ?? [])].map(
      (e) => `${e?.getAttribute('aria-label') ?? ''} ${e?.getAttribute('title') ?? ''}`,
    )
    expect(names.join(' ')).not.toMatch(/\d/)
    expect(q(g.root, 'slate').getAttribute('aria-label')).not.toMatch(/\d/)
    g.stop()
  })

  it('shows the latest lines that fit at 13 dp: three of four on the folded phone', () => {
    const line = (n: number, d: number, k: number) => ({
      left: { n, d },
      right: { n: n * k, d: d * k },
      unit: 'dozen' as const,
    })
    // None of these is the first round's amount (1/2), so none is smudged.
    const slate = [line(1, 4, 3), line(2, 3, 4), line(3, 4, 3), line(5, 6, 2)]
    const g = mount({ state: { ...freshState(), slate } })
    const shown = g.root.querySelectorAll('.bk-slate-line')
    expect(shown).toHaveLength(3)
    // The newest at the bottom; the oldest is the one left off.
    expect(shown[2]?.textContent?.replace(/\s/g, '')).toBe('56=1012')
    expect(shown[0]?.textContent?.replace(/\s/g, '')).toBe('23=812')
    const lines = g.root.querySelector<HTMLElement>('.bk-slate-lines')
    expect(parseFloat(lines?.style.fontSize ?? '0')).toBeGreaterThanOrEqual(13)
    g.stop()
    const open = mount({ state: { ...freshState(), slate }, width: 923, height: 867 })
    expect(open.root.querySelectorAll('.bk-slate-line')).toHaveLength(4)
    open.stop()
  })
})

describe('BK-81: back to the front on a later day starts a new visit', () => {
  let visibility: DocumentVisibilityState = 'visible'
  beforeEach(() => {
    visibility = 'visible'
    Object.defineProperty(document, 'visibilityState', {
      configurable: true,
      get: () => visibility,
    })
  })
  afterEach(() => {
    Reflect.deleteProperty(document, 'visibilityState')
  })
  const show = (state: DocumentVisibilityState): void => {
    visibility = state
    document.dispatchEvent(new Event('visibilitychange'))
  }
  const slots = (root: ParentNode): number => root.querySelectorAll('[data-testid="slot"]').length

  it('drops the level, starts the climb and fall over, opens the day check', async () => {
    let now = DAY
    const s: BakeryState = {
      ...startAtLevel(freshState(), 3, '2026-12-21'),
      climb: 2,
      stars: 3,
      reachedLevel4: true,
      visited: true,
      // A check left from an earlier day: dropped when the visit starts.
      dayCheck: { day: '2026-12-20', decide: 'keep', rounds: 1 },
    }
    const g = mount({ state: s, now: () => now })
    expect(stored()).toMatchObject({ level: 3, climb: 2, dayCheck: null })
    expect(slots(g.root)).toBe(12) // level 3: the egg board
    q(g.root, 'source').click()
    // Hidden and shown again the same day: the same visit, the same round.
    show('hidden')
    show('visible')
    expect(stored()).toMatchObject({ level: 3, climb: 2, lastVisitDay: '2026-12-21' })
    expect(filled(g.root)).toBe(1)
    // Hidden overnight; a later day while still hidden changes nothing yet.
    show('hidden')
    now = new Date(2026, 11, 22, 8, 0, 0)
    document.dispatchEvent(new Event('visibilitychange'))
    expect(stored().level).toBe(3)
    // Back to the front: a new visit. The round being built is put away and a level-2 round
    // drawn as the visit's first (the reason clause is said again).
    const said = g.speaker.said.length
    show('visible')
    expect(stored()).toMatchObject({
      level: 2,
      climb: 0,
      fall: 0,
      lastVisitDay: '2026-12-22',
      dayCheck: { day: '2026-12-22', decide: 'keep', rounds: 0 },
    })
    expect(slots(g.root)).toBe(10) // level 2
    expect(filled(g.root)).toBe(0)
    await vi.advanceTimersByTimeAsync(60000) // the opening said
    expect(g.speaker.said.slice(said).join(' ')).toContain('The other cups have gone next door')
    g.stop()
  })

  it('mid-bake, the bake plays out; Next batch starts the new visit at the dropped level', async () => {
    let now = DAY
    const s = { ...startAtLevel(freshState(), 3, '2026-12-21'), visited: true }
    const g = mount({ state: s, now: () => now })
    q(g.root, 'source').click()
    q(g.root, 'commit').click()
    await vi.advanceTimersByTimeAsync(300)
    show('hidden')
    now = new Date(2026, 11, 22, 8, 0, 0)
    show('visible')
    expect(stored()).toMatchObject({ level: 2, lastVisitDay: '2026-12-22' })
    await vi.advanceTimersByTimeAsync(10000)
    expect(g.root.querySelectorAll('.bk-eggtray-hollow')).toHaveLength(12) // the egg round's why
    q(g.root, 'next').click()
    expect(slots(g.root)).toBe(10)
    g.stop()
  })

  it('BK-86: back on a later day mid-bake lights no star until it arrives in the why step', async () => {
    let now = DAY
    const round = firstRound()
    const exact = exactCount(round.amount, round.measures[0] ?? 'half') ?? 0
    const g = mount({ now: () => now })
    const meter = (): string => g.root.querySelector('.bk-stars')?.textContent ?? ''
    const chimes = (): number => g.sounds.played.filter((n) => n === 'chime').length
    for (let i = 0; i < exact; i++) q(g.root, 'source').click()
    q(g.root, 'commit').click()
    expect(stored().stars).toBe(1) // saved at commit (BK-91)
    await vi.advanceTimersByTimeAsync(300) // the bake under way
    show('hidden')
    now = new Date(2026, 11, 22, 8, 0, 0)
    show('visible') // a new visit (BK-81), mid-bake
    expect(stored().lastVisitDay).toBe('2026-12-22')
    expect(meter()).toBe('☆☆☆')
    // No star until the why step has the jug up and the star arrives, with its chime.
    let litAt = -1
    for (let ms = 0; ms < 20000 && litAt < 0; ms += 10) {
      await vi.advanceTimersByTimeAsync(10)
      if (meter() !== '☆☆☆') litAt = ms
      else expect(chimes(), `${String(ms)} ms`).toBe(0)
    }
    expect(litAt).toBeGreaterThanOrEqual(0)
    expect(meter()).toBe('★☆☆')
    expect(q(g.root, 'panel').hidden).toBe(false) // the why step
    expect(g.root.querySelectorAll('.bk-jug-scoop')).toHaveLength(exact)
    expect(chimes()).toBe(1)
    await vi.advanceTimersByTimeAsync(10000)
    expect(meter()).toBe('★☆☆')
    expect(chimes()).toBe(1)
    g.stop()
  })
})

describe('BK-72: a slate tap reads only the lines it shows', () => {
  it('folded (three lines fit) with four stored, one smudged: the two drawn lines', async () => {
    const a = firstRound().amount
    const line = (n: number, d: number, k: number, unit: 'cup' | 'dozen' = 'dozen') => ({
      left: { n, d },
      right: { n: n * k, d: d * k },
      unit,
    })
    const cut = line(1, 4, 3) // the oldest: cut for space on the folded phone
    const smudged = line(a.n, a.d, 4, 'cup') // the round's amount
    const slate = [cut, line(2, 3, 4), smudged, line(5, 6, 2)]
    const g = mount({ state: { ...freshState(), slate } })
    expect(q(g.root, 'bakery').dataset['rows']).toBe('1') // folded
    const drawn = g.root.querySelectorAll('.bk-slate-line')
    expect(drawn).toHaveLength(3)
    expect(drawn[1]?.classList.contains('bk-smudged')).toBe(true)
    const said = g.speaker.said.length
    q(g.root, 'slate').click()
    await vi.advanceTimersByTimeAsync(5000)
    const heard = g.speaker.said.slice(said)
    const shown = [line(2, 3, 4), line(5, 6, 2)].map((l) =>
      readSlateLine(slateLine(frac(l.left.n, l.left.d), frac(l.right.n, l.right.d), l.unit)),
    )
    expect(heard.slice(0, 2)).toEqual(shown)
    for (const hidden of [cut, smudged]) {
      const text = readSlateLine(
        slateLine(
          frac(hidden.left.n, hidden.left.d),
          frac(hidden.right.n, hidden.right.d),
          hidden.unit,
        ),
      )
      expect(heard).not.toContain(text)
    }
    g.stop()
  })
})

describe('the Bakery at other levels', () => {
  it('level 5: the sack does nothing until a measure is picked (BK-31)', () => {
    const s = startAtLevel(freshState(), 5, '2026-12-21')
    const g = mount({ state: s })
    const measures = g.root.querySelectorAll<HTMLElement>('.bk-measure')
    expect(measures.length).toBeGreaterThanOrEqual(2)
    q(g.root, 'source').click()
    expect(filled(g.root)).toBe(0)
    measures[0]?.click()
    expect(g.root.querySelectorAll('.bk-measure')[0]?.getAttribute('aria-pressed')).toBe('true')
    q(g.root, 'source').click()
    q(g.root, 'source').click()
    expect(filled(g.root)).toBe(2)
    // A different measure tips the board back (BK-31).
    g.root.querySelectorAll<HTMLElement>('.bk-measure')[1]?.click()
    expect(filled(g.root)).toBe(0)
    g.stop()
  })

  it("BK-62: the old card's reduced amount is said after the result, in the why step", async () => {
    const s = startAtLevel(freshState(), 4, '2026-12-21')
    const start = firstStart(s)
    const whyLine = start.opening.whyLine ?? ''
    expect(whyLine).toMatch(/^\w+ eighths is /)
    const g = mount({ state: s })
    await vi.advanceTimersByTimeAsync(60000) // the opening said in full
    expect(g.speaker.said).toEqual([...start.opening.lines])
    expect(g.speaker.said).not.toContain(whyLine)
    const exact = exactCount(start.round.amount, start.round.measures[0] ?? 'quarter') ?? 0
    for (let i = 0; i < exact + 1; i++) q(g.root, 'source').click() // a miss: said all the same
    q(g.root, 'commit').click()
    await vi.advanceTimersByTimeAsync(20000)
    const result = g.speaker.said.findIndex((t) => t.startsWith('Not yet'))
    expect(result).toBeGreaterThanOrEqual(0)
    expect(g.speaker.said.indexOf(whyLine)).toBeGreaterThan(result)
    g.stop()
  })

  it('BK-62: the old-card lesson is stored only once the why line is said in full', async () => {
    const oldCardTaught = (): boolean =>
      (stored().taught as unknown as { oldCard: boolean }).oldCard
    const s = startAtLevel(freshState(), 4, '2026-12-21')
    const start = firstStart(s)
    const whyLine = start.opening.whyLine ?? ''
    const lesson = start.opening.teaching.find((t) => t.key === 'oldCard')?.text ?? ''
    expect(whyLine).not.toBe('')
    expect(lesson).not.toBe('')
    // Realistic speech: 60 ms a character.
    const g = mount({ state: s, speakMs: (line) => 60 * line.length })
    await vi.advanceTimersByTimeAsync(60000) // the opening said in full, the lesson line too
    expect(g.speaker.said).toContain(lesson)
    expect(oldCardTaught()).toBe(false) // not on the opening line
    const exact = exactCount(start.round.amount, start.round.measures[0] ?? 'quarter') ?? 0
    for (let i = 0; i < exact; i++) q(g.root, 'source').click()
    q(g.root, 'commit').click()
    // Next batch tapped as soon as it shows, before the why line has been said in full.
    for (let i = 0; i < 2000 && q(g.root, 'next').hidden; i++) await vi.advanceTimersByTimeAsync(10)
    expect(q(g.root, 'next').hidden).toBe(false)
    expect(g.root.querySelectorAll('.bk-jug-scoop')).toHaveLength(exact) // the why step
    // The result line or the why line still being said: the why line not said in full.
    expect([whyLine, ...PROPER_LINES]).toContain(q(g.root, 'caption').textContent)
    expect(oldCardTaught()).toBe(false)
    const before = g.speaker.said.length
    q(g.root, 'next').click()
    await vi.advanceTimersByTimeAsync(60000)
    expect(oldCardTaught()).toBe(false)
    // The next level-4 round gives the lesson again.
    expect(stored().level).toBe(4)
    const isLesson = (t: string): boolean => t.startsWith('I wrote these when the eighth')
    expect(lesson.startsWith('I wrote these when the eighth')).toBe(true)
    expect(g.speaker.said.slice(before).filter(isLesson)).toHaveLength(1)
    // Said in full this time (no tap): stored once the why line ends, not before.
    const isWhy = (t: string): boolean => /^\w+ eighths is /.test(t)
    q(g.root, 'source').click()
    q(g.root, 'commit').click()
    for (let i = 0; i < 2000 && !isWhy(q(g.root, 'caption').textContent ?? ''); i++)
      await vi.advanceTimersByTimeAsync(10)
    expect(isWhy(q(g.root, 'caption').textContent ?? '')).toBe(true)
    expect(oldCardTaught()).toBe(false) // the why line under way
    await vi.advanceTimersByTimeAsync(30000)
    expect(oldCardTaught()).toBe(true)
    g.stop()
  })

  it('BK-31, BK-61: tapping the picked measure again leaves the board and reads its fraction', () => {
    const s = startAtLevel(freshState(), 5, '2026-12-21')
    const g = mount({ state: s })
    const piece = (): HTMLElement | undefined =>
      g.root.querySelectorAll<HTMLElement>('.bk-measure')[0]
    const m = (piece()?.dataset['measure'] ?? 'half') as FlourMeasureId
    piece()?.click()
    q(g.root, 'source').click()
    q(g.root, 'source').click()
    expect(filled(g.root)).toBe(2)
    const board = g.root.querySelector('.bk-tray')?.innerHTML
    const said = g.speaker.said.length
    piece()?.click()
    // The board as it was: the same measures, the same piece lifted, no tip-back.
    expect(filled(g.root)).toBe(2)
    expect(g.root.querySelector('.bk-tray')?.innerHTML).toBe(board)
    expect(piece()?.getAttribute('aria-pressed')).toBe('true')
    expect(g.sounds.played).not.toContain('tipBack')
    // Its fraction read like any measure tap.
    const reading = readOnTap(
      { half: frac(1, 2), third: frac(1, 3), quarter: frac(1, 4), eighth: frac(1, 8) }[m],
      'cup',
    )
    expect(g.speaker.said.slice(said)[0]).toBe(reading)
    expect(q(g.root, 'caption').textContent).toBe(reading)
    g.stop()
  })

  it('level 3: eggs from the basket, then the egg tray in the why step (BK-30, BK-51)', async () => {
    const s = startAtLevel(freshState(), 3, '2026-12-21')
    const g = mount({ state: s })
    expect(g.root.querySelector('.bk-measure')).toBeNull()
    expect(q(g.root, 'source').getAttribute('aria-label')).toBe('The egg basket')
    expect(g.root.querySelectorAll('[data-testid="slot"]')).toHaveLength(12)
    for (let i = 0; i < 3; i++) q(g.root, 'source').click()
    q(g.root, 'commit').click()
    await vi.advanceTimersByTimeAsync(10000)
    expect(g.root.querySelectorAll('.bk-eggtray-hollow')).toHaveLength(12)
    expect(g.root.querySelectorAll('.bk-eggtray-egg:not([hidden])')).toHaveLength(3)
    expect(g.root.querySelectorAll('.bk-eggtray-line')).toHaveLength(1)
    g.stop()
  })

  it('after two misses the round offers the jug, and Use the jug shows it (BK-87)', async () => {
    const s: BakeryState = { ...freshState(), hintMisses: 2, lastVisitDay: '2026-12-21' }
    const g = mount({ state: s })
    await vi.advanceTimersByTimeAsync(30000) // the offer follows the job line
    expect(g.speaker.said).toContain("The glass jug's here if you want it.")
    const hint = q(g.root, 'hint')
    expect(hint.hidden).toBe(false)
    hint.click()
    expect(q(g.root, 'panel').hidden).toBe(false)
    expect(g.root.querySelectorAll('.bk-jug-line')).toHaveLength(1)
    expect(g.root.querySelectorAll('.bk-jug-scoop')).toHaveLength(0)
    expect(q(g.root, 'hint').hidden).toBe(true)
    g.stop()
  })

  it("BK-87: the hint's jug shows the measure's own marks; at level 5 the line alone until a pick", () => {
    const s: BakeryState = {
      ...startAtLevel(freshState(), 5, '2026-12-21'),
      hintMisses: 2,
    }
    const g = mount({ state: s })
    q(g.root, 'hint').click()
    expect(g.root.querySelectorAll('.bk-jug-line')).toHaveLength(1)
    expect(g.root.querySelectorAll('.bk-jug-mark')).toHaveLength(0)
    const piece = g.root.querySelector<HTMLElement>('.bk-measure')
    const m = (piece?.dataset['measure'] ?? 'half') as FlourMeasureId
    piece?.click()
    const perCup = { half: 2, third: 3, quarter: 4, eighth: 8 }[m]
    expect(g.root.querySelectorAll('.bk-jug-mark')).toHaveLength(2 * perCup) // the 2-cup jug
    g.stop()
  })

  it("the jug refuses past its limit with Ada's line (BK-32)", () => {
    // Level 1, 1 cup with the half: the board has 6 slots, the jug holds 4 halves.
    const s = startAtLevel(freshState(), 1, '2026-12-21')
    const g = mount({ state: s })
    const round = firstRound(s)
    const limit = Math.min(
      6,
      { half: 4, third: 6, quarter: 8, eighth: 16, egg: 12 }[round.measures[0] ?? 'half'],
    )
    for (let i = 0; i < 7; i++) q(g.root, 'source').click()
    expect(filled(g.root)).toBe(limit)
    if (limit < 6) expect(q(g.root, 'caption').textContent).toBe("That's all the jug holds.")
    g.stop()
  })
})

describe('BK-63: every string the player can see is checked', () => {
  /** The words on screen: every name and every leaf's text, less bare numerals and stars. */
  const visibleStrings = (root: ParentNode): string[] => {
    const out = new Set<string>()
    for (const e of root.querySelectorAll('*')) {
      const label = e.getAttribute('aria-label')
      if (label) out.add(label)
      if (e.children.length === 0) {
        const text = (e.textContent ?? '').trim()
        if (text && !/^[\d\s=★☆]*$/.test(text)) out.add(text)
      }
    }
    return [...out]
  }

  it('in the game at every level, with the hint and the why step, and in the builder', async () => {
    const known = new Set(allStrings())
    const seen = new Set<string>()
    for (const level of [1, 2, 3, 4, 5] as const) {
      const s: BakeryState = { ...startAtLevel(freshState(), level, '2026-12-21'), hintMisses: 2 }
      const g = mount({ state: s })
      q(g.root, 'hint').click()
      g.root.querySelector<HTMLElement>('.bk-measure')?.click()
      q(g.root, 'source').click()
      for (const t of visibleStrings(g.root)) seen.add(t)
      q(g.root, 'commit').click()
      await vi.advanceTimersByTimeAsync(10000)
      for (const t of visibleStrings(g.root)) seen.add(t)
      for (const t of g.speaker.said) seen.add(t)
      g.stop()
      document.body.replaceChildren()
    }
    const builder = bakeryBuilder({ store: createStore(localStorage), now: () => DAY })
    document.body.append(builder)
    for (const t of visibleStrings(builder)) seen.add(t)
    q(builder, 'builder-level-3').click()
    for (const t of visibleStrings(builder)) seen.add(t)
    q(builder, 'builder-start-over').click()
    for (const t of visibleStrings(builder)) seen.add(t)
    q(builder, 'builder-start-over').click()
    for (const t of visibleStrings(builder)) seen.add(t)
    expect([...seen].filter((t) => !known.has(t))).toEqual([])
    expect(seen.size).toBeGreaterThan(25)
  })
})
