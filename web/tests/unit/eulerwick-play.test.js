// specs/towns-and-stalls.md TS-25, TS-43 to TS-47, TS-55, and specs/design/world-04/compass-point/eulerwick.md §3: Eulerwick at play.
// What of it is about moving the view is in eulerwick-view.test.js.
import { describe, expect, it, vi } from 'vitest'
import { makeCompassPoint } from '../../src/places/compass-point/compass-point.js'
import { goingAbout, noGraphics, open, probe, run } from '../town-stand.js'

vi.mock('three', (real) => noGraphics(real))

goingAbout('Eulerwick', {
  make: makeCompassPoint,
  behindADoor: ['light', 'lighthouse'],
  inTheOpen: ['slide', 'slide-repair'],
  others: [
    ['glass', 'stained-glass'],
    ['roads', 'road-crew'],
    ['kites', 'kite-shop'],
    ['tent', 'surveyors-tent'],
    ['ramp', 'skate-ramp'],
  ],
})

describe('Eulerwick: how long it takes', () => {
  /** How many seconds from before one shop to before another, with nobody in the way. */
  const takes = async (from, to) => {
    const { me, town } = probe(),
      [a, b] = [from, to].map((id) => town.stalls[id].stand)
    ;[me.x, me.z, me.path, me.then, me.hurry, me.long] = [...a, [], null, 1, false]
    let n = 0,
      there = false
    me.go(b, () => (there = true))
    while (!there && n < 300) await run(0.1, () => n++)
    return n / 10
  }
  it('§3: next door is about six seconds, and the farthest about fourteen', async () => {
    await open(makeCompassPoint)
    for (const f of probe().folk) f.fig.visible = false
    const { stalls } = probe().town,
      ids = Object.keys(stalls),
      all = []
    for (const [i, a] of ids.entries()) for (const b of ids.slice(i + 1)) all.push([await takes(a, b), a, b]) // prettier-ignore
    const time = (a, b) => all.find(([, p, q]) => (p === a && q === b) || (p === b && q === a))[0]
    for (const [a, b] of [['light', 'glass'], ['light', 'roads'], ['glass', 'roads'], ['glass', 'kites'], ['roads', 'kites'], ['glass', 'tent'], ['roads', 'ramp'], ['kites', 'tent'], ['kites', 'ramp'], ['tent', 'slide'], ['glass', 'slide']]) { // prettier-ignore
      expect(time(a, b), `${a}–${b}`).toBeGreaterThan(4)
      expect(time(a, b), `${a}–${b}`).toBeLessThan(7.5)
    }
    expect(Math.max(...all.map(([t]) => t))).toBeLessThan(15)
  }, 30_000)
})
