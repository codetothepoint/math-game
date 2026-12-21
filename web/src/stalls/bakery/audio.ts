// specs/stalls/w04-bakery.md BK-100, BK-102 and bakery.md §10: the sound beats as small
// synthesised placeholders (oscillators and noise bursts with envelopes) until recorded sound
// exists. Sound starts only after the first tap and is skipped silently where Web Audio is
// missing (specs/platform/web/README.md "Stalls"). One AudioContext is shared by every visit,
// since browsers limit how many a page may make; each game routes through its own gain, which
// stop() disconnects.

export type SoundName =
  | 'bell' // shop door bell, two jingles (Leave)
  | 'dig' // scoop into flour
  | 'scrape' // the knife levelling it
  | 'tock' // a measure into its slot
  | 'tipBack' // a measure tipped back into the sack
  | 'whump' // into the bowl
  | 'latch' // the oven door
  | 'crackle' // a proper loaf's crust
  | 'counterBell' // and the counter bell, once
  | 'slump' // a bit flat: a soft slump (BK-100, build choice)
  | 'crack' // a bit tight: a short crack (BK-100, build choice)
  | 'pfff' // a pancake
  | 'thunk' // a brick lands
  | 'knocks' // Ada knocks on it twice
  | 'chalk' // chalk on the slate
  | 'chime' // a star arrives
  | 'chime3' // the third star: a third voice

interface Tone {
  readonly kind: 'tone'
  readonly at: number
  readonly dur: number
  readonly freq: number
  readonly to?: number
  readonly wave?: OscillatorType
  readonly gain: number
}

interface Noise {
  readonly kind: 'noise'
  readonly at: number
  readonly dur: number
  readonly filter: BiquadFilterType
  readonly freq: number
  readonly to?: number
  readonly q?: number
  readonly gain: number
}

type Part = Tone | Noise

const tone = (
  at: number,
  dur: number,
  freq: number,
  gain: number,
  extra: Partial<Tone> = {},
): Tone => ({
  kind: 'tone',
  at,
  dur,
  freq,
  gain,
  ...extra,
})
const noise = (
  at: number,
  dur: number,
  filter: BiquadFilterType,
  freq: number,
  gain: number,
  extra: Partial<Noise> = {},
): Noise => ({ kind: 'noise', at, dur, filter, freq, gain, ...extra })

function crackles(): Part[] {
  const out: Part[] = []
  for (let i = 0; i < 9; i++)
    out.push(noise(i * 0.06 + (i % 3) * 0.013, 0.025, 'highpass', 2500, 0.25))
  return out
}

/** Each sound as a list of parts, seconds from its start. */
export const RECIPES: Readonly<Record<SoundName, readonly Part[]>> = {
  bell: [
    tone(0, 0.5, 2093, 0.18),
    tone(0, 0.5, 3136, 0.08),
    tone(0.16, 0.6, 2093, 0.15),
    tone(0.16, 0.6, 3136, 0.07),
  ],
  dig: [noise(0, 0.12, 'lowpass', 900, 0.35)],
  scrape: [noise(0, 0.14, 'bandpass', 2400, 0.18, { to: 3600, q: 3 })],
  tock: [tone(0, 0.08, 880, 0.3, { wave: 'triangle', to: 620 })],
  tipBack: [noise(0, 0.18, 'lowpass', 700, 0.3, { to: 300 })],
  whump: [tone(0, 0.25, 110, 0.45, { to: 55 }), noise(0, 0.2, 'lowpass', 500, 0.3)],
  latch: [
    noise(0, 0.03, 'highpass', 3000, 0.3),
    tone(0.02, 0.12, 420, 0.15, { wave: 'square', to: 300 }),
  ],
  crackle: crackles(),
  counterBell: [tone(0, 0.9, 2637, 0.14), tone(0, 0.9, 3951, 0.05)],
  slump: [
    tone(0, 0.32, 150, 0.22, { to: 75 }),
    noise(0.02, 0.3, 'lowpass', 420, 0.18, { to: 140 }),
  ],
  crack: [
    noise(0, 0.035, 'highpass', 2200, 0.38),
    noise(0.045, 0.03, 'bandpass', 3200, 0.3, { q: 4 }),
    tone(0, 0.05, 1100, 0.08, { wave: 'square', to: 520 }),
  ],
  pfff: [noise(0, 0.45, 'lowpass', 1400, 0.3, { to: 200 })],
  thunk: [tone(0, 0.22, 90, 0.55, { to: 45 }), noise(0, 0.08, 'lowpass', 400, 0.4)],
  knocks: [
    tone(0.3, 0.07, 240, 0.4, { wave: 'triangle', to: 160 }),
    tone(0.48, 0.07, 240, 0.4, { wave: 'triangle', to: 160 }),
  ],
  chalk: [
    noise(0, 0.28, 'bandpass', 3800, 0.16, { q: 6 }),
    tone(0.2, 0.06, 2600, 0.05, { to: 3000 }),
  ],
  chime: [tone(0, 0.7, 1319, 0.14), tone(0.04, 0.7, 1976, 0.08)],
  chime3: [tone(0, 0.9, 1319, 0.14), tone(0.04, 0.9, 1976, 0.08), tone(0.08, 1.1, 2637, 0.07)],
}

/** The sounds' total length in seconds (for tests and pacing). */
export function soundLength(name: SoundName): number {
  return Math.max(...RECIPES[name].map((p) => p.at + p.dur))
}

export type ContextFactory = () => AudioContext | null

let shared: AudioContext | null = null

/** The page's one AudioContext, made on first use; null where Web Audio is missing. */
export const sharedContext: ContextFactory = () => {
  if (shared) return shared
  const w = globalThis as unknown as {
    AudioContext?: typeof AudioContext
    webkitAudioContext?: typeof AudioContext
  }
  const Ctor = w.AudioContext ?? w.webkitAudioContext
  if (!Ctor) return null
  try {
    shared = new Ctor()
  } catch {
    return null
  }
  return shared
}

export interface Sounds {
  /** After the first tap: make (or resume) the context. */
  unlock(): void
  setOn(on: boolean): void
  play(name: SoundName): void
  /** BK-79: the shop bell on Leave, which keeps ringing after the game stops. */
  leaveBell(): void
  stop(): void
}

const noiseBuffers = new WeakMap<BaseAudioContext, AudioBuffer>()

function noiseBuffer(ctx: BaseAudioContext): AudioBuffer {
  const known = noiseBuffers.get(ctx)
  if (known) return known
  const buf = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * 0.5), ctx.sampleRate)
  const data = buf.getChannelData(0)
  let seed = 12345
  for (let i = 0; i < data.length; i++) {
    seed = (seed * 1103515245 + 12345) >>> 0
    data[i] = (seed / 4294967296) * 2 - 1
  }
  noiseBuffers.set(ctx, buf)
  return buf
}

function schedule(ctx: AudioContext, out: AudioNode, parts: readonly Part[]): void {
  const t0 = ctx.currentTime + 0.01
  for (const p of parts) {
    const start = t0 + p.at
    const end = start + p.dur
    const env = ctx.createGain()
    env.gain.setValueAtTime(0.0001, start)
    env.gain.exponentialRampToValueAtTime(p.gain, start + Math.min(0.008, p.dur / 4))
    env.gain.exponentialRampToValueAtTime(0.0001, end)
    env.connect(out)
    if (p.kind === 'tone') {
      const osc = ctx.createOscillator()
      osc.type = p.wave ?? 'sine'
      osc.frequency.setValueAtTime(p.freq, start)
      if (p.to !== undefined) osc.frequency.exponentialRampToValueAtTime(p.to, end)
      osc.connect(env)
      osc.start(start)
      osc.stop(end + 0.02)
    } else {
      const src = ctx.createBufferSource()
      src.buffer = noiseBuffer(ctx)
      const filter = ctx.createBiquadFilter()
      filter.type = p.filter
      filter.frequency.setValueAtTime(p.freq, start)
      if (p.to !== undefined) filter.frequency.exponentialRampToValueAtTime(p.to, end)
      if (p.q !== undefined) filter.Q.setValueAtTime(p.q, start)
      src.connect(filter)
      filter.connect(env)
      src.start(start, Math.random() * 0.2)
      src.stop(end + 0.02)
    }
  }
}

export function createSounds(makeContext: ContextFactory = sharedContext): Sounds {
  let on = true
  let unlocked = false
  let stopped = false
  let master: GainNode | null = null

  const ready = (): AudioContext | null => {
    if (!unlocked || stopped || !on) return null
    try {
      const ctx = makeContext()
      if (!ctx) return null
      if (ctx.state === 'suspended') void ctx.resume().catch(() => undefined)
      return ctx
    } catch {
      return null
    }
  }

  return {
    unlock() {
      unlocked = true
      ready()
    },
    setOn(value) {
      on = value
    },
    play(name) {
      const ctx = ready()
      if (!ctx) return
      try {
        if (!master) {
          master = ctx.createGain()
          master.gain.value = 0.8
          master.connect(ctx.destination)
        }
        schedule(ctx, master, RECIPES[name])
      } catch {
        // a sound that cannot play is skipped silently (BK-101: never blocks a tap)
      }
    },
    leaveBell() {
      const ctx = ready()
      if (!ctx) return
      try {
        schedule(ctx, ctx.destination, RECIPES.bell)
      } catch {
        // skipped silently
      }
    },
    stop() {
      stopped = true
      try {
        master?.disconnect()
      } catch {
        // already gone
      }
      master = null
    },
  }
}
