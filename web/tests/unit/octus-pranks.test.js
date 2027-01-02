// specs/games/w04-hearthbake.md HG-1701 to HG-1904, and specs/town-games.md TG-32 to TG-39: Octus Valley's pranks.
import { describe, expect, it, vi } from 'vitest'
import { makeHearthbake } from '../../src/places/hearthbake/hearthbake.js'
import { COTTAGES, PLAZA } from '../../src/places/hearthbake/town.js'
import { full, lookers, NEW, ORDER, splash, STONES, take } from '../../src/town-games/bubble-trouble/bubbles.ts' // prettier-ignore
import { answer, gap, LAST_GO, TOO_MANY } from '../../src/town-games/copycat-door/knocks.ts'
import * as pizza from '../../src/town-games/pizza-thief/slices.ts'
import { lit, next, say } from '../../src/town-games/winking-cottage/lights.ts'
import { inFull, prankStands } from '../prank-stand.js'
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
  it('Proof 20: eight again after every slice, seven eighths as much; none while she looks; the fourth is the pepper’s', () => {
    let p = pizza.WHOLE
    for (let n = 1; n <= pizza.LAST; n++) {
      expect(pizza.take(p, true)).toBe(p)
      const was = pizza.left(p)
      expect(pizza.hot(p), `${n}`).toBe(n === 4)
      p = pizza.take(p, false)
      expect(p.taken).toBe(n)
      if (n === 4) break
      expect(p.slices).toBe(7)
      // not before it has been cut again
      expect(pizza.take(p, false)).toBe(p)
      p = pizza.cut(p)
      expect(p.slices).toBe(8)
      expect(pizza.left(p)).toBeCloseTo((was * 7) / 8)
      expect(pizza.wide(p) ** 2).toBeCloseTo(pizza.left(p))
    }
    expect(pizza.over(p)).toBe(true)
    expect(pizza.take(p, false)).toBe(p)
  })
})

const splashes = (g) => g.touch('penny-frog')
/** The soap is fetched and tossed in, and then splashed at until so many stones have foam. */
const foam = async (g, stones) => {
  g.touch()
  await g.run(11)
  splashes(g)
  await g.run(12)
  for (let n = 1; n < stones; n *= 2) {
    splashes(g)
    await g.run(3)
  }
}
const named = (g, id) => g.folk.find((w) => w.id === id)
const live = (g, id) => g.probe.games.get(id).live
/** These were said, in this order, whatever came between. */
const inOrder = (g, lines) => expect(g.words.filter((w) => lines.includes(w))).toEqual(lines)
/** What the winking cottage shows: its panes, by how high they are, and its door. */
const cottage = (g) => {
  let house
  g.probe.scene.traverse((o) => {
    if (o.position.x === COTTAGES.winking.x && o.position.z === COTTAGES.winking.z) house ??= o
  })
  const [hole, leaf, ...panes] = house.children
  const walls = [0.85, 0.9, 2.62].map((y) => panes.filter((p) => p.position.y === y))
  return {
    lit: () => walls.map((some) => some.every((p) => p.visible)),
    waving: () => panes.every((p) => p.children.at(-1).children.at(-1).visible),
    shut: () => !hole.visible && leaf.rotation.y === 0,
  }
}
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
    inFull(
      'HG-1702: the fountain is the frog’s but while there is soap or foam',
      async () => {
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
      },
      30_000,
    )
    inFull(
      'TG-33: Sophie dares the player, and then says what is next',
      async () => {
        const g = await begin()
        g.tap('walker3')
        expect(g.crew.said()).toEqual(['Psst! Bet you can’t fill the whole square with bubbles.'])
        g.tap('walker3')
        expect(g.crew.said()).toEqual(['Where would you find some soap?'])
        g.touch()
        await g.run(11)
        g.tap('walker3')
        expect(g.crew.said()).toContain('Soap! Now, where does it go?')
      },
      30_000,
    )
    inFull(
      'HG-1704, HG-1705: from four on people come and stop where the foam ends; the square is full, Hypatia scrubs AST-3R, and everybody goes back',
      async () => {
        const g = await begin()
        const come = () => g.folk.filter((w) => w.lent && !['walker3', 'pizza'].includes(w.id)),
          far = (w) => Math.hypot(w.x - PLAZA.x, w.z - PLAZA.z)
        g.touch()
        await g.run(11, () => expect(come()).toEqual([]))
        // Sophie has words of her own, if she is about when it starts (TG-37)
        g.me.go([2.2, 3.3])
        await g.run(12, () => expect(come()).toEqual([]))
        for (let i = 0; i < 60 && !g.crew.person('walker3'); i++) await g.run(1)
        splashes(g)
        await g.run(5, () => expect(come()).toEqual([]))
        splashes(g)
        await g.run(4, () => expect(come()).toEqual([]))
        for (const most of [2, 4]) {
          splashes(g)
          await g.run(14)
          expect(come().length).toBeGreaterThan(0)
          expect(come().length).toBeLessThanOrEqual(most)
          for (const w of come()) {
            expect(w.path, `${w.id} has stopped`).toEqual([])
            // the foam ends three and a half from the middle
            expect(far(w), `${w.id} is off the foam`).toBeGreaterThan(4)
            expect(far(w), `${w.id} is by the foam`).toBeLessThan(6)
          }
        }
        expect(g.words).toContain('Half the square!')
        const came = come(),
          hypatia = named(g, 'pizza'),
          [x, z] = [hypatia.x, hypatia.z]
        let away = 0
        splashes(g)
        await g.run(40, () => (away = Math.max(away, Math.hypot(hypatia.x - x, hypatia.z - z))))
        inOrder(g, [
          'It’s working! Splash it again!',
          'Half the square!',
          'The WHOLE square! You did it!',
          'Who else wants a bubble bath?',
          'BEEP!',
          'There. Squeaky clean.',
        ])
        const at = (w) => g.words.indexOf(w)
        expect(at('scrub')).toBeGreaterThan(at('BEEP!'))
        expect(at('scrub')).toBeLessThan(at('There. Squeaky clean.'))
        expect(away, 'Hypatia comes over').toBeGreaterThan(2)
        g.over()
        g.home()
        // they are off on their own way again
        expect(came.every((w) => w.plan)).toBe(true)
        expect(came.some((w) => far(w) > 6)).toBe(true)
      },
      30_000,
    )
    inFull(
      'HG-1705: with AST-3R far off by the time the square is full, Hypatia looks at the bubbles, and nobody is scrubbed',
      async () => {
        const g = await begin()
        await foam(g, 8)
        splashes(g)
        await g.run(0.3)
        g.me.go([...g.probe.town.stalls.fabric.stand])
        await g.run(40)
        expect(g.kept['bubble-trouble']).toBe('1')
        inOrder(g, ['The WHOLE square! You did it!', 'Look at all these bubbles!'])
        for (const w of ['Who else wants a bubble bath?', 'scrub', 'There. Squeaky clean.'])
          expect(g.words).not.toContain(w)
        g.over()
        g.home()
      },
      30_000,
    )
    inFull(
      'HG-1706: left alone with the soap, or with foam, the soap is back on the tub',
      async () => {
        const g = await begin()
        for (const stones of [0, 4]) {
          if (stones) await foam(g, stones)
          else {
            g.touch()
            await g.run(11)
          }
          await g.run(60)
          expect(g.crew.busy()).toEqual(['bubble-trouble'])
          await g.run(32)
          expect(g.crew.busy()).toEqual([])
          // nothing but the tub is there to tap, and the soap is on it
          expect(live(g, 'bubble-trouble').boxes()).toHaveLength(1)
          expect(g.probe.games.claims('penny-frog')).toBe(false)
          expect(live(g, 'bubble-trouble').touch(g.me)).toMatch(/fetch the soap from the washtub/)
          await g.run(11)
          g.crew.close()
        }
      },
      30_000,
    )
    inFull(
      'Proof 17: after any taps on the soap, the fountain and Sophie, in any order, there is a way on to the end',
      async () => {
        const g = await begin()
        let seed = 17
        const upTo = (n) => (seed = (seed * 16807) % 2147483647) % n
        /** The frog's own tap sends AST-3R round to the frog. */
        const fountain = () => {
          if (!g.probe.games.claims('penny-frog'))
            g.me.go([...g.probe.games.get('penny-frog').stand])
        }
        const taps = [() => g.touch(), fountain, () => g.tap('walker3')],
          reached = new Set()
        for (let go = 0; go < 10; go++) {
          const did = []
          for (let i = 3 + upTo(12); i > 0; i--) {
            const which = upTo(4),
              secs = [0.2, 1, 3, 9][upTo(4)]
            did.push(`${['soap', 'fountain', 'Sophie', 'nothing'][which]} ${secs}`)
            taps[which]?.()
            await g.run(secs)
          }
          // it takes taps at a place more for each stone with foam
          reached.add(live(g, 'bubble-trouble').boxes().length)
          delete g.kept['bubble-trouble']
          // from here whatever is the next thing to tap, until it is done
          for (let i = 0; i < 45 && !g.kept['bubble-trouble']; i++) {
            if (!g.probe.games.claims('penny-frog')) g.touch()
            await g.run(2)
          }
          expect(g.kept['bubble-trouble'], `go ${go}: ${did.join(', ')}`).toBe('1')
        }
        expect(reached.size, 'it was left at many different points').toBeGreaterThan(3)
      },
      40_000,
    )
  },
)
prankStands(
  'Copycat door',
  {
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
  },
  (begin) => {
    inFull(
      'HG-1804: a tap while it is answering makes AST-3R wait, and then it can go on',
      async () => {
        const g = await begin()
        const mood = vi.spyOn(g.crew.hero, 'setMood')
        /** How many knocks there have been, AST-3R's and those from inside. */
        const knocks = () => g.heard.filter((s) => s === '(knock)').length
        g.touch()
        await g.run(5)
        for (let i = 0; i < 40 && !g.words.includes('KNOCK'); i++) await g.run(0.1)
        // three more, and six come back; in the middle of them it is tapped again
        await g.run(2)
        const before = knocks()
        for (let i = 0; i < 3; i++) {
          g.touch()
          await g.run(0.3)
        }
        expect(knocks()).toBe(before + 3)
        while (knocks() < before + 5) await g.run(0.1)
        const stood = [g.me.x, g.me.z]
        mood.mockClear()
        for (let i = 0; i < 2; i++) {
          g.touch()
          await g.run(0.2)
        }
        expect(mood.mock.calls.map(([m]) => m)).toEqual(['curious', 'curious'])
        await g.run(3)
        expect(knocks(), 'the answer is as long as it was to be').toBe(before + 3 + 6)
        expect([g.me.x, g.me.z]).toEqual(stood)
        expect(g.crew.busy()).toEqual(['copycat-door'])
        // and on: the next go, and then the fourth, which is the last
        for (let i = 0; i < 2; i++) {
          g.touch()
          await g.run(3)
        }
        await g.run(15)
        expect(g.kept['copycat-door']).toBe('1')
        expect(g.words).toContain('Ha ha! You win. My knuckles are tired.')
      },
      30_000,
    )
  },
)
prankStands(
  'Winking cottage',
  {
    ...here,
    prank: 'winking-cottage',
    at: [4, 34.5, 2],
    quiet: 60,
    steps: Array.from({ length: 7 }, () => async (g) => {
      g.touch()
      await g.run(0.6)
    }),
    says: ['That’s all of us! Good night, Aster!'],
  },
  (begin) => {
    inFull(
      'HG-1903, HG-1904: with AST-3R far off all three light up and wave, a girl says good night, and they go out one after another',
      async () => {
        const g = await begin({ at: [2, 8, 3] })
        const { lit, waving, shut } = cottage(g),
          stood = [g.me.x, g.me.z]
        for (let n = 1; n <= 7; n++) {
          g.touch()
          expect(lit().map(Number), `${n}`).toEqual([n & 1, (n >> 1) & 1, (n >> 2) & 1])
          await g.run(0.5)
          expect(waving()).toBe(false)
        }
        const seen = []
        await g.run(14, () => {
          const now = lit().filter(Boolean).length + (waving() ? ' waving' : '') + (shut() ? '' : ' open') // prettier-ignore
          if (seen.at(-1) !== now) seen.push(now)
        })
        expect(seen).toEqual(['3', '3 waving', '3 waving open', '3', '2', '1', '0'])
        expect(g.words.filter((w) => w.startsWith('That’s'))).toHaveLength(1)
        expect(g.kept['winking-cottage']).toBe('1')
        expect([g.me.x, g.me.z]).toEqual(stood)
      },
      30_000,
    )
    inFull(
      'HG-1904: left alone for a minute, the lights go out',
      async () => {
        const g = await begin()
        const { lit } = cottage(g)
        for (let i = 0; i < 5; i++) g.touch()
        await g.run(58)
        expect(lit()).toEqual([true, false, true])
        await g.run(4)
        expect(lit()).toEqual([false, false, false])
        expect(live(g, 'winking-cottage').touch(g.me)).toBe('There is a light by the door.')
        expect(g.kept['winking-cottage']).toBeUndefined()
      },
      30_000,
    )
  },
)

/** Waits until Hypatia hums (or, once she has laid the pepper on it, hums loudly), and takes a slice. */
const steal = async (g) => {
  const humming = () => g.crew.said().some((w) => /♪|♫/.test(w))
  for (let i = 0; i < 300 && !humming(); i++) await g.run(0.1)
  const munched = () => g.heard.filter((s) => s === '(munch)').length,
    before = munched()
  for (let i = 0; i < 20 && munched() === before; i++) {
    g.touch()
    await g.run(2)
  }
  expect(munched()).toBe(before + 1)
  await g.run(7)
}
prankStands(
  'The pizza thief',
  {
    ...here,
    prank: 'pizza-thief',
    at: [-2.2, -11, 4],
    steps: [steal, steal, steal, steal],
    says: [
      'Munch!',
      'Five, six, seven… seven?',
      'There. Eight.',
      'Is my pizza shrinking?',
      'And this one’s mine.',
      'TOOT!',
      'Oh! That was mine.',
      'I like it HOT!',
      'Next time, just ask.',
      'Who’s hungry?',
    ],
  },
  (begin) => {
    inFull(
      'HG-2002: while she looks AST-3R looks at the sky, and nothing is taken',
      async () => {
        const g = await begin()
        for (let i = 0; i < 200 && !g.crew.said().includes('♪'); i++) await g.run(0.1)
        // she has hummed her last note of these, and turned round
        for (let quiet = 0; quiet < 13; quiet++) {
          if (g.crew.said().length) quiet = 0
          await g.run(0.1)
        }
        g.touch()
        await g.run(0.8)
        expect(g.words).toContain('Mm-hm?')
        expect(g.words).not.toContain('Munch!')
        await steal(g)
        expect(g.words).toContain('Munch!')
      },
      30_000,
    )
    inFull(
      'HG-2004: with AST-3R far off when the pepper tells, the story goes on to its end without it',
      async () => {
        const g = await begin()
        for (let i = 0; i < 3; i++) await steal(g)
        for (let i = 0; i < 300 && !g.crew.said().some((w) => /♫/.test(w)); i++) await g.run(0.1)
        g.touch()
        await g.run(0.6)
        g.me.go([...g.probe.town.stalls.fabric.stand])
        await g.run(40)
        expect(g.kept['pizza-thief']).toBe('1')
        inOrder(g, ['TOOT!', 'Oh! That was mine.', 'Who’s hungry?'])
        g.over()
        g.home()
      },
      30_000,
    )
    inFull(
      'TG-37: while Hypatia is at the square for the bubbles, her pizza is left alone',
      async () => {
        const g = await begin()
        named(g, 'pizza').lent = {}
        g.touch()
        await g.run(6)
        expect(g.words).not.toContain('Munch!')
        named(g, 'pizza').lent = null
        await g.run(3)
        expect(g.crew.busy()).toEqual([])
      },
      30_000,
    )
  },
)
