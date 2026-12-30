// specs/games/w04-cogsworth.md up close: fingers, keys, what is kept and what is said (specs/town-games.md §3).
import { describe, expect, it } from 'vitest'
import * as bee from '../../src/town-games/busy-bee/open.ts'
import * as beds from '../../src/town-games/busy-bee/gardens.ts'
import * as bench from '../../src/town-games/cog-bench/open.ts'
import * as cogs from '../../src/town-games/cog-bench/cogs.ts'
import { dancer } from '../../src/town-games/cog-bench/dancer.ts'
import * as doves from '../../src/town-games/dove-rows/open.ts'
import * as rows from '../../src/town-games/dove-rows/rows.ts'
import * as tables from '../../src/town-games/party-tables/open.ts'
import * as party from '../../src/town-games/party-tables/tables.ts'
import { allIn, homeAgain, seated } from './evenwheel-solve.ts'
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
const turn = (w: number, h: number): void => {
  screen.size = [w, h]
  dispatchEvent(new Event('resize'))
}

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

describe('the busy bee, up close', () => {
  const corner = (g: Game, i: number) =>
    g.key(i ? new RegExp(`^Flower ${String(i)},`) : /^The hive,/)
  const last = (g: Game): string => g.wrote.at(-1) ?? ''

  it.each(WINDOWS.map((w) => [w]))(
    'CG-201, CG-203: in a window of %s taps lead the bee round a garden and home, and the next one comes at a tap',
    (size) => {
      screen.size = [...size]
      const g = open(bee)
      expect(g.line()).toBe(true)
      for (const i of [1, 2, 3, 4, 5]) g.tap(...middle(corner(g, i)))
      expect(last(g)).toBe('0:0,1,2,3,4,5')
      expect(g.line()).toBe(false)
      expect(() => g.key('Next garden')).not.toThrow()
      expect(g.key('Next garden').node.hidden).toBe(true)
      g.tap(...middle(corner(g, 0)))
      expect(last(g)).toBe('0:0,1,2,3,4,5,0')
      expect(g.said()).toMatch(/the bee is home\. Honey/)
      run(6)
      expect(g.played).toEqual(expect.arrayContaining(['bloom', 'dance', 'star']))
      expect(g.key('Next garden').node.hidden).toBe(false)
      g.tap(...middle(g.key('Next garden')))
      expect(last(g)).toBe('1:0')
      expect(g.said()).toMatch(/^Another garden, of 7 flowers/)
    },
  )

  it('CG-201: a finger leads it from flower to flower, and back the way it came', () => {
    screen.size = [850, 380]
    const g = open(bee)
    const [hive, one, two] = [0, 1, 2].map((i) => middle(corner(g, i))) as [number, number][]
    g.send('down', ...hive!)
    g.send('move', ...one!)
    g.send('move', ...two!)
    expect(last(g)).toBe('0:0,1,2')
    g.send('move', ...one!)
    expect(last(g)).toBe('0:0,1')
    g.send('move', ...hive!)
    g.send('up', ...hive!)
    expect(last(g)).toBe('0:0')
  })

  it('CG-202: a tap on the way takes it back there, one where it is one back, and one with no lane shakes its head', () => {
    const g = open(bee, { kept: '0:0,1,2,3,4' })
    g.tap(...middle(corner(g, 2)))
    expect(last(g)).toBe('0:0,1,2')
    run(1)
    g.tap(...middle(corner(g, 2)))
    expect(last(g)).toBe('0:0,1')
    const wrote = g.wrote.length
    g.tap(...middle(corner(g, 4)))
    expect(g.said()).toMatch(/^No lane goes to flower 4 from here/)
    expect(g.played).toContain('wobble')
    expect(g.wrote).toHaveLength(wrote)
  })

  it('CG-202: with no lane left it looks about, and can go back', () => {
    const g = open(bee, { kept: '0:0,3,2,1,5' })
    corner(g, 4).node.click()
    expect(g.said()).toMatch(/There is no lane left to go on\. Go back a little\.$/)
    expect(g.played).toContain('sigh')
    corner(g, 5).node.click()
    expect(last(g)).toBe('0:0,3,2,1,5')
  })

  it('CG-203, TG-24: every garden can be done with keys alone, and after the last the first comes round', () => {
    const g = open(bee)
    beds.GARDENS.forEach((_, n) => {
      const way = homeAgain(beds.fresh(n))?.way ?? []
      for (const i of way.slice(1)) {
        expect(corner(g, i).node.getAttribute('aria-label')).toMatch(/Lanes to /)
        corner(g, i).node.click()
      }
      expect(g.said()).toMatch(/the bee is home/)
      run(5)
      g.key('Next garden').node.click()
    })
    expect(last(g)).toBe('0:0')
  })

  it('TG-24: every flower has a finger’s breadth to itself, also in the biggest garden and the smallest window', () => {
    for (const size of WINDOWS)
      beds.GARDENS.forEach((garden, n) => {
        screen.size = [...size]
        const g = open(bee, { kept: `${String(n)}:0` })
        const all = Array.from({ length: garden.n }, (_, i) => corner(g, i))
        all.forEach((a, i) => {
          for (const b of all.slice(i + 1))
            expect(Math.hypot(a.x - b.x, a.y - b.y), `${size.join(' by ')}, ${String(n)}`).toBeGreaterThanOrEqual(48) // prettier-ignore
        })
      })
  })

  it('CG-205, TG-27: a garden that is done opens with its sign, and without the line, which wouldn’t be true', () => {
    const g = open(bee, { kept: '0:0,1,2,3,4,5,0' })
    expect(g.line()).toBe(false)
    expect(g.key('Next garden').node.hidden).toBe(false)
    expect(open(bee, { kept: '0:0,1,2' }).line()).toBe(true)
  })
})

describe('the dove rows, up close', () => {
  const flock = (g: Game, size: number, color: string) =>
    g.key(new RegExp(`^${String(size)} doves in ${color} scarves`))
  /** The middle of a hole of the first evening: they are found by the free stretches of a row. */
  function hole(g: Game, row: number, col: number): [number, number] {
    const some = flock(g, 3, 'blue')
    some.node.click()
    const all = g.key(new RegExp(`^Row ${String(row)}, 8 free`))
    some.node.click()
    return [all.x - all.w / 2 + ((col - 0.5) * all.w) / 8, all.y]
  }
  const now = (g: Game) => rows.read(g.wrote.at(-1) ?? '')

  it.each(WINDOWS.map((w) => [w]))(
    'CG-301, CG-302: in a window of %s a flock dragged over the holes goes in where they are lit, and out again',
    (size) => {
      screen.size = [...size]
      const other = open(doves) // finding a hole picks a flock
      const [first, end] = [hole(other, 1, 1), hole(other, 1, 8)]
      const g = open(doves)
      expect(g.line()).toBe(true)
      const red = flock(g, 5, 'red')
      // by its first dove
      const from: [number, number] = [red.x - red.w / 2 + red.w / 10, red.y]
      g.send('down', ...from)
      g.send('move', from[0] + 20, from[1] + 20)
      expect(g.line()).toBe(false)
      g.send('move', first[0], first[1] + 14)
      expect(g.art.innerHTML).toContain('#8fd0f0') // lit
      g.send('up', first[0], first[1] + 14)
      expect(now(g)?.at).toEqual([0, null, null, null])
      expect(g.played).toContain('coo')
      run(1)
      // over the end of the row the whole flock goes as near as it fits
      const there = flock(g, 5, 'red')
      g.drag([there.x, there.y], end)
      expect(now(g)?.at[0]).toBe(3)
      run(1)
      g.drag(middle(flock(g, 5, 'red')), [size[0] / 2, size[1] - 4])
      expect(now(g)?.at[0]).toBeNull()
      expect(g.played.at(-1)).toBe('flap')
      run(1.5)
      expect(flock(g, 5, 'red').node.getAttribute('aria-label')).toMatch(/waiting$/)
    },
  )

  it('CG-301, CG-302: a tap on a flock and one on a hole put it there, and a tap on it brings it out', () => {
    const g = open(doves)
    const at = hole(g, 2, 3)
    g.tap(...middle(flock(g, 4, 'teal')))
    expect(flock(g, 4, 'teal').node.getAttribute('aria-pressed')).toBe('true')
    g.tap(...at)
    expect(now(g)?.at[1]).toBe(9) // its middle is at the finger
    run(1)
    g.tap(...middle(flock(g, 4, 'teal')))
    expect(now(g)?.at[1]).toBeNull()
  })

  it('CG-301: where there is no room for all of it, it flutters and goes back', () => {
    const g = open(doves, { kept: '0:2x8::5443:-.0.-.-' })
    g.tap(...middle(flock(g, 5, 'red')))
    g.tap(...middle(g.key('Row 1, 4 free holes side by side: too few')))
    expect(g.wrote).toEqual([])
    expect(g.said()).toMatch(/^They don’t fit there/)
    expect(g.played).toContain('flap')
  })

  it('CG-301: with a flock picked, a tap anywhere in a free hole puts it there, also right beside one that sleeps', () => {
    for (const size of WINDOWS) {
      screen.size = [...size]
      // a flock of 4 sleeps at the left of row 1, and four holes beside it are free
      const kept = '0:2x8::5443:-.0.-.-'
      const at = open(doves, { kept })
      flock(at, 4, 'yellow').node.click()
      const free = at.key(/^Row 1, 4 free/)
      const hole = free.w / 4
      for (const col of [0, 1, 2, 3])
        for (const [u, v] of [
          [0.02, 0.5],
          [0.15, 0.03],
          [0.5, 0.97],
          [0.98, 0.5],
        ] as const) {
          // prettier-ignore
          const g = open(doves, { kept })
          g.tap(...middle(flock(g, 4, 'yellow')))
          g.tap(free.x - free.w / 2 + (col + u) * hole, free.y - free.h / 2 + v * free.h)
          expect(now(g)?.at, `${size.join(' by ')}: ${String([col, u, v])}`).toEqual([null, 0, 4, null]) // prettier-ignore
        }
      // and one hair to the left of them is the sleeping flock's own last hole
      const g = open(doves, { kept })
      g.tap(free.x - free.w / 2 - 0.02 * hole, free.y)
      expect(now(g)?.at).toEqual([null, null, null, null])
    }
  })

  it('CG-302: a finger that is cancelled, and leaving, put a flock in the air back where it was lifted from', () => {
    const kept = '0:2x8::5443:0.-.-.-'
    for (const calm of [false, true])
      for (const end of ['cancel', 'rest'] as const)
        for (const [size, color, where] of [
          [5, 'red', 'in row 1'],
          [3, 'blue', 'waiting'],
        ] as const) {
          // prettier-ignore
          const g = open(doves, { kept, calm })
          const from = middle(flock(g, size, color))
          g.send('down', ...from)
          g.send('move', from[0] + 60, from[1] + 90)
          if (end === 'cancel') g.send('cancel', 0, 0)
          else g.game.rest()
          run(2)
          expect(g.wrote).toEqual([])
          const back = flock(g, size, color)
          expect(back.node.getAttribute('aria-label')).toContain(where)
          expect([back.x, back.y]).toEqual(from)
          expect(g.said()).toBe('')
        }
  })

  it('TG-24: one flock that is left waits by itself, and one that is dragged out is said to be out', () => {
    const g = open(doves, { kept: '0:2x8::5443:0.8.12.-' })
    flock(g, 3, 'blue').node.click()
    expect(g.said()).toMatch(/Choose a row for them\. A flock of 3 waits\. Free/)
    const red = middle(flock(g, 5, 'red'))
    g.drag(red, [3, 3])
    expect(g.said()).toMatch(/^5 doves are out again\. Flocks of 5, 3 wait\./)
  })

  it('CG-303: with all in night falls, and Next evening brings another', () => {
    for (const calm of [false, true]) {
      const g = open(doves, { kept: '0:2x8::5443:0.8.12.-', calm })
      flock(g, 3, 'blue').node.click()
      g.key('Row 1, 3 free holes side by side').node.click()
      expect(g.said()).toMatch(/^Everybody is in, and no hole is empty\. Night falls/)
      expect(now(g)?.at).toEqual([0, 8, 12, 5])
      expect(g.key('Next evening').node.hidden).toBe(true)
      run(4)
      expect(g.played).toEqual(expect.arrayContaining(['coo', 'star']))
      g.tap(...middle(g.key('Next evening')))
      expect(g.wrote.at(-1)).toBe(rows.write(rows.start(1, rows.SET[1]!)))
      run(1)
    }
  })

  it('CG-305, TG-24: any evening can be done with keys, and what is said tells what waits and what is free', () => {
    const e = rows.start(7, rows.make(dice(4)))
    const g = open(doves, { kept: rows.write(e) })
    const done = allIn(e)
    const order = (done?.at ?? []).map((a, i) => [a ?? 0, i] as const).toSorted((a, b) => a[0] - b[0]) // prettier-ignore
    for (const [, i] of order) {
      const keys = [...g.root.querySelectorAll('button')].filter((b) => !b.hidden && / doves in /.test(b.getAttribute('aria-label') ?? '')) // prettier-ignore
      keys[i]?.click()
      expect(g.said()).toMatch(/Choose a row for them\. .*Free holes side by side: row 1, /)
      const free = [...g.root.querySelectorAll('button')].find((b) => !b.hidden && /^Row /.test(b.getAttribute('aria-label') ?? '')) // prettier-ignore
      expect(free?.getAttribute('aria-label')).not.toMatch(/too few/)
      free?.click()
    }
    expect(g.said()).toMatch(/An owl opens its eyes\.$/)
    expect(now(g)?.at).toEqual(done?.at)
  })

  it('TG-24: flocks that wait lie a finger’s breadth from each other, and clear of the holes', () => {
    const random = dice(9)
    for (const size of WINDOWS)
      for (let k = 0; k < 4; k++) {
        screen.size = [...size]
        const g = open(doves, { kept: rows.write(rows.start(5, rows.make(random))) })
        const all = [...g.root.querySelectorAll('button')].flatMap((b) => {
          const name = b.getAttribute('aria-label') ?? ''
          return !b.hidden && / doves in /.test(name) ? [g.key(name)] : []
        })
        expect(all.length).toBeGreaterThan(7)
        all.forEach((a, i) => {
          for (const b of all.slice(i + 1))
            if (Math.abs(a.x - b.x) < (a.w + b.w) / 2) expect(Math.abs(a.y - b.y), size.join(' by ')).toBeGreaterThanOrEqual(48) // prettier-ignore
        })
        all[0]?.node.click()
        const rooms = [...g.root.querySelectorAll('button')].flatMap((b) => {
          const name = b.getAttribute('aria-label') ?? ''
          return !b.hidden && /^Row /.test(name) ? [g.key(name)] : []
        })
        for (const a of all) for (const r of rooms) expect(Math.abs(a.x - r.x) >= (a.w + r.w) / 2 - 2 || Math.abs(a.y - r.y) >= (a.h + r.h) / 2 - 4, size.join(' by ')).toBe(true) // prettier-ignore
      }
  })
})

describe('the party tables, up close', () => {
  const table = (g: Game, n: number) => g.key(new RegExp(`^Table ${String(n)},`))
  const now = (g: Game) => party.read(g.wrote.at(-1) ?? '')
  /** From one square to the next. */
  const step = (g: Game): number => table(g, 1).w

  it.each(WINDOWS.map((w) => [w]))(
    'CG-801, CG-802: in a window of %s a table pushed to the side of another joins it, and the party sits down',
    (size) => {
      screen.size = [...size]
      const g = open(tables)
      expect(g.line()).toBe(true)
      expect(g.art.innerHTML).toMatch(/>6<.*>8</s)
      const [a, b] = [table(g, 1), table(g, 2)]
      expect(a.w).toBeGreaterThanOrEqual(48)
      // let go a little beside the square it stands on
      g.drag(middle(a), [b.x - step(g) * 0.8, b.y + step(g) * 0.2])
      expect(g.line()).toBe(false)
      const { tables: at } = now(g) ?? party.fresh(0, 'wide')
      expect(at[0]).toEqual([(at[1]?.[0] ?? 0) - 1, at[1]?.[1]])
      expect(g.said()).toMatch(/^Everybody has a chair, and no chair is empty/)
      expect(g.key('Next party').node.hidden).toBe(true)
      run(3)
      expect(g.played).toEqual(expect.arrayContaining(['thump', 'star']))
      g.tap(...middle(g.key('Next party')))
      expect(now(g)).toEqual(party.fresh(1, size[0] > size[1] ? 'wide' : 'tall'))
    },
  )

  it('CG-801: a tap on a table and one on a square push it there; on another table it can’t stand', () => {
    const g = open(tables)
    g.tap(...middle(table(g, 1)))
    expect(table(g, 1).node.getAttribute('aria-pressed')).toBe('true')
    g.tap(...middle(g.key(/^Row 4, square 1/)))
    expect(now(g)?.tables[0]).toEqual([0, 3])
    const wrote = g.wrote.length
    run(1)
    g.drag(middle(table(g, 1)), middle(table(g, 2)))
    expect(g.wrote).toHaveLength(wrote)
    expect(table(g, 1).node.getAttribute('aria-label')).toBe('Table 1, row 4, square 1')
  })

  it('CG-802: the counters follow, geese sit on spare chairs, and whoever has none stands there with a fork', () => {
    const g = open(tables, { kept: '3:tall:00.10.20.30.40.01' })
    // six tables with a chair at 14 sides, for ten
    expect(g.art.innerHTML).toMatch(/>10<.*>14</s)
    table(g, 5).node.click()
    g.key(/^Row 3, square 1/).node.click()
    expect(g.said()).toBe('10 guests, 6 tables, 14 chairs. The tables stand all together. A goose sits down on each spare chair: 4.') // prettier-ignore
    table(g, 4).node.click()
    g.key(/^Row 2, square 2/).node.click()
    expect(g.said()).toMatch(/12 chairs.*spare chair: 2\.$/)
    const h = open(tables, { kept: '8:tall:00.10.20.01.11.21.02.33' })
    expect(h.said()).toBe('')
    table(h, 8).node.click()
    h.key(/^Row 3, square 2/).node.click()
    expect(h.said()).toMatch(/12 chairs\. .* 2 have no chair, and stand there with a fork\.$/)
  })

  it('CG-803, TG-24: every party can be seated with keys, and the squares say which tables they are beside', () => {
    const g = open(tables)
    party.PARTIES.forEach((_, n) => {
      const start = party.fresh(n, 'tall')
      const done = seated(start)
      if (!done) throw new Error(String(n))
      const to = done.tables.filter((t) => party.at(start.tables, ...t) < 0)
      const from = start.tables.flatMap((t, k) => (party.at(done.tables, ...t) < 0 ? [k + 1] : []))
      from.forEach((k, i) => {
        const [x, y] = to[i] ?? [0, 0]
        table(g, k).node.click()
        g.key(new RegExp(`^Row ${String(y + 1)}, square ${String(x + 1)}(,|$)`)).node.click()
      })
      expect(g.said(), String(n)).toMatch(/^Everybody has a chair/)
      run(3)
      g.key('Next party').node.click()
    })
    expect(now(g)).toEqual(party.fresh(0, 'tall'))
  })

  it('CG-805: turned, the window has a lawn of another shape, where the tables start again; turned back, they are as they were', () => {
    screen.size = [850, 380]
    const g = open(tables, { kept: '3:wide:03.52.33.70.30.73' })
    const at = (n: number) => table(g, n).node.getAttribute('aria-label')
    expect(at(1)).toBe('Table 1, row 4, square 1')
    turn(400, 850)
    expect(at(1)).toBe('Table 1, row 1, square 1')
    turn(850, 380)
    expect(at(1)).toBe('Table 1, row 4, square 1')
    expect(g.wrote).toEqual([])
  })
})

/** How everybody sits: the middle of each, and how big they are. */
function sitters(g: Game) {
  return [...g.art.querySelectorAll('g')].flatMap((e) => {
    const [, x, y, k] = /^translate\((-?[\d.]+) (-?[\d.]+)\) scale\(([\d.]+)\)$/.exec(e.getAttribute('transform') ?? '') ?? [] // prettier-ignore
    return k &&
      x !== '0' &&
      /^translate\(0 /.test(e.firstElementChild?.getAttribute('transform') ?? '')
      ? [{ x: Number(x), y: Number(y), k: Number(k) }]
      : []
  })
}
/** Every chair on the lawn, as wide and deep as it is drawn. */
const chairsOf = (g: Game) =>
  [...g.art.querySelectorAll('g')].flatMap((e) => {
    const [, x, y, a = 0] = /^translate\((-?[\d.]+) (-?[\d.]+)\)(?: rotate\(([\d.]+)\))?$/.exec(e.getAttribute('transform') ?? '') ?? [] // prettier-ignore
    if (!e.innerHTML.includes('#d08a48') || e.querySelector('g')) return []
    // its back is 19 away from its middle, its seat goes 21 the other way, and it is 46 wide
    const [l, t, r, b] = [[-23, -19, 23, 21], [-21, -23, 19, 23], [-23, -21, 23, 19], [-19, -23, 21, 23]][Number(a) / 90] as [number, number, number, number] // prettier-ignore
    return [[Number(x) + l, Number(y) + t, Number(x) + r, Number(y) + b] as const]
  })
describe('who shares a square at the party tables', () => {
  it('CG-802: at an inner corner no chair stands in another, and nobody covers anybody, whatever is on their heads', () => {
    const some = [
      // inner corners, squares with tables on three sides, and one with four
      ...['5:wide:21.41.22.32.42.31.51', '8:wide:21.31.41.22.42.23.33.43', '8:wide:20.21.22.32.42.41.40.12'],
      ...['5:tall:11.31.12.22.32.21.41', '8:tall:11.21.31.12.32.13.23.33'],
      ...(['wide', 'tall'] as const).flatMap((lawn) =>
        party.PARTIES.map((_, n) => party.write(seated(party.fresh(n, lawn))!)),
      ),
    ] // prettier-ignore
    for (const kept of some) {
      const now = party.read(kept)!
      screen.size = now.lawn === 'wide' ? [927, 400] : [360, 780]
      const g = open(tables, { kept })
      run(2)
      const all = chairsOf(g)
      expect(all, kept).toHaveLength(party.chairs(now.tables).length)
      all.forEach((a, i) => {
        for (const b of all.slice(i + 1))
          expect(a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3], kept).toBe(false)
      })
      const sit = sitters(g)
      expect(sit, kept).toHaveLength(all.length)
      sit.forEach((a, i) => {
        for (const b of sit.slice(i + 1)) {
          // the widest is a straw hat, 34 to each side; the highest a bun, 43 up; and a beard goes 26 down
          const [up, down] = a.y < b.y ? [a, b] : [b, a]
          const beside = Math.abs(a.x - b.x) >= 34 * (a.k + b.k)
          const over = down.y - up.y >= 43 * down.k + 26 * up.k - 1
          const apart = Math.hypot(a.x - b.x, a.y - b.y) >= 34 * (a.k + b.k)
          expect(beside || over || apart, `${kept}: ${JSON.stringify([a, b])}`).toBe(true)
        }
      })
    }
  })
})

const ALL = { 'busy bee': bee, 'cog bench': bench, 'dove rows': doves, 'party tables': tables }
describe('each of them', () => {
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
  it.each([
    ['busy bee', bee, '0:0,1', /^Flower 1,/, /^Flower 2,/],
    ['dove rows', doves, '0:2x8::5443:0.-.-.-', /^5 doves in red/, /^4 doves in teal/],
    ['dove rows', doves, '0:2x8::5443:0.-.-.-', /^4 doves in teal/, /^5 doves in red/],
    ['party tables', tables, '1:wide:03.52.33.70', /^Table 1,/, /^Table 2,/],
  ] as const)(
    'TG-24: turning the window lets go of what is held in the %s (%#), and what the finger does then moves nothing',
    (_, part, kept, what, other) => {
      for (const far of [0, 70]) {
        screen.size = [850, 380]
        const g = open(part, { kept })
        const names = () => [...g.root.querySelectorAll('button')].filter((b) => !b.hidden).map((b) => b.getAttribute('aria-label')) // prettier-ignore
        const before = names()
        const [x, y] = middle(g.key(what))
        g.send('down', x, y)
        // one is only touched, and one in hand
        if (far) g.send('move', x + far / 5, y + far / 5)
        turn(400, 850)
        run(0.5)
        const there = names()
        for (const k of [g.key(other), g.key(what)]) g.send('move', ...middle(k))
        g.send('move', 200, 500)
        g.send('up', 200, 500)
        run(1)
        expect(names()).toEqual(there)
        turn(850, 380)
        run(1)
        expect(names()).toEqual(before)
        expect(g.wrote).toEqual([])
      }
    },
  )
  it.each([
    ['dove rows', doves, /^5 doves in red/],
    ['party tables', tables, /^Table 1,/],
  ] as const)(
    'TG-27: in the %s picking one, by a tap or a key, is a start: the line goes',
    (_, part, what) => {
      const g = open(part)
      g.tap(...middle(g.key(what)))
      expect(g.line()).toBe(false)
      const h = open(part)
      h.key(what).node.click()
      expect(h.line()).toBe(false)
    },
  )
  it.each(Object.entries(ALL))('TG-27: %s keeps its line while nothing has begun', (_, part) => {
    const g = open(part)
    g.tap(3, 3)
    expect(g.line()).toBe(true)
  })
})
