// specs/game-flow.md §4 (GF-08 to GF-14), GF-04 to GF-06; specs/harness.md H-24, H-25.
import { beforeEach, describe, expect, it } from 'vitest'
import OLD from '../vine-wall-save.json'
import {
  BACKUP_KEY,
  createSaveStore,
  createSession,
  harnessSession,
  newSave,
  saveIn,
  readSave,
  SAVE_KEY,
  V1_BAKERY_KEY,
  writeSave,
  type Save,
} from '../../src/game/save.ts'

const SAVE: Save = {
  where: { place: 'town', town: 'hearthbake', stall: 'bakery' },
  stands: { hearthbake: { x: 1.5, z: -2, dir: 0.25 }, 'port-ledger': { x: 6, z: 3, dir: -1.5 } },
  stalls: { bakery: 'its own words' },
  progress: { grade: 4, well: [], opened: ['world-4', 'hearthbake'], been: [], news: [] },
  aside: {},
}
/** What a game that says no grade gets. */
const before = (grade: number, well: string[] = []) => ({
  grade,
  well,
  opened: [
    ...['world-4', 'world-9', 'hearthbake', 'port-ledger', 'cogsworth', 'fairgrounds'],
    ...['compass-point', 'growth'],
  ],
  been: [],
  news: [],
})
const at = (key: string): string | null => localStorage.getItem(key)

beforeEach(() => {
  localStorage.clear()
})

describe('the saved game', () => {
  it('GF-09: reads back what was written, for each kind of place', () => {
    const places: Save['where'][] = [
      { place: 'stars' },
      { place: 'stars', world: 9 },
      { place: 'valley', spot: 'spaceport' },
      { place: 'valley', spot: 'hearthbake' },
      { place: 'valley', spot: 'port-ledger' },
      { place: 'valley', spot: 'spaceport', world: 9 },
      { place: 'valley', spot: 'growth', world: 9 },
      { place: 'town', town: 'growth', stall: 'culture-room' },
      { place: 'town', town: 'hearthbake', stall: null },
      { place: 'town', town: 'hearthbake', stall: 'bakery' },
      { place: 'town', town: 'port-ledger', stall: 'warehouse-floor' },
    ]
    for (const where of places) {
      const save = { ...SAVE, where }
      expect(readSave(writeSave(save))).toEqual(save)
    }
    expect(JSON.parse(writeSave(SAVE))).toMatchObject({ v: 1 })
    for (const stands of [{}, { 'port-ledger': { x: 1, z: 2, dir: 3 } }])
      expect(readSave(writeSave({ ...SAVE, stands }))).toEqual({ ...SAVE, stands })
  })

  it('GF-09: a game saved when there was one town is in Octus Valley, with nothing lost', () => {
    const old = (where: object, stand: object | null) =>
      readSave(JSON.stringify({ v: 1, where, stand, stalls: { bakery: 'x' }, aside: { b: 'y' } }))
    const rest = { stalls: { bakery: 'x' }, aside: { b: 'y' }, progress: before(4) }
    const at = { x: 1.5, z: -2, dir: 0.25 }
    expect(old({ place: 'town', stall: 'bakery' }, at)).toEqual({
      where: { place: 'town', town: 'hearthbake', stall: 'bakery' },
      stands: { hearthbake: at },
      ...rest,
    })
    expect(old({ place: 'town', stall: null }, null)).toEqual({
      where: { place: 'town', town: 'hearthbake', stall: null },
      stands: {},
      ...rest,
    })
    for (const where of [
      { place: 'stars' },
      { place: 'valley', spot: 'spaceport' },
      { place: 'valley', spot: 'hearthbake' },
    ])
      expect(old(where, at)).toEqual({ where, stands: { hearthbake: at }, ...rest })
  })

  it('GF-09: a build from when there was one town finds all it knows where it looks for it', () => {
    const text = writeSave({
      ...SAVE,
      where: { place: 'town', town: 'port-ledger', stall: 'warehouse-floor' },
    })
    expect(JSON.parse(text)).toMatchObject({
      v: 1,
      where: { place: 'town', stall: 'warehouse-floor' },
      stand: SAVE.stands.hearthbake,
      stalls: SAVE.stalls,
      aside: SAVE.aside,
    })
    const newer = writeSave({ ...SAVE, stands: { 'port-ledger': { x: 1, z: 2, dir: 3 } } })
    expect((JSON.parse(newer) as { stand: unknown }).stand).toBeNull()
  })

  it('GF-09: a town of a later build is Octus Valley’s square, and every stall’s state is kept', () => {
    const later = {
      v: 1,
      where: { place: 'town', town: 'functions', stall: 'drum-machine' },
      stand: null,
      stands: { functions: { x: 1, z: 2, dir: 3 }, 'port-ledger': { x: 6, z: 3, dir: -1.5 } },
      stalls: { bakery: 'x', 'drum-machine': 'z' },
      aside: {},
    }
    expect(readSave(JSON.stringify(later))).toEqual({
      where: { place: 'town', town: 'hearthbake', stall: null },
      stands: { 'port-ledger': { x: 6, z: 3, dir: -1.5 } },
      stalls: later.stalls,
      progress: before(4),
      aside: {},
    })
  })

  it('GF-09: another world’s map reads as World 4’s spaceport to a build from when there was one world', () => {
    const text = writeSave({ ...SAVE, where: { place: 'valley', spot: 'growth', world: 9 } })
    expect(JSON.parse(text)).toMatchObject({
      v: 1,
      where: { place: 'valley', spot: 'spaceport', world: 9, stop: 'growth' },
      stalls: SAVE.stalls,
    })
  })

  it('GF-09: a town says which world it is in, for a build that hasn’t got the town', () => {
    const save: Save = { ...SAVE, where: { place: 'town', town: 'growth', stall: null } }
    expect(JSON.parse(writeSave(save))).toMatchObject({ where: { ...save.where, world: 9 } })
    expect(JSON.parse(writeSave(SAVE))).toMatchObject({ where: { ...SAVE.where, world: 4 } })
  })

  it('GF-09: a world or a spot of a later build is the nearest spaceport, with nothing lost', () => {
    const on = (where: object) => readSave(JSON.stringify({ ...SAVE, v: 1, where, stand: null }))
    const first = { place: 'valley', spot: 'spaceport' }
    expect(on({ ...first, world: 12, stop: 'proof' })).toMatchObject({
      where: first,
      stalls: SAVE.stalls,
    })
    expect(on({ place: 'valley', spot: 'functions' })?.where).toEqual(first)
    for (const world of [null, '9', {}]) expect(on({ ...first, world })?.where).toEqual(first)
    // a town: its world's spaceport, where it says a world this build has
    const town = { place: 'town', town: 'functions', stall: 'drum-machine' }
    expect(on({ ...town, world: 9 })).toMatchObject({
      where: { ...first, world: 9 },
      stalls: SAVE.stalls,
    })
    expect(on({ ...town, town: 'evenwheel', world: 4 })?.where).toEqual(first)
    expect(on({ ...town, world: 12 })?.where).toMatchObject({ town: 'hearthbake', stall: null })
    expect(on({ ...first, world: 9, stop: 'data' })?.where).toEqual({ ...first, world: 9 })
    expect(on({ ...first, world: 9, stop: 'hearthbake' })?.where).toEqual({ ...first, world: 9 })
  })

  it.each([
    ['not json', '{'],
    [
      'a spot that is no name',
      JSON.stringify({ ...SAVE, v: 1, where: { place: 'valley', spot: 3 } }),
    ],
    ['another version', JSON.stringify({ ...SAVE, v: 99 })],
    ['no version', JSON.stringify(SAVE)],
    ['a town with no name', writeSave(SAVE).replace('"town":"hearthbake"', '"town":3')],
    ['nowhere to stand in a town', writeSave(SAVE).replace('"x":6', '"x":null')],
    ['a place there is not', JSON.stringify({ ...SAVE, v: 1, where: { place: 'moon' } })],
    ['nowhere to stand', JSON.stringify({ ...SAVE, v: 1, stand: { x: null, z: 0, dir: 0 } })],
    ['a stall state that is not text', JSON.stringify({ ...SAVE, v: 1, stalls: { bakery: 3 } })],
    ['null', 'null'],
    ['a list', '[]'],
  ])('GF-12: %s is not a saved game, and is kept aside', (_, text) => {
    localStorage.setItem(SAVE_KEY, text)
    const store = createSaveStore(localStorage)
    expect(store.load()).toBeNull()
    expect(at(BACKUP_KEY)).toBe(text)
    // A new game takes its place, and the backup stays.
    store.save(newSave())
    expect(store.load()).toEqual(newSave())
    expect(at(BACKUP_KEY)).toBe(text)
  })

  it('GF-12: a later unreadable one takes the place of an earlier one', () => {
    localStorage.setItem(BACKUP_KEY, 'old')
    localStorage.setItem(SAVE_KEY, 'new')
    createSaveStore(localStorage).load()
    expect(at(BACKUP_KEY)).toBe('new')
  })

  it('GF-14: a game left inside the Vine Wall, with a round half done, a level and a sum, is at the Glass Studio’s door', () => {
    // As that build wrote it, after six rounds played there.
    const text = JSON.stringify(OLD)
    expect(text.match(/vine-wall/g)).toHaveLength(4)
    localStorage.setItem(SAVE_KEY, text)
    const store = createSaveStore(localStorage)
    const save = store.load()
    expect(save).toEqual({
      where: { place: 'town', town: 'growth', stall: null },
      stands: { growth: { x: 11.84, z: -0.98, dir: -0.68 } },
      stalls: { bakery: OLD.stalls.bakery, 'fine-print': OLD.stalls['fine-print'] },
      progress: before(9),
      aside: {},
    })
    // Nothing is said of it, nothing is kept aside, and the next time it is written it is gone.
    expect(at(BACKUP_KEY)).toBeNull()
    store.save(save ?? newSave())
    expect(at(SAVE_KEY)).not.toContain('vine-wall')
    expect(store.load()).toEqual(save)
  })

  it('GF-14: whoever had only played there stays where they are, and loses nothing else', () => {
    const elsewhere = { ...OLD, where: { place: 'town', town: 'growth', stall: 'fine-print' } }
    const text = '{"v":1,"calc":"3"}'
    expect(
      readSave(JSON.stringify({ ...elsewhere, tools: { stall: 'fine-print', text } })),
    ).toEqual({
      where: elsewhere.where,
      stands: { growth: OLD.stands.growth },
      stalls: { bakery: OLD.stalls.bakery, 'fine-print': OLD.stalls['fine-print'] },
      progress: before(9),
      aside: {},
      tools: { stall: 'fine-print', text },
    })
  })

  it('GF-05: with nothing saved there is nothing to resume', () => {
    expect(createSaveStore(localStorage).load()).toBeNull()
    expect(localStorage).toHaveLength(0)
  })

  it('keeps the game going where storage is refused', () => {
    const store = createSaveStore(null)
    store.save(SAVE)
    expect(store.load()).toEqual(SAVE)
  })
})

describe('GF-13: play from before the start menu', () => {
  it('becomes a saved game in the square, and is left where it was', () => {
    localStorage.setItem(V1_BAKERY_KEY, 'from before')
    const store = createSaveStore(localStorage)
    expect(store.load()).toEqual(saveIn('hearthbake', { bakery: 'from before' }))
    expect(at(V1_BAKERY_KEY)).toBe('from before')
  })

  it('is not read again once there is a saved game, or a backup of one', () => {
    localStorage.setItem(V1_BAKERY_KEY, 'from before')
    localStorage.setItem(SAVE_KEY, writeSave(SAVE))
    expect(createSaveStore(localStorage).load()).toEqual(SAVE)
    localStorage.removeItem(SAVE_KEY)
    localStorage.setItem(BACKUP_KEY, 'unreadable')
    expect(createSaveStore(localStorage).load()).toBeNull()
  })
})

describe('sessions', () => {
  it('GF-04, GF-11: the game writes each change', () => {
    const store = createSaveStore(localStorage)
    const session = createSession('game', newSave(), store)
    session.update({ where: { place: 'valley', spot: 'spaceport' } })
    expect(store.load()?.where).toEqual({ place: 'valley', spot: 'spaceport' })
    const bakery = session.stall('bakery')
    expect(bakery.read()).toBeNull()
    bakery.write('one')
    bakery.setAside('could not be read')
    expect(bakery.read()).toBe('one')
    expect(store.load()).toMatchObject({
      stalls: { bakery: 'one' },
      aside: { bakery: 'could not be read' },
    })
  })

  it('GF-06: Explore starts like a new player, remembers while it lasts, and writes nothing', () => {
    const store = createSaveStore(localStorage)
    store.save(SAVE)
    const before = at(SAVE_KEY)
    const session = createSession('explore', newSave(), store)
    const bakery = session.stall('bakery')
    expect(bakery.read()).toBeNull()
    bakery.write('looking round')
    bakery.setAside('nothing')
    session.update({
      where: { place: 'town', town: 'port-ledger', stall: 'warehouse-floor' },
      stands: { 'port-ledger': { x: 9, z: 9, dir: 9 } },
    })
    expect(session.stall('bakery').read()).toBe('looking round')
    expect(at(SAVE_KEY)).toBe(before)
    expect(localStorage).toHaveLength(1)
  })

  it('H-24, H-25: the harness changes a stall and never where the player is', () => {
    const store = createSaveStore(localStorage)
    store.save(SAVE)
    harnessSession(store).stall('bakery').write('from the harness')
    expect(store.load()).toEqual({ ...SAVE, stalls: { bakery: 'from the harness' } })
  })

  it('H-24: with no saved game the harness makes one, in the square', () => {
    const store = createSaveStore(localStorage)
    harnessSession(store).stall('bakery').write('first')
    expect(store.load()).toEqual(saveIn('hearthbake', { bakery: 'first' }))
  })

  it('H-24: it makes it in the stall’s own town, and moves nobody who has a saved game', () => {
    const store = createSaveStore(localStorage)
    harnessSession(store, 'port-ledger').stall('warehouse-floor').write('first')
    expect(store.load()?.where).toEqual({ place: 'town', town: 'port-ledger', stall: null })
    expect(store.load()?.stands).toEqual({})
    harnessSession(store, 'hearthbake').stall('bakery').write('second')
    expect(store.load()?.where).toEqual({ place: 'town', town: 'port-ledger', stall: null })
    // a stall whose town can't be gone into yet
    localStorage.clear()
    harnessSession(store, 'functions').stall('drum-machine').write('third')
    expect(store.load()?.where).toEqual({ place: 'town', town: 'hearthbake', stall: null })
  })

  it('GF-09: a part of what is open that can’t be read closes nothing', () => {
    const text = JSON.parse(writeSave({ ...newSave(4) })) as { progress: object }
    const read = (more: object) =>
      readSave(JSON.stringify({ ...text, progress: { ...text.progress, ...more } }))?.progress
    expect(read({ opened: 'x', news: 3 })).toEqual({ ...before(4), well: [] })
    expect(read({ well: null })).toEqual({ grade: 4, well: [], opened: [], been: [], news: [] })
  })
})
