// specs/games/w04-compass-point.md CO-801 to CO-805, and specs/town-games.md TG-32 to TG-39: Eulerwick's prank.
import { describe, expect, it, vi } from 'vitest'
import { makeCompassPoint } from '../../src/places/compass-point/compass-point.js'
import { height, inland, SPOTS } from '../../src/places/compass-point/land.js'
import { ends, ENOUGH, hand, LONGEST, NEW, OFF, push, THERE, way, WAYS } from '../../src/town-games/which-way/sign.ts' // prettier-ignore
import { prankStands } from '../prank-stand.js'
vi.mock('three', async (real) => (await import('../town-stand.js')).noGraphics(real))

describe('Which way to the sea?: its rules', () => {
  it('proof 6, CO-801: four quarters bring the arm back to the sea, the last of them by itself', () => {
    let s = NEW
    const seen = [way(s)]
    for (let i = 0; i < 4; i++) seen.push(way((s = push(s))))
    expect(seen).toEqual(['east', 'south', 'west', 'north', 'east'])
    let t = NEW
    for (let i = 0; i < ENOUGH; i++) t = push(t)
    expect(way(t)).toBe('north')
    expect(hand(t)).toEqual({ turned: 4, flag: true })
    expect(way(hand(t))).toBe('east')
  })
  it('proof 6, CO-803: the third push that counts brings the flag, and none counts while it is out', () => {
    let s = NEW
    for (let i = 0; i < ENOUGH; i++) {
      expect(hand(s)).toBe(s)
      s = push(s)
    }
    const out = hand(s)
    expect(out.flag).toBe(true)
    expect(push(out)).toBe(out)
    expect(hand(out)).toBe(out)
  })
  it('proof 6, CO-805: the flag always ends, at the sea or by the clock', () => {
    const out = { turned: 4, flag: true }
    expect(ends(NEW, true, 999)).toBeNull()
    expect(ends(out, false, LONGEST - 1)).toBeNull()
    expect(ends(out, true, 1)).toBe('sea')
    expect(ends(out, false, LONGEST)).toBe('walk')
  })
  it('CO-802: there is something to say wherever it points, in a few words', () => {
    for (const w of WAYS) for (const s of [OFF[w], THERE[w]]) expect(s.split(' ').length, s).toBeLessThanOrEqual(10) // prettier-ignore
  })
})

/** A push, and long enough for them to get there and say so. */
const shove = async (g) => {
  g.touch()
  await g.run(13)
}
const crowd = (g) => g.folk.filter((w) => w.lent)
/** AST-3R at the edge of the headland. */
const EDGE = [36, 11.5]
const lead = async (g) => {
  g.me.go([...EDGE])
  await g.run(6)
}
prankStands(
  'Which way to the sea?',
  {
    ...{ make: makeCompassPoint, world: 4, town: 'compass-point', stall: 'roads' },
    prank: 'which-way',
    at: [4, 6, 0.6],
    steps: [shove, shove, shove, lead],
    says: [
      OFF.south,
      THERE.south,
      OFF.west,
      THERE.west,
      OFF.north,
      THERE.north,
      'Ha! I’ve just the job for you.',
      'Follow that flag!',
      'The sea!',
    ],
    ends: 40,
    quiet: LONGEST + 9,
  },
  (begin) => {
    it('CO-802: two to four of them come along each time, to where it points and never off the level ground', async () => {
      const g = await begin()
      for (const [dx, dz] of [
        [0, 1],
        [-1, 0],
        [0, -1],
      ]) {
        g.touch()
        let [most, far] = [0, 0]
        await g.run(12, () => {
          const all = crowd(g)
          most = Math.max(most, all.length)
          for (const w of all) {
            far = Math.max(far, (w.x - SPOTS.sea.x) * dx + (w.z - SPOTS.sea.z) * dz)
            expect(height(w.x, w.z), w.id).toBe(0)
            expect(inland(w.x, w.z), w.id).toBeGreaterThan(1)
          }
        })
        expect(most).toBeGreaterThanOrEqual(2)
        expect(most).toBeLessThanOrEqual(4)
        expect(far).toBeGreaterThan(3)
      }
    }, 30_000)

    it('CO-804: they follow in a line, each behind the one before, and stop where AST-3R stops', async () => {
      const g = await begin()
      for (let i = 0; i < 3; i++) await shove(g)
      await g.run(4)
      // along the lane to Stained Glass, and there it waits
      g.me.go([-9, -9])
      await g.run(14)
      const all = crowd(g)
        .map((w) => Math.hypot(w.x - g.me.x, w.z - g.me.z))
        .sort((a, b) => a - b)
      expect(all.length).toBeGreaterThanOrEqual(2)
      all.forEach((d, i) => expect(d, `${i}`).toBeLessThan(1.6 * (i + 1) + 1.5))
      for (const [i, d] of all.entries()) if (i) expect(d - all[i - 1]).toBeGreaterThan(0.6)
      const still = crowd(g).map((w) => [w.x, w.z])
      await g.run(3)
      crowd(g).forEach((w, i) => expect(Math.hypot(w.x - still[i][0], w.z - still[i][1])).toBeLessThan(0.5)) // prettier-ignore
      // the signpost isn't turned meanwhile
      const words = g.words.length
      g.touch()
      await g.run(3)
      expect(g.words).toHaveLength(words)
    }, 40_000)

    it('CO-805: nowhere near the sea it is over after a minute and a half all the same, and has been a lovely walk', async () => {
      const g = await begin()
      for (let i = 0; i < 3; i++) await shove(g)
      await g.run(LONGEST + 12)
      expect(g.words.at(-1)).toBe('What a lovely walk.')
      expect(g.kept['which-way']).toBe('1')
      g.over()
    }, 40_000)

    it('TG-33: Chandra dares the player', async () => {
      const g = await begin()
      g.tap('chandra')
      expect(g.crew.said()).toEqual(['Psst! Give the signpost that says “Sea” a little push.'])
    }, 30_000)

    it('CO-801: a tap while it is turning is no more, and pushes one after another are enough', async () => {
      const g = await begin()
      g.touch()
      await g.run(4)
      for (let i = 0; i < 6; i++) g.touch()
      await g.run(1.5)
      g.touch()
      await g.run(0.1)
      // that was the second and the third
      expect(g.words.filter((w) => Object.values(OFF).includes(w)).length).toBeGreaterThanOrEqual(3)
      await g.run(14)
      expect(g.words).toContain('Follow that flag!')
    }, 30_000)
  },
)
