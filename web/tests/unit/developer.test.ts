// specs/developer-build.md: the developer build's switches over the game's own rules, and where they stand in the menu.
import { beforeEach, describe, expect, it } from 'vitest'
import { APPS } from '../../src/app.ts'
import { WORLDS } from '../../src/data/worlds.ts'
import { createDeveloper, SWITCHES_KEY } from '../../src/developer/developer.ts'
import { AT_FIRST, readSwitches, switched, type Switches } from '../../src/developer/switches.ts'
import { WORDS } from '../../src/developer/words.ts'
import type { Progress } from '../../src/game/open.ts'
import { rulesFor, townsOf } from '../../src/game/worlds.ts'
import { BUILT_STALLS } from '../../src/stalls/registry.ts'

const own = rulesFor(WORLDS, BUILT_STALLS)
const P: Progress = { grade: 4, well: [], opened: [], been: [], news: [] }
const as = (change: Partial<Switches>) => switched(own, () => ({ ...AT_FIRST, ...change }))
const openIn = (rules: ReturnType<typeof as>, n: number, p = P) =>
  townsOf(n).filter((id) => rules.isOpenTown(p, n, id))

describe('DB-10: what is open', () => {
  it('is everything that is built, at first', () => {
    const rules = as({})
    expect([4, 9, 5].map((n) => rules.isOpenWorld(P, n))).toEqual([true, true, false])
    expect(openIn(rules, 4)).toEqual(townsOf(4))
    expect(openIn(rules, 9)).toEqual(townsOf(9))
    expect(rules.roads(P, 4)).toEqual([])
    expect(rules.locked(P, 4, 'fairgrounds')).toBeNull()
  })

  it('or what the saved game has earned, by the players’ own rules', () => {
    const rules = as({ open: 'earned' })
    expect(rules.isOpenWorld(P, 9)).toBe(false)
    expect(openIn(rules, 4)).toEqual(townsOf(4).filter((id) => own.isOpenTown(P, 4, id)))
    expect(rules.roads(P, 4)).toEqual(own.roads(P, 4))
  })

  it('or the starting towns, with as many lanterns lit as is said, whatever the saved game has', () => {
    for (const lanterns of [0, 1, 2]) {
      const rules = as({ open: 'start', lanterns })
      const all: Progress = { ...P, opened: townsOf(4) }
      expect(rules.roads(all, 4).map((r) => r.lit)).toEqual(rules.roads(all, 4).map(() => lanterns))
      expect(rules.roads(all, 4).length).toBeGreaterThan(0)
      expect(openIn(rules, 4, all)).toHaveLength(2)
      expect(rules.lit(all, 4, 'hearthbake', 'cogsworth')).toBe(lanterns)
    }
    expect(openIn(as({ open: 'start', lanterns: 3 }), 4)).toEqual(townsOf(4))
  })

  it('and no world of it is without an open town, for whoever is there already', () => {
    for (const n of [4, 9])
      for (const grade of [4, 9])
        expect(
          openIn(as({ open: 'start', lanterns: 0 }), n, { ...P, grade }).length,
        ).toBeGreaterThan(0)
  })

  it('with the beacons of a closed world, and the world open once they are all lit', () => {
    for (let beacons = 0; beacons <= 5; beacons++) {
      const rules = as({ open: 'start', beacons })
      expect(rules.beacons(P, 9)?.from).toBe(4)
      expect(rules.beacons(P, 9)?.towns.filter((b) => b.lit)).toHaveLength(beacons)
      expect(rules.isOpenWorld(P, 9)).toBe(beacons === 5)
      // a younger one has one
      expect(rules.isOpenWorld({ ...P, grade: 9 }, 4)).toBe(beacons > 0)
    }
  })

  it('and a closed shop in every town, in all three', () => {
    for (const open of ['all', 'earned', 'start'] as const) {
      const rules = as({ open, closedShop: true })
      for (const n of [4, 9])
        for (const town of townsOf(n)) {
          const shops = WORLDS.worlds
            .flatMap((w) => w.map?.towns ?? [])
            .find((t) => t.id === town)
            ?.stalls.map((s) => s.id)
          expect(shops?.filter((s) => rules.waitsOn(P, n, s) !== null)).toHaveLength(1)
        }
      expect(as({ open }).waitsOn(P, 4, 'pizza-counter')).toBeNull()
    }
  })

  it('a closed shop opens once its first one goes well, as for a player', () => {
    const rules = as({ closedShop: true }),
      second = 'pizza-counter',
      first = rules.waitsOn(P, 4, second)
    if (first === null) throw new Error('it is open')
    expect(rules.waitsOn(rules.didWell(P, 4, first).progress, 4, second)).toBeNull()
  })

  it('DB-13: roaming where only a switch has opened the way is no visit by the players’ rules', () => {
    const roamed = [...townsOf(4).map((id) => [4, id]), ...townsOf(9).map((id) => [9, id])] as [
      number,
      string,
    ][]
    const p = roamed.reduce((q, [n, id]) => as({}).entered(q, n, id), P)
    const earned = as({ open: 'earned' })
    expect(openIn(earned, 4, p)).toEqual(openIn(earned, 4))
    expect(openIn(earned, 9, p)).toEqual([])
    expect(earned.roads(p, 4)).toEqual(own.roads(P, 4))
  })
})

describe('DB-11: the switches are kept, apart from the players’ game', () => {
  beforeEach(() => {
    localStorage.clear()
  })
  it('and what can’t be read is as at first', () => {
    for (const text of [null, '', 'null', '{"open":"x","lanterns":9,"beacons":-1,"awake":"no"}'])
      expect(readSwitches(text)).toEqual(AT_FIRST)
    const mine: Switches = {
      ...{ open: 'start', lanterns: 2, beacons: 0 },
      ...{ closedShop: true, awake: false },
    }
    expect(readSwitches(JSON.stringify(mine))).toEqual(mine)
  })

  it('none of its names begins as the players’ do, nor theirs as its', () => {
    const [a, b] = [APPS.players.storagePrefix, APPS.developer.storagePrefix]
    expect(a.startsWith(b) || b.startsWith(a)).toBe(false)
    expect(APPS.developer.basePath).toBe(`${APPS.players.basePath}dev/`)
  })

  it('in the menu: each is there, changes through the game, and the lanterns only where they count', () => {
    const host = document.createElement('div')
    const root = host.attachShadow({ mode: 'open' })
    root.innerHTML = '<main id="title"></main><div id="panel"></div>'
    const developer = createDeveloper(localStorage)
    let times = 0
    const { show } = developer.attach({
      root,
      signal: new AbortController().signal,
      changed(change) {
        times++
        change()
      },
    })
    const rules = developer.rules(own)
    const named = (name: string): HTMLElement =>
      [...root.querySelectorAll<HTMLElement>('button, a')].find(
        (b) => (b.getAttribute('aria-label') ?? b.textContent) === name,
      ) as HTMLElement
    expect(root.querySelector('#title')?.textContent).toBe(WORDS.tag)
    const rows = [...root.querySelectorAll<HTMLElement>('.row')].slice(0, 2)
    expect(rows.every((r) => r.hidden)).toBe(true)
    named(WORDS.start).click()
    expect(rows.every((r) => !r.hidden)).toBe(true)
    expect(rules.isOpenWorld(P, 9)).toBe(false)
    named(`${WORDS.lanterns}: one more`).click()
    expect(rules.lit(P, 4, 'hearthbake', 'cogsworth')).toBe(2)
    named(WORDS.closedShop).click()
    named(WORDS.awake).click()
    expect(developer.awake).toBe(false)
    expect(times).toBe(4)
    expect(readSwitches(localStorage.getItem(SWITCHES_KEY))).toEqual({
      ...{ open: 'start', lanterns: 2, beacons: 2 },
      ...{ closedShop: true, awake: false },
    })
    // the harness is a way out of the game, so it is on the start menu alone; in a shop there is nothing to switch
    show({ switches: true, menu: false, explore: false })
    expect(named(WORDS.harness).hidden).toBe(true)
    show({ switches: false, menu: false, explore: false })
    expect(root.querySelector<HTMLElement>('.dev')?.hidden).toBe(true)
    // in Explore everything is open whatever they say, so only what is awake is left
    show({ switches: true, menu: false, explore: true })
    const left = [...root.querySelectorAll<HTMLElement>('.dev .row, .dev .tunes')].filter(
      (r) => !r.hidden,
    )
    expect(left.map((r) => r.textContent)).toEqual([WORDS.awake])
  })
})
