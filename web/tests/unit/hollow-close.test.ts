// specs/games/w09-growth.md up close: fingers, keys, what is kept and what is said (specs/town-games.md §3).
import { describe, expect, it } from 'vitest'
import * as dishes from '../../src/town-games/amoeba-dish/dish.ts'
import * as amoeba from '../../src/town-games/amoeba-dish/open.ts'
import * as bells from '../../src/town-games/ring-the-bell/bell.ts'
import * as bell from '../../src/town-games/ring-the-bell/open.ts'
import { holdUpClose, open, run, screen, WINDOWS } from './up-close.ts'

type Game = ReturnType<typeof open>
const words = (g: Game): string[] =>
  [...g.art.querySelectorAll('text')].map((t) => t.textContent.trim())
/** Where a point of the drawing is on the window. */
const onWindow = (g: Game, x: number, y: number): [number, number] => {
  const [l = 0, t = 0, w = 1, h = 1] = (g.art.getAttribute('viewBox') ?? '').split(' ').map(Number)
  return [((x - l) / w) * screen.size[0], ((y - t) / h) * screen.size[1]]
}

describe('the amoeba dish, up close', () => {
  const now = (g: Game) => dishes.read(g.wrote.at(-1) ?? '')
  const many = (g: Game) => dishes.count(now(g) ?? dishes.NEW)
  /** Every amoeba in the dish: where it is on the window. */
  const life = (g: Game): [number, number][] =>
    [...g.art.querySelectorAll('g[transform*="scale"]')]
      .filter((n) => /scale\([\d.]+ [\d.]+\)/.test(n.getAttribute('transform') ?? ''))
      .map((n) => {
        const [x = 0, y = 0] = (
          /translate\(([-\d.]+) ([-\d.]+)\)/.exec(n.getAttribute('transform') ?? '') ?? []
        )
          .slice(1)
          .map(Number)
        return onWindow(g, x, y)
      })

  it('GG-101, GG-106: a tap on the dish or Split doubles them, the dropper and Lift one out take one', () => {
    for (const size of WINDOWS) {
      screen.size = [...size]
      const g = open(amoeba)
      expect(words(g)).toEqual(
        expect.arrayContaining(['Make', '11', 'amoebas', 'In the dish', '1']),
      )
      const d = g.key(/^A dish with/)
      g.tap(d.x, d.y)
      expect(many(g)).toBe(2)
      const split = g.key('Split them all')
      g.tap(split.x, split.y)
      expect(many(g)).toBe(4)
      g.key('Split them all').node.click()
      expect(many(g)).toBe(8)
      const lift = g.key('Lift one out')
      g.tap(lift.x, lift.y)
      expect(many(g)).toBe(7)
      expect(g.said()).toBe('One is lifted out. 7 amoebas.')
      expect(words(g)).toContain('7')
      run(2)
      expect(life(g)).toHaveLength(7)
    }
  })

  it('GG-106: an amoeba dragged out of the dish is out, and one let go inside it stays', () => {
    const g = open(amoeba, { kept: '11:1:sss' })
    run(2)
    const d = g.key(/^A dish with/)
    const [one = [0, 0]] = life(g)
    g.drag(one, [d.x + 30, d.y + 30])
    expect(g.wrote).toEqual([])
    g.drag(one, [d.x + d.w * 0.9, d.y + d.h * 0.62])
    expect(many(g)).toBe(7)
    expect(g.played).toContain('drip')
  })

  it('GG-106: the dropper dragged to one takes that one, and any other drag does nothing', () => {
    for (const size of WINDOWS) {
      screen.size = [...size]
      const g = open(amoeba, { kept: '20:1:sss' })
      run(2)
      const tool = [...g.art.children].find((n) =>
        n.getAttribute('transform')?.endsWith('scale(.86)'),
      )
      const [, x = 0, y = 0, turn = 0] = (
        /translate\(([-\d.]+) ([-\d.]+)\) rotate\(([-\d.]+)/.exec(
          tool?.getAttribute('transform') ?? '',
        ) ?? []
      ).map(Number)
      const a = (turn * Math.PI) / 180
      const lies = onWindow(g, x + Math.sin(a) * 110, y - Math.cos(a) * 110)
      const [one = [0, 0]] = life(g)
      g.drag(lies, [one[0], one[1]])
      expect(many(g), size.join()).toBe(7)
      expect(g.line()).toBe(false) // TG-27: it was taken in hand
      g.drag(lies, [lies[0] - 20, lies[1] + 12])
      const other = g.key('Another number')
      g.drag([one[0], one[1] - 3], [one[0] + 14, one[1] - 3])
      const wrote = g.wrote.length
      g.drag(lies, [other.x, other.y])
      expect(g.wrote).toHaveLength(wrote)
      expect([many(g), now(g)?.want]).toEqual([7, 20])
    }
  })

  it('GG-105: after a win a tap anywhere goes on, on the dropper and Lift one out too', () => {
    for (const how of ['dish', 'lift'] as const) {
      const g = open(amoeba, { kept: '11:1:sslssl' })
      if (how === 'lift') g.key('Lift one out').node.click()
      else g.tap(4, screen.size[1] - 4)
      expect(now(g)?.past).toEqual([1])
      expect(now(g)?.want).not.toBe(11)
    }
  })

  it('GG-107: with its beginning gone from a very long game, Start over still starts with one', () => {
    const g = open(amoeba, { kept: '20:28:' })
    g.key('Start over with one').node.click()
    expect(now(g)).toEqual({ want: 20, past: [1] })
  })

  it('TG-04, TG-50: with reduce motion on, a full dish still shows that it is full, and the opening line stays', () => {
    const g = open(amoeba, { kept: '44:1:sssss', calm: true })
    run(0.5)
    const was = g.art.innerHTML
    const line = g.line()
    g.key('Split them all').node.click()
    run(0.1)
    expect(g.art.innerHTML).not.toBe(was)
    expect(g.line()).toBe(line)
    run(1)
    expect(g.art.innerHTML).toBe(was)
  })

  it('GG-102: with no room to split, and with only one left, nothing changes', () => {
    const g = open(amoeba, { kept: '44:1:sssss' })
    g.key('Split them all').node.click()
    expect(g.wrote).toEqual([])
    expect(g.said()).toMatch(/no room/)
    const one = open(amoeba)
    one.key('Lift one out').node.click()
    expect(one.wrote).toEqual([])
    expect(one.said()).toMatch(/only one left/)
  })

  it('GG-104, TG-03: any way there wins; only the shortest gets the dance; no count of moves is ever shown', () => {
    const path = (g: Game, moves: string): void => {
      for (const m of moves) g.key(m === 's' ? 'Split them all' : 'Lift one out').node.click()
    }
    const best = open(amoeba)
    path(best, 'sslssl')
    expect(many(best)).toBe(11)
    expect(best.said()).toMatch(/no way there is shorter\. They dance/)
    expect(best.played).toEqual(expect.arrayContaining(['star', 'dance']))
    expect(best.art.textContent).not.toMatch(/shorter/)
    const long = open(amoeba)
    path(long, 'sssslllll')
    expect(many(long)).toBe(11)
    expect(long.said()).toMatch(/There’s a shorter way, too\.$/)
    expect(long.art.textContent).toContain('There’s a shorter way, too')
    expect(long.played).toContain('star')
    expect(long.played).not.toContain('dance')
    for (const g of [best, long])
      expect(`${g.said()} ${g.art.textContent ?? ''}`).not.toMatch(/\bmoves?\b|\b[69]\b/)
    // TG-26: quick tapping doesn't hide it, and it stays until the player goes on
    long.key('Split them all').node.click()
    long.key('Lift one out').node.click()
    expect(many(long)).toBe(11)
    run(8)
    expect(many(long)).toBe(11)
    const d = long.key(/^A dish with/)
    long.tap(d.x, d.y)
    expect(now(long)?.past).toEqual([1])
    expect(now(long)?.want).not.toBe(11)
    expect(long.art.textContent).not.toMatch(/shorter/)
  })

  it('GG-105: Undo, Start over and New number', () => {
    const g = open(amoeba, { kept: '20:1:sssl' })
    g.key('Undo the last move').node.click()
    expect(now(g)?.past).toEqual([1, 2, 4, 8])
    g.key('Start over with one').node.click()
    expect(now(g)).toEqual({ want: 20, past: [1] })
    const before = g.wrote.length
    g.key('Undo the last move').node.click()
    g.key('Start over with one').node.click()
    expect(g.wrote).toHaveLength(before)
    g.key('Another number').node.click()
    expect(now(g)?.want).not.toBe(20)
    // undoing a win is not a win any more
    const won = open(amoeba, { kept: '11:1:sslssl' })
    expect(won.line()).toBe(false) // TG-27: there is nothing left to grow
    won.key('Undo the last move').node.click()
    expect(many(won)).toBe(12)
  })

  it('GG-103: played with keys alone, a made number says how to go on', () => {
    const g = open(amoeba, { kept: '6:1:ss' })
    expect(g.key(/^A dish with 4 amoebas\. The card says 6\. Split them all$/)).toBeTruthy()
    g.key('Split them all').node.click()
    g.key('Lift one out').node.click()
    g.key('Lift one out').node.click()
    run(1.3)
    g.key(/^A dish with 6 amoebas\. The card says 6\. Made\. Another number$/).node.click()
    expect(now(g)?.past).toEqual([1])
  })
})

describe('ring the bell, up close', () => {
  const now = (g: Game) => bells.read(g.wrote.at(-1) ?? '') ?? bells.NEW
  const LONG = 8

  it('GG-201: the bell’s height, the ball’s and what a bounce does are written in the picture, large enough to read, in every window', () => {
    for (const size of [...WINDOWS, [667, 375], [320, 568]] as const) {
      screen.size = [size[0], size[1]]
      const g = open(bell)
      const text = (s: string) => {
        const t = [...g.art.querySelectorAll('text')].find((n) => n.textContent.trim() === s)
        if (!t) throw new Error(`"${s}" isn't there`)
        return t
      }
      const [l = 0, top = 0, w = 1, h = 1] = (g.art.getAttribute('viewBox') ?? '')
        .split(' ')
        .map(Number)
      for (const s of [
        'Bell: 20 cm',
        '60 cm',
        'Each bounce is',
        'half as high',
        'the 3rd bounce',
      ]) {
        const t = text(s)
        const px = (Number(t.getAttribute('font-size')) / w) * size[0]
        expect(px, `${s} in ${size.join(' by ')}`).toBeGreaterThan(12)
        const [x, y] = [Number(t.getAttribute('x')), Number(t.getAttribute('y'))]
        expect(x > l && x < l + w && y > top && y < top + h, s).toBe(true)
      }
    }
  })

  it('GG-203: the ball goes up and down its post: dragged, by buttons and by arrow keys', () => {
    for (const size of WINDOWS) {
      screen.size = [...size]
      const g = open(bell)
      const ball = g.key(/^The ball, at 60/)
      g.drag([ball.x, ball.y], [ball.x, ball.y - 40])
      const up = now(g).from
      expect(up).toBeGreaterThan(64)
      expect(up % 4).toBe(0)
      const higher = g.key('Hold the ball higher')
      g.tap(higher.x, higher.y)
      expect(now(g).from).toBe(up + 4)
      g.key('Hold the ball lower').node.click()
      expect(now(g).from).toBe(up)
      const node = g.key(/^The ball, at/).node
      node.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown' }))
      expect(now(g).from).toBe(up - 4)
      expect(g.said()).toBe(`${String(up - 4)} centimeters.`)
      expect(words(g)).toContain(`${String(up - 4)} cm`)
    }
  })

  it('GG-204: from the right height the bounce on the card just taps the bell, and a tap brings the next', () => {
    const g = open(bell, { kept: '3:20:160' })
    const go = g.key('Let the ball go')
    g.tap(go.x, go.y)
    expect(g.said()).toBe(
      'The bounces go 1st 80, 2nd 40, 3rd 20 centimeters. The 3rd just taps the bell, and it rings.',
    )
    expect(g.played).not.toContain('bell')
    run(LONG)
    expect(g.played.filter((p) => p === 'bell')).toHaveLength(1)
    expect(g.played.filter((p) => p === 'bounce')).toHaveLength(3)
    expect(g.played.indexOf('bell')).toBeGreaterThan(g.played.lastIndexOf('bounce'))
    expect(words(g)).toEqual(expect.arrayContaining(['80', '40', '20']))
    expect(now(g)).toEqual({ bounce: 3, bell: 20, from: 160 })
    g.tap(go.x, go.y)
    expect(now(g).from).toBe(60)
    expect([now(g).bounce, now(g).bell]).not.toEqual([3, 20])
    expect(words(g)).not.toContain('80')
  })

  it('GG-205: from any other it doesn’t ring, the marks say how high each went, and it can be tried again', () => {
    for (const calm of [false, true]) {
      const g = open(bell, { kept: '4:12:100', calm })
      const ball = g.key(/^The ball, at 100/)
      g.tap(ball.x, ball.y)
      expect(g.said()).toBe(
        'The bounces go 1st 50, 2nd 25, 3rd 12.5, 4th 6.25 centimeters. The bell is at 12, so the 4th goes under it.',
      )
      run(LONG)
      expect(g.played).not.toContain('bell')
      expect(words(g)).toEqual(expect.arrayContaining(['50', '25', '12.5', '6.25']))
      expect(g.art.textContent).not.toMatch(/wrong|miss/i)
      g.key('Hold the ball higher').node.click()
      expect(words(g)).not.toContain('6.25')
      g.key('Let the ball go').node.click()
      expect(g.said()).toMatch(/^The bounces go 1st 52,/)
    }
  })

  it('GG-204: where the ball is highest on that bounce, its top is level with the bell', () => {
    for (const size of WINDOWS) {
      screen.size = [...size]
      const g = open(bell, { kept: '2:48:192' })
      g.key('Let the ball go').node.click()
      const ball = [...g.art.querySelectorAll('g')].find(
        (n) => n.children.length === 2 && n.firstElementChild?.getAttribute('fill') === '#dcea55',
      )
      const y = (): number =>
        Number(/translate\([-\d.]+ ([-\d.]+)/.exec(ball?.getAttribute('transform') ?? '')?.[1])
      let highest = 1e9
      for (let t = 0; t < LONG && !g.played.includes('bell'); t += 0.02) {
        run(0.02)
        if (g.played.filter((p) => p === 'bounce').length === 2) highest = Math.min(highest, y())
      }
      const mark = [...g.art.querySelectorAll('path[stroke-dasharray="10 8"]')].at(-1)
      const level = Number(/^M[-\d.]+ ([-\d.]+)/.exec(mark?.getAttribute('d') ?? '')?.[1])
      expect(Math.abs(highest - 15 - level), size.join()).toBeLessThan(1.5)
    }
  })

  it('GG-205: one step from the right height is seen to miss, on the 4th bounce too', () => {
    const level = (kept: string): number => {
      const g = open(bell, { kept })
      g.key('Let the ball go').node.click()
      run(LONG)
      const mark = [...g.art.querySelectorAll('path[stroke-dasharray="10 8"]')].at(-1)
      const y = Number(/^M[-\d.]+ ([-\d.]+)/.exec(mark?.getAttribute('d') ?? '')?.[1])
      return onWindow(g, 0, y)[1]
    }
    for (const size of WINDOWS) {
      screen.size = [...size]
      const right = level('4:12:192')
      expect(right - level('4:12:196')).toBeGreaterThan(4)
      expect(level('4:12:188') - right).toBeGreaterThan(4)
    }
  })

  it('GG-205: from where it waits, every bell can be tried: the ball comes back to its holder', () => {
    for (const { bounce, bell: high } of bells.BELLS)
      for (const size of [WINDOWS[0], WINDOWS[1]] as const) {
        screen.size = [...size]
        const g = open(bell, { kept: `${String(bounce)}:${String(high)}:60` })
        const ball = [...g.art.querySelectorAll('g')].find(
          (n) => n.children.length === 2 && n.firstElementChild?.getAttribute('fill') === '#dcea55',
        )
        const was = ball?.getAttribute('transform')
        g.key('Let the ball go').node.click()
        run(5)
        expect(g.art.innerHTML).not.toContain('NaN')
        expect(ball?.getAttribute('transform')).toBe(was)
        expect(ball?.getAttribute('opacity')).toBe('1')
        g.game.stop()
      }
  })

  it('TG-26: quick taps can’t take the bell away before it is heard and seen', () => {
    const g = open(bell, { kept: '3:20:160' })
    const go = g.key('Let the ball go')
    for (let i = 0; i < 4; i++) {
      go.node.click()
      run(0.2)
    }
    expect(g.played.filter((p) => p === 'bell')).toHaveLength(1)
    expect(now(g)).toEqual({ bounce: 3, bell: 20, from: 160 })
    g.key(/It rang/).node.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowUp' }))
    expect(now(g).from).toBe(160)
    run(1.2)
    go.node.click()
    expect([now(g).bounce, now(g).bell]).not.toEqual([3, 20])
  })

  it('GG-206: a phone turned while the ball is on its way doesn’t give away what comes', () => {
    const g = open(bell, { kept: '3:20:160' })
    g.key('Let the ball go').node.click()
    run(0.3)
    window.dispatchEvent(new Event('resize'))
    expect(g.key(/^The ball, at/).node.getAttribute('aria-label')).not.toMatch(/It rang/)
    run(LONG)
    expect(g.key(/^The ball, at/).node.getAttribute('aria-label')).toMatch(/It rang/)
  })

  it('GG-206: after it has rung, a turned phone leaves the ball where it is on the floor', () => {
    const g = open(bell, { kept: '3:20:160' })
    g.key('Let the ball go').node.click()
    run(LONG)
    const ball = () =>
      [...g.art.querySelectorAll('g')]
        .find(
          (n) => n.children.length === 2 && n.firstElementChild?.getAttribute('fill') === '#dcea55',
        )
        ?.getAttribute('transform')
    const was = ball()
    window.dispatchEvent(new Event('resize'))
    expect(ball()).toBe(was)
  })

  it('TG-26: an arrow key in the middle of the bounces only hurries them', () => {
    const g = open(bell, { kept: '3:20:160' })
    g.key('Let the ball go').node.click()
    run(0.4)
    g.key(/^The ball, at/).node.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowUp' }))
    expect(g.wrote.at(-1)).toBe('3:20:160')
    expect(words(g)).toEqual(expect.arrayContaining(['80', '40', '20']))
  })

  it('TG-26: a tap in the middle of the bounces hurries them, and what it came to is the same', () => {
    const g = open(bell, { kept: '3:20:160' })
    g.key('Let the ball go').node.click()
    run(0.6)
    g.tap(200, 200)
    run(0.2)
    expect(words(g)).toEqual(expect.arrayContaining(['80', '40', '20']))
    expect(g.wrote.at(-1)).toBe('3:20:160')
  })

  it('GG-206, TG-26: New bell brings another; while the ball is on its way the first press only hurries it', () => {
    const g = open(bell)
    g.key('Another bell').node.click()
    const one = now(g)
    expect([one.bounce, one.bell]).not.toEqual([3, 20])
    g.key('Let the ball go').node.click()
    run(0.4)
    g.key('Another bell').node.click()
    expect([now(g).bounce, now(g).bell]).toEqual([one.bounce, one.bell])
    g.key('Another bell').node.click()
    expect([now(g).bounce, now(g).bell]).not.toEqual([one.bounce, one.bell])
    run(LONG)
    expect(words(g)).toContain(`Bell: ${String(now(g).bell)} cm`)
  })
})

holdUpClose([
  ['the amoeba dish', amoeba],
  ['ring the bell', bell],
])
