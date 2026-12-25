// The saved game (specs/game-flow.md §4): one on the device, under `mg-game` (specs/platform/web/README.md "Hosting and
// origin"). Each stall's state is text of its own, which only that stall reads.

export const SAVE_KEY = 'mg-game'
export const BACKUP_KEY = 'mg-game-backup'
/** Build v1 of the Bakery kept its state here, before there was a game round it (GF-13). Read once, never written. */
export const V1_BAKERY_KEY = 'mg-stall-w04-bakery'

const VERSION = 1

/** Where AST-3R stands and faces in the town. */
export interface Stand {
  readonly x: number
  readonly z: number
  readonly dir: number
}
export type Where =
  | { readonly place: 'stars' }
  | { readonly place: 'valley'; readonly spot: 'spaceport' | 'hearthbake' }
  | { readonly place: 'town'; readonly stall: string | null }

export interface Save {
  readonly where: Where
  /** Null is the square, where a new game starts (GF-04). */
  readonly stand: Stand | null
  /** Each stall's own state, by stall id. */
  readonly stalls: Readonly<Record<string, string>>
  /** Stall state no stall could read, kept beside the new one (BK-91). */
  readonly aside: Readonly<Record<string, string>>
}

/** GF-04: a new game is in Hearthbake's square. */
export function newSave(stalls: Save['stalls'] = {}): Save {
  return { where: { place: 'town', stall: null }, stand: null, stalls, aside: {} }
}

/** GF-06: Explore starts at the star chart, as a new player. */
export function exploreSave(): Save {
  return { where: { place: 'stars' }, stand: null, stalls: {}, aside: {} }
}

export function writeSave(save: Save): string {
  return JSON.stringify({ v: VERSION, ...save })
}

type Obj = Record<string, unknown>
function obj(x: unknown): Obj {
  if (typeof x !== 'object' || x === null || Array.isArray(x)) throw new Error('not an object')
  return x as Obj
}

function texts(x: unknown): Record<string, string> {
  const out: Record<string, string> = {}
  for (const [k, v] of Object.entries(obj(x))) {
    if (typeof v !== 'string') throw new Error('not a stall state')
    out[k] = v
  }
  return out
}

function where(x: unknown): Where {
  const o = obj(x)
  switch (o['place']) {
    case 'stars':
      return { place: 'stars' }
    case 'valley': {
      const spot = o['spot']
      if (spot !== 'spaceport' && spot !== 'hearthbake') throw new Error('no such spot')
      return { place: 'valley', spot }
    }
    case 'town': {
      const stall = o['stall']
      if (stall !== null && typeof stall !== 'string') throw new Error('no such stall')
      return { place: 'town', stall }
    }
    default:
      throw new Error('no such place')
  }
}

function stand(x: unknown): Stand | null {
  if (x === null) return null
  const { x: a, z, dir } = obj(x)
  if (![a, z, dir].every((n) => typeof n === 'number' && Number.isFinite(n)))
    throw new Error('not a place to stand')
  return { x: a as number, z: z as number, dir: dir as number }
}

/** Null where the text is not a saved game this build can read. */
export function readSave(text: string): Save | null {
  try {
    const o = obj(JSON.parse(text))
    if (o['v'] !== VERSION) return null
    return {
      where: where(o['where']),
      stand: stand(o['stand']),
      stalls: texts(o['stalls']),
      aside: texts(o['aside']),
    }
  } catch {
    return null
  }
}

export interface SaveStore {
  /** The saved game as it is on the device now, or null. One that can't be read is kept aside first (GF-12). */
  load(): Save | null
  save(save: Save): void
}

/**
 * The device's saved game. Made once as the app starts, whatever it opens on, so that play from before the start menu
 * becomes a saved game before anything else can make one (GF-13).
 */
export function createSaveStore(storage: Storage | null): SaveStore {
  // Where storage is refused, the game holds until it is closed.
  const memory = new Map<string, string>()
  const get = (key: string): string | null => {
    try {
      return storage ? storage.getItem(key) : (memory.get(key) ?? null)
    } catch {
      return memory.get(key) ?? null
    }
  }
  const set = (key: string, text: string): void => {
    memory.set(key, text)
    try {
      storage?.setItem(key, text)
    } catch {
      // full or refused
    }
  }
  const store: SaveStore = {
    load() {
      const text = get(SAVE_KEY)
      if (text === null) return null
      const save = readSave(text)
      if (!save && get(BACKUP_KEY) !== text) set(BACKUP_KEY, text)
      return save
    },
    save(save) {
      const text = writeSave(save)
      if (get(SAVE_KEY) !== text) set(SAVE_KEY, text)
    },
  }
  if (get(SAVE_KEY) === null && get(BACKUP_KEY) === null) {
    const bakery = get(V1_BAKERY_KEY)
    if (bakery !== null) store.save(newSave({ bakery }))
  }
  return store
}

/** One time playing: the saved game itself, or a look round that is never written down (GF-06). */
export interface Session {
  readonly kind: 'game' | 'explore'
  readonly save: Save
  update(change: Partial<Save>): void
  /** What a stall reads and writes. */
  stall(id: string): {
    read(): string | null
    write(text: string): void
    setAside(text: string): void
  }
}

export function createSession(kind: Session['kind'], from: Save, store: SaveStore): Session {
  let save = from
  const session: Session = {
    kind,
    get save() {
      return save
    },
    update(change) {
      save = { ...save, ...change }
      if (kind === 'game') store.save(save)
    },
    stall: (id) => ({
      read: () => save.stalls[id] ?? null,
      write(text) {
        if (save.stalls[id] !== text) session.update({ stalls: { ...save.stalls, [id]: text } })
      },
      setAside(text) {
        session.update({ aside: { ...save.aside, [id]: text } })
      },
    }),
  }
  return session
}

/**
 * H-24, H-25: the harness plays a stall on the saved game's own state, and makes a saved game in the stall's town where
 * there is none. It never moves the place the saved game says the player is.
 */
export function harnessSession(store: SaveStore): Session {
  return createSession('game', store.load() ?? newSave(), store)
}
