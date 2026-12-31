// Four colors up close (specs/games/w04-fairgrounds.md FF-101 to FF-106): fingers, keys, what is kept and what is said.
import { describe, expect, it } from 'vitest'
import * as colors from '../../src/town-games/four-colors/field.ts'
import * as tents from '../../src/town-games/four-colors/open.ts'
import {
  each,
  EACH,
  FLICKS,
  type Game,
  middle,
  POINTERS,
  pull,
  share,
  SHAPES,
} from './fourfair-hand.ts'
import { painted } from './fourfair-solve.ts'
import { holdUpClose, open, run, screen } from './up-close.ts'

describe('four colors, up close', () => {
  const pot = (g: Game, c: number) => g.key(new RegExp(`^${['Red', 'Blue', 'Yellow', 'Green'][c] ?? ''} paint`)) // prettier-ignore
  const tent = (g: Game, i: number) => g.key(new RegExp(`^Tent ${String(i + 1)},`))
  const last = (g: Game) => colors.read(g.wrote.at(-1) ?? '')

  it.each(EACH)(
    'FF-101: in a window of %s a drag from a pot paints the tent it ends on, near the field’s edge too',
    (size) => {
      screen.size = [...size]
      for (const [type, flick] of [
        ['touch', 1],
        ...share(each(POINTERS, FLICKS, [0], [0]), size),
      ] as const) {
        const g = open(tents)
        const how = { type, ...(flick !== undefined && { flick }) }
        pull(g, middle(pot(g, 2)), middle(tent(g, 3)), how)
        expect(last(g)?.paint[3]).toBe(2)
        // 30 dp off the field, beside the tent that is nearest there
        const field = colors.FIELDS[0] as colors.Field
        const tall = size[1] > size[0] * 1.3
        const all = field.poles.map((_, i) => tent(g, i))
        const edge = all.reduce((a, b) => ((tall ? b.x > a.x : b.y < a.y) ? b : a))
        const [x, y] = middle(edge)
        const k = Math.hypot((all[0]?.x ?? 0) - (all[1]?.x ?? 0), (all[0]?.y ?? 0) - (all[1]?.y ?? 0)) / Math.hypot(71 - 13.5, 36.5 - 45.5) // prettier-ignore
        const p = field.poles[all.indexOf(edge)] ?? [0, 0]
        pull(g, middle(pot(g, 1)), tall ? [x + p[1] * k + 25, y] : [x, y - p[1] * k - 25], how)
        expect(last(g)?.paint[all.indexOf(edge)]).toBe(1)
        const wrote = g.wrote.length
        // over nothing, and cancelled, it does nothing
        pull(g, middle(pot(g, 1)), [size[0] - 3, size[1] - 3], how)
        pull(g, middle(pot(g, 0)), middle(tent(g, 1)), { type, end: 'cancel' })
        expect(g.wrote).toHaveLength(wrote)
      }
    },
  )

  it.each(EACH)(
    'FF-101, FF-102: in a window of %s taps paint, take off, and show what matches',
    (size) => {
      // prettier-ignore
      screen.size = [...size]
      const g = open(tents)
      expect(g.line()).toBe(true)
      const pair = colors.seamsOf(colors.NEW)[0]
      if (!pair) throw new Error('no seam')
      g.tap(...middle(tent(g, pair.i)))
      expect(last(g)?.paint[pair.i]).toBe(0)
      expect(g.line()).toBe(false)
      // what is to be done stays on the card when the opening line has gone
      expect(g.art.textContent).toMatch(/Tents that touch\s?can’t match\s?Painted:\s?1 of 6 tents/)
      expect(g.art.textContent).not.toContain('two match')
      g.tap(...middle(tent(g, pair.j)))
      expect(g.art.textContent).toContain('two match')
      expect(g.said()).toMatch(/touch and match/)
      g.tap(...middle(pot(g, 3)))
      expect(pot(g, 3).node.getAttribute('aria-pressed')).toBe('true')
      g.tap(...middle(tent(g, pair.j)))
      expect(g.art.textContent).not.toContain('two match')
      g.tap(...middle(tent(g, pair.j)))
      expect(last(g)?.paint[pair.j]).toBeNull()
    },
  )

  it.each(EACH)(
    'FF-101: in a window of %s the brush that shows how rests on one tent alone, and what is under a brush keeps its color',
    (size) => {
      // prettier-ignore
      screen.size = [...size]
      const g = open(tents)
      const where = (): string | undefined =>
        [...g.art.querySelectorAll('g')].map((n) => n.getAttribute('transform') ?? '').find((t) => t.includes('scale(1.25)') && t.includes('rotate(24)')) // prettier-ignore
      // the furthest it goes from its pot, over one round of it
      const from = pot(g, 0)
      let [far, tip] = [0, [0, 0] as readonly number[]]
      const [left = 0, top = 0, wide = 1] = (g.art.getAttribute('viewBox') ?? '').split(' ').map(Number) // prettier-ignore
      const dp = wide / size[0]
      for (let i = 0; i < 90; i++) {
        run(0.05)
        const [, x = 0, y = 0] = (/translate\((-?[\d.]+) (-?[\d.]+)\)/.exec(where() ?? '') ?? []).map(Number) // prettier-ignore
        const p = [(x - left) / dp, (y - top) / dp] as const
        const d = where() ? Math.hypot(p[0] - from.x, p[1] - from.y) : 0
        if (d > far) [far, tip] = [d, p]
      }
      expect(far).toBeGreaterThan(80)
      // a finger's touch tells which tent is under a place
      const under = (x: number, y: number): number => {
        const h = open(tents)
        h.tap(x, y)
        return last(h)?.paint.findIndex((c) => c !== null) ?? -1
      }
      const [x = 0, y = 0] = tip
      const all = [0, 0.5, 1].map((t) =>
        under(x + (Math.sin(0.42) * 120 * t) / dp, y - (Math.cos(0.42) * 120 * t) / dp),
      )
      expect(all[0]).toBeGreaterThanOrEqual(0)
      expect(new Set(all).size).toBe(1)
      // held over a tent, the light on it is an edge and nothing else
      const h = open(tents)
      const to = tent(h, 0)
      h.send('down', ...middle(pot(h, 1)))
      h.send('move', ...middle(to))
      const lit = [...h.art.querySelectorAll('path[stroke="#ffffff"]')].filter((p) => p.getAttribute('stroke-width') === '8') // prettier-ignore
      expect(lit).toHaveLength(1)
      expect(lit[0]?.getAttribute('fill')).toBe('none')
      h.send('cancel', ...middle(to))
    },
  )

  it.each(EACH)('FF-102: in a window of %s more than one pair that matches is said', (size) => {
    screen.size = [...size]
    const seams = colors.seamsOf(colors.NEW)
    const g = open(tents)
    const [one] = seams
    const two = seams.find((s) => s !== one && [s.i, s.j].filter((t) => t === one?.i || t === one?.j).length === 1) // prettier-ignore
    if (!one || !two) throw new Error('no seams')
    const mine = [...new Set([one.i, one.j, two.i, two.j])]
    for (const t of mine.slice(0, 2)) g.tap(...middle(tent(g, t)))
    expect(g.art.textContent).toContain('Oops, two match')
    g.tap(...middle(tent(g, mine[2] ?? 0)))
    expect(g.art.textContent).toContain('Oops, some match')
    expect(g.art.textContent).not.toContain('two match')
  })

  it('FF-103: one with a lock shakes and stays, and has a lock where the others have none', () => {
    const g = open(tents, { kept: '1:------2' })
    expect(tent(g, 6).node.getAttribute('aria-label')).toMatch(/, locked: it stays/)
    expect(tent(g, 5).node.getAttribute('aria-label')).not.toMatch(/locked/)
    g.tap(...middle(tent(g, 6)))
    expect(g.wrote).toEqual([])
    expect(g.played).toContain('wobble')
    expect(g.said()).toBe('Tent 7 stays yellow.')
    expect(g.line()).toBe(true)
  })

  it('FF-104, TG-24: every field can be done with keys alone, and after the last the first comes round', () => {
    const g = open(tents)
    colors.FIELDS.forEach((_, n) => {
      const way = painted(colors.fresh(n), 4)
      way?.paint.forEach((c, i) => {
        if (c === null || colors.isKept(way, i)) return
        pot(g, c).node.click()
        tent(g, i).node.click()
      })
      expect(g.said()).toMatch(/^Every tent is painted/)
      expect(g.key('More tents').node.hidden).toBe(true)
      run(4)
      g.key('More tents').node.click()
    })
    expect(g.wrote.at(-1)).toBe('0:------')
    expect(g.played).toContain('star')
  })

  it('TG-24: every tent and pot has a finger’s breadth to itself in every window', () => {
    for (const size of SHAPES)
      colors.FIELDS.forEach((f, n) => {
        screen.size = [...size]
        const g = open(tents, { kept: colors.write(colors.fresh(n)) })
        const all = [...f.poles.map((_, i) => tent(g, i)), ...[0, 1, 2, 3].map((c) => pot(g, c))]
        all.forEach((a, i) => {
          for (const b of all.slice(i + 1)) expect(Math.hypot(a.x - b.x, a.y - b.y), `${size.join(' by ')}, ${String(n)}`).toBeGreaterThanOrEqual(48) // prettier-ignore
        })
      })
  })

  it('TG-22, TG-26: leaving in the middle of its joy keeps it done', () => {
    const way = painted(colors.NEW, 4) as colors.Fair
    const g = open(tents, { kept: `${colors.write(way).slice(0, -1)}-` })
    pot(g, way.paint[5] ?? 0).node.click()
    tent(g, 5).node.click()
    g.game.rest()
    expect(g.wrote).toEqual([colors.write(way)])
    expect(g.key('More tents').node.hidden).toBe(false)
  })
})

holdUpClose([['Four colors', tents]])
