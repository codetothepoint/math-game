// specs/games/w04-cogsworth.md CG-1101 to CG-1104, and specs/town-games.md TG-32 to TG-39: Evenwheel's prank.
import { describe, expect, it, vi } from 'vitest'
import { makeCogsworth } from '../../src/places/cogsworth/cogsworth.js'
import { onTooth } from '../../src/places/cogsworth/days.js'
import { inSight, SEATS, SPOT, TOOTH } from '../../src/places/cogsworth/games/thirteen-oclock.js'
import { COG, COGS, SPOTS } from '../../src/places/cogsworth/land.js'
import { beep, begin, CAUGHT, LAST, later, leave, NEW, RING, STROKE, struck, TURN, TWELVE, WINDOW } from '../../src/town-games/thirteen-oclock/noon.ts' // prettier-ignore
import { prankStands } from '../prank-stand.js'
import { open, probe, run } from '../town-stand.js'
vi.mock('three', async (real) => (await import('../town-stand.js')).noGraphics(real))

describe('its rules', () => {
  const noon = (times = 0) => begin({ ...NEW, times })
  it('CG-1101: twelve strokes, one every 0.8 seconds, once the hands are at noon', () => {
    let n = noon()
    const at = []
    for (let i = 1; i <= 1400; i++) {
      const was = struck(n)
      n = later(n, 0.01)
      for (let k = was; k < struck(n); k++) at.push(i / 100)
    }
    expect(at).toHaveLength(TWELVE)
    at.forEach((t, i) => expect(Math.abs(t - TURN - i * STROKE)).toBeLessThan(0.021))
  })
  it('CG-1102: a beep counts only between the twelfth stroke and four seconds after it', () => {
    for (let t = 0; t < TURN + LAST + WINDOW + 3; t += 0.05) {
      const { noon: n, was } = beep(later(noon(), t))
      const since = t - TURN - LAST
      if (Math.abs(since) < 1e-6 || Math.abs(since - WINDOW) < 1e-6) continue
      expect(was, `${since}`).toBe(since < 0 ? 'early' : since < WINDOW ? 'thirteen' : 'only a beep') // prettier-ignore
      expect(n.times).toBe(was === 'thirteen' ? 1 : 0)
    }
    expect(beep(NEW)).toEqual({ noon: NEW, was: 'only a beep' })
  })
  it('CG-1104: three that count bring Elsie, whatever comes in between, and then the three begin again', () => {
    const twelfth = TURN + LAST + 0.1
    // in between: nothing, a noon let go by, a beep too early, or AST-3R gone into a stall
    const betweens = [
      (n) => n,
      (n) => later(begin(n), 60),
      (n) => later(beep(later(begin(n), 3)).noon, 60),
      (n) => leave(later(begin(n), 5)),
    ]
    for (const a of betweens)
      for (const b of betweens) {
        let n = NEW
        const was = []
        for (const between of [a, b, (n) => n]) {
          const heard = beep(later(begin(between(n)), twelfth))
          was.push(heard.was)
          n = heard.noon
        }
        expect(was).toEqual(['thirteen', 'thirteen', 'caught'])
        expect(n).toEqual({ at: null, times: 0, ringing: RING })
        for (let i = 0; i < 9; i++) expect(beep(n)).toEqual({ noon: n, was: 'stroke' })
        n = later(n, RING)
        expect(n).toEqual(NEW)
      }
    expect(CAUGHT).toBe(3)
  })
  it('CG-1101: noon can always be had again', () => {
    for (const times of [0, 1, 2])
      for (let t = 0; t < 40; t += 0.3) {
        const n = later(noon(times), t)
        for (const m of [n, beep(n).noon, leave(n)]) expect(begin(later(m, 60)).at).toBe(-TURN)
      }
  })
})

describe('where it is played', () => {
  it('CG-1101, TS-43: whoever comes has room there for a chair or a cart, and leaves the way to the door free', async () => {
    await open(makeCogsworth)
    const { G, cell, town } = probe()
    const all = [...SEATS, onTooth(COG.clock, TOOTH)]
    for (const s of all) {
      expect(
        [G.b, G.w, G.p].map((g) => g[cell(...s)]),
        `${s}`,
      ).toEqual([0, 0, 0])
      for (const o of [...all, SPOT, town.stalls.clock.stand, SPOTS.mouse.from, SPOTS.wall.from])
        if (o !== s) expect(Math.hypot(o[0] - s[0], o[1] - s[1]), `${s}, ${o}`).toBeGreaterThan(1.3)
    }
    expect(G.w[cell(...SPOT)]).toBe(0)
  })
  it('CG-1101: the clock can be seen from before the tower, and not from the other cogs or from behind it', () => {
    const at = ([x, z]) => inSight({ x, z })
    expect(at(SPOT)).toBe(true)
    expect(at(SPOTS.mouse.from)).toBe(true)
    for (const c of COGS) expect(at([c.x, c.z]), c.id).toBe(false)
    expect(at([-21, -27])).toBe(false)
  })
})

/** On to just after the twelfth stroke. */
const twelve = async (g) => {
  for (let i = 0; i < 300 && !g.crew.said().includes('12'); i++) await g.run(0.1)
  expect(g.crew.said()).toContain('12')
  await g.run(0.5)
}
const here = { make: makeCogsworth, world: 4, town: 'cogsworth' }
const thirteen = async (g) => {
  await twelve(g)
  g.beep()
  await g.run(8)
}
prankStands(
  'Thirteen o’clock',
  {
    ...here,
    stall: 'hall',
    prank: 'thirteen-oclock',
    at: [...SPOT, 3],
    steps: [
      async (g) => {
        g.tap('evelyn')
        await g.run(3)
      },
      thirteen,
      thirteen,
      async (g) => {
        await twelve(g)
        g.beep()
        await g.run(3)
        for (let i = 0; i < 8; i++) {
          g.beep()
          await g.run(1)
        }
      },
    ],
    says: [
      'Psst! Wait for twelve bongs. Then beep!',
      ...Array.from({ length: 12 }, (_, i) => String(i + 1)),
      'BEEP',
      '13',
      'Was that… thirteen?',
      'Hee hee! Again! Again!',
      '12',
      '13',
      'Thirteen AGAIN?',
      '12',
      'So it’s YOU! Go on, ring it yourself.',
      'BONG',
      'Ha! Same time tomorrow?',
    ],
    ends: 40,
  },
  (begin) => {
    it('CG-1102: a beep too early is only a beep, and with none in time everybody goes on with their day', async () => {
      const g = await begin()
      g.tap('evelyn')
      await g.run(6)
      const borrowed = g.folk.filter((w) => w.lent).length
      expect(borrowed).toBeGreaterThan(2)
      g.beep()
      await g.run(1)
      expect(g.words).toContain('Not yet!')
      await twelve(g)
      await g.run(4)
      expect(g.words).toContain('Next time, beep after twelve.')
      expect(g.words).not.toContain('13')
      await g.run(4)
      g.over()
      // that one is over: a beep is only a beep, and a tap on Evelyn brings noon again
      g.beep()
      await g.run(20)
      expect(g.crew.busy()).toEqual([])
      g.tap('evelyn')
      await g.run(4)
      expect(g.crew.busy()).toEqual(['thirteen-oclock'])
    }, 30_000)
    it('CG-1101: dared somewhere else, it waits until the clock can be seen, and a tap tells where to come', async () => {
      const g = await begin()
      const [x, z] = [COG.garden.x + 3, COG.garden.z + 3]
      Object.assign(g.me, { x, z, path: [] })
      g.tap('evelyn')
      expect(g.crew.said()).toEqual(['Psst! Wait for twelve bongs. Then beep!'])
      await g.run(12)
      expect(g.crew.busy()).toEqual([])
      g.tap('evelyn')
      expect(g.crew.said()).toEqual(['Come to the clock! It’s nearly noon.'])
      g.me.go(SPOT)
      await g.run(16)
      expect(g.crew.busy()).toEqual(['thirteen-oclock'])
    }, 30_000)
    it('CG-1101: the mouse and noon leave each other alone', async () => {
      const g = await begin()
      const { clock } = g.probe.town
      // out already: noon waits for it
      g.touch('mouse-and-clock')
      await g.run(0.2)
      expect(clock.mouse).toBe(true)
      g.tap('evelyn')
      await g.run(3.5)
      expect(g.crew.busy()).toEqual([])
      await g.run(6)
      expect(clock.mouse).toBe(false)
      expect(g.crew.busy()).toEqual(['thirteen-oclock'])
      // and at noon a tap on the clock leaves it at home, and its count alone
      g.kept['mouse-and-clock'] = 'as it was'
      g.touch('mouse-and-clock')
      await g.run(1)
      expect(clock.mouse).toBe(false)
      expect(g.kept['mouse-and-clock']).toBe('as it was')
      g.crew.close()
      expect(g.probe.games.claims('mouse-and-clock')).toBe(false)
    }, 30_000)
    it('CG-1101: the hands are at noon while it strikes, and back in their own time afterwards', async () => {
      const g = await begin()
      const { clock } = g.probe.town
      const shows = () =>
        [clock.hour, clock.minute].map((h) => Math.abs(Math.sin(h.rotation.z / 2)))
      g.tap('evelyn')
      await g.run(5)
      for (const off of shows()) expect(off).toBeLessThan(1e-6)
      g.crew.close()
      await g.run(3)
      const hours = (-clock.hour.rotation.z * 6) / Math.PI
      expect(hours).toBeGreaterThan(10.1)
      expect(hours).toBeLessThan(10.4)
      expect(-clock.minute.rotation.z / (2 * Math.PI)).toBeCloseTo(hours, 6)
    }, 30_000)
    it('CG-1104: Elsie comes forward, and is back by her door afterwards, looking the same way', async () => {
      const g = await begin()
      const elsie = g.folk.find((w) => w.id === 'clock')
      const stood = { x: elsie.x, z: elsie.z, face: elsie.face }
      for (let i = 0; i < 3; i++) {
        g.tap('evelyn')
        await twelve(g)
        g.beep()
        await g.run(i < 2 ? 1 : 5)
        if (i < 2) g.crew.close()
      }
      expect(Math.hypot(elsie.x - stood.x, elsie.z - stood.z)).toBeGreaterThan(1)
      g.crew.close()
      await g.run(6)
      expect(Math.hypot(elsie.x - stood.x, elsie.z - stood.z)).toBeLessThan(0.05)
      expect(elsie.face).toBe(stood.face)
    }, 30_000)
    it('AD-12: Evelyn is back on the cogs afterwards, and her shadow was on the ground all along', async () => {
      const g = await begin()
      const evelyn = g.folk.find((w) => w.id === 'evelyn')
      const low = () =>
        expect(evelyn.fig.position.y + evelyn.fig.children[0].position.y).toBeCloseTo(0.012, 6)
      g.tap('evelyn')
      await g.run(6, low)
      g.beep()
      await g.run(1, low)
      g.crew.close()
      await g.run(12, low)
      expect(Math.min(...COGS.map((c) => Math.abs(Math.hypot(evelyn.x - c.x, evelyn.z - c.z) - c.r)))).toBeLessThan(0.6) // prettier-ignore
    }, 30_000)
  },
)
it('TG-15: by its name, AST-3R goes to where the clock can be seen, and it gets to be noon', async () => {
  const { gamesOf, BUILT_GAMES } = await import('../../src/town-games/registry.ts')
  const { WORLDS } = await import('../../src/data/worlds.ts')
  const root = await open(makeCogsworth, {
    at: [0, 4, 0],
    games: {
      ...{ list: gamesOf(BUILT_GAMES, WORLDS, 4, 'cogsworth'), state: () => null },
      ...{ keep() {}, setAside() {}, play() {} },
    },
  })
  await run(1)
  ;[...root.getElementById('doors').children]
    .find((b) => b.textContent === "Thirteen o'clock")
    .click()
  await run(14)
  expect(inSight(probe().me)).toBe(true)
  expect(probe().crew.busy()).toEqual(['thirteen-oclock'])
}, 30_000)
