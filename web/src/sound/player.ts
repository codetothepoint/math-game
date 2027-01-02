// The game's one player of sound effects and music (specs/towns-and-stalls.md TS-38 to TS-40, TS-49;
// specs/platform/web/README.md "Sound"). A browser allows no sound before the first touch, so everything is loaded early and
// starts there. Nothing in the game ever waits for a sound: one that can't be loaded is skipped and tried again later.
import { APP } from '../app.ts'
import {
  clipsOf,
  EFFECTS_URL,
  isTown,
  MAKES_ROOM,
  STEPS,
  SYNC,
  TOWN_URL,
  TUNES,
  type Effect,
  type Tune,
  type TuneId,
} from './clips.ts'
import { readSettings, SOUND_KEY, writeSettings, type SoundSettings } from './settings.ts'

/** What the chosen tune is doing: the menu shows a tune that is still coming. */
export type MusicState = 'off' | 'loading' | 'ready' | 'playing' | 'failed'

export interface Change {
  readonly on?: boolean
  readonly level?: number
  readonly tune?: TuneId
}

export interface Sound {
  play(effect: Effect, step?: number): void
  get(): SoundSettings
  change(group: 'music' | 'effects', to: Change): void
  music(): MusicState
  /** Called when a setting or the tune's state changes. Returns how to stop. */
  watch(f: () => void): () => void
  /** The game is on the screen: load everything, and play from the first touch on. */
  begin(): void
  /** The harness's own screens are silent (H-24). */
  rest(): void
}

const RATE = 32000 // keeps a decoded tune to about 40 MB
const RETRY_MS = 8000
export const TUNE_CACHE = `${APP.storagePrefix}music`
const FULL = { effects: 1, music: 0.7 } // even at full, the music stays under the effects
/** How many of one effect may sound at once, and the least time between two starts, in seconds. */
const MOST: Partial<Record<Effect, number>> = {
  lift: 3,
  write: 4,
  dig: 3,
  pour: 3,
  jug: 4,
  stone: 6,
  bloom: 6,
  bounce: 5,
  quack: 3,
  bottle: 6,
  coin: 5,
  gulp: 4,
  peg: 4,
  pea: 3,
  peck: 4,
  creak: 3,
  boing: 4,
  tick: 3,
}
const REST: Partial<Record<Effect, number>> = { hover: 0.12, lift: 0.04, tick: 0.07, peg: 0.05 }
const DELAY: Partial<Record<Effect, number>> = { brick: 0.26 } // the brick falls that long before it lands
/** TG-43: the tune comes back this long after the last note, in seconds. */
const ROOM = 3.5

/** Picks a version at random among those not heard lately, so none plays twice in a row (TS-38). */
export function createPicker(
  random: () => number = Math.random,
): (name: string, n: number) => number {
  const recent = new Map<string, number[]>()
  return (name, n) => {
    const heard = recent.get(name) ?? []
    const free = Array.from({ length: n }, (_, i) => i).filter((i) => !heard.includes(i))
    const pick = free[Math.floor(random() * free.length)] ?? 0
    recent.set(name, [...heard, pick].slice(-Math.min(n - 1, Math.max(1, Math.ceil(n / 2)))))
    if (n < 2) recent.delete(name)
    return pick
  }
}

/** A volume that knows where it is, so a new fade starts from what is heard now. */
class Knob {
  readonly node: GainNode
  private readonly ac: AudioContext
  private from: number
  to: number
  private start = 0
  end = 0
  constructor(ac: AudioContext, value: number, into: AudioNode) {
    this.ac = ac
    this.node = ac.createGain()
    this.node.gain.value = value
    this.node.connect(into)
    this.from = this.to = value
  }
  now(): number {
    const t = this.ac.currentTime
    if (t >= this.end) return this.to
    return (
      this.from + (this.to - this.from) * Math.max(0, (t - this.start) / (this.end - this.start))
    )
  }
  glide(to: number, secs: number): void {
    const v = this.now()
    const t = this.ac.currentTime
    this.node.gain.cancelScheduledValues(t)
    this.node.gain.setValueAtTime(v, t)
    this.node.gain.linearRampToValueAtTime(to, t + secs)
    this.from = v
    this.to = to
    this.start = t
    this.end = t + secs
  }
}

interface Voice {
  readonly source: AudioBufferSourceNode
  readonly knob: Knob
}

interface Song extends Voice {
  readonly tune: Tune
  readonly at: number
  readonly since: number
}

interface Engine {
  readonly ac: AudioContext
  readonly effects: Knob
  readonly music: Knob
  /** The tune making room for notes the player makes (TG-43). */
  readonly room: Knob
}
/** One recording holding many clips, and how far this browser moves them. */
interface Sheet {
  readonly url: string
  buffer: AudioBuffer | null
  shift: number
}

const tuneOf = (id: TuneId): Tune => {
  const tune = TUNES.find((t) => t.id === id)
  if (!tune) throw new Error(`no tune ${id}`)
  return tune
}

export function createSound(win: Window & typeof globalThis = window): Sound {
  const { document } = win
  let settings = readSettings(read())
  let engine: Engine | null = null
  let active = false // the game is on the screen
  let away = false // faded out: in the background, or on a harness screen
  let suspend: ReturnType<typeof setTimeout> | undefined
  const sheets = {
    effects: { url: EFFECTS_URL, buffer: null, shift: 0 } as Sheet,
    town: { url: TOWN_URL, buffer: null, shift: 0 } as Sheet,
  }
  let roomy: ReturnType<typeof setTimeout> | undefined
  let waiting: { effect: Effect; step: number | undefined; t: number } | null = null
  let song: Song | null = null
  let held: { id: TuneId; buffer: AudioBuffer } | null = null // the one tune kept decoded
  let place: { id: TuneId; at: number } | null = null // where a tune switched off left off
  let leaving: Song[] = []
  let said: MusicState | null = null
  const failedUntil = new Map<string, number>()
  const loading = new Map<string, Promise<void>>()
  const watchers = new Set<() => void>()
  const pick = createPicker()
  const sounding = new Map<Effect, Voice[]>()
  const lastAt = new Map<Effect, number>()

  function read(): string | null {
    try {
      return win.localStorage.getItem(SOUND_KEY)
    } catch {
      return null
    }
  }

  const gain = (g: 'music' | 'effects'): number =>
    settings[g].on ? FULL[g] * settings[g].level ** 1.6 : 0
  const chosen = (): Tune => tuneOf(settings.music.tune)
  const running = (): Engine | null => (engine?.ac.state === 'running' && !away ? engine : null)

  // ── loading ──
  async function decode(data: ArrayBuffer, channels: number): Promise<AudioBuffer> {
    return new win.OfflineAudioContext(channels, 1, RATE).decodeAudioData(data)
  }

  /** Tunes are kept in a cache of their own, so each one works offline once it has been fetched (GF-32). */
  async function fetchTune(tune: Tune): Promise<Response> {
    const cache = await win.caches?.open(TUNE_CACHE).catch(() => undefined)
    const kept = await cache?.match(tune.url)
    if (kept) return kept
    const answer = await win.fetch(tune.url)
    if (!answer.ok) throw new Error(`${tune.id}: ${String(answer.status)}`)
    await cache?.put(tune.url, answer.clone()).catch(() => undefined)
    return answer
  }

  /** One attempt at a time, and a rest after a failed one. */
  function once(key: string, work: () => Promise<void>): Promise<void> {
    const now = loading.get(key)
    if (now) return now
    if (Date.now() < (failedUntil.get(key) ?? 0)) return Promise.resolve()
    const job = work()
      .then(() => {
        failedUntil.delete(key)
      })
      .catch(() => {
        failedUntil.set(key, Date.now() + RETRY_MS)
        setTimeout(() => {
          if (active) load()
        }, RETRY_MS + 100)
      })
      .finally(() => {
        loading.delete(key)
        tell()
      })
    loading.set(key, job)
    return job
  }

  function load(): void {
    for (const [name, sheet] of Object.entries(sheets)) {
      if (sheet.buffer) continue
      void once(name, async () => {
        const answer = await win.fetch(sheet.url)
        if (!answer.ok) throw new Error(String(answer.status))
        const buffer = await decode(await answer.arrayBuffer(), 1)
        const wave = buffer.getChannelData(0)
        const near = Math.min(wave.length, Math.floor(buffer.sampleRate * 0.3))
        const blip = wave.subarray(0, near).findIndex((v) => Math.abs(v) >= 0.2)
        sheet.shift = blip >= 0 ? blip / buffer.sampleRate - SYNC - 0.0023 : 0
        sheet.buffer = buffer
      })
    }
    const tune = chosen()
    if (settings.music.on && held?.id !== tune.id)
      void once(tune.id, async () => {
        const data = await (await fetchTune(tune)).arrayBuffer()
        if (chosen().id !== tune.id) return
        const buffer = await decode(data, 2)
        if (chosen().id === tune.id) held = { id: tune.id, buffer }
      }).then(() => {
        // Only what has come in is played. One that didn't is tried again later, by `once`.
        if (held?.id !== chosen().id) return
        playTune()
        fetchTheRest()
      })
  }

  let restAsked = false
  /** Once the chosen tune is in, the others are fetched for playing offline later, and old ones dropped. */
  function fetchTheRest(): void {
    if (restAsked || !held || !win.caches) return
    restAsked = true
    const idle = win.requestIdleCallback ?? ((f: () => void) => setTimeout(f, 2000))
    idle(() => {
      void (async () => {
        const cache = await win.caches.open(TUNE_CACHE)
        const mine = new Set(TUNES.map((t) => new URL(t.url, win.location.href).href))
        // The cache is shared with the game's other addresses (ADR 0006): only this one's are dropped.
        const here = new URL('assets/', new URL(import.meta.env.BASE_URL, win.location.href)).href
        for (const { url } of await cache.keys())
          if (url.startsWith(here) && !mine.has(url)) await cache.delete(url)
        const saving = (win.navigator as { connection?: { saveData?: boolean } }).connection
          ?.saveData
        if (saving) return
        for (const t of TUNES) await fetchTune(t)
      })().catch(() => {
        restAsked = false
      })
    })
  }

  // ── starting and pausing ──
  function build(): Engine {
    const ac = new win.AudioContext()
    // Straight through up to .7, then rounds off pile-ups.
    const last = ac.createWaveShaper()
    last.curve = Float32Array.from({ length: 2049 }, (_, i) => {
      const x = (i / 2048) * 2 - 1
      const m = Math.abs(x)
      return Math.sign(x) * (m < 0.7 ? m : 0.7 + 0.28 * Math.tanh((m - 0.7) / 0.28))
    })
    last.connect(ac.destination)
    ac.onstatechange = () => {
      if (ac.state === 'running') heard()
      else tell()
    }
    const music = new Knob(ac, 1, last)
    return {
      ac,
      effects: new Knob(ac, gain('effects'), last),
      music,
      room: new Knob(ac, 1, music.node),
    }
  }

  function heard(): void {
    const e = running()
    if (!e) return
    if (e.effects.to !== gain('effects')) e.effects.glide(gain('effects'), 0.05)
    if (e.music.to !== 1) e.music.glide(1, 1)
    const w = waiting
    waiting = null
    if (w && sheetOf(w.effect).buffer && performance.now() - w.t < 200) play(w.effect, w.step)
    playTune()
  }

  /** A phone allows sound only from inside a touch, and some only as the finger lifts. */
  function wake(): void {
    if (!active || document.hidden) return
    load()
    try {
      away = false
      clearTimeout(suspend)
      engine ??= build()
      if (engine.ac.state === 'running') heard()
      else void engine.ac.resume().then(heard, () => undefined)
    } catch {
      // no audio here: the game is played in silence
    }
  }

  function hush(): void {
    const e = engine
    if (!e || away) return
    away = true
    e.music.glide(0, 0.25)
    e.effects.glide(0, 0.1)
    suspend = setTimeout(() => {
      if (away) void e.ac.suspend().catch(() => undefined)
    }, 280)
    tell()
  }

  // ── music ──
  function state(): MusicState {
    const { on, tune } = settings.music
    if (!on) return 'off'
    if (song?.tune.id === tune && running()) return 'playing'
    if (held?.id === tune) return 'ready'
    return Date.now() < (failedUntil.get(tune) ?? 0) ? 'failed' : 'loading'
  }
  function tell(): void {
    const now = state()
    if (now === said) return
    said = now
    for (const f of watchers) f()
  }

  /** Brings what is heard in line with what is chosen. The old tune plays until the new one is ready, then they cross. */
  function playTune(): void {
    const e = running()
    const tune = chosen()
    if (!settings.music.on) {
      stopTune(0.2)
      for (const old of leaving) {
        old.knob.glide(0, 0.2)
        old.source.stop((engine?.ac.currentTime ?? 0) + 0.25)
      }
    } else if (song?.tune.id === tune.id) song.knob.glide(gain('music'), 0.25)
    else if (held?.id !== tune.id) load()
    else if (e) {
      stopTune(1)
      const source = e.ac.createBufferSource()
      const knob = new Knob(e.ac, 0, e.room.node)
      const at = place?.id === tune.id ? place.at : tune.pad
      place = null
      source.buffer = held.buffer
      source.loop = true
      source.loopStart = tune.pad / 2
      source.loopEnd = tune.pad / 2 + tune.length
      source.connect(knob.node)
      source.start(0, at)
      knob.glide(gain('music'), 0.6)
      song = { tune, source, knob, at, since: e.ac.currentTime }
    }
    tell()
  }

  function stopTune(fade: number): void {
    const old = song
    if (!old || !engine) return
    const { ac } = engine
    const { tune, at, since } = old
    song = null
    // Switched back on, it picks up where it left off.
    if (!settings.music.on)
      place = {
        id: tune.id,
        at: tune.pad / 2 + ((at - tune.pad / 2 + ac.currentTime - since) % tune.length),
      }
    leaving.push(old)
    old.knob.glide(0, fade)
    old.source.onended = () => {
      leaving = leaving.filter((o) => o !== old)
      old.knob.node.disconnect()
      old.source.buffer = null
    }
    old.source.stop(ac.currentTime + fade + 0.05)
  }

  // ── effects ──
  const instrument = new Map<Effect, number>()
  const sheetOf = (effect: Effect): Sheet => (isTown(effect) ? sheets.town : sheets.effects)
  /** TG-43: the tune steps back while a player makes notes, and comes back a little after the last one. */
  function makeRoom(e: Engine, part: number): void {
    if (e.room.to !== part) e.room.glide(part, 0.3)
    clearTimeout(roomy)
    roomy = setTimeout(() => {
      e.room.glide(1, 2.5)
    }, ROOM * 1000)
  }
  function play(effect: Effect, step?: number): void {
    if (!settings.effects.on || !active) return
    const e = running()
    const sheet = sheetOf(effect)
    if (!e || !sheet.buffer) {
      waiting = { effect, step, t: performance.now() }
      return
    }
    const t = e.ac.currentTime
    if (t - (lastAt.get(effect) ?? -9) < (REST[effect] ?? 0.02)) return
    lastAt.set(effect, t)
    const part = MAKES_ROOM[effect]
    if (part !== undefined) makeRoom(e, part)
    const clips = clipsOf(effect)
    const steps = STEPS[effect]
    let version: number
    if (steps) {
      const each = clips.length / steps
      const k = Math.min(steps - 1, Math.max(0, Math.trunc(step ?? 0)))
      // The jug: one instrument for a whole count, another for the next. Other notes: another version each time.
      if (effect !== 'jug' || k === 0) instrument.set(effect, pick(effect, each))
      version = k * each + (instrument.get(effect) ?? 0)
    } else version = pick(effect, clips.length)
    const clip = clips[version]
    if (!clip) return
    const on = sounding.get(effect) ?? []
    sounding.set(effect, on)
    if (on.length >= (MOST[effect] ?? 2)) {
      const oldest = on.shift()
      oldest?.knob.glide(0, 0.06)
      oldest?.source.stop(t + 0.08)
    }
    const source = e.ac.createBufferSource()
    const voice = {
      source,
      knob: new Knob(e.ac, 10 ** ((Math.random() * 2 - 1) / 20), e.effects.node),
    }
    source.buffer = sheet.buffer
    source.connect(voice.knob.node)
    source.start(t + (DELAY[effect] ?? 0), Math.max(0, clip[0] + sheet.shift), clip[1] + 0.03)
    source.onended = () => {
      const i = on.indexOf(voice)
      if (i >= 0) on.splice(i, 1)
      voice.knob.node.disconnect()
    }
    on.push(voice)
  }

  const touch = { capture: true, passive: true }
  for (const t of ['pointerdown', 'pointerup', 'touchend', 'keydown'])
    win.addEventListener(t, wake, touch)
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) hush()
    else if (engine) wake()
  })
  win.addEventListener('pagehide', hush)
  win.addEventListener('pageshow', () => {
    if (engine) wake()
  })

  return {
    play,
    get: () => settings,
    change(group, to) {
      const level = to.level === undefined ? {} : { level: Math.min(1, Math.max(0, to.level)) }
      const on = to.on === undefined ? {} : { on: to.on }
      if (group === 'effects')
        settings = { ...settings, effects: { ...settings.effects, ...on, ...level } }
      else {
        const tune = to.tune ?? settings.music.tune
        if (tune !== settings.music.tune) place = null
        // Picking a tune turns the music back on (TS-40).
        const picked = to.tune !== undefined && to.on === undefined ? { on: true } : on
        settings = { ...settings, music: { ...settings.music, ...picked, ...level, tune } }
      }
      try {
        win.localStorage.setItem(SOUND_KEY, writeSettings(settings))
      } catch {
        // storage refused: it holds until the game is closed
      }
      for (const f of watchers) f()
      if (!active) return
      if (!running()) wake()
      if (group === 'music') playTune()
      else engine?.effects.glide(gain('effects'), 0.08)
    },
    music: state,
    watch(f) {
      watchers.add(f)
      return () => watchers.delete(f)
    },
    begin() {
      if (active) return
      active = true
      load()
      if (engine) wake()
    },
    rest() {
      active = false
      hush()
    },
  }
}
