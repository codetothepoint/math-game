// specs/towns-and-stalls.md TS-46, TS-52, TS-54: the view of Eulerwick.
import { vi } from 'vitest'
import { makeCompassPoint } from '../../src/places/compass-point/compass-point.js'
import { theView } from '../town-stand.js'

vi.mock('three', async (real) => (await import('../town-stand.js')).noGraphics(real))

theView('Eulerwick', {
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
