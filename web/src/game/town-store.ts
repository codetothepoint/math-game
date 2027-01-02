// What the town games keep (specs/town-games.md TG-30, TG-31): on the device under `mg-towns`, apart from the saved game, so a new
// game doesn't clear it. Explore has a store of its own that is never written down. Each game's state is text only it reads.
import { APP } from '../app.ts'

export const TOWNS_KEY = `${APP.storagePrefix}towns`
export const TOWNS_BACKUP_KEY = `${APP.storagePrefix}towns-backup`
const VERSION = 1

type Towns = Record<string, Record<string, string>>
/** What one town game reads and writes. */
export interface GameState {
  read(): string | null
  write(text: string): void
  /** Text this build can't read is kept beside the new one. */
  setAside(text: string): void
}
export interface TownStore {
  game(town: string, id: string): GameState
}

const isObject = (x: unknown): x is Record<string, unknown> =>
  typeof x === 'object' && x !== null && !Array.isArray(x)

function readTowns(text: string): { games: Towns; aside: Towns } | null {
  const towns = (x: unknown): Towns | null =>
    isObject(x) &&
    Object.values(x).every(
      (t) => isObject(t) && Object.values(t).every((state) => typeof state === 'string'),
    )
      ? (x as Towns)
      : null
  try {
    const o: unknown = JSON.parse(text)
    if (!isObject(o) || o['v'] !== VERSION) return null
    const games = towns(o['games'])
    const aside = towns(o['aside'])
    return games && aside && { games, aside }
  } catch {
    return null
  }
}

/** With no storage (Explore, or a device that refuses it) the games hold only as long as the store does. */
export function createTownStore(storage: Storage | null): TownStore {
  const memory = new Map<string, string>()
  const refused = new Set<string>() // what the device wouldn't write: memory has the newer text
  const get = (key: string): string | null => {
    if (!storage || refused.has(key)) return memory.get(key) ?? null
    try {
      return storage.getItem(key)
    } catch {
      return memory.get(key) ?? null
    }
  }
  const set = (key: string, text: string): void => {
    memory.set(key, text)
    try {
      storage?.setItem(key, text)
      refused.delete(key)
    } catch {
      refused.add(key) // full, or not allowed
    }
  }
  /** As it is on the device now: another tab may have written since. */
  function load(): { games: Towns; aside: Towns } {
    const text = get(TOWNS_KEY)
    const all = text === null ? null : readTowns(text)
    if (text !== null && !all && get(TOWNS_BACKUP_KEY) !== text) set(TOWNS_BACKUP_KEY, text)
    return all ?? { games: {}, aside: {} }
  }
  function put(kind: 'games' | 'aside', town: string, id: string, state: string): void {
    const all = load()
    if (all[kind][town]?.[id] === state) return
    const next = { ...all, [kind]: { ...all[kind], [town]: { ...all[kind][town], [id]: state } } }
    set(TOWNS_KEY, JSON.stringify({ v: VERSION, ...next }))
  }
  return {
    game: (town, id) => ({
      read: () => load().games[town]?.[id] ?? null,
      write: (state) => {
        put('games', town, id, state)
      },
      setAside: (state) => {
        put('aside', town, id, state)
      },
    }),
  }
}
