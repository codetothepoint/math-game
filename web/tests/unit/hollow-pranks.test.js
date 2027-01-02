// specs/games/w09-growth.md GG-801 to GG-806 and its sixth proof, and specs/town-games.md TG-32 to TG-39: Halflife Hollow's prank.
import { describe, expect, it, vi } from 'vitest'
import { makeGrowth } from '../../src/places/growth/growth.js'
import { at, box } from '../../src/places/growth/games/fish-story.js'
import { picture } from '../../src/places/growth/games/fish-picture.js'
import { big, gasp, hearers, MOST, story, WHALE } from '../../src/town-games/fish-story/story.ts'
import { inFull, prankStands } from '../prank-stand.js'
import { opened } from '../town-stand.js'
vi.mock('three', async (real) => (await import('../town-stand.js')).noGraphics(real))

/** So many people, here and there. */
const people = (n) =>
  Array.from({ length: n }, (_, i) => ({ id: i, x: (i * 37) % 23, z: (i * 53) % 31 }))

describe('its rules', () => {
  it('GG-802, GG-803: one, two and four are told, nobody twice, each by somebody of the round before', () => {
    for (let n = MOST; n < 15; n++)
      for (const first of people(n)) {
        const rounds = story(first, people(n).filter((p) => p.id !== first.id)) // prettier-ignore
        expect(rounds.map((r) => r.length)).toEqual([1, 2, 4])
        expect(new Set(rounds.flat().map(({ who }) => who.id)).size).toBe(MOST)
        expect(rounds[0][0]).toEqual({ who: first, by: null })
        for (const i of [1, 2])
          for (const before of rounds[i - 1])
            expect(rounds[i].filter(({ by }) => by === before.who)).toHaveLength(2)
      }
  })
  it('GG-803: whoever tells it, tells the nearest who hasn’t heard it', () => {
    const [a, b, c, d] = [0, 1, 3, 9].map((x) => ({ x, z: 0 }))
    const [, second, third] = story(a, [d, c, b])
    expect(second.map(({ who }) => who)).toEqual([b, c])
    expect(third).toEqual([{ who: d, by: b }])
  })
  it('GG-806: with fewer people all of them are told, and it ends', () => {
    for (let n = 1; n < MOST; n++) {
      const [first, ...others] = people(n)
      const told = story(first, others).flat()
      expect(told).toHaveLength(n)
      expect(new Set(told.map(({ who }) => who)).size).toBe(n)
    }
  })
  it('GG-806: who is about comes first, and then who keeps a shop, until there are seven with the first', () => {
    expect(hearers([1, 2, 3, 4], [5, 6, 7, 8])).toEqual([1, 2, 3, 4, 5, 6])
    expect(hearers([1, 2, 3, 4, 5, 6, 7], [8])).toEqual([1, 2, 3, 4, 5, 6])
    expect(hearers([], [8])).toEqual([8])
  })
  it('GG-802 to GG-804: twice as long to each round as to the one before, and to the third it is a whale', () => {
    expect([0, 1, 2].map(big)).toEqual([2, 4, 8])
    expect([0, 1, 2].map((n) => gasp(big(n)))).toEqual(['THAT big?', 'THAT big?', 'A WHALE?'])
    const long = [1, 2, 4, 8].map((n) => Number(picture(n).getAttribute('width')))
    for (const i of [1, 2, 3]) expect(long[i] / long[i - 1]).toBeCloseTo(2, 5)
    const spouts = [1, 2, 4, 8].map((n) => picture(n).innerHTML.includes('#6fb8c6'))
    expect(spouts).toEqual([false, false, false, true])
    expect(WHALE).toBe(8)
  })
})

/** How big the fish is in each of the bubbles that are up, in turn, as the real one's length. */
const thoughts = () =>
  [...document.getElementById('host').shadowRoot.querySelectorAll('.think svg')].map((e) =>
    Math.round(Number(e.getAttribute('width')) / 11),
  )
const near = (g) =>
  g.folk
    .filter((w) => w.plan && w.id !== 'kiyoshi' && w.fig.visible && !w.at)
    .sort((a, b) => Math.hypot(a.x - g.me.x, a.z - g.me.z) - Math.hypot(b.x - g.me.x, b.z - g.me.z))
const fish = async (g) => {
  g.touch()
  await g.run(7)
}
const tellSomeone = async (g) => {
  g.tap(near(g)[0].id)
  await g.run(4)
}
prankStands(
  'The fish story',
  {
    ...{ make: makeGrowth, world: 9, town: 'growth', stall: 'timber', prank: 'fish-story' },
    at: [15, -14.5, 0],
    steps: [fish, tellSomeone, (g) => g.run(12), (g) => g.run(10)],
    says: ['A WHALE?', 'plip', 'Ha ha!', /^It WAS bigger when I.told.it\.$/, 'Hello, little fish!'],
    ends: 45,
  },
  (begin) => {
    inFull(
      'GG-801 to GG-805: one, then two, then four picture it, each twice as big, and all come to see and stand with room',
      async () => {
        const g = await begin()
        await fish(g)
        expect(thoughts()).toEqual([1])
        g.tap(near(g)[0].id)
        const most = { 2: 0, 4: 0, 8: 0 }
        let ring = []
        await g.run(50, () => {
          const now = thoughts()
          for (const n of [2, 4, 8]) most[n] = Math.max(most[n], now.filter((m) => m === n).length)
          if (g.crew.said().includes('plip')) ring = g.folk.filter((w) => w.lent && w.plan === null && Math.hypot(w.x - box.x, w.z - box.z) < 5).map((w) => [w.x, w.z, w.id]) // prettier-ignore
        })
        expect(most).toEqual({ 2: 1, 4: 2, 8: 4 })
        expect(ring.length).toBeGreaterThanOrEqual(4)
        for (const [x, z, id] of ring) {
          // nobody is in front of the fish
          expect(Math.abs(Math.atan2(x - box.x, z - box.z)), id).toBeGreaterThan(0.6)
          for (const [u, v, other] of ring)
            if (other !== id) expect(Math.hypot(u - x, v - z), `${id}, ${other}`).toBeGreaterThan(1)
        }
        expect(Math.hypot(at.x - box.x, at.z - box.z)).toBeLessThan(1)
      },
      30_000,
    )

    inFull(
      'GG-801: AST-3R has the tiny fish in mind for as long as it can still be told, and no longer',
      async () => {
        const g = await begin()
        await fish(g)
        for (let i = 0; i < 3; i++) {
          await g.run(80)
          expect(g.crew.busy()).toEqual(['fish-story'])
          expect(thoughts()).toEqual([1])
          g.touch()
        }
        await g.run(95)
        expect(g.crew.busy()).toEqual([])
        expect(thoughts()).toEqual([])
      },
      30_000,
    )

    inFull(
      'GG-803, TG-35: a screen reader is told once a round who pictures it, and how big',
      async () => {
        const g = await begin()
        await fish(g)
        const heard = document.getElementById('host').shadowRoot.querySelector('#heard'),
          told = []
        g.tap(near(g)[0].id)
        await g.run(25, () => {
          const now = heard.textContent
          if (/picture/.test(now) && told.at(-1) !== now) told.push(now)
        })
        const name = '[^ ,]+'
        expect(told).toHaveLength(3)
        expect(told[0]).toMatch(new RegExp(`^${name} pictures the fish twice as big\\.$`))
        expect(told[1]).toMatch(new RegExp(`^${name} and ${name} picture the fish twice as big again\\.$`)) // prettier-ignore
        expect(told[2]).toMatch(new RegExp(`^${name}, ${name}, ${name} and ${name} picture a whale\\.$`)) // prettier-ignore
      },
      30_000,
    )

    inFull(
      'GG-803: on a small phone, held either way, a whale is smaller, and nobody who pictures one is right behind another',
      async () => {
        const whales = () => [...document.getElementById('host').shadowRoot.querySelectorAll('.think svg')].filter((e) => e.getAttribute('viewBox') === '0 0 100 88') // prettier-ignore
        for (const [w, h] of [
          [844, 390],
          [390, 844],
        ])
          for (const [x, z] of [
            [16.5, -15.5],
            [13.5, -17],
            [19, -16.5],
            [15, -14.5],
          ]) {
            vi.stubGlobal('innerWidth', w)
            vi.stubGlobal('innerHeight', h)
            const g = await begin({ at: [x, z, 0] })
            await fish(g)
            g.tap(near(g)[0].id)
            for (let i = 0; i < 300 && !whales().length; i++) await g.run(0.1)
            await g.run(0.5)
            for (const e of whales()) expect(Number(e.getAttribute('width'))).toBe(66)
            const over = whales().map((e) => Number(e.parentElement.style.transform.match(/-?[\d.]+(?=px)/)[0])) // prettier-ignore
            const heads = g.folk
              .filter((f) => f.lent && !f.path.length)
              .map((f) => g.probe.onScreen(f.x, f.y + 2.45, f.z).x)
              .filter((at) => over.some((a) => Math.abs(a - at) < 12))
              .sort((a, b) => a - b)
            heads.slice(1).forEach((at, i) => expect(at - heads[i], `${w} by ${h} at ${x}, ${z}`).toBeGreaterThan(45)) // prettier-ignore
            opened().stop()
            document.body.innerHTML = '<div id="host"></div>'
          }
        await begin()
      },
      60_000,
    )

    inFull(
      'GG-802: a beep near somebody tells them as well, and before there is a fish to tell of it is only a beep',
      async () => {
        const g = await begin()
        const ynes = g.folk.find((w) => w.id === 'culture')
        const go = async () => {
          g.me.go([ynes.x + 1.6, ynes.z + 0.6])
          await g.run(9)
        }
        await go()
        g.beep()
        await g.run(1)
        expect(g.crew.busy()).toEqual([])
        await fish(g)
        g.beep()
        await g.run(1)
        expect(thoughts()).toContain(2)
      },
      30_000,
    )

    inFull(
      'TG-33: Kiyoshi dares the player, and then says what is next',
      async () => {
        const g = await begin()
        const says = () => {
          g.tap('kiyoshi')
          return g.crew.said()
        }
        expect(says()).toContain('Psst! Seen the fish in the basin? Go and tell someone.')
        await fish(g)
        expect(says()).toContain('Now tell someone. Anyone!')
      },
      30_000,
    )

    inFull(
      'GG-804: with AST-3R off somewhere else they don’t wait for it for long',
      async () => {
        const g = await begin()
        await fish(g)
        g.tap(near(g)[0].id)
        g.me.go([...g.probe.town.stalls.timber.stand])
        for (let i = 0; i < 70 && !g.kept['fish-story']; i++) await g.run(1)
        expect(g.kept['fish-story']).toBe('1')
      },
      30_000,
    )
  },
)
