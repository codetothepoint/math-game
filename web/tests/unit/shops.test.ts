// specs/stalls/w04-octus-shops.md: what a shop keeps between visits, and which round comes next.
import { describe, expect, it } from 'vitest'
import { seededRandom } from '../../src/stalls/shared/random.ts'
import { shopBuilder } from '../../src/stalls/shop/builder.ts'
import { LEVELS } from '../../src/stalls/shop/climb.ts'
import {
  finish,
  freshShop,
  nextPlay,
  readShop,
  visit,
  withWork,
  writeShop,
  type Round,
  type Rounds,
  type ShopState,
} from '../../src/stalls/shop/state.ts'
import { ROUNDS as PIZZAS } from '../../src/stalls/pizza-counter/rounds.ts'

describe('a shop’s state (SH-10 to SH-12, SH-50)', () => {
  const rounds: Rounds<Round> = PIZZAS
  const play = (s: ShopState, right: boolean, random = seededRandom(1)): ShopState =>
    finish(s, nextPlay(s, rounds, random), right).state

  it('starts with the teaching round, which counts toward nothing', () => {
    const first = nextPlay(freshShop(), rounds, seededRandom(3))
    expect(first).toMatchObject({ level: 1, id: rounds.fixed[1], fixed: true, counts: 'nothing' })
    const { state, again } = finish(freshShop(), first, true)
    expect(state).toMatchObject({ level: 1, climb: 0, stars: 0, met: [1], lastId: first.id })
    expect(again).toMatchObject({ id: first.id, seed: first.seed, fixed: false, counts: 'nothing' })
  })

  it('climbs after three right in a row, meets the new level’s first round, and falls after three misses', () => {
    let s = play(freshShop(), true)
    for (let i = 0; i < 3; i++) s = play(s, true)
    expect(s).toMatchObject({ level: 2, climb: 0 })
    expect(nextPlay(s, rounds, seededRandom(5)).id).toBe(rounds.fixed[2])
    for (let i = 0; i < 3; i++) s = play(s, false)
    expect(s.level).toBe(1)
    expect(nextPlay(s, rounds, seededRandom(5)).fixed).toBe(false)
  })

  it('never draws the same round twice running', () => {
    const random = seededRandom(9)
    let s: ShopState = { ...freshShop(), met: LEVELS }
    for (let i = 0; i < 300; i++) {
      const next = nextPlay(s, rounds, random)
      expect(next.id).not.toBe(s.lastId)
      s = finish(s, next, i % 3 !== 0).state
    }
  })

  it('comes back from its text as it was, and a round that can’t be read is only put away', () => {
    const s = withWork(
      { ...freshShop(), level: 3, met: [1, 2], lastVisitDay: '2027-01-02' },
      nextPlay({ ...freshShop(), level: 3, met: [1, 2] }, rounds, seededRandom(1)),
      { some: ['work'] },
      true,
    )
    expect(readShop(writeShop(s), rounds)).toEqual(s)
    // SH-51: the same save, where this shop has had a new game since: only what it had won stays.
    const other = readShop(writeShop({ ...s, stars: 2 }), { ...rounds, ours: /^new/ })
    expect(other).toEqual({ ...freshShop(), stars: 2, lastVisitDay: '2027-01-02' })
    const lastly = readShop(writeShop({ ...s, unfinished: null, lastId: 'new 1' }), {
      ...rounds,
      ours: /^new/,
    })
    expect(lastly).toMatchObject({ level: 3, met: [1, 2] })
    const lost = JSON.stringify({ ...JSON.parse(writeShop(s)), unfinished: { id: 'what' } })
    expect(readShop(lost, rounds)).toEqual({ ...s, unfinished: null })
    for (const text of ['', '{}', '[]', 'null', writeShop(s).replace('"v":1', '"v":2')])
      expect(readShop(text, rounds), text).toBeNull()
    expect(readShop(writeShop(s).replace('"level":3', '"level":9'), rounds)).toBeNull()
  })

  it('puts an unfinished round away on a later day, one level down (SH-08)', () => {
    const s = withWork(
      { ...freshShop(), level: 3, lastVisitDay: '2027-01-02' },
      nextPlay(freshShop(), rounds, seededRandom(1)),
      null,
      false,
    )
    expect(visit(s, '2027-01-02')).toEqual({ state: s, laterDay: false })
    expect(visit(s, '2027-01-03')).toMatchObject({
      laterDay: true,
      state: { level: 2, unfinished: null },
    })
  })

  it('has the Bakery’s builder controls (SH-14)', () => {
    const store = { text: null as string | null, aside: '' }
    const node = shopBuilder({
      read: () => store.text,
      write: (text) => {
        store.text = text
      },
      setAside: (text) => {
        store.aside = text
      },
    })
    node.querySelector<HTMLElement>('[data-testid="builder-level-4"]')!.click()
    expect(readShop(store.text!, rounds)).toMatchObject({ level: 4, met: [1, 2, 3] })
    store.text = 'what'
    node.querySelector<HTMLElement>('[data-testid="builder-level-2"]')!.click()
    expect(store.aside).toBe('what')
  })
})
