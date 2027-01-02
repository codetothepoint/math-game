// specs/games/w04-cogsworth.md CG-1101 to CG-1104 and CG-1201 to CG-1204, and specs/town-games.md TG-32 to TG-39: Evenwheel's pranks.
import { describe, expect, it, vi } from 'vitest'
import { makeCogsworth } from '../../src/places/cogsworth/cogsworth.js'
import { onTooth } from '../../src/places/cogsworth/days.js'
import {
  at,
  inSight,
  SEATS,
  SPOT,
  TOOTH,
} from '../../src/places/cogsworth/games/thirteen-oclock.js'
import { COG, COGS, SPOTS } from '../../src/places/cogsworth/land.js'
import { beep, begin, CAUGHT, LAST, later, leave, NEW, RING, STROKE, struck, TURN, TWELVE, WINDOW } from '../../src/town-games/thirteen-oclock/noon.ts' // prettier-ignore
import {
  ALL,
  closed,
  NEW as STILL,
  opens,
  room,
  tap,
  WHOSE,
} from '../../src/town-games/cuckoo-house/cuckoo.ts'
import { HOUSE, WINDOWS } from '../../src/places/cogsworth/cuckoo-house.js'
import { inFull, prankStands } from '../prank-stand.js'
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
    inFull(
      'CG-1102: a beep too early is only a beep, and with none in time everybody goes on with their day',
      async () => {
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
      },
      30_000,
    )
    inFull(
      'CG-1101: dared somewhere else, it waits until the clock can be seen, and a tap tells where to come',
      async () => {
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
      },
      30_000,
    )
    inFull(
      'CG-1101: the mouse and noon leave each other alone',
      async () => {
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
      },
      30_000,
    )
    inFull(
      'CG-1101: the hands are at noon while it strikes, and back in their own time afterwards',
      async () => {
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
      },
      30_000,
    )
    inFull(
      'CG-1104: Elsie comes forward, and is back by her door afterwards, looking the same way',
      async () => {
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
      },
      30_000,
    )
    /** Who pictures or wonders: everybody whose head one of these is over, in the order they are in the town. */
    const under = (g, kind, up) => {
      const { onScreen } = g.probe
      const marks = [...document.getElementById('host').shadowRoot.querySelectorAll(kind)]
        .filter((e) => kind !== '.noise' || e.textContent === '?')
        .map((e) => e.style.transform.match(/-?[\d.]+(?=px)/g).map(Number))
      const whose = marks.map(([x, y]) => {
        const far = g.folk
          .filter((w) => w.fig.visible)
          .map((w) => {
            const p = onScreen(w.x, w.y + up * (w.spec.size ?? 1), w.z)
            return [w.id, Math.hypot(p.x - x, p.y - y)]
          })
        return far.sort((a, b) => a[1] - b[1])[0]
      })
      for (const [id, far] of whose) expect(far, id).toBeLessThan(25)
      return whose.map(([id]) => id).sort()
    }
    inFull(
      'CG-1103: each who came gets a "?", and the second time their own watch, Elsie too, and Evelyn neither',
      async () => {
        vi.stubGlobal('innerWidth', 1600)
        vi.stubGlobal('innerHeight', 1600)
        const g = await begin({ calm: true })
        g.tap('evelyn')
        for (const time of [1, 2]) {
          await twelve(g)
          const came = g.folk.filter((w) => w.lent && w.id !== 'evelyn').map((w) => w.id).sort() // prettier-ignore
          expect(came).toContain('clock')
          expect(came.length).toBeGreaterThan(2)
          g.beep()
          await g.run(1.8)
          expect(under(g, '.noise', 2.3)).toEqual(came)
          await g.run(1)
          expect(under(g, '.think', 2.45)).toEqual(time > 1 ? came : [])
          await g.run(3)
        }
      },
      30_000,
    )
    inFull(
      'CG-1103: whoever was still on the way at the thirteenth stroke comes the rest of it at the next noon',
      async () => {
        const g = await begin()
        g.tap('evelyn')
        await g.run(2.5)
        const off = (w) => Math.min(...SEATS.map((s) => Math.hypot(s[0] - w.x, s[1] - w.z)))
        const [w] = g.folk
          .filter((f) => f.lent && f.path.length && f.id !== 'evelyn')
          .sort((a, b) => off(b) - off(a)) // who has furthest to go
        w.v = 0.05 // held up
        await twelve(g)
        g.beep()
        await g.run(5)
        expect(w.path).toEqual([])
        expect(off(w)).toBeGreaterThan(1)
        await twelve(g)
        expect(off(w)).toBeLessThan(0.3)
      },
      30_000,
    )
    inFull(
      'CG-1102: from beyond fifteen units or so nobody takes a beep for the clock’s',
      async () => {
        for (const [away, counts] of [
          [13.5, true],
          [16.5, false],
        ]) {
          const g = await begin()
          const go = (d) => Object.assign(g.me, { x: at.x, z: at.z + d, path: [] })
          g.tap('evelyn')
          await g.run(6)
          go(away)
          g.beep()
          await g.run(1)
          expect(g.words.includes('Not yet!'), `${away}`).toBe(counts)
          await twelve(g)
          go(away)
          g.beep()
          await g.run(1)
          expect(g.crew.said().includes('13') || g.words.includes('13'), `${away}`).toBe(counts)
          await g.run(3.5)
          expect(g.words.includes('Next time, beep after twelve.'), `${away}`).toBe(!counts)
          g.crew.close()
        }
      },
      30_000,
    )
    /** On to where AST-3R has the bell. */
    const bell = async (g) => {
      for (let i = 0; i < 3; i++) {
        g.tap('evelyn')
        await twelve(g)
        g.beep()
        await g.run(1)
        if (i < 2) g.crew.close()
      }
    }
    inFull.each([
      [844, 390],
      [390, 844],
    ])(
      'CG-1104: at %i by %i a tap on the clock’s face is then a stroke as a beep is, clear of what Elsie is saying, and before and after it is none',
      async (w, h) => {
        // prettier-ignore
        vi.stubGlobal('innerWidth', w)
        vi.stubGlobal('innerHeight', h)
        const g = await begin({ calm: true })
        const strikes = () => g.heard.filter((s) => s === '(strike)').length
        const bong = () => {
          const e = [...document.getElementById('host').shadowRoot.querySelectorAll('.noise')].find((e) => e.textContent === 'BONG') // prettier-ignore
          return e.style.transform.match(/-?[\d.]+(?=px)/g).map(Number)
        }
        const middle = () => g.probe.onScreen(at.x, 2.4, at.z)
        g.tap('evelyn')
        await g.run(2.5)
        g.touch('mouse-and-clock')
        await g.run(0.1)
        expect(g.crew.said()).not.toContain('BONG')
        g.crew.close()
        await bell(g)
        for (const talking of [true, false]) {
          const before = strikes()
          g.touch('mouse-and-clock')
          await g.run(0.1)
          expect(g.crew.said()).toContain('BONG')
          expect(g.crew.said().some((s) => s.startsWith('So it’s YOU!'))).toBe(talking)
          expect(strikes()).toBe(before + 1)
          const [x, y] = bong()
          expect(x).toBeLessThan(innerWidth - 40)
          expect(y).toBeGreaterThan(40)
          // clear of a bubble as wide as they get, or over it
          const off = Math.max(Math.abs(x - middle().x) - 125, middle().y - y - 60)
          if (talking) expect(off).toBeGreaterThan(20)
          else expect(off).toBeLessThan(20)
          await g.run(5)
        }
        await g.run(20)
        expect(g.crew.busy()).toEqual([])
        expect(g.probe.games.claims('mouse-and-clock')).toBe(false)
      },
      30_000,
    )
    inFull(
      'CG-1105: found once the quarter of a minute is over, also for who goes off while Elsie is saying so',
      async () => {
        const g = await begin()
        await bell(g)
        for (let i = 0; i < 300 && !g.crew.said().includes('Ha! Same time tomorrow?'); i++) {
          expect(g.kept['thirteen-oclock']).toBeUndefined()
          await g.run(0.1)
        }
        g.crew.close()
        expect(g.kept['thirteen-oclock']).toBe('1')
      },
      30_000,
    )
    inFull(
      'AD-12: Evelyn is back on the cogs afterwards, and her shadow was on the ground all along',
      async () => {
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
      },
      30_000,
    )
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

describe('the cuckoo house’s rules', () => {
  it('CG-1202, CG-1203: one, two, three and four, each window once in a go, the last of them Vera’s, and then from one again', () => {
    let h = STILL
    for (const time of [1, 2, 3, 4, 1, 2, 3, 4]) {
      h = tap(h)
      expect(h).toEqual({ time, going: true, waiting: 0 })
      const due = opens(time)
      expect(due).toHaveLength(time)
      expect(new Set(due).size).toBe(time)
      expect(due.map((i) => WHOSE[i])).toEqual(['bird', 'bird', 'bird', 'theirs'].slice(0, time))
      h = closed(h)
      expect(h.going).toBe(false)
    }
    expect(h).toEqual(STILL)
    expect(WINDOWS).toHaveLength(ALL)
  })
  it('CG-1204: a tap while it is going comes after, and there are never more of those than bring it to the fourth, or than one after it', () => {
    for (let taps = 1; taps < 12; taps++)
      for (let before = 0; before < ALL; before++) {
        let h = { ...STILL, time: before }
        for (let i = 0; i < taps; i++) h = tap(h)
        const times = [h.time]
        for (h = closed(h); h.going; h = closed(h)) times.push(h.time)
        const most = 1 + room(before + 1)
        expect(times).toEqual(Array.from({ length: Math.min(taps, most) }, (_, i) => ((before + i) % ALL) + 1)) // prettier-ignore
      }
  })
  it('CG-1201: its four pairs of shutters are on its front, and no two of them touch when they are open', () => {
    for (const a of WINDOWS) {
      const reach = ({ w }) => w / 2 + (w / 2) * Math.sin(2.3 - Math.PI / 2)
      expect(Math.abs(a.x) + reach(a)).toBeLessThan(HOUSE.w / 2)
      for (const b of WINDOWS)
        if (a !== b && a.y === b.y) expect(Math.abs(a.x - b.x)).toBeGreaterThan(reach(a) + reach(b)) // prettier-ignore
    }
  })
})
const LATE = 'Oh! Good morning! Is it that late?'
prankStands(
  'Cuckoo house',
  {
    ...here,
    stall: 'clock',
    prank: 'cuckoo-house',
    at: [-27, -12, 3],
    quiet: 60,
    steps: [2, 3.5, 5, 5].map((secs) => async (g) => {
      g.touch()
      await g.run(secs)
    }),
    says: [...Array.from({ length: 1 + 2 + 3 + 3 }, () => 'Cuckoo!'), 'Cuckoo!', LATE, 'ha ha!'],
    ends: 15,
  },
  (begin) => {
    inFull(
      'CG-1204: four taps at once are four times, one after another; left alone for a minute it starts from one',
      async () => {
        const g = await begin()
        const { live } = g.probe.games.get('cuckoo-house')
        for (let i = 0; i < 4; i++) g.touch()
        await g.run(1.4 * 6 + 14)
        expect(g.words.filter((w) => w === 'Cuckoo!')).toHaveLength(1 + 2 + 3 + 4)
        expect(g.words).toContain(LATE)
        expect(g.crew.busy()).toEqual([])
        g.touch()
        await g.run(3)
        expect(live.touch(g.me)).toMatch(/^Two/)
        await g.run(66)
        expect(g.crew.busy()).toEqual([])
        expect(live.touch(g.me)).toMatch(/^A pair/)
      },
      30_000,
    )
    inFull(
      'CG-1202: each bird has two notes of its own, and no two windows are open at once until the fourth time',
      async () => {
        const g = await begin()
        for (let i = 0; i < 3; i++) g.touch()
        let most = 0
        await g.run(1.4 * 6 + 1, () => {
          most = Math.max(most, g.crew.said().filter((w) => w === 'Cuckoo!').length)
        })
        expect(most).toBe(1)
        expect(g.heard.filter((s) => s === '(bottle)')).toHaveLength(2 * 6)
      },
      30_000,
    )
  },
)
