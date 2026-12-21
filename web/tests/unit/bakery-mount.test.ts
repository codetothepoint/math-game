// specs/stalls/w04-bakery.md §4 to §12, §16 ("a full round from job to Next batch; Leave and Menu
// mid-round"): the Bakery mounted in happy-dom with a stub canvas, sound, speech and window, and
// driven through the DOM.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { SceneImages } from '../../src/stalls/bakery/assets.ts'
import type { SoundName, Sounds } from '../../src/stalls/bakery/audio.ts'
import {
  exactCount,
  freshState,
  seededRandom,
  serializeState,
  SOUND_STORAGE_KEY,
  STALL_STORAGE_KEY,
  startAtLevel,
  startRound,
  startVisit,
  type BakeryState,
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

function fakeSpeaker(): Speaker & { said: string[] } {
  const pending = new Set<ReturnType<typeof setTimeout>>()
  const s = {
    said: [] as string[],
    speak(line: string, done: () => void) {
      s.said.push(line)
      const t = setTimeout(() => {
        pending.delete(t)
        done()
      }, 300)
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
  opts: { state?: BakeryState; width?: number; height?: number; reduced?: boolean } = {},
): Game {
  if (opts.state) localStorage.setItem(STALL_STORAGE_KEY, serializeState(opts.state))
  const root = document.createElement('div')
  document.body.append(root)
  const sounds = fakeSounds()
  const speaker = fakeSpeaker()
  const win = fakeWin(opts.width ?? 927, opts.height ?? 400)
  const game: Game = { root, stop: () => undefined, sounds, speaker, win, leaves: 0 }
  const deps: BakeryDeps = {
    win,
    clock: fakeClock,
    random: seededRandom(SEED),
    now: () => DAY,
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
  const v = startVisit(state, '2026-12-21')
  return startRound(v.state, v.visit, seededRandom(SEED)).round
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

  it('a phone held upright shows only the turn-sideways message, then plays when turned (BK-74)', () => {
    const g = mount({ width: 412, height: 915 })
    expect(q(g.root, 'sideways').hidden).toBe(false)
    expect(q(g.root, 'bakery').classList.contains('bk-is-sideways')).toBe(true)
    expect(g.root.querySelectorAll('[data-testid="slot"]')).toHaveLength(0) // no round yet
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

  it('one-row windows put the controls top right; two-row windows at the tray end (BK-76)', () => {
    const folded = mount()
    expect(q(folded.root, 'bakery').dataset['rows']).toBe('1')
    expect(folded.root.querySelector('.bk-corner-right .bk-actions')).not.toBeNull()
    expect(q(folded.root, 'bakery').dataset['keepout']).toBe('clear')
    folded.stop()
    const open = mount({ width: 923, height: 867 })
    expect(q(open.root, 'bakery').dataset['rows']).toBe('2')
    expect(open.root.querySelector('.bk-tray-end .bk-actions')).not.toBeNull()
    open.stop()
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
