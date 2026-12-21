// specs/stalls/w04-bakery.md BK-81, BK-90 to BK-92: the stall's state, its backup (BK-91) and the
// sound setting on the device, under the exported mg- keys (specs/platform/web/README.md "Hosting
// and origin"). Storage that refuses (private mode, full) never stops the game: it plays on
// without saving.
import {
  deserializeSound,
  deserializeState,
  readState,
  serializeSound,
  serializeState,
  SOUND_STORAGE_KEY,
  STALL_BACKUP_STORAGE_KEY,
  STALL_STORAGE_KEY,
  type BakeryState,
} from './logic/index.ts'

/** BK-81: the device's local calendar day, "YYYY-MM-DD". */
export function localDay(date: Date): string {
  const y = String(date.getFullYear()).padStart(4, '0')
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

export interface Store {
  loadState(): BakeryState
  saveState(state: BakeryState): void
  /** BK-92: start over clears the stall's state. */
  clearState(): void
  loadSound(): boolean
  saveSound(on: boolean): void
}

export function defaultStorage(): Storage | null {
  try {
    return window.localStorage
  } catch {
    return null
  }
}

export function createStore(storage: Storage | null = defaultStorage()): Store {
  const get = (key: string): string | null => {
    try {
      return storage?.getItem(key) ?? null
    } catch {
      return null
    }
  }
  const set = (key: string, value: string): void => {
    try {
      storage?.setItem(key, value)
    } catch {
      // not saved; the game goes on
    }
  }
  return {
    loadState: () => deserializeState(get(STALL_STORAGE_KEY)),
    saveState: (state) => {
      // BK-91: unreadable or unknown-version text (a newer build's state) is kept aside before
      // a fresh state is written over it; the backup is rewritten only when that text differs.
      const before = get(STALL_STORAGE_KEY)
      if (before !== null && readState(before) === null && get(STALL_BACKUP_STORAGE_KEY) !== before)
        set(STALL_BACKUP_STORAGE_KEY, before)
      set(STALL_STORAGE_KEY, serializeState(state))
    },
    clearState: () => {
      try {
        storage?.removeItem(STALL_STORAGE_KEY)
      } catch {
        // nothing stored
      }
    },
    loadSound: () => deserializeSound(get(SOUND_STORAGE_KEY)),
    saveSound: (on) => {
      set(SOUND_STORAGE_KEY, serializeSound(on))
    },
  }
}
