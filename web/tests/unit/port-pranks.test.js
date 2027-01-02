// specs/games/w04-port-ledger.md PG-801 to PG-906, and specs/town-games.md TG-32 to TG-39: Port Myriad's pranks, in the town itself.
// Their rules are in ./port-games.test.ts.
import { expect, vi } from 'vitest'
import { makePortLedger } from '../../src/places/port-ledger/port-ledger.js'
import { inFull, prankStands } from '../prank-stand.js'
vi.mock('three', async (real) => (await import('../town-stand.js')).noGraphics(real))

const DARE = 'Psst! Beep while Zu is counting. Just once.'
const numbers = (words) => words.filter((w) => /^\d+$/.test(w)).map(Number)
/** A tap on the bell, as the town takes it: the prank's while it has a use for it, and otherwise the bell's own. */
const bell = (g) => {
  if (g.probe.games.claims('dock-bell')) return
  const { touch } = g.probe.town.answers.find((a) => a.id === 'dock-bell')
  return touch({ calm: false, me: g.me, play: (sound) => g.heard.push(`(${sound})`) })
}
const rings = (g) => g.heard.filter((s) => s === '(bell)').length
const beep = (secs) => async (g) => {
  g.beep()
  await g.run(secs)
}

prankStands(
  'Lost count',
  {
    ...{ make: makePortLedger, world: 4, town: 'port-ledger', stall: 'counting' },
    prank: 'lost-count',
    at: [10.6, 27.6, 0],
    wait: 2,
    steps: [
      beep(4.5),
      async (g) => {
        g.touch() // on the crates
        await g.run(4)
      },
      beep(5),
      beep(1.5),
      async (g) => {
        bell(g)
        await g.run(1.5)
      },
      async (g) => {
        g.touch()
        await g.run(1.5)
      },
      beep(1),
    ],
    says: [
      /^6[45]\d$/,
      'Six hundred and… bother!',
      /^6[45]0$/,
      'Six hundred. Again.',
      '601',
      'You count, then! Ring in the hundreds.',
      '700!',
      '800!',
      '900!',
      'One THOUSAND!',
      'Best helper I’ve had all day.',
      '1',
    ],
  },
  (begin) => {
    inFull(
      'PG-801: Zu counts out loud for who is near, one by one, and under their breath for who isn’t',
      async () => {
        const g = await begin()
        await g.run(9)
        const said = numbers(g.words)
        expect(said.length).toBeGreaterThan(5)
        said.forEach((n, i) => expect(n).toBe(said[0] + i))
        g.words.length = 0
        g.me.x = 5.7
        g.me.z = -2
        await g.run(9)
        expect(numbers(g.words).slice(1)).toEqual([])
        g.beep() // too far to be heard by Zu
        await g.run(1)
        expect(g.crew.busy()).toEqual([])
      },
      30_000,
    )

    inFull(
      'TG-36: in a stall there is nobody counting',
      async () => {
        const g = await begin({ built: ['counting-house'] })
        const { stand } = g.probe.town.stalls.counting
        g.me.go([...stand], () => g.probe.visit('counting'))
        await g.run(20)
        g.words.length = 0
        await g.run(6)
        expect(numbers(g.words)).toEqual([])
      },
      30_000,
    )

    inFull(
      'PG-805: on its own, a tap on the bell rings it and no more',
      async () => {
        const g = await begin()
        expect(bell(g)).toMatch(/bell/)
        await g.run(1)
        expect(rings(g)).toBe(1)
        expect(g.words).toContain('DING!')
        expect(g.crew.busy()).toEqual([])
        expect(g.words.some((w) => w.startsWith('Six hundred'))).toBe(false)
      },
      30_000,
    )

    inFull(
      'PG-803: everyone near comes to look, each to a place of their own, and Zu asks once more',
      async () => {
        const g = await begin()
        const near = g.folk.filter((w) => w.plan).slice(0, 4)
        near.forEach((w, i) =>
          Object.assign(w, { x: 4 + i, z: 26, path: [], then: null, rest: 99 }),
        )
        for (let i = 0; i < 3; i++) await beep(3)(g)
        await g.run(10)
        const came = g.folk.filter((w) => w.lent)
        expect(came.length).toBeGreaterThan(1)
        for (const a of came)
        for (const b of came) if (a !== b) expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeGreaterThan(1) // prettier-ignore
        expect(g.words.filter((w) => w === 'Go on, ring it!')).toHaveLength(1)
        // a beep while Zu cheers only rings it
        for (let i = 0; i < 4; i++) await beep(0.5)(g)
        const before = rings(g)
        await beep(0.5)(g)
        expect(rings(g)).toBe(before + 1)
        expect(g.words.filter((w) => w === 'One THOUSAND!')).toHaveLength(1)
      },
      30_000,
    )

    inFull(
      'PG-804: afterwards Zu is on the next thousand, and a while later it can all be done again',
      async () => {
        const g = await begin()
        for (let i = 0; i < 3; i++) await beep(3)(g)
        for (let i = 0; i < 4; i++) await beep(0.5)(g)
        await g.run(6.5)
        expect(numbers(g.words).at(-1)).toBe(1)
        g.words.length = 0
        await beep(9)(g)
        expect(numbers(g.words).slice(0, 4)).toEqual([2, 3, 4, 5])
        expect(g.crew.busy()).toEqual([])
        await g.run(25)
        await beep(1)(g)
        expect(g.words).toContain('Six hundred and… bother!')
      },
      30_000,
    )

    inFull(
      'TG-33: Euphemia dares the player, and then says what is next',
      async () => {
        const g = await begin()
        const says = () => {
          g.tap('euphemia')
          return g.crew.said()
        }
        expect(says()).toContain(DARE)
        expect(says()).toContain(DARE)
        await beep(2)(g)
        expect(says()).toContain('Ha! Beep again!')
        await beep(2)(g)
        await beep(2)(g)
        expect(says()).toContain('Ring it again!')
      },
      30_000,
    )
  },
)

/** A tap on the mailbox, and the time it takes until they are there and have sat down. */
const mail = (secs) => async (g) => {
  g.touch()
  await g.run(secs)
}
prankStands(
  'Pen pals',
  {
    ...{ make: makePortLedger, world: 4, town: 'port-ledger', stall: 'ledger' },
    prank: 'pen-pals',
    at: [24.4, 18.6, 0],
    steps: [mail(9), mail(8), mail(8)],
    says: [
      'A letter! For us?',
      'Look, more letters!',
      'It says hello!',
      'Mine too!',
      'Dear Aster, thank you for writing.',
      'Love, everybody.',
      'phew',
    ],
  },
  (begin) => {
    inFull(
      'PG-903: taps while the gulls are on their way are kept, and hurry them, all the way to the end',
      async () => {
        const g = await begin()
        let secs = 0
        while (!g.words.includes('It says hello!') && secs < 60) {
          g.touch()
          await g.run(1)
          secs++
        }
        expect(secs).toBeLessThan(22)
        await g.run(12)
        expect(g.kept['pen-pals']).toBe('1')
        expect(g.words.filter((w) => w === 'It says hello!')).toHaveLength(1)
      },
      30_000,
    )
    inFull(
      'PG-904, TG-37: with AST-3R far off it goes on to its end, those who come have a place each, and everybody goes back',
      async () => {
        const g = await begin()
        await mail(9)(g)
        const near = g.folk.filter((w) => w.plan).slice(0, 3)
        near.forEach((w, i) =>
          Object.assign(w, { x: 24 + i, z: 22, path: [], then: null, rest: 99 }),
        )
        await mail(8)(g)
        g.touch()
        await g.run(1)
        g.me.go([...g.probe.town.stalls.ledger.stand])
        await g.run(14)
        const came = g.folk.filter((w) => w.lent)
        expect(came).toHaveLength(2)
        expect(Math.hypot(came[0].x - came[1].x, came[0].z - came[1].z)).toBeGreaterThan(1)
        await g.run(16)
        expect(g.kept['pen-pals']).toBe('1')
        g.over()
      },
      30_000,
    )
    inFull(
      'PG-905: ended while the gulls are in the air, it can be begun again at once',
      async () => {
        const g = await begin()
        for (const secs of [2.5, 4.5, 9]) {
          await mail(secs)(g)
          g.crew.close()
          await mail(9)(g)
          expect(g.words.filter((w) => w === 'A letter! For us?').length).toBeGreaterThan(0)
          g.words.length = 0
          g.crew.close()
        }
      },
      30_000,
    )
  },
)
