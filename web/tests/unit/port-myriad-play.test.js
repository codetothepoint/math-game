import { vi } from 'vitest'
import { makePortLedger } from '../../src/places/port-ledger/port-ledger.js'
import { atPlay } from '../town-stand.js'

vi.mock('three', async (real) => (await import('../town-stand.js')).noGraphics(real))
atPlay('Port Myriad at play', {
  make: makePortLedger,
  behindADoor: ['warehouse', 'warehouse-floor'],
  inTheOpen: ['dock', 'loading-dock'],
  others: [
    ['counting', 'counting-house'],
    ['harbor', 'harbor-board'],
    ['weigh', 'weigh-station'],
    ['ledger', 'ledger-office'],
  ],
})
