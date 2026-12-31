import { vi } from 'vitest'
import { WORLDS } from '../../src/data/worlds.ts'
import { makeFairgrounds } from '../../src/places/fairgrounds/fairgrounds.js'
import { BUILT_GAMES, gamesOf } from '../../src/town-games/registry.ts'
import { goingAbout } from '../town-stand.js'

vi.mock('three', async (real) => (await import('../town-stand.js')).noGraphics(real))
const games = {
  list: gamesOf(BUILT_GAMES, WORLDS, 4, 'fairgrounds'),
  state: () => null,
  keep() {},
  setAside() {},
  play() {},
}
goingAbout('Fourfair at play, with its games in it', {
  make: (host, env) => makeFairgrounds(host, { ...env, games }),
  behindADoor: ['planner', 'festival-planner'],
  inTheOpen: ['paddock', 'paddock-builder'],
  others: [
    ['science', 'science-fair'],
    ['rope', 'rope-and-tailor'],
  ],
})
