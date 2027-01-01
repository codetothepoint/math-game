// What a round of Surveyor's Tent comes to (specs/stalls/w04-surveyors-tent.md §3 to §5): the dog, the mole, and why.
import { afterAll, afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import * as part from '../../src/stalls/surveyors-tent/open.ts'
import { told } from '../../src/stalls/surveyors-tent/dug.ts'
import { beside, crossings } from '../../src/stalls/surveyors-tent/field.ts'
import { FIND, lands } from '../../src/stalls/surveyors-tent/lands.ts'
import { bigOf } from '../../src/stalls/surveyors-tent/lay.ts'
import { ROUNDS, seenChest, writes, type Work } from '../../src/stalls/surveyors-tent/rounds.ts'
import { CARD, footOf, lineOf, NAME, REAL } from '../../src/stalls/surveyors-tent/words.ts'
import { judge } from '../../src/stalls/surveyors-tent/rounds.ts'
import type { Level } from '../../src/stalls/shop/climb.ts'
import { LEVELS } from '../../src/stalls/shop/climb.ts'
import { kept, open, run, setUp, tidy, turned, WINDOWS, type Stand } from '../shop-stand.ts'
import {
  ALL,
  answer,
  findOf,
  LOW,
  made,
  planOf,
  slip,
  stand,
  type Size,
} from '../surveyors-tent-hands.ts'

const putBack = await vi.hoisted(async () => (await import('../shop-stand.ts')).letters())
afterAll(putBack)
beforeEach(setUp)
afterEach(tidy)

const words = (g: Stand): string[] =>
  [...g.root.querySelectorAll('#art text')]
    .filter((t) => !t.getAttribute('aria-hidden'))
    .map((t) => t.textContent)
/** The layers of what is shown: the grass, the map, what is dug up, the compass over that, the card, the mole and the dog. */
const [MAP, DUG, COMPASS, LIST, MOLE, DOG] = [1, 2, 3, 4, 5, 6] as const
function layers(g: Stand): Element[] {
  const all = [...g.root.querySelectorAll('#art g')].find(
    (e) => e.children.length === 7 && [...e.children].every((c) => c.tagName.toLowerCase() === 'g'),
  )
  expect(all).toBeDefined()
  return [...(all?.children ?? [])]
}
const html = (g: Stand, i: number): string => layers(g)[i]?.innerHTML ?? ''
const dogAt = (g: Stand): Size => {
  const [x = 0, y = 0] = (layers(g)[DOG]?.getAttribute('transform') ?? '')
    .match(/-?[\d.]+/g)!
    .map(Number)
  return [x, y]
}
const TICK = '#2f9e44'
const DASH = '2 13'
const good = ['ribbit', 'clap', 'squeak', 'boing', 'quack', 'shine', 'coin']
const bad = ['clack', 'thump', 'yawn', 'ding']
function dig(
  level: Level,
  work: Work,
  { window = WINDOWS.wide as Size, id = undefined as string | undefined, calm = false } = {},
): Stand {
  const g = stand(level, window, work, id, calm)
  g.played.length = 0
  g.press(/^Dig/)
  return g
}

describe('the chest (§3)', () => {
  for (const [name, window] of Object.entries(ALL))
    it(`she runs to where the strings cross and digs, and it opens (${name})`, () => {
      const f = findOf(1)
      const p = planOf(f, window)
      const [x] = crossings(p, answer(f).at)
      const g = dig(1, answer(f), { window })
      run(0.5)
      const [ax] = dogAt(g)
      run(0.3)
      expect(dogAt(g)[0]).not.toBe(ax)
      expect(html(g, DUG)).toBe('')
      run(0.7)
      expect(html(g, DUG)).not.toBe('') // the hole
      run(4)
      expect(g.played.filter((s) => s === 'dig').length).toBe(3)
      const [dx, dy] = dogAt(g)
      expect(Math.hypot(dx - x!.at.x, dy - x!.at.y)).toBeLessThan(90)
      expect(g.played).toEqual(
        expect.arrayContaining(['patter', 'thump', 'creak', 'pop', 'star', 'tick']),
      )
      expect(g.played.some((s) => good.includes(s))).toBe(true)
      expect(g.line()).toBe('Yes. There it is.')
      expect(g.said()).toContain('A chest comes up.')
      // The compass has gone, and the card has both columns.
      expect(words(g)).not.toContain('180')
      expect(words(g)).toEqual(expect.arrayContaining([CARD.list, CARD.yours, CARD.spot]))
      expect(words(g).filter((t) => t === '60°')).toHaveLength(2)
      expect(g.root.getElementById('art')?.innerHTML).not.toMatch(/NaN|undefined/)
    })
  it('what is in it differs from time to time, and so does what else comes up', () => {
    const [treats, junk] = [new Set<string>(), new Set<string>()]
    for (let seed = 1; seed < 13; seed++)
      for (const [all, which, at] of [
        [good, treats, [60, 300]],
        [bad, junk, [30, 300]],
      ] as const) {
        const g = open(part, {
          window: WINDOWS.tall,
          world: 4,
          kept: kept(1, ROUNDS.fixed[1], { seed, work: { at, wrote: [null, null] } }),
        })
        run(0.3)
        g.played.length = 0
        g.press('Dig')
        run(4)
        for (const s of g.played) if ((all as readonly string[]).includes(s)) which.add(s)
        g.game.stop()
      }
    expect(treats.size).toBeGreaterThan(3)
    expect(junk.size).toBeGreaterThan(2)
  }, 40_000)
})

describe('a miss (SV-10 to SV-12)', () => {
  it('something else comes up, and the compass lies where the string is that is named', () => {
    const f = findOf(1)
    const work: Work = { at: [90, 300], wrote: [null, null] }
    let found = 0
    for (const window of Object.values(ALL)) {
      const p = planOf(f, window)
      const g = dig(1, work, { window })
      run(7)
      expect(g.line()).toBe('Not yet. The oak string points to 90°. Turn it back a little.')
      expect(g.said()).toContain('There is no chest here.')
      const any = crossings(p, work.at).length
      found += any
      expect(g.played.filter((s) => bad.includes(s))).toHaveLength(any)
      expect(g.played).not.toContain('star')
      const m = p.marks[0]!
      const face = [...layers(g)[COMPASS]!.querySelectorAll('circle')].filter(
        (c) => c.getAttribute('fill-opacity') === '.94',
      )
      expect(face).toHaveLength(1)
      expect(Number(face[0]?.getAttribute('cx'))).toBeCloseTo(m.x, 0)
      expect(Number(face[0]?.getAttribute('cy'))).toBeCloseTo(m.y, 0)
      expect(html(g, COMPASS)).toContain('rgba(104, 182, 236, .46)')
      // What was meant beside what was done.
      for (const t of ['60°', '90°', '300°']) expect(words(g)).toContain(t)
      expect(words(g)).not.toContain(CARD.spot)
      g.game.stop()
    }
    expect(found).toBeGreaterThan(0)
  })
  it('SV-11: what jumps out of a chest lands clear of the compass that says why, and the compass lies over all that is dug up', () => {
    let many = 0
    for (const window of [...Object.values(ALL), ...LOW])
      for (const level of [3, 5] as const)
        for (const r of ROUNDS.pool(level)) {
          const p = planOf(r, window)
          const k = bigOf(p.r)
          r.marks.forEach((m, i) => {
            const named = p.marks[i]!
            p.chests.forEach((s, c) => {
              // Found by the two others.
              if (c === seenChest(r) || r.marks.some((o, j) => j !== i && o.to[c] === null)) return
              for (const way of [1, -1] as const) {
                const to = lands(p, s, way, k, named)
                const [w, h] = [FIND.w * k, FIND.h * k]
                const box = { x: s.x + to.x - w / 2, y: s.y + to.y - h + 2, w, h }
                expect(beside(box, named), `${String(window)} ${r.id} ${m.kind}`).toBeGreaterThan(
                  p.r,
                )
                many++
              }
            })
          })
        }
    expect(many).toBeGreaterThan(700)
    for (const window of Object.values(ALL)) {
      const g = dig(3, { at: [70, 190, 130], wrote: [null, null, null] }, { window })
      run(9)
      expect(g.line()).toContain('The well string points to 190°.')
      for (const t of ['N', 'S', '180', '210', 'Well'])
        expect(
          [...layers(g)[COMPASS]!.querySelectorAll('text')].map((e) => e.textContent),
        ).toContain(t)
      expect(html(g, DUG)).not.toContain('>180<')
      g.game.stop()
    }
  }, 30_000)
  it('turned on a miss, where the strings no longer cross there is no hole, and the dog sits by the string', () => {
    const f = findOf(1)
    const work: Work = { at: [90, 60], wrote: [null, null] }
    expect(crossings(planOf(f, WINDOWS.wide), work.at)).toHaveLength(1)
    expect(crossings(planOf(f, WINDOWS.tall), work.at)).toHaveLength(0)
    const g = dig(1, work)
    run(7)
    expect(html(g, DUG)).not.toBe('')
    turned(WINDOWS.tall)
    run(0.5)
    const { field } = planOf(f, WINDOWS.tall)
    expect(html(g, DUG)).toBe('')
    const [x, y] = dogAt(g)
    expect(x > field.x && x < field.x + field.w, String(x)).toBe(true)
    expect(y > field.y && y < field.y + field.h, String(y)).toBe(true)
    turned(WINDOWS.wide)
    run(0.5)
    expect(html(g, DUG)).not.toBe('')
  })
  it('a row that is right has its tick, and the other none', () => {
    const f = findOf(2)
    const ticks = (w: Work): number => {
      const g = dig(2, w)
      run(7)
      const n = html(g, LIST).split(TICK).length - 1
      g.game.stop()
      return n
    }
    const both = ticks(answer(f))
    expect(both).toBeGreaterThan(0)
    expect(ticks(slip(f, 0, (d) => d + 10))).toBe(both / 2)
  })
  it('where nothing crosses she goes along the string that is named, and digs nothing', () => {
    for (const window of Object.values(ALL)) {
      const f = findOf(1)
      const p = planOf(f, window)
      const g = dig(1, { at: [240, 300], wrote: [null, null] }, { window })
      run(6)
      expect(g.line()).toBe('Not yet. The oak string points to 240°. That is the opposite way.')
      expect(g.played).not.toContain('dig')
      expect(html(g, DUG)).toBe('')
      const [x, y] = dogAt(g)
      expect([
        x > p.field.x,
        x < p.field.x + p.field.w,
        y > p.field.y,
        y < p.field.y + p.field.h,
      ]).toEqual([true, true, true, true])
      g.game.stop()
    }
  })
  it('SV-12: Change it gives the strings back as they were', () => {
    for (const level of LEVELS) {
      const f = findOf(level)
      const i = f.blocked?.[0] === 0 && level === 4 ? 1 : 0
      const w = slip(f, i, (d) => d + 30)
      const g = dig(level, w)
      run(9)
      g.press('Change it')
      run(0.5)
      expect(made(g), String(level)).toEqual(w)
      expect(g.key(/^Dig/).node.disabled).toBe(false)
      expect(words(g)).toContain('180')
      g.game.stop()
    }
  })
})

describe('two chests (SV-17)', () => {
  it('each that is found gets its number and comes up; with one, the keeper says which string', () => {
    const f = findOf(3)
    const g = dig(3, answer(f))
    run(9)
    expect(g.line()).toBe('Yes. Both chests.')
    expect(g.played.filter((s) => s === 'creak')).toHaveLength(2)
    expect(words(g)).toEqual(expect.arrayContaining([CARD.yours, CARD.shut, '1', '2']))
    g.game.stop()
    const h = dig(3, { at: [70, null, 130], wrote: [null, null, null] })
    run(8)
    expect(h.line()).toBe('Not yet. One chest. Pull the well string too.')
    expect(h.played.filter((s) => s === 'creak')).toHaveLength(1)
    expect(words(h)).toContain('–')
    h.game.stop()
  })
  it('once both are found she digs nowhere else, and with one never right beside it', () => {
    for (const r of ROUNDS.pool(3)) {
      const g = dig(3, answer(r), { id: r.id })
      run(8)
      expect(g.line(), r.id).toBe('Yes. Both chests.')
      expect(
        g.played.filter((s) => s === 'dig'),
        r.id,
      ).toHaveLength(6)
      g.game.stop()
    }
    // 10 degrees beside the first chest the well's string crosses both others.
    const h = dig(3, { at: [70, 200, 130], wrote: [null, null, null] })
    run(8)
    expect(h.played.filter((s) => s === 'dig')).toHaveLength(3)
    expect(h.line()).toBe(
      'Not yet. One chest. The well string points to 200°. Count from North, the way a clock goes.',
    )
  }, 40_000)
})

describe('the mole (SV-18, SV-19)', () => {
  it('goes where it was told and comes up with the chest', () => {
    for (const window of Object.values(ALL)) {
      const f = findOf(4)
      const g = dig(4, answer(f), { window })
      run(0.2)
      const first = html(g, MOLE)
      run(1)
      expect(html(g, MOLE)).not.toBe(first)
      run(4)
      expect(g.line()).toBe('Yes. The mole found it.')
      expect(g.played).toEqual(expect.arrayContaining(['dig', 'patter', 'pop', 'star']))
      expect(html(g, MAP)).not.toContain(DASH)
      expect(words(g)).toContain(CARD.yours)
      expect(words(g)).not.toContain(CARD.list)
      g.game.stop()
    }
  })
  it('after a miss what was written is there as dashes, and the right number isn’t', () => {
    const f = findOf(4)
    const p = planOf(f, WINDOWS.wide)
    const w: Work = { at: [null, null, null], wrote: [110, 210, null] }
    expect(told(p, f, w)).not.toBe(null)
    const g = dig(4, w)
    run(7)
    expect(g.line()).toBe('Not yet. You wrote 110° from the oak. Turn it a little farther.')
    expect(html(g, MAP).split(DASH).length - 1).toBe(4)
    expect(words(g)).toContain('110°')
    expect(words(g)).not.toContain('120°')
    expect(g.played).toContain('write')
    expect(g.played).not.toContain('star')
  })
  it('SV-11, SV-18: the compass shows what was written, never what is right, and no dot lies on a number', () => {
    for (const window of Object.values(ALL))
      for (const level of [4, 5] as const) {
        const f = findOf(level)
        const i = level === 4 ? 1 : 2
        const w = slip(f, i, (d) => d + 20)
        const p = planOf(f, window)
        const m = p.marks[i]!
        const g = dig(level, w, { window })
        run(12)
        // The yellow mark at the rim is where the player's own number is.
        const lit = [...layers(g)[COMPASS]!.querySelectorAll('path[stroke="#ffb51f"]')]
        expect(lit).toHaveLength(1)
        const [x = 0, y = 0] = lit[0]!
          .getAttribute('d')!
          .match(/-?[\d.]+/g)!
          .map(Number)
        const at = (Math.atan2(x - m.x, m.y - y) * 180) / Math.PI
        expect(Math.abs(((at - w.wrote[i]! + 540) % 360) - 180)).toBeLessThan(1)
        // Every dotted line stays outside the compass.
        for (const line of layers(g)[MAP]!.querySelectorAll(`path[stroke-dasharray="${DASH}"]`)) {
          const [ax = 0, ay = 0, bx = 0, by = 0] = line
            .getAttribute('d')!
            .match(/-?[\d.]+/g)!
            .map(Number)
          for (let t = 0; t <= 1; t += 0.05)
            expect(Math.hypot(ax + (bx - ax) * t - m.x, ay + (by - ay) * t - m.y)).toBeGreaterThan(
              p.r,
            )
        }
        g.game.stop()
      }
  }, 30_000)
  it('SV-10: where there is no chest a ring lies round the place where the strings cross', () => {
    const f = findOf(1)
    for (const window of Object.values(ALL)) {
      const w = slip(f, 1, (d) => d + 30)
      const [x] = crossings(planOf(f, window), w.at)
      const g = dig(1, w, { window })
      run(7)
      const rings = [DUG, COMPASS].flatMap((i) => [
        ...layers(g)[i]!.querySelectorAll('circle[stroke="#d8412c"][fill="none"]'),
      ])
      expect(rings, String(window)).toHaveLength(1)
      expect(Number(rings[0]!.getAttribute('cx'))).toBeCloseTo(x!.at.x, 0)
      expect(Number(rings[0]!.getAttribute('cy'))).toBeCloseTo(x!.at.y, 0)
      g.game.stop()
    }
  })
  it('where they cross nowhere it comes up where it was, and shrugs', () => {
    const f = findOf(4)
    const w: Work = { at: [null, null, null], wrote: [300, 210, null] }
    expect(told(planOf(f, WINDOWS.wide), f, w)).toBe(null)
    const g = dig(4, w)
    run(7)
    expect(g.played).toContain('sigh')
    expect(g.played).not.toContain('patter')
    expect(g.line()).toBe('Not yet. You wrote 300° from the oak. That is the opposite way.')
  })
  it('SV-19: both parts are played out one after the other, each with its own tick', () => {
    const f = findOf(5)
    const third = f.marks.findIndex((_, i) => writes(f, i))
    const g = dig(5, answer(f))
    run(10)
    expect(g.line()).toBe('Yes. One for you, one for the mole.')
    expect(g.played.indexOf('creak')).toBeLessThan(g.played.lastIndexOf('dig'))
    const all = html(g, LIST).split(TICK).length - 1
    g.game.stop()
    const w = slip(f, third, (d) => d + 10)
    const h = dig(5, w)
    run(10)
    expect(h.line()).toBe(
      'Not yet. One chest. You wrote 225° from the mill. Turn it back a little.',
    )
    expect(h.played).toContain('creak')
    expect(html(h, LIST).split(TICK).length - 1).toBe((all / 3) * 2)
  })
})

describe('with less motion', () => {
  it('nothing is ever on its way, and in the end all stands still', () => {
    for (const level of LEVELS) {
      const f = findOf(level)
      const g = dig(level, answer(f), { calm: true })
      // She is at the hole or on her place, and never between.
      const all = new Set<string>()
      for (let i = 0; i < 24; i++) {
        run(0.4)
        all.add(layers(g)[DOG]?.getAttribute('transform') ?? '')
      }
      expect(all.size).toBeLessThanOrEqual(5)
      expect(g.line()).toBe(lineOf(f, judge(f, answer(f))))
      const was = layers(g).map((e) => e.outerHTML)
      run(3)
      expect(layers(g).map((e) => e.outerHTML)).toEqual(was)
      g.game.stop()
    }
  })
  it('a string is on its place at once', () => {
    const g = stand(1, WINDOWS.wide, null, undefined, true)
    g.press(NAME.on('oak', 30))
    const was = g.root.getElementById('art')?.innerHTML
    run(2)
    expect(g.root.getElementById('art')?.innerHTML).toBe(was)
  })
})

describe('For real? (SV-28)', () => {
  it('has the round’s own numbers under it', () => {
    const text = (level: Level): string =>
      footOf(findOf(level))
        .map((b) => (typeof b === 'string' ? b : 'chip' in b ? b.chip : ''))
        .join('')
    expect(text(1)).toBe('From the oak it is 60°, and from the well 300°. Where do they cross?')
    expect(text(2)).toBe('From the oak it is 70°, and from the well 320°. Where do they cross?')
    expect(text(3)).toBe('You have 3 strings for 2 chests.')
    expect(text(4)).toBe(
      'The mole needs 2 directions. With only 1 it would have to dig all along a line.',
    )
    expect(text(5)).toBe('From the oak it is 85°, and from the well 310°. Where do they cross?')
    expect(REAL.panels).toHaveLength(3)
    const g = stand(1, WINDOWS.wide)
    g.press('For real?')
    run(0.5)
    expect(g.root.innerHTML).toContain('Two towers, one fire')
  })
})
