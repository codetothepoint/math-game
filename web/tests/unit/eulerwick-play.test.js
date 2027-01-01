// specs/towns-and-stalls.md TS-25, TS-43 to TS-47, TS-55: Eulerwick at play. What is about moving the view is in eulerwick-view.test.js.
import { vi } from 'vitest'
import { makeCompassPoint } from '../../src/places/compass-point/compass-point.js'
import { goingAbout } from '../town-stand.js'

vi.mock('three', async (real) => (await import('../town-stand.js')).noGraphics(real))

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
