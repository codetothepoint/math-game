// The sound settings (specs/towns-and-stalls.md TS-40): one for the whole game, kept on the device apart from the saved
// game, under `mg-sound` (specs/platform/web/README.md "Hosting and origin").
import { APP } from '../app.ts'
import type { TuneId } from './clips.ts'

export const SOUND_KEY = `${APP.storagePrefix}sound`

export interface Group {
  readonly on: boolean
  /** 0 to 1. */
  readonly level: number
}
export interface SoundSettings {
  readonly music: Group & { readonly tune: TuneId }
  readonly effects: Group
}

const TUNE_IDS: readonly TuneId[] = ['bake', 'boats', 'clouds', 'island', 'stars']

export const DEFAULTS: SoundSettings = Object.freeze({
  music: Object.freeze({ on: true, level: 0.6, tune: 'bake' }),
  effects: Object.freeze({ on: true, level: 0.8 }),
})

export function writeSettings(s: SoundSettings): string {
  return JSON.stringify({ v: 1, ...s })
}

function group(x: unknown, fallback: Group): Group {
  const o = (typeof x === 'object' && x !== null ? x : {}) as Record<string, unknown>
  const { on, level } = o
  return {
    on: typeof on === 'boolean' ? on : fallback.on,
    level:
      typeof level === 'number' && Number.isFinite(level)
        ? Math.min(1, Math.max(0, level))
        : fallback.level,
  }
}

/** Anything unreadable falls back to the default, piece by piece. */
export function readSettings(text: string | null): SoundSettings {
  // Build v1 of the Bakery kept a plain on or off for every sound (BK-91).
  if (text === 'off')
    return {
      music: { ...DEFAULTS.music, on: false },
      effects: { ...DEFAULTS.effects, on: false },
    }
  let o: Record<string, unknown> = {}
  try {
    const x: unknown = JSON.parse(text ?? '')
    if (typeof x === 'object' && x !== null) o = x as Record<string, unknown>
  } catch {
    return DEFAULTS
  }
  const tune = (o['music'] as { tune?: unknown } | undefined)?.tune
  return {
    music: {
      ...group(o['music'], DEFAULTS.music),
      tune: TUNE_IDS.find((t) => t === tune) ?? DEFAULTS.music.tune,
    },
    effects: group(o['effects'], DEFAULTS.effects),
  }
}
