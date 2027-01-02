// specs/town-games.md TG-11 to TG-16, TG-61: every built game has its place in its town, out of the way and within reach.
import * as THREE from 'three'
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { WORLDS } from '../../src/data/worlds.ts'
import { makeRender } from '../../src/drawing/kit.js'
import { buildCountry } from '../../src/places/hearthbake/country.js'
import { PITCH } from '../../src/places/hearthbake/figures.js'
import { makeFloors, SIZE } from '../../src/places/town/floors.js'
import { PROPS, setOut } from '../../src/places/hearthbake/games/index.js'
import {
  LANDING,
  bankL,
  bankR,
  buildTown,
  gap,
  height,
  MONUMENT,
} from '../../src/places/hearthbake/town.js'
import { R } from '../../src/town-games/orange-pyramid/oranges.ts'
import { BUILT_GAMES, gameProblems, gamesOf } from '../../src/town-games/registry.ts'

const WHEELS = SIZE.wheels.room // the clear floor AST-3R needs round its middle
const built = gamesOf(BUILT_GAMES, WORLDS, 4, 'hearthbake')
// what is drawn
const count = (root) => {
  let [triangles, calls] = [0, 0]
  root.traverseVisible((o) => {
    if (!(o instanceof THREE.Mesh || o instanceof THREE.Sprite)) return
    calls++
    triangles +=
      ((o.geometry.index?.count ?? o.geometry.getAttribute('position').count) / 3) * (o.count ?? 1)
  })
  return { triangles, calls }
}

// the lettering is painted on canvases, which this browser stand-in doesn't have
const noPen = new Proxy(
  {},
  {
    get: (_, key) => (key === 'measureText' ? () => ({ width: 1 }) : () => undefined),
    set: () => true,
  },
)

let town, scene, alone, before, games, open
beforeAll(() => {
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(noPen)
  vi.stubGlobal('Path2D', vi.fn())
  const render = makeRender()
  town = buildTown(render)
  alone = [...town.solids]
  scene = new THREE.Scene()
  scene.add(town.root, buildCountry(render, town).root)
  before = count(scene)
  open = makeFloors(town)
  games = setOut({
    scene,
    render,
    town,
    calm: false,
    play: () => undefined,
    list: built,
    state: () => null,
    keep: () => undefined,
    setAside: () => undefined,
    person: () => undefined,
    player: () => undefined,
  })
})

/** One town for all of them: building it is most of the work, and only the games' own parts are looked at. */
let spare
/** The moving parts of one game alone in a town, with this kept. */
const partsOf = (id, text) => {
  const added = []
  const render = makeRender()
  const parts = render.parts.bind(render)
  render.parts = () => {
    const all = parts()
    const add = all.add.bind(all)
    all.add = (f) => {
      const node = add(f)
      added.push(node)
      return node
    }
    return all
  }
  const nothing = () => undefined
  setOut({
    scene: new THREE.Scene(),
    render,
    town: (spare ??= buildTown(makeRender())),
    calm: true,
    play: nothing,
    list: built.filter((g) => g.id === id),
    state: () => text,
    keep: nothing,
    setAside: nothing,
    person: nothing,
    player: nothing,
  })
  return added
}

describe('the town game registry', () => {
  it('TG-61: names only games on their town’s list, once, each with a part to load if the view leans in', () => {
    expect(gameProblems(BUILT_GAMES, WORLDS)).toEqual([])
    const load = () => Promise.reject(new Error('not opened here'))
    const at = { world: 4, town: 'hearthbake' }
    expect(
      gameProblems(
        [
          { ...at, game: 'no-such-game', load },
          // a touch may lean in too, or not (TG-20)
          { ...at, game: 'ringing-stones', load },
          { ...at, game: 'duck-shuffle' },
          { ...at, game: 'cake-tower' },
          { ...at, game: 'pigeon-pizza', load },
          { ...at, game: 'pigeon-pizza', load },
          { world: 4, town: 'cogsworth', game: 'cake-tower', load },
        ],
        WORLDS,
      ),
    ).toHaveLength(4)
  })

  it('has a place in the town for every built game, and no place without one', () => {
    expect(Object.keys(PROPS).sort()).toEqual(built.map((b) => b.id).sort())
  })
})

describe('the games in the town', () => {
  it('TG-11, TG-12: each has a spot beside it with room for wheels, on its own level', () => {
    for (const { id, stand, at, kind } of games.list) {
      expect(!!stand, id).toBe(kind === 'toy' || kind === 'puzzle')
      if (!stand) continue
      for (const solid of town.solids) expect(gap(solid, ...stand), id).toBeGreaterThan(WHEELS)
      expect(town.blocked(...stand, WHEELS), id).toBe(false)
      expect(height(...stand), id).toBeCloseTo(height(at.x, at.z), 1)
      expect(Math.hypot(stand[0] - at.x, stand[1] - at.z), id).toBeLessThan(2.2)
      // it is not where someone has to stand for a stall
      for (const s of Object.values(town.stalls))
        expect(Math.hypot(s.stand[0] - stand[0], s.stand[1] - stand[1]), id).toBeGreaterThan(1.2)
    }
  })

  it('TS-55: the steamer waits in the river, clear of both banks, its stage and everything on them', () => {
    const { boat } = town
    for (const f of town.moving) f(0, 0.1, [])
    boat.updateMatrixWorld(true)
    for (let i = 0; i <= 20; i++)
      for (const u of [-0.8, 0.8]) {
        const v = -2.5 + i * 0.25, // the paddle wheel at the stern, to the bow
          p = new THREE.Vector3(v > 2 ? u / 3 : u, 0, v).applyMatrix4(boat.matrixWorld)
        expect(p.x, `${v}`).toBeGreaterThan(bankL(p.z) + 0.1)
        expect(p.x, `${v}`).toBeLessThan(bankR(p.z) - 0.1)
        if (Math.abs(p.z - LANDING.z) < LANDING.w) expect(p.x).toBeGreaterThan(LANDING.x1 + 0.1)
        for (const s of town.solids) expect(gap(s, p.x, p.z), `${v}`).toBeGreaterThan(0.1)
      }
  })

  it('TG-12: none stands in a lane, or in anything else', () => {
    for (const { id } of games.list)
      for (const s of PROPS[id].solids ?? []) {
        const [c, n] = [Math.cos(s.a ?? 0), Math.sin(s.a ?? 0)]
        for (let i = 0; i < 40; i++) {
          // all round its outline
          const t = (i / 40) * 2 * Math.PI
          const [u, v] = s.r
            ? [Math.cos(t) * s.r, Math.sin(t) * s.r]
            : [
                Math.max(-s.w, Math.min(s.w, Math.cos(t) * s.w * 1.5)),
                Math.max(-s.d, Math.min(s.d, Math.sin(t) * s.d * 1.5)),
              ]
          const [x, z] = [s.x + u * c + v * n, s.z - u * n + v * c]
          expect(town.onRoad(x, z), id).toBe(false)
          for (const o of alone) expect(gap(o, x, z), id).toBeGreaterThan(0)
        }
      }
  })

  it('TG-12, TS-43: on foot, on wheels or pushing a cart, everyone can still go wherever they could', () => {
    const now = makeFloors(town)
    const solids = games.list.flatMap(({ id }) => PROPS[id].solids ?? [])
    for (const [floor, { room }] of [
      ['b', SIZE.person],
      ['w', SIZE.wheels],
      ['p', SIZE.push],
    ]) {
      const cut = [...now.G[floor].keys()]
        .filter((c) => now.G[floor][c] && !open.G[floor][c])
        .map((c) => now.spot(c))
        .filter((at) => solids.every((s) => gap(s, ...at) > room + 0.4))
      expect(cut, floor).toEqual([])
    }
    // and no lane has a slope too steep for wheels anywhere in it
    const steep = [...now.G.w.keys()]
      .filter((c) => now.G.w[c])
      .map((c) => now.spot(c))
      .filter(
        ([x, z]) =>
          town.onRoad(x, z) &&
          !town.blocked(x, z, WHEELS) &&
          !town.steps(x, z) &&
          town.solids.every((s) => gap(s, x, z) > WHEELS + 0.1),
      )
    expect(steep, 'lanes').toEqual([])
    // and the pasture lane does go through the wall: its middle, from the green up onto the Rise
    for (const [x, z] of [
      [-12.2, -3.6],
      [-12.9, -5.3],
      [-14.5, -7],
      [-15.8, -7.6],
      [-17.4, -8.2],
    ])
      expect(now.G.w[now.cell(x, z)], `pasture lane ${x}, ${z}`).toBeFalsy()
    for (const { id, stand } of games.list)
      if (stand) expect(now.G.w[now.cell(...stand)], `${id} can be reached`).toBe(0)
    for (const [id, { stand }] of Object.entries(town.stalls))
      expect(now.G.w[now.cell(...stand)], `the counter of ${id} can be reached`).toBe(0)
  })

  it('TG-17: a player whose save has them where something now stands is set down close by, with the whole town open to them', () => {
    const { G, cell, spot, nearest } = makeFloors(town)
    const usual = cell(2.7, 3.4)
    const was = [
      [1, -1, 18],
      [3, 13, 13.5],
      [-15, -4, 9.5],
      [28.5, 3, 8.5],
    ]
    expect(G.w[usual], 'the usual start').toBe(0)
    // everywhere the town reached before it was given more room, a step apart, and the middle of every game's own place
    const saves = games.list.map(({ at }) => [at.x, at.z])
    for (let x = -24; x <= 37; x++)
      for (let z = -19; z <= 26; z++)
        if (was.some(([u, v, r]) => Math.hypot(x - u, z - v) < r)) saves.push([x, z])
    for (const [x, z] of saves) {
      const c = nearest(x, z, G.w)
      expect(G.w[c], `${x}, ${z}`).toBe(0)
      const [u, v] = spot(c)
      expect(Math.hypot(u - x, v - z), `${x}, ${z}`).toBeLessThan(6)
    }
  })

  it('TG-13, TG-17: each is in plain sight from the usual view, a little to either side, and at least half of the way round', () => {
    const [ray, up] = [new THREE.Raycaster(), new THREE.Vector3()]
    ray.far = 60
    town.root.updateMatrixWorld(true)
    const shown = games.list.filter((g) => g.id !== 'ringing-stones') // they are the floor itself
    // For each game, only what stands near enough to hide it: looking through the whole town for every ray takes too long.
    const NEAR = 13
    const close = shown.map(() => [])
    const v = new THREE.Vector3()
    town.root.traverse((o) => {
      if (!o.kit || !o.body) return
      const { geometry, matrixWorld } = o.body
      const [at, index] = [geometry.getAttribute('position'), geometry.index]
      const corner = (k) =>
        v.fromBufferAttribute(at, index ? index.getX(k) : k).applyMatrix4(matrixWorld)
      for (let i = 0; i < (index?.count ?? at.count); i += 3) {
        corner(i)
        const near = close.filter(
          (_, n) => Math.abs(v.x - shown[n].at.x) < NEAR && Math.abs(v.z - shown[n].at.z) < NEAR,
        )
        if (near.length)
          for (const k of [i, i + 1, i + 2]) {
            corner(k)
            for (const list of near) list.push(v.x, v.y, v.z)
          }
      }
    })
    const about = close.map((corners) => {
      const geometry = new THREE.BufferGeometry()
      geometry.setAttribute('position', new THREE.Float32BufferAttribute(corners, 3))
      return [new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }))]
    })
    let solid = []
    /** Whether most of a game can be seen from a view turned this far from the usual one. */
    const clear = (points, turn) => {
      const a = Math.PI / 4 + turn
      ray.ray.direction.set(
        Math.sin(a) * Math.cos(PITCH),
        Math.sin(PITCH),
        Math.cos(a) * Math.cos(PITCH),
      )
      const from = points(ray.ray.direction)
      const hidden = from.filter((p) => {
        ray.ray.origin.copy(up.set(...p))
        return ray.intersectObjects(solid, false).length
      })
      return from.length > 0 && hidden.length <= 1
    }
    for (const [n, { id, at, box = { h: 0.2 }, live }] of shown.entries()) {
      solid = about[n]
      const low = live.boxes ? Math.min(...live.boxes().map((b) => b.y)) : at.y
      const five = [
        [0, 0],
        [0.45, 0],
        [-0.45, 0],
        [0, 0.45],
        [0, -0.45],
      ]
      const points =
        id === 'sliding-picture'
          ? (to) => {
              // whichever face of the wall the view is of, unless it is seen along its edge
              const out = [Math.sin(MONUMENT.a), Math.cos(MONUMENT.a)]
              const face = to.x * out[0] + to.z * out[1]
              if (Math.abs(face) < 0.2) return []
              return five.map(([u, v]) => {
                const [x, z] = MONUMENT.w(u, Math.sign(face) * 0.3)
                return [x, at.y + 1.31 + v, z]
              })
            }
          : () => five.map(([dx, dz]) => [at.x + dx, low + box.h + 0.05, at.z + dz])
      for (const turn of [0, -0.5, 0.5])
        expect(clear(points, turn), `${id}, from the usual view turned by ${turn}`).toBe(true)
      const seen = [0, 1, 2, 3, 4, 5, 6, 7].filter((e) => clear(points, (e * Math.PI) / 4))
      expect(seen.length, `${id}, of eight ways round`).toBeGreaterThanOrEqual(4)
    }
  })

  it('AD-10: the picture in the wall is solid, so AST-3R’s shape shows in front of it from behind the wall', () => {
    const wall = town.root.getObjectByName('tiled wall')
    expect(wall.children).toHaveLength(2)
    for (const side of wall.children) expect(side.material.transparent).toBe(false)
  })

  it('TG-16: adds at most a tenth more triangles and a sixth more draw calls, with every game at its fullest', () => {
    // where a game has things that take turns, like the seesaw's loads, only the one in town is drawn
    const full = {
      'cake-tower': '{"v":1,"on":[0,0,0,0,0],"from":0}',
      'counting-flowers': '4',
      'cart-1729': '1',
      'one-sided-belt': '1',
      'duck-shuffle': '5:012345',
      'penny-frog': '99$',
      'bottle-band': '88888888',
      'pea-drop': '{"v":1,"jars":[1,6,14,26,33,29,15,4,1],"line":null}',
      'thirsty-pots':
        '{"v":1,"jugs":[3,5],"line":4,"water":[3,5],"pot":3,"plant":2,"shelf":[0,1,3,4,5],"first":3}',
      'silly-seesaw': '{"v":1,"load":9,"look":3,"on":[true,true,false,true],"first":2}',
    }
    const all = new THREE.Scene()
    const own = (spare ??= buildTown(makeRender()))
    all.add(own.root)
    const bare = count(all)
    const nothing = () => undefined
    const { list } = setOut({
      scene: all,
      render: makeRender(),
      town: own,
      calm: false,
      play: nothing,
      list: built,
      state: (id) => full[id] ?? null,
      keep: nothing,
      setAside: nothing,
      person: nothing,
      player: nothing,
    })
    expect(list).toHaveLength(built.length)
    const now = count(all)
    const added = now.triangles - bare.triangles
    expect(added).toBeGreaterThan(before.triangles / 20) // they are all there
    expect(added).toBeLessThan(before.triangles / 10)
    expect(now.calls - bare.calls).toBeLessThan(before.calls / 6)
  })

  it('HG-101: a stone rings when AST-3R comes onto it, and not while it stands there', () => {
    const rung = []
    const other = buildTown(makeRender())
    const { step, tapped } = setOut({
      scene: new THREE.Scene(),
      render: makeRender(),
      town: other,
      calm: true,
      play: (sound, note) => rung.push([sound, note]),
      list: built.filter((g) => g.id === 'ringing-stones'),
      state: () => null,
      keep: () => undefined,
    })
    const at = (x, z) => step(0, 0.02, { x, z })
    at(0.2, -1.4) // starting on one rings nothing
    at(0.25, -1.4)
    expect(rung).toEqual([])
    at(-0.2, -1.4) // across north, onto the last stone
    at(-0.25, -1.4)
    expect(rung).toEqual([['stone', 6]])
    at(-0.25, -3.4) // off the floor, and back on
    at(-0.2, -1.4)
    expect(rung).toHaveLength(2)
    expect(tapped(0.2, -1.4)).toBe(true)
    expect(rung.at(-1)).toEqual(['stone', 0])
    expect(tapped(0, 1)).toBe(false) // the fountain
    expect(tapped(6, 1)).toBe(false)
  })
})

describe('the tiny touches', () => {
  const me = { x: 60, z: 60 }
  /** A town with only these, and everything they did. */
  function some(ids, { calm = false, kept = {} } = {}) {
    const render = makeRender()
    const did = []
    const aside = {}
    const it = setOut({
      scene: new THREE.Scene(),
      render,
      town: buildTown(render),
      calm,
      play: (sound, step) => did.push(step === undefined ? sound : `${sound} ${String(step)}`),
      list: built.filter((g) => ids.includes(g.id)),
      state: (id) => kept[id] ?? null,
      keep: (id, text) => {
        kept[id] = text
      },
      setAside: (id, text) => {
        aside[id] = text
      },
      person: (id, mood) => did.push(`${id}: ${mood}`),
      player: (mood) => did.push(`me: ${mood}`),
    })
    return {
      did,
      kept,
      aside,
      games: it,
      live: (id) => it.get(id).live,
      run(seconds, who = me) {
        for (let t = 0; t < seconds; t += 0.02) it.step(t, 0.02, who)
      },
    }
  }

  it('TG-14, TG-30: each goes off at once, says so, and has settled what is kept', () => {
    const touches = games.list.filter((g) => g.kind === 'touch' && g.id !== 'ringing-stones')
    expect(touches).toHaveLength(5)
    const { live, kept, did } = some(touches.map((g) => g.id))
    for (const { id } of touches) {
      did.length = 0
      expect(live(id).touch(me).length, id).toBeGreaterThan(20)
      expect(did.length, id).toBeGreaterThan(1)
    }
    expect(kept['counting-flowers']).toBe('1')
    expect(kept['cart-1729']).toBe('1')
    expect(kept['one-sided-belt']).toBe('1')
    expect(kept['duck-shuffle']).toMatch(/^[1-5]:0[1-5]$/)
    expect(kept['orange-pyramid']).toBe('1')
  })

  it('TG-30: each keeps that it has been found, and nothing before that', () => {
    const { games: it, live, kept } = some(games.list.map((g) => g.id))
    const touches = it.list.filter((g) => g.kind === 'touch')
    expect(touches).toHaveLength(6)
    for (const { id, at } of touches) {
      expect(kept[id], id).toBeFalsy()
      if (id === 'ringing-stones') it.tapped(at.x + 2.4, at.z)
      else live(id).touch(me)
      expect(kept[id], id).toBeTruthy()
    }
  })

  it('TG-23, TG-30: each is shown as it was left', () => {
    const kept = {
      'counting-flowers': '4',
      'cart-1729': '1',
      'one-sided-belt': '1',
      'duck-shuffle': '5:012345',
    }
    const { live } = some(Object.keys(kept), { kept })
    expect(live('counting-flowers').touch(me)).toMatch(/aster/i)
    expect(live('cart-1729').touch(me)).toMatch(/12 along each edge/)
    expect(live('one-sided-belt').touch(me)).toMatch(/back where it began/)
    expect(live('duck-shuffle').touch(me)).not.toMatch(/hat/) // it is on already
  })

  it('TG-23: the frog, the bottles and the peas stand as they were left', () => {
    const at = partsOf
    const hidden = (nodes) => nodes.filter((n) => !n.visible).length
    const full = (nodes) => nodes.map((n) => n.scale.y).filter((s) => s !== 1)
    expect(hidden(at('penny-frog', null))).toBe(21)
    expect(hidden(at('penny-frog', '73$'))).toBe(21 - 3 - 7 - 1)
    const levels = full(at('bottle-band', '81111111'))
    expect(levels).toHaveLength(8)
    expect(levels[0] / levels[1]).toBeCloseTo(8)
    expect(hidden(at('pea-drop', null))).toBe(9)
    const jars = at('pea-drop', '{"v":1,"jars":[0,0,18,0,35,0,0,0,0],"line":null}')
    expect(hidden(jars)).toBe(7)
    expect(full(jars.filter((n) => n.visible)).map((s) => Math.round(s * 36))).toEqual([18, 35])
  })

  it('TG-23: the quilt, the pots and the seesaw stand as they were left', () => {
    const shown = (nodes) => nodes.filter((n) => n.visible).length
    // the slanted scrap has two faces, one at a time
    // and one pattern of the six is in chalk
    expect(partsOf('quilt-animals', null).filter((n) => !n.visible)).toHaveLength(1 + 5)
    const [flat, over] = ['0', '1'].map((flip) =>
      partsOf(
        'quilt-animals',
        `{"v":1,"pattern":0,"lies":[[2,2,0,0],[5,5,0,0],[7,7,0,0],[9,9,0,0],[3,9,0,0],[9,3,0,0],[6,2,3,${flip}]],"buttons":[[4,4],[5,4]]}`,
      ).map((n) => n.visible),
    )
    expect(flat).not.toEqual(over)

    const empty = shown(partsOf('thirsty-pots', null))
    const later =
      '{"v":1,"jugs":[4,7],"line":6,"water":[2,7],"pot":3,"plant":2,"shelf":[0,1,3],"first":3}'
    expect(shown(partsOf('thirsty-pots', later)) - empty).toBe(2 + 1 + 3) // water in both jugs and the pot, three in bloom

    const tip = (text) => partsOf('silly-seesaw', text)[1].rotation.z
    const on = (goat) => `{"v":1,"load":5,"look":1,"on":[false,false,false,${goat}],"first":2}`
    expect(tip(null)).toBeGreaterThan(0) // the load's end is down
    expect(tip(on(false))).toBeGreaterThan(tip(null)) // further, for a heavier one
    expect(tip(on(true))).toBeLessThan(0)
  })

  it('TG-23, HG-1605: the picture in the tiled wall is painted from the tiles as they were left', () => {
    const painted = (text) => {
      const at = []
      const pen = new Proxy(
        {},
        {
          get: (_, key) => (key === 'rect' ? (x, y) => at.push([x, y]) : noPen[key]),
          set: () => true,
        },
      )
      const spy = vi.spyOn(HTMLCanvasElement.prototype, 'getContext')
      spy.mockReturnValue(pen)
      partsOf('sliding-picture', text)
      spy.mockReturnValue(noPen)
      return at.map(([x, y]) => `${Math.round(x)} ${Math.round(y)}`)
    }
    const tiles = (all, mended) => JSON.stringify({ v: 1, tiles: all, mended })
    const middle = painted(tiles([0, 1, 2, 3, 8, 5, 6, 4, 7], 1))
    expect(middle).toHaveLength(8) // no tile in the gap, which is in the middle
    expect(middle).not.toContain('136 136')
    const whole = painted(tiles([0, 1, 2, 3, 4, 5, 6, 7, 8], 1))
    expect(whole).toHaveLength(9)
    expect(whole).toContain('136 136')
  })

  it('HG-202, HG-203: ducks under water only blow bubbles, and the hat comes with the sixth order', () => {
    const { live, did, run, kept } = some(['duck-shuffle'])
    const duck = live('duck-shuffle')
    for (let k = 0; k < 5; k++) {
      duck.touch(me)
      const [order, sounds] = [kept['duck-shuffle'], did.length]
      expect(duck.touch(me)).toMatch(/bubbles/i)
      expect(kept['duck-shuffle']).toBe(order)
      expect(did.slice(sounds)).toEqual(['pop'])
      expect(did.includes('star')).toBe(false)
      run(3)
    }
    expect(did.filter((d) => d === 'star')).toHaveLength(1)
    // they come up in the order they now swim in
    const quacks = did.filter((d) => d.startsWith('quack')).slice(-3)
    expect(new Set(quacks).size).toBe(3)
  })

  it('HG-203, TG-50: the hat comes under reduce motion too, with all that goes with it', () => {
    const { live, did, run } = some(['duck-shuffle'], { calm: true })
    let said = ''
    for (let k = 0; k < 5; k++) {
      did.length = 0
      said = live('duck-shuffle').touch(me)
      run(3)
      expect(did.filter((d) => d.startsWith('quack'))).toHaveLength(3)
    }
    expect(said).toMatch(/sailor hat/)
    expect(did).toContain('star')
    expect(did.filter((d) => d === 'me: glad')).toHaveLength(2)
  })

  it('HG-201: the ducks stay on the water, apart from each other', () => {
    const { live, run } = some(['duck-shuffle'])
    for (let k = 0; k < 40; k++) {
      run(0.7)
      const all = live('duck-shuffle').boxes()
      for (const { x, z, w } of all) {
        expect(x - w).toBeGreaterThan(bankL(z) + 0.3)
        expect(x + w).toBeLessThan(bankL(z) + 4.3)
      }
      all.forEach((a, i) => {
        for (const b of all.slice(i + 1))
          expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeGreaterThan(0.6)
      })
    }
  })

  it('HG-302: all 14 oranges find room, out of the lane, clear of everything and of AST-3R', () => {
    const { live, run, did } = some(['orange-pyramid'])
    const near = { x: PROPS['orange-pyramid'].at.x + 1.1, z: PROPS['orange-pyramid'].at.z }
    for (let k = 0; k < 12; k++) {
      expect(live('orange-pyramid').boxes()).toHaveLength(1)
      live('orange-pyramid').touch(near)
      run(2.2)
      const lying = live('orange-pyramid').boxes()
      expect(lying).toHaveLength(14)
      for (const { x, z, y } of lying) {
        expect(y).toBeCloseTo(height(near.x, near.z), 1)
        expect(town.onRoad(x, z, R)).toBe(false)
        expect(Math.hypot(x - near.x, z - near.z)).toBeGreaterThan(0.9)
        for (const s of town.solids) expect(gap(s, x, z)).toBeGreaterThan(R - 0.02)
      }
      run(4)
    }
    expect(did.filter((d) => d === 'produce: sigh')).toHaveLength(12)
  })

  it('HG-302: a tap at any moment while they are loose makes one of them hop', () => {
    let seed = 0
    const random = vi
      .spyOn(Math, 'random')
      .mockImplementation(() => (seed = (seed * 16807) % 2147483647) / 2147483647)
    for (const calm of [false, true]) {
      const { live, run, did } = some(['orange-pyramid'], { calm })
      const oranges = live('orange-pyramid')
      for (const when of calm ? [0.1, 0.6, 1] : [0.3, 0.8, 1.5, 2.4, 3, 3.6]) {
        // the same tumble twice, with a tap and without
        const [tapped, left] = [true, false].map((tap) => {
          seed = 17
          oranges.touch(me)
          run(when)
          if (tap) {
            did.length = 0
            expect(oranges.touch(me)).toMatch(/hops/)
            expect(did).toEqual(['hop'])
          }
          run(0.2)
          const high = oranges.boxes().map((b) => b.y)
          run(5.5)
          return high
        })
        const higher = tapped.filter((y, i) => y > left[i] + 0.15)
        expect(higher, `after ${String(when)} s, calm ${String(calm)}`).toHaveLength(1)
      }
    }
    random.mockRestore()
  })

  it('HG-302: loose oranges roll out of AST-3R’s way', () => {
    const { live, run } = some(['orange-pyramid'])
    const { at } = PROPS['orange-pyramid'],
      ground = height(at.x, at.z)
    for (let k = 0; k < 6; k++) {
      live('orange-pyramid').touch(me)
      run(1.9)
      const [first] = live('orange-pyramid').boxes()
      run(0.6, first) // straight at one of them
      for (const { x, y, z } of live('orange-pyramid').boxes()) {
        const out = Math.max(Math.abs(x - at.x), Math.abs(z - at.z))
        if (y > ground + 0.05) continue // it had no room, and is on its way back to the stack
        expect(out).toBeGreaterThan(0.52 + R - 0.01)
        expect(Math.hypot(x - first.x, z - first.z)).toBeGreaterThan(0.6)
        expect(town.onRoad(x, z, R)).toBe(false)
      }
      run(5)
    }
  })

  it('TG-31: what can’t be read is set aside, and the game starts fresh', () => {
    const kept = {
      'counting-flowers': '9',
      'cart-1729': 'x',
      'one-sided-belt': '',
      'duck-shuffle': '1:0',
      'orange-pyramid': 'x',
      'ringing-stones': '0',
    }
    const { aside, live } = some(Object.keys(kept), { kept: { ...kept } })
    expect(aside).toEqual(kept)
    expect(live('counting-flowers').touch(me)).toMatch(/iris/)
  })

  it('TG-10: nothing stirs in the middle of what it is doing', () => {
    const { live, did, run } = some(['duck-shuffle'])
    live('duck-shuffle').touch(me)
    run(0.6)
    did.length = 0
    live('duck-shuffle').stir()
    expect(did).toEqual([])
  })

  it('TG-26: a tap while the cart or the ladybug is at it hurries it, and does nothing else', () => {
    const { live, kept, run } = some(['cart-1729', 'one-sided-belt'])
    for (const id of ['cart-1729', 'one-sided-belt']) {
      live(id).touch(me)
      run(0.2)
      expect(live(id).touch(me)).toBe('')
      expect(kept[id]).toBe('1')
      expect(live(id).touch(me)).not.toBe('')
      expect(kept[id]).toBe(id === 'cart-1729' ? '0' : '2')
    }
  })

  it('HG-502, HG-504: five taps in a hurry open five flowers, a note higher each, and the next is a sneeze', () => {
    const { live, did, kept } = some(['counting-flowers'])
    for (let k = 0; k < 5; k++) live('counting-flowers').touch(me)
    expect(did.filter((d) => d.startsWith('bloom'))).toEqual(
      [0, 1, 2, 3, 4].map((n) => `bloom ${n}`),
    )
    expect(did).toContain('me: curious')
    expect(live('counting-flowers').touch(me)).toMatch(/sneezes/)
    expect(kept['counting-flowers']).toBe('0')
  })

  it('TG-50: under reduce motion each is at its end at once, and nothing stirs', () => {
    const ids = ['cart-1729', 'one-sided-belt', 'counting-flowers']
    const { live, did, run } = some(ids, { calm: true })
    for (const id of ids) live(id).touch(me)
    expect(live('cart-1729').touch(me)).toMatch(/12 along/) // not a hurry: it was over
    expect(live('one-sided-belt').touch(me)).toMatch(/one more lap/)
    expect(did).toContain('star') // the line met itself
    did.length = 0
    run(30)
    expect(did).toEqual([])
  })
})
