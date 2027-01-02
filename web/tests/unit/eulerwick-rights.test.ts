// Right turns only (specs/games/w04-compass-point.md CO-901 to CO-908): its rules, and up close.
import { describe, expect, it } from 'vitest'
import * as cart from '../../src/town-games/right-turns/cart.ts'
import { lieOf } from '../../src/town-games/right-turns/lay.ts'
import * as rights from '../../src/town-games/right-turns/open.ts'
import { ORDERS, WAYS } from '../../src/town-games/right-turns/orders.ts'
import { delivered, shortest } from './eulerwick-solve.ts'
import { type At, EACH, type Game, middle, POINTERS, pull, SHAPES, turn } from './fourfair-hand.ts'
import { holdUpClose, open, run, screen } from './up-close.ts'

/** Every way the cart can be and look that can be got to, each with one way there. */
function all(order: number): cart.Trip[] {
  const seen = new Map<string, cart.Trip>()
  const more = [cart.fresh(order)]
  for (const t of more) {
    const key = cart.where(t).join()
    if (seen.has(key)) continue
    seen.set(key, t)
    for (const s of cart.ways(t)) more.push(cart.go(t, s))
  }
  return [...seen.values()]
}

describe('Right turns only', () => {
  it('proof 7, CO-905: every order can be done with right turns only, in 2 steps, then 5, and on up to 13', () => {
    expect(ORDERS.map((_, i) => shortest(i)[0]?.steps.length)).toEqual([2, 5, 6, 7, 8, 9, 10, 11, 12, 13]) // prettier-ignore
    ORDERS.forEach((_, i) => {
      if (i > 1) expect(shortest(i), String(i)).toHaveLength(1)
    })
  })

  it('CO-905: the first is on and round one corner; from the second on a left turn would be quicker', () => {
    expect(delivered(0).steps).toEqual(['on', 'right'])
    ORDERS.forEach((o, i) => {
      // the same with left turns as well
      let at = [[...o.from]]
      const seen = new Set<string>()
      let n = 0
      while (!at.some(([x, y]) => x === o.to[0] && y === o.to[1])) {
        n++
        at = at.flatMap(([x = 0, y = 0, w = 0]) =>
          [3, 0, 1]
            .map((t) => (w + t) % 4)
            .filter((w) => cart.lane(o, x, y, w))
            .map((w) => [x + (WAYS[w]?.[0] ?? 0), y + (WAYS[w]?.[1] ?? 0), w])
            .filter((p) => !seen.has(p.join()) && seen.add(p.join())),
        )
      }
      if (i === 0) expect(n).toBe(2)
      else expect(n, String(i)).toBeLessThan(delivered(i).steps.length)
    })
  })

  it('CO-901: each is from 3 by 3 to 5 by 4 crossings, joined up, with no lane that ends nowhere', () => {
    for (const [i, o] of ORDERS.entries()) {
      expect(o.w >= 3 && o.w <= 5 && o.h >= 3 && o.h <= 4, String(i)).toBe(true)
      const got = new Set(['0,0'])
      const more = [[0, 0]]
      for (const [x = 0, y = 0] of more) {
        const ways = [0, 1, 2, 3].filter((w) => cart.lane(o, x, y, w))
        expect(ways.length, `${String(i)}: ${String(x)},${String(y)}`).toBeGreaterThan(1)
        for (const w of ways) {
          const p = [x + (WAYS[w]?.[0] ?? 0), y + (WAYS[w]?.[1] ?? 0)]
          if (!got.has(p.join()) && got.add(p.join())) more.push(p)
        }
      }
      expect(got.size, String(i)).toBe(o.w * o.h)
      for (const s of o.shut) {
        const [a = [], b = []] = s.split('-').map((p) => p.split(',').map(Number))
        expect((b[0] ?? 0) - (a[0] ?? 0) + (b[1] ?? 0) - (a[1] ?? 0), s).toBe(1)
      }
    }
  })

  it('proof 7, CO-903: no step is ever to the left or back, and a step back at a time gets to the start', () => {
    ORDERS.forEach((_, i) => {
      for (const t of all(i)) {
        const way = cart.spots(t)
        way.slice(1).forEach((b, j) => {
          const a = way[j] as cart.Spot
          expect([0, 1]).toContain((b[2] - a[2] + 4) % 4)
          expect([b[0] - a[0], b[1] - a[1]]).toEqual([...(WAYS[b[2]] ?? [])])
        })
        let u = t
        while (u.steps.length) u = cart.back(u)
        expect(u).toEqual(cart.fresh(i))
        expect(cart.over(t)).toEqual(cart.fresh(i))
      }
    })
  })

  it('CO-908: kept as the order and the way so far, and what can’t be read isn’t', () => {
    for (const [i] of ORDERS.entries())
      for (const t of all(i)) expect(cart.read(cart.write(t))).toEqual(t)
    for (const bad of ['', 'x', '10:', '0:l', '0:rr', '0:orr', '0', ':o', '0:o.']) expect(cart.read(bad), bad).toBeNull() // prettier-ignore
    expect(cart.next(cart.fresh(9))).toEqual(cart.NEW)
  })
})

const last = (g: Game) => cart.read(g.wrote.at(-1) ?? '')
const arrows = (g: Game) => [...g.art.querySelectorAll('[data-arrow]')].map((a) => a.getAttribute('data-arrow')) // prettier-ignore
const at = (g: Game, s: cart.Step): At => middle(g.key(s === 'on' ? 'Straight on' : 'Turn right'))
const press = (key: string, more: KeyboardEventInit = {}) =>
  dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...more }))

describe('Right turns only, up close', () => {
  it.each(EACH)('CO-902, CO-904: in a window of %s taps on the arrows deliver every order', (size) => {
    screen.size = [...size]
    const g = open(rights)
    expect(g.line()).toBe(true)
    expect(g.art.textContent).toMatch(/Right turns only/)
    ORDERS.forEach((_, i) => {
      const { steps } = delivered(i)
      steps.forEach((s, n) => {
        // one right after another: each counts, though the cart is still on its way
        g.tap(...at(g, s))
        expect(last(g), `order ${String(i)}, step ${String(n)}`).toEqual({ order: i, steps: steps.slice(0, n + 1) }) // prettier-ignore
        if (n % 3 === 2) run(1)
      })
      expect(g.line()).toBe(false)
      expect(g.said()).toMatch(/^Delivered!/)
      run(5)
      expect(g.art.textContent).toContain('Delivered!')
      expect(arrows(g)).toEqual([])
      g.tap(...middle(g.key('Next order')))
      expect(last(g)).toEqual(cart.fresh((i + 1) % ORDERS.length))
    })
    expect(g.played.filter((s) => s === 'cherry')).toHaveLength(rights.SCOOPS.reduce((a, b) => a + b))
    // nothing says how many steps there were (CO-906, TG-03)
    expect(g.art.textContent).not.toMatch(/\d/)
  }, 30_000) // prettier-ignore

  it.each(EACH)('CO-902: in a window of %s a push of the cart sends it that way, and a long one further', (size) => {
    screen.size = [...size]
    for (const type of POINTERS) {
      const g = open(rights)
      const from = at(g, 'on')
      // the cart is as far below the arrow as the next crossing is above it
      const lie = at(g, 'right')
      const me: At = [from[0], lie[1]]
      pull(g, me, from, { type })
      expect(last(g)?.steps).toEqual(['on'])
      run(1)
      // to the right, where Inge is, in one flick
      pull(g, from, [lie[0], from[1]], { type, flick: 0 })
      expect(last(g)?.steps).toEqual(['on', 'right'])
      // and on the second map on and round three corners in one go
      const h = open(rights, { kept: '1:' })
      const [up, right] = [at(h, 'on'), at(h, 'right')]
      const c: At = [up[0], right[1]]
      h.send('down', ...c, { pointerType: type })
      for (const p of [up, [right[0], up[1]] as At, right]) for (const t of [0.5, 1]) h.send('move', p[0] + (1 - t) * 3, p[1], { pointerType: type }) // prettier-ignore
      h.send('up', ...right, { pointerType: type })
      expect(last(h)?.steps).toEqual(['on', 'right', 'right'])
    }
  }) // prettier-ignore

  it('CO-903: to the left it only shakes and squeaks, and there is always a way back', () => {
    screen.size = [927, 400]
    const g = open(rights, { kept: '2:r' })
    expect(g.art.textContent).toMatch(/No way on\.\s*Take a step back\./)
    expect(arrows(g)).toEqual([])
    press('ArrowLeft')
    expect(g.played.at(-1)).toBe('squeak')
    expect(g.said()).toBe('The cart can’t turn left.')
    expect(g.wrote).toEqual([])
    run(1)
    g.tap(...middle(g.key('Back a step')))
    expect(last(g)).toEqual(cart.fresh(2))
    run(1)
    expect(arrows(g).sort()).toEqual(['on', 'right'])
    for (const s of ['on', 'on'] as const) g.tap(...at(g, s))
    g.tap(...middle(g.key('Start over')))
    expect(last(g)).toEqual(cart.fresh(2))
  })

  it('CO-907: with keys: up goes on and right turns right, and every way is said', () => {
    const g = open(rights)
    expect(g.said()).toBe('')
    press('ArrowUp')
    expect(last(g)?.steps).toEqual(['on'])
    expect(g.said()).toBe('The cart is at row 2, crossing 2, and looks up. Inge is at row 2, crossing 3. It can go straight on or turn right.') // prettier-ignore
    press('ArrowRight', { repeat: true })
    press('ArrowRight', { ctrlKey: true })
    expect(last(g)?.steps).toEqual(['on'])
    press('ArrowRight')
    expect(g.said()).toBe('Delivered! Inge gets a cone with 3 scoops.')
    run(4)
    g.key('Next order').node.click()
    g.key('Straight on').node.click()
    expect(last(g)).toEqual({ order: 1, steps: ['on'] })
    // covered by the menu it takes no keys
    g.game.rest()
    press('ArrowRight')
    expect(last(g)?.steps).toHaveLength(1)
    g.game.front()
    press('ArrowRight')
    expect(last(g)?.steps).toHaveLength(2)
  })

  it('CO-907: what is said of a place is where it lies in the window, also where a tall one has the town on its side', () => {
    /** Where something is drawn, and how many quarters it is turned. */
    const drawn = (g: Game, what: string): number[] => {
      const how = g.art.querySelector(`[data-${what}]`)?.getAttribute('transform') ?? ''
      const [x, y, turned = 0] = [.../^translate\((\S+) (\S+)\)(?: rotate\((\S+)\))?/.exec(how) ?? []].slice(1).map(Number) // prettier-ignore
      return [x ?? NaN, y ?? NaN, Math.round(turned / 90) % 4]
    }
    const tells = /at row (\d), crossing (\d), and looks (.*?)\. .* at row (\d), crossing (\d)\. It/
    for (const size of SHAPES)
      for (const i of [2, 9]) {
        screen.size = [...size]
        const g = open(rights, { kept: `${String(i)}:` })
        press('ArrowUp')
        run(2)
        const what = `${size.join(' by ')}, order ${String(i)}: ${g.said()}`
        const [, row, col, looks, down, across] = tells.exec(g.said()) ?? []
        const [[x = 0, y = 0, turned = 0], [u = 0, v = 0]] = [drawn(g, 'cart'), drawn(g, 'mat')]
        expect(looks, what).toBe(['up', 'to the right', 'down', 'to the left'][turned])
        expect(Math.sign(Number(across) - Number(col)), what).toBe(Math.sign(Math.round(u - x)))
        expect(Math.sign(Number(down) - Number(row)), what).toBe(Math.sign(Math.round(v - y)))
      }
    // and each crossing's row and crossing are where it is drawn
    for (const o of ORDERS)
      for (const shape of ['wide', 'roomy', 'tall'] as const) {
        const lie = lieOf(o, shape, { x: 0, y: 0, w: 700, h: 700 })
        const [x0, y0] = [0, 1].map((i) => Math.min(...lie.rounds.map((p) => p[i] ?? 0)))
        for (let x = 0; x < o.w; x++)
          for (let y = 0; y < o.h; y++) {
            const [[i, j], [u, v]] = [lie.cell(x, y), lie.at(x, y)]
            expect((x0 ?? 0) + i * lie.gap[0]).toBeCloseTo(u, 6)
            expect((y0 ?? 0) + j * lie.gap[1]).toBeCloseTo(v, 6)
          }
      }
  })

  it('CO-901: the card says that straight on is fine, and its sign is on a post, not round like an arrow to touch', () => {
    for (const size of SHAPES) {
      screen.size = [...size]
      const g = open(rights)
      expect(g.art.textContent).toMatch(
        /Right turns only\s*Straight on\s*is fine, too\.\s*Ice cream/,
      )
      const ways = [...g.art.querySelectorAll('[data-way]')]
      expect(ways.map((e) => e.getAttribute('data-way'))).toEqual(['on', 'right'])
      // a post and a board with its edge, and nothing round but the grass at its foot
      const sign = ways[0]?.parentElement as Element
      expect(sign.querySelectorAll('rect')).toHaveLength(3)
      for (const e of sign.querySelectorAll('ellipse')) expect(Number(e.getAttribute('rx'))).toBeGreaterThan(3 * Number(e.getAttribute('ry'))) // prettier-ignore
    }
  })

  it('CO-903, CO-904: Back a step and Start over are there until it is delivered, and then Next order is', () => {
    screen.size = [927, 400]
    const g = open(rights)
    const there = () => ['Back a step', 'Start over', 'Next order'].filter((k) => !g.key(k).node.hidden) // prettier-ignore
    const faint = () => [...g.art.querySelectorAll('g[opacity="0.5"]')].length
    expect(there()).toEqual(['Back a step', 'Start over'])
    expect(faint()).toBe(2)
    press('ArrowUp')
    expect(there()).toEqual(['Back a step', 'Start over'])
    expect(faint()).toBe(0)
    press('ArrowRight')
    run(5)
    expect(there()).toEqual(['Next order'])
  })

  it('TG-24: in a small window each of its two signs has a finger’s room of its own', () => {
    for (const [w, h] of [
      ...SHAPES,
      [568, 320],
      [667, 375],
      [640, 360],
      [400, 480],
      [320, 568],
    ] as const) {
      // prettier-ignore
      screen.size = [w, h]
      const g = open(rights)
      const [a, b] = [g.key('Back a step'), g.key('Start over')]
      const apart = Math.max(Math.abs(a.x - b.x) - (a.w + b.w) / 2, Math.abs(a.y - b.y) - (a.h + b.h) / 2) // prettier-ignore
      expect(apart, `${String(w)} by ${String(h)}`).toBeGreaterThanOrEqual(0)
    }
  })

  it('CO-908: it opens as it was left, a delivered one too', () => {
    const g = open(rights, { kept: '9:ooo' })
    expect(g.line()).toBe(true)
    const done = open(rights, { kept: cart.write(delivered(3)) })
    expect(done.line()).toBe(false)
    expect(done.art.textContent).toContain('Delivered!')
    expect(done.key('Next order').node.hidden).toBe(false)
    const bad = open(rights, { kept: '0:rr' })
    expect(bad.aside).toEqual(['0:rr'])
  })

  it('TG-26: leaving in the middle of a step is leaving after it, and turning the window loses nothing', () => {
    const g = open(rights)
    g.tap(...at(g, 'on'))
    g.game.rest()
    expect(arrows(g).sort()).toEqual(['on', 'right'])
    for (const [w, h] of SHAPES) {
      turn(w, h)
      expect(arrows(g)).toHaveLength(2)
    }
  })

  it('CO-901, TG-24: in every window the map keeps inside its room, and crossings are far enough apart for a finger', () => {
    for (const o of ORDERS)
      for (const [shape, w, h] of [
        ['wide', 714, 410],
        ['roomy', 784, 608],
        ['tall', 632, 684],
      ] as const) {
        const lie = lieOf(o, shape, { x: 0, y: 0, w, h })
        expect(Math.min(...lie.gap), shape).toBeGreaterThan(96)
        for (const [x, y] of lie.rounds)
          expect(Math.min(x, w - x, y, h - y) + 1e-6).toBeGreaterThanOrEqual(Math.min(...lie.gap) * 0.33) // prettier-ignore
        // the child stands on the grass, beside the crossing
        const [x, y] = lie.at(o.to[0], o.to[1])
        const d = Math.hypot(lie.child[0] - x, lie.child[1] - y)
        expect(d).toBeGreaterThan(lie.half)
        for (const [[a, b], [c, e]] of lie.lines as [At, At][]) {
          const t = Math.max(0, Math.min(1, ((lie.child[0] - a) * (c - a) + (lie.child[1] - b) * (e - b)) / ((c - a) ** 2 + (e - b) ** 2))) // prettier-ignore
          expect(Math.hypot(a + (c - a) * t - lie.child[0], b + (e - b) * t - lie.child[1])).toBeGreaterThan(lie.half) // prettier-ignore
        }
      }
  })
})
holdUpClose([['Right turns only', rights]])
