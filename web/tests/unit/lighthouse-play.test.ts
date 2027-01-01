// specs/stalls/w04-lighthouse.md §2 and §3: turning the lamp and flashing it, by drags, taps and keys, and what is kept and counted.
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { People } from '../../src/places/hearthbake/people.js'
import { seededRandom } from '../../src/stalls/shared/random.ts'
import { ROUNDS } from '../../src/stalls/lighthouse/rounds.ts'
import { docks } from '../../src/stalls/lighthouse/show.ts'
import {
  comesTo,
  FLASH,
  foundLine,
  NAME,
  OPENING,
  RESULT,
  TURN,
  WHY,
} from '../../src/stalls/lighthouse/words.ts'
import { LIGHTHOUSE } from '../../src/stalls/lighthouse/view.ts'
import { LEVELS, type Level } from '../../src/stalls/shop/climb.ts'
import { openShop } from '../../src/stalls/shop/shop.ts'
import {
  ALL,
  jobOf,
  LEAST,
  made,
  planOf,
  play,
  spot,
  stand,
  swing,
  turnBy,
  wanted,
} from '../lighthouse-hands.ts'
import { kept, open, run, setUp, tidy, WINDOWS, type Stand } from '../shop-stand.ts'

const putBack = await vi.hoisted(async () => (await import('../shop-stand.ts')).letters())
beforeAll(putBack)
beforeEach(setUp)
afterEach(tidy)
const art = (g: Stand): string[] =>
  [...g.root.querySelectorAll('#art text')].map((t) => t.textContent)
const live = (g: Stand): boolean => !g.key(FLASH).node.disabled
/** Where the knob is drawn. */
const knobAt = (g: Stand): readonly [number, number] => {
  const t = g.root.querySelector('#knob')?.getAttribute('transform') ?? ''
  const [x = NaN, y = NaN] = (t.match(/-?[\d.]+/g) ?? []).map(Number)
  return [x, y]
}
const near = (a: readonly [number, number], b: readonly [number, number]): number =>
  Math.hypot(a[0] - b[0], a[1] - b[1])

describe('turning the lamp (LH-02 to LH-04)', () => {
  for (const [name, window] of Object.entries({ ...ALL, ...LEAST }))
    it(`by a drag of the knob, all the way round and back, in step with the finger (${name})`, () => {
      const q = planOf(jobOf(1), window)
      const g = stand(1, window)
      expect(near(knobAt(g), spot(q, 0))).toBeLessThan(1)
      expect(live(g)).toBe(false)
      g.send('down', spot(q, 0))
      for (let d = 4; d <= 356; d += 4) {
        g.send('move', spot(q, d))
        run(0.06)
        expect(near(knobAt(g), spot(q, d)), String(d)).toBeLessThan(q.ring * 0.09 + 3)
      }
      g.send('up', spot(q, 358))
      run(0.3)
      // LH-04: round to the pier again is a full turn.
      expect(made(g).turned).toBe(360)
      expect(g.said()).toBe('The lamp is turned 360 degrees.')
      expect(live(g)).toBe(true)
      swing(g, q, 0, -90, q.ring, true)
      run(0.3)
      expect(made(g).turned).toBe(270)
      expect(near(knobAt(g), spot(q, 270))).toBeLessThan(1)
      swing(g, q, 270, 430)
      expect(made(g).turned).toBe(70)
    })
  it('FR-04: is taken from 16 dp beside the knob, with no jump, and from its first movement', () => {
    const q = planOf(jobOf(1), WINDOWS.wide)
    const g = stand(1, WINDOWS.wide, { turned: 90 })
    const [x, y] = spot(q, 90)
    g.send('down', [x + 4, y + 34], 'art', { pointerType: 'touch' })
    run(0.1)
    expect(near(knobAt(g), [x, y])).toBeLessThan(1)
    // A tap there does nothing.
    g.send('up', [x + 4, y + 34])
    run(0.1)
    expect(made(g).turned).toBe(90)
    const at = (Math.atan2(4 + q.ring, -34) * 180) / Math.PI
    g.send('down', [x + 4, y + 34])
    g.send('move', spot(q, at + 6, Math.hypot(q.ring + 4, 34)))
    run(0.2)
    expect(near(knobAt(g), spot(q, 95))).toBeLessThan(1.5)
  })
  it('a tap anywhere on the sea turns the lamp there, and a drag can begin there, but not on the card or Hasan', () => {
    for (const window of Object.values({ ...ALL, ...LEAST })) {
      const q = planOf(jobOf(1), window)
      const g = stand(1, window)
      g.tap(spot(q, 180, q.ring * 0.6))
      expect(made(g).turned, String(window)).toBe(180)
      g.tap(spot(q, 91, q.ring * 0.5))
      expect(made(g).turned).toBe(90)
      swing(g, q, 200, 260, q.ring * 0.7)
      expect(made(g).turned).toBe(260)
      const { card, keeper, stand: floor } = q
      for (const at of [
        [card.x + card.w / 2, card.y + card.h / 2],
        [keeper.x, Math.min(q.h - 20, keeper.y - 40)],
        [Math.min(floor.x, q.w) - 20, q.h - 8],
      ] as const)
        g.tap(at)
      expect(made(g).turned, String(window)).toBe(260)
      g.game.stop()
    }
  })
  it('goes back to where it was when the finger is taken away', () => {
    const q = planOf(jobOf(1), WINDOWS.wide)
    const g = stand(1, WINDOWS.wide, { turned: 90 })
    g.send('down', spot(q, 90))
    g.send('move', spot(q, 150))
    run(0.1)
    g.send('cancel', spot(q, 150))
    run(0.4)
    expect(made(g).turned).toBe(90)
    expect(near(knobAt(g), spot(q, 90))).toBeLessThan(1)
  })
  it('LH-04: shows an arrow for the way to go, then the slice, and never writes how far it is', () => {
    const g = stand(1)
    const dashes = (): number => g.root.querySelectorAll('#art path[stroke-dasharray]').length
    expect(dashes()).toBe(1)
    turnBy(g, 60)
    run(0.5)
    expect(dashes()).toBe(0)
    expect(g.root.querySelector('#art')?.innerHTML).toContain('fill="#bfe0f5"')
    expect(art(g)).not.toContain('60°')
  })
  it('LH-02: the knob says what it is for, and the card what a mark counts', () => {
    for (const level of LEVELS) {
      const g = stand(level)
      expect(art(g)).toContain(TURN)
      expect(art(g)).toContain(level < 4 ? 'Each mark: 30°' : 'Each small mark: 10°')
      turnBy(g, 200)
      run(0.5)
      expect(art(g)).toContain(TURN)
      g.game.stop()
    }
  })
  it('LH-19: after a miss at level 5 the turn stands on its slice, until the lamp is moved', () => {
    for (const window of Object.values(ALL)) {
      const g = stand(5, window)
      turnBy(g, 130)
      run(0.5)
      expect(art(g)).not.toContain('130°')
      g.press(FLASH)
      run(0.5)
      expect(art(g), String(window)).toContain('130°')
      turnBy(g, 125)
      run(0.5)
      expect(art(g)).not.toContain('130°')
      expect(art(g)).not.toContain('125°')
      g.game.stop()
    }
    const h = stand(4)
    turnBy(h, 130)
    h.press(FLASH)
    run(0.5)
    expect(art(h)).not.toContain('130°')
  })
  it('LH-07: after a miss Hasan isn’t smiling, and after a find he is', () => {
    const draw = vi.spyOn(People, 'draw')
    const moods = (): unknown => draw.mock.calls.at(-1)?.[2]?.mood
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(
      new Proxy({}, { get: () => () => undefined, set: () => true }) as never,
    )
    draw.mockImplementation(() => undefined)
    const g = stand(1)
    expect(moods()).toBe('calm')
    turnBy(g, 180)
    g.press(FLASH)
    run(0.2)
    expect(moods()).toBe('hm')
    turnBy(g, 90)
    run(0.2)
    expect(moods()).toBe('hm')
    g.press(FLASH)
    run(0.2)
    expect(moods()).toBe('calm')
    vi.restoreAllMocks()
  })
  it('LH-19: at level 5 it starts at the buoy, and goes either way from there', () => {
    const j = jobOf(5)
    for (const window of Object.values(ALL)) {
      const q = planOf(j, window)
      const g = stand(5, window)
      expect(near(knobAt(g), spot(q, 30))).toBeLessThan(1)
      swing(g, q, 30, -20)
      expect(made(g).turned, String(window)).toBe(-50)
      expect(g.said()).toBe('The lamp is turned 50 degrees back.')
      swing(g, q, -20, 120)
      expect(made(g).turned).toBe(90)
      g.game.stop()
    }
  })
  it('LH-25: by keys, 5 and 30 degrees on and back', () => {
    const g = stand(1)
    g.press(NAME.on(30))
    g.press(NAME.on(5))
    expect(made(g).turned).toBe(35)
    g.press(NAME.back(5))
    g.press(NAME.back(30))
    expect(made(g).turned).toBe(0)
    expect(live(g)).toBe(false)
    g.press(NAME.back(5))
    expect(made(g).turned).toBe(355)
  })
})

describe('a flash that misses (LH-06, LH-07)', () => {
  it('doesn’t end the round: the fog clears there, Hasan says which way, and the boat calls on', () => {
    for (const level of LEVELS) {
      const j = jobOf(level)
      const g = stand(level)
      const asked = g.line()
      const sign = wanted(j, 0) < 0 ? -1 : 1
      const off = wanted(j, 0) + sign * 60
      turnBy(g, off)
      const before = g.root.querySelector('#art')?.innerHTML ?? ''
      g.press(FLASH)
      expect(g.line()).toMatch(
        /^Nobody here\. You turned (back )?\d+°( from the red buoy)?\. That’s much too far\.$/,
      )
      expect(g.said()).toContain('Nobody here.')
      expect(g.state()['unfinished']).not.toBeNull()
      expect(made(g)).toMatchObject({ found: 0, turned: off, missed: 1 })
      expect(made(g).looked).toHaveLength(1)
      // A second tap does nothing at all.
      expect(live(g)).toBe(false)
      run(2.5)
      expect(made(g).missed).toBe(1)
      expect(g.root.querySelector('#art')?.innerHTML).not.toBe(before)
      // What he said stands there until the next flash.
      turnBy(g, wanted(j, 0) + sign * 65)
      expect(g.line()).toMatch(/^Nobody here/)
      expect(live(g)).toBe(true)
      turnBy(g, wanted(j, 0))
      g.press(FLASH)
      expect(g.line()).toBe(foundLine(j.calls[0].who))
      expect(made(g)).toMatchObject({ found: 1, turned: 0, looked: [], missed: 1 })
      run(3)
      turnBy(g, 30)
      expect(g.line()).toBe(asked)
      g.game.stop()
    }
  })
  it('can be done as many times as it takes', () => {
    const g = stand(3)
    for (let i = 0; i < 30; i++) {
      turnBy(g, i % 2 ? 180 : 210)
      g.press(FLASH)
    }
    expect(made(g)).toMatchObject({ found: 0, missed: 30 })
    play(g)
    g.press(FLASH)
    run(8)
    expect(g.line()).toBe(RESULT.right)
  })
  it('LH-19: says so when the lamp was turned the other way', () => {
    const g = stand(5)
    turnBy(g, -60)
    g.press(FLASH)
    expect(g.line()).toBe(
      'Nobody here. You turned back 60° from the red buoy. This boat doesn’t say back.',
    )
    const h = stand(5, WINDOWS.wide, { found: 2 })
    turnBy(h, 60)
    h.press(FLASH)
    expect(h.line()).toBe(
      'No lost boat here. You turned 60° from the red buoy. This boat says turn back.',
    )
  })
  it('LH-07: with a boat that was found in the light, he never says that nobody is there', () => {
    for (const window of Object.values(ALL)) {
      const g = stand(1, window, { found: 1 })
      turnBy(g, 75)
      g.press(FLASH)
      expect(g.line()).toBe('No lost boat here. You turned 75°. Turn a lot farther.')
      g.game.stop()
    }
  })
  it('SH-33: the keyboard is handed on from the button that has gone dead', () => {
    const g = stand(1)
    turnBy(g, 180)
    g.key(FLASH).node.focus()
    g.press(FLASH)
    const at = g.root.activeElement as HTMLButtonElement
    expect(at.disabled).toBe(false)
    expect(at.getAttribute('aria-label')).toMatch(/^Turn the lamp/)
  })
})

describe('a flash that finds (LH-08 to LH-10)', () => {
  it('shows who it was, in the sea and on the card, and the next one calls', () => {
    const j = jobOf(1)
    const g = stand(1)
    expect(art(g)).toContain('Boats found: 0 of 3')
    turnBy(g, 90)
    g.press(FLASH)
    expect(g.said()).toBe(
      'You found a tugboat. Boat 2 of 3 calls: I’m lost. Make a 1/2 turn from the pier.',
    )
    expect(art(g)).toContain('Boats found: 1 of 3')
    run(3)
    expect(art(g)).toContain('1/2 turn')
    expect(art(g)).not.toContain('1/4 turn')
    expect(g.played).toContain('steam')
    // The lamp is home again by itself.
    expect(near(knobAt(g), spot(planOf(j, WINDOWS.wide), 0))).toBeLessThan(1)
    expect(live(g)).toBe(false)
  })
  it('nothing waits for it: the lamp can be taken at once', () => {
    const q = planOf(jobOf(1), WINDOWS.wide)
    const g = stand(1)
    turnBy(g, 90)
    g.press(FLASH)
    swing(g, q, 0, 180)
    expect(made(g)).toMatchObject({ found: 1, turned: 180 })
    g.press(FLASH)
    expect(made(g)).toMatchObject({ found: 2, turned: 0 })
  })
  it('LH-15: the boat at the pier is found by a whole turn', () => {
    const j = ROUNDS.pool(1).find((r) => r.calls[2].at === 0)
    if (!j) throw new Error('none')
    const q = planOf(j, WINDOWS.wide)
    const g = stand(1, WINDOWS.wide, { found: 2 }, { id: j.id })
    expect(art(g)).toContain('whole turn')
    swing(g, q, 0, 358)
    g.press(FLASH)
    expect(g.state()['unfinished']).toBeNull()
  })
  it('LH-10: comes back to what was found and where was looked', () => {
    const g = stand(3)
    turnBy(g, 30)
    g.press(FLASH)
    turnBy(g, 240)
    g.press(FLASH)
    turnBy(g, 180)
    const back = open(
      { open: (box, host) => openShop(box, host, LIGHTHOUSE) },
      {
        window: WINDOWS.wide,
        kept: g.wrote.at(-1) ?? '',
      },
    )
    run(0.3)
    expect(made(back)).toEqual({ found: 1, turned: 180, looked: [240], missed: 1 })
    expect(back.line()).toBe(OPENING)
    expect(art(back)).toContain('Boats found: 1 of 3')
    expect(live(back)).toBe(true)
  })
})

describe('the round’s end (§3, LH-11)', () => {
  const end = (level: Level, missed: number, state: object): Record<string, unknown> => {
    const g = stand(level, WINDOWS.wide, { missed }, { state })
    play(g)
    g.press(FLASH)
    const s = g.state()
    run(8)
    // The player sees the same whatever it counts for.
    expect(g.line()).toBe(RESULT.right)
    expect(g.labels()).toContain('Again')
    g.game.stop()
    return s
  }
  it('counts as right with one miss at most, as a miss with three, and with two as neither', () => {
    expect(end(2, 0, { climb: 2 })).toMatchObject({ level: 3, climb: 0 })
    expect(end(2, 1, { climb: 1 })).toMatchObject({ level: 2, climb: 2, fall: 0 })
    expect(end(2, 2, { climb: 1, run: 3 })).toMatchObject({ level: 2, climb: 1, fall: 0, run: 3 })
    expect(end(2, 2, { fall: 2 })).toMatchObject({ level: 2, climb: 0, fall: 2 })
    expect(end(2, 3, { fall: 2 })).toMatchObject({ level: 1, fall: 0 })
    expect(end(2, 7, { climb: 2 })).toMatchObject({ level: 2, climb: 0, fall: 1 })
  })
  it('only the first time through a round counts', () => {
    const g = stand(2, WINDOWS.wide, null, { state: { climb: 1 } })
    play(g)
    g.press(FLASH)
    run(8)
    expect(g.state()).toMatchObject({ climb: 2 })
    g.press('Again')
    play(g)
    run(0.7)
    g.press(FLASH)
    expect(g.state()).toMatchObject({ level: 2, climb: 2, unfinished: null })
  })
  it('a fixed first round that is neither has still been met', () => {
    const g = open(
      { open: (box, host) => openShop(box, host, LIGHTHOUSE, { random: seededRandom(3) }) },
      {
        window: WINDOWS.wide,
        kept: kept(
          2,
          ROUNDS.fixed[2],
          { fixed: true, work: { found: 0, turned: 0, looked: [], missed: 2 } },
          { met: [1] },
        ),
      },
    )
    run(0.2)
    play(g)
    g.press(FLASH)
    expect(g.state()).toMatchObject({ met: [1, 2], climb: 0, fall: 0 })
  })
  it('LH-13: says how far each was, and all three are at the pier, each with its own noise', () => {
    for (const level of LEVELS) {
      const j = jobOf(level)
      const g = stand(level)
      play(g)
      g.press(FLASH)
      run(8)
      expect(art(g)).toContain(WHY)
      for (const c of j.calls) expect(art(g)).toContain(comesTo(j, c))
      expect(art(g).join(' ')).not.toMatch(/Start:|Pier|Boats found/)
      const noises = g.played.slice(-4)
      expect(noises.length).toBe(4)
      expect(g.said()).toContain(RESULT.right)
      g.game.stop()
    }
  })
  it('a tap on a boat at the pier makes it do it again', () => {
    const j = jobOf(1)
    const g = stand(1)
    play(g)
    g.press(FLASH)
    run(8)
    const [dock] = docks(planOf(j, WINDOWS.wide)).at
    if (!dock) throw new Error('no dock')
    const was = g.played.length
    g.tap([dock.x, dock.y - 10])
    expect(g.played.length).toBe(was + 1)
    run(1)
    // Between the pier and the boat at its end there is only water.
    g.tap([planOf(j, WINDOWS.wide).x, 200])
    expect(g.played.length).toBe(was + 1)
  })
  it('by fingers alone, in every window', () => {
    for (const [name, window] of Object.entries(ALL))
      for (const level of name === 'wide' ? LEVELS : ([1, 5] as const)) {
        const j = jobOf(level)
        const q = planOf(j, window)
        const g = stand(level, window)
        for (const i of [0, 1, 2]) {
          swing(g, q, j.from, j.from + wanted(j, i), q.ring, true)
          expect(made(g), name).toMatchObject({ found: i, turned: wanted(j, i) })
          g.key(FLASH).node.click()
          run(0.3)
        }
        expect(g.state()['unfinished'], name).toBeNull()
        g.game.stop()
      }
  })
})
