// specs/town-games.md TG-32, TG-33, TG-35 and TG-50: AST-3R's beep, and what a screen reader and a keyboard have of the pranks.
import { describe, expect, it, vi } from 'vitest'
import { WORLDS } from '../../src/data/worlds.ts'
import { makeHearthbake } from '../../src/places/hearthbake/hearthbake.js'
import { answersBack } from '../../src/places/town/pranks.js'
import { BUILT_GAMES, gamesOf } from '../../src/town-games/registry.ts'
import { open, opened, probe, run } from '../town-stand.js'
vi.mock('three', async (real) => (await import('../town-stand.js')).noGraphics(real))

const begin = async (env = {}) => {
  const heard = []
  const root = await open(makeHearthbake, {
    at: [2, 6, 3],
    games: {
      list: gamesOf(BUILT_GAMES, WORLDS, 4, 'hearthbake'),
      state: () => null,
      keep() {},
      setAside() {},
      play: (sound) => heard.push(sound),
    },
    ...env,
  })
  const { crew, folk, me } = probe()
  /** Somebody stands still so far from AST-3R, with everybody else well away. */
  const beside = (away) => {
    const w = folk.find((f) => f.id === 'walker1')
    for (const f of folk) if (f !== w) f.x += 200
    Object.assign(w, { x: me.x + away, z: me.z, path: [], plan: null, hold: 0 })
    return w
  }
  return {
    root,
    crew,
    folk,
    me,
    heard,
    beside,
    text: () => root.querySelector('#heard').textContent,
  }
}

describe('the beep', () => {
  it('TG-32: whoever is within four and a half units or so looks round, smiles and hops; nobody further off', async () => {
    for (const [away, hears] of [
      [2, true],
      [4.3, true],
      [5, false],
    ]) {
      const { crew, me, beside, heard } = await begin()
      const w = beside(away),
        showed = []
      const show = w.fig.show
      w.fig.show = (o, yaw) => {
        showed.push({ ...o, face: o.phi + yaw })
        return show.call(w.fig, o, yaw)
      }
      crew.beep()
      expect(heard.filter((s) => s === 'hello')).toHaveLength(1)
      let high = 0
      await run(1.2, () => (high = Math.max(high, (w.yOff ?? w.y) - w.y)))
      expect(high > 0.1, `${away} away`).toBe(hears)
      const to = Math.atan2(me.x - w.x, me.z - w.z)
      expect(
        showed.some((o) => o.mood === 'glad' && Math.cos(o.face - to) > 0.99),
        `${away} away`,
      ).toBe(hears)
      opened().stop()
    }
  }, 30_000)

  it('TG-32: the third time, the same person beeps back', async () => {
    expect([1, 2, 3, 4, 5, 6].map(answersBack)).toEqual([false, false, true, false, false, true])
    const { crew, beside, heard } = await begin()
    beside(2)
    for (let n = 1; n <= 3; n++) {
      crew.beep()
      await run(1)
      expect(crew.said().includes('Beep!'), `beep ${n}`).toBe(n === 3)
      await run(3)
    }
    expect(heard.filter((s) => s === 'hello')).toHaveLength(4)
  }, 30_000)

  it('TG-50: with less movement asked for nobody hops, and the ring stands still and goes', async () => {
    const { crew, beside } = await begin({ calm: true })
    const w = beside(2)
    crew.beep()
    await run(1.2, () => expect((w.yOff ?? w.y) - w.y).toBe(0))
  }, 30_000)

  it('TG-32, GF-31: B is the same, and so is its name in the list of places', async () => {
    const { root, heard, text } = await begin()
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'b' }))
    expect(heard.filter((s) => s === 'hello')).toHaveLength(1)
    expect(text()).toMatch(/^AST-3R beeps\./)
    ;[...root.querySelectorAll('#doors button')].find((b) => b.textContent === 'Beep').click()
    expect(heard.filter((s) => s === 'hello')).toHaveLength(2)
  }, 30_000)

  it('GF-31, TG-33, TG-35: a child who has a dare is in the list by name, and what is said is read out', async () => {
    const { root, text } = await begin()
    const sophie = [...root.querySelectorAll('#doors button')].find((b) => b.textContent === 'Sophie') // prettier-ignore
    sophie.click()
    expect(text()).toContain('Sophie: Psst!')
    await Promise.resolve()
    sophie.click()
    expect(text().trim()).toBe('Sophie: Where would you find some soap?')
  }, 30_000)

  it.each([
    [844, 390],
    [390, 844],
  ])(
    'TG-35: at %i by %i no bubble covers another, however close together people stand who speak at once',
    async (w, h) => {
      // prettier-ignore
      vi.stubGlobal('innerWidth', w)
      vi.stubGlobal('innerHeight', h)
      // as wide and as high as they are drawn
      const spy = (key, of) => vi.spyOn(HTMLElement.prototype, key, 'get').mockImplementation(of)
      spy('offsetWidth', function () {
        return this.textContent.length * 10 + 32
      })
      spy('offsetHeight', () => 43)
      const { root, crew, folk, me } = await begin()
      const act = crew.act({ id: 'test' })
      const some = folk.filter((f) => !f.at && f.fig.visible).slice(0, 7)
      expect(some).toHaveLength(7)
      // three in a row, and the rest between them and in front
      const spots = [[-3, 0], [0, 0], [3, 0], [-1.5, 0.3], [1.6, 0.2], [0.4, 1], [-0.6, 2]] // prettier-ignore
      some.forEach((f, i) => {
        const [x, z] = [me.x + spots[i][0], me.z - 1 + spots[i][1]]
        Object.assign(f, { x, z, path: [], plan: null, lent: act, then: null })
        act.say(f, ['A WHALE?', 'Oh!', 'Where is the whale?'][i % 3], 9)
      })
      await run(0.5)
      const up = [...root.querySelectorAll('.say')].map((e) => {
        const [x, y] = e.style.transform.match(/-?[\d.]+(?=px)/g).map(Number)
        return { says: e.textContent, x, y, w: e.offsetWidth, h: e.offsetHeight }
      })
      expect(up).toHaveLength(7)
      for (const [i, p] of up.entries()) {
        expect([p.x - p.w / 2 >= 0, p.x + p.w / 2 <= w, p.y - p.h >= 0, p.y <= h]).not.toContain(false) // prettier-ignore
        for (const q of up.slice(i + 1))
          expect(
            Math.abs(p.x - q.x) >= (p.w + q.w) / 2 || p.y <= q.y - q.h || q.y <= p.y - p.h,
            JSON.stringify([p, q]),
          ).toBe(true)
      }
    },
  )
  it('TG-35: what happens at one go is read out together, and the last of it doesn’t take the place of the rest', async () => {
    const { crew, beside, text } = await begin()
    const w = beside(2)
    crew.beeped(() => {
      crew.act({ id: 'one' }).say(w, 'Oh, it’s you!')
      return true
    })
    crew.beep()
    expect(text()).toBe(`AST-3R beeps. ${w.spec.name}: Oh, it’s you!`)
  }, 30_000)
})

it('TG-33: a dare nobody asked for waits until nothing has been told for three seconds', async () => {
  const { crew, folk, me, text } = await begin()
  const sophie = folk.find((w) => w.spec.name === 'Sophie')
  Object.assign(sophie, { x: me.x + 2, z: me.z, path: [], plan: null, hold: 0 })
  crew.tell('A duck quacks.')
  await run(2.5)
  expect(text()).toBe('A duck quacks.')
  await run(1.5)
  expect(text()).toContain('Sophie: ')
})

describe('TG-09: in Explore', () => {
  it('AST-3R doesn’t beep, and the children dare nobody: a tap shows their name, as on anyone else', async () => {
    const heard = []
    const { root, crew, folk, me } = await begin({
      games: {
        asleep: true,
        list: gamesOf(BUILT_GAMES, WORLDS, 4, 'hearthbake'),
        state: () => null,
        keep: () => heard.push('kept'),
        setAside() {},
        play: (sound) => heard.push(sound),
      },
    })
    const names = [...root.querySelectorAll('#doors button')].map((b) => b.textContent)
    expect(names).not.toContain('Beep')
    expect(names).not.toContain('Sophie')
    const sophie = folk.find((w) => w.spec.name === 'Sophie')
    Object.assign(sophie, { x: me.x + 2, z: me.z, path: [], plan: null, hold: 0 })
    await run(3)
    crew.beep()
    expect(crew.tapped(sophie)).toBe(false)
    await run(2)
    expect([crew.said(), crew.busy(), heard]).toEqual([[], [], []])
  })
})
