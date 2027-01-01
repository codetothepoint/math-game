// specs/stalls/w04-skate-ramp.md §2 and §3: stacking by drags, taps and keys, what is said, and what a result shows.
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Level } from '../../src/stalls/shop/climb.ts'
import { boxOf } from '../../src/stalls/skate-ramp/hands.ts'
import { LABELS, OVER, RESULT } from '../../src/stalls/skate-ramp/words.ts'
import { inkOf, run, setUpHollow, tidy, type Stand } from '../shop-stand.ts'
import {
  answers,
  art,
  at,
  build,
  GO,
  job,
  LEVELS,
  LOWS,
  markup,
  planOf,
  settle,
  stand,
  W,
  WINDOWS,
  work,
  type Size,
} from '../skate-stand.ts'

const putBack = await vi.hoisted(async () => (await import('../shop-stand.ts')).letters())
beforeAll(putBack)
beforeEach(setUpHollow)
afterEach(tidy)

type At = readonly [number, number]
const wide: Size = [927, 400]
const TOUCH = { pointerType: 'touch' } as const
/** A drag in some steps, as a finger does it. */
function drag(g: Stand, from: At, to: At, more: PointerEventInit = {}): void {
  g.send('down', from, 'art', more)
  for (let i = 1; i <= 6; i++) {
    g.send(
      'move',
      [from[0] + ((to[0] - from[0]) * i) / 6, from[1] + ((to[1] - from[1]) * i) / 6],
      'art',
      more,
    )
    run(0.04)
  }
  g.send('up', to, 'art', more)
  run(0.9)
}
const inRack = (window: Size, level: Level, i: number): At => {
  const s = planOf(window, job(level)).slots[i]!
  return [s.cell.x + s.cell.w / 2, s.cell.y + s.cell.h * 0.5]
}
const onRamp = (window: Size, level: Level, k = 0): At => {
  const r = planOf(window, job(level)).ramps[k]!
  return [r.x + r.way * r.R * 0.45, r.y - r.R * 0.3]
}
/** A point so far out on a ramp, at so many degrees. */
const on = (window: Size, level: Level, deg: number, out = 0.7, k = 0): At => {
  const r = planOf(window, job(level)).ramps[k]!
  const a = (deg * Math.PI) / 180
  return [r.x + r.way * r.R * out * Math.cos(a), r.y - r.R * out * Math.sin(a)]
}
const words = (g: Stand): string[] => inkOf(g.root.getElementById('art')!).map((t) => t.words)

/** The signs in the rack that a wedge can come back there. */
const arrows = (g: Stand): number => g.root.querySelectorAll('#art rect[fill="#d3c2f7"]').length

describe('stacking (SK-04, FR-04)', () => {
  for (const window of [...WINDOWS, ...LOWS])
    it(`by drags, with a finger and a mouse, in ${window.join(' by ')}`, () => {
      const g = stand(1, window)
      drag(g, inRack(window, 1, 0), onRamp(window, 1), TOUCH)
      expect(work(g)).toEqual(W([0]))
      drag(g, inRack(window, 1, 4), onRamp(window, 1))
      expect(work(g)).toEqual(W([0, 4]))
      // Off again: to the rack, and what was over it comes down.
      drag(g, on(window, 1, 15), inRack(window, 1, 2), TOUCH)
      expect(work(g)).toEqual(W([4]))
      expect(words(g)).toContain('20°')
      g.game.stop()
      const two = stand(5, window)
      drag(two, inRack(window, 5, 0), onRamp(window, 5, 1), TOUCH)
      drag(two, inRack(window, 5, 3), onRamp(window, 5, 0))
      expect(work(two)).toEqual(W([3], [0]))
      // From the one ramp to the other.
      drag(two, on(window, 5, 12, 0.7, 1), onRamp(window, 5, 0), TOUCH)
      expect(work(two)).toEqual(W([3, 0], []))
      two.game.stop()
    })
  it('is taken from 16 dp beside it, follows at once, and a drop anywhere over the ground goes onto the ramp', () => {
    const p = planOf(wide, job(1))
    const r = boxOf(p.ramps[0]!)
    const g = stand(1, wide)
    const { cell } = p.slots[0]!
    drag(g, [cell.x + cell.w / 2, cell.y - 12], [r.x + r.w + 30, r.y + r.h / 2], TOUCH)
    expect(work(g)).toEqual(W([0]))
    // As the owner played it: in the sky, by the building, and right over the rack.
    for (const [i, to] of [
      [1, [900, 90]],
      [4, [300, 200]],
      [2, [r.x + r.w + 55, p.ground + 2]],
    ] as const) {
      drag(g, inRack(wide, 1, i), to, TOUCH)
      expect(work(g).piles[0]).toContain(i)
      // Moved over the ground it is still on the ramp, and on the rack or on the ground before it, it is put away.
      drag(g, on(wide, 1, 35), [700, 150], TOUCH)
      expect(work(g).piles[0]).toContain(i)
      drag(g, on(wide, 1, 35), i === 4 ? [900, p.rack.y + 30] : inRack(wide, 1, 3), TOUCH)
      expect(work(g)).toEqual(W([0]))
    }
    // Past the last one there is nothing to take.
    const last = p.slots[4]!.cell
    drag(g, [last.x + last.w + 30, last.y + 20], onRamp(wide, 1))
    expect(work(g)).toEqual(W([0]))
    // FR-04: from the first movement, over the finger.
    const from = inRack(wide, 1, 2)
    g.send('down', from, 'art', TOUCH)
    const before = markup(g)
    g.send('move', [from[0] + 3, from[1] - 3], 'art', TOUCH)
    run(0.1)
    expect(markup(g)).not.toBe(before)
    g.send('cancel', from, 'art', TOUCH)
    run(0.5)
    expect(work(g)).toEqual(W([0]))
  })
  it('its place is lit while it is held over the ramp, and not when it isn’t', () => {
    const g = stand(1, wide)
    const LIT = 'rgba(255,214,79,.72)'
    expect(markup(g)).not.toContain(LIT)
    g.send('down', inRack(wide, 1, 0))
    g.send('move', onRamp(wide, 1))
    run(0.1)
    expect(markup(g)).toContain(LIT)
    // SK-02, SK-08: the words in the ramp's place have gone.
    expect(art(g)).not.toContain('Drag')
    g.send('move', [880, 100])
    run(0.1)
    expect(markup(g)).toContain(LIT)
    g.send('move', inRack(wide, 1, 2))
    run(0.1)
    expect(markup(g)).not.toContain(LIT)
    g.send('up', inRack(wide, 1, 2))
    run(0.5)
    expect(work(g)).toEqual(W([]))
    expect(art(g)).toContain('Drag')
  })
  it('a tap puts it on and takes it off, also by its tag and by its empty place', () => {
    const g = stand(1, wide)
    g.tap(inRack(wide, 1, 0))
    run(0.8)
    g.tap(inRack(wide, 1, 4))
    run(0.8)
    expect(work(g)).toEqual(W([0, 4]))
    g.tap(on(wide, 1, 40))
    run(0.8)
    expect(work(g)).toEqual(W([0]))
    g.tap(on(wide, 1, 15, 0.88))
    run(0.8)
    expect(work(g)).toEqual(W([]))
    g.tap(inRack(wide, 1, 3))
    run(0.8)
    // Its empty place says so, with an arrow in its own color.
    expect(arrows(g)).toBe(1)
    g.tap(inRack(wide, 1, 3))
    run(0.8)
    expect(work(g)).toEqual(W([]))
    expect(arrows(g)).toBe(0)
    // The rock stays where it is.
    const rocky = stand(2, wide)
    rocky.tap(on(wide, 2, 12))
    drag(rocky, on(wide, 2, 12), inRack(wide, 2, 0))
    expect(words(rocky).join(' ')).toContain('Rock 25°')
    expect(work(rocky)).toEqual(W([]))
  })
  it('SK-24: at level 5 a tap picks it, and a tap on a ramp or its card puts it there', () => {
    const p = planOf(wide, job(5))
    const g = stand(5, wide)
    g.tap(inRack(wide, 5, 1))
    run(0.5)
    expect(work(g)).toEqual(W([], []))
    expect(g.said()).toContain('The 18 degree wedge is picked')
    expect(g.all(/^Put the 18 degree wedge on the (left|right) ramp$/)).toHaveLength(2)
    g.tap(onRamp(wide, 5, 1))
    run(0.8)
    expect(work(g)).toEqual(W([], [1]))
    g.tap(inRack(wide, 5, 0))
    run(0.3)
    const card = p.goals[0]!
    g.tap([card.x + 30, card.y + 30])
    run(0.8)
    expect(work(g)).toEqual(W([0], [1]))
    // Another tap lets go of it.
    g.tap(inRack(wide, 5, 2))
    run(0.3)
    g.tap(inRack(wide, 5, 2))
    run(0.3)
    expect(g.all(/on the (left|right) ramp$/)).toHaveLength(0)
  })
  it('SK-24: with one picked, a tap on a ramp puts it there, also on a wedge that lies there', () => {
    for (const [n, window] of [wide, [400, 860] as const, ...LOWS.slice(0, 2)].entries())
      for (const tremble of n ? [true] : [false, true]) {
        const g = stand(5, window, W([0], [1, 2]))
        g.tap(inRack(window, 5, 4))
        run(0.4)
        const to = on(window, 5, 15, 0.7, 0)
        if (tremble) {
          g.send('down', to, 'art', TOUCH)
          g.send('move', [to[0] + 2, to[1] + 1], 'art', TOUCH)
          g.send('up', [to[0] + 2, to[1] + 1], 'art', TOUCH)
        } else g.tap(to)
        run(0.8)
        expect(work(g)).toEqual(W([0, 4], [1, 2]))
        // By the tag of one, on the other ramp.
        g.tap(inRack(window, 5, 3))
        g.tap(on(window, 5, 9, 0.88, 1))
        run(0.8)
        expect(work(g)).toEqual(W([0, 4], [1, 2, 3]))
        // With none picked a tap takes one off, and with one picked its own empty place in the rack still brings one back.
        g.tap(on(window, 5, 15, 0.7, 0))
        run(0.8)
        expect(work(g)).toEqual(W([4], [1, 2, 3]))
        g.tap(inRack(window, 5, 0))
        g.tap(inRack(window, 5, 4))
        run(0.8)
        expect(work(g)).toEqual(W([], [1, 2, 3]))
        g.game.stop()
      }
  })
  it('SK-05: a ramp may lean back past straight up, and be tried', () => {
    for (const window of [wide, [400, 860] as const, ...LOWS.slice(0, 2)]) {
      // The owner's own slip: 12 + 40 + 18 is 70, and the rock makes it 95.
      const g = stand(2, window)
      for (const i of [1, 2, 3]) drag(g, inRack(window, 2, i), onRamp(window, 2), TOUCH)
      expect(work(g)).toEqual(W([1, 2, 3]))
      expect(g.line()).not.toBe(OVER)
      settle(g)
      expect(g.line()).toBe(RESULT.steep)
      expect(words(g)).toContain(LABELS.counts)
      expect(words(g).join(' ')).toContain('25° + 12° + 40° + 18° = 95°')
      g.press('Change it')
      run(0.5)
      // The part that leans back is taken as any other.
      g.tap(on(window, 2, 92, 0.6))
      run(0.8)
      expect(work(g)).toEqual(W([1, 2]))
      g.game.stop()
    }
  })
  it('SK-05: one that leans back too far slides off, and she says why until the next move', () => {
    const g = stand(1, wide, W([1, 3]))
    const job1 = g.line()
    drag(g, inRack(wide, 1, 2), onRamp(wide, 1))
    expect(work(g)).toEqual(W([1, 3, 2]))
    expect(g.line()).toBe(job1)
    drag(g, inRack(wide, 1, 0), onRamp(wide, 1))
    expect(g.line()).toBe(OVER)
    run(1)
    expect(work(g)).toEqual(W([1, 3, 2]))
    g.press('Take the 15 degree wedge off')
    run(0.5)
    expect(g.key(GO).node.disabled).toBe(false)
    g.press('Take the 35 degree wedge off')
    run(0.5)
    expect(g.line()).toBe(job1)
    g.press(
      'Put the 45 degree wedge on the ramp'.replace('Put', 'Take').replace(' on the ramp', ' off'),
    )
    expect(work(g)).toEqual(W([]))
  })
  it('SK-07: the button is live once there is something on it, and at level 5 once all are', () => {
    for (const level of [1, 2, 3, 4] as const) {
      const g = stand(level, wide)
      expect(g.key(GO).node.disabled).toBe(true)
      g.tap(inRack(wide, level, 0))
      run(0.5)
      expect(g.key(GO).node.disabled).toBe(false)
      g.game.stop()
    }
    const g = stand(5, wide, W([0, 1], [2, 3]))
    expect(g.key(GO).node.disabled).toBe(true)
    g.press('Pick the 15 degree wedge')
    g.press('Put the 15 degree wedge on the left ramp')
    expect(g.key(GO).node.disabled).toBe(false)
  })
  it('every level can be built by keys alone, and by drags alone', () => {
    for (const level of LEVELS) {
      const j = job(level)
      const w = answers(j)[0]!
      const g = stand(level, wide)
      build(g, j, w)
      expect(work(g)).toEqual(w)
      g.game.stop()
      const h = stand(level, wide)
      w.piles.forEach((pile, k) => {
        for (const i of pile) drag(h, inRack(wide, level, i), onRamp(wide, level, k), TOUCH)
      })
      expect(work(h)).toEqual(w)
      settle(h)
      expect(h.line()).toMatch(/^Yes\./)
      h.game.stop()
    }
  })
  it('SK-10: a tap on the rider makes them hop, with a sound of their own', () => {
    const p = planOf(wide, job(1))
    const g = stand(1, wide)
    const many = g.played.length
    g.tap([p.ramps[0]!.start, p.ground - p.rider / 2])
    run(0.1)
    expect(g.played.length).toBe(many + 1)
    expect(work(g)).toEqual(W([]))
  })
})

describe('the sum and the signs (SK-02, SK-06, EW-02)', () => {
  it('shows what is on the ramp as it stands, and never a total before the jump', () => {
    const g = stand(1, wide)
    expect(art(g)).toContain(LABELS.nothing)
    g.tap(inRack(wide, 1, 3))
    g.tap(inRack(wide, 1, 2))
    run(0.5)
    expect(words(g)).toContain('Your ramp: 35° + 15°')
    for (const level of LEVELS) {
      const j = job(level)
      const h = stand(level, wide, answers(j)[0])
      expect(words(h).join(' ')).not.toMatch(/=|Needs/)
      h.game.stop()
    }
  })
  it('says what everything is, at every level', () => {
    for (const level of LEVELS) {
      const all = words(stand(level, wide)).join(' ')
      for (const s of [LABELS.wedges, LABELS.land]) expect(all).toContain(s)
      expect(all.includes('Not all get used')).toBe(level < 5)
      expect(all.includes(LABELS.needs)).toBe(level < 5)
      expect(all.includes(LABELS.left) && all.includes(LABELS.right)).toBe(level === 5)
      expect(all.includes('Rock')).toBe(level === 2 || level === 4)
      expect(all.includes(LABELS.mystery)).toBe(level === 3 || level === 4)
      expect(all.includes('?')).toBe(level === 3 || level === 4)
      expect(all).toContain(LABELS.drag)
      expect(/square\s.*corner:\s90°/.test(all)).toBe(level === 3)
      expect(/straight\s.*edge:\s180°/.test(all)).toBe(level === 4)
      for (const [i, v] of job(level).rack.entries())
        if (job(level).mystery?.i !== i) expect(all).toContain(`${String(v)}°`)
        else expect(all).not.toContain(`${String(v)}°`)
    }
  })
})

describe('the result (SK §3)', () => {
  const end = (level: Level, w: ReturnType<typeof W>, window: Size = wide): Stand => {
    const g = stand(level, window, w)
    settle(g)
    return g
  }
  it('right: the sum gets its total, and nothing says "Needs"', () => {
    const g = end(1, W([0, 4]))
    expect(g.line()).toBe(RESULT.right)
    expect(words(g)).toContain('30° + 20° = 50°')
    expect(words(g).join(' ')).not.toContain('Needs')
    expect(markup(g)).toContain('#155f27') // its tick
    expect(g.labels()).toContain('Again')
    for (const s of ['bounce', 'gull', 'clap', 'star']) expect(g.played).toContain(s)
  })
  it('too low and too steep: where the top had to be, no tick, and "Change it" gives it back', () => {
    for (const [w, line, sum, sound] of [
      [W([2, 4]), RESULT.low, '15° + 20° = 35°', 'cluck'],
      [W([1, 4]), RESULT.steep, '45° + 20° = 65°', 'boing'],
    ] as const) {
      const g = end(1, w)
      expect(g.line()).toBe(line)
      expect(words(g)).toContain(sum)
      for (const t of [
        'Needs 50°',
        `Yours ${String(w.piles[0]!.reduce((a, i) => a + job(1).rack[i]!, 0))}°`,
      ])
        expect(words(g).join(' ')).toContain(t)
      expect(markup(g)).not.toContain('#155f27')
      expect(g.played).toContain(sound)
      g.press('Change it')
      run(0.5)
      expect(work(g)).toEqual(w)
      expect(g.key(GO).node.disabled).toBe(false)
      g.game.stop()
    }
  })
  it('SK-16: the "?" is told when the jump worked, and not before', () => {
    const miss = end(3, W([0, 1]))
    expect(words(miss)).toContain('45° + ? is too steep')
    expect(words(miss).join(' ')).toMatch(/62° \+ \? = 90°/)
    // Its line has its name, and no number.
    expect(words(miss)).toContain('Yours')
    expect(words(miss).join(' ')).not.toMatch(/28|73/)
    const yes = end(3, W([3, 1]))
    expect(words(yes)).toContain('37° + 28° = 65°')
    expect(words(yes).join(' ')).toMatch(/90° − 62° = 28°/)
    const edge = end(4, W([0, 1]))
    expect(words(edge).join(' ')).toMatch(/180° − 146° = 34°/)
  })
  it('SK-17: says that the rock counts where it was left out', () => {
    // 32 + 11 + 16 is 59 by itself, and there is a rock of 21 under it.
    const g = stand(2, wide, W([0, 1, 4]), {}, '59r21:32.11.39.22.16')
    settle(g)
    expect(words(g)).toContain(LABELS.counts)
    expect(words(g)).toContain('21° + 32° + 11° + 16° = 80°')
    expect(words(end(2, W([2, 1])))).not.toContain(LABELS.counts)
  })
  it('SK-24: both ramps play out, and the line says which is which', () => {
    const j = job(5)
    const g = end(5, answers(j)[0]!)
    expect(g.line()).toBe(RESULT.both)
    for (const s of ['= 50°', '= 66°']) expect(words(g).some((t) => t.endsWith(s))).toBe(true)
    g.game.stop()
    const low = end(5, W([0], [1, 2, 3, 4]))
    expect(low.line()).toBe(RESULT.leftLow)
    low.game.stop()
    const steep = end(5, W([0, 2], [1, 3, 4]))
    expect(steep.line()).toBe(RESULT.leftSteep)
    for (const t of ['Needs 50°', 'Needs 66°', 'Yours 51°', 'Yours 65°'])
      expect(words(steep).join(' ')).toContain(t)
  })
  it('SH-34: with reduce motion on it shows how it ends, and every stack is there', () => {
    for (const w of [W([0, 4]), W([2]), W([1, 4])]) {
      const g = stand(1, wide, w, { calm: true })
      settle(g)
      expect(g.line()).not.toBe('')
      expect(markup(g)).not.toMatch(/NaN|undefined/)
      g.game.stop()
    }
  })
  it('SK-01: the rider and the building change from round to round, and stay as they are in one', () => {
    const faces = new Set<string>()
    const walls = new Set<string>()
    for (let seed = 1; seed < 30; seed++) {
      const g = stand(1, wide, null, { kept: at(1, null, undefined, seed) })
      const all = [...g.root.querySelectorAll('#art > g')].map((q) => q.innerHTML)
      walls.add(all[0]!)
      faces.add(all.find((s) => s.includes('scale(') && s.includes('M-44 -22'))!)
      g.game.stop()
    }
    expect(walls.size).toBe(3)
    expect(faces.size).toBe(8)
  })
})
