// specs/game-flow.md §4 (GF-08 to GF-13), GF-04 to GF-06; specs/harness.md H-24, H-25.
import { beforeEach, describe, expect, it } from 'vitest'
import {
  BACKUP_KEY,
  createSaveStore,
  createSession,
  exploreSave,
  harnessSession,
  newSave,
  readSave,
  SAVE_KEY,
  V1_BAKERY_KEY,
  writeSave,
  type Save,
} from '../../src/game/save.ts'

const SAVE: Save = {
  where: { place: 'town', stall: 'bakery' },
  stand: { x: 1.5, z: -2, dir: 0.25 },
  stalls: { bakery: 'its own words' },
  aside: {},
}
const at = (key: string): string | null => localStorage.getItem(key)

beforeEach(() => {
  localStorage.clear()
})

describe('the saved game', () => {
  it('GF-09: reads back what was written, for each kind of place', () => {
    const places: Save['where'][] = [
      { place: 'stars' },
      { place: 'valley', spot: 'spaceport' },
      { place: 'valley', spot: 'hearthbake' },
      { place: 'town', stall: null },
      { place: 'town', stall: 'bakery' },
    ]
    for (const where of places) {
      const save = { ...SAVE, where }
      expect(readSave(writeSave(save))).toEqual(save)
    }
    expect(JSON.parse(writeSave(SAVE))).toMatchObject({ v: 1 })
  })

  it.each([
    ['not json', '{'],
    ['another version', JSON.stringify({ ...SAVE, v: 99 })],
    ['no version', JSON.stringify(SAVE)],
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
    expect(store.load()).toEqual(newSave({ bakery: 'from before' }))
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
    const session = createSession('explore', exploreSave(), store)
    const bakery = session.stall('bakery')
    expect(bakery.read()).toBeNull()
    bakery.write('looking round')
    bakery.setAside('nothing')
    session.update({ where: { place: 'town', stall: 'bakery' }, stand: { x: 9, z: 9, dir: 9 } })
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
    expect(store.load()).toEqual(newSave({ bakery: 'first' }))
  })
})
