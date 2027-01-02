// specs/games/w04-fairgrounds.md FF-801 to FF-804, FF-1001 to FF-1005 and its proofs 4 and 7, and specs/town-games.md TG-32 to TG-39:
// Fourfair's pranks.
import { describe, expect, it, vi } from 'vitest'
import { makeFairgrounds } from '../../src/places/fairgrounds/fairgrounds.js'
import { ACROBATS } from '../../src/places/fairgrounds/games/acrobats.js'
import { SPOTS, YAW } from '../../src/places/fairgrounds/land.js'
import { gap } from '../../src/places/town/parts.js'
import { comers, count, MOST, next, place, say } from '../../src/town-games/how-many/pyramid.ts'
import { FOOT, UP } from '../../src/places/fairgrounds/games/pumpkin-pump.js'
import * as pumpkin from '../../src/town-games/pumpkin-pump/pumpkin.ts'
import { inFull, prankStands } from '../prank-stand.js'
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
/** What a screen reader was told last. */
const heard = () => document.getElementById('host').shadowRoot.getElementById('heard').textContent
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
    inFull(
      'FF-804: they go round the wagon and not through it, and when they have gone nobody is left',
      async () => {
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
      },
      30_000,
    )
    inFull(
      'FF-804, TG-39: left alone for a minute they bow and go by themselves, and it isn’t found till all ten have been out',
      async () => {
        const g = await begin()
        tap(g)
        await g.run(55)
        expect(acrobats(g)).toHaveLength(1)
        await g.run(20)
        expect(g.words).toContain('That’s everybody!')
        expect(acrobats(g)).toEqual([])
        expect(g.crew.busy()).toEqual([])
        expect(g.kept['how-many']).toBeUndefined()
      },
      30_000,
    )
    inFull(
      'TG-26: a tap while they are still climbing counts as soon as they are up',
      async () => {
        const g = await begin()
        tap(g)
        await g.run(0.5)
        tap(g)
        tap(g)
        expect(heard()).not.toContain(say(2))
        // and a screen reader is told when it does
        let told = 0
        await g.run(9, () => {
          if (!told && heard().includes(say(2))) told = acrobats(g).length
        })
        expect(told).toBeGreaterThan(0)
        expect(told).toBeLessThan(3)
        expect(acrobats(g)).toHaveLength(3)
      },
      30_000,
    )
    inFull(
      'FF-804: a bow they take by themselves is told to a screen reader',
      async () => {
        const g = await begin()
        tap(g)
        let told = false
        await g.run(70, () => (told ||= heard().includes(say(0))))
        expect(told).toBe(true)
      },
      30_000,
    )
    inFull(
      'FF-803: AST-3R rolls out of the acrobats’ way to where it sees well, and stays where it is when it isn’t in it',
      async () => {
        const g = await begin()
        const start = [g.me.x, g.me.z]
        const door = [SPOTS.wagon.x + Math.sin(SPOTS.wagon.a) * 2.3, SPOTS.wagon.z + Math.cos(SPOTS.wagon.a) * 2.3] // prettier-ignore
        // clear of it all, it stays
        tap(g)
        await g.run(6)
        expect([g.me.x, g.me.z]).toEqual(start)
        // between the plank and the mat it is in the way
        Object.assign(g.me, { x: (door[0] + M.x) / 2, z: (door[1] + M.z) / 2 + 0.6, path: [] })
        tap(g)
        await g.run(5)
        const [dx, dz] = [g.me.x - M.x, g.me.z - M.z]
        // before the mat, on the side it is looked at from
        expect(dx * Math.sin(YAW) + dz * Math.cos(YAW)).toBeGreaterThan(M.r + 1)
        expect(Math.abs(dx * Math.cos(YAW) - dz * Math.sin(YAW))).toBeLessThan(1)
        expect(acrobats(g)).toHaveLength(3)
      },
      30_000,
    )
    inFull(
      'FF-803: each of the two who look on goes to the place that is nearest to them',
      async () => {
        const aside = (w) => (w.x - M.x) * Math.cos(YAW) - (w.z - M.z) * Math.sin(YAW)
        for (const side of [1, -1]) {
          const g = await begin()
          tap(g)
          await g.run(5)
          const two = g.folk
            .filter((w) => w.plan && !w.busy && !w.lent && w.id !== 'hisako')
            .slice(0, 2)
          // the nearer of them is on one side of the mat, and then on the other
          two.forEach((w, i) => {
            const [u, v] = [(i ? -3.4 : 3.2) * side, 4.2 + i * 0.3]
            w.x = M.x + u * Math.cos(YAW) + v * Math.sin(YAW)
            w.z = M.z - u * Math.sin(YAW) + v * Math.cos(YAW)
            Object.assign(w, { path: [], hold: 9 })
          })
          tap(g)
          await g.run(12)
          expect(two.every((w) => w.lent)).toBe(true)
          expect(Math.sign(aside(two[0]))).toBe(side)
          expect(Math.sign(aside(two[1]))).toBe(-side)
          expect(Math.abs(aside(two[0]) - aside(two[1]))).toBeGreaterThan(3)
        }
      },
      60_000,
    )
    inFull(
      'FF-803: two come to look, and clap when there are ten',
      async () => {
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
      },
      30_000,
    )
    inFull(
      'TG-33: Hisako dares the player, and then says what there is to say',
      async () => {
        const g = await begin()
        g.tap('hisako')
        expect(g.crew.said()).toEqual([
          'Psst! How many acrobats are in the wagon with the curtain?',
        ])
        tap(g)
        await g.run(4)
        g.tap('hisako')
        expect(g.crew.said()).toContain('I bet there are more in there.')
      },
      30_000,
    )
  },
)

describe('pump up the pumpkin: its rules', () => {
  it('proof 7: a puff counts only while Luther is away, each is one foot, the fourth lifts it, and there is no fifth', () => {
    let puffs = 0
    for (let n = 1; n <= pumpkin.MOST; n++) {
      expect(pumpkin.puff(puffs, false)).toBe(puffs)
      expect(pumpkin.floats(puffs)).toBe(false)
      puffs = pumpkin.puff(puffs, true)
      expect(pumpkin.feet(puffs)).toBe(pumpkin.OWN + n)
      // it is drawn as high as that, and never higher than it is wide by much
      const { high, wide } = pumpkin.size(pumpkin.feet(puffs))
      expect(high * pumpkin.OWN).toBeCloseTo(pumpkin.OWN + n, 9)
      expect(wide).toBeGreaterThan(1)
      expect(wide).toBeLessThan(high)
      // what Luther says is what the pole does, as long as it stands beside it
      if (n < pumpkin.MOST) expect(pumpkin.SAID[pumpkin.feet(puffs)].toLowerCase()).toContain(['five', 'six', 'seven'][n - 1]) // prettier-ignore
    }
    expect(pumpkin.floats(puffs)).toBe(true)
    expect(pumpkin.puff(puffs, true)).toBe(puffs)
    expect(pumpkin.size(pumpkin.OWN)).toEqual({ high: 1, wide: 1 })
  })
})

const P = SPOTS.pumpkin
const fair = { make: makeFairgrounds, world: 4, town: 'fairgrounds' }
const puffed = (secs) => async (g) => {
  g.touch('pumpkin-pump')
  await g.run(secs)
}
prankStands(
  'Pump up the pumpkin',
  {
    ...fair,
    stall: 'science',
    prank: 'pumpkin-pump',
    at: [20.6, -21.4, 3],
    steps: [puffed(14), puffed(10.5), puffed(10.5), puffed(2)],
    says: [
      'Watch my pumpkin for me, Aster?',
      'Pffff!',
      'Five feet! That’s one more!',
      'Pffff!',
      'SIX?',
      'Pffff!',
      'SEVEN! What did I feed you?',
      'Pffff!',
      'Ooooh!',
      'First prize for the highest pumpkin!',
      'Pfffff…',
      'There, there. What a day you’ve had.',
    ],
    ends: 30,
  },
  (begin) => {
    const luther = (g) => g.folk.find((w) => w.id === 'luther')
    const how = (g) => g.probe.town.pumpkin
    /** In feet, as it is drawn. */
    const feet = (g) => how(g).scale.y * pumpkin.OWN
    inFull(
      'FF-1001, FF-1002: with Luther beside it AST-3R only waits, and it is a puff as soon as Luther is off; drawn as high as the pole says, and back to its own size',
      async () => {
        const g = await begin()
        const { x, z } = luther(g)
        expect(Math.hypot(x - P.x, z - P.z)).toBeLessThan(3.6)
        g.touch()
        await g.run(3, () => expect(g.words).not.toContain('Pffff!'))
        expect(feet(g)).toBeCloseTo(4, 6)
        for (const high of [5, 6, 7]) {
          for (let i = 0; i < 300 && !g.crew.said().includes(pumpkin.SAID[high]); i++) {
            // it never grows under Luther's eyes
            const before = feet(g)
            await g.run(0.1)
            if (g.crew.said().includes('Pffff!') && before < high - 0.9)
              expect(Math.hypot(luther(g).x - P.x, luther(g).z - P.z)).toBeGreaterThan(3.3)
          }
          expect(feet(g)).toBeCloseTo(high, 1)
          expect(how(g).scale.y * P.h * 0.94).toBeCloseTo(high * FOOT, 1)
          // asked for while Luther is there, it waits
          g.touch()
          await g.run(0.5)
          expect(feet(g)).toBeCloseTo(high, 1)
        }
        for (
          let i = 0;
          i < 300 && !g.crew.said().includes('First prize for the highest pumpkin!');
          i++
        )
          await g.run(0.1)
        await g.run(3)
        expect(how(g).position.y).toBeGreaterThan(UP - 0.1)
        expect(feet(g)).toBeCloseTo(8, 1)
        for (let i = 0; i < 60 && g.crew.busy().length; i++) await g.run(1)
        await g.run(4)
        expect(how(g).position.y).toBeCloseTo(0, 2)
        expect(feet(g)).toBeCloseTo(4, 2)
        expect(how(g).rotation.y).toBeCloseTo(0, 1)
      },
      60_000,
    )
    inFull(
      'FF-1001: sent away after a puff, AST-3R comes back to the pump for the next tap',
      async () => {
        const g = await begin()
        g.touch()
        for (let i = 0; i < 300 && feet(g) < 4.9; i++) await g.run(0.1)
        g.me.path = []
        Object.assign(g.me, { x: 24, z: -16 })
        await g.run(1)
        g.touch()
        for (let i = 0; i < 400 && feet(g) < 5.9; i++) await g.run(0.1)
        expect(feet(g)).toBeCloseTo(6, 1)
      },
    )
    inFull(
      'FF-1005: with air in it a tap on the pumpkin is a puff, and without the inchworm goes as ever',
      async () => {
        const g = await begin()
        expect(g.probe.games.claims('inchworm')).toBe(false)
        g.touch('inchworm')
        expect(g.kept.inchworm).toBe('1')
        delete g.kept.inchworm
        g.touch()
        await g.run(13)
        expect(feet(g)).toBeCloseTo(5, 1)
        g.touch('inchworm')
        await g.run(3)
        expect(feet(g)).toBeCloseTo(6, 1)
        expect(g.kept.inchworm).toBeUndefined()
        g.crew.close()
        await g.run(8)
        expect(feet(g)).toBeCloseTo(4, 2)
        g.touch('inchworm')
        expect(g.kept.inchworm).toBe('1')
      },
      30_000,
    )
    inFull(
      'TG-37: with Luther somewhere indoors it is done without them, and is found all the same',
      async () => {
        const g = await begin()
        luther(g).inside = true
        for (let i = 0; i < 4; i++) {
          luther(g).inside = true
          g.touch()
          await g.run(4)
        }
        expect(g.words.filter((w) => w === 'Pffff!')).toHaveLength(4)
        await g.run(33)
        expect(g.kept['pumpkin-pump']).toBe('1')
        expect(g.crew.busy()).toEqual([])
      },
      30_000,
    )
    inFull(
      'TG-39: gone into a stall while it floats, with its prize, it is found as well',
      async () => {
        const g = await begin()
        for (let i = 0; i < 4; i++) await puffed(i ? 10.5 : 14)(g)
        expect(g.words).toContain('First prize for the highest pumpkin!')
        expect(g.kept['pumpkin-pump']).toBeUndefined()
        g.crew.close()
        expect(g.kept['pumpkin-pump']).toBe('1')
      },
      30_000,
    )
    inFull(
      'TG-36: AST-3R sent somewhere else before Luther is off gives no puff from there',
      async () => {
        const g = await begin()
        g.touch()
        await g.run(2.5)
        g.me.go([14, -18])
        await g.run(12)
        expect(g.words).not.toContain('Pffff!')
        expect(feet(g)).toBeCloseTo(4, 6)
        g.touch()
        await g.run(9)
        expect(g.words).toContain('Pffff!')
      },
      30_000,
    )
  },
)
