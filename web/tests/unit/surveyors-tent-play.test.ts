// specs/stalls/w04-surveyors-tent.md §2 and §4: pointing strings and writing numbers by drags, taps and keys
// (specs/stalls/w04-fair-shops.md FR-04, FR-05).
import { afterAll, afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { GRIP } from '../../src/stalls/surveyors-tent/field.ts'
import { along, bearing, OUT } from '../../src/stalls/surveyors-tent/lay.ts'
import { sheet } from '../../src/stalls/surveyors-tent/sheet.ts'
import { fresh, pulls, ROUNDS, STEP, type Work } from '../../src/stalls/surveyors-tent/rounds.ts'
import { CARD, NAME, OPENINGS, WHERE } from '../../src/stalls/surveyors-tent/words.ts'
import type { Level } from '../../src/stalls/shop/climb.ts'
import { run, setUp, tidy, WINDOWS, type Stand } from '../shop-stand.ts'
import {
  ALL,
  answer,
  bring,
  findOf,
  made,
  planOf,
  stand,
  type Size,
} from '../surveyors-tent-hands.ts'

const putBack = await vi.hoisted(async () => (await import('../shop-stand.ts')).letters())
afterAll(putBack)
beforeEach(setUp)
afterEach(tidy)

const art = (g: Stand): string[] =>
  [...g.root.querySelectorAll('#art text')]
    .filter((t) => !t.getAttribute('aria-hidden'))
    .map((t) => t.textContent)
const svg = (g: Stand): string => g.root.getElementById('art')!.innerHTML
/** Where the handles are drawn, as they come. */
const handles = (g: Stand): Size[] =>
  [...g.root.querySelectorAll('#art g[transform]')]
    .filter((e) => e.children.length === 4 && e.children[0]?.getAttribute('fill-opacity') === '.22')
    .map((e) => {
      const [x = 0, y = 0] = (e.getAttribute('transform') ?? '').match(/-?[\d.]+/g)!.map(Number)
      return [x, y]
    })
const xy = (p: { readonly x: number; readonly y: number }): Size => [p.x, p.y]
function turn(g: Stand, from: Size, to: Size, touch = false): void {
  const more = touch ? { pointerType: 'touch' } : {}
  g.send('down', from, 'art', more)
  for (let i = 1; i <= 16; i++) {
    g.send(
      'move',
      [from[0] + ((to[0] - from[0]) * i) / 16, from[1] + ((to[1] - from[1]) * i) / 16],
      'art',
      more,
    )
    run(0.02)
  }
  g.send('up', to, 'art', more)
  run(0.5)
}

describe('the strings (SV-02)', () => {
  for (const [name, window] of Object.entries(ALL))
    it(`a handle is taken and turned, by a mouse and by a finger, and the string settles on a place (${name})`, () => {
      for (const level of [1, 2, 5] as const) {
        const f = findOf(level)
        const p = planOf(f, window)
        const g = stand(level, window)
        expect(made(g)).toEqual(fresh(f))
        expect(g.key(/^Dig/).node.disabled).toBe(true)
        const want = answer(f)
        for (const i of [0, 1]) {
          const d = want.at[i] ?? 0
          const m = p.marks[i]!
          const from = handles(g)[i]!
          // A few degrees off is near enough, and it follows at once.
          const to = xy(along(m, d + STEP[level] * 0.3, p.r + OUT + 30))
          g.send('down', from)
          g.send('move', [from[0] + 6, from[1] + 3])
          run(0.02)
          const moved = handles(g)[i]!
          expect(Math.hypot(moved[0] - from[0], moved[1] - from[1]), name).toBeGreaterThan(2)
          g.send('cancel', from)
          run(0.5)
          expect(made(g).at[i], 'taken away').toBe(null)
          turn(g, from, to, i === 1)
          expect(made(g).at[i], `${name} ${String(level)}`).toBe(d)
          // Let go of, it is right on its place.
          const rest = handles(g)[i]!
          expect(bearing(m, { x: rest[0], y: rest[1] })).toBeCloseTo(d, 0)
        }
        expect(g.key(/^Dig/).node.disabled).toBe(level === 5)
        g.game.stop()
      }
    })
  it('FR-04: is taken from 16 dp beside its handle, and by any part of it once it is pulled', () => {
    const f = findOf(1)
    const p = planOf(f, WINDOWS.wide)
    const g = stand(1, WINDOWS.wide, { at: [60, null], wrote: [null, null] })
    const m = p.marks[0]!
    const handle = handles(g)[0]!
    turn(g, [handle[0] + GRIP + 14, handle[1]], xy(along(m, 124, 130)))
    expect(made(g).at[0]).toBe(120)
    // Far out along the string.
    turn(g, xy(along(m, 122, 260)), xy(along(m, 92, 250)))
    expect(made(g).at[0]).toBe(90)
  })
  it('a tap on the compass points the string there, and one on a plate, a row or a string only brings the compass', () => {
    for (const window of Object.values(ALL)) {
      const f = findOf(2)
      const p = planOf(f, window)
      const g = stand(2, window)
      const [a, b] = p.marks
      g.tap(xy(along(a!, 72, p.r - 6)))
      expect(made(g).at).toEqual([70, null])
      const lit = (): number => [...svg(g).matchAll(/>330</g)].length
      expect(lit()).toBe(2) // one compass, each number with its edge
      const middle = (): string =>
        /<circle cx="([\d.]+)" cy="([\d.]+)" r="[\d.]+" fill="#fffdf4" fill-opacity=".94"/
          .exec(svg(g))
          ?.slice(1)
          .join() ?? ''
      const at = (m: { x: number; y: number }): string =>
        [m.x, m.y].map((v) => String(Math.round(v * 10) / 10)).join()
      expect(middle()).toBe(at(a!))
      g.tap(xy(b!))
      expect(middle()).toBe(at(b!))
      const s = sheet(p.card, f, p.tall, p.small)
      const row = s.rows[0]!.box
      g.tap([row.x + row.w / 2, row.y + row.h / 2])
      expect(middle()).toBe(at(a!))
      expect(made(g).at).toEqual([70, null])
      g.game.stop()
    }
  })
  it('SV-02: each place lights up as it is passed, with a click; the further out the finger, the finer it turns', () => {
    const f = findOf(2)
    const p = planOf(f, WINDOWS.wide)
    const g = stand(2, WINDOWS.wide, { at: [40, null], wrote: [null, null] })
    const m = p.marks[0]!
    const before = g.played.filter((s) => s === 'tick').length
    g.send('down', handles(g)[0]!)
    for (let d = 40; d <= 82; d += 2) {
      g.send('move', xy(along(m, d, 140)))
      run(0.02)
      expect(svg(g)).toContain('#ffb51f') // the mark it would stay at
    }
    expect(g.played.filter((s) => s === 'tick').length - before).toBe(4)
    g.send('up', xy(along(m, 82, 140)))
    run(0.4)
    expect(svg(g)).not.toContain('#ffb51f')
    expect(made(g).at[0]).toBe(80)
    // The same few dp far out are less of a turn.
    const moved = (far: number): number => {
      const q = along(m, 80, far)
      return Math.abs(bearing(m, { x: q.x, y: q.y + 12 }) - 80)
    }
    expect(moved(300)).toBeLessThan(moved(120) / 2)
  })
  it('SV-15, SV-16, SV-19: stays only at the places of its level, by keys as well', () => {
    for (const [level, by] of [
      [1, 30],
      [2, 10],
      [5, 5],
    ] as const) {
      const f = findOf(level)
      const g = stand(level, WINDOWS.wide)
      const kind = f.marks[0]!.kind
      g.press(NAME.on(kind, by))
      g.press(NAME.on(kind, by))
      expect(made(g).at[0]).toBe(2 * by)
      for (let i = 0; i < 3; i++) g.press(NAME.back(kind, by))
      expect(made(g).at[0]).toBe(360 - by)
      expect(g.said()).toContain(`The oak string points to ${String(360 - by)}°.`)
      g.game.stop()
    }
  })
  it('EW-02: nothing but the compass says where a string points, and nothing says whether that is right', () => {
    const look = (w: Work): string[] => {
      const g = stand(1, WINDOWS.wide, w)
      const all = art(g)
      const colors = [...new Set(svg(g).match(/#[0-9a-f]{6}/g))].sort().join()
      g.game.stop()
      return [all.sort().join('|'), colors]
    }
    const f = findOf(1)
    expect(look(answer(f))).toEqual(look({ at: [30, 330], wrote: [null, null] }))
  })
  it('SV-03: the compass has 12 numbers, four badges and its marks, by tens, and by fives at level 5', () => {
    const marks = (level: Level): number => {
      const g = stand(level, WINDOWS.wide)
      for (const d of [0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330])
        expect(art(g)).toContain(String(d))
      for (const c of ['N', 'E', 'S', 'W'])
        expect(art(g).filter((t) => t === c).length).toBeGreaterThanOrEqual(1)
      const fives = [...g.root.querySelectorAll('#art path[stroke="#6d6478"]')]
      const n = fives.reduce((s, e) => s + (e.getAttribute('d')!.match(/M/g)?.length ?? 0), 0)
      g.game.stop()
      return n
    }
    expect([marks(1), marks(3), marks(5)]).toEqual([0, 0, 36])
  })
  it('SV-07: Dig is live as soon as two strings cross, and once all of them are pulled', () => {
    const dig = (level: Level, at: (number | null)[]): boolean => {
      const g = stand(level, WINDOWS.wide, { at, wrote: at.map(() => null) })
      const can = !g.key(/^Dig/).node.disabled
      g.game.stop()
      return can
    }
    expect(dig(1, [60, null])).toBe(false)
    expect(dig(1, [60, 300])).toBe(true)
    expect(dig(1, [240, 120])).toBe(true) // they never cross, and are both pulled
    expect(dig(3, [70, null, null])).toBe(false)
    expect(dig(3, [70, null, 130])).toBe(true)
    expect(dig(3, [250, null, 300])).toBe(false)
  })
  it('SV-04: a ring glows wherever two pulled strings cross, chest or none', () => {
    const rings = (at: (number | null)[]): number => {
      const g = stand(3, WINDOWS.wide, { at, wrote: at.map(() => null) })
      const n = [...g.root.querySelectorAll('#art circle[stroke="#d8412c"]')].length
      g.game.stop()
      return n
    }
    expect(rings([null, null, null])).toBe(0)
    expect(rings([70, null, 130])).toBe(1)
    expect(rings([70, 160, 130])).toBe(3)
  })
  it('SV-17: a string that is pointed at the barn stops at its wall, and the rooster crows', () => {
    const f = findOf(3)
    for (const window of Object.values(ALL)) {
      const p = planOf(f, window)
      const b = p.barn!
      const m = p.marks[0]!
      const d = Math.round(bearing(m, { x: b.x + b.w / 2, y: b.y + b.h / 2 }) / 10) * 10
      const g = stand(3, window)
      bring(g, f, { at: [d, null, null], wrote: [null, null, null] })
      expect(g.played, String(window)).toContain('cluck')
      expect(g.said()).toContain('and stops at the barn')
      g.game.stop()
    }
  })
})

describe('writing a direction (SV-18, SV-19)', () => {
  for (const [name, window] of Object.entries(ALL))
    it(`by − and +, by holding them, and by turning the number (${name})`, () => {
      const f = findOf(4)
      const p = planOf(f, window)
      const s = sheet(p.card, f, p.tall, p.small)
      const g = stand(4, window)
      const row = s.rows.find((r) => r.mark === 0)!
      const mid = (r: { x: number; y: number; w: number; h: number }): Size => [
        r.x + r.w / 2,
        r.y + r.h / 2,
      ]
      expect(art(g).filter((t) => t === CARD.blank)).toHaveLength(2)
      g.tap(mid(row.more!))
      g.tap(mid(row.more!))
      expect(made(g).wrote[0]).toBe(20)
      g.tap(mid(row.less!))
      g.tap(mid(row.less!))
      g.tap(mid(row.less!))
      expect(made(g).wrote[0]).toBe(350)
      expect(art(g)).toContain('350°')
      g.send('down', mid(row.more!))
      run(1.5)
      g.send('up', mid(row.more!))
      run(0.1)
      const held = made(g).wrote[0] ?? 0
      expect(held).toBeGreaterThan(70)
      expect(held).toBeLessThan(160)
      const [x, y] = mid(row.num!)
      turn(g, [x, y], [x, y - 46], true)
      expect(made(g).wrote[0]).toBe(held + 30)
      turn(g, [x, y], [x - 46, y])
      expect(made(g).wrote[0]).toBe(held)
      // A tap on it changes nothing.
      g.tap([x, y])
      expect(made(g).wrote[0]).toBe(held)
      expect(row.less!.w).toBeGreaterThanOrEqual(48)
      expect(row.less!.h).toBeGreaterThanOrEqual(48)
      g.game.stop()
    })
  it('SV-18: Dig there is live when both are set; the third says that it is blocked, and the mole asks', () => {
    const g = stand(4, WINDOWS.wide)
    expect(art(g)).toContain(CARD.shut)
    expect(art(g)).toContain(WHERE)
    expect(g.key('Dig there').node.disabled).toBe(true)
    g.press(NAME.more('oak', 10))
    expect(g.key('Dig there').node.disabled).toBe(true)
    g.press(NAME.less('well', 10))
    expect(g.key('Dig there').node.disabled).toBe(false)
    expect(g.said()).toContain('From the well you wrote 350°.')
    expect(g.labels().some((l) => l.includes('mill,'))).toBe(false)
  })
  it('the compass goes to the landmark that is touched, by keys too, and shows the turn to its string', () => {
    const f = findOf(4)
    const p = planOf(f, WINDOWS.square)
    const g = stand(4, WINDOWS.square)
    g.press(NAME.compass('well'))
    expect(g.key(NAME.compass('well')).node.getAttribute('aria-pressed')).toBe('true')
    g.tap(xy(p.marks[0]!))
    expect(g.key(NAME.compass('oak')).node.getAttribute('aria-pressed')).toBe('true')
    expect(svg(g)).toContain('rgba(104, 182, 236, .46)')
  })
  it('SV-19: both parts of level 5 are on the card, one direction is there already, and the other is asked', () => {
    for (const window of Object.values(ALL)) {
      const g = stand(5, window)
      for (const t of [
        CARD.buried,
        CARD.mole,
        '85°',
        '310°',
        'Oak 130°',
        CARD.done,
        CARD.blank,
        WHERE,
        'Small marks: 5°',
      ])
        expect(art(g), t).toContain(t)
      expect(art(g)).not.toContain('215°')
      g.game.stop()
    }
  })
})

describe('the job (SV-22, FR-02)', () => {
  it('stays as it is until Dig', () => {
    for (const level of [1, 2, 3, 4, 5] as const) {
      const f = findOf(level)
      const g = stand(level, WINDOWS.wide)
      expect(g.line()).toBe(OPENINGS[f.job])
      bring(g, f, answer(f))
      expect(g.line()).toBe(OPENINGS[f.job])
      expect(g.root.getElementById('line')?.style.opacity).toBe('1')
      g.game.stop()
    }
  })
  it('SV-05: the card says every direction of the round, and how to count', () => {
    for (const level of [1, 2, 3] as const)
      for (const r of ROUNDS.pool(level)) {
        const g = stand(level, WINDOWS.wide, null, r.id)
        const all = art(g)
        for (const m of r.marks)
          for (const d of m.to) if (d !== null) expect(all, r.id).toContain(`${String(d)}°`)
        expect(all).toContain('Small marks: 10°')
        if (level === 3) expect(all).toContain(CARD.shut)
        else expect(all.join(' ')).toContain('Count from North, the way a clock goes')
        expect(all).toContain(level === 3 ? CARD.way : CARD.point)
        g.game.stop()
      }
  })
})

describe('what is kept (SH-08, SH-50)', () => {
  it('comes back as it was, and puts away what the round can’t have', () => {
    for (const level of [1, 2, 3, 4, 5] as const) {
      const f = findOf(level)
      const g = stand(level, WINDOWS.tall, answer(f))
      expect(made(g)).toEqual(answer(f))
      g.game.stop()
      const pulled = f.marks.findIndex((_, i) => pulls(f, i))
      for (const odd of [
        { at: f.marks.map(() => 7), wrote: f.marks.map(() => null) },
        { at: f.marks.map(() => 360), wrote: f.marks.map(() => null) },
        { at: [60], wrote: [null] },
        { at: f.marks.map(() => null), wrote: f.marks.map((_, i) => (i === pulled ? 30 : null)) },
        { at: f.marks.map(() => 30), wrote: f.marks.map(() => 30) },
      ]) {
        if (level === 4 && odd.wrote.every((d) => d === null) && odd.at.every((d) => d === null))
          continue
        const h = stand(level, WINDOWS.wide, odd as Work)
        expect(made(h), JSON.stringify(odd)).toEqual(fresh(f))
        h.game.stop()
      }
    }
  })
  it('a turned phone keeps every direction', () => {
    const f = findOf(3)
    const a = stand(3, WINDOWS.wide, answer(f))
    const b = stand(3, WINDOWS.tall, answer(f))
    expect(made(a)).toEqual(made(b))
  })
})
