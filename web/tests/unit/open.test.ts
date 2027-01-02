// What is open in a saved game (specs/towns-and-stalls.md TS-05, TS-14, TS-62 to TS-65), and that nothing built is ever out of reach.
import { describe, expect, it } from 'vitest'
import { findStall, findWorld, WORLDS, type WorldsData } from '../../src/data/worlds.ts'
import { makeRules, worldKey, type Built, type Progress } from '../../src/game/open.ts'
import { newSave, readSave, saveIn, writeSave } from '../../src/game/save.ts'
import { isBuiltWorld } from '../../src/game/worlds.ts'
import { BUILT_TOWNS, isBuiltTown, WORLD_OF } from '../../src/places/town.ts'
import { BUILT_STALLS, isBuilt } from '../../src/stalls/registry.ts'

const NOW: Built = {
  world: isBuiltWorld,
  town: isBuiltTown,
  stall: (world, id) => isBuilt(BUILT_STALLS, world, id),
}
const rules = makeRules(WORLDS, NOW)
const grade = (n: number): Progress => newSave(n).progress
const townsOf = (n: number) => findWorld(WORLDS, n)?.map?.towns ?? []
const stallsIn = (id: string): string[] =>
  townsOf(WORLD_OF[id as keyof typeof WORLD_OF])
    .find((t) => t.id === id)
    ?.stalls.map((s) => s.id)
    .filter((s) => NOW.stall(WORLD_OF[id as keyof typeof WORLD_OF], s)) ?? []
const well = (p: Progress, world: number, stalls: readonly string[]): Progress =>
  stalls.reduce((q, s) => rules.didWell(q, world, s).progress, p)
const openIn = (p: Progress, n: number): string[] =>
  townsOf(n)
    .map((t) => t.id)
    .filter((id) => rules.isOpenTown(p, n, id))
/** In the order of the data. */
const START = ['port-ledger', 'hearthbake']
const PORT = stallsIn('port-ledger'),
  VALLEY = stallsIn('hearthbake')

describe('a new game', () => {
  it('TS-62: opens its own world alone, with the towns at the start of its roads', () => {
    const p = grade(4)
    expect(WORLDS.worlds.map((w) => w.world).filter((n) => rules.isOpenWorld(p, n))).toEqual([4])
    expect(openIn(p, 4)).toEqual(START)
    const nine = grade(9)
    expect([4, 9].map((n) => rules.isOpenWorld(nine, n))).toEqual([false, true])
    expect(openIn(nine, 4)).toEqual([]) // a younger world is earned like any other
    expect(openIn(nine, 9)).toEqual(['growth'])
  })

  it('TS-05: any three stalls of the town before it open a town', () => {
    expect(openIn(well(grade(4), 4, VALLEY.slice(-3)), 4)).toEqual([
      'port-ledger',
      'cogsworth',
      'hearthbake',
    ])
    for (const three of [PORT.slice(0, 3), PORT.slice(-3)])
      expect(openIn(well(grade(4), 4, three), 4)).toEqual([...START, 'compass-point'])
    // and on from either of them
    const wheel = well(grade(4), 4, [...VALLEY.slice(0, 3), ...stallsIn('cogsworth').slice(0, 3)])
    expect(openIn(wheel, 4)).toEqual(['port-ledger', 'cogsworth', 'hearthbake', 'fairgrounds'])
    // two here and two there are not three anywhere
    const spread = well(grade(4), 4, [...PORT.slice(0, 2), ...VALLEY.slice(0, 2)])
    expect(openIn(spread, 4)).toEqual(START)
  })

  it('TS-63: a locked town says how far the player is, in the town where they are furthest', () => {
    const p = grade(4)
    expect(rules.locked(p, 4, 'hearthbake')).toBeNull()
    expect(rules.locked(p, 4, 'cogsworth')).toEqual({
      from: 'hearthbake',
      takes: 3,
      done: [],
      before: ['hearthbake'],
      ways: [{ town: 'hearthbake', takes: 3, done: [] }],
    })
    expect(rules.locked(p, 4, 'fairgrounds')).toMatchObject({
      from: 'cogsworth', // the first of them while none is ahead
      before: ['cogsworth', 'compass-point'],
      ways: [],
    })
    const lights = stallsIn('compass-point').slice(0, 1)
    const sharp = { ...well(p, 4, lights), opened: ['compass-point'] }
    expect(rules.locked(sharp, 4, 'fairgrounds')).toMatchObject({
      from: 'compass-point',
      done: lights,
      ways: [{ town: 'compass-point' }],
    })
    expect(rules.locked(p, 9, 'equations')).toBeNull() // not built, which is not locked
  })

  it('TS-63: a road is closed from an open town to a locked one, with a lantern for every stall done well', () => {
    const p = grade(4),
      wheel = { from: 'hearthbake', to: 'cogsworth', takes: 3 },
      wick = { from: 'port-ledger', to: 'compass-point', takes: 3 }
    const by = (q: Progress) => [...rules.roads(q, 4)].sort((a, b) => (a.to < b.to ? -1 : 1))
    expect(by(p)).toEqual([
      { ...wheel, lit: 0 },
      { ...wick, lit: 0 },
    ])
    expect(by(well(p, 4, VALLEY.slice(0, 2)))[0]).toEqual({ ...wheel, lit: 2 })
    // once a town opens, its own road on is what is closed
    expect(by(well(p, 4, VALLEY.slice(0, 3))).map((r) => `${r.from}>${r.to}`)).toEqual([
      'port-ledger>compass-point',
      'cogsworth>fairgrounds',
    ])
    expect(rules.roads(grade(9), 4)).toEqual([])
    // and a road that is open still says how many of its lanterns were lit
    const three = well(p, 4, VALLEY.slice(0, 4))
    expect(rules.lit(three, 4, 'hearthbake', 'cogsworth')).toBe(3)
    expect(rules.lit(three, 4, 'port-ledger', 'compass-point')).toBe(0)
  })

  it('TS-53: a stall that waits on another opens once that one is done well, in every world', () => {
    const data = structuredClone(WORLDS) as WorldsData
    const [first = '', next = ''] = VALLEY
    const shop = findStall(findWorld(data, 4)!, next)!.stall as { after?: string }
    shop.after = first
    const r = makeRules(data, NOW),
      p = grade(4)
    expect([r.waitsOn(p, 4, next), r.waitsOn(p, 4, first)]).toEqual([first, null])
    expect(r.waitsOn(r.didWell(p, 4, first).progress, 4, next)).toBeNull()
    expect(r.waitsOn(grade(9), 4, next)).toBe(first)
    // and one that waits on a stall that isn't built would never open: it doesn't wait
    const none = makeRules(data, { ...NOW, stall: (n, id) => id !== first && NOW.stall(n, id) })
    expect(none.waitsOn(p, 4, next)).toBeNull()
  })
})

describe('doing well at a stall (TS-64)', () => {
  it('says what it brought nearer and what it opened, once', () => {
    const [a = '', b = '', c = ''] = PORT
    const one = rules.didWell(grade(4), 4, a)
    expect(one).toMatchObject({
      opens: [],
      nearer: ['compass-point'],
      progress: { well: [a], news: [a] },
    })
    expect(rules.didWell(one.progress, 4, a)).toEqual({
      progress: one.progress,
      opens: [],
      nearer: [],
    })
    const all = ['compass-point']
    const three = rules.didWell(well(one.progress, 4, [b]), 4, c)
    expect(three).toMatchObject({ opens: all, nearer: [] })
    expect(three.progress.opened).toEqual(['world-4', 'port-ledger', ...all]) // and where it was done
    expect(three.progress.news).toEqual([a, b, c, ...all])
  })

  it('says nothing where it opens nothing and brings nothing nearer', () => {
    const p = well(grade(4), 4, PORT.slice(0, 3)),
      first = rules.didWell(p, 4, PORT[3] ?? '')
    expect(first).toMatchObject({ opens: [], nearer: [] })
    expect(first.progress.news).toEqual(p.news)
  })

  it('keeps what has not been shown, for the place that shows it', () => {
    const p = well(grade(4), 4, PORT.slice(0, 3))
    const was = rules.beforeNews(p, 4)
    expect(openIn(was, 4)).toEqual(START)
    expect(rules.locked(was, 4, 'compass-point')?.done).toEqual([])
    expect(openIn(rules.beforeNews(p, 9), 4)).toHaveLength(3)
    expect(openIn(rules.beforeNews(p, 'stars'), 4)).toHaveLength(3)
    const after = rules.told(p, 4)
    expect(after.news).toEqual([])
    expect(rules.beforeNews(after, 4)).toEqual(after)
  })
})

describe('what stays open (TS-62)', () => {
  it('GF-34: what they earned, whatever the grade is changed to; what only the grade had opened goes back into the fog', () => {
    const start = rules.entered(grade(4), 4, 'hearthbake') // been there, and done nothing well yet
    expect(openIn(start, 4)).toEqual(START)
    const moved = rules.regrade(start, 9)
    expect([rules.isOpenWorld(moved, 4), openIn(moved, 4)]).toEqual([false, []])
    expect(rules.regrade(moved, 9)).toBe(moved)
    // one shop done well makes that town theirs, and its world
    const one = rules.regrade(well(start, 4, VALLEY.slice(0, 1)), 9)
    expect(openIn(one, 4)).toEqual(START) // the world is open, and so is where it starts
    expect(one.opened).toEqual(['world-4', 'hearthbake'])
    // and nobody collects towns by going through the grades
    const round = [9, 4, 9, 4].reduce((p, n) => rules.regrade(p, n), grade(4))
    expect(round).toEqual(grade(4))
  })

  it('TS-68: a place a keeper sent them to, with its world', () => {
    const p = rules.sent(grade(9), 4, 'cogsworth')
    expect([rules.isOpenWorld(p, 4), openIn(p, 4)]).toEqual([
      true,
      ['port-ledger', 'cogsworth', 'hearthbake'],
    ])
    expect(openIn(rules.regrade(p, 1), 4)).toHaveLength(3)
  })

  it('a town they have been in, in the same grade, even once a road leads there', () => {
    const p = rules.entered(grade(9), 9, 'growth')
    const later = makeRules(WORLDS, { ...NOW, town: () => true, stall: () => true })
    expect(later.isOpenTown(grade(9), 9, 'growth')).toBe(false)
    expect(later.isOpenTown(p, 9, 'growth')).toBe(true)
  })

  it('GF-09: everything there was, in a game from before the grades', () => {
    const p = saveIn('hearthbake', { bakery: '{"stars":2}', 'fabric-shop': '{"stars":1}' }).progress
    for (const id of BUILT_TOWNS) expect(rules.isOpenTown(p, WORLD_OF[id], id)).toBe(true)
    expect(rules.isOpenWorld(p, 4) && rules.isOpenWorld(p, 9)).toBe(true)
    expect(p).toMatchObject({ grade: 4, well: ['bakery'], news: [] })
    const text = JSON.parse(writeSave(saveIn('growth'))) as Record<string, unknown>
    delete text['progress']
    expect(readSave(JSON.stringify(text))?.progress).toMatchObject({ grade: 9, news: [] })
    for (const bad of [7, [], { grade: 0 }, { grade: 4.5, well: [], opened: [] }])
      expect(readSave(JSON.stringify({ ...text, progress: bad }))?.progress).toMatchObject({
        grade: 9,
        opened: p.opened,
      })
  })
})

describe('the next world (TS-65)', () => {
  const five: Built = { ...NOW, world: (n) => n === 4 || n === 5 || n === 9 }
  const more = makeRules(WORLDS, five)
  it('opens with a stall done well in every built town of the one before it', () => {
    const towns = townsOf(4).map((t) => t.id)
    let p = grade(4)
    const lit = (): string[] =>
      (more.beacons(p, 5)?.towns ?? []).flatMap((b) => (b.lit ? [b.town] : []))
    expect(more.beacons(p, 5)?.towns.map((b) => b.town)).toEqual(towns)
    for (const [i, id] of towns.entries()) {
      expect(more.isOpenWorld(p, 5)).toBe(false)
      const now = more.didWell(p, 4, stallsIn(id)[0] ?? '')
      p = now.progress
      expect(lit()).toEqual(towns.slice(0, i + 1))
      expect(now.opens.includes(worldKey(5))).toBe(i === towns.length - 1)
    }
    expect(more.isOpenWorld(p, 5)).toBe(true)
    expect(p.news).toContain('world-5')
    expect(more.isOpenWorld({ ...p, grade: 1 }, 5)).toBe(true)
  })
  it('has no way there where the one before it is not built', () => {
    expect(rules.beacons(grade(4), 9)).toBeNull()
    expect(rules.isOpenWorld(grade(4), 9)).toBe(false)
  })
})

describe('a younger world (TS-65)', () => {
  it('opens with one stall done well in any later world, and then its towns by their roads', () => {
    const [first = ''] = stallsIn('growth')
    const now = rules.didWell(grade(9), 9, first)
    expect(now.opens).toEqual(['world-4'])
    expect(now.progress.news).toEqual(['world-4'])
    expect(openIn(now.progress, 4)).toEqual(START)
    expect(rules.didWell(now.progress, 9, stallsIn('growth')[1] ?? '').opens).toEqual([])
  })
  it('TS-64: is still closed on the chart until the player is there to see it open', () => {
    const [first = ''] = stallsIn('growth')
    const p = rules.didWell(grade(9), 9, first).progress
    expect(rules.isOpenWorld(rules.beforeNews(p, 'stars'), 4)).toBe(false)
    expect(rules.isOpenWorld(rules.beforeNews(rules.told(p, 'stars'), 'stars'), 4)).toBe(true)
  })
})

describe('nothing built is ever out of reach', () => {
  /** Does well at every stall of every open town until nothing more opens. */
  function reach(data: WorldsData, built: Built, from: number): Set<string> {
    const r = makeRules(data, built)
    let p = newSave(from).progress
    const seen = new Set<string>()
    for (let more = true; more;) {
      more = false
      for (const w of data.worlds)
        for (const t of w.map?.towns ?? [])
          if (!seen.has(t.id) && r.isOpenWorld(p, w.world) && r.isOpenTown(p, w.world, t.id)) {
            seen.add(t.id)
            more = true
            for (const s of t.stalls)
              if (built.stall(w.world, s.id)) p = r.didWell(p, w.world, s.id).progress
          }
    }
    return seen
  }
  it('in every grade that can be picked', () => {
    for (const n of [4, 9])
      for (const id of BUILT_TOWNS)
        if (WORLD_OF[id] <= n) expect(reach(WORLDS, NOW, n), `${id} from grade ${n}`).toContain(id)
  })
  it('whichever of a world’s towns are built, and however few stalls they have', () => {
    for (const world of [4, 9]) {
      const towns = townsOf(world)
      for (let set = 1; set < 1 << towns.length; set++)
        for (const few of [1, 2, 99]) {
          const some = towns.filter((_, i) => set & (1 << i)),
            ids = some.map((t) => t.id),
            stalls = some.flatMap((t) => t.stalls.slice(0, few).map((s) => s.id))
          const got = reach(
            WORLDS,
            {
              world: (n) => n === world,
              town: (id) => ids.includes(id),
              stall: (_, id) => stalls.includes(id),
            },
            world,
          )
          expect([...got].sort(), `world ${world}: ${ids.join()} with ${few}`).toEqual(ids.sort())
        }
    }
  })
})
