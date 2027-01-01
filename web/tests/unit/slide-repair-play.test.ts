// Slide Repair played by a finger, by taps and by keys (specs/stalls/w04-slide-repair.md §2, §4).
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import * as part from '../../src/stalls/slide-repair/open.ts'
import { go } from '../../src/stalls/slide-repair/ground.ts'
import { fallen, ROUNDS, type Slide, type Work } from '../../src/stalls/slide-repair/rounds.ts'
import { gripAt } from '../../src/stalls/slide-repair/scene.ts'
import { knobAt } from '../../src/stalls/slide-repair/tool.ts'
import {
  ANOTHER,
  ANOTHER_AT,
  BACK_TO_2,
  BENCH,
  NAME,
  noteOf,
  PULL_TO,
  RESULT,
  THERE,
  THERE_1,
} from '../../src/stalls/slide-repair/words.ts'
import type { Level } from '../../src/stalls/shop/climb.ts'
import { kept, open, run, setUp, tidy, WINDOWS } from '../shop-stand.ts'
import {
  answer,
  art,
  laid,
  lay,
  made,
  planOf,
  SEND,
  slideOf,
  stand,
  toolOf,
  xy,
} from '../slide-hands.ts'

beforeEach(setUp)
afterEach(tidy)
describe('by taps (SH-33)', () => {
  it('a corner, then the knob or a part of the slide, then the piece', () => {
    const s = slideOf(2)
    const size = WINDOWS.wide
    const g = stand(2, size)
    const { ground } = planOf(s, size)
    g.tap(xy(ground.way[1]!))
    expect(made(g).tool?.on).toBe(0)
    g.tap(xy(knobAt(toolOf(g, s, size), ground.r)))
    expect(made(g).tool?.turn).toBe(180)
    g.tap(g.key(NAME.piece(130)).middle)
    expect(made(g).picks).toEqual([1, null])
    g.tap(xy(ground.way[2]!))
    expect(made(g).tool?.on).toBe(1)
    // On the run-out, past the protractor's rim.
    g.tap(xy(go(ground.way[2]!, 350, ground.r * 0.5)))
    expect(made(g).tool?.turn).toBe(350)
    const knob = () => xy(knobAt(toolOf(g, s, size), ground.r))
    g.tap(knob())
    expect(made(g).tool?.turn).toBe(130)
    g.tap(knob())
    expect(made(g).tool?.turn).toBe(350)
    g.tap(g.key(NAME.piece(140)).middle)
    expect(made(g).picks).toEqual([1, 3])
    expect(art(g)).toContain('All set')
    // The same again takes it back.
    g.tap(g.key(NAME.piece(130)).middle)
    expect(made(g).picks).toEqual([null, 3])
    expect(g.key(SEND).node.disabled).toBe(true)
  })
  it('SR-04: a tap on the slide beyond the protractor turns START there', () => {
    const s = slideOf(1)
    const size = WINDOWS.wide
    const g = stand(1, size, { tool: laid(0, 65) })
    const { ground } = planOf(s, size)
    g.tap(xy(go(ground.way[1]!, 140, ground.r + 30)))
    expect(made(g).tool?.turn).toBe(140)
    expect(art(g)).toContain('No number there.')
  })
  it('SR-18: a tap on the groove brings the foot there', () => {
    const s = slideOf(3)
    const size = WINDOWS.wide
    const g = stand(3, size)
    g.tap(xy(gripAt(planOf(s, size, 45).ground, s)!))
    expect(made(g).steep).toBe(45)
  })
})

describe('by keys, and for a screen reader (SH-33, GF-31)', () => {
  it('says what is where, and what the other side points to', () => {
    const g = stand(1, WINDOWS.wide)
    expect(g.said()).toContain('120°, 40°, 140° and 160°')
    g.press('Protractor to the broken corner')
    g.press(NAME.turn)
    expect(g.said()).toContain('points to 140°')
    g.press(NAME.turn)
    expect(g.said()).toContain('off the numbers')
    g.press(NAME.on)
    expect(g.said()).toContain('to no side')
    g.press(NAME.piece(140))
    expect(g.said()).toBe('The 140° piece is for the corner.')
    expect(g.key(NAME.piece(140)).node.getAttribute('aria-pressed')).toBe('true')
  })
  it('level 3 by keys stops at its ends', () => {
    const g = stand(3, WINDOWS.wide)
    for (let i = 0; i < 12; i++)
      if (g.all(NAME.flatter)[0]?.node.disabled === false) g.press(NAME.flatter)
    expect(made(g).steep).toBe(35)
    expect(g.key(NAME.flatter).node.disabled).toBe(true)
  })
})

describe('the round (§2, §4)', () => {
  it('SR-07: the big button has its own words, and waits until there is something to try', () => {
    const want = {
      1: 'Put it in',
      2: 'Put them in',
      3: 'Try the slide',
      4: 'Put it in',
      5: 'Try the slide',
    }
    for (const level of [1, 2, 3, 4, 5] as const) {
      const g = stand(level, WINDOWS.wide)
      expect(g.key(want[level]).node.disabled).toBe(true)
    }
    // A straight pipe is no piece.
    const g = stand(5, WINDOWS.wide, { picks: answer(slideOf(5)).picks, bench: true })
    expect(g.key(SEND).node.disabled).toBe(true)
  })
  it('SR-20: the bench opens by itself once corner 1 has its piece, and the tabs go to and fro', () => {
    const g = stand(5, WINDOWS.wide, { tool: laid(0, 180) })
    g.press(NAME.piece(137))
    expect(made(g).bench).toBe(false)
    run(1.2)
    expect(made(g).bench).toBe(true)
    expect(art(g)).toContain('Bend a piece')
    g.press(NAME.tabs[0]!)
    run(1.5)
    expect(made(g).bench).toBe(false)
    g.press(NAME.tabs[1]!)
    expect(made(g).bench).toBe(true)
  })
  it('EW-02: nothing tells a right piece from any other before Submit', () => {
    for (const level of [1, 2, 4] as const) {
      const s = slideOf(level)
      const looks = s.rack.map((_, i) => {
        const g = stand(level, WINDOWS.wide, {
          tool: laid(0, s.corners[0]!.a),
          picks: s.corners.map((_, k) => (k ? null : i)),
        })
        const out = [g.said(), g.root.getElementById('art')!.querySelectorAll('circle').length]
        g.game.stop()
        return JSON.stringify(out.slice(1))
      })
      expect(new Set(looks).size).toBe(1)
    }
  })
  it('SR-12: Change it gives everything back as it was, and counts for nothing', () => {
    for (const level of [1, 2, 3, 5] as const) {
      const s = slideOf(level)
      const right = answer(s)
      const off: Work =
        s.job === 'build'
          ? { ...right, steep: s.plan + 5 }
          : s.job === 'bend'
            ? { ...right, bend: right.bend + 4 }
            : { ...right, picks: [0, ...right.picks.slice(1)] }
      const work = { ...off, tool: laid(0, 77) }
      const g = stand(level, WINDOWS.wide, work)
      g.press(SEND)
      run(12)
      expect(g.line()).toMatch(/^Not yet\. /)
      const fell = g.state()
      g.press('Change it')
      expect(made(g)).toMatchObject({ ...work, bench: s.job === 'bend' })
      expect(g.key(SEND).node.disabled).toBe(false)
      run(0.8)
      g.press(SEND)
      run(12)
      expect(g.state()).toMatchObject({ level: fell['level'], fall: fell['fall'] })
      g.game.stop()
    }
  })
  it('SR-06: another piece for the corner the protractor is on takes the place of the one it has', () => {
    const g = stand(2, WINDOWS.wide, { tool: laid(0, 180) })
    g.press(NAME.piece(150))
    g.press(NAME.piece(130))
    expect(made(g).picks).toEqual([1, null])
    expect(g.said()).toBe('The 130° piece is for corner 1.')
    // On no corner it goes to the first that has none.
    const off = stand(2, WINDOWS.wide, { tool: laid(null, 20), picks: [1, null] })
    off.press(NAME.piece(150))
    expect(made(off).picks).toEqual([1, 0])
  })
  it('SR-05: after a miss the note says what to do until something has changed', () => {
    const cases: readonly (readonly [Level, (s: Slide) => Partial<Work>, string, string])[] = [
      [1, (s) => ({ picks: [0], tool: laid(0, s.corners[0]!.a) }), ANOTHER, 'All set'],
      [
        1,
        () => ({ picks: [0], tool: laid(null, 20) }),
        'Put its red dot on the corner.',
        'All set',
      ],
      [2, () => ({ picks: [0, 3], tool: laid(0, 180) }), ANOTHER_AT(0), 'All set'],
      [2, () => ({ picks: [1, 0], tool: laid(0, 180) }), 'Put its red dot on corner 2.', 'All set'],
      [2, (s) => ({ picks: [1, 0], tool: laid(1, s.corners[1]!.a) }), ANOTHER_AT(1), 'All set'],
      [3, () => ({ steep: 50, tool: laid(0, 0) }), PULL_TO(40), THERE(40)],
      [4, (s) => ({ picks: [0], tool: laid(0, s.corners[0]!.a) }), ANOTHER, 'All set'],
      [5, () => ({ picks: [0], tool: laid(0, 180) }), ANOTHER, 'All set'],
      [5, () => ({ bend: 140, tool: laid(0, 180) }), BENCH(146), THERE(146)],
    ]
    for (const [level, more, want, after] of cases) {
      const s = slideOf(level)
      const work = { ...answer(s), ...more(s) }
      const g = stand(level, WINDOWS.wide, work)
      g.press(SEND)
      run(12)
      g.press('Change it')
      run(0.8)
      const said = (stand1 = g): string => art(stand1).replace(/\s+/g, '')
      expect(said(), `${String(level)} ${want}`).toContain(want.replace(/\s+/g, ''))
      expect(said()).not.toContain('Allset')
      expect(said()).not.toContain('allset')
      // It is kept with the rest.
      const back = open(part, { window: WINDOWS.wide, kept: g.wrote.at(-1)! })
      run(0.3)
      expect(said(back)).toContain(want.replace(/\s+/g, ''))
      back.game.stop()
      // Something else in its place, and it is as it was before.
      const now = made(g)
      if (s.job === 'build') g.press(NAME.flatter)
      else if (now.bench) g.press(NAME.more)
      else {
        if (now.tool?.on !== now.fell?.at) g.press(NAME.lay(s, now.fell!.at))
        const other = s.rack.findIndex((_, i) => !now.picks.includes(i))
        g.press(NAME.piece(s.rack[other]!))
      }
      expect(said()).toContain(after.replace(/\s+/g, ''))
      g.game.stop()
    }
    // Level 5: from the slide back to the bench, and from there to the slide.
    const s = slideOf(5)
    const right = { ...answer(s), tool: laid(0, 180) }
    const at2 = fallen(s, { ...right, bend: 140 }, 1)
    expect(noteOf(s, at2, s.corners, 0, 180)).toBe(BACK_TO_2)
    const at1 = fallen(s, { ...right, picks: [0], bench: true }, 0)
    expect(noteOf(s, at1, s.corners, 0, 180)).toBe(THERE_1(146))
  })
  it('SH-08: comes back with the protractor where it lay', () => {
    const g = stand(4, WINDOWS.tall, { tool: laid(null, 35, 0.4, 0.3) })
    const s = slideOf(4)
    lay(g, s, WINDOWS.tall, 0)
    const text = g.wrote.at(-1)!
    const back = open(part, { kept: text, window: WINDOWS.wide })
    expect(back.work()).toEqual(g.work())
  })
  it('SH-34: without movement a piece and the protractor still go where they are put', () => {
    const s = slideOf(1)
    const g = open(part, { window: WINDOWS.wide, calm: true, kept: kept(1, s.id) })
    g.press('Protractor to the broken corner')
    g.press(NAME.turn)
    g.press(NAME.piece(140))
    g.press(SEND)
    run(12)
    expect(g.line()).toBe(RESULT.right)
  })
  it('all the rounds of a level open and play through', () => {
    for (const level of [1, 2, 3, 4, 5] as Level[])
      for (const s of ROUNDS.pool(level).filter((_, i) => i % 4 === 1)) {
        const g = stand(level, WINDOWS.square, answer(s), s.id)
        g.press(SEND)
        run(0.7)
        g.tap([400, 300])
        expect(g.line(), s.id).toMatch(/^Yes\. /)
        expect(g.root.getElementById('art')?.innerHTML).not.toMatch(/NaN|undefined/)
        g.game.stop()
      }
  })
})
