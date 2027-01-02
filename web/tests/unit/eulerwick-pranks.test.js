// specs/games/w04-compass-point.md CO-801 to CO-805 and CO-1001 to CO-1004, and specs/town-games.md TG-32 to TG-39: Eulerwick's pranks.
import { describe, expect, it, vi } from 'vitest'
import { makeCompassPoint } from '../../src/places/compass-point/compass-point.js'
import { height, inland, SPOTS } from '../../src/places/compass-point/land.js'
import { after, ALL, AWAY, CHEERS, FOUND_US, go, HOPS, NEW as STANDS, SEEN, TEA, watch, WHALE, WHERE } from '../../src/town-games/sneaky-gnome/hops.ts' // prettier-ignore
import { STOPS } from '../../src/places/compass-point/games/sneaky-gnome.js'
import { ends, ENOUGH, hand, LONGEST, NEW, OFF, push, THERE, way, WAYS } from '../../src/town-games/which-way/sign.ts' // prettier-ignore
import { inFull, prankStands } from '../prank-stand.js'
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
/** The flag's stick, as it stands in the town or is carried. */
const HOLDER = [SPOTS.sea.x + 0.27, 0.16, SPOTS.sea.z + 0.2]
const stick = (g) => {
  let found
  g.probe.scene.traverse((o) => {
    if (HOLDER.every((v, i) => Math.abs(o.position.getComponent(i) - v) < 1e-6)) found ??= o
  })
  return found
}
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
    inFull(
      'CO-802: two to four of them come along each time, to where it points and never off the level ground',
      async () => {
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
      },
      30_000,
    )

    inFull.each([5, 9])('CO-802, CO-803: pushed every %i seconds, nobody tells of where it pointed before, and Elijah waits for the cat', async (apart) => {
      const g = await begin()
      for (let i = 0; i < 3; i++) {
        g.touch()
        await g.run(apart)
      }
      await g.run(18)
      const off = WAYS.filter((w) => g.words.includes(OFF[w]))
      expect(off).toEqual(['south', 'west', 'north'])
      off.forEach((w, i) => {
        const next = off[i + 1]
        const meanwhile = g.words.slice(g.words.indexOf(OFF[w]), next && g.words.indexOf(OFF[next]))
        const told = meanwhile.filter((s) => Object.values(THERE).includes(s))
        expect(told, w).toEqual(told.length ? [THERE[w]] : [])
      })
      const cat = g.words.indexOf(THERE.north)
      expect(cat).toBeGreaterThan(0)
      expect(g.words.indexOf('Ha! I’ve just the job for you.')).toBeGreaterThan(cat)
      expect(g.words).toContain('Follow that flag!')
    }, 30_000) // prettier-ignore

    inFull.each([false, true])('CO-803, CO-805: the flag is in its holder, then at AST-3R’s back wherever it goes, and then in its holder again (calm: %s)', async (calm) => {
      const g = await begin({ calm })
      const flag = stick(g)
      const at = () => flag.position.toArray()
      const home = () => at().forEach((v, i) => expect(v).toBeCloseTo(HOLDER[i], 6))
      const wide = () => flag.children.at(-1).scale.x
      const rolled = wide()
      expect(rolled).toBeLessThan(0.2)
      for (let i = 0; i < 3; i++) {
        await shove(g)
        if (i < 2) home()
      }
      for (let i = 0; i < 20 && !g.words.includes('Follow that flag!'); i++) await g.run(0.5)
      await g.run(1)
      g.me.go([-9, -9])
      for (let i = 0; i < 8; i++) {
        await g.run(1)
        // at its back, as AST-3R looks, and no higher than it
        const [x, y, z] = at()
        const [u, v] = [x - g.me.x, z - g.me.z]
        expect(Math.hypot(u, v)).toBeCloseTo(0.42, 2)
        expect(u * Math.sin(g.me.dir) + v * Math.cos(g.me.dir)).toBeLessThan(-0.41)
        expect(y - g.me.y).toBeCloseTo(0.5, 2)
        expect(wide()).toBeCloseTo(1, 2)
      }
      await lead(g)
      for (let i = 0; i < 40 && !g.kept['which-way']; i++) await g.run(1)
      await g.run(2)
      home()
      expect(wide()).toBeCloseTo(rolled, 6)
      // and left alone half way it is there again too
      for (let i = 0; i < 3; i++) await shove(g)
      await g.run(3)
      expect(Math.hypot(at()[0] - HOLDER[0], at()[2] - HOLDER[2])).toBeGreaterThan(0.5)
      g.crew.close()
      await g.run(1)
      home()
    }, 60_000) // prettier-ignore

    inFull(
      'CO-804: they follow in a line, each behind the one before, and stop where AST-3R stops',
      async () => {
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
      },
      40_000,
    )

    inFull(
      'CO-805: nowhere near the sea it is over after a minute and a half all the same, and has been a lovely walk',
      async () => {
        const g = await begin()
        for (let i = 0; i < 3; i++) await shove(g)
        await g.run(LONGEST + 12)
        expect(g.words.at(-1)).toBe('What a lovely walk.')
        expect(g.kept['which-way']).toBe('1')
        g.over()
      },
      40_000,
    )

    inFull(
      'TG-33: Chandra dares the player',
      async () => {
        const g = await begin()
        g.tap('chandra')
        expect(g.crew.said()).toEqual(['Psst! Give the signpost that says “Sea” a little push.'])
      },
      30_000,
    )

    inFull(
      'CO-801: a tap while it is turning is no more, and pushes one after another are enough',
      async () => {
        const g = await begin()
        g.touch()
        await g.run(4)
        for (let i = 0; i < 6; i++) g.touch()
        await g.run(1.5)
        g.touch()
        await g.run(0.1)
        // that was the second and the third
        expect(g.words.filter((w) => Object.values(OFF).includes(w)).length).toBeGreaterThanOrEqual(
          3,
        )
        await g.run(14)
        expect(g.words).toContain('Follow that flag!')
      },
      30_000,
    )
  },
)

describe('The sneaky gnome: its rules', () => {
  const [OUT, IN] = [
    { here: false, way: false },
    { here: true, way: true },
  ]
  it('proof 9, CO-1001: one, two, four and eight hops, and he is at the tea party', () => {
    expect([...HOPS]).toEqual([1, 2, 4, 8])
    let g = STANDS
    const hops = []
    while (g.stop < TEA) {
      const was = after(g.stop)
      g = go(g)
      hops.push(after(g.stop) - was)
    }
    expect(hops).toEqual([...HOPS])
    expect(after(g.stop)).toBe(ALL)
    expect(go(g)).toBe(g)
    expect(WHERE).toHaveLength(TEA + 1)
  })
  it('proof 9, CO-1001: he never goes while he or his way is in view, nor before he has been seen where he stands', () => {
    // never seen: he stays, however long
    expect(watch(STANDS, 999, OUT).stop).toBe(0)
    let g = STANDS
    for (let stop = 0; stop < TEA; stop++) {
      for (let t = 0; t < 30; t += 0.1) expect((g = watch(g, 0.1, IN)).stop).toBe(stop)
      // off the screen, but where he would go to isn't
      for (let t = 0; t < 30; t += 0.1) expect((g = watch(g, 0.1, { here: false, way: true })).stop).toBe(stop) // prettier-ignore
      // away for a moment, and back
      g = watch(watch(g, AWAY * 0.9, OUT), 0.1, IN)
      expect((g = watch(g, AWAY * 0.9, OUT)).stop).toBe(stop)
      expect((g = watch(g, AWAY * 0.2, OUT)).stop).toBe(stop + 1)
      expect(watch(g, 999, OUT).stop).toBe(stop + 1)
    }
    expect(watch(watch(g, SEEN, IN), 999, OUT)).toEqual(g)
  })
})

/** Where he stands, and a look at the sea: long enough for eight hops. */
const gnome = (g) => {
  const { x, z } = g.probe.games.get('sneaky-gnome').live.boxes()[0]
  return [x, z]
}
const stands = (g) => STOPS.findIndex(({ p }) => Math.hypot(gnome(g)[0] - p[0], gnome(g)[1] - p[1]) < 0.01) // prettier-ignore
const look = async (g) => {
  g.touch()
  await g.run(7)
}
const toTea = async (g) => {
  g.touch()
  await g.run(4)
}
prankStands(
  'The sneaky gnome',
  {
    ...{ make: makeCompassPoint, world: 4, town: 'compass-point', stall: 'roads' },
    prank: 'sneaky-gnome',
    at: [3, -44, 0.6],
    steps: [look, look, look, look, toTea],
    says: [WHALE, WHALE, WHALE, WHALE, FOUND_US, CHEERS],
    ends: 20,
    quiet: 120,
  },
  (begin) => {
    inFull(
      'CO-1001, CO-1002: tapped, he goes behind AST-3R’s back; off the screen he goes as well, and never on it',
      async () => {
        const g = await begin()
        const { me } = g
        await g.run(5)
        expect(stands(g)).toBe(0)
        // he stands still at first, and goes while AST-3R looks out to sea
        g.touch()
        await g.run(2)
        expect(stands(g)).toBe(0)
        await g.run(1)
        const [[x, z]] = [gnome(g)]
        const [u, v] = [Math.sin(me.dir) * 8, Math.cos(me.dir) * 8]
        expect(inland(me.x + u, me.z + v)).toBeLessThan(inland(me.x, me.z) - 2)
        expect(u * (x - me.x) + v * (z - me.z)).toBeLessThan(4)
        await g.run(3)
        expect(stands(g)).toBe(1)
        await g.run(20)
        expect(stands(g)).toBe(1)
        // over to the middle of town and back: he has gone on meanwhile
        const back = [me.x, me.z]
        g.me.go([0, 7])
        let sees = true
        let was = 1
        await g.run(18, () => {
          const now = stands(g)
          if (now !== was) expect(sees).toBe(false)
          was = now
          const [a, b] = gnome(g)
          sees = g.crew.inView([a, 0.5, b], 0)
        })
        expect(was).toBe(2)
        expect(sees).toBe(false)
        g.me.go(back)
        await g.run(18)
        expect(stands(g)).toBe(2)
      },
      30_000,
    )

    inFull('CO-1002: a tap while he is busy counts as soon as he isn’t', async () => {
      const g = await begin()
      g.touch()
      await g.run(1)
      g.touch()
      g.touch()
      await g.run(20)
      expect(stands(g)).toBe(2)
    }, 30_000) // prettier-ignore

    inFull('CO-1003, CO-1004: AST-3R wears its hat for half a minute, and with nobody looking he is by his cottage again', async () => {
      const g = await begin()
      for (let i = 0; i < 4; i++) await look(g)
      const seen = () => {
        let n = 0
        g.probe.scene.traverse((o) => {
          const { head } = g.crew.hero
          if (o === head || o.isMesh || !o.visible) return
          let up = o.parent
          while (up && up !== g.crew.hero) up = up.parent
          if (!up && o.position.distanceTo(head.getWorldPosition(o.position.clone())) < 0.35) n++
        })
        return n
      }
      expect(seen()).toBe(0)
      await toTea(g)
      await g.run(6)
      expect(g.kept['sneaky-gnome']).toBe('1')
      expect(seen()).toBe(1)
      expect(stands(g)).toBe(TEA)
      g.me.go([0, 7])
      await g.run(14)
      expect(seen()).toBe(1)
      expect(stands(g)).toBe(0)
      await g.run(20)
      expect(seen()).toBe(0)
    }, 40_000) // prettier-ignore

    inFull('CO-1003: AST-3R only has to come near them, without a tap', async () => {
      const g = await begin()
      for (let i = 0; i < 4; i++) await look(g)
      g.me.go([...SPOTS.tea.from])
      await g.run(12)
      expect(g.words).toContain(FOUND_US)
      expect(g.kept['sneaky-gnome']).toBe('1')
    }, 40_000) // prettier-ignore
  },
)
