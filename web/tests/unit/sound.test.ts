// specs/towns-and-stalls.md TS-38 to TS-40, TS-49; specs/platform/web/README.md "Sound".
import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  CLIPS,
  clipsOf,
  JUG_STEPS,
  MAKES_ROOM,
  STEPS,
  TOWN_CLIPS,
  TUNES,
} from '../../src/sound/clips.ts'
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

  it('BK-100: each sound has its number of versions, and the more often it is heard the more it has', () => {
    const least: [readonly (keyof typeof CLIPS)[], number][] = [
      [['lift', 'write', 'dig', 'pour'], 6], // for every value, and the slate's chalk
      [['back'], 4], // now and then in a round
      [['press', 'oven'], 3], // once a round
      [['proper', 'flat', 'pancake', 'tight', 'brick'], 2], // less than once a round
    ]
    let before = Infinity
    for (const [names, n] of least) {
      const counts = names.map((name) => CLIPS[name].length)
      expect(Math.min(...counts), names.join()).toBeGreaterThanOrEqual(n)
      expect(Math.max(...counts), names.join()).toBeLessThanOrEqual(before)
      before = Math.min(...counts)
    }
    expect(JUG_STEPS).toBe(10)
    expect(CLIPS.jug.length).toBe(3 * JUG_STEPS)
  })

  it('clips follow one another without overlapping', () => {
    for (const sheet of [CLIPS, TOWN_CLIPS])
      Object.values(sheet)
        .flat()
        .toSorted((a, b) => a[0] - b[0])
        .reduce((end, [start, length]) => {
          expect(start).toBeGreaterThanOrEqual(end - 1e-6)
          return start + length
        }, 0)
  })

  it('TG-40, TG-41: every town sound has several versions, and a note has them at each step of the scale', () => {
    for (const [name, clips] of Object.entries(TOWN_CLIPS)) {
      const steps = STEPS[name as keyof typeof TOWN_CLIPS] ?? 1
      expect(clips.length / steps, name).toBeGreaterThanOrEqual(2)
      expect(clips.length % steps, name).toBe(0)
    }
    expect(STEPS.stone).toBe(10)
    expect(STEPS.bottle).toBe(8)
    expect(TOWN_CLIPS.bottle.length / 8).toBeGreaterThanOrEqual(3) // or a lap of the mouse is always the same
    expect(clipsOf('stone')).toBe(TOWN_CLIPS.stone)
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

describe('notes the player makes (TG-43)', () => {
  afterEach(() => {
    vi.useRealTimers()
  })

  it('HG-104: the tune dips to about half as a stone rings, and comes back a few seconds after the last', async () => {
    vi.useFakeTimers()
    const glides: { to: number; from: number }[] = []
    let now = 0
    const node = () => {
      const gain = {
        value: 1,
        cancelScheduledValues: () => undefined,
        setValueAtTime: () => undefined,
        linearRampToValueAtTime: (to: number) => glides.push({ to, from: now }),
      }
      return { gain, connect: () => undefined, disconnect: () => undefined }
    }
    class Audio {
      state = 'running'
      destination = {}
      get currentTime(): number {
        return now
      }
      createGain = node
      createWaveShaper = () => ({ connect: () => undefined })
      createBufferSource = () => ({
        connect: () => undefined,
        start: () => undefined,
        stop: () => undefined,
      })
    }
    const listeners: (() => void)[] = []
    const win = {
      document,
      localStorage: window.localStorage,
      addEventListener: (type: string, f: () => void) =>
        type === 'pointerdown' && listeners.push(f),
      fetch: () => Promise.resolve(new Response(new ArrayBuffer(8))),
      AudioContext: Audio,
      OfflineAudioContext: class {
        decodeAudioData = () =>
          Promise.resolve({ sampleRate: 1000, getChannelData: () => new Float32Array(1000) })
      },
      navigator: {},
      location: window.location,
    }
    const sound = createSound(win as unknown as Window & typeof globalThis)
    sound.begin()
    await vi.advanceTimersByTimeAsync(50)
    for (const f of listeners) f()
    const wait = async (seconds: number): Promise<void> => {
      now += seconds
      await vi.advanceTimersByTimeAsync(seconds * 1000)
    }
    const room = (): number[] => glides.filter((g) => g.to === 0.5 || g.to === 1).map((g) => g.to)
    await wait(2)
    glides.length = 0
    sound.play('press') // an ordinary sound asks for no room
    expect(room()).toEqual([])
    expect(MAKES_ROOM.stone).toBe(0.5)
    expect(MAKES_ROOM.bottle).toBeLessThan(0.2) // an instrument to play, not a floor to cross
    sound.play('stone', 3)
    expect(room()).toEqual([0.5])
    await wait(2)
    sound.play('stone', 4)
    await wait(2)
    expect(room()).toEqual([0.5]) // still playing
    await wait(2)
    expect(room()).toEqual([0.5, 1])
    sound.rest()
  })
})

describe('a sound that does not load (GF-32)', () => {
  afterEach(() => {
    vi.useRealTimers()
  })

  it('and storage the browser refuses only means the settings last until the game closes', () => {
    const win = {
      document,
      get localStorage(): Storage {
        throw new DOMException('refused', 'SecurityError')
      },
      addEventListener: () => undefined,
    }
    const sound = createSound(win as unknown as Window & typeof globalThis)
    sound.change('music', { on: false })
    expect(sound.get().music.on).toBe(false)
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
    expect(asked).toHaveLength(3) // the effects, the town's sounds and the chosen tune
    expect(sound.music()).toBe('failed')
    sound.play('press')
    await vi.advanceTimersByTimeAsync(6000)
    expect(asked).toHaveLength(3)
    await vi.advanceTimersByTimeAsync(3000)
    expect(asked).toHaveLength(6)
    sound.rest()
    await vi.advanceTimersByTimeAsync(60_000)
    expect(asked).toHaveLength(6)
  })
})
