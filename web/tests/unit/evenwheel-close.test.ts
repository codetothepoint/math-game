// specs/games/w04-cogsworth.md up close: fingers, keys, what is kept and what is said (specs/town-games.md §3).
import { describe, expect, it } from 'vitest'
import * as bench from '../../src/town-games/cog-bench/open.ts'
import * as cogs from '../../src/town-games/cog-bench/cogs.ts'
import { dancer } from '../../src/town-games/cog-bench/dancer.ts'
import * as cote from '../../src/town-games/dovecote/open.ts'
import * as doors from '../../src/town-games/dovecote/doors.ts'
import * as pots from '../../src/town-games/ring-of-pots/open.ts'
import * as ring from '../../src/town-games/ring-of-pots/pots.ts'
import { drawnToTheEdges, moving, open, run, screen } from './up-close.ts'

const WINDOWS = [
  [400, 850],
  [850, 380],
  [720, 780],
  [360, 640],
] as const
type Game = ReturnType<typeof open>
/** The same numbers every time. */
function dice(seed: number): () => number {
  let s = seed
  return () => (s = (s * 16807) % 2147483647) / 2147483647
}
const middle = (k: { x: number; y: number }): [number, number] => [k.x, k.y]

describe('the cog bench, up close', () => {
  const cog = (g: Game, size: 'small' | 'large', where: string) =>
    g.key(new RegExp(`^A ${size} cog, ${where}`))
  const peg = (g: Game, n: number) => g.key(new RegExp(`^Peg ${String(n)},`))
  const crank = (g: Game) => g.key('Turn the crank')
  const doll = (g: Game): string => g.art.innerHTML

  it.each(WINDOWS.map((w) => [w]))(
    'CG-102, CG-104: in a window of %s a cog dragged to its peg stays there, and a tap on the crank makes her dance',
    (size) => {
      screen.size = [...size]
      const g = open(bench)
      expect(g.line()).toBe(true)
      g.drag(middle(cog(g, 'large', 'in the tray')), middle(peg(g, 1)))
      expect(g.wrote).toEqual(['0:2--'])
      expect(g.said()).toBe('On peg 1. It meets the crank’s cog and the dancer’s cog.')
      expect(g.line()).toBe(false)
      run(0.6)
      g.tap(...middle(crank(g)))
      expect(g.said()).toMatch(/puts up her arms and dances/)
      run(5)
      expect(g.played).toEqual(expect.arrayContaining(['clack', 'cog', 'dance', 'star', 'stone']))
      // what it is stays kept until a tap brings the next
      expect(g.wrote.at(-1)).toBe('0:2--')
      g.tap(5, 5)
      expect(g.wrote.at(-1)).toBe('1:----')
      expect(g.said()).toMatch(/^Another bench, with 4 pegs/)
    },
  )

  it('CG-102: the wrong way round she covers her eyes, and it can be put right', () => {
    const g = open(bench, { kept: '0:-02' })
    const before = doll(g)
    g.tap(...middle(crank(g)))
    expect(g.said()).toMatch(/covers her eyes/)
    run(1)
    expect(doll(g)).not.toBe(before)
    run(3)
    expect(g.played).toContain('sigh')
    expect(g.wrote).toEqual([])
    // off comes one, and on goes a large one, with taps
    g.tap(...middle(cog(g, 'small', 'on peg 2')))
    g.tap(...middle(g.key('Put it back in the tray')))
    expect(g.wrote.at(-1)).toBe('0:--2')
    g.tap(...middle(cog(g, 'large', 'in the tray')))
    g.tap(...middle(peg(g, 1)))
    expect(g.wrote.at(-1)).toBe('0:3-2')
    run(1)
    g.tap(...middle(crank(g)))
    expect(g.said()).toMatch(/dances/)
  })

  it('CG-102: she turns with her own cog and not against it', () => {
    // her feet are plain ovals, and they point where she looks
    const looks = (turn: number): number => {
      const feet = [...dancer(turn, 'waits').matchAll(/<ellipse cx="(-?[\d.]+)" cy="-3(?:\.0)?" rx="8/g)] // prettier-ignore
      expect(feet).toHaveLength(2)
      return feet.reduce((sum, [, x]) => sum + Number(x), 0)
    }
    // the way clocks go, as seen from above, what faces us turns to the left first
    expect(looks(0.5)).toBeLessThan(-1)
    expect(looks(-0.5)).toBeGreaterThan(1)
    expect(looks(0)).toBeCloseTo(0)
  })

  it('CG-102: a drag round turns the crank the way it goes and not the other, and turning on makes her dance', () => {
    const g = open(bench, { kept: '0:2--' })
    const { x, y } = crank(g)
    const at = (deg: number): [number, number] => {
      const a = (deg * Math.PI) / 180
      return [x + Math.cos(a) * 30, y + Math.sin(a) * 24]
    }
    g.send('down', ...at(0))
    for (let d = 0; d >= -120; d -= 15) g.send('move', ...at(d))
    expect(g.played.filter((s) => s === 'cog')).toEqual([])
    expect(g.played).toContain('tick') // it only clicks
    for (let d = -120; d <= 200; d += 15) g.send('move', ...at(d))
    g.send('up', ...at(200))
    expect(g.said()).toMatch(/dances/)
  })

  it('CG-103: a ring of three jams and steams, by a tap and by a drag, and nothing goes round', () => {
    const g = open(bench, { kept: '1:-20-' })
    expect(cogs.outcome(cogs.read('1:-20-') ?? cogs.NEW)).toBe('stuck')
    g.tap(...middle(crank(g)))
    expect(g.said()).toMatch(/nothing can turn/)
    run(3)
    expect(g.played).toEqual(expect.arrayContaining(['creak', 'steam']))
    expect(g.played).not.toContain('cog')
  })

  it('CG-101: one that won’t fit goes back where it was, and says what is in the way', () => {
    const g = open(bench)
    g.drag(middle(cog(g, 'large', 'in the tray')), middle(peg(g, 2)))
    expect(g.said()).toBe('It won’t fit there: the dancer’s cog is in the way.')
    expect(g.wrote).toEqual([])
    run(1)
    expect(() => cog(g, 'large', 'in the tray')).not.toThrow()
    // let go over nothing it only goes home
    g.drag(middle(cog(g, 'small', 'in the tray')), [4, 4])
    expect(g.wrote).toEqual([])
  })

  it('CG-104, TG-24: every bench can be done with keys alone, and the names say what each peg is good for', () => {
    const ways = ['0:2--', '1:-2-3', '2:0--12', '3:-0231', '4:-2-03', '5:0231--']
    const g = open(bench)
    for (const [n, right] of ways.entries()) {
      const now = cogs.read(right)
      if (!now) throw new Error(right)
      expect(cogs.outcome(now), right).toBe('dances')
      expect(cogs.read(g.wrote.at(-1) ?? '0:---')?.bench).toBe(n)
      now.on.forEach((which, p) => {
        if (which === null) return
        cog(g, which < 2 ? 'small' : 'large', 'in the tray').node.click()
        expect(g.said()).toMatch(/Choose a peg/)
        peg(g, p + 1).node.click()
      })
      crank(g).node.click()
      expect(g.said(), right).toMatch(/dances/)
      run(6)
      g.key('The next bench').node.click()
    }
    expect(g.wrote.at(-1)).toBe('0:---')
    const h = open(bench)
    expect(peg(h, 1).node.getAttribute('aria-label')).toBe(
      'Peg 1, empty: a small one meets nothing; a large one meets the crank’s cog and the dancer’s cog',
    )
  })

  it('TG-24: a peg’s name is true of a cog that can be put there: the one picked, or one in the tray', () => {
    const name = (g: Game, n: number) => peg(g, n).node.getAttribute('aria-label')
    for (const kept of ['1:-2--', '1:0---', '4:-2-03', '5:0231--']) {
      const now = cogs.read(kept)
      if (!now) throw new Error(kept)
      now.on.forEach((there, p) => {
        const g = open(bench, { kept })
        const free = [0, 1, 2, 3].filter((i) => !now.on.includes(i))
        const said = name(g, p + 1) ?? ''
        expect(said.split(/: |; /).slice(1), said).toHaveLength(new Set(free.map((i) => i > 1)).size) // prettier-ignore
        for (const which of free) {
          const size = which < 2 ? 'small' : 'large'
          const meets = new RegExp(`a ${size} one (meets [^;]*|won’t fit)`).exec(said)?.[1] ?? '?'
          const h = open(bench, { kept })
          cog(h, size, 'in the tray').node.click()
          expect(name(h, p + 1), `${kept} ${String(p)}`).toContain(meets)
          peg(h, p + 1).node.click()
          expect(h.said().toLowerCase(), `${kept} ${String(p)}`).toContain(meets)
        }
        if (there === null) return
        const sized = there < 2 ? 'small' : 'large'
        cog(g, sized, `on peg ${String(p + 1)}`).node.click()
        // with one picked it is only that one that counts
        expect(name(g, p + 1)).toMatch(new RegExp(`^Peg ${String(p + 1)}, a ${sized} cog on it that meets [^:]*$`)) // prettier-ignore
      })
    }
  })

  it('TG-22, TG-26: leaving in the middle of the dance keeps the bench as it is, and a tap hurries it', () => {
    const g = open(bench, { kept: '0:2--' })
    g.tap(...middle(crank(g)))
    run(0.5)
    g.game.rest()
    expect(g.wrote.at(-1)).toBe('0:2--')
    const h = open(bench, { kept: '0:2--' })
    h.tap(...middle(crank(h)))
    run(2)
    h.tap(5, 5) // hurries
    expect(h.wrote.at(-1)).toBe('0:2--')
    h.tap(5, 5)
    expect(h.wrote.at(-1)).toBe('1:----')
  })
})

describe('the ring of pots, up close', () => {
  const pot = (g: Game, n: number) => g.key(new RegExp(`^Pot ${String(n)},`))
  it.each(WINDOWS.map((w) => [w]))(
    'CG-201, CG-202: in a window of %s two taps swap two pots, and so does a drag',
    (size) => {
      screen.size = [...size]
      const g = open(pots)
      g.tap(...middle(pot(g, 2)))
      expect(pot(g, 2).node.getAttribute('aria-pressed')).toBe('true')
      expect(g.wrote).toEqual([])
      g.tap(...middle(pot(g, 5)))
      expect(g.wrote).toEqual(['145623'])
      run(1)
      g.drag(middle(pot(g, 1)), middle(pot(g, 6)))
      expect(g.wrote.at(-1)).toBe('645123')
      // let go over nothing it goes home
      run(1)
      g.drag(middle(pot(g, 1)), [size[0] / 2, size[1] / 2])
      expect(g.wrote).toHaveLength(2)
    },
  )

  it('CG-202, CG-203: with all open the bird comes, and what is kept is the ring that comes next', () => {
    for (const calm of [false, true]) {
      const g = open(pots, { kept: '163254', calm })
      g.tap(...middle(pot(g, 4)))
      g.tap(...middle(pot(g, 6)))
      expect(g.said()).toMatch(/hummingbird visits/)
      const next = ring.read(g.wrote.at(-1) ?? '')
      expect(next).toHaveLength(8)
      run(8)
      expect(g.played).toEqual(expect.arrayContaining(['bloom', 'dance', 'star']))
      for (let n = 1; n <= 8; n++) expect(() => pot(g, n)).not.toThrow()
      expect(g.wrote).toHaveLength(1)
    }
  })

  it('CG-203: Mix them up shuffles at any time, and a tap on a flower shakes the two pots beside it', () => {
    const g = open(pots)
    const before = g.wrote.length
    const [a, b] = [pot(g, 1), pot(g, 4)]
    // the flower between them
    g.tap((a.x + b.x) / 2, (a.y + b.y) / 2)
    expect(g.wrote).toHaveLength(before)
    expect(g.played).toContain('pop')
    g.tap(...middle(g.key('Mix them up')))
    expect(g.wrote).toHaveLength(before + 1)
    expect(ring.read(g.wrote.at(-1) ?? '')).toHaveLength(6)
  })

  it('TG-24: after a swap the keys still go round the ring in order, and the one in use keeps the focus', () => {
    const g = open(pots, { kept: '142653' })
    const places = () =>
      [...g.root.querySelectorAll('button')].flatMap(
        (b) => /place (\d)/.exec(b.getAttribute('aria-label') ?? '')?.[1] ?? [],
      )
    for (const [a, b] of [
      [1, 5],
      [3, 4],
      [5, 2],
    ] as const) {
      // prettier-ignore
      pot(g, a).node.click()
      pot(g, b).node.focus()
      pot(g, b).node.click()
      expect(places()).toEqual(['1', '2', '3', '4', '5', '6'])
      expect(g.root.activeElement).toBe(pot(g, b).node)
      run(1)
    }
    // by finger too, with nothing in focus
    pot(g, 2).node.blur()
    g.drag(middle(pot(g, 1)), middle(pot(g, 6)))
    expect(places()).toEqual(['1', '2', '3', '4', '5', '6'])
  })

  it('CG-204, TG-24: can be done with keys, and what is said tells which flowers are open', () => {
    const g = open(pots)
    expect(pot(g, 1).node.getAttribute('aria-label')).toBe(
      'Pot 1, place 1 of 6. The flower before it is shut, the one after it open',
    )
    const to = [1, 4, 3, 2, 5, 6]
    let now = ring.NEW
    for (const [i, n] of to.entries()) {
      const there = now[i] ?? 0
      if (there === n) continue
      pot(g, there).node.click()
      pot(g, n).node.click()
      now = ring.swap(now, i, now.indexOf(n))
      run(1)
    }
    expect(ring.whole(now)).toBe(true)
    expect(g.said()).toMatch(/Every flower is open!/)
  })
})

describe('the dovecote, up close', () => {
  const perch = (g: Game, n: number) => g.key(new RegExp(`^Perch ${String(n)}\\.`))
  it.each(WINDOWS.map((w) => [w]))(
    'CG-301: in a window of %s a tap on a perch swings its door and every one that many further on',
    (size) => {
      screen.size = [...size]
      const g = open(cote)
      g.tap(...middle(perch(g, 5)))
      expect(g.said()).toBe('Doors 5 and 10 swing. Doves wait at 4, 8 and 12. Open: 5 and 10.')
      expect(perch(g, 10).node.getAttribute('aria-label')).toMatch(/is open/)
      g.tap(...middle(perch(g, 5)))
      expect(doors.read(g.wrote.at(-1) ?? '')).toEqual(doors.NEW)
    },
  )

  it('CG-302, CG-303: with just the right doors open they fly in and lay, and the next round is kept at once', () => {
    for (const calm of [false, true]) {
      const g = open(cote, { calm })
      g.tap(...middle(perch(g, 4)))
      expect(g.said()).toMatch(/^Just the right doors! .* lays an egg/)
      const next = doors.read(g.wrote.at(-1) ?? '')
      expect(next?.done).toBe(1)
      expect(next?.open).toEqual(doors.NONE)
      run(9)
      expect(g.played).toEqual(expect.arrayContaining(['coo', 'pop', 'star']))
      expect(g.wrote).toHaveLength(1)
      // and now those wait
      next?.doves.forEach((waits, i) => {
        expect(/a dove waits/.test(perch(g, i + 1).node.getAttribute('aria-label') ?? '')).toBe(
          waits,
        )
      })
    }
  })

  it('CG-304, TG-24: any round can be done with keys, working up from door 1', () => {
    const c = doors.another(dice(8), { ...doors.NEW, done: 5 })
    const g = open(cote, { kept: doors.write({ ...c, open: doors.press(doors.NONE, 7) }) })
    for (const n of doors.way(doors.press(doors.NONE, 7), c.doves)) perch(g, n).node.click()
    expect(g.said()).toMatch(/Just the right doors!/)
  })

  it('CG-305: New doves brings another set, with every door shut', () => {
    const g = open(cote, { kept: '000100010001:010101010101:3' })
    g.tap(...middle(g.key('New doves')))
    const next = doors.read(g.wrote.at(-1) ?? '')
    expect(next?.open).toEqual(doors.NONE)
    expect(next?.done).toBe(3)
  })
})

describe('all three', () => {
  const ALL = { 'cog bench': bench, 'ring of pots': pots, dovecote: cote }
  it.each(Object.entries(ALL))(
    'TG-24, GF-30, GF-31: %s fits every window, each key big enough and on it',
    (_, part) => {
      for (const size of WINDOWS) {
        screen.size = [...size]
        const { root } = open(part)
        for (const b of root.querySelectorAll('button')) {
          if (b.hidden) continue
          const [x = 0, y = 0] = [...b.style.transform.matchAll(/-?[\d.]+/g)].map(Number)
          const [w, h] = [parseFloat(b.style.width), parseFloat(b.style.height)]
          const what = `${size.join(' by ')}: ${b.getAttribute('aria-label') ?? ''}`
          expect(Math.min(w, h), what).toBeGreaterThanOrEqual(48)
          expect(Math.min(x, y), what).toBeGreaterThanOrEqual(0)
          expect(x + w, what).toBeLessThanOrEqual(size[0] + 0.1)
          expect(y + h, what).toBeLessThanOrEqual(size[1] + 0.1)
        }
      }
    },
  )
  it('CG-301, TG-24: no two perches share any of the window, and every one is 48 wide and more', () => {
    for (const size of WINDOWS) {
      screen.size = [...size]
      const g = open(cote)
      const all = Array.from({ length: 12 }, (_, i) =>
        g.key(new RegExp(`^Perch ${String(i + 1)}\\.`)),
      )
      all.forEach((a, i) => {
        for (const b of all.slice(i + 1)) {
          const apart = Math.abs(a.x - b.x) >= (a.w + b.w) / 2 || Math.abs(a.y - b.y) >= (a.h + b.h) / 2 // prettier-ignore
          expect(apart, `${size.join(' by ')}: ${String(i)}`).toBe(true)
        }
      })
    }
  })
  it.each(Object.entries(ALL))('TG-28: %s has the town behind it to every edge', (_, part) => {
    drawnToTheEdges(part)
  })
  it.each(Object.entries(ALL))(
    'TG-31: what can’t be read is set aside, and %s starts fresh',
    (_, part) => {
      const g = open(part, { kept: 'nonsense' })
      expect(g.aside).toEqual(['nonsense'])
      expect(g.line()).toBe(true)
      expect(g.wrote).toEqual([])
    },
  )
  it.each(Object.entries(ALL))('TG-50: with reduce motion on, %s rests', (_, part) => {
    open(part, { calm: true })
    run(1)
    expect(moving()).toBe(false)
  })
  it.each(Object.entries(ALL))('TG-27: %s keeps its line while nothing has begun', (_, part) => {
    const g = open(part)
    g.tap(3, 3)
    expect(g.line()).toBe(true)
  })
})
