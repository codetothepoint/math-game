// specs/games/w04-fairgrounds.md FF-801 to FF-804 and its proof 4, and specs/town-games.md TG-32 to TG-39: Fourfair's prank.
import { describe, expect, it, vi } from 'vitest'
import { makeFairgrounds } from '../../src/places/fairgrounds/fairgrounds.js'
import { ACROBATS } from '../../src/places/fairgrounds/games/acrobats.js'
import { SPOTS } from '../../src/places/fairgrounds/land.js'
import { gap } from '../../src/places/town/parts.js'
import { comers, count, MOST, next, place, say } from '../../src/town-games/how-many/pyramid.ts'
import { prankStands } from '../prank-stand.js'
vi.mock('three', async (real) => (await import('../town-stand.js')).noGraphics(real))

describe('how many in there: its rules', () => {
  const standing = (rows) => ACROBATS.map((_, i) => place(i, rows)).filter(Boolean)
  it('proof 4: after one to four taps there are 1, 3, 6 and 10, each row one shorter than the one below it, and nobody stands on nothing', () => {
    let rows = 0
    const many = []
    for (let tap = 1; tap <= MOST; tap++) {
      rows = next(rows)
      const all = standing(rows)
      many.push(all.length)
      expect(count(rows)).toBe(all.length)
      for (let up = 0; up < rows; up++)
        expect(all.filter((p) => p.up === up), `row ${up} of ${rows}`).toHaveLength(rows - up) // prettier-ignore
      for (const p of all)
        for (const side of p.up ? [-0.5, 0.5] : [])
          expect(all).toContainEqual({ up: p.up - 1, across: p.across + side })
      // it stands in the middle
      expect(all.reduce((sum, p) => sum + p.across, 0)).toBeCloseTo(0, 9)
    }
    expect(many).toEqual([1, 3, 6, 10])
    expect(next(rows)).toBe(0)
    expect(standing(0)).toEqual([])
  })
  it('FF-802: whoever comes goes underneath, the one who came first is always on top, and no two look alike', () => {
    for (let rows = 1; rows <= MOST; rows++) {
      for (const i of comers(rows)) {
        expect(place(i, rows).up).toBe(0)
        expect(place(i, rows - 1)).toBeNull()
      }
      expect(place(0, rows)).toEqual({ up: rows - 1, across: 0 })
    }
    expect(ACROBATS).toHaveLength(count(MOST))
    const looks = ACROBATS.map(({ name, ...look }) => JSON.stringify(look) + (name ? '' : '!'))
    expect(new Set(looks).size).toBe(ACROBATS.length)
    ACROBATS.forEach((a, i) => i && expect(a.shirt).not.toEqual(ACROBATS[i - 1].shirt))
    expect(new Set([0, 1, 2, 3, 4].map(say)).size).toBe(5)
  })
})

const M = SPOTS.mat
/** Everybody who was drawn for the act and is there now. */
const acrobats = (g) =>
  g.probe.scene.children.filter((o) => o.visible && ACROBATS.some((a) => a.name === o.spec?.name))
const tap = (g) => g.touch()
prankStands(
  'How many in there?',
  {
    make: makeFairgrounds,
    world: 4,
    town: 'fairgrounds',
    stall: 'rope',
    prank: 'how-many',
    at: [18.5, 28.4, 3.5],
    steps: [1, 2, 3, 4]
      .map((n) => async (g) => {
        tap(g)
        await g.run(4 + n * 0.5)
        const all = acrobats(g)
        expect(all).toHaveLength(count(n))
        const high = Math.max(...all.map((o) => o.position.y))
        expect(all.filter((o) => o.position.y < 0.05)).toHaveLength(n)
        expect(all.filter((o) => o.position.y > high - 0.1)).toHaveLength(1)
        for (const o of all) expect(Math.hypot(o.position.x - M.x, o.position.z - M.z)).toBeLessThan(M.r) // prettier-ignore
      })
      .concat(async (g) => {
        tap(g)
        await g.run(0.5)
      }),
    says: ['Ta-da!', 'hup!', 'Ta-da!', 'That’s everybody!'],
    quiet: 90,
  },
  (begin) => {
    it('FF-804: they go round the wagon and not through it, and when they have gone nobody is left', async () => {
      const g = await begin()
      for (let i = 0; i < 4; i++) {
        tap(g)
        await g.run(6.5)
      }
      tap(g)
      const wagon = g.probe.town.solids.filter((s) => Math.hypot(s.x - SPOTS.wagon.x, s.z - SPOTS.wagon.z) < 2.5 && s.d > 1.5 && s.w > 1) // prettier-ignore
      expect(wagon.length).toBeGreaterThan(0)
      let left = 10
      await g.run(9, () => {
        for (const o of acrobats(g)) {
          const { x, y, z } = o.position
          if (y < 0.05) for (const s of wagon) expect(gap(s, x, z)).toBeGreaterThan(0.1)
        }
        left = Math.min(left, acrobats(g).length)
      })
      expect(left).toBe(0)
      await g.run(8)
      expect(acrobats(g)).toEqual([])
      expect(g.crew.busy()).toEqual([])
    }, 30_000)
    it('FF-804, TG-39: left alone for a minute they bow and go by themselves, and it isn’t found till all ten have been out', async () => {
      const g = await begin()
      tap(g)
      await g.run(55)
      expect(acrobats(g)).toHaveLength(1)
      await g.run(20)
      expect(g.words).toContain('That’s everybody!')
      expect(acrobats(g)).toEqual([])
      expect(g.crew.busy()).toEqual([])
      expect(g.kept['how-many']).toBeUndefined()
    }, 30_000)
    it('TG-26: a tap while they are still climbing counts as soon as they are up', async () => {
      const g = await begin()
      tap(g)
      await g.run(0.5)
      tap(g)
      tap(g)
      await g.run(9)
      expect(acrobats(g)).toHaveLength(3)
    }, 30_000)
    it('FF-803: two come to look, and clap when there are ten', async () => {
      const g = await begin()
      for (let i = 0; i < 3; i++) {
        tap(g)
        await g.run(6)
      }
      await g.run(14)
      const near = g.folk.filter((w) => w.lent)
      expect(near).toHaveLength(2)
      for (const w of near) {
        expect(Math.hypot(w.x - M.x, w.z - M.z)).toBeGreaterThan(M.r)
        expect(Math.hypot(w.x - M.x, w.z - M.z)).toBeLessThan(M.r + 2)
      }
      expect(g.words).not.toContain('clap')
      tap(g)
      await g.run(6)
      expect(g.words).toContain('clap')
    }, 30_000)
    it('TG-33: Hisako dares the player, and then says what there is to say', async () => {
      const g = await begin()
      g.tap('hisako')
      expect(g.crew.said()).toEqual(['Psst! How many acrobats are in the wagon with the curtain?'])
      tap(g)
      await g.run(4)
      g.tap('hisako')
      expect(g.crew.said()).toContain('I bet there are more in there.')
    }, 30_000)
  },
)
