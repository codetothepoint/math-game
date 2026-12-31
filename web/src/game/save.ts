// The saved game (specs/game-flow.md §4): one on the device, under `mg-game` (specs/platform/web/README.md "Hosting and
// origin"). Each stall's state is text of its own, which only that stall reads.

import { FIRST_TOWN, FIRST_WORLD, isBuiltTown, WORLD_OF, type TownId } from '../places/town.ts'
import { isBuiltWorld } from './worlds.ts'

export const SAVE_KEY = 'mg-game'
export const BACKUP_KEY = 'mg-game-backup'
/** Build v1 of the Bakery kept its state here, before there was a game round it (GF-13). Read once, never written. */
export const V1_BAKERY_KEY = 'mg-stall-w04-bakery'

const VERSION = 1

/** Where AST-3R stands and faces in a town. */
export interface Stand {
  readonly x: number
  readonly z: number
  readonly dir: number
}
export type Where =
  | { readonly place: 'stars' }
  /** A world's map. The world is said only where it isn't the first one. */
  | { readonly place: 'valley'; readonly spot: 'spaceport' | TownId; readonly world?: number }
  | { readonly place: 'town'; readonly town: TownId; readonly stall: string | null }

export interface Save {
  readonly where: Where
  /** Where AST-3R last stood in each town. A town that isn't here hasn't been visited. */
  readonly stands: Readonly<Partial<Record<TownId, Stand>>>
  /** Each stall's own state, by stall id. */
  readonly stalls: Readonly<Record<string, string>>
  /** Stall state no stall could read, kept beside the new one (BK-91). */
  readonly aside: Readonly<Record<string, string>>
  /** What is in the notepad and the calculator, as text that only they read, for the stall that the player is in (TS-59). */
  readonly tools?: { readonly stall: string; readonly text: string }
}

/** TS-59: they are cleared as the player leaves the stall, and only then. */
function inPlace({ tools, ...save }: Save): Save {
  const { where: at } = save
  return tools && at.place === 'town' && at.stall === tools.stall ? { ...save, tools } : save
}

/** A world's map, and the spot on it. */
export function onMap(world: number, spot: 'spaceport' | TownId): Where {
  return { place: 'valley', spot, ...(world === FIRST_WORLD ? {} : { world }) }
}
/** The world a saved game is in. */
export function worldOf(where: Where): number {
  if (where.place === 'town') return WORLD_OF[where.town]
  return (where.place === 'valley' && where.world) || FIRST_WORLD
}

/** GF-04, GF-06: a new game, and a look round in Explore, are at the star chart, and the player goes on from there. */
export function newSave(): Save {
  return { where: { place: 'stars' }, stands: {}, stalls: {}, aside: {} }
}

/** One that begins with a stall already played is in the square of its town (GF-13, H-24). */
export function saveIn(town: TownId, stalls: Save['stalls'] = {}): Save {
  return { where: { place: 'town', town, stall: null }, stands: {}, stalls, aside: {} }
}

/**
 * There was one town when version 1 began, so its place in the text stays as it was: `stand` is where AST-3R stands in it, and
 * a `where` without a town is there. The other towns are beside that, where a build from before them doesn't look: it finds
 * every stall's state, and the player in Octus Valley.
 *
 * There was one world, too, so a town says which it is in, and a map does where it isn't the first. There the spot stands in `stop`, so that a build from before it, which would give up
 * on a spot it doesn't know, finds the player at the first world's spaceport.
 */
export function writeSave({ stands, where: at, ...save }: Save): string {
  const { [FIRST_TOWN]: stand = null, ...others } = stands,
    world = worldOf(at),
    where =
      at.place === 'town'
        ? { ...at, world }
        : at.place === 'valley' && world !== FIRST_WORLD
          ? { ...at, spot: 'spaceport', stop: at.spot }
          : at
  return JSON.stringify({ v: VERSION, where, ...save, stand, stands: others })
}

/**
 * GF-14: the stalls that were taken out of the game, each with where whoever was in it comes out now: at the door of the stall that
 * has its place. What it kept is dropped.
 */
const GONE: Readonly<Record<string, Stand>> = {
  // in Halflife Hollow, where the Glass Studio stands
  'vine-wall': { x: 11.84, z: -0.98, dir: -0.68 },
}
function without({ tools, ...save }: Save): Save {
  const { where: at } = save,
    stall = at.place === 'town' ? at.stall : null,
    kept = (all: Readonly<Record<string, string>>): Record<string, string> =>
      Object.fromEntries(Object.entries(all).filter(([id]) => !Object.hasOwn(GONE, id))),
    out = stall !== null && Object.hasOwn(GONE, stall) ? GONE[stall] : undefined
  return {
    ...save,
    stalls: kept(save.stalls),
    aside: kept(save.aside),
    ...(at.place === 'town' && out
      ? { where: { ...at, stall: null }, stands: { ...save.stands, [at.town]: out } }
      : tools && { tools }),
  }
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
      const { world = FIRST_WORLD } = o,
        spot = o['stop'] ?? o['spot']
      if (typeof spot !== 'string') throw new Error('no such spot')
      // a world or a town of a later build, which this one hasn't got
      if (typeof world !== 'number' || !isBuiltWorld(world)) return onMap(FIRST_WORLD, 'spaceport')
      return onMap(world, isBuiltTown(spot) && WORLD_OF[spot] === world ? spot : 'spaceport')
    }
    case 'town': {
      const { stall, town = FIRST_TOWN } = o
      if (typeof town !== 'string') throw new Error('no such town')
      if (stall !== null && typeof stall !== 'string') throw new Error('no such stall')
      // a town of a later build, which this one hasn't got: its world's spaceport, or the first town
      if (!isBuiltTown(town)) {
        const world = o['world']
        return typeof world === 'number' && isBuiltWorld(world)
          ? onMap(world, 'spaceport')
          : { place: 'town', town: FIRST_TOWN, stall: null }
      }
      return { place: 'town', town, stall }
    }
    default:
      throw new Error('no such place')
  }
}

function stand(x: unknown): Stand {
  const { x: a, z, dir } = obj(x)
  if (![a, z, dir].every((n) => typeof n === 'number' && Number.isFinite(n)))
    throw new Error('not a place to stand')
  return { x: a as number, z: z as number, dir: dir as number }
}

/** The first town's own field, and the others' (writeSave). */
function stands(first: unknown, others: unknown): Save['stands'] {
  const out: Partial<Record<TownId, Stand>> = {}
  if (first !== null) out[FIRST_TOWN] = stand(first)
  for (const [town, at] of Object.entries(obj(others ?? {})))
    if (isBuiltTown(town)) out[town] = stand(at)
  return out
}

/** They are worth less than the game they are in: what can't be read is dropped (HS-22b). */
function tools(x: unknown): Pick<Save, 'tools'> {
  const { stall, text } = (x ?? {}) as Obj
  return typeof stall === 'string' && typeof text === 'string' ? { tools: { stall, text } } : {}
}

/** Null where the text is not a saved game this build can read. */
export function readSave(text: string): Save | null {
  try {
    const o = obj(JSON.parse(text))
    if (o['v'] !== VERSION) return null
    return inPlace(
      without({
        where: where(o['where']),
        stands: stands(o['stand'], o['stands']),
        stalls: texts(o['stalls']),
        aside: texts(o['aside']),
        ...tools(o['tools']),
      }),
    )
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
    if (bakery !== null) store.save(saveIn(FIRST_TOWN, { bakery }))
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
  /**
   * What the notepad and the calculator read and write in a stall. Where the saved game says the player is somewhere else, as it
   * may from the harness, nothing of it is kept.
   */
  tools(stall: string): {
    read(): string | null
    write(text: string | null): void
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
      save = inPlace({ ...save, ...change })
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
    tools: (stall) => ({
      read: () => (save.tools?.stall === stall ? save.tools.text : null),
      write(text) {
        const { tools: was, ...rest } = save
        if ((was?.stall === stall ? was.text : null) === text) return
        save = inPlace(text === null ? rest : { ...rest, tools: { stall, text } })
        if (kind === 'game') store.save(save)
      },
    }),
  }
  return session
}

/**
 * H-24, H-25: the harness plays a stall on the saved game's own state, and makes a saved game in the stall's town where
 * there is none. It never moves the place the saved game says the player is.
 */
export function harnessSession(store: SaveStore, town?: string): Session {
  const at = isBuiltTown(town) ? town : FIRST_TOWN
  return createSession('game', store.load() ?? saveIn(at), store)
}
