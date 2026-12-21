// Pure helpers under the Bakery's scene: the close-up shapes (BK-50, BK-51, BK-62), motion
// (BK-110, BK-111), speech pacing (BK-101), the sound recipes (BK-100), storage and the calendar
// day (BK-81, BK-91, BK-102), and the builder controls (BK-92).
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  RECIPES,
  soundLength,
  createSounds,
  type SoundName,
} from '../../src/stalls/bakery/audio.ts'
import { bakeryBuilder, CONFIRM_MS } from '../../src/stalls/bakery/builder.ts'
import {
  cardParts,
  eggCell,
  eggOutline,
  eggsFor,
  jugLine,
  jugMarks,
  jugParts,
  jugStack,
} from '../../src/stalls/bakery/geometry.ts'
import {
  exactCount,
  frac,
  freshState,
  POOL,
  SOUND_STORAGE_KEY,
  STALL_STORAGE_KEY,
  serializeState,
} from '../../src/stalls/bakery/logic/index.ts'
import {
  arc,
  createMotion,
  easeOutBack,
  quietly,
  Stopped,
  type Clock,
} from '../../src/stalls/bakery/motion.ts'
import { createAda, readingMs, type Speaker } from '../../src/stalls/bakery/speech.ts'
import { createStore, localDay } from '../../src/stalls/bakery/store.ts'

const clock: Clock = {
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

beforeEach(() => {
  vi.useFakeTimers()
  localStorage.clear()
})
afterEach(() => {
  vi.useRealTimers()
})

describe('BK-50: the jug', () => {
  it('is marked in eighths for the 1/2, 1/4 and 1/8 and in thirds for the 1/3', () => {
    expect(jugParts('half')).toBe(8)
    expect(jugParts('quarter')).toBe(8)
    expect(jugParts('eighth')).toBe(8)
    expect(jugParts('third')).toBe(3)
    expect(jugParts(null)).toBe(8)
    const eighths = jugMarks(8)
    expect(eighths).toHaveLength(16)
    expect(eighths.filter((m) => m.major).map((m) => m.at)).toEqual([0.5, 1])
    expect(jugMarks(3)).toHaveLength(6)
  })

  it('draws the recipe line at the amount and stacks each measure exactly on the marks', () => {
    expect(jugLine(frac(3, 4))).toBe(3 / 8)
    expect(jugLine(frac(6, 8))).toBe(3 / 8)
    const stack = jugStack('eighth', 6)
    expect(stack).toHaveLength(6)
    expect(stack.at(-1)?.[1]).toBeCloseTo(jugLine(frac(3, 4)), 12) // six eighths land on the line
    expect(jugStack('half', 4).at(-1)?.[1]).toBe(1) // the brim: the jug's limit (BK-12)
    expect(jugStack('third', 2).at(-1)?.[1]).toBeCloseTo(jugLine(frac(2, 3)), 12)
  })

  it("the recipe line is on one of the measure's marks exactly when the measure can make it", () => {
    for (const level of [1, 2, 4, 5] as const) {
      for (const p of POOL[level]) {
        for (const m of p.measures) {
          const marks = jugMarks(jugParts(m)).map((k) => k.at)
          const line = jugLine(p.amount)
          const onMark = marks.some((a) => Math.abs(a - line) < 1e-12)
          const stackLands = jugStack(m, 16).some(([, top]) => Math.abs(top - line) < 1e-12)
          const can = exactCount(p.amount, m) !== null
          expect(stackLands, `${String(level)} ${m}`).toBe(can) // BK-44: no count lands on it
          if (can) expect(onMark, `${String(level)} ${m}`).toBe(true)
        }
      }
    }
  })
})

describe('BK-51: the egg tray', () => {
  it('lays eggs row by row, left to right, 3 rows of 4', () => {
    expect(eggCell(0)).toEqual([0, 0])
    expect(eggCell(3)).toEqual([3, 0])
    expect(eggCell(4)).toEqual([0, 1])
    expect(eggCell(11)).toEqual([3, 2])
  })

  it('outlines the first k hollows: whole rows, then a run along the next row', () => {
    expect(eggOutline(0)).toEqual([])
    expect(eggOutline(3)).toEqual([
      [0, 0],
      [3, 0],
      [3, 1],
      [0, 1],
    ])
    expect(eggOutline(8)).toEqual([
      [0, 0],
      [4, 0],
      [4, 2],
      [0, 2],
    ])
    expect(eggOutline(9)).toEqual([
      [0, 0],
      [4, 0],
      [4, 2],
      [1, 2],
      [1, 3],
      [0, 3],
    ])
    expect(POOL[3].map((p) => eggsFor(p.amount))).toEqual([3, 6, 8, 9, 10])
  })
})

describe('BK-62: the card drawing', () => {
  it('splits the cup (or bar) into d equal parts with n shaded', () => {
    const parts = cardParts(frac(3, 4))
    expect(parts).toHaveLength(4)
    expect(parts.filter((p) => p.shaded)).toHaveLength(3)
    expect(parts[0]).toEqual({ from: 0, to: 0.25, shaded: true })
    expect(cardParts(frac(5, 6)).filter((p) => p.shaded)).toHaveLength(5)
  })
})

describe('BK-110, BK-111: motion', () => {
  it('tweens run to 1 on frames, and stop rejects what is pending', async () => {
    const m = createMotion(clock, false)
    const seen: number[] = []
    const done = m.tween(100, (p) => seen.push(p))
    await vi.advanceTimersByTimeAsync(200)
    await done
    expect(seen.at(-1)).toBe(1)
    const waiting = m.wait(1000)
    m.stop()
    await expect(waiting).rejects.toBeInstanceOf(Stopped)
    await expect(m.wait(10)).rejects.toBeInstanceOf(Stopped)
    expect(vi.getTimerCount()).toBe(0)
  })

  it('quietly ends a stopped beat and rethrows anything else', async () => {
    await expect(quietly(() => Promise.reject(new Stopped()))).resolves.toBeUndefined()
    await expect(quietly(() => Promise.reject(new Error('boom')))).rejects.toThrow('boom')
  })

  it('the settle overshoots a little and ends at 1; a hop rises at its middle', () => {
    expect(easeOutBack(0)).toBeCloseTo(0, 9)
    expect(easeOutBack(1)).toBe(1)
    const peak = Math.max(...Array.from({ length: 101 }, (_, i) => easeOutBack(i / 100)))
    expect(peak).toBeGreaterThan(1)
    expect(peak).toBeLessThan(1.1)
    expect(arc(0, 10, 4, 0.5)).toBe(1)
    expect(arc(0, 10, 4, 1)).toBe(10)
  })
})

describe('BK-63, BK-101: Ada says', () => {
  const speaker = (): Speaker & { said: string[]; cancels: number } => {
    const s = {
      said: [] as string[],
      cancels: 0,
      speak(line: string, done: () => void) {
        s.said.push(line)
        setTimeout(done, 200)
      },
      cancel() {
        s.cancels += 1
      },
    }
    return s
  }

  it('shows each line as a caption, queued in order; speech waits for the first tap', async () => {
    const sp = speaker()
    const shown: string[] = []
    const ada = createAda({ clock, speaker: sp, show: (l) => shown.push(l) })
    ada.say(['One.', 'Two.'])
    expect(shown).toEqual(['One.'])
    expect(sp.said).toEqual([]) // not unlocked yet
    ada.unlock()
    expect(sp.said).toEqual(['One.']) // the caption's line is said once it can be heard
    await vi.advanceTimersByTimeAsync(readingMs('One.') + 2000)
    expect(shown).toEqual(['One.', 'One.', 'Two.'])
    expect(sp.said).toEqual(['One.', 'Two.'])
    ada.stop()
  })

  it('a line said now replaces the queue; stop cancels speech and timers', () => {
    const sp = speaker()
    const shown: string[] = []
    const ada = createAda({ clock, speaker: sp, show: (l) => shown.push(l) })
    ada.unlock()
    ada.say(['A long job line.', 'Then this.'])
    ada.sayNow("That's all the jug holds.")
    expect(shown.at(-1)).toBe("That's all the jug holds.")
    expect(ada.caption).toBe("That's all the jug holds.")
    ada.stop()
    expect(sp.cancels).toBeGreaterThan(0)
    vi.clearAllTimers()
  })

  it('works with no speech at all (BK-101: skipped silently)', async () => {
    const shown: string[] = []
    const ada = createAda({ clock, speaker: null, show: (l) => shown.push(l) })
    ada.unlock()
    ada.say(['First.', 'Second.'])
    await vi.advanceTimersByTimeAsync(20000)
    expect(shown).toEqual(['First.', 'Second.'])
  })

  it('a caption stays long enough to read', () => {
    expect(readingMs('Hi.')).toBe(1600)
    expect(readingMs('word '.repeat(10))).toBe(700 + 10 * 340)
    expect(readingMs('word '.repeat(100))).toBe(9000)
  })
})

describe('BK-100: the sounds', () => {
  it('every beat has a short synthesised placeholder', () => {
    const names: SoundName[] = [
      'bell',
      'tock',
      'dig',
      'whump',
      'latch',
      'crackle',
      'pfff',
      'thunk',
      'knocks',
      'chalk',
      'chime',
      'chime3',
    ]
    for (const n of names) {
      expect(RECIPES[n].length, n).toBeGreaterThan(0)
      expect(soundLength(n), n).toBeLessThan(1.5)
    }
    expect(RECIPES.knocks).toHaveLength(2) // two knocks
    expect(RECIPES.chime3.length).toBeGreaterThan(RECIPES.chime.length) // a third voice
  })

  it('is skipped silently where Web Audio is missing, and before the first tap', () => {
    let made = 0
    const sounds = createSounds(() => {
      made += 1
      return null
    })
    sounds.play('tock')
    expect(made).toBe(0) // nothing before the first tap
    sounds.unlock()
    sounds.play('tock')
    sounds.leaveBell()
    sounds.stop()
    expect(made).toBeGreaterThan(0)
  })
})

describe('BK-81, BK-91, BK-102: storage', () => {
  it('the local calendar day is YYYY-MM-DD', () => {
    expect(localDay(new Date(2026, 0, 5, 23, 59))).toBe('2026-01-05')
    expect(localDay(new Date(2026, 11, 21, 0, 0))).toBe('2026-12-21')
  })

  it('keeps the state and the sound setting under the mg- keys', () => {
    const store = createStore(localStorage)
    expect(store.loadSound()).toBe(true)
    store.saveSound(false)
    expect(localStorage.getItem(SOUND_STORAGE_KEY)).toBe('off')
    store.saveState({ ...freshState(), level: 3 })
    expect(store.loadState().level).toBe(3)
    expect(Object.keys(localStorage).every((k) => k.startsWith('mg-'))).toBe(true)
    store.clearState()
    expect(localStorage.getItem(STALL_STORAGE_KEY)).toBeNull()
  })

  it('storage that refuses never stops the game', () => {
    const broken = {
      getItem: () => {
        throw new Error('no')
      },
      setItem: () => {
        throw new Error('no')
      },
      removeItem: () => {
        throw new Error('no')
      },
    } as unknown as Storage
    const store = createStore(broken)
    expect(store.loadState().level).toBe(1)
    expect(() => {
      store.saveState(freshState())
      store.saveSound(true)
      store.clearState()
    }).not.toThrow()
    expect(createStore(null).loadSound()).toBe(true)
  })
})

describe('BK-92: the builder controls', () => {
  const now = (): Date => new Date(2026, 11, 21, 9)

  it('start at a level sets the stored level, and the same day keeps it', () => {
    const b = bakeryBuilder({ store: createStore(localStorage), now })
    expect(b.querySelector('h2')?.textContent).toBe('Builder')
    b.querySelector<HTMLElement>('[data-testid="builder-level-5"]')?.click()
    const s = createStore(localStorage).loadState()
    expect(s.level).toBe(5)
    expect(s.lastVisitDay).toBe('2026-12-21')
    expect(b.querySelector('[data-testid="builder-status"]')?.textContent).toContain('5')
  })

  it('start over needs a second tap, then clears the state', () => {
    localStorage.setItem(STALL_STORAGE_KEY, serializeState({ ...freshState(), stars: 2, level: 4 }))
    const b = bakeryBuilder({ store: createStore(localStorage), now })
    expect(b.querySelector('[data-testid="builder-stars"]')?.textContent).toBe('★★☆')
    const over = b.querySelector<HTMLElement>('[data-testid="builder-start-over"]')
    over?.click()
    expect(localStorage.getItem(STALL_STORAGE_KEY)).not.toBeNull()
    expect(over?.textContent).toBe('Tap again to start over')
    over?.click()
    expect(localStorage.getItem(STALL_STORAGE_KEY)).toBeNull()
    expect(b.querySelector('[data-testid="builder-stars"]')?.textContent).toBe('☆☆☆')
  })

  it('an unconfirmed start over lapses', () => {
    localStorage.setItem(STALL_STORAGE_KEY, serializeState({ ...freshState(), stars: 1 }))
    const b = bakeryBuilder({ store: createStore(localStorage), now })
    const over = b.querySelector<HTMLElement>('[data-testid="builder-start-over"]')
    over?.click()
    vi.advanceTimersByTime(CONFIRM_MS + 1)
    expect(over?.textContent).toBe('Start over')
    over?.click()
    expect(localStorage.getItem(STALL_STORAGE_KEY)).not.toBeNull()
  })
})
