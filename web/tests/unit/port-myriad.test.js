// specs/design/world-04/port-ledger/port-myriad.md, and specs/art-direction.md AD-10 to AD-13: Port Myriad as it is built.
import * as THREE from 'three'
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { makeRender } from '../../src/drawing/kit.js'
import { PITCH } from '../../src/places/hearthbake/figures.js'
import { LOOKOUTS, PLATFORM, QUAYSIDE, SLABS } from '../../src/places/port-ledger/days.js'
import { buildCountry } from '../../src/places/port-ledger/country.js'
import { countingRods } from '../../src/places/port-ledger/hall.js'
import { lane, steaming } from '../../src/places/port-ledger/harbor.js'
import {
  BARGE,
  DOCK,
  FLOOR,
  HALL,
  PLATE,
  QUAY,
  RAMP,
  ROAD,
  STAGE,
  YAW,
  bank,
  farBank,
  height,
} from '../../src/places/port-ledger/land.js'
import { PAGES } from '../../src/places/port-ledger/office.js'
import { WAVES, roof } from '../../src/places/port-ledger/scale.js'
import { BANDS, HOIST, NUMBERS } from '../../src/places/port-ledger/tower.js'
import { buildTown } from '../../src/places/port-ledger/town.js'
import { makeFloors, SIZE } from '../../src/places/town/floors.js'
import { gap } from '../../src/places/town/parts.js'

let town, own, country, floors, words
beforeAll(() => {
  words = []
  const pen = new Proxy(
    {},
    {
      get: (_, key) =>
        key === 'measureText'
          ? () => ({ width: 1 })
          : key === 'fillText'
            ? (text) => words.push(text)
            : () => undefined,
      set: () => true,
    },
  )
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(pen)
  const render = makeRender()
  town = buildTown(render)
  for (const f of town.moving) f(0, 0.1, [])
  own = [...town.solids]
  country = buildCountry(render, town)
  floors = makeFloors(town)
})

/** Points all round a thing's foot. */
const round = (s, n = 24) =>
  Array.from({ length: n }, (_, i) => {
    const t = (i / n) * 2 * Math.PI
    if (s.r != null) return [s.x + Math.cos(t) * s.r, s.z + Math.sin(t) * s.r]
    const [c, k] = [Math.cos(s.a), Math.sin(s.a)],
      [u, v] = [
        Math.max(-s.w, Math.min(s.w, Math.cos(t) * s.w * 1.5)),
        Math.max(-s.d, Math.min(s.d, Math.sin(t) * s.d * 1.5)),
      ]
    return [s.x + u * c + v * k, s.z - u * k + v * c]
  })

describe('where people go', () => {
  it('TS-43: from the boat to the floor, every stall and the road out, all of it on wheels', () => {
    const { G, cell } = floors
    const open = (g, [x, z], what) => expect(G[g][cell(x, z)], what).toBe(0)
    open('w', [-1.6, 0.8], 'the landing stage')
    open('w', town.start, 'the floor')
    open('w', [36, -4.8], 'the road')
    for (const s of Object.values(town.stalls)) open('w', s.stand, s.name)
    for (const p of town.spots) open('b', p, String(p))
    for (const id of town.standing) open('b', town.serve[id], id)
    for (const p of LOOKOUTS) open('b', p, `Seki at ${String(p)}`)
    for (const p of SLABS) open('w', p, `Euphemia at ${String(p)}`)
    for (const p of [QUAYSIDE, PLATFORM]) open('p', p, `Elbert’s cart at ${String(p)}`)
  })

  it('TS-43: the ramp is about 1 in 12, and wide enough for a cart to pass AST-3R', () => {
    const run = RAMP.z1 - RAMP.z0
    expect(DOCK.h / run).toBeLessThan(1 / 11.5)
    let steepest = 0
    for (let z = RAMP.z0; z < RAMP.z1; z += 0.25)
      steepest = Math.max(steepest, (height(16.8, z + 0.25) - height(16.8, z)) / 0.25)
    expect(steepest).toBeLessThan(0.095)
    expect(height(16.8, RAMP.z1 - 0.1)).toBe(DOCK.h)
    const { stand } = town.stalls.dock
    expect(Math.hypot(stand[0] - PLATFORM[0], stand[1] - PLATFORM[1])).toBeGreaterThan(
      SIZE.push.r + SIZE.wheels.r + 0.1,
    )
    expect(RAMP.x1 - RAMP.x0 - 0.2).toBeGreaterThan(2 * (SIZE.push.r + SIZE.wheels.r) + 0.1)
  })

  it('TS-43: the landing stage, the gate and the floor are level, with nothing to climb', () => {
    for (let x = STAGE.x; x < FLOOR.x + FLOOR.side; x += 0.25)
      for (const z of [-2, 0, 2]) expect(height(x, z)).toBe(0)
  })

  it('TS-43: the four later stalls are level with the ground in front of them, with room to turn there', () => {
    const { G, cell } = floors
    for (const id of ['counting', 'harbor', 'weigh', 'ledger']) {
      const { stand, face, name } = town.stalls[id]
      const out = [-Math.sin(face), -Math.cos(face)]
      for (let d = 0; d < 3; d += 0.25) {
        const [x, z] = [stand[0] + out[0] * d, stand[1] + out[1] * d]
        expect(height(x, z), name).toBe(0)
        expect(G.w[cell(x, z)], `${name}, ${d} in front`).toBe(0)
      }
      // a round floor two across, clear of the keeper too
      const at = [stand[0] + out[0] * 1.6, stand[1] + out[1] * 1.6]
      for (const s of own) expect(gap(s, ...at), name).toBeGreaterThan(1)
      const k = town.keepers[id]
      expect(Math.hypot(k[0] - stand[0], k[1] - stand[1]), name).toBeGreaterThan(1.05)
      for (const s of own) expect(gap(s, ...k), `${name}’s keeper`).toBeGreaterThan(0.3)
    }
  })

  it('nobody can stand in a building', () => {
    const { G, spot } = floors
    for (const { name, box } of Object.values(town.stalls))
      for (let c = 0; c < G.b.length; c++) {
        const [x, z] = spot(c)
        // all but the way in through Counting House’s porch
        if (gap({ ...box, r: undefined }, x, z) > -0.3 || G.b[c]) continue
        expect(name, `${x}, ${z}`).toBe('Counting House')
        expect(x).toBeLessThan(HALL.x + HALL.porch)
        expect(Math.abs(z - HALL.z)).toBeLessThan(1)
      }
  })

  it('TS-45: at least five units lie open between any two buildings, homes and all', () => {
    const homes = own.filter((s) => s.w === 1.9 && Math.abs(s.d - 1.7) < 1e-9)
    expect(homes).toHaveLength(4)
    const all = [
      ...Object.values(town.stalls).map(({ id, name, box }) =>
        id === 'harbor' ? { name, x: box.x, z: box.z, r: 3.15 } : { name, ...box },
      ),
      ...homes.map((h, i) => ({ name: `home ${i}`, ...h })),
    ]
    all.forEach((a, i) => {
      for (const b of all.slice(i + 1)) {
        const near = [
          ...round(a, 96).map((p) => gap(b, ...p)),
          ...round(b, 96).map((p) => gap(a, ...p)),
        ]
        expect(Math.min(...near), `${a.name} and ${b.name}`).toBeGreaterThan(5)
      }
    })
  })

  it('nothing new stands on the landing, or between it and the floor', () => {
    const { G, cell } = floors
    for (const s of own) {
      if (s.x < -4.6 || s.x > 1.6 || Math.abs(s.z) > 4.3) continue
      // the posts along its edge, and the gate’s two
      expect(s.r === 0.22 || (s.x === 0.75 && Math.abs(s.z) === 2.9), `${s.x}, ${s.z}`).toBe(true)
    }
    for (let x = -3.5; x < FLOOR.x + FLOOR.side; x += 0.25)
      for (const z of [-2, 0, 2]) expect(G.w[cell(x, z)], `${x}, ${z}`).toBe(0)
  })

  it('nobody can be in the water', () => {
    const { G, spot } = floors
    for (const g of ['b', 'w', 'p'])
      for (let c = 0; c < G[g].length; c++) {
        if (G[g][c]) continue
        const [x, z] = spot(c)
        const onStage = x > STAGE.x + 0.4 && Math.abs(z) < STAGE.z - 0.4
        if (!onStage) expect(x, `${x}, ${z}`).toBeGreaterThan(bank(z) + 0.4)
      }
  })
})

describe('nothing cuts through anything', () => {
  it('AD-12: whatever stands in town stands clear of everything else', () => {
    // parts of one thing: the crane's legs and the ground between them; the platform, its trucks, its crane, its ramp and steps
    const dock = (s) => s.x > 9.9 && s.x < 21.5 && s.z > 5 && s.z < 21 && s.r == null
    const crane = (s) => Math.hypot(s.x - 2.6, s.z + 14.6) < 2.6
    own.forEach((a, i) => {
      for (const b of own.slice(i + 1)) {
        if ((dock(a) && dock(b)) || (crane(a) && crane(b))) continue
        if (Math.hypot(a.x - b.x, a.z - b.z) > 16) continue
        const near = Math.min(...round(a).map(([x, z]) => gap(b, x, z)))
        expect(near, `${a.x}, ${a.z} and ${b.x}, ${b.z}`).toBeGreaterThan(-0.01)
      }
    })
  })

  it('nothing grows in the water, on the quay or in the road', () => {
    for (const [x, z, a, b] of country.taken) {
      const r = Math.min(a, b)
      expect(x < farBank(z) - r + 0.3 || x > bank(z) + r - 0.3, `${x}, ${z}`).toBe(true)
      expect(x > 0 && x < 14.4 && Math.abs(z) < QUAY.z, `${x}, ${z}`).toBe(false)
      expect(x > 0 && x < 29 && z > -3 && z < 10, `${x}, ${z}`).toBe(false)
      ROAD.slice(1).forEach(([u, v], i) => {
        const [p, q] = ROAD[i]
        const t = Math.max(
          0,
          Math.min(1, ((x - p) * (u - p) + (z - q) * (v - q)) / ((u - p) ** 2 + (v - q) ** 2)),
        )
        expect(Math.hypot(p + (u - p) * t - x, q + (v - q) * t - z)).toBeGreaterThan(1.8)
      })
    }
  })

  it('the steamer keeps to the water, clear of the barge and the stage, and is never thrown about', () => {
    // its outline in its own terms, wheel and all: how far aft and forward, and half its width there, narrowing to the bow
    const [AFT, FORE] = [4.3, 4.05]
    const wide = (v) =>
      v < 1.94 ? 1.3 : v < 3.4 ? 1.3 - ((v - 1.94) / 1.46) * 0.49 : 0.81 - ((v - 3.4) / 0.65) * 0.81
    let last = null
    let tied = 0
    for (let t = 0; t < 150; t += 0.1) {
      const { z, tied: still } = steaming(t)
      if (still) tied++
      if (last !== null && Math.abs(z) < 118 && Math.abs(last) < 118)
        expect(Math.abs(z - last), `at ${t.toFixed(1)} s`).toBeLessThan(0.4)
      last = z
      if (Math.abs(z) > 90) continue
      const a = Math.atan2(lane(z + 0.8) - lane(z - 0.8), 1.6)
      for (const side of [-1, 1])
        for (let v = -AFT; v <= FORE; v += 0.5) {
          const u = side * wide(v)
          const [x, y] = [
            lane(z) + u * Math.cos(a) + v * Math.sin(a),
            z - u * Math.sin(a) + v * Math.cos(a),
          ]
          const at = `${t.toFixed(1)} s: ${x.toFixed(2)}, ${y.toFixed(2)}`
          expect(x, at).toBeLessThan(bank(y) - 0.3)
          expect(x, at).toBeGreaterThan(farBank(y) + 0.3)
          if (Math.abs(y - BARGE.z) < 4) expect(x, at).toBeLessThan(BARGE.x - 1.45)
          if (Math.abs(y) < STAGE.z + 0.2) expect(x, at).toBeLessThan(STAGE.x - 0.3)
        }
    }
    expect(tied).toBeGreaterThan(300) // half a minute or more at the landing
  })
})

describe('what is written in it', () => {
  it('AD-10, AD-12, and the owner on the clipped sign: from the usual view and from behind, every name is there, whole', () => {
    town.root.updateMatrixWorld(true)
    const solid = []
    town.root.traverse((o) => {
      if (o.kit && o.body) {
        o.body.material = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })
        solid.push(o.body)
      }
    })
    const ray = new THREE.Raycaster()
    ray.far = 40
    for (const yaw of [YAW, YAW + Math.PI]) {
      const at = new THREE.Vector3(
        Math.sin(yaw) * Math.cos(PITCH),
        Math.sin(PITCH),
        Math.cos(yaw) * Math.cos(PITCH),
      )
      const read = []
      for (const { text, corners } of town.signs) {
        const [a, b, c, d] = corners.map((p) => new THREE.Vector3(...p))
        const out = b.clone().sub(a).cross(d.clone().sub(a)).normalize()
        if (out.dot(at) < 0.1) continue // the side that faces away
        read.push(text)
        for (const u of [0.02, 0.25, 0.5, 0.75, 0.98])
          for (const v of [0.06, 0.5, 0.94]) {
            const p = a.clone().lerp(b, u).lerp(d.clone().lerp(c, u), v)
            ray.set(p.addScaledVector(at, 0.03), at)
            const what = `${text} at ${u}, ${v}, from ${yaw.toFixed(1)}`
            expect(ray.intersectObjects(solid, false).length, what).toBe(0)
          }
      }
      expect(read.sort()).toEqual([
        'Counting House',
        'Harbor Board',
        'Ledger Office',
        'Loading Dock',
        "Napier's Landing",
        'Warehouse Floor',
        'Weigh Station',
      ])
    }
  })

  it('has every times table on the rods, and what each stall is for on its board', () => {
    for (const text of ['23', '×', '14', '137', '÷', '4']) expect(words).toContain(text)
    for (const text of ['10', '100', '999', '<', '1,000', '362', '400', '253', '−', '127'])
      expect(words).toContain(text)
    for (const digit of ['0', '9'])
      expect(words.filter((w) => w === digit).length).toBeGreaterThan(2)
  })
})

describe('what is hidden in it', () => {
  it('AD-12: the board on Counting House says ten thousand, as rods were laid', () => {
    // a rod in the ten thousands and nothing after it
    expect(countingRods(10_000)).toEqual([{ up: 1 }, {}, {}, {}, {}])
    // on a board with more on it they stand and lie by turns
    expect(countingRods(3_415)).toEqual([{ flat: 3 }, { up: 4 }, { flat: 1 }, { up: 5 }])
  })

  it('AD-12: Harbor Board has numbers worth a look, the smallest first, as ships leave', () => {
    const n = NUMBERS.map((t) => Number(t.replaceAll(',', '')))
    expect(NUMBERS).toEqual(n.map((v) => v.toLocaleString('en-US')))
    for (const text of NUMBERS) expect(words).toContain(text)
    expect(n).toEqual([...n].sort((a, b) => a - b))
    const cubes = (v) => {
      let ways = 0
      for (let a = 1; a ** 3 <= v / 2; a++) {
        const b = Math.round(Math.cbrt(v - a ** 3))
        if (a ** 3 + b ** 3 === v) ways++
      }
      return ways
    }
    for (let v = 1; v < n[0]; v++) expect(cubes(v)).toBeLessThan(2)
    expect(cubes(n[0])).toBe(2)
    const sorted = (v) => [...String(v)].sort().join('')
    expect(Number([...sorted(n[1])].reverse().join('')) - Number(sorted(n[1]))).toBe(n[1])
    expect(n[2]).toBe(2 ** 16 + 1)
    for (let k = 1; k < 7; k++)
      expect((String(n[3]) + String(n[3])).includes(String(n[3] * k))).toBe(true)
    expect(BANDS).toBe(10)
    expect(HOIST).toBe('MYRIAD')
  })

  it('AD-12: both pages of Ledger Office’s roof come to the same, and no line of them does', () => {
    const [a, b] = PAGES.map((p) => p.reduce((s, n) => s + n))
    expect([a, b]).toEqual([50, 50])
    PAGES[0].forEach((n, i) => expect(n).not.toBe(PAGES[1][i]))
  })

  it('AD-12: the top of every wave on Weigh Station’s roof is exactly halfway between its dips', () => {
    const turns = []
    for (let x = -5.55; x < 5.55; x += 0.001) {
      const [a, b, c] = [roof(x - 0.001), roof(x), roof(x + 0.001)]
      if (b < a && b <= c) turns.push(['dip', x])
      if (b > a && b >= c) turns.push(['top', x])
    }
    expect(turns.filter(([k]) => k === 'dip')).toHaveLength(WAVES)
    turns.forEach(([kind, x], i) => {
      if (kind === 'top') expect((turns[i - 1][1] + turns[i + 1][1]) / 2).toBeCloseTo(x, 2)
    })
  })

  it('AD-12: the dial goes up a mark for each one who is on the scale, and back', () => {
    const on = [0, 1, 2].map((i) => ({ x: PLATE.x0 + 1 + i, z: (PLATE.z0 + PLATE.z1) / 2 }))
    const by = [{ x: PLATE.x0 - 0.5, z: PLATE.z0 }]
    const settle = (who) => {
      for (let i = 0; i < 200; i++) for (const f of town.moving) f(i * 0.05, 0.05, who)
      return (-town.needle.rotation.z / (2 * Math.PI)) * 10
    }
    expect(settle([...on, ...by])).toBeCloseTo(3, 2)
    expect(settle(by)).toBeCloseTo(0, 2)
  })
})

it('TG-16: is no more to draw than Octus Valley', () => {
  let triangles = 0
  let calls = 0
  for (const root of [town.root, country.root])
    root.traverse((o) => {
      if (!o.isMesh) return
      calls++
      triangles += (o.geometry.index?.count ?? o.geometry.getAttribute('position').count) / 3
    })
  expect(triangles).toBeLessThan(690_000)
  expect(calls).toBeLessThan(270)
})
