// Pig pens with keys alone (specs/town-games.md TG-24): every ring, in a file of its own because there are many.
import { describe, expect, it } from 'vitest'
import * as pigs from '../../src/town-games/pig-pens/open.ts'
import * as pens from '../../src/town-games/pig-pens/pens.ts'
import type { Game } from './fourfair-hand.ts'
import { nearestWay } from './fourfair-solve.ts'
import { open } from './up-close.ts'

describe('pig pens, with keys', () => {
  const post = (g: Game, rope: number, end: 0 | 1) => g.key(new RegExp(`^The ${['red', 'blue', 'yellow'][rope] ?? ''} rope’s ${end ? 'second' : 'first'} post`)) // prettier-ignore
  const last = (g: Game) => pens.read(g.wrote.at(-1) ?? '')

  it.each(pens.RINGS.map((_, ring) => [ring]))(
    'TG-24: ring %s can be done with keys alone',
    (ring) => {
      const way = nearestWay(ring)
      const g = open(pigs, { kept: pens.write(pens.fresh(ring)) })
      way.ropes.forEach((r, i) => {
        ;([0, 1] as const).forEach((e) => {
          if (pens.isDone(last(g) ?? pens.fresh(ring))) return
          post(g, i, e).node.click()
          const from = pens.STARTS[ring]?.[i]?.[e] ?? 0
          const steps = Math.round((r[e] - from) / 3)
          const key = g.key(`Slide it ${steps > 0 ? 'on' : 'back'} round the rail`)
          for (let k = 0; k < Math.abs(steps) && !key.node.hidden; k++) key.node.click()
        })
      })
      expect(g.said(), String(ring)).toBe('Every pig has a pen to itself. They dance.')
    },
  )
})
