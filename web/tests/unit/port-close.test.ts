// specs/games/w04-port-ledger.md up close: fingers, keys, what is kept and what is said (specs/town-games.md §3).
import { describe, expect, it } from 'vitest'
import * as lunch from '../../src/town-games/cat-leftovers/open.ts'
import * as fish from '../../src/town-games/cat-leftovers/leftovers.ts'
import * as dock from '../../src/town-games/dock-ropes/open.ts'
import * as ropes from '../../src/town-games/dock-ropes/ropes.ts'
import * as cat from '../../src/town-games/free-cat/open.ts'
import * as yard from '../../src/town-games/free-cat/yard.ts'
import { drawnToTheEdges, moving, open, run, screen } from './up-close.ts'

const WINDOWS = [
  [400, 850],
  [850, 380],
  [720, 780],
  [360, 640],
] as const
type Game = ReturnType<typeof open>
const middle = (k: { x: number; y: number }): [number, number] => [k.x, k.y]

describe('the dock ropes, up close', () => {
  const slab = (g: Game, i: number) =>
    g.key(
      new RegExp(`^Row ${String(Math.floor(i / 6) + 1)}, column ${String((i % 6) + 1)}(,|\\.|$)`),
    )
  const answer = ropes.answers(ropes.NEW.floor)[0] ?? []
  const ends = (r: ropes.Rope): [number, number] => [r.y0 * 6 + r.x0, r.y1 * 6 + r.x1]
  const laid = (g: Game) => g.last()?.['ropes']

  it('PG-102, PG-103: a drag lays a rope, so do two taps, and a tap inside takes one up', () => {
    const g = open(dock)
    g.send('down', ...middle(slab(g, 2)))
    g.send('move', ...middle(slab(g, 15)))
    expect(g.art.textContent).toContain('3 × 2 = 6')
    g.send('up', ...middle(slab(g, 15)))
    expect(laid(g)).toEqual([[2, 0, 3, 2]])
    expect(g.said()).toBe('Roped 3 by 2, 6 slabs, and that is right.')
    // its tag stays a moment, so that it can be read without the finger in the way
    expect(g.art.textContent).toContain('3 × 2 = 6')
    run(2)
    expect(g.art.textContent).not.toContain('×')
    // two taps, the second at the opposite corner
    g.tap(...middle(slab(g, 1)))
    expect(slab(g, 1).node.getAttribute('aria-pressed')).toBe('true')
    g.tap(...middle(slab(g, 0)))
    expect(g.art.textContent).toContain('1 × 2 = 2')
    expect(laid(g)).toEqual([
      [2, 0, 3, 2],
      [0, 0, 1, 0],
    ])
    // a rope across both takes them away
    g.drag(middle(slab(g, 1)), middle(slab(g, 2)))
    expect(laid(g)).toEqual([[1, 0, 2, 0]])
    g.tap(...middle(slab(g, 2)))
    expect(laid(g)).toEqual([])
    // the same slab twice is nothing
    g.tap(...middle(slab(g, 9)))
    const before = g.wrote.length
    g.tap(...middle(slab(g, 9)))
    expect(g.wrote).toHaveLength(before)
    expect(slab(g, 9).node.getAttribute('aria-pressed')).toBe('false')
  })

  it('PG-102: a drag that comes back to where it began does nothing at all', () => {
    const g = open(dock)
    g.drag(middle(slab(g, 2)), middle(slab(g, 15)))
    const before = g.wrote.length
    g.send('down', ...middle(slab(g, 2)))
    g.send('move', ...middle(slab(g, 35)))
    g.send('move', ...middle(slab(g, 2)))
    g.send('up', ...middle(slab(g, 2)))
    expect(g.wrote).toHaveLength(before)
    expect(slab(g, 2).node.getAttribute('aria-pressed')).toBe('false')
    run(2)
    expect(g.art.textContent).not.toContain('×')
  })

  it('PG-103, PG-106: with a corner chosen, the tag says how big it is to where the keyboard is', () => {
    const g = open(dock)
    slab(g, 0).node.click()
    slab(g, 0).node.focus()
    expect(g.art.textContent).not.toContain('×')
    slab(g, 14).node.focus()
    expect(g.art.textContent).toContain('3 × 3 = 9')
    slab(g, 0).node.focus()
    expect(g.art.textContent).not.toContain('×')
    // with a finger at work, where the keyboard was says nothing
    slab(g, 0).node.click()
    slab(g, 20).node.focus()
    g.tap(...middle(slab(g, 1)))
    expect(g.art.textContent).not.toContain('×')
  })

  it('PG-104, TG-26: the last rope settles it at once, crates go down, and a tap brings another floor', () => {
    const last = answer.at(-1)
    if (!last) throw new Error('no answer')
    const kept = ropes.write({ floor: ropes.NEW.floor, ropes: answer.slice(0, -1) })
    const g = open(dock, { kept })
    const [a, b] = ends(last)
    g.drag(middle(slab(g, a)), middle(slab(g, b)))
    expect(ropes.roped(ropes.read(g.wrote.at(-1) ?? '') ?? ropes.NEW)).toBe(true)
    run(4)
    expect(g.played).toEqual(expect.arrayContaining(['thump', 'buoy', 'star']))
    // left and come back to, it is still done, and the line has nothing to ask
    const again = open(dock, { kept: g.wrote.at(-1) ?? '' })
    expect(again.line()).toBe(false)
    again.tap(...middle(slab(again, 20)))
    const next = ropes.read(again.wrote.at(-1) ?? '')
    expect(next?.ropes).toEqual([])
    expect(next?.floor.join()).not.toBe(ropes.NEW.floor.join())
  })

  it('PG-105: Clear takes up every rope, and New floor paints another', () => {
    const g = open(dock, {
      kept: ropes.write({ floor: ropes.NEW.floor, ropes: answer.slice(0, 3) }),
    })
    g.tap(...middle(g.key('Take up every rope')))
    expect(laid(g)).toEqual([])
    const before = g.wrote.length
    g.tap(...middle(g.key('Take up every rope'))) // nothing to take up
    expect(g.wrote).toHaveLength(before)
    g.tap(...middle(g.key('Another floor')))
    expect(g.last()?.['floor']).not.toEqual(ropes.NEW.floor)
  })

  it('PG-106: the whole floor can be roped off with keys alone', () => {
    const g = open(dock)
    for (const r of answer) {
      const [a, b] = ends(r)
      slab(g, a).node.click()
      expect(g.said()).toMatch(/Choose the one across from it/)
      slab(g, b).node.click()
    }
    expect(g.said()).toMatch(/Every slab is roped off/)
    const h = open(dock)
    slab(h, 0).node.focus()
    const press = (key: string) =>
      h.root.activeElement?.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }))
    for (const key of ['ArrowRight', 'ArrowDown', 'ArrowRight', 'ArrowUp', 'ArrowLeft']) press(key)
    expect(h.root.activeElement).toBe(slab(h, 1).node)
    press('ArrowUp') // off the floor
    expect(h.root.activeElement).toBe(slab(h, 1).node)
  })

  it('TG-24: a touch the phone takes away lays nothing, nor does one that starts off the floor', () => {
    const g = open(dock)
    g.send('down', ...middle(slab(g, 0)))
    g.send('move', ...middle(slab(g, 8)))
    g.send('cancel', ...middle(slab(g, 8)))
    g.drag([3, 3], middle(slab(g, 8)))
    expect(g.wrote).toEqual([])
  })
})

describe('leftovers for the cat, up close', () => {
  it('PG-202: gulls come and go, from two to nine', () => {
    const g = open(lunch)
    const [more, fewer] = [g.key('Call another gull'), g.key('Send a gull away')]
    g.tap(...middle(fewer))
    expect(g.wrote).toEqual([])
    expect(g.said()).toMatch(/Two gulls/)
    for (let k = 0; k < 8; k++) g.tap(...middle(more))
    expect(g.wrote).toEqual(['23:3:3', '23:3:4', '23:3:5', '23:3:6', '23:3:7', '23:3:8', '23:3:9'])
    expect(g.said()).toMatch(/no room/)
    expect(g.art.querySelectorAll('[data-gull]')).toHaveLength(9)
  })

  it('PG-203, PG-204: with the wrong number the cat looks away, and the same crate can be shared again', () => {
    const g = open(lunch, { kept: '23:3:7' })
    g.tap(...middle(g.key('Share the fish out')))
    expect(g.said()).toBe('3 each, 2 left. The cat wanted 3, and looks away.')
    run(6)
    expect(g.art.textContent).toContain('3 each, 2 left')
    expect(g.wrote).toEqual([])
    expect(g.played.filter((s) => s === 'fish').length).toBeGreaterThan(3)
    g.tap(...middle(g.key('Call another gull')))
    expect(g.art.textContent).toContain('8 gulls')
    g.tap(...middle(g.key(/^A crate of 23 fish and 8 gulls\. The cat wants 3/)))
    expect(g.said()).toMatch(/^2 each, 7 left/)
  })

  it.each([false, true])(
    'PG-204, TG-26: with the right one it eats, and the next crate is kept at once and comes by itself (reduce motion: %s)',
    (calm) => {
      const g = open(lunch, { kept: '23:3:5', calm })
      g.tap(...middle(g.key('Share the fish out')))
      const next = fish.read(g.wrote.at(-1) ?? '')
      expect(next?.gulls).toBe(2)
      expect(next?.fish).not.toBe(23)
      expect(g.said()).toMatch(/just what the cat wanted/)
      expect([...g.art.querySelectorAll('text')].map((t) => t.textContent)).not.toContain(
        String(next?.fish),
      )
      run(12)
      expect(g.played).toEqual(expect.arrayContaining(['star', 'gulp', 'purr', 'flap']))
      expect(g.art.textContent).toContain(String(next?.fish))
      expect(g.wrote).toHaveLength(1)
      expect(g.art.querySelectorAll('[data-gull]')).toHaveLength(2)
    },
  )

  it('PG-205, TG-22: New crate brings another, and leaving in the middle is leaving after it', () => {
    const g = open(lunch)
    g.tap(...middle(g.key('Another crate of fish')))
    expect(fish.read(g.wrote.at(-1) ?? '')?.fish).not.toBe(23)
    const h = open(lunch, { kept: '23:3:5' })
    h.tap(...middle(h.key('Share the fish out')))
    run(1)
    h.game.rest()
    const next = fish.read(h.wrote.at(-1) ?? '')
    expect(h.key(new RegExp(`^A crate of ${String(next?.fish)} fish and 2 gulls`))).toBeTruthy()
  })

  it('no fish is lost: as many lie with the gulls and in the dish as were in the crate', () => {
    for (const gulls of [2, 3, 6, 7, 9]) {
      const g = open(lunch, { kept: `23:3:${String(gulls)}`, calm: true })
      g.tap(...middle(g.key('Share the fish out')))
      run(5)
      const lie = [...g.art.querySelectorAll('g[transform][visibility="visible"]')]
      expect(lie, String(gulls)).toHaveLength(23)
      expect(new Set(lie.map((n) => n.getAttribute('transform'))).size).toBe(23)
    }
  })
})

describe('free the cat, up close', () => {
  const crate = (g: Game, id: string) => g.key(new RegExp(`^Crate ${id},`))
  const now = (g: Game) => yard.read(g.wrote.at(-1) ?? '')
  /** The slides of a shortest way out. */
  function solve(from: string): { id: string; by: number }[] {
    const came = new Map<string, { was: string; id: string; by: number } | null>([[from, null]])
    const line = [from]
    for (const n of line) {
      if (yard.isFree(n)) {
        const way: { id: string; by: number }[] = []
        for (let s = came.get(n); s; s = came.get(s.was)) way.unshift({ id: s.id, by: s.by })
        return way
      }
      for (const c of yard.crates(n)) {
        const [a, b] = yard.room(n, c)
        for (let i = a; i <= b; i++) {
          const to = yard.slide(n, c, i)
          if (came.has(to)) continue
          came.set(to, { was: n, id: c.id, by: i - c.from })
          line.push(to)
        }
      }
    }
    throw new Error('no way out')
  }

  it('PG-303: a crate follows a drag along its own length, as far as there is room', () => {
    const g = open(cat) // HH.... in the first row
    const h = crate(g, 'H')
    g.drag([h.x, h.y], [h.x + h.w * 5, h.y + 90])
    expect(now(g)?.now.slice(0, 6)).toBe('....HH')
    const back = crate(g, 'H')
    g.drag([back.x, back.y], [back.x - back.w * 0.55, back.y])
    expect(now(g)?.now.slice(0, 6)).toBe('...HH.')
    // one that can't move
    const n = g.wrote.length
    const e = crate(g, 'E')
    g.drag([e.x, e.y], [e.x + 100, e.y])
    g.tap(e.x, e.y)
    expect(g.wrote).toHaveLength(n)
    expect(g.played.at(-1)).toBe('clack')
  })

  it('PG-303: a tap on one end pushes it that way, or, if it can’t go, the other', () => {
    const g = open(cat)
    const h = crate(g, 'H')
    g.tap(h.x - h.w * 0.3, h.y) // against the fence: so the other way
    expect(now(g)?.now.slice(0, 6)).toBe('.HH...')
    const on = crate(g, 'H')
    g.tap(on.x - on.w * 0.3, on.y)
    expect(now(g)?.now.slice(0, 6)).toBe('HH....')
  })

  it('PG-303: with its key alone a crate reaches every place it can, and the arrow keys move it too', () => {
    const g = open(cat)
    const seen = new Set<string>()
    for (let k = 0; k < 9; k++) {
      crate(g, 'H').node.click()
      seen.add(now(g)?.now.slice(0, 6) ?? '')
    }
    expect(seen.size).toBe(5)
    const arrow = (key: string) =>
      crate(g, 'H').node.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }))
    for (let k = 0; k < 5; k++) arrow('ArrowLeft')
    expect(now(g)?.now.slice(0, 6)).toBe('HH....')
    arrow('ArrowRight')
    arrow('ArrowDown') // not along its length
    expect(now(g)?.now.slice(0, 6)).toBe('.HH...')
  })

  it('PG-302, PG-305, TG-26: the cat walks out by itself, and the yard after it is kept at once', () => {
    const g = open(cat)
    const way = solve(yard.NEW.now)
    way.forEach(({ id, by }, i) => {
      const c = crate(g, id)
      const at = yard.crates(now(g)?.now ?? yard.NEW.now).find((one) => one.id === id)
      const cell = (at?.tall ? c.h : c.w) / (at?.long ?? 1)
      g.drag([c.x, c.y], at?.tall ? [c.x, c.y + by * cell] : [c.x + by * cell, c.y])
      if (i < way.length - 1) expect(now(g)).toMatchObject({ step: 0, which: 0, freed: 0 })
    })
    expect(g.said()).toMatch(/^The cat is free!/)
    expect(now(g)).toMatchObject({ step: 0, freed: 1 })
    expect(now(g)?.which).not.toBe(0)
    const settled = g.wrote.length
    run(6)
    expect(g.played).toEqual(expect.arrayContaining(['meow', 'patter', 'star']))
    expect(g.wrote).toHaveLength(settled)
    // the next yard is there to play
    const [first] = solve(now(g)?.now ?? '')
    crate(g, first?.id ?? '').node.click()
    expect(g.wrote).toHaveLength(settled + 1)
  })

  it('PG-302, PG-307: in every window the cat is out of sight before the next yard shows', () => {
    const solved = solve(yard.NEW.now)
    for (const size of [...WINDOWS, [1280, 720], [927, 412], [2000, 600]] as const) {
      screen.size = [size[0], size[1]]
      const g = open(cat)
      for (const { id, by } of solved) {
        const at = yard.crates(now(g)?.now ?? yard.NEW.now).find((one) => one.id === id)
        const key = at?.tall ? (by < 0 ? 'Up' : 'Down') : by < 0 ? 'Left' : 'Right'
        for (let n = 0; n < Math.abs(by); n++)
          crate(g, id).node.dispatchEvent(new KeyboardEvent('keydown', { key: `Arrow${key}` }))
      }
      expect(g.said()).toMatch(/^The cat is free!/)
      const [left = 0, , width = 0] = (g.art.getAttribute('viewBox') ?? '').split(' ').map(Number)
      const ginger = [...g.art.querySelectorAll('g')].find((n) =>
        (n.firstElementChild?.innerHTML ?? '').startsWith('<g transform="translate(0 40)'),
      )
      let far = 0
      for (let t = 0; t < 8; t += 0.1) {
        run(0.1)
        const x = Number(/translate\(([-\d.]+)/.exec(ginger?.getAttribute('transform') ?? '')?.[1])
        far = Math.max(far, x)
      }
      expect(far, size.join()).toBeGreaterThan(left + width + 40)
    }
  })

  it('TG-24: the cat has a key that says where it is and which way is out, in every yard', () => {
    const g = open(cat)
    const puss = () => g.key(/^The cat\./).node
    const say = (now: string): RegExp => {
      const [x, y] = yard.cat(now)
      return new RegExp(
        `row ${String(y + 1)}, column ${String(x + 1)}, and the way out is at the right end of row 3`,
      )
    }
    expect(puss().getAttribute('aria-label')).toMatch(say(yard.NEW.now))
    puss().click()
    expect(g.said()).toMatch(say(yard.NEW.now))
    expect(g.wrote).toEqual([])
    g.key(/^Another yard/).node.click()
    expect(puss().getAttribute('aria-label')).toMatch(
      say(yard.read(g.wrote.at(-1) ?? '')?.now ?? ''),
    )
  })

  it('PG-303: a crate that can’t move knocks, dragged or tapped', () => {
    const g = open(cat)
    const stuck = yard.crates(yard.NEW.now).find((c) => {
      const [a, b] = yard.room(yard.NEW.now, c)
      return a === b
    })
    if (!stuck) throw new Error('every crate can move')
    const k = g.key(new RegExp(`^Crate ${stuck.id},`))
    g.drag(middle(k), [k.x + 40, k.y + 40])
    expect(g.played.at(-1)).toBe('clack')
  })

  it('PG-306: Start over puts this yard back, and New yard brings another of the same step', () => {
    const g = open(cat)
    crate(g, 'H').node.click()
    g.tap(...middle(g.key('Start this yard over')))
    expect(now(g)).toEqual(yard.NEW)
    g.tap(...middle(g.key('Another yard')))
    expect(now(g)).toMatchObject({ step: 0, freed: 0 })
    expect(now(g)?.which).not.toBe(0)
  })
})

describe('all three', () => {
  const ALL = [
    ['the dock ropes', dock],
    ['leftovers for the cat', lunch],
    ['free the cat', cat],
  ] as const
  it.each(ALL)(
    'TG-24, GF-31: %s has nothing smaller than a finger or off the window',
    (_, part) => {
      for (const [w, h] of WINDOWS) {
        screen.size = [w, h]
        const { root } = open(part)
        for (const b of root.querySelectorAll('button')) {
          const [x = 0, y = 0] = [...b.style.transform.matchAll(/-?[\d.]+/g)].map(Number)
          const [bw, bh] = [parseFloat(b.style.width), parseFloat(b.style.height)]
          const what = `${String(w)} by ${String(h)}: ${b.getAttribute('aria-label') ?? ''}`
          expect(Math.min(bw, bh), what).toBeGreaterThanOrEqual(48)
          expect(x >= 0 && y >= 0 && x + bw <= w + 0.5 && y + bh <= h + 0.5, what).toBe(true)
        }
      }
    },
  )

  it.each(ALL)('TG-28, GF-30: %s is drawn right to the edges in every window shape', (_, part) => {
    drawnToTheEdges(part)
  })

  it.each(ALL)(
    'TG-27, TG-31: %s says its line until play begins, and sets aside what it can’t read',
    (_, part) => {
      expect(open(part).line()).toBe(true)
      const g = open(part, { kept: 'what is this' })
      expect(g.aside).toEqual(['what is this'])
      expect(g.line()).toBe(true)
    },
  )

  it.each(ALL)(
    'TG-25, TG-50: %s shows a first move by itself, and under reduce motion holds still',
    (_, part) => {
      open(part)
      run(1)
      expect(moving()).toBe(true)
    },
  )

  it.each(ALL)('TG-50: %s rests under reduce motion', (_, part) => {
    open(part, { calm: true })
    run(1)
    expect(moving()).toBe(false)
  })
})
