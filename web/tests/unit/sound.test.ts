// specs/towns-and-stalls.md TS-38 to TS-40, TS-49; specs/platform/web/README.md "Sound".
import { afterEach, describe, expect, it, vi } from 'vitest'
import { CLIPS, JUG_STEPS, TUNES } from '../../src/sound/clips.ts'
import { createPicker, createSound } from '../../src/sound/player.ts'
import { DEFAULTS, readSettings, writeSettings } from '../../src/sound/settings.ts'

describe('sound settings', () => {
  it('start with music and effects on', () => {
    expect(readSettings(null)).toEqual(DEFAULTS)
    expect([DEFAULTS.music.on, DEFAULTS.effects.on]).toEqual([true, true])
  })

  it('read back what was written', () => {
    const s = {
      music: { on: false, level: 0.25, tune: 'clouds' },
      effects: { on: true, level: 1 },
    } as const
    expect(readSettings(writeSettings(s))).toEqual(s)
  })

  it("BK-91: read the Bakery's old on or off as every sound on or off", () => {
    expect(readSettings('off')).toMatchObject({ music: { on: false }, effects: { on: false } })
    expect(readSettings('on')).toEqual(DEFAULTS)
  })

  it('fall back piece by piece where something is not readable', () => {
    const text = JSON.stringify({ v: 1, music: { on: false, level: 9, tune: 'x' }, effects: 4 })
    expect(readSettings(text)).toEqual({
      music: { on: false, level: 1, tune: 'bake' },
      effects: DEFAULTS.effects,
    })
  })
})

describe('the sounds', () => {
  it('there are five tunes with names of their own', () => {
    expect(new Set(TUNES.map((t) => t.name)).size).toBe(5)
  })

  it('TS-38: the actions a player repeats most have several versions', () => {
    for (const name of ['lift', 'write', 'dig', 'pour'] as const)
      expect(CLIPS[name].length, name).toBeGreaterThanOrEqual(4)
    expect(CLIPS.jug.length % JUG_STEPS).toBe(0)
  })

  it('clips follow one another without overlapping', () => {
    const all = Object.values(CLIPS)
      .flat()
      .toSorted((a, b) => a[0] - b[0])
    all.reduce((end, [start, length]) => {
      expect(start).toBeGreaterThanOrEqual(end - 1e-6)
      return start + length
    }, 0)
  })

  it('TS-38: no version is heard twice in a row, and all of them are heard', () => {
    const pick = createPicker()
    for (const n of [2, 3, 5, 8]) {
      const heard = Array.from({ length: 200 }, () => pick(`of ${String(n)}`, n))
      expect(new Set(heard).size).toBe(n)
      expect(heard.some((v, i) => i > 0 && v === heard[i - 1])).toBe(false)
    }
    expect([pick('one', 1), pick('one', 1)]).toEqual([0, 0])
  })
})

describe('a sound that does not load (GF-32)', () => {
  afterEach(() => {
    vi.useRealTimers()
  })

  it('leaves the game running in silence, and is asked for again now and then', async () => {
    vi.useFakeTimers()
    const asked: string[] = []
    const win = {
      document,
      localStorage: window.localStorage,
      addEventListener: () => undefined,
      fetch: (url: string) => {
        asked.push(url)
        return Promise.reject(new Error('offline'))
      },
    }
    const sound = createSound(win as unknown as Window & typeof globalThis)
    sound.begin()
    await vi.advanceTimersByTimeAsync(100)
    expect(asked).toHaveLength(2) // the effects and the chosen tune
    expect(sound.music()).toBe('failed')
    sound.play('press')
    await vi.advanceTimersByTimeAsync(6000)
    expect(asked).toHaveLength(2)
    await vi.advanceTimersByTimeAsync(3000)
    expect(asked).toHaveLength(4)
    sound.rest()
    await vi.advanceTimersByTimeAsync(60_000)
    expect(asked).toHaveLength(4)
  })
})
