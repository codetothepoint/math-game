import { vi } from 'vitest'
import { makeGrowth } from '../../src/places/growth/growth.js'
import { atPlay } from '../town-stand.js'

vi.mock('three', async (real) => (await import('../town-stand.js')).noGraphics(real))
atPlay('Halflife Hollow at play', {
  make: makeGrowth,
  behindADoor: ['culture', 'culture-room'],
  inTheOpen: ['vine', 'vine-wall'],
  others: [
    ['luthier', 'luthier'],
    ['print', 'fine-print'],
    ['savings', 'savings-office'],
    ['timber', 'timber-lab'],
    ['rumor', 'rumor-mill'],
    ['seeds', 'seed-bank'],
  ],
  ride: 'Cable car',
})
