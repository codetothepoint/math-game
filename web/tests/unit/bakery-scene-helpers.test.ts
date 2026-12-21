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
import type { Sounds } from '../../src/stalls/bakery/audio.ts'
import {
  bakeInOven,
  bandSounds,
  clearLedge,
  onToLedge,
  TIME_LAPSE,
} from '../../src/stalls/bakery/beats.ts'
import { bakeryBuilder, CONFIRM_MS } from '../../src/stalls/bakery/builder.ts'
import {
  cardParts,
  eggCell,
  eggOutline,
  eggsFor,
  hintJugParts,
  jugLine,
  jugMarks,
  jugParts,
  jugStack,
} from '../../src/stalls/bakery/geometry.ts'
import {
  cardTeachingLine,
  exactCount,
  frac,
  freshState,
  LEVELS,
  POOL,
  type Band,
  SOUND_STORAGE_KEY,
  STALL_BACKUP_STORAGE_KEY,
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
import { eggTrayView, jugView } from '../../src/stalls/bakery/panel.ts'
import { LEDGE, OVEN_MOUTH, RACK_PLACES } from '../../src/stalls/bakery/places.ts'
import { createScene, sprite, type Scene } from '../../src/stalls/bakery/scene.ts'
import {
  CAPTION_FLOOR_MS,
  createAda,
  fallbackMs,
  readingMs,
  type Speaker,
} from '../../src/stalls/bakery/speech.ts'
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

describe("BK-87: the hint shows the measure's own marks", () => {
  /** The marks drawn at or below the recipe's line in a rendered jug (SVG y grows downward). */
  const marksUpToLine = (view: HTMLElement): number => {
    const line = view.querySelector('.bk-jug-line')
    const lineY = Number(line?.getAttribute('y1'))
    return [...view.querySelectorAll('.bk-jug-mark')].filter(
      (m) => Number(m.getAttribute('y1')) >= lineY - 1e-9,
    ).length
  }

  it('halves, thirds, quarters and eighths; the line alone before a pick', () => {
    expect(hintJugParts('half')).toBe(2)
    expect(hintJugParts('third')).toBe(3)
    expect(hintJugParts('quarter')).toBe(4)
    expect(hintJugParts('eighth')).toBe(8)
    expect(hintJugParts(null)).toBeNull()
    const none = jugView(frac(1, 2), null, 'hint').el
    expect(none.querySelectorAll('.bk-jug-mark')).toHaveLength(0)
    expect(none.querySelectorAll('.bk-jug-line')).toHaveLength(1)
  })

  it("for every pool round, the hint's marks up to the line are the exact count", () => {
    for (const level of LEVELS) {
      for (const p of POOL[level]) {
        for (const m of p.measures) {
          const exact = exactCount(p.amount, m)
          const name = `level ${String(level)} ${String(p.amount.n)}/${String(p.amount.d)} ${m}`
          if (m === 'egg') {
            // Single hollows: the outline holds exactly the exact count of hollows.
            const tray = eggTrayView(eggsFor(p.amount)).el
            expect(tray.querySelectorAll('.bk-eggtray-hollow')).toHaveLength(12)
            expect(eggsFor(p.amount), name).toBe(exact)
            continue
          }
          const view = jugView(p.amount, m, 'hint').el
          if (exact === null) {
            // BK-44 at level 5: the line falls between the measure's marks.
            const lineY = Number(view.querySelector('.bk-jug-line')?.getAttribute('y1'))
            const onMark = [...view.querySelectorAll('.bk-jug-mark')].some(
              (k) => Math.abs(Number(k.getAttribute('y1')) - lineY) < 1e-9,
            )
            expect(onMark, name).toBe(false)
          } else {
            expect(marksUpToLine(view), name).toBe(exact)
          }
        }
      }
    }
  })

  it("the why step's jug keeps eighths or thirds", () => {
    const why = jugView(frac(1, 2), 'half', 'why').el
    expect(why.querySelectorAll('.bk-jug-mark')).toHaveLength(16)
    expect(jugView(frac(2, 3), 'third', 'why').el.querySelectorAll('.bk-jug-mark')).toHaveLength(6)
    expect(jugView(frac(1, 2), 'half', 'hint').el.querySelectorAll('.bk-jug-mark')).toHaveLength(4)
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

  it('BK-64: an interjection is said at once, then the opening carries on where it stopped', async () => {
    const sp = speaker()
    const shown: string[] = []
    const saidInFull: string[] = []
    const ada = createAda({ clock, speaker: sp, show: (l) => shown.push(l) })
    ada.unlock()
    const line = (text: string) => ({
      text,
      resume: true,
      onSaid: () => saidInFull.push(text),
    })
    ada.sayNow([line('Teach the card.'), line('Teach the cup.'), line('The job.')])
    expect(shown).toEqual(['Teach the card.'])
    await vi.advanceTimersByTimeAsync(100) // part way through the first line
    ada.interject('A half.')
    expect(ada.caption).toBe('A half.')
    expect(saidInFull).toEqual([]) // the first line was cut short
    await vi.advanceTimersByTimeAsync(60000)
    expect(shown).toEqual([
      'Teach the card.',
      'A half.',
      'Teach the card.',
      'Teach the cup.',
      'The job.',
    ])
    expect(saidInFull).toEqual(['Teach the card.', 'Teach the cup.', 'The job.'])
    // A second tap during a reading replaces the reading; the opening still follows.
    ada.sayNow([line('One.'), line('Two.')])
    ada.interject(['Read A.', 'Read B.'])
    ada.interject('Read C.')
    await vi.advanceTimersByTimeAsync(60000)
    expect(shown.slice(5)).toEqual(['One.', 'Read A.', 'Read C.', 'One.', 'Two.'])
    // sayNow drops the opening outright.
    ada.sayNow([line('Three.'), line('Four.')])
    ada.sayNow('The result.')
    await vi.advanceTimersByTimeAsync(60000)
    expect(shown.slice(10)).toEqual(['Three.', 'The result.'])
    expect(saidInFull).not.toContain('Three.')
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

  it('BK-101: with a slow voice the caption stays until the line ends; onSaid only then', async () => {
    const lesson = cardTeachingLine(frac(3, 4), 'cup') // the long card lesson
    const said: string[] = []
    const slow: Speaker = {
      speak(line, done) {
        said.push(line)
        setTimeout(
          () => {
            done(true)
          },
          line === lesson ? 10000 : 500,
        )
      },
      cancel: () => undefined,
    }
    const shown: string[] = []
    const saidInFull: string[] = []
    const ada = createAda({ clock, speaker: slow, show: (l) => shown.push(l) })
    ada.unlock()
    ada.say([
      { text: lesson, resume: true, onSaid: () => saidInFull.push(lesson) },
      { text: 'The job.', resume: true, onSaid: () => saidInFull.push('The job.') },
    ])
    await vi.advanceTimersByTimeAsync(9900)
    expect(saidInFull).toEqual([]) // no flag before the speech ends
    expect(ada.caption).toBe(lesson) // the caption has not run ahead
    expect(shown).toEqual([lesson])
    await vi.advanceTimersByTimeAsync(200)
    expect(saidInFull).toEqual([lesson])
    expect(ada.caption).toBe('The job.')
    expect(said).toEqual([lesson, 'The job.'])
    await vi.advanceTimersByTimeAsync(CAPTION_FLOOR_MS)
    expect(saidInFull).toEqual([lesson, 'The job.'])
    ada.stop()
  })

  it('BK-101: the fallback end scales with the line; a line never reported ends there', async () => {
    const lesson = cardTeachingLine(frac(3, 4), 'cup')
    expect(fallbackMs('Hi.')).toBe(6000)
    expect(fallbackMs(lesson)).toBe(2 * readingMs(lesson))
    expect(fallbackMs(lesson)).toBeGreaterThanOrEqual(10000)
    let cancels = 0
    const mute: Speaker = {
      speak: () => undefined, // never reports an end
      cancel: () => {
        cancels += 1
      },
    }
    const saidInFull: string[] = []
    const ada = createAda({ clock, speaker: mute, show: () => undefined })
    ada.unlock()
    ada.say([{ text: lesson, onSaid: () => saidInFull.push(lesson) }, 'Next.'])
    await vi.advanceTimersByTimeAsync(fallbackMs(lesson) - 10)
    expect(ada.caption).toBe(lesson)
    expect(saidInFull).toEqual([])
    await vi.advanceTimersByTimeAsync(20)
    expect(ada.caption).toBe('Next.')
    expect(saidInFull).toEqual([lesson])
    expect(cancels).toBe(1) // the speech is stopped so the next line is not queued behind it
    ada.stop()
  })

  it('BK-101: speech that fails, or sound turned off mid-line, keeps the reading time', async () => {
    const failing: Speaker = {
      speak: (_line, done) => {
        setTimeout(() => {
          done(false)
        }, 100)
      },
      cancel: () => undefined,
    }
    const ada = createAda({ clock, speaker: failing, show: () => undefined })
    ada.unlock()
    ada.say(['A short line here.', 'Next.'])
    await vi.advanceTimersByTimeAsync(readingMs('A short line here.') - 10)
    expect(ada.caption).toBe('A short line here.')
    await vi.advanceTimersByTimeAsync(20)
    expect(ada.caption).toBe('Next.')
    ada.stop()
    const never: Speaker = { speak: () => undefined, cancel: () => undefined }
    const quiet = createAda({ clock, speaker: never, show: () => undefined })
    quiet.unlock()
    quiet.say(['A short line here.', 'Next.'])
    await vi.advanceTimersByTimeAsync(500)
    quiet.setOn(false)
    await vi.advanceTimersByTimeAsync(readingMs('A short line here.') - 500 + 10)
    expect(quiet.caption).toBe('Next.')
    quiet.stop()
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
      'slump',
      'crack',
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

  it('every band sounds different, for a loaf and for a cake: a bit flat slumps, a bit tight cracks', () => {
    const bands: Band[] = ['proper', 'flat', 'pancake', 'tight', 'brick']
    for (const cake of [false, true]) {
      const sets = bands.map((b) => bandSounds(b, cake).join('+'))
      expect(new Set(sets).size, cake ? 'cake' : 'loaf').toBe(bands.length)
      for (const b of bands) {
        expect(bandSounds(b, cake).length, b).toBeGreaterThan(0)
        for (const n of bandSounds(b, cake)) expect(RECIPES[n].length, n).toBeGreaterThan(0)
      }
      expect(bandSounds('flat', cake)).toEqual(['slump'])
      expect(bandSounds('tight', cake)).toEqual(['crack'])
    }
    // The slump is soft and low, the crack short and sharp, and neither is another sound.
    expect(JSON.stringify(RECIPES.slump)).not.toBe(JSON.stringify(RECIPES.crack))
    for (const other of ['pfff', 'thunk', 'latch', 'crackle'] as const) {
      expect(JSON.stringify(RECIPES.slump)).not.toBe(JSON.stringify(RECIPES[other]))
      expect(JSON.stringify(RECIPES.crack)).not.toBe(JSON.stringify(RECIPES[other]))
    }
    expect(soundLength('crack')).toBeLessThan(soundLength('slump'))
    const peakFreq = (n: SoundName): number => Math.max(...RECIPES[n].map((p) => p.freq))
    expect(peakFreq('crack')).toBeGreaterThan(peakFreq('slump'))
  })

  it("the ledge plays the band's sounds, reduced motion too", async () => {
    for (const reduced of [false, true]) {
      for (const cake of [false, true]) {
        for (const band of ['proper', 'flat', 'pancake', 'tight', 'brick'] as Band[]) {
          const played: SoundName[] = []
          const sounds: Sounds = {
            unlock: () => undefined,
            setOn: () => undefined,
            play: (n) => played.push(n),
            leaveBell: () => undefined,
            stop: () => undefined,
          }
          const scene = createScene({ frame: clock.frame, cancelFrame: clock.cancelFrame })
          scene.set('result', sprite('loaf-proper', { ...OVEN_MOUTH }))
          const motionCake = cake && band === 'flat' ? 'rise-less-crack' : null
          const done = onToLedge(
            { motion: createMotion(clock, reduced), scene, sounds },
            { band, motion: motionCake, cake },
          )
          await vi.advanceTimersByTimeAsync(5000)
          await done
          const where = `${band} ${cake ? 'cake' : 'loaf'} ${reduced ? 'reduced' : ''}`
          expect(
            played.filter((n) => n !== 'latch'),
            where,
          ).toEqual([...bandSounds(band, cake)])
          scene.stop()
        }
      }
    }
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

  it('BK-91: unreadable or unknown-version text is kept under the backup key before a fresh save', () => {
    localStorage.clear()
    expect(STALL_BACKUP_STORAGE_KEY).toBe('mg-stall-w04-bakery-backup')
    const writes: string[] = []
    const storage = new Proxy(localStorage, {
      get: (target, key) =>
        key === 'setItem'
          ? (k: string, v: string) => {
              writes.push(k)
              target.setItem(k, v)
            }
          : (Reflect.get(target, key) as unknown as (...a: unknown[]) => unknown).bind(target),
    })
    const store = createStore(storage)
    // A newer build's state (an unknown version): the game starts fresh ...
    const newer = JSON.stringify({ v: 99, level: 5, stars: 3 })
    localStorage.setItem(STALL_STORAGE_KEY, newer)
    expect(store.loadState()).toEqual(freshState())
    // ... and the text is kept before the fresh state is written over it.
    store.saveState(freshState())
    expect(localStorage.getItem(STALL_BACKUP_STORAGE_KEY)).toBe(newer)
    expect(store.loadState()).toEqual(freshState())
    // A readable state is never backed up; saving over it leaves the backup as it was.
    writes.length = 0
    store.saveState({ ...freshState(), level: 2 })
    expect(writes).toEqual([STALL_STORAGE_KEY])
    expect(localStorage.getItem(STALL_BACKUP_STORAGE_KEY)).toBe(newer)
    // The same unreadable text again: the backup is not rewritten needlessly.
    localStorage.setItem(STALL_STORAGE_KEY, newer)
    writes.length = 0
    store.saveState(freshState())
    expect(writes).toEqual([STALL_STORAGE_KEY])
    // Newer unreadable text replaces the backup.
    localStorage.setItem(STALL_STORAGE_KEY, '{not json')
    store.saveState(freshState())
    expect(localStorage.getItem(STALL_BACKUP_STORAGE_KEY)).toBe('{not json')
    expect(Object.keys(localStorage).every((k) => k.startsWith('mg-'))).toBe(true)
    localStorage.clear()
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

  it('shows the star meter, and the level only in the line confirming a control just used', () => {
    localStorage.setItem(STALL_STORAGE_KEY, serializeState({ ...freshState(), stars: 1, level: 3 }))
    const b = bakeryBuilder({ store: createStore(localStorage), now })
    const status = (): string =>
      b.querySelector('[data-testid="builder-status"]')?.textContent ?? ''
    expect(b.querySelector('[data-testid="builder-stars"]')?.textContent).toBe('★☆☆')
    expect(status()).toBe('')
    expect(b.textContent).not.toMatch(/level 3|challenge level/i)
    b.querySelector<HTMLElement>('[data-testid="builder-level-2"]')?.click()
    expect(status()).toMatch(/level 2/)
    // A fresh screen does not show it again.
    const again = bakeryBuilder({ store: createStore(localStorage), now })
    expect(again.querySelector('[data-testid="builder-status"]')?.textContent).toBe('')
  })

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

describe('BK-45, BK-112: the oven and the rack', () => {
  const quietSounds: Sounds = {
    unlock: () => undefined,
    setOn: () => undefined,
    play: () => undefined,
    leaveBell: () => undefined,
    stop: () => undefined,
  }
  const stage = (reduced: boolean): { scene: Scene; b: Parameters<typeof clearLedge>[0] } => {
    const scene = createScene({ frame: clock.frame, cancelFrame: clock.cancelFrame })
    return { scene, b: { motion: createMotion(clock, reduced), scene, sounds: quietSounds } }
  }

  it('BK-112: the dough grows, spreads or stays in the oven mouth, then the result sprite', async () => {
    const grows: Band[] = ['proper', 'tight']
    const spreads: Band[] = ['flat', 'pancake']
    for (const [band, [sx, sy]] of Object.entries(TIME_LAPSE) as [Band, [number, number]][]) {
      if (grows.includes(band)) expect(sy, band).toBeGreaterThan(1)
      else if (spreads.includes(band)) {
        expect(sx, band).toBeGreaterThan(1)
        expect(sy, band).toBeLessThan(1)
      } else expect(Math.max(sx, sy), band).toBeLessThanOrEqual(1)
    }
    for (const band of Object.keys(TIME_LAPSE) as Band[]) {
      const { scene, b } = stage(false)
      const dough = sprite('dough', { ...LEDGE })
      scene.set('dough', dough)
      scene.set('peel', sprite('peel', { ...LEDGE }))
      let atResult: [number, number] | null = null
      const set = scene.set.bind(scene)
      scene.set = (id, sp) => {
        if (id === 'result' && sp) atResult = [dough.sx, dough.sy]
        set(id, sp)
      }
      const done = bakeInOven(b, { band, sprite: 'loaf-proper' })
      await vi.advanceTimersByTimeAsync(5000)
      await done
      expect(atResult, band).toEqual(TIME_LAPSE[band]) // the time-lapse finished first
      const r = scene.get('result')
      expect(r?.art).toBe('loaf-proper')
      expect([r?.x, r?.y]).toEqual([OVEN_MOUTH.x, OVEN_MOUTH.y])
      expect(scene.get('dough')).toBeUndefined()
      expect(scene.get('peel')).toBeUndefined()
      scene.stop()
    }
  })

  it('BK-45: proper loaves go on the rack in view; it holds 3 and the oldest goes', async () => {
    const { scene, b } = stage(true)
    const arts = ['loaf-proper', 'loaf-flat', 'loaf-tight', 'loaf-brick'] as const
    let count = 0
    for (const art of arts) {
      scene.set('result', sprite(art, LEDGE))
      const p = clearLedge(b, true, count)
      await vi.advanceTimersByTimeAsync(1000)
      count = await p
    }
    expect(count).toBe(3)
    // The first loaf went; the other three moved along, oldest first.
    expect([0, 1, 2].map((i) => scene.get(`rack-${String(i)}` as 'rack-0')?.art)).toEqual([
      'loaf-flat',
      'loaf-tight',
      'loaf-brick',
    ])
    expect([0, 1, 2].map((i) => scene.get(`rack-${String(i)}` as 'rack-0')?.x)).toEqual(
      RACK_PLACES.map((r) => r.x),
    )
    // Out of view (or not proper), the loaf just clears and the rack stays as it is.
    scene.set('result', sprite('loaf-pancake', LEDGE))
    const p = clearLedge(b, false, count)
    await vi.advanceTimersByTimeAsync(1000)
    expect(await p).toBe(3)
    expect(scene.get('result')).toBeUndefined()
    expect(scene.get('rack-2')?.art).toBe('loaf-brick')
    scene.stop()
  })
})
