// specs/games/w04-hearthbake.md HG-1701 to HG-1904, and specs/town-games.md TG-32 to TG-39: Octus Valley's pranks.
import { describe, expect, it, vi } from 'vitest'
import { makeHearthbake } from '../../src/places/hearthbake/hearthbake.js'
import { full, lookers, NEW, ORDER, splash, STONES, take } from '../../src/town-games/bubble-trouble/bubbles.ts' // prettier-ignore
import { answer, gap, LAST_GO, TOO_MANY } from '../../src/town-games/copycat-door/knocks.ts'
import { lit, next, say } from '../../src/town-games/winking-cottage/lights.ts'
import { prankStands } from '../prank-stand.js'
vi.mock('three', async (real) => (await import('../town-stand.js')).noGraphics(real))

const here = { make: makeHearthbake, world: 4, town: 'hearthbake', stall: 'bakery' }

describe('their rules', () => {
  it('HG-1701 to HG-1703: no foam without soap, and then one, and twice as much with every splash, to sixteen', () => {
    expect(splash(NEW)).toEqual(NEW)
    let b = take(NEW)
    expect(b).toEqual({ soap: 'carried', foam: 0 })
    expect(take(b)).toBe(b)
    const seen = []
    for (let i = 0; i < 6; i++) seen.push((b = splash(b)).foam)
    expect(seen).toEqual([1, 2, 4, 8, 16, 16])
    expect(full(b)).toBe(true)
  })
  it('HG-1703: every stone gets foam once, and the foam is always in one piece', () => {
    expect([...ORDER].sort((a, b) => a - b)).toEqual(Array.from({ length: STONES }, (_, i) => i))
    for (let n = 2; n <= STONES; n++) {
      const has = new Set(ORDER.slice(0, n))
      const ends = [...has].filter((i) => !has.has((i + 1) % STONES))
      expect(ends.length, `${n}`).toBeLessThanOrEqual(1)
    }
  })
  it('HG-1704: nobody comes to look before there are four', () => {
    expect([1, 2, 4, 8, 16].map(lookers)).toEqual([0, 0, 2, 4, 4])
  })
  it('HG-1801, HG-1802: twice as many knocks come back, until five at once, or the fourth go', () => {
    for (let n = 1; n < TOO_MANY; n++)
      for (let go = 1; go < LAST_GO; go++)
        expect(answer(n, go)).toEqual({ knocks: 2 * n, gives: false })
    expect(answer(5, 1).gives).toBe(true)
    const last = answer(1, 4)
    expect(last.gives).toBe(true)
    for (let i = 1; i < last.knocks; i++) expect(gap(i, last)).toBeLessThanOrEqual(gap(i - 1, last))
  })
  it('HG-1901: the lights make each number from one to seven, of one, two and four', () => {
    let n = 0
    for (let i = 1; i <= 7; i++) {
      n = next(n)
      expect(n).toBe(i)
      expect(lit(n).reduce((sum, on, k) => sum + (on ? [1, 2, 4][k] : 0), 0)).toBe(i)
      expect(say(n)).not.toBe(say(next(n)))
    }
    expect(next(7)).toBe(0)
  })
})

const splashes = (g) => g.touch('penny-frog')
prankStands(
  'Bubble trouble',
  {
    ...here,
    prank: 'bubble-trouble',
    at: [2, 8, 3],
    steps: [
      async (g) => {
        g.touch()
        await g.run(11)
      },
      async (g) => {
        splashes(g)
        await g.run(12)
      },
      ...Array.from({ length: 4 }, () => async (g) => {
        splashes(g)
        await g.run(3)
      }),
    ],
    says: ['plop', 'splash', 'scrub'],
    ends: 40,
  },
  (begin) => {
    it('HG-1702: the fountain is the frog’s but while there is soap or foam', async () => {
      const g = await begin()
      const claims = () => g.probe.games.claims('penny-frog')
      expect(claims()).toBe(false)
      g.touch()
      await g.run(11)
      expect(claims()).toBe(true)
      expect(g.probe.games.claims('cake-tower')).toBe(false)
      await g.run(12)
      g.crew.close()
      await g.run(1)
      expect(claims()).toBe(false)
    }, 30_000)
    it('TG-33: Sophie dares the player, and then says what is next', async () => {
      const g = await begin()
      g.tap('walker3')
      expect(g.crew.said()).toEqual(['Psst! Bet you can’t fill the whole square with bubbles.'])
      g.tap('walker3')
      expect(g.crew.said()).toEqual(['Where would you find some soap?'])
      g.touch()
      await g.run(11)
      g.tap('walker3')
      expect(g.crew.said()).toContain('Soap! Now, where does it go?')
    }, 30_000)
  },
)
prankStands('Copycat door', {
  ...here,
  prank: 'copycat-door',
  at: [-15, 12.5, 4],
  quiet: 60,
  steps: [
    async (g) => {
      g.touch()
      await g.run(5.5)
      expect(g.words.filter((w) => w === 'KNOCK').length).toBeGreaterThan(0)
    },
    async (g) => {
      for (let i = 0; i < 5; i++) {
        g.touch()
        await g.run(0.3)
      }
    },
  ],
  says: ['knock', 'KNOCK', 'Ha ha! You win. My knuckles are tired.'],
})
prankStands('Winking cottage', {
  ...here,
  prank: 'winking-cottage',
  at: [4, 34.5, 2],
  quiet: 60,
  steps: Array.from({ length: 7 }, () => async (g) => {
    g.touch()
    await g.run(0.6)
  }),
  says: ['That’s all of us! Good night, Aster!'],
})
