// specs/design/world-04/cogsworth/evenwheel.md, and specs/art-direction.md AD-10 to AD-13: Evenwheel as it is built.
import * as THREE from 'three'
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { makeRender } from '../../src/drawing/kit.js'
import { WORKS, hands, turned } from '../../src/places/cogsworth/clock-tower.js'
import { buildCountry } from '../../src/places/cogsworth/country.js'
import { HOUSE } from '../../src/places/cogsworth/cuckoo-house.js'
import { CALLS, MIDDLE, ROWS, WORKSHOP, onTooth } from '../../src/places/cogsworth/days.js'
import { CHAIRS, GAP, PUSHED, TABLES, spotOf } from '../../src/places/cogsworth/festival.js'
import { PLOTS, plants } from '../../src/places/cogsworth/garden.js'
import {
  BARN,
  COG,
  COGS,
  FACE,
  LANDING,
  PADDOCK,
  PER_TOOTH,
  RIM,
  SPOTS,
  TOOTH,
  YAW,
  bank,
  farBank,
  height,
} from '../../src/places/cogsworth/land.js'
import { PROPS, setOut } from '../../src/places/cogsworth/games/index.js'
import { TROUGHS } from '../../src/places/cogsworth/paddock.js'
import { BAND } from '../../src/places/cogsworth/parts.js'
import { ROWS as SIEVES, toneBehind } from '../../src/places/cogsworth/sieve.js'
import { ONE, PRIME, SIEVED, tone } from '../../src/town-games/number-wall/wall.ts'
import { chairs } from '../../src/town-games/party-tables/tables.ts'
import { buildTown } from '../../src/places/cogsworth/town.js'
import { WAYS } from '../../src/places/cogsworth/ways.js'
import { PITCH } from '../../src/places/hearthbake/figures.js'
import { SIZE, makeFloors } from '../../src/places/town/floors.js'
import { gap } from '../../src/places/town/parts.js'

const TAU = Math.PI * 2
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
    const t = (i / n) * TAU
    if (s.r != null) return [s.x + Math.cos(t) * s.r, s.z + Math.sin(t) * s.r]
    const [c, k] = [Math.cos(s.a), Math.sin(s.a)],
      [u, v] = [
        Math.max(-s.w, Math.min(s.w, Math.cos(t) * s.w * 1.5)),
        Math.max(-s.d, Math.min(s.d, Math.sin(t) * s.d * 1.5)),
      ]
    return [s.x + u * c + v * k, s.z - u * k + v * c]
  })
/** Where a way out from a cog's middle is, counted in teeth: a whole number is the middle of a tooth, a half the middle of a gap. */
const inTeeth = ({ teeth, turn }, t) => ((((t - turn) * teeth) / TAU) % 1) + 1
const pairs = COGS.map((c, i) => [c, COGS[(i + 1) % COGS.length]])

describe('the ring', () => {
  it('every cog’s size comes from its teeth, and each touches the next on both sides, but not the one across', () => {
    expect(COGS.map((c) => c.teeth)).toEqual([30, 24, 20, 18])
    for (const c of COGS) expect(c.r).toBeCloseTo(c.teeth * PER_TOOTH, 9)
    for (const [a, b] of pairs)
      expect(Math.hypot(a.x - b.x, a.z - b.z), `${a.id} and ${b.id}`).toBeCloseTo(a.r + b.r, 3)
    for (const [i, j] of [
      [0, 2],
      [1, 3],
    ]) {
      const [a, b] = [COGS[i], COGS[j]]
      expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeGreaterThan(a.r + b.r + 4)
    }
  })

  it('at all four places a tooth of one lies in a gap of the other', () => {
    for (const [a, b] of pairs) {
      const t = Math.atan2(b.z - a.z, b.x - a.x),
        // seen from the two middles the teeth run opposite ways
        sum = (inTeeth(a, t) + inTeeth(b, t + Math.PI)) % 1
      expect(sum, `${a.id} and ${b.id}`).toBeCloseTo(0.5, 2)
    }
  })

  it('no tooth reaches the bottom of a gap, or the side of another tooth', () => {
    expect(TOOTH.out).toBeLessThan(TOOTH.deep)
    // where they touch, a tooth and the gap it lies in are both about half as wide as from one tooth to the next
    expect((TOOTH.foot + TOOTH.tip) / 2).toBeLessThan(0.5)
  })

  it('the middle of the ring is where the most room is: three of the cogs are as near to it as each other', () => {
    const far = COGS.map((c) => Math.hypot(c.x, c.z) - c.r).sort((a, b) => a - b)
    for (const d of far.slice(0, 3)) expect(d).toBeCloseTo(far[0], 2)
    expect(Math.min(...far) - RIM).toBeGreaterThan(SPOTS.middle.r + 0.5)
  })

  it('TS-56: every way comes to its cog between two teeth, square on, and no bend in it has a corner', () => {
    for (const { id, cog, line } of WAYS) {
      const c = COGS.find((c) => c.id === cog),
        [p, q] = line,
        t = Math.atan2(p[1] - c.z, p[0] - c.x)
      expect(inTeeth(c, t) % 1, id).toBeCloseTo(0.5, 3)
      expect(Math.hypot(p[0] - c.x, p[1] - c.z)).toBeCloseTo(c.r + RIM, 3)
      expect(Math.cos(Math.atan2(q[1] - p[1], q[0] - p[0]) - t), id).toBeGreaterThan(0.995)
      line.slice(2).forEach((d, i) => {
        const [a, b] = [line[i], line[i + 1]],
          [u, v] = [Math.atan2(b[1] - a[1], b[0] - a[0]), Math.atan2(d[1] - b[1], d[0] - b[0])]
        expect(Math.cos(u - v), `${id} at ${String(b)}`).toBeGreaterThan(0.97)
      })
    }
  })
})

describe('where people go', () => {
  it('TS-43: from the boat to every stall, every spot for a game and both roads out, all of it on wheels', () => {
    const { G, cell } = floors
    const open = (g, [x, z], what) => expect(G[g][cell(x, z)], what).toBe(0)
    open('w', [LANDING.x1 - 1.05, LANDING.z], 'the landing')
    open('w', town.start, 'the start')
    open('w', [-37, -8.6], 'the road west')
    open('w', [22.6, -31], 'the road north')
    for (const s of Object.values(town.stalls)) open('w', s.stand, s.name)
    for (const c of COGS)
      for (let i = 0; i < c.teeth; i++) open('w', onTooth(c, i), `tooth ${i} of ${c.id}`)
    for (const p of town.spots) open('b', p, String(p))
    for (const id of town.standing) open('b', town.serve[id], id)
    for (const p of MIDDLE) open('w', p, `Abbas at ${String(p)}`)
    for (const p of ROWS) open('b', p, `Yuan at ${String(p)}`)
    for (const p of [WORKSHOP, ...CALLS]) open('p', p, `Christiaan’s clock at ${String(p)}`)
  })

  it('TS-43: it is level everywhere, up to the steamer’s deck', () => {
    for (let x = -38; x < LANDING.x1; x += 0.5)
      for (let z = -32; z < 30; z += 0.5) expect(height(x, z)).toBe(0)
    expect(town.steps(0, 0)).toBe(false)
  })

  it('TG-11, TG-12: each spot for a game is empty, and AST-3R can go all round it', () => {
    const { G, cell } = floors
    for (const [id, { x, z, r, from }] of Object.entries(SPOTS)) {
      if (from) {
        expect(G.w[cell(...from)], id).toBe(0)
        continue
      }
      for (const s of town.solids) expect(gap(s, x, z), id).toBeGreaterThan(r)
      for (let i = 0; i < 16; i++) {
        const t = (i / 16) * TAU,
          d = r + SIZE.wheels.room + 0.15
        expect(G.w[cell(x + Math.cos(t) * d, z + Math.sin(t) * d)], `${id}, ${i}`).toBe(0)
      }
    }
    // the stile’s gap can be seen from the fence, and nothing stands in it
    const { x, z } = SPOTS.stile
    for (const s of town.solids) expect(gap(s, x, z)).toBeGreaterThan(0.7)
    // Janaki’s cabbages: all of the row can be reached along one side
    for (const [x, z] of plants(PLOTS[0])) expect(G.w[cell(x, z - 1.15)]).toBe(0)
  })

  it('TS-43: every stall is level with the ground in front of it, with room to turn there', () => {
    const { G, cell } = floors
    for (const id of town.standing) {
      const { stand, face, name } = town.stalls[id],
        out = [-Math.sin(face), -Math.cos(face)]
      for (let d = 0; d < 2.6; d += 0.25)
        expect(G.w[cell(stand[0] + out[0] * d, stand[1] + out[1] * d)], `${name}, ${d}`).toBe(0)
      const at = [stand[0] + out[0] * 1.4, stand[1] + out[1] * 1.4]
      for (const s of own) expect(gap(s, ...at), name).toBeGreaterThan(0.95)
      const k = town.keepers[id]
      expect(Math.hypot(k[0] - stand[0], k[1] - stand[1]), name).toBeGreaterThan(1.05)
      for (const s of own) expect(gap(s, ...k), `${name}’s keeper`).toBeGreaterThan(0.3)
    }
  })

  it('nobody can stand in a building, in the paddock or in the water', () => {
    const { G, spot } = floors
    for (let c = 0; c < G.b.length; c++) {
      if (G.b[c]) continue
      const [x, z] = spot(c)
      for (const { name, box } of Object.values(town.stalls))
        expect(gap(box, x, z), `${name}, ${x}, ${z}`).toBeGreaterThan(0)
      const { x0, x1, z0, z1 } = PADDOCK
      expect(x > x0 && x < x1 && z > z0 && z < z1 && Math.min(x - x0, x1 - x) + Math.min(z - z0, z1 - z) > 1.6, `${x}, ${z}`).toBe(false) // prettier-ignore
      const onStage = x < LANDING.x1 - 0.3 && Math.abs(z - LANDING.z) < LANDING.w - 0.3
      if (!onStage) expect(x, `${x}, ${z}`).toBeLessThan(bank(z) - 0.6)
    }
  })

  it('TS-45: at least five units lie open between any two buildings, homes and all', () => {
    const homes = own.filter((s) => s.w === 1.9 && Math.abs(s.d - 1.7) < 1e-9)
    expect(homes).toHaveLength(3)
    homes.push(own.find((s) => Math.abs(s.w - HOUSE.w / 2 - 0.12) < 1e-9)) // and the one that is a cuckoo clock
    const all = [
      ...Object.values(town.stalls).map(({ name, box }) => ({ name, ...box })),
      ...homes.map((h, i) => ({ name: `home ${i}`, ...h })),
      { name: 'the sieve wall', ...own.find((s) => Math.abs(s.w - 3.1) < 1e-9) },
    ]
    all.forEach((a, i) => {
      for (const b of all.slice(i + 1)) {
        const near = [...round(a, 96).map((p) => gap(b, ...p)), ...round(b, 96).map((p) => gap(a, ...p))] // prettier-ignore
        // the wall is a monument between two of them, and stands a little nearer
        const least = b.name === 'the sieve wall' ? 3 : 5
        expect(Math.min(...near), `${a.name} and ${b.name}`).toBeGreaterThan(least)
      }
    })
  })

  it('nothing solid stands on a way, on the paved way round a cog, or on a spoke', () => {
    for (const { id, line, w } of WAYS)
      for (const p of line.slice(2, -2)) {
        if (Math.abs(p[0]) > 40 || p[1] < -33) continue
        // the last steps of the way to a door are the stall’s own, and the gate stands astride the one to the river
        const last = line.at(-1)
        if (Math.hypot(p[0] - last[0], p[1] - last[1]) < 2) continue
        for (const s of town.solids)
          expect(gap(s, ...p), `${id} at ${String(p)}, ${s.x}, ${s.z}`).toBeGreaterThan(w - 0.3)
      }
    for (const c of COGS) {
      for (let i = 0; i < 90; i++) {
        const t = (i / 90) * TAU
        for (const d of [c.r, c.r - 1])
          for (const s of town.solids)
            expect(gap(s, c.x + Math.cos(t) * d, c.z + Math.sin(t) * d), c.id).toBeGreaterThan(0.55)
      }
      for (let i = 0; i < c.spokes; i++) {
        const t = c.turn + (i * TAU) / c.spokes
        for (let d = c.hub + 0.4; d < c.r - 2; d += 0.25)
          for (const s of town.solids)
            expect(gap(s, c.x + Math.cos(t) * d, c.z + Math.sin(t) * d), `${c.id}, spoke ${i}`).toBeGreaterThan(0.6) // prettier-ignore
      }
    }
  })
})

describe('nothing cuts through anything', () => {
  it('AD-13: whatever stands in town stands clear of everything else', () => {
    // parts of one thing: a fence and the posts of the next run of it, a bed of flowers in its rounds, chairs at their table,
    // the barn with its shed, the Hall with its porch, the tower with its workshop, the potting shed with its bench
    const rounds = (a, b) => a.r != null && a.r === b.r && a.r < 0.5
    const rail = (s) => s.d === 0.08
    const home = (s) =>
      Object.values(town.stalls).find(({ box }) => gap(box, s.x, s.z) < 1.9)?.id ?? null
    own.forEach((a, i) => {
      for (const b of own.slice(i + 1)) {
        if (rounds(a, b) || (rail(a) && rail(b))) continue
        if (home(a) && home(a) === home(b) && (a.r == null || b.r == null)) continue
        if (Math.hypot(a.x - b.x, a.z - b.z) > 16) continue
        const near = Math.min(...round(a).map(([x, z]) => gap(b, x, z)))
        expect(near, `${a.x}, ${a.z} and ${b.x}, ${b.z}`).toBeGreaterThan(-0.02)
      }
    })
  })

  it('nothing grows in the water, on a way or on the ring', () => {
    for (const [x, z, a, b] of country.taken) {
      const r = Math.min(a, b)
      if (r > 5) continue // hills and fields, and the open green over the water
      expect(x < bank(z) - r + 0.3 || x > farBank(z) + r - 0.3, `${x}, ${z}`).toBe(true)
      for (const c of COGS) expect(Math.hypot(x - c.x, z - c.z)).toBeGreaterThan(c.r + RIM + r)
      for (const { line, w } of WAYS)
        for (const p of line) expect(Math.hypot(p[0] - x, p[1] - z)).toBeGreaterThan(w + r - 0.2)
    }
  })

  it('TS-55: the steamer lies in the water at the landing, clear of the stage and of the far bank', () => {
    const { boat, ride } = town
    boat.updateMatrixWorld(true)
    const at = new THREE.Vector3()
    for (const v of [-2.4, -1.7, 0, 1.2, 2.5])
      for (const u of [-0.8, 0.8]) {
        at.set(u * (v > 2 ? 0 : 1), 0, v).applyMatrix4(boat.matrixWorld)
        expect(at.x).toBeGreaterThan(LANDING.x1 + 0.2)
        expect(at.x).toBeLessThan(farBank(at.z) - 1)
      }
    expect(ride.stand[0]).toBeLessThan(LANDING.x1 - 0.6)
  })
})

describe('what is written in it', () => {
  it('AD-10, AD-13: from the usual view and from behind, every name is there, whole', () => {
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
        'Clock Tower',
        'Evenwheel',
        'Feed Barn',
        'Garden Plots',
        'Harvest Festival',
      ])
    }
  })

  it('has every number on the sieve wall, and each stall’s job chalked by its door', () => {
    for (let n = 1; n <= 100; n++) expect(words).toContain(String(n))
    for (const text of ['3 × 4', '4 + 3', '= 2 × 6', '3, 7,', '11, 15,', '19', '5 × 8', '= 46'])
      expect(words).toContain(text)
  })
})

describe('what is hidden in it', () => {
  it('AD-12: the ring can turn: two tones of stone go round it by turns', () => {
    for (const [a, b] of pairs) expect(a.tone).not.toBe(b.tone)
    // the clock’s cog and the Hall’s are back where they were after 4 turns of one and 5 of the other
    expect(4 * COGS[0].teeth).toBe(5 * COGS[1].teeth)
  })

  it('AD-12: a tile of the sieve wall is colored by the smallest prime that goes into it, and what is left cream is prime', () => {
    const prime = (n) => n > 1 && ![...Array(n).keys()].slice(2).some((d) => n % d === 0)
    let cream = 0
    for (let n = 1; n <= 100; n++) {
      const c = tone(n)
      if (n === 1) expect(c).toBe(ONE)
      else if (prime(n)) {
        expect(c, String(n)).toBe(PRIME)
        cream++
      } else {
        let p = 2
        while (n % p) p++
        expect(c, String(n)).toBe(SIEVED[p])
      }
    }
    expect(cream).toBe(25)
    expect(new Set([ONE, PRIME, ...Object.values(SIEVED)]).size).toBe(6)
    expect(BAND).toHaveLength(4)
  })

  it('AD-12: on its back each row is one sieve, and the colors mean what they do on the front', () => {
    expect(SIEVES).toEqual([2, 3, 5, 7, null])
    for (let n = 1; n <= 20; n++) {
      const [last, ...rows] = [...SIEVES].reverse().map((p) => toneBehind(p, n))
      // the last row is the front’s first twenty
      expect(last, String(n)).toBe(tone(n))
      for (const [i, c] of rows.reverse().entries()) {
        const p = SIEVES[i]
        // a prime isn’t taken out by its own sieve, here as there
        expect(c, `${n}, by ${p}`).toBe(n > p && n % p === 0 ? SIEVED[p] : PRIME)
      }
      // and it is cream just where no sieve took anything out
      if (n > 1) expect(last === PRIME, String(n)).toBe(rows.every((c) => c === PRIME))
    }
  })

  it('AD-12: the tower’s three cogs have 40, 20 and 10 teeth, mesh, and turn four times, twice and once, each the other way', () => {
    expect(WORKS.map((c) => c.teeth)).toEqual([40, 20, 10])
    WORKS.slice(1).forEach((b, i) => {
      const a = WORKS[i]
      expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeCloseTo(a.r + b.r, 9)
      // tooth in gap, now and at any time
      for (const t of [0, 1.3, 17, 60.5]) {
        const way = Math.atan2(b.y - a.y, b.x - a.x),
          at = (c, dir) => (((dir - c.turn - turned(c, t)) * c.teeth) / TAU) % 1,
          sum = (((at(a, way) + at(b, way + Math.PI)) % 1) + 1) % 1
        expect(sum, `${a.teeth} and ${b.teeth} after ${t}`).toBeCloseTo(0.5, 6)
      }
      expect(turned(b, 1) / turned(a, 1)).toBeCloseTo(-2, 9)
    })
    expect(turned(WORKS[2], 7) / turned(WORKS[0], 7)).toBeCloseTo(4, 9)
    // and that is how they stand on the wall
    for (const f of town.moving) f(5, 0.1, [])
    town.clock.cogs.forEach((g, i) =>
      expect(g.rotation.z).toBeCloseTo(WORKS[i].turn + turned(WORKS[i], 5), 6),
    )
  })

  it('AD-12: the clock keeps time: twelve turns of the long hand to one of the short one, both the way clocks go', () => {
    const [a, b] = [hands(10), hands(70)]
    expect((b.minute - a.minute) / (b.hour - a.hour)).toBeCloseTo(12, 6)
    expect(b.minute).toBeLessThan(a.minute)
    // its works are over it
    expect(FACE.y + FACE.r + 0.26).toBeLessThan(Math.min(...WORKS.map((c) => c.y - c.r)))
  })

  it('AD-12: three of the beds are ways of planting twelve, and thirteen has one long row', () => {
    const sizes = PLOTS.map(({ nx, nz }) => [Math.min(nx, nz), Math.max(nx, nz)])
    expect(sizes).toEqual([
      [1, 13],
      [1, 12],
      [2, 6],
      [3, 4],
    ])
    for (const bed of PLOTS) expect(plants(bed)).toHaveLength(bed.nx * bed.nz)
  })

  it('AD-12: five tables pushed together have ten chairs, and with the sixth in the gap they would have ten as before', () => {
    expect(CHAIRS.map((c) => c.length)).toEqual([2, 1, 3, 2, 2, 4])
    CHAIRS.forEach((some, i) => {
      const t = TABLES[i]
      for (const { x, z, a } of some) {
        // it faces its table, and is wholly at that table's own side of it
        const [on, along] = [
          (t.x - x) * Math.sin(a) + (t.z - z) * Math.cos(a),
          (t.x - x) * Math.cos(a) - (t.z - z) * Math.sin(a),
        ]
        expect(on, `table ${i}`).toBeCloseTo(0.88, 6)
        expect(Math.abs(along) + 0.21, `table ${i}`).toBeLessThan(0.56)
      }
    })
    // no two stand in each other: each is 0.42 wide, and as deep
    const all = CHAIRS.flat()
    all.forEach((a, i) => {
      for (const b of all.slice(i + 1))
        expect(Math.max(Math.abs(a.x - b.x), Math.abs(a.z - b.z))).toBeGreaterThan(0.46)
    })
    expect(chairs(PUSHED)).toHaveLength(10)
    expect(chairs([...PUSHED, GAP])).toHaveLength(10)
    // it stands well away from that gap, and the others side to side with it
    const { x, z } = spotOf(GAP)
    const far = TABLES.map((t) => Math.hypot(t.x - x, t.z - z)).sort((a, b) => a - b)
    expect([far[0], far[1]]).toEqual([expect.closeTo(1.12, 6), expect.closeTo(1.12, 6)])
    expect(Math.hypot(TABLES[5].x - x, TABLES[5].z - z)).toBeGreaterThan(2)
  })

  it('CG-901: the pool’s cog is round about its exact middle: the hub’s bed, tiles and flowers are as far from it on every side', () => {
    const c = COG.barn
    expect([SPOTS.pump.x, SPOTS.pump.z]).toEqual([c.x, c.z])
    const beds = own.filter((s) => s.r && Math.hypot(s.x - c.x, s.z - c.z) < c.r - 2)
    expect(beds.length).toBeGreaterThan(10)
    for (const s of beds) expect(Math.hypot(s.x - c.x, s.z - c.z)).toBeCloseTo(2.75, 6)
  })

  it('AD-12: the shed is a third as long as the barn, and the horse’s trough is three of the pony’s', () => {
    expect(BARN.d).toBe(9)
    expect(TROUGHS.horse.long / TROUGHS.pony.long).toBeCloseTo(3, 9)
  })
})

it('TG-16: with its games in it, is hardly more to draw than Octus Valley', () => {
  let triangles = 0
  let calls = 0
  // the town alone is 267 calls, and its ten games are six more: three for all of theirs that stands still, and three for all
  // that moves. So this allows a few more than 273, where it allowed 270 for the town alone
  setOut({
    ...{ scene: town.root, render: makeRender(), calm: false },
    town: { ...town, solids: [] },
    list: Object.keys(PROPS).map((id) => ({ id, name: id, kind: 'touch' })),
    ...Object.fromEntries(['play', 'keep', 'setAside', 'person', 'player'].map((f) => [f, () => undefined])), // prettier-ignore
    state: () => null,
  })
  for (const root of [town.root, country.root])
    root.traverse((o) => {
      if (!o.isMesh) return
      calls++
      triangles += (o.geometry.index?.count ?? o.geometry.getAttribute('position').count) / 3
    })
  expect(triangles).toBeLessThan(690_000)
  expect(calls).toBeLessThan(276)
})
