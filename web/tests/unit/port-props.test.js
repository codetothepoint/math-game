// specs/town-games.md TG-11 to TG-16, TG-26, TG-30, TG-31 and TG-50 in Port Myriad, and specs/games/w04-port-ledger.md: its games as
// they stand there, and its tiny touches at work.
import * as THREE from 'three'
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { WORLDS } from '../../src/data/worlds.ts'
import { makeRender } from '../../src/drawing/kit.js'
import { PITCH } from '../../src/places/hearthbake/figures.js'
import { buildCountry } from '../../src/places/port-ledger/country.js'
import { LOOKOUTS, PLATFORM, QUAYSIDE } from '../../src/places/port-ledger/days.js'
import { PROPS, setOut } from '../../src/places/port-ledger/games/index.js'
import { WATER } from '../../src/places/port-ledger/harbor.js'
import { YAW, bank } from '../../src/places/port-ledger/land.js'
import { buildTown } from '../../src/places/port-ledger/town.js'
import { makeFloors, SIZE } from '../../src/places/town/floors.js'
import { gap } from '../../src/places/town/parts.js'
import { BUILT_GAMES, gamesOf } from '../../src/town-games/registry.ts'

const WHEELS = SIZE.wheels.room
const built = gamesOf(BUILT_GAMES, WORLDS, 4, 'port-ledger')
const nothing = () => undefined
// the lettering is painted on canvases, which this browser stand-in doesn't have
const noPen = new Proxy(
  {},
  {
    get: (_, key) => (key === 'measureText' ? () => ({ width: 1 }) : nothing),
    set: () => true,
  },
)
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
const env = { play: nothing, state: () => null, keep: nothing, setAside: nothing, person: nothing }

let town, scene, before, alone, games, open
beforeAll(() => {
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(noPen)
  const render = makeRender()
  town = buildTown(render)
  alone = [...town.solids]
  scene = new THREE.Scene()
  scene.add(town.root, buildCountry(render, town).root)
  before = count(scene)
  open = makeFloors(town)
  games = setOut({ ...env, scene, render, town, calm: false, list: built, player: nothing })
})

describe('Port Myriad’s games in the town', () => {
  it('TG-61: every one has a place, and there is no place without one', () => {
    expect(built).toHaveLength(7)
    expect(Object.keys(PROPS).sort()).toEqual(built.map((b) => b.id).sort())
  })

  it('TG-11, TG-12: each has a spot beside it with room for wheels, clear of every stall', () => {
    for (const { id, stand, at, kind } of games.list) {
      expect(!!stand, id).toBe(kind !== 'touch')
      if (!stand) continue
      for (const solid of town.solids) expect(gap(solid, ...stand), id).toBeGreaterThan(WHEELS)
      expect(town.blocked(...stand, WHEELS), id).toBe(false)
      expect(Math.hypot(stand[0] - at.x, stand[1] - at.z), id).toBeLessThan(2.2)
      for (const s of Object.values(town.stalls))
        expect(Math.hypot(s.stand[0] - stand[0], s.stand[1] - stand[1]), id).toBeGreaterThan(1.2)
    }
    const { beside } = PROPS['napiers-rooster']
    for (const solid of town.solids) expect(gap(solid, ...beside)).toBeGreaterThan(WHEELS)
    expect(town.blocked(...beside, WHEELS)).toBe(false)
  })

  it('TG-12: none stands in anything else, and all of them are on the dock', () => {
    for (const { id } of games.list)
      for (const s of PROPS[id].solids ?? [])
        for (let i = 0; i < 40; i++) {
          const t = (i / 40) * 2 * Math.PI
          const [u, v] = s.r
            ? [Math.cos(t) * s.r, Math.sin(t) * s.r]
            : [
                Math.max(-s.w, Math.min(s.w, Math.cos(t) * s.w * 1.5)),
                Math.max(-s.d, Math.min(s.d, Math.sin(t) * s.d * 1.5)),
              ]
          for (const o of alone) expect(gap(o, s.x + u, s.z + v), id).toBeGreaterThan(0)
          expect(town.blocked(s.x + u, s.z + v, 0), id).toBe(false)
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
    const free = (g, p, what) => expect(now.G[g][now.cell(...p)], what).toBe(0)
    for (const { id, stand } of games.list) if (stand) free('w', stand, id)
    for (const s of Object.values(town.stalls)) free('w', s.stand, s.name)
    for (const p of [...town.spots, ...LOOKOUTS]) free('b', p, String(p))
    for (const p of [QUAYSIDE, PLATFORM]) free('p', p, String(p))
  })

  it('TG-10: AST-3R can get near enough to each for it to stir', () => {
    const { G, spot } = makeFloors(town)
    const free = [...G.w.keys()].filter((c) => !G.w[c]).map((c) => spot(c))
    for (const { id, at, near } of games.list)
      expect(Math.min(...free.map(([x, z]) => Math.hypot(x - at.x, z - at.z))), id).toBeLessThan(
        near - 1,
      )
  })

  it('TG-13, TG-17: each is in plain sight from the usual view, a little to either side, and at least half of the way round', () => {
    const [ray, up] = [new THREE.Raycaster(), new THREE.Vector3()]
    ray.far = 60
    town.root.updateMatrixWorld(true)
    const solid = []
    town.root.traverse((o) => {
      if (o.kit && o.body) solid.push(o.body)
    })
    const mats = new Set(solid.map((o) => o.material))
    for (const m of mats) m.side = THREE.DoubleSide
    for (const { id, at, box, live } of games.list) {
      const low = live.boxes ? Math.min(...live.boxes().map((b) => b.y)) : at.y
      const points = [
        [0, 0],
        [0.45, 0],
        [-0.45, 0],
        [0, 0.45],
        [0, -0.45],
      ].map(([dx, dz]) => [at.x + dx, low + (box?.h ?? 0.3) + 0.05, at.z + dz])
      const clear = (turn) => {
        const a = YAW + turn
        ray.ray.direction.set(
          Math.sin(a) * Math.cos(PITCH),
          Math.sin(PITCH),
          Math.cos(a) * Math.cos(PITCH),
        )
        const hidden = points.filter((p) => {
          ray.ray.origin.copy(up.set(...p))
          return solid.some(
            (o) => (
              o.geometry.boundingSphere ?? o.geometry.computeBoundingSphere(),
              ray.intersectObject(o, false).length
            ),
          )
        })
        return hidden.length <= 1
      }
      for (const turn of [0, -0.5, 0.5])
        expect(clear(turn), `${id}, from the usual view turned by ${turn}`).toBe(true)
      const seen = [0, 1, 2, 3, 4, 5, 6, 7].filter((e) => clear((e * Math.PI) / 4))
      expect(seen.length, `${id}, of eight ways round`).toBeGreaterThanOrEqual(4)
    }
  })

  it('TG-16: adds at most a tenth more triangles and a sixth more draw calls', () => {
    const now = count(scene)
    const added = now.triangles - before.triangles
    expect(added).toBeGreaterThan(before.triangles / 40)
    expect(added).toBeLessThan(before.triangles / 10)
    expect(now.calls - before.calls).toBeLessThan(before.calls / 6)
  })

  it('PG-401, PG-501: the octopus and the buoys are in the water, and the crates and gulls are not', () => {
    for (const id of ['crate-octopus', 'ringing-buoys'])
      for (const { x, z, w, y } of games.get(id).live.boxes())
        if (y < 0) expect(x + w, id).toBeLessThan(bank(z) - 0.1)
    const { x, r } = PROPS['fussy-gulls'].solids[0]
    expect(x - r).toBeGreaterThan(0.3)
  })
})

describe('Port Myriad’s tiny touches', () => {
  const me = { x: 60, z: 60 }
  let spare
  /** These alone in the town, and everything they did. */
  function some(ids, { calm = false, kept = {} } = {}) {
    const did = []
    const aside = {}
    const own = (spare ??= buildTown(makeRender()))
    const R = makeRender()
    /** Where the copies of each part are now, null where one is hidden: a list for each part, in the order they were made. */
    const drawn = []
    /** The parts there is one of, in the order they were made. */
    const nodes = []
    const parts = () => {
      const all = R.parts()
      return {
        ...all,
        add(kit) {
          const node = all.add(kit)
          nodes.push(node)
          return node
        },
        many(kits) {
          const list = kits.map(() => null)
          drawn.push(list)
          const { put } = all.many(kits)
          return {
            put(i, m) {
              list[i] = m && new THREE.Vector3().setFromMatrixPosition(m)
              put(i, m)
            },
          }
        },
      }
    }
    const it = setOut({
      scene: new THREE.Scene(),
      render: { ...R, parts },
      town: { ...own, solids: [], root: new THREE.Group() },
      calm,
      play: (sound, step) => did.push(step === undefined ? sound : `${sound} ${step}`),
      list: built.filter((g) => ids.includes(g.id)),
      state: (id) => kept[id] ?? null,
      keep: (id, text) => {
        kept[id] = text
      },
      setAside: (id, text) => {
        aside[id] = text
      },
      person: nothing,
      player: (mood) => did.push(`me: ${mood}`),
      soot: (secs) => did.push(`soot ${secs}`),
    })
    return {
      ...{ did, kept, aside, drawn, nodes, games: it },
      live: (id) => it.get(id).live,
      run(seconds) {
        for (let t = 0; t < seconds; t += 0.02) it.step(t, 0.02, me)
      },
    }
  }
  const TOUCHES = ['crate-octopus', 'ringing-buoys', 'napiers-rooster', 'fussy-gulls']

  it('TG-14, TG-30: each goes off at once, says so, and keeps that it has been found', () => {
    const { live, kept, did } = some(TOUCHES)
    for (const id of TOUCHES) {
      expect(kept[id], id).toBeFalsy()
      did.length = 0
      expect(live(id).touch(me).length, id).toBeGreaterThan(20)
      expect(did.length, id).toBeGreaterThan(1)
      expect(kept[id], id).toBeTruthy()
    }
  })

  it('TG-31: what can’t be read is set aside, and the game starts fresh', () => {
    const kept = {
      'crate-octopus': '9',
      'ringing-buoys': 'x',
      'napiers-rooster': '',
      'fussy-gulls': '4',
      'dock-ropes': 'x',
      'cat-leftovers': '1:1:1',
      'free-cat': 'no',
    }
    const { aside, live } = some(TOUCHES, { kept: { ...kept } })
    expect(aside).toEqual(Object.fromEntries(TOUCHES.map((id) => [id, kept[id]])))
    expect(live('crate-octopus').touch(me)).toMatch(/7 are left/)
    // a puzzle reads its own when it opens, and until then stands as it does for a new player
    expect(() => some(['dock-ropes', 'cat-leftovers', 'free-cat'], { kept })).not.toThrow()
  })

  it('PG-402 to PG-404: eight taps in a hurry bring the octopus up, and the ninth puts every crate back', () => {
    for (const calm of [false, true]) {
      const { live, did, kept, run } = some(['crate-octopus'], { calm })
      const it = live('crate-octopus')
      for (let k = 1; k <= 8; k++) {
        const said = it.touch(me)
        expect(kept['crate-octopus']).toBe(String(k))
        expect(said).toMatch(k < 8 ? new RegExp(`${8 - k} (is|are) left`) : /juggles all eight/)
        run(0.1)
      }
      run(3)
      const water = () => it.boxes().find((b) => b.y < WATER + 0.1)
      expect(water().h).toBeGreaterThan(2) // it is up, and as tall to a finger as it looks
      did.length = 0
      it.stir()
      expect(did).toEqual([]) // TG-10: not in the middle of something
      expect(it.touch(me)).toMatch(/back where it was/)
      expect(kept['crate-octopus']).toBe('0')
      run(3)
      expect(water().h).toBeLessThan(1)
      if (!calm) expect(did.filter((d) => d === 'thump')).toHaveLength(8)
      expect(it.touch(me)).toMatch(/7 are left/)
    }
  })

  it('PG-402, PG-403, Proof 4: at any pace, eight crates are there to be seen or under the water, and none jumps', () => {
    for (const gap of [0.06, 0.2, 0.5, 1, 2.5]) {
      const { live, run, drawn, kept } = some(['crate-octopus'])
      const it = live('crate-octopus')
      const crates = drawn.find((l) => l.length === 8)
      run(0.02)
      let [before, most] = [crates.map((c) => c?.clone()), 0]
      const watch = (seconds) => {
        for (let t = 0; t < seconds; t += 0.02) {
          run(0.02)
          crates.forEach((c, i) => {
            if (c && before[i] && c.y > WATER + 0.3) most = Math.max(most, c.distanceTo(before[i]))
            before[i] = c?.clone()
          })
        }
      }
      for (let k = 0; k < 8; k++) {
        it.touch(me)
        watch(gap)
      }
      // more taps before it has shown itself only hurry it
      if (gap < 2) {
        expect([1, 2, 3].map(() => it.touch(me)).join('')).toBe('')
        run(0.02)
        expect(crates.filter(Boolean)).toHaveLength(8) // it is up at once
        before = crates.map((c) => c?.clone())
      }
      expect(kept['crate-octopus']).toBe('8')
      watch(3)
      expect(crates.filter(Boolean)).toHaveLength(8) // all in the air
      expect(it.touch(me)).toMatch(/back where it was/)
      watch(4)
      expect(most, String(gap)).toBeLessThan(0.6)
    }
  })

  it('PG-404, Proof 4: from any count, nine taps come back to it', () => {
    for (let has = 0; has <= 8; has++) {
      const { live, run, kept, drawn } = some(['crate-octopus'], {
        kept: { 'crate-octopus': String(has) },
      })
      const crates = drawn.find((l) => l.length === 8)
      run(0.1)
      expect(crates.filter(Boolean)).toHaveLength(has === 8 ? 8 : 8 - has)
      for (let k = 0; k < 9; k++) {
        live('crate-octopus').touch(me)
        run(3)
      }
      expect(kept['crate-octopus']).toBe(String(has))
      expect(crates.filter(Boolean)).toHaveLength(has === 8 ? 8 : 8 - has)
    }
  })

  it('PG-502, PG-503: the bells ring on their own beats, the whale comes when both do, and a tap meanwhile only rocks them', () => {
    for (const calm of [false, true]) {
      const { live, did, run } = some(['ringing-buoys'], { calm })
      const it = live('ringing-buoys')
      it.touch(me)
      run(2)
      did.length = 0
      expect(it.touch(me)).toMatch(/carry on/)
      expect(did).toEqual(['drip'])
      run(3.6)
      did.length = 0
      run(6)
      expect(did).not.toContain('buoy 0') // they have done ringing
      const again = some(['ringing-buoys'], { calm })
      again.live('ringing-buoys').touch(me)
      again.run(6)
      const rang = again.did.filter((d) => d.startsWith('buoy'))
      expect(rang.filter((d) => d === 'buoy 0')).toHaveLength(4)
      expect(rang.filter((d) => d === 'buoy 1')).toHaveLength(3)
      expect(rang.slice(-2)).toEqual(['buoy 0', 'buoy 1'])
      expect(again.did.filter((d) => d === 'whale')).toHaveLength(1)
      expect(again.did.indexOf('whale')).toBeGreaterThan(again.did.lastIndexOf('buoy 1'))
      again.run(8)
      expect(again.live('ringing-buoys').touch(me)).toMatch(/begin/) // and then all of it again
    }
  })

  it('PG-502: a buoy leans on its own beats, and sends a ring over the water', () => {
    const { live, run, nodes, drawn } = some(['ringing-buoys'])
    const buoys = nodes.filter((n) => n.bell)
    const rings = drawn.at(-1)
    expect(buoys).toHaveLength(2)
    live('ringing-buoys').touch(me)
    run(0.02)
    const most = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map(() => {
      const lean = [0, 0]
      const wet = [false, false]
      for (let t = 0; t < 0.42; t += 0.02) {
        run(0.02)
        buoys.forEach((b, i) => {
          lean[i] = Math.max(lean[i], Math.abs(b.rotation.x))
          wet[i] ||= rings.some(
            (r) => r && Math.hypot(r.x - b.position.x, r.z - b.position.z) < 0.1,
          )
        })
      }
      return { lean, wet }
    })
    // the knock that set them going has died away by the ninth beat; each window opens just after the beat before it
    for (const [i, beats] of [
      [0, [9]],
      [1, [8]],
    ])
      for (const beat of beats) {
        expect(most[beat].lean[i], `${i} on ${beat}`).toBeGreaterThan(0.1)
        expect(most[beat].wet[i]).toBe(true)
        expect(most[beat - 1].lean[i], `${i} before ${beat}`).toBeLessThan(0.1)
      }
  })

  it('PG-601, PG-602: whoever pets the rooster has soot all over', () => {
    const { live, did, run } = some(['napiers-rooster'])
    expect(live('napiers-rooster').touch(me)).toMatch(/soot/)
    expect(did).toContain('crow')
    expect(did).toContain('soot 24')
    // again while it crows only ends that (TG-26)
    did.length = 0
    run(0.3)
    expect(live('napiers-rooster').touch(me)).toBe('')
    expect(did).toEqual([])
    expect(live('napiers-rooster').touch(me)).toMatch(/soot/)
  })

  it('PG-702: each clap is another way to stand in rows, with one left over', () => {
    const { live, kept, run } = some(['fussy-gulls'])
    const said = [1, 2, 3, 4, 5].map(() => {
      const heard = live('fussy-gulls').touch(me)
      run(2)
      return heard
    })
    expect(said.map((s) => /(\d) rows of (\d)/.exec(s).slice(1).join())).toEqual([
      '3,4',
      '2,6',
      '4,3',
      '6,2',
      '3,4',
    ])
    expect(kept['fussy-gulls']).toBe('0')
  })

  it('TG-26: a tap while the gulls fly brings them down at once, and is no clap', () => {
    const { live, run, kept, did } = some(['fussy-gulls'])
    live('fussy-gulls').touch(me)
    run(0.4)
    did.length = 0
    expect(live('fussy-gulls').touch(me)).toBe('')
    expect([did, kept['fussy-gulls']]).toEqual([[], '0'])
    run(0.02)
    expect(live('fussy-gulls').touch(me)).toMatch(/2 rows of 6/)
  })

  it('PG-703: a different gull is left over each time, on the bollard', () => {
    const { live, run, drawn } = some(['fussy-gulls'])
    const [standing] = drawn
    const who = [1, 2, 3, 4].map(() => {
      live('fussy-gulls').touch(me)
      run(2)
      expect(standing.filter(Boolean)).toHaveLength(13)
      const up = standing.flatMap((p, i) => (p.y > 0.4 ? [i] : []))
      expect(up).toHaveLength(1)
      return up[0]
    })
    expect(new Set(who).size).toBe(4)
  })

  it('TG-10, TG-50: now and then each stirs by itself, and under reduce motion none does', () => {
    for (const id of TOUCHES) {
      const { live, did } = some([id])
      live(id).stir()
      expect(did.length, id).toBeGreaterThan(0)
    }
    const { did, run, games: all } = some(TOUCHES, { calm: true })
    for (const { at } of all.list) for (let t = 0; t < 20; t += 0.1) all.step(t, 0.1, at)
    run(1)
    expect(did).toEqual([])
  })
})
