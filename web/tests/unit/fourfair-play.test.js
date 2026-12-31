import { expect, it, vi } from 'vitest'
import { WORLDS } from '../../src/data/worlds.ts'
import { makeFairgrounds } from '../../src/places/fairgrounds/fairgrounds.js'
import { BAND_STAND } from '../../src/places/fairgrounds/land.js'
import { BUILT_GAMES, gamesOf } from '../../src/town-games/registry.ts'
import { atPlay, open, probe, run } from '../town-stand.js'

vi.mock('three', async (real) => (await import('../town-stand.js')).noGraphics(real))
const games = {
  list: gamesOf(BUILT_GAMES, WORLDS, 4, 'fairgrounds'),
  state: () => null,
  keep() {},
  setAside() {},
  play() {},
}
atPlay('Fourfair at play, with its games in it', {
  make: (host, env) => makeFairgrounds(host, { ...env, games }),
  behindADoor: ['planner', 'festival-planner'],
  inTheOpen: ['paddock', 'paddock-builder'],
  others: [
    ['science', 'science-fair'],
    ['rope', 'rope-and-tailor'],
  ],
})

it('all ten people are here, and nobody stands in anything', async () => {
  await open(makeFairgrounds)
  const { folk, town, gap } = probe()
  expect(folk.map((w) => w.spec.name).sort()).toEqual(
    ['Eunice', 'Garrett', 'Hedy', 'Hisako', 'Luther', 'Percy', 'Rayhan', 'Satyendra', 'Susan', 'Wangari'], // prettier-ignore
  )
  for (const w of folk) {
    for (const s of town.solids) expect(gap(s, w.x, w.z), w.id).toBeGreaterThan(0.25)
    for (const o of folk)
      if (o !== w) expect(Math.hypot(o.x - w.x, o.z - w.z), `${w.id}, ${o.id}`).toBeGreaterThan(1)
  }
})

it('TS-43: AST-3R rolls up the bandstand’s ramp, stands on its boards, and comes down again', async () => {
  await open(makeFairgrounds)
  const { me, town } = probe()
  me.go([BAND_STAND.x, BAND_STAND.z])
  let steepest = 0
  let y = me.y
  await run(8, () => {
    steepest = Math.max(steepest, Math.abs(me.y - y))
    y = me.y
  })
  expect(Math.hypot(me.x - BAND_STAND.x, me.z - BAND_STAND.z)).toBeLessThan(0.3)
  expect(me.y).toBeCloseTo(BAND_STAND.up, 2)
  // a tenth of a second at a time
  expect(steepest).toBeLessThan(0.06)
  me.go(town.start)
  await run(8)
  expect(me.y).toBeCloseTo(0, 2)
}, 20_000)

it('Hisako goes from tent to tent, all over the fair', async () => {
  await open(makeFairgrounds)
  const { folk } = probe()
  const hisako = folk.find((w) => w.id === 'hisako')
  const been = []
  await run(90, () => been.push([hisako.x, hisako.z]))
  const [xs, zs] = [0, 1].map((i) => been.map((p) => p[i]))
  expect(Math.max(...xs) - Math.min(...xs)).toBeGreaterThan(15)
  expect(Math.max(...zs) - Math.min(...zs)).toBeGreaterThan(12)
}, 20_000)
