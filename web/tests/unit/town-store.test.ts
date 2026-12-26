// specs/town-games.md TG-30, TG-31: what the town games keep, on the device and apart from the saved game.
import { beforeEach, describe, expect, it } from 'vitest'
import { createTownStore, TOWNS_BACKUP_KEY, TOWNS_KEY } from '../../src/game/town-store.ts'

beforeEach(() => {
  localStorage.clear()
})

describe('what the town games keep', () => {
  it('each has its own, under its town, and an empty device has nothing', () => {
    const store = createTownStore(localStorage)
    expect(store.game('hearthbake', 'cake-tower').read()).toBeNull()
    expect(localStorage.getItem(TOWNS_KEY)).toBeNull() // reading writes nothing
    store.game('hearthbake', 'cake-tower').write('a')
    store.game('hearthbake', 'pigeon-pizza').write('b')
    store.game('cogsworth', 'cake-tower').write('c')
    const again = createTownStore(localStorage)
    expect(again.game('hearthbake', 'cake-tower').read()).toBe('a')
    expect(again.game('hearthbake', 'pigeon-pizza').read()).toBe('b')
    expect(again.game('cogsworth', 'cake-tower').read()).toBe('c')
  })

  it('keeps what another tab wrote to another game', () => {
    const [one, two] = [createTownStore(localStorage), createTownStore(localStorage)]
    one.game('hearthbake', 'cake-tower').write('a')
    two.game('hearthbake', 'pigeon-pizza').write('b')
    one.game('hearthbake', 'cake-tower').write('c')
    expect(two.game('hearthbake', 'pigeon-pizza').read()).toBe('b')
  })

  it.each([
    ['not JSON', 'nonsense'],
    ['a later version', '{"v":2,"games":{},"aside":{}}'],
    ['the wrong shape', '{"v":1,"games":{"hearthbake":{"cake-tower":5}},"aside":{}}'],
  ])('text it cannot read is set aside and the games start fresh: %s', (_, text) => {
    localStorage.setItem(TOWNS_KEY, text)
    const store = createTownStore(localStorage)
    expect(store.game('hearthbake', 'cake-tower').read()).toBeNull()
    expect(localStorage.getItem(TOWNS_BACKUP_KEY)).toBe(text)
    store.game('hearthbake', 'cake-tower').write('a')
    expect(store.game('hearthbake', 'cake-tower').read()).toBe('a')
    expect(localStorage.getItem(TOWNS_BACKUP_KEY)).toBe(text)
  })

  it("a game's own unreadable state is kept beside the new one", () => {
    const game = createTownStore(localStorage).game('hearthbake', 'cake-tower')
    game.write('old')
    game.setAside('old')
    game.write('new')
    expect(game.read()).toBe('new')
    expect(localStorage.getItem(TOWNS_KEY)).toContain('old')
  })

  it('holds what a full device won’t write, until it will', () => {
    let full = false
    const device = {
      getItem: (key: string) => localStorage.getItem(key),
      setItem: (key: string, text: string) => {
        if (full) throw new DOMException('full', 'QuotaExceededError')
        localStorage.setItem(key, text)
      },
    } as Storage
    const game = createTownStore(device).game('hearthbake', 'cake-tower')
    game.write('a')
    full = true
    game.write('b')
    expect(game.read()).toBe('b')
    full = false
    game.write('c')
    expect(game.read()).toBe('c')
    expect(localStorage.getItem(TOWNS_KEY)).toContain('"c"')
  })

  it('holds until the app is closed where the device refuses storage', () => {
    const game = createTownStore(null).game('hearthbake', 'cake-tower')
    game.write('a')
    expect(game.read()).toBe('a')
  })
})
