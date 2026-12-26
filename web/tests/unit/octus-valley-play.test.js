import { vi } from 'vitest'
import { makeHearthbake } from '../../src/places/hearthbake/hearthbake.js'
import { atPlay } from '../town-stand.js'

vi.mock('three', async (real) => (await import('../town-stand.js')).noGraphics(real))
atPlay('Octus Valley at play', {
  make: makeHearthbake,
  behindADoor: ['bakery', 'bakery'],
  inTheOpen: ['juice', 'juice-stand'],
})
