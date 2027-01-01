// Fold and snip up close (specs/games/w04-compass-point.md CO-301 to CO-306): fingers, keys, what is kept and what is said.
import { describe, expect, it } from 'vitest'
import * as table from '../../src/town-games/fold-and-snip/open.ts'
import * as paper from '../../src/town-games/fold-and-snip/paper.ts'
import { PICTURES } from '../../src/town-games/fold-and-snip/pictures.ts'
import { made } from './eulerwick-solve.ts'
import { EACH, type Game, middle, POINTERS, pull, SHAPES } from './fourfair-hand.ts'
import { holdUpClose, open, run, screen } from './up-close.ts'

const square = (g: Game, s: string) => g.key(new RegExp(`^Row ${String(Number(s[1]) + 1)}, place ${String(Number(s[0]) + 1)}(,|$)`)) // prettier-ignore
const NAMES = { book: 'like a book', up: 'bottom up', corner: 'corner up', twice: 'twice', thrice: 'three times' } // prettier-ignore
const fold = (g: Game, f: paper.Fold) => g.key(`Fold it: ${NAMES[f]}`)
const last = (g: Game) => paper.read(g.wrote.at(-1) ?? '')
const shows = (g: Game): string => g.art.textContent

describe('fold and snip, up close', () => {
  it.each(EACH)(
    'CO-302: in a window of %s taps snip squares out and put them back, till the snips are gone',
    (size) => {
      screen.size = [...size]
      for (const type of POINTERS) {
        const g = open(table)
        expect(shows(g)).toContain('Snips left: 3')
        expect(shows(g)).toContain('Tap squares to snip')
        const [x, y] = middle(square(g, '11'))
        // the square is shown before it is let go, and the finger can still slide to another
        g.send('down', x, y, { pointerType: type })
        expect(g.wrote).toEqual([])
        const to = middle(square(g, '22'))
        pull(g, [x, y], to, { type })
        expect(last(g)?.cut).toEqual(['22'])
        expect(g.line()).toBe(false)
        expect(shows(g)).toContain('Snips left: 2')
        expect(shows(g)).toContain('Tap again to put back')
        g.tap(...to)
        expect(last(g)?.cut).toEqual([])
        for (const s of ['00', '11', '22']) g.tap(...middle(square(g, s)))
        const wrote = g.wrote.length
        g.tap(...middle(square(g, '33')))
        expect(g.wrote).toHaveLength(wrote)
        expect(g.said()).toContain('No snips left')
        pull(g, middle(square(g, '11')), middle(square(g, '12')), { type, end: 'cancel' })
        expect(g.wrote).toHaveLength(wrote)
      }
    },
  )

  it.each(EACH)(
    'CO-303: in a window of %s it opens, a crease at a time, into the picture, and is drawn on',
    (size) => {
      screen.size = [...size]
      const way = made(2)
      const g = open(table, { kept: paper.write({ ...way, open: false }) })
      g.tap(...middle(g.key('Open the paper')))
      expect(last(g)).toEqual(way)
      run(0.4)
      // it says nothing of how it will come out while it is still on its way
      expect(shows(g)).not.toContain('Snowflake!')
      expect(g.played.filter((s) => s === 'cloth')).toHaveLength(1)
      run(3)
      expect(g.played.filter((s) => s === 'cloth')).toHaveLength(2)
      expect(g.played).toContain('star')
      expect(shows(g)).toContain('Snowflake!')
      expect(g.art.querySelector('[data-drawn]')).not.toBeNull()
      expect(g.said()).toBe('It is the picture: snowflake!')
      g.tap(...middle(g.key('Next picture')))
      expect(g.wrote.at(-1)).toBe(paper.write(paper.fresh(3)))
      expect(shows(g)).toContain('Make this: cat')
      expect(g.art.querySelector('[data-drawn]')).toBeNull()
    },
  )

  it.each(EACH)(
    'CO-301, CO-305: in a window of %s a fold is chosen, and what is wrong is shown and can be put right',
    (size) => {
      screen.size = [...size]
      const g = open(table, { kept: paper.write(paper.fresh(3)) })
      expect(shows(g)).toContain('First choose')
      expect(g.key('Open the paper').node.hidden).toBe(true)
      g.tap(...middle(fold(g, 'up')))
      expect(fold(g, 'up').node.getAttribute('aria-pressed')).toBe('true')
      run(1)
      g.tap(...middle(fold(g, 'book')))
      run(1)
      const way = made(3)
      for (const s of way.cut.slice(1)) g.tap(...middle(square(g, s)))
      g.tap(...middle(g.key('Open the paper')))
      run(3)
      expect(shows(g)).toContain('the red squares')
      expect(g.art.querySelectorAll('rect[stroke="#d8362a"]')).toHaveLength(2)
      expect(g.said()).toMatch(/^Not yet/)
      expect(g.art.querySelector('[data-drawn]')).toBeNull()
      g.tap(...middle(g.key('Fold it back')))
      run(1)
      expect(last(g)?.cut).toEqual(way.cut.slice(1))
      g.tap(...middle(square(g, way.cut[0] ?? '')))
      g.tap(...middle(g.key('Open the paper')))
      run(4)
      expect(shows(g)).toContain('Cat!')
    },
  )

  it('CO-304, TG-24: every picture can be made with keys alone, each looks like itself, and then the first again', () => {
    const g = open(table)
    const seen = new Set<string>()
    PICTURES.forEach((p, i) => {
      expect(shows(g)).toContain(p.name.toLowerCase())
      const way = made(i)
      if (p.folds.length > 1 && way.fold) fold(g, way.fold).node.click()
      run(1)
      for (const s of way.cut) square(g, s).node.click()
      expect(shows(g)).toContain('No snips left')
      g.key('Open the paper').node.click()
      run(5)
      expect(g.said(), p.name).toBe(`It is the picture: ${p.name.toLowerCase()}!`)
      seen.add(g.art.querySelector('[data-drawn]')?.innerHTML ?? '')
      g.key('Next picture').node.click()
    })
    expect(seen.size).toBe(PICTURES.length)
    expect(g.wrote.at(-1)).toBe(paper.write(paper.NEW))
  }, 60_000)

  it('TG-24: a square is never narrower than 40 on the smallest phone, and the one under the finger is shown', () => {
    for (const size of SHAPES) {
      screen.size = [...size]
      const g = open(table)
      const [a, b] = [square(g, '11'), square(g, '21')]
      expect(Math.hypot(a.x - b.x, a.y - b.y), size.join(' by ')).toBeGreaterThanOrEqual(40)
      const before = g.art.innerHTML
      g.send('down', ...middle(a))
      expect(g.art.innerHTML).not.toBe(before)
      g.send('cancel', ...middle(a))
    }
  })

  it('TG-22, TG-26, TG-50: leaving while it opens is leaving after it; calm, it is open at once', () => {
    const way = made(3)
    for (const calm of [false, true]) {
      const g = open(table, { kept: paper.write({ ...way, open: false }), calm })
      g.key('Open the paper').node.click()
      if (!calm) g.game.rest()
      else run(5)
      expect(g.wrote).toEqual([paper.write(way)])
      expect(g.key('Next picture').node.hidden).toBe(false)
      expect(shows(g)).toContain('Cat!')
    }
  })

  it('CO-302: Open it does nothing but say so before anything is snipped', () => {
    const g = open(table)
    g.tap(...middle(g.key('Open the paper')))
    expect(g.wrote).toEqual([])
    expect(g.said()).toBe('Snip something out first.')
  })
})

holdUpClose([['Fold and snip', table]])
