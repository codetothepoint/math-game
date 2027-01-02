// specs/town-games.md TG-10 to TG-17, TG-26, TG-30, TG-31 and TG-50 in Halflife Hollow, and specs/games/w09-growth.md: its games as
// they stand there, and its tiny touches at work.
import { pad } from '../../src/places/growth/games/almost-frog.js'
import { clamp } from '../../src/places/town/copies.js'
import * as THREE from 'three'
import { describe, expect, it } from 'vitest'
import { buildCountry } from '../../src/places/growth/country.js'
import { GROWING, LAB, SAMPLES } from '../../src/places/growth/days.js'
import { CABINET } from '../../src/places/growth/culture.js'
import { POND } from '../../src/places/growth/garden.js'
import { PROPS, setOut } from '../../src/places/growth/games/index.js'
import { CM } from '../../src/places/growth/games/ring-the-bell.js'
import { STALLS, beside, height } from '../../src/places/growth/land.js'
import { buildTown } from '../../src/places/growth/town.js'
import { PITCH } from '../../src/places/hearthbake/figures.js'
import { byThemselves, theyStand } from '../town-games-stand.js'

const HOLLOW = { world: 9, id: 'growth', buildTown, setOut }
theyStand(
  'Halflife Hollow',
  {
    ...{ ...HOLLOW, buildCountry, props: PROPS, many: 9, yaw: 0 },
    stops: [LAB, ...SAMPLES, ...GROWING],
  },
  (at) => {
    it('TG-05, TG-17: the dish is at the Culture Room’s, the bell at the Timber Lab’s, the paper at Fine Print’s', () => {
      const { games } = at()
      for (const [id, stall, far] of [
        ['amoeba-dish', 'culture', 5],
        ['ring-the-bell', 'timber', 5],
        ['folding-paper', 'print', 5],
      ]) {
        const { x, z } = games.get(id).at
        const away = (s) => Math.hypot(x - STALLS[s].f.x, z - STALLS[s].f.z)
        expect(away(stall), id).toBeLessThan(far)
        const nearest = Object.keys(STALLS).sort((a, b) => away(a) - away(b))[0]
        expect(nearest, id).toBe(stall)
      }
    })

    it('TG-17, GG-108: the dish in its cabinet is in sight from in front, and a little to either side', () => {
      const { games, town } = at()
      const ray = new THREE.Raycaster()
      ray.far = 60
      town.root.updateMatrixWorld(true)
      const solid = []
      town.root.traverse((o) => {
        if (o.kit && o.body) solid.push(o.body)
      })
      for (const o of solid) o.material.side = THREE.DoubleSide
      const [x, z] = STALLS.culture.f.w(CABINET.x, CABINET.dish.z)
      for (const turn of [0, -0.4, 0.4]) {
        ray.ray.origin.set(x, games.get('amoeba-dish').at.y + CABINET.shelf + 0.2, z)
        ray.ray.direction.set(
          Math.sin(turn) * Math.cos(PITCH),
          Math.sin(PITCH),
          Math.cos(turn) * Math.cos(PITCH),
        )
        expect(
          ray.intersectObjects(solid, false).map((h) => h.distance),
          `from ${turn}`,
        ).toEqual([])
      }
    })

    it('GG-501: the frog’s pad is on the pond, and all the rest of its way is grass', () => {
      const { games } = at()
      const [x, z] = beside(POND.i, POND.dr)
      const frog = games.get('almost-frog')
      // how much of the way from the pond's middle to its edge: all of the pad floats on the water, and none of the rest of its way does
      const [s, c] = [Math.sin(POND.turn), Math.cos(POND.turn)]
      const out = (px, pz) =>
        Math.hypot(((px - x) * c - (pz - z) * s) / POND.a, ((px - x) * s + (pz - z) * c) / POND.b)
      for (let i = 0; i < 24; i++) {
        const a = (i / 24) * 2 * Math.PI
        expect(out(pad.x + Math.cos(a) * pad.r, pad.z + Math.sin(a) * pad.r)).toBeLessThan(1)
      }
      const lane = frog.live.boxes()[0]
      expect(out(2 * lane.x - pad.x, 2 * lane.z - pad.z)).toBeGreaterThan(2)
      expect(Math.abs(height(lane.x, lane.z) - height(x, z))).toBeLessThan(0.4)
    })
  },
)

describe('Halflife Hollow’s tiny touches', () => {
  const me = { x: 60, z: 60 }
  const some = byThemselves(HOLLOW)
  const TOUCHES = [
    'doubling-pond',
    'echo-mouse',
    'almost-frog',
    'folding-paper',
    'glowing-mushrooms',
  ]

  it('TG-14, TG-30: each goes off at once, says so, and keeps that it has been found', () => {
    for (const calm of [false, true]) {
      const { live, kept, did } = some(TOUCHES, { calm })
      for (const id of TOUCHES) {
        expect(kept[id], id).toBeFalsy()
        did.length = 0
        expect(live(id).touch(me).length, id).toBeGreaterThan(20)
        expect(did.length, id).toBeGreaterThan(1)
        expect(kept[id], id).toBeTruthy()
      }
    }
  })

  it('TG-31: what can’t be read is set aside, and the game starts fresh', () => {
    const kept = {
      'doubling-pond': '3',
      'echo-mouse': 'x',
      'almost-frog': 'air',
      'folding-paper': '10',
      'glowing-mushrooms': '0',
      'amoeba-dish': '8:1:',
      'ring-the-bell': '3:20:61',
      'share-water': '9:l',
    }
    const { aside, live } = some(TOUCHES, { kept: { ...kept } })
    expect(aside).toEqual(Object.fromEntries(TOUCHES.map((id) => [id, kept[id]])))
    expect(live('doubling-pond').touch(me)).toMatch(/pond is full/)
    expect(() => some(['amoeba-dish', 'ring-the-bell', 'share-water'], { kept })).not.toThrow()
  })

  it('GG-301 to GG-303: the pond is half covered, then full, then the ducks leave one patch, and it doubles again', () => {
    for (const calm of [false, true]) {
      const { live, run, drawn, nodes, kept } = some(['doubling-pond'], { calm })
      const weed = drawn.find((l) => l.length === 32)
      const green = () => weed.filter(Boolean).length
      run(0.1)
      expect(green()).toBe(16)
      const west = weed.filter(Boolean).every((p) => p.x < beside(POND.i, POND.dr)[0] + 0.05)
      expect(west).toBe(true) // the half of it, with a straight edge
      const pond = live('doubling-pond')
      for (const n of [32, 1, 2, 4, 8, 16, 32]) {
        pond.touch(me)
        expect(kept['doubling-pond']).toBe(String(n))
        if (n === 1 && !calm) {
          run(2)
          expect(nodes.filter((d) => d.visible)).toHaveLength(3)
          expect(green()).toBeLessThan(32)
        }
        run(6)
        expect(green()).toBe(n)
        expect(nodes.filter((d) => d.visible)).toHaveLength(0)
      }
    }
  })

  it('GG-304: taps in a hurry are days all the same', () => {
    const { live, run, drawn, kept } = some(['doubling-pond'])
    for (let k = 0; k < 8; k++) {
      live('doubling-pond').touch(me)
      run(0.06)
    }
    expect(kept['doubling-pond']).toBe('1')
    run(6)
    expect(drawn.find((l) => l.length === 32).filter(Boolean)).toHaveLength(1)
  })

  it('GG-303: no duck swims through the frog’s pad', () => {
    const { live, run, nodes } = some(['doubling-pond'], { kept: { 'doubling-pond': '32' } })
    live('doubling-pond').touch(me)
    let nearest = 9
    for (let t = 0; t < 5; t += 0.02) {
      run(0.02)
      for (const d of nodes)
        if (d.visible && d.position.y - height(...beside(POND.i, POND.dr)) < 0.6)
          nearest = Math.min(nearest, Math.hypot(d.position.x - pad.x, d.position.z - pad.z))
    }
    expect(nearest).toBeGreaterThan(pad.r + 0.2)
    expect(nearest).toBeLessThan(2)
  })

  it('GG-402, GG-403: four echoes, each softer than the one before, and then a mouse', () => {
    for (const calm of [false, true]) {
      const { live, run, did, nodes } = some(['echo-mouse'], { calm })
      const [mouse] = nodes
      run(0.1)
      expect(mouse.visible).toBe(false)
      live('echo-mouse').touch(me)
      let seen = false
      for (let t = 0; t < 8; t += 0.1) {
        run(0.1)
        seen ||= mouse.visible
      }
      const heard = did.filter((d) => /beep|squeak/.test(d))
      expect(heard).toEqual(['beep 0', 'beep 1', 'beep 2', 'beep 3', 'beep 4', 'squeak'])
      expect(seen).toBe(true)
      expect(mouse.visible).toBe(false)
    }
  })

  it('TG-26: a tap while an echo, a frog, a sheet or the mushrooms are at it ends that and is no more', () => {
    for (const [id, kept] of [
      ['echo-mouse', null],
      ['almost-frog', null],
      ['glowing-mushrooms', null],
      ['folding-paper', '9'],
    ]) {
      const one = some([id], { kept: kept ? { [id]: kept } : {} })
      one.live(id).touch(me)
      one.run(0.4)
      const was = one.kept[id]
      one.did.length = 0
      expect(one.live(id).touch(me), id).toBe('')
      one.run(0.1)
      expect([one.did, one.kept[id]], id).toEqual([[], was])
      expect(one.live(id).touch(me).length, id).toBeGreaterThan(20)
    }
  })

  it('GG-502, TG-50: under reduce motion the frog is on one stone after another, and still sighs before it steps over', () => {
    const { live, run, did, nodes } = some(['almost-frog'], { calm: true })
    run(0.02)
    live('almost-frog').touch(me)
    const at = new Set()
    for (let t = 0; t < 7; t += 0.02) {
      run(0.02)
      at.add(nodes[0].position.x.toFixed(4))
    }
    // and home again: it just sits there, the right way round
    const home = nodes[0].rotation
    live('almost-frog').touch(me)
    run(0.1)
    const soon = [home.x, home.y]
    run(2)
    expect(soon).toEqual([home.x, home.y])
    expect(at.size).toBe(8) // where it began, six stones and the pad
    expect(did.filter((d) => d === 'hop')).toHaveLength(6)
    expect(did.indexOf('sigh')).toBeGreaterThan(did.lastIndexOf('hop'))
  })

  it('GG-502, GG-503: each hop is half of what is left; then it sighs, and steps over; then back in one leap', () => {
    const { live, run, did, nodes, kept } = some(['almost-frog'])
    const [frog] = nodes
    run(0.02)
    const start = frog.position.clone()
    live('almost-frog').touch(me)
    expect(kept['almost-frog']).toBe('pad')
    const lands = []
    let [before, high, up, from] = [frog.position.clone(), [], 0, start]
    // where the next hop from here comes down, and what it stands on there
    const goal = { x: pad.x, z: pad.z }
    const all = Math.hypot(goal.x - start.x, goal.z - start.z)
    const end = 1 - (pad.r + pad.nose) / all // the part of the way after which its nose would touch the pad
    const stop = { x: start.x + (goal.x - start.x) * end, z: start.z + (goal.z - start.z) * end }
    const halfway = (p) => ({ x: (p.x + stop.x) / 2, z: (p.z + stop.z) / 2 })
    const floor = (p) => height(p.x, p.z)
    for (let t = 0; t < 7; t += 0.02) {
      run(0.02)
      const p = frog.position
      const u = clamp((before.x - from.x) / (halfway(from).x - from.x))
      up = Math.max(up, before.y - from.y - (floor(halfway(from)) - floor(from)) * u)
      const still = p.distanceTo(before) < 1e-6
      if (
        still &&
        (!lands.length || lands.at(-1).distanceTo(p) > 0.01) &&
        p.distanceTo(start) > 0.1
      ) {
        lands.push(p.clone())
        high.push(up)
        up = 0
        from = p.clone()
      }
      before = p.clone()
    }
    // six landings and the pad
    expect(lands).toHaveLength(7)
    const hops = [start, ...lands.slice(0, 6)]
    const long = hops.slice(1).map((p, i) => Math.hypot(p.x - hops[i].x, p.z - hops[i].z))
    for (let n = 1; n < 6; n++) expect(long[n] / long[n - 1]).toBeCloseTo(0.5, 2)
    expect(long[0]).toBeGreaterThan(1)
    // GG-502: and half as high each time, over what is under it (the first three, which are all over grass)
    for (let n = 1; n < 3; n++) expect(high[n] / high[n - 1]).toBeCloseTo(0.5, 1)
    // GG-503: its nose still hasn't got there, and there is a gap to be seen
    const gap = Math.hypot(hops[6].x - goal.x, hops[6].z - goal.z) - pad.r - pad.nose
    expect(gap).toBeGreaterThan(0.03)
    expect(gap).toBeCloseTo((all * end) / 64, 3)
    expect(did.filter((d) => d === 'hop')).toHaveLength(6)
    expect(did.indexOf('sigh')).toBeGreaterThan(did.lastIndexOf('hop'))
    did.length = 0
    live('almost-frog').touch(me)
    run(2)
    expect(frog.position.distanceTo(start)).toBeLessThan(0.01)
    expect(kept['almost-frog']).toBe('grass')
  })

  it('GG-602, GG-603: nine folds, each twice as thick, the last above the roof and through a cloud, and then flat again', () => {
    const { live, run, drawn, nodes, kept } = some(['folding-paper'])
    const [stacks, cloud] = [
      drawn.find((l) => l.length === 10),
      drawn.filter((l) => l.length === 10)[1],
    ]
    const paper = live('folding-paper')
    let was = paper.boxes()[1].h - 0.1
    for (let n = 1; n <= 9; n++) {
      expect(paper.touch(me)).toMatch(/twice as thick/)
      run(1.2)
      const high = paper.boxes()[1].h - 0.1
      expect(high / was).toBeCloseTo(2, 5)
      was = high
      expect(stacks.flatMap((p, i) => (p ? [i] : []))).toEqual([n])
      expect(cloud.some(Boolean)).toBe(n >= 7)
    }
    expect(was).toBeGreaterThan(3.9) // Fine Print's roof
    const middle = cloud.reduce((s, p) => s + p.y / 10, 0) - height(1.75, 24.35)
    expect(middle).toBeLessThan(0.6 + was)
    expect(paper.touch(me)).toMatch(/one sheet of paper/)
    expect(kept['folding-paper']).toBe('0')
    run(0.5)
    expect(nodes[0].visible).toBe(true)
    run(3)
    expect(nodes[0].visible).toBe(false)
    expect(stacks.flatMap((p, i) => (p ? [i] : []))).toEqual([0])
  })

  it('GG-702, GG-703: sixteen, eight, four, two, one, with the same time between; the last winks; then all are back', () => {
    const { live, run, drawn, nodes } = some(['glowing-mushrooms'])
    const [lit, dull] = drawn
    const on = () => lit.filter(Boolean).length
    run(0.02)
    expect(on()).toBe(16)
    live('glowing-mushrooms').touch(me)
    const counts = []
    let winked = false
    for (let t = 0; t < 10; t += 0.05) {
      run(0.05)
      expect(on() + dull.filter(Boolean).length).toBe(16)
      if (counts.at(-1)?.[0] !== on()) counts.push([on(), t])
      winked ||= nodes[1].visible
    }
    expect(counts.map(([n]) => n).slice(0, 6)).toEqual([16, 8, 4, 2, 1, 0])
    const times = counts.slice(1, 5).map(([, t]) => t)
    for (let i = 1; i < 4; i++) expect(times[i] - times[i - 1]).toBeCloseTo(times[0], 0)
    expect(winked).toBe(true)
    expect(on()).toBe(16)
  })

  it('TG-10, TG-50: now and then each stirs by itself, and under reduce motion none does', () => {
    const all = [...TOUCHES, 'amoeba-dish', 'ring-the-bell', 'share-water']
    for (const id of all) {
      const { live, did, run } = some([id])
      run(0.1)
      live(id).stir()
      expect(did.length + (id === 'ring-the-bell' ? 1 : 0), id).toBeGreaterThan(0)
      run(4)
    }
    const { did, run, games } = some(all, { calm: true })
    for (const { at } of games.list) for (let t = 0; t < 20; t += 0.1) games.step(t, 0.1, at)
    run(1)
    expect(did).toEqual([])
  })

  it('GG-204: left at the right height, the Timber Lab’s bay rings its bell when it stirs, and from another it doesn’t', () => {
    for (const [text, rings] of [
      ['3:20:160', 1],
      ['3:20:100', 0],
    ]) {
      const { live, did, run } = some(['ring-the-bell'], { kept: { 'ring-the-bell': text } })
      run(0.1)
      live('ring-the-bell').stir()
      run(8)
      expect(did.filter((d) => d === 'bell')).toHaveLength(rings)
      expect(did.filter((d) => d === 'bounce')).toHaveLength(rings ? 3 : 4)
    }
  })

  it('TG-12: nobody walks through what stands on the ground', () => {
    // the pond is the town's own, and the mouse's door is in the rock
    for (const [id, prop] of Object.entries(PROPS))
      if (!['doubling-pond', 'echo-mouse', 'fish-story'].includes(id))
        expect(prop.solids?.length, id).toBeGreaterThan(0)
  })

  it('GG-107, GG-207: the cabinet and the bay in the town are as they were left', () => {
    const { games, drawn, nodes, kept, run } = some(['amoeba-dish', 'ring-the-bell'])
    const cells = drawn[0]
    run(0.02)
    expect(cells.filter(Boolean)).toHaveLength(1)
    kept['amoeba-dish'] = '11:1:sssls'
    games.show('amoeba-dish')
    const ball = nodes[1]
    const low = ball.position.y
    kept['ring-the-bell'] = '3:20:160'
    games.show('ring-the-bell')
    run(0.02)
    expect(cells.filter(Boolean)).toHaveLength(14)
    expect(ball.position.y - low).toBeCloseTo(100 * CM, 5) // a meter higher
  })
})
