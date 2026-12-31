import { vi } from 'vitest'
import { makeFairgrounds } from '../../src/places/fairgrounds/fairgrounds.js'
import { atPlay } from '../town-stand.js'

vi.mock('three', async (real) => (await import('../town-stand.js')).noGraphics(real))
atPlay('Fourfair at play', {
  make: makeFairgrounds,
  behindADoor: ['planner', 'festival-planner'],
  inTheOpen: ['paddock', 'paddock-builder'],
  others: [
    ['science', 'science-fair'],
    ['rope', 'rope-and-tailor'],
  ],
})
