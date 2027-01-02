// What is closed in a town: the roads that the fog lies on (specs/towns-and-stalls.md TS-63), and a shop that waits on another
// (TS-53). No picture is drawn here; the towns are open and at play as in the others' tests (../town-stand.js).
import { describe, expect, it, vi } from 'vitest'
import { makeCogsworth } from '../../src/places/cogsworth/cogsworth.js'
import { makeCompassPoint } from '../../src/places/compass-point/compass-point.js'
import { makeFairgrounds } from '../../src/places/fairgrounds/fairgrounds.js'
import { depthIn } from '../../src/places/fog/fog.js'
import { roadSolids } from '../../src/places/fog/in-town.js'
import { inLines } from '../../src/places/fog/shop-sign.js'
import { makeGrowth } from '../../src/places/growth/growth.js'
import { makeHearthbake } from '../../src/places/hearthbake/hearthbake.js'
import { makePortLedger } from '../../src/places/port-ledger/port-ledger.js'
import { WORLDS } from '../../src/data/worlds.ts'
import { BUILT_GAMES, gamesOf } from '../../src/town-games/registry.ts'
import { open, opened, probe, run } from '../town-stand.js'

vi.mock('three', async (real) => (await import('../town-stand.js')).noGraphics(real))

const ROADS = [
  ['hearthbake', 'cogsworth', makeHearthbake],
  ['port-ledger', 'compass-point', makePortLedger],
  ['cogsworth', 'fairgrounds', makeCogsworth],
  ['compass-point', 'fairgrounds', makeCompassPoint],
]
const TOWNS = [
  ...ROADS.map(([id, , make]) => [id, make]),
  ['fairgrounds', makeFairgrounds],
  ['growth', makeGrowth],
]
const NAMES = { cogsworth: 'Evenwheel', 'compass-point': 'Eulerwick', fairgrounds: 'Fourfair' }
/** What a town is told of its closed road, and what it says back. `now` is what the game round it would say next. */
const shutRoad = (from, to, lit = 1) => {
  const env = {
    now: [{ from, to, takes: 3, lit }],
    signs: [],
    roads: () => env.now,
    townName: (id) => NAMES[id],
    onSign: (sign) => env.signs.push(sign),
  }
  return env
}
/** AST-3R goes into a stall and comes out of it again. */
const inAndOut = async (door) => {
  probe().visit(door)
  for (let i = 0; i < 60 && !opened().where().stall; i++) await run(1)
  expect(opened().where().stall).not.toBe(null)
  await run(1)
  void opened().leaveStall()
}
const byName = (root, start) =>
  [...root.getElementById('doors').children].find((b) => b.textContent.startsWith(start))

describe('TS-63: where a road is closed', () => {
  it.each(ROADS)(
    '%s, to %s: the bar is where the road ends for AST-3R, the board beside it, and the fog beyond',
    async (from, to, make) => {
      await open(make)
      const { place, town, G, cell } = probe(),
        { bar, board, fog } = place.closed[to],
        on = roadSolids(place.closed[to], 3),
        [x, z, ex, ez] = bar,
        long = Math.hypot(ex - x, ez - z),
        mid = [(x + ex) / 2, (z + ez) / 2]
      // the way out is the side of the bar that the fog is on
      const side = [(ez - z) / long, -(ex - x) / long],
        s = Math.sign(
          depthIn(fog, mid[0] + side[0] * 4, mid[1] + side[1] * 4) -
            depthIn(fog, mid[0] - side[0] * 4, mid[1] - side[1] * 4),
        ),
        out = side.map((v) => v * s),
        free = (p) =>
          G.w[cell(...p)] === 0 && Math.abs(p[0] - G.x0 - (G.nx * G.s) / 2) < (G.nx * G.s) / 2
      expect(free([mid[0] - out[0] * 1.5, mid[1] - out[1] * 1.5])).toBe(true)
      expect(free([mid[0] + out[0] * 4, mid[1] + out[1] * 4])).toBe(false)
      // the board leaves the road free: on neither side of the middle line, before or past the bar
      const a = on.board.a
      for (const u of [-1, 0, 1]) {
        const p = [
            board[0] + u * on.board.w * Math.cos(a),
            board[1] - u * on.board.w * Math.sin(a),
          ],
          past = [0, 1].map((i) => p[i] - mid[i]),
          along = (past[0] * (ex - x) + past[1] * (ez - z)) / long
        expect(Math.abs(along), `${u}`).toBeGreaterThan(long / 2 - 0.75)
      }
      // it is turned to the usual view
      expect(Math.abs(board[2] - place.yaw)).toBeLessThan(0.4)
      // the fog begins soon past the bar, and lies on nothing of the town: none of its shops, nor where anyone can go
      expect(depthIn(fog, mid[0] + out[0] * 8, mid[1] + out[1] * 8)).toBeGreaterThan(0)
      for (const { box, stand } of Object.values(town.stalls)) {
        expect(depthIn(fog, ...stand)).toBeLessThan(-5)
        expect(depthIn(fog, box.x, box.z)).toBeLessThan(-5)
      }
      let most = -Infinity
      const walked = []
      for (let k = 0; k < G.w.length; k++) {
        if (G.w[k]) continue
        const p = [G.x0 + (k % G.nx) * G.s, G.z0 + ((k / G.nx) | 0) * G.s]
        walked.push(p)
        most = Math.max(most, depthIn(fog, ...p))
      }
      expect(most).toBeLessThan(1)
      // and its far sides are further than any screen shows: the corner of the widest view from anywhere in the town
      const far = Math.hypot(place.room[1] / 2, place.room[0] / 2 / Math.sin(0.56)) + 2.5
      const ends = fog.filter(([px, pz]) =>
        walked.every(([wx, wz]) => Math.hypot(px - wx, pz - wz) > far),
      )
      expect(ends.length).toBeGreaterThanOrEqual(3)
    },
  )

  it.each(ROADS)(
    '%s: a tap on the bar or the board, or its name, opens what it says; nobody gets past',
    async (from, to, make) => {
      const env = shutRoad(from, to),
        root = await open(make, env),
        { closed, tap, onScreen, V, me, cam, G, cell } = probe(),
        way = closed.ways.get(to)
      await run(2)
      for (const box of way.boxes) {
        ;[V.x, V.z, V.y, V.free] = [box.x, box.z, 0.8, true]
        await run(0.2)
        cam.updateMatrixWorld()
        const p = onScreen(box.x, box.y + box.h * 0.8, box.z)
        tap(p.x, p.y)
        expect(env.signs.splice(0)).toEqual([{ road: to }])
      }
      const b = byName(root, 'The road to')
      expect(b.textContent).toBe(`The road to ${NAMES[to]}: too foggy. Lanterns lit: 1 of 3`)
      b.click()
      expect(env.signs).toEqual([{ road: to }])
      for (const { x, z } of Object.values(way.on)) expect(G.w[cell(x, z)]).toBe(1)
      expect(G.w[cell(me.x, me.z)]).toBe(0)
    },
  )

  it('a lantern more is lit when AST-3R is out of a shop, and the last one opens the road', async () => {
    const env = shutRoad('hearthbake', 'cogsworth'),
      root = await open(makeHearthbake, { ...env, roads: () => env.now, built: ['coin-counter'] }),
      { closed, G, cell, town, scene } = probe(),
      way = closed.ways.get('cogsworth'),
      before = G.w.reduce((n, v) => n + v, 0),
      solids = town.solids.length
    env.now = [{ ...env.now[0], lit: 2 }]
    await inAndOut('coins')
    await run(3)
    expect(way.c.lit).toBe(2)
    expect(byName(root, 'The road to').textContent).toMatch(/2 of 3$/)
    env.now = []
    await inAndOut('coins')
    await run(2)
    expect(way.c.lit).toBe(3)
    expect(closed.ways.size).toBe(1) // the bar and the fog are still on their way
    await run(6)
    expect(closed.ways.size).toBe(0)
    expect(byName(root, 'The road to')).toBeUndefined()
    expect(town.solids).toHaveLength(solids - 2)
    expect(scene.getObjectById(way.c.root.id)).toBeUndefined()
    expect(G.w.reduce((n, v) => n + v, 0)).toBeLessThan(before)
    expect(G.w[cell(way.on.board.x, way.on.board.z)]).toBe(0)
  }, 20_000)

  it('with motion reduced it is open at once', async () => {
    const env = shutRoad('cogsworth', 'fairgrounds', 2)
    await open(makeCogsworth, { ...env, roads: () => env.now, calm: true })
    env.now = []
    probe().closed.renew()
    expect(probe().closed.ways.size).toBe(0)
  })

  it.each([
    ['no road is', {}],
    [
      'a road is that it has no place for is',
      { roads: () => [{ from: 'growth', to: 'nowhere', takes: 3, lit: 0 }] },
    ],
  ])('where %s closed, nothing is built', async (_, env) => {
    await open(makeHearthbake, env)
    const { closed, scene } = probe()
    expect([closed.any, closed.ways.size, closed.shut.size]).toEqual([false, 0, 0])
    let fog = 0
    scene.traverse((o) => (fog += o.material?.fragmentShader?.includes('#define FOG') ? 1 : 0))
    expect(fog).toBe(0)
  })
})

describe('TS-53: a closed shop', () => {
  it.each(TOWNS)(
    '%s: whichever shop it is, its board has a place beside the way to its door, which stays free',
    async (_, make) => {
      await open(make, { waitsOn: () => 'coin-counter' })
      const { closed, town, G, cell, gap } = probe()
      expect(closed.shut.size).toBe(Object.keys(town.stalls).length)
      for (const [door, { on }] of closed.shut) {
        const { stand } = town.stalls[door]
        expect(G.w[cell(...stand)], door).toBe(0)
        expect(gap(on, ...stand), door).toBeGreaterThan(0.7)
        expect(gap(on, ...stand), door).toBeLessThan(6)
        for (const o of town.solids)
          if (o !== on) expect(gap(o, on.x, on.z), door).toBeGreaterThan(0.4)
      }
    },
  )

  it('by a tap on the shop or its board, or by name, AST-3R goes to look at the board, and never in', async () => {
    const signs = [],
      root = await open(makeHearthbake, {
        ...{
          built: ['price-tags', 'coin-counter'],
          nameOf: (id) =>
            ({ 'price-tags': 'Price Tags', 'coin-counter': 'Coin Counter' })[id] ?? id,
        },
        waitsOn: (id) => (id === 'price-tags' ? 'coin-counter' : null),
        onSign: (sign) => signs.push(sign),
        at: [37, 3.6, 0],
      }),
      { closed, town, me, tap, onScreen, V } = probe(),
      { stand } = town.stalls.tags,
      { box, at } = closed.shut.get('tags'),
      there = () => Math.hypot(me.x - stand[0], me.z - stand[1])
    const b = byName(root, 'Price Tags')
    expect(b.textContent).toBe('Price Tags, closed until you do well at Coin Counter')
    await run(2)
    const taps = {
      board: () => onScreen(box.x, box.y + 1.4, box.z),
      shop: () => onScreen(town.stalls.tags.box.x, 3.2, town.stalls.tags.box.z + 1.8),
    }
    for (const how of ['board', 'shop', 'name']) {
      me.go([37, 3.6])
      await run(4)
      expect(there()).toBeGreaterThan(2)
      if (how === 'name') b.click()
      else {
        const p = taps[how]()
        tap(p.x, p.y)
      }
      await run(8)
      expect(signs.splice(0), how).toEqual([{ shop: 'price-tags' }])
      expect(there(), how).toBeLessThan(0.3)
      // it looks at the board
      const to = Math.atan2(at.x - me.x, at.z - me.z)
      expect(Math.cos(me.dir - to), how).toBeGreaterThan(0.95)
      expect([opened().where().stall, opened().busy(), V.in < 0.01], how).toEqual([
        null,
        false,
        true,
      ])
    }
    await run(5)
    expect(signs).toEqual([]) // once is enough
  }, 20_000)

  it('the game left in a stall that is closed now starts outside it', async () => {
    await open(makeHearthbake, {
      ...{ built: ['price-tags'], stall: 'price-tags', at: [38.6, -0.3, 1] },
      waitsOn: (id) => (id === 'price-tags' ? 'coin-counter' : null),
    })
    await run(1)
    expect(opened().where().stall).toBe(null)
  })

  it('opens as soon as AST-3R comes out of the one it waited on', async () => {
    let first = 'coin-counter'
    const root = await open(makeHearthbake, {
      built: ['price-tags', 'coin-counter'],
      waitsOn: (id) => (id === 'price-tags' ? first : null),
    })
    const { closed, scene, town } = probe(),
      { sign, card } = closed.shut.get('tags'),
      solids = town.solids.length
    await inAndOut('coins')
    await run(3)
    expect(closed.shut.size).toBe(1)
    first = null
    await inAndOut('coins')
    await run(3)
    expect(closed.shut.size).toBe(0)
    expect(town.solids).toHaveLength(solids - 1)
    for (const { root: r } of [sign, card]) expect(scene.getObjectById(r.id)).toBeUndefined()
    expect(byName(root, 'price-tags').textContent).toBe('price-tags')
    probe().visit('tags')
    await run(25)
    expect(opened().where().stall).toBe('price-tags')
  }, 20_000)

  it('nobody in the town goes in there, or stops at its counter, and nobody waits for ever', async () => {
    await open(makeHearthbake, { waitsOn: (id) => (id === 'coin-counter' ? null : 'coin-counter') })
    const { folk, closed, town } = probe(),
      far = new Map(folk.map((w) => [w, { d: 0, x: w.x, z: w.z }])),
      amiss = new Set()
    await run(120, () => {
      for (const w of folk) {
        const f = far.get(w)
        f.d += Math.hypot(w.x - f.x, w.z - f.z)
        ;[f.x, f.z] = [w.x, w.z]
        if (w.inside && closed.shut.has(w.inside)) amiss.add(`${w.id} in ${w.inside}`)
      }
      for (const door of closed.shut.keys()) if (town.doors[door]?.to) amiss.add(`${door} is open`)
    })
    expect([...amiss]).toEqual([])
    for (const [w, { d }] of far) if (w.plan === 'stroll') expect(d, w.id).toBeGreaterThan(8)
  }, 20_000)

  it('its name is parted where that makes it widest', () => {
    expect(inLines('Coin Counter')).toEqual(['Coin', 'Counter'])
    expect(inLines('Town Hall Errands')).toEqual(['Town Hall', 'Errands'])
    expect(inLines('Bakery')).toEqual(['Bakery'])
    expect(inLines('Kite Shop')).toEqual(['Kite', 'Shop'])
  })
})

describe('TG-09: in Explore what there is to play with is asleep', () => {
  it.each(TOWNS)(
    '%s: every one of them says so, by name, and nothing of it happens',
    async (id, make) => {
      const heard = [],
        list = gamesOf(BUILT_GAMES, WORLDS, id === 'growth' ? 9 : 4, id),
        games = {
          asleep: true,
          list,
          state: () => null,
          keep: (...a) => heard.push(['keep', ...a]),
          setAside: (...a) => heard.push(['aside', ...a]),
          play: (...a) => heard.push(['play', ...a]),
        }
      const root = await open(make, { games, openGame: (...a) => heard.push(['open', ...a]) })
      const doze = root.getElementById('doze'),
        me = probe().me
      expect(list.length).toBeGreaterThan(4)
      for (const { name } of list) {
        const was = [me.x, me.z]
        byName(root, `${name}, asleep`).click()
        await run(0.3)
        expect(doze.className, name).toBe('')
        await run(5)
        expect(doze.className, name).toBe('gone')
        expect([me.x, me.z], name).toEqual(was)
        expect(opened().where()).toMatchObject({ stall: null, game: null })
      }
      expect(heard).toEqual([])
    },
  )

  it.each(TOWNS)(
    '%s: a finger on any of them, and on whatever else answers one, sets nothing off',
    async (id, make) => {
      const heard = [],
      list = gamesOf(BUILT_GAMES, WORLDS, id === 'growth' ? 9 : 4, id),
      note =
        (what) =>
        (...a) =>
          heard.push([what, ...a]),
      games = { asleep: true, list, state: () => null, keep: note('keep'), setAside: note('aside'), play: note('play') } // prettier-ignore
      const root = await open(make, { games, openGame: note('open') })
      const { tap, onScreen, me, games: there, town } = probe(),
        doze = root.getElementById('doze')
      let said = 0
      const boxes = [
        ...there.list.flatMap((g) => g.live.boxes?.() ?? (g.box ? [g.box] : [])),
        ...(town.answers ?? []).flatMap((a) => a.boxes()),
      ]
      expect(boxes.length).toBeGreaterThan(4)
      for (const b of boxes) {
        // AST-3R beside it, so that it is in the picture
        me.path = []
        ;[me.x, me.z] = [b.x + 2, b.z + 2]
        await run(1.5)
        const p = onScreen(b.x, (b.y ?? 0) + b.h / 2, b.z)
        tap(p.x, p.y)
        await run(0.3)
        said += Number(doze.className === '')
        await run(4.5)
      }
      expect(said).toBeGreaterThan(boxes.length / 2) // the rest are behind something from there
      expect(heard).toEqual([])
    },
    60_000,
  )

  it('the stones of the square take no notice of wheels or a finger, and say that they sleep', async () => {
    const heard = [],
      list = gamesOf(BUILT_GAMES, WORLDS, 4, 'hearthbake').filter((g) => g.id === 'ringing-stones'),
      games = { asleep: true, list, state: () => null, keep() {}, setAside() {}, play: (s) => heard.push(s) } // prettier-ignore
    const root = await open(makeHearthbake, { games })
    const { games: there, me, tap, onScreen } = probe(),
      way = there.get('ringing-stones').live.lap(me.x, me.z)
    for (const [x, z] of way) {
      ;[me.x, me.z] = [x, z]
      await run(0.3)
    }
    const doze = root.getElementById('doze')
    let said = 0
    for (const [x, z] of way) {
      const p = onScreen(x, 0, z)
      tap(p.x, p.y)
      await run(0.3)
      said += Number(doze.className === '')
      await run(4.5)
    }
    expect(said).toBeGreaterThan(2) // somebody may stand on one
    expect(heard).toEqual([])
  })

  it('awake, none of their names say so', async () => {
    const list = gamesOf(BUILT_GAMES, WORLDS, 4, 'hearthbake')
    const root = await open(makeHearthbake, {
      games: { list, state: () => null, keep() {}, setAside() {}, play() {} },
    })
    for (const { name } of list) expect(byName(root, name).textContent).toBe(name)
  })
})
