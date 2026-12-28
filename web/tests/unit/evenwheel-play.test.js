import { expect, it, vi } from 'vitest'
import { makeCogsworth } from '../../src/places/cogsworth/cogsworth.js'
import { atPlay, open, probe } from '../town-stand.js'

vi.mock('three', async (real) => (await import('../town-stand.js')).noGraphics(real))
atPlay('Evenwheel at play', {
  make: makeCogsworth,
  behindADoor: ['clock', 'clock-tower'],
  inTheOpen: ['barn', 'feed-barn'],
  others: [
    ['hall', 'town-hall-errands'],
    ['garden', 'garden-plots'],
  ],
})

it('all ten people are here, and nobody stands in anything', async () => {
  await open(makeCogsworth)
  const { folk, town, gap } = probe()
  expect(folk.map((w) => w.spec.name).sort()).toEqual(
    ['Abbas', 'Christiaan', 'Elsie', 'Evelyn', 'Fe', 'George', 'Janaki', 'Maryam', 'Norbert', 'Yuan'], // prettier-ignore
  )
  for (const w of folk) {
    for (const s of town.solids) expect(gap(s, w.x, w.z), w.id).toBeGreaterThan(0.25)
    for (const o of folk)
      if (o !== w) expect(Math.hypot(o.x - w.x, o.z - w.z), `${w.id}, ${o.id}`).toBeGreaterThan(1)
  }
})
