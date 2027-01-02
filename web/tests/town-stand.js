// specs/towns-and-stalls.md TS-25, TS-43 to TS-47, and specs/game-flow.md GF-07: every town at play, with no picture drawn and a
// clock the test turns. The same must hold in each of them.
import { Raycaster, Vector2 } from 'three'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
/** For vi.mock('three'): everything but the graphics chip. */
export const noGraphics = async (real) => ({
  ...(await real()),
  WebGLRenderer: class {
    shadowMap = {}
    capabilities = { maxTextureSize: 1024 }
    info = {}
    extensions = { has: () => false }
    setRenderTarget() {}
    setClearColor() {}
    setPixelRatio() {}
    setSize() {}
    render() {}
    dispose() {}
    forceContextLoss() {}
  },
})

let frames, clock, town, said
/** Goes on for so many seconds, calling f after each picture. */
export const run = async (seconds, f) => {
  for (let i = 0; i < seconds * 10; i++) {
    clock += 100
    vi.advanceTimersByTime(100)
    const now = frames
    frames = []
    for (const g of now) g(clock)
    f?.()
    for (let k = 0; k < 8; k++) await Promise.resolve()
  }
}
/** Opens a town; its probe is then at hand (probe). */
export const open = async (make, { built = [], at = null, ...env } = {}) => {
  said = []
  const host = document.getElementById('host')
  town = make(host, {
    calm: false,
    name: 'A town',
    at,
    newcomer: false,
    stall: null,
    isBuilt: (id) => built.includes(id),
    nameOf: (id) => id,
    openStall: (id, box) => {
      said.push(`open ${id}`)
      box.textContent = id
      return Promise.resolve({ stop: () => said.push(`stop ${id}`) })
    },
    games: { list: [], state: () => null, keep() {}, setAside() {}, play() {} },
    onRoom: (id) => said.push(`room ${id}`),
    onReady: () => said.push('ready'),
    onLost() {},
    onStallFailed() {},
    onBoard: () => said.push('aboard'),
    isBusy: () => false,
    ...env,
  })
  await run(0.2)
  return host.shadowRoot
}

export const probe = () => town.probe
/** The town that is open, as the game round it has it. */
export const opened = () => town

beforeEach(() => {
  document.body.innerHTML = '<div id="host"></div>'
  frames = []
  clock = 0
  let seed = 5
  vi.spyOn(Math, 'random').mockImplementation(
    () => (seed = (seed * 16807) % 2147483647) / 2147483647,
  )
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'performance'] })
  vi.stubGlobal('requestAnimationFrame', (f) => frames.push(f))
  const nothing = () => undefined
  vi.stubGlobal('Path2D', function () {
    return new Proxy({}, { get: () => nothing })
  })
  const pen = new Proxy(
    {},
    {
      get: (_, key) =>
        key === 'measureText'
          ? () => ({ width: 1 })
          : () => new Proxy({}, { get: () => () => undefined }),
      set: () => true,
    },
  )
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(pen)
})
afterEach(async () => {
  town?.stop()
  town = null
  vi.useRealTimers()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  // Every weak reference that was looked at is held until the event loop turns, and here it never does by itself: each town would stay
  // in memory until the last test of its file, some 100 MB each.
  await new Promise((r) => setTimeout(r))
})

/**
 * What holds in every town. behindADoor, inTheOpen: one stall of each sort, by its door and by its id, the second only where a town
 * has one. others: more with doors,
 * to go in at each of them too. ride: what the world's ride is called.
 */
export const atPlay = (name, town) => {
  goingAbout(name, town)
  theView(name, town)
}
/** One half of it each, for a town whose tests are in two files: going about in it, and moving the view. */
export const goingAbout = (
  name,
  { make, behindADoor, inTheOpen = null, others = [], ride: called = 'Steamer' },
) =>
  describe(name, () => {
    it('TS-43 to TS-46: everyone goes about for a few minutes, nobody walks through anything, and nobody gets stuck', async () => {
      await open(make)
      const { folk, agents, G, cell, gap } = town.probe
      const been = new Map(folk.map((w) => [w, { far: 0, still: 0, x: w.x, z: w.z }]))
      const solids = town.probe.town.solids.filter((s) => folk.some((w) => gap(s, w.x, w.z) < 40))
      const amiss = new Set()
      await run(150, () => {
        for (const w of folk) {
          const b = been.get(w)
          const step = Math.hypot(w.x - b.x, w.z - b.z)
          const at = `${w.id} at ${w.x.toFixed(1)}, ${w.z.toFixed(1)}`
          if (step > 0.8) amiss.add(`${at} jumped`)
          b.far += step
          b.still = step > 0.002 || !w.plan ? 0 : b.still + 0.1
          if (b.still > 45) amiss.add(`${at} is stuck`)
          ;[b.x, b.z] = [w.x, w.z]
          if (w.busy || w.inside) continue
          if (w.plan && step > 0)
            for (const s of solids) if (gap(s, w.x, w.z) < 0.2) amiss.add(`${at} is in something`)
          for (const o of agents)
            if (o !== w && !o.inside && !o.busy && Math.hypot(o.x - w.x, o.z - w.z) < 0.7)
              amiss.add(`${at} is in ${o.id ?? 'AST-3R'}`)
        }
      })
      expect([...amiss]).toEqual([])
      for (const [w, { far }] of been) if (w.plan) expect(far, w.id).toBeGreaterThan(8)
      expect(G.w[cell(town.probe.me.x, town.probe.me.z)]).toBe(0)
    }, 20_000)

    it.each([behindADoor, ...others])(
      'TS-25: AST-3R goes in at the door of %s, which swings open and shut, and out again',
      async (door, stall) => {
        const root = await open(make, { built: [stall] })
        const { me, visit, town: t } = town.probe
        const before = [me.x, me.z]
        const widest = async (seconds) => {
          let most = 0
          await run(seconds, () => {
            most = Math.max(most, t.doors[door].a)
          })
          return most
        }
        visit(door)
        expect(await widest(30)).toBeGreaterThan(0.8)
        expect(said).toContain(`open ${stall}`)
        expect(town.where().stall).toBe(stall)
        expect(root.getElementById('card').hidden).toBe(true)
        void town.leaveStall()
        expect(await widest(8)).toBeGreaterThan(0.8)
        expect(said).toContain(`stop ${stall}`)
        expect(town.where().stall).toBe(null)
        expect(town.busy()).toBe(false)
        expect(Math.hypot(me.x - before[0], me.z - before[1])).toBeGreaterThan(3)
        const { stand } = t.stalls[door]
        expect(Math.hypot(me.x - stand[0], me.z - stand[1])).toBeLessThan(0.1)
      },
      20_000,
    )

    it.runIf(inTheOpen)(
      'GF-07: the keeper of a stall that isn’t built yet greets AST-3R and says so',
      async () => {
        const [id, stall] = inTheOpen
        const root = await open(make)
        const { visit } = town.probe
        visit(id)
        await run(25)
        expect(town.where().stall).toBe(stall)
        expect(root.getElementById('card').hidden).toBe(false)
        expect(root.getElementById('line').textContent).toMatch(/isn’t built yet/)
        expect(root.getElementById('who').textContent).toMatch(/^[A-Z]/)
        void town.leaveStall()
        await run(4)
        expect(town.where().stall).toBe(null)
      },
      20_000,
    )

    it.runIf(inTheOpen)(
      'GF-28: a stall out in the open opens once it is built, and gives the town back',
      async () => {
        const [id, stall] = inTheOpen
        await open(make, { built: [stall] })
        town.probe.visit(id)
        await run(25)
        expect(said).toContain(`open ${stall}`)
        expect(town.where().stall).toBe(stall)
        void town.leaveStall()
        await run(4)
        expect(said).toContain(`stop ${stall}`)
        expect(town.where().stall).toBe(null)
      },
      20_000,
    )

    it('TS-25: a stall asked for while AST-3R is still coming out of another is where it goes next', async () => {
      const [door, first] = behindADoor
      const [, second] = inTheOpen ?? others[0]
      const root = await open(make, { built: [first, second] })
      town.probe.visit(door)
      await run(25)
      expect(town.where().stall).toBe(first)
      void town.leaveStall()
      // As soon as the town's doors can be used again, and before AST-3R is through the door.
      for (let i = 0; root.getElementById('doors').hidden && i < 40; i++) await run(0.1)
      expect(town.busy()).toBe(true)
      ;[...root.getElementById('doors').children].find((b) => b.textContent === second).click()
      await run(25)
      expect(town.where().stall).toBe(second)
    }, 20_000)

    it('TS-55: the ride waits at its stop: AST-3R gets off there and no further, and back on by a tap or by name', async () => {
      const root = await open(make)
      const { me, town: t, G, cell } = town.probe
      const { ride } = t
      const pin = root.getElementById('board')
      const away = (p) => Math.hypot(me.x - p[0], me.z - p[1])
      // on wheels it can stand there, level with the deck, and get into town
      expect(G.w[cell(...ride.stand)]).toBe(0)
      expect(t.height(...ride.stand)).toBe(t.height(...ride.deck))
      town.arrive()
      expect(away(ride.deck)).toBeLessThan(0.1)
      await run(3)
      expect([town.busy(), me.path]).toEqual([false, []])
      expect(away(ride.stand)).toBeLessThan(0.05)
      await run(3)
      expect(away(ride.stand)).toBeLessThan(0.05)
      expect(pin.className).toBe('gone')
      await run(5)
      expect(pin.className).toBe('') // it lingers
      // off into town: the pin goes, and is back when AST-3R is
      me.go(t.start)
      await run(20)
      expect(away(ride.stand)).toBeGreaterThan(7)
      expect(pin.className).toBe('gone')
      const name = [...root.getElementById('doors').children].find((b) =>
        b.textContent.startsWith(`${called}, `),
      )
      name.click()
      for (let i = 0; i < 400 && !town.busy(); i++) {
        await run(0.1)
        if (away(ride.stand) < 5 && !town.busy()) expect(pin.className).toBe('')
      }
      await run(3)
      expect(said).toContain('aboard')
      expect(away(ride.deck)).toBeLessThan(0.1)
      expect(town.where().stall).toBe(null)
    }, 20_000)

    it('TS-55: a tap on the ride, or anywhere on the pin over it, takes AST-3R back aboard, each time it comes', async () => {
      await open(make)
      const { ride } = town.probe.town
      town.stop()
      document.body.innerHTML = '<div id="host"></div>'
      await open(make, { at: [...ride.stand, 0] })
      const { me, V: v, onScreen: on, tap: press } = town.probe
      const [x, y, z] = ride.pin
      v.k = 1
      let times = 0
      for (const [px, py] of [
        [ride.deck, [0, 0]],
        [ride.pin, [0, -8]],
        [ride.pin, [-45, -68]], // on the words
        [ride.pin, [45, -68]],
      ].map(([at, by]) => [at === ride.pin ? [x, y, z] : [at[0], 0.4, at[1]], by])) {
        for (let i = 0; i < 80 && town.busy(); i++) await run(0.1)
        await run(1)
        expect([town.busy(), me.path]).toEqual([false, []])
        // the pin is there once AST-3R has lingered
        await run(py[1] ? 8 : 0)
        const p = on(...px)
        press(p.x + py[0], p.y + py[1])
        await run(4)
        expect(said.filter((s) => s === 'aboard')).toHaveLength(++times)
        expect(Math.hypot(me.x - ride.deck[0], me.z - ride.deck[1])).toBeLessThan(0.1)
        // it comes here again, and gets off
        town.arrive()
      }
    }, 20_000)

    it('GF-10: starts again where AST-3R stood, or in the stall it was in', async () => {
      await open(make)
      const { town: t } = town.probe
      expect(town.where()).toMatchObject({ x: t.start[0], z: t.start[1], stall: null })
      const at = t.spots[0]
      town.stop()
      document.body.innerHTML = '<div id="host"></div>'
      await open(make, { at: [...at, 1] })
      expect(Math.hypot(town.where().x - at[0], town.where().z - at[1])).toBeLessThan(0.4)
      town.stop()
      document.body.innerHTML = '<div id="host"></div>'
      const [, stall] = behindADoor
      await open(make, { built: [stall], stall, at: [...at, 1] })
      await run(0.5)
      expect(town.where().stall).toBe(stall)
      expect(said).toContain('ready')
    }, 20_000)

    it('GF-05: left where a building stands now, AST-3R starts beside it, free to go', async () => {
      await open(make)
      const { stalls } = town.probe.town
      town.stop()
      for (const [door] of [behindADoor, ...others]) {
        const { x, z } = stalls[door].box
        document.body.innerHTML = '<div id="host"></div>'
        await open(make, { at: [x, z, 1] })
        const { me, G, cell, V } = town.probe
        expect(G.w[cell(me.x, me.z)], door).toBe(0)
        expect(Math.hypot(me.x - x, me.z - z), door).toBeLessThan(8)
        await run(4)
        expect(Math.hypot(V.x - me.x, V.z - me.z), door).toBeLessThan(0.2)
        me.go(town.probe.town.start)
        await run(2)
        expect(Math.hypot(me.x - x, me.z - z), door).toBeGreaterThan(2)
        town.stop()
      }
    }, 40_000)
  })

export const theView = (name, { make, behindADoor, inTheOpen = null, others = [] }) =>
  describe(`${name}: the view`, () => {
    /** What a finger, or a mouse, does to the town. */
    const finger = (root, type, pointerId, clientX, clientY, more = {}) => {
      const e = new Event(type, { bubbles: true, cancelable: true })
      Object.assign(e, { pointerId, clientX, clientY, ...more })
      Object.defineProperty(e, 'timeStamp', { value: clock })
      root.getElementById('view').dispatchEvent(e)
    }
    /** Two fingers side by side, moved so far and held still before they are lifted. */
    const swipe = async (root, dx, dy) => {
      finger(root, 'pointerdown', 1, 400, 400)
      finger(root, 'pointerdown', 2, 500, 400)
      for (let i = 1; i <= 10; i++) {
        finger(root, 'pointermove', 1, 400 + (dx * i) / 10, 400 + (dy * i) / 10)
        finger(root, 'pointermove', 2, 500 + (dx * i) / 10, 400 + (dy * i) / 10)
        await run(0.1)
      }
      await run(0.3)
      finger(root, 'pointerup', 1, 400 + dx, 400 + dy)
      finger(root, 'pointerup', 2, 500 + dx, 400 + dy)
      await run(0.1)
    }
    const lies = ({ V }) => [V.x, V.z]
    const apart = ([a, b], [x, z]) => Math.hypot(a - x, b - z)

    it('TS-54: two fingers move the view and never AST-3R, a button brings it back, and it stays turned as it was', async () => {
      const root = await open(make)
      const { me, V } = town.probe
      const back = root.getElementById('center')
      await run(4)
      expect(back.hidden).toBe(true)
      const [home, stood] = [lies(town.probe), [me.x, me.z]]
      await swipe(root, -260, 0)
      const there = lies(town.probe)
      expect(apart(there, home)).toBeGreaterThan(3)
      expect(V.yaw).toBe(0) // one finger is told of before the other, which is no twist
      expect(V.zoom).toBe(1)
      expect(back.hidden).toBe(false)
      await run(3)
      expect(lies(town.probe)).toEqual(there)
      // turned here, it spins round what is in the middle of the screen
      V.yaw = 0
      finger(root, 'pointerdown', 1, 700, 400)
      for (let x = 680; x >= 300; x -= 20) finger(root, 'pointermove', 1, x, 400)
      await run(0.3)
      finger(root, 'pointerup', 1, 300, 400)
      const turned = V.yaw
      expect(turned).toBeGreaterThan(0.8)
      await run(1)
      expect(lies(town.probe)).toEqual(there)
      expect([me.x, me.z]).toEqual(stood)
      back.click()
      await run(3)
      expect(back.hidden).toBe(true)
      expect(apart(lies(town.probe), home)).toBeLessThan(0.1)
      expect(V.yaw).toBe(turned)
      // and with AST-3R in the middle it turns round the same spot too
      const now = lies(town.probe)
      V.yaw += 2
      await run(1)
      expect(apart(lies(town.probe), now)).toBeLessThan(0.05)
    }, 20_000)

    it('TS-54: on a slow screen, with a picture between one finger and the other, a swipe only moves the view, and a twist and a pinch still count', async () => {
      const root = await open(make)
      const { V } = town.probe
      await run(4)
      const picture = 0.1
      /** Two fingers through these places, seen between the one and the other. */
      const slowly = async (places) => {
        places[0].forEach(([x, y], i) => finger(root, 'pointerdown', i + 1, x, y))
        await run(picture)
        for (const place of places.slice(1))
          for (const [i, [x, y]] of place.entries()) {
            finger(root, 'pointermove', i + 1, x, y)
            await run(picture)
          }
        places.at(-1).forEach(([x, y], i) => finger(root, 'pointerup', i + 1, x, y))
      }
      const from = lies(town.probe)
      // as far at a time as on a folded phone held upright
      await slowly(
        Array.from({ length: 9 }, (_, k) => [
          [500 - 17.5 * k, 500 - 29 * k],
          [580 - 17.5 * k, 510 - 29 * k],
        ]),
      )
      expect(apart(lies(town.probe), from)).toBeGreaterThan(2)
      expect([V.yaw, V.zoom]).toEqual([0, 1])
      // done in one go and let go at once, a twist and a pinch are as much as they ever were
      await slowly([
        [
          [400, 400],
          [500, 400],
        ],
        [
          [400, 400],
          [400, 500],
        ],
      ])
      expect(V.yaw).toBeCloseTo(Math.PI / 2 - 0.1, 5)
      expect(V.zoom).toBe(1)
      for (const [i, x] of [400, 500].entries()) finger(root, 'pointerdown', i + 1, x, 400)
      finger(root, 'pointermove', 1, 350, 400)
      finger(root, 'pointermove', 2, 550, 400)
      for (const [i, x] of [350, 550].entries()) finger(root, 'pointerup', i + 1, x, 400)
      const zoomed = 2 * Math.exp(-0.1)
      expect(V.zoom).toBeCloseTo(zoomed, 5)
      // seen once, and then a third finger comes down
      V.zoom = 1
      for (const [i, x] of [400, 500].entries()) finger(root, 'pointerdown', i + 1, x, 400)
      finger(root, 'pointermove', 1, 350, 400)
      finger(root, 'pointermove', 2, 550, 400)
      await run(picture)
      finger(root, 'pointerdown', 3, 450, 600)
      expect(V.zoom).toBeCloseTo(zoomed, 5)
      for (const [i, x] of [350, 550, 450].entries()) finger(root, 'pointerup', i + 1, x, 400)
      // one a step behind the other all the way
      V.zoom = 1
      const turned = V.yaw
      finger(root, 'pointerdown', 1, 500, 500)
      finger(root, 'pointerdown', 2, 580, 510)
      for (let k = 1; k <= 8; k++) {
        if (k > 1) finger(root, 'pointermove', 2, 580 - 17.5 * (k - 1), 510 - 29 * (k - 1))
        finger(root, 'pointermove', 1, 500 - 17.5 * k, 500 - 29 * k)
        await run(picture)
      }
      finger(root, 'pointermove', 2, 440, 278)
      await run(picture)
      expect([V.yaw, V.zoom]).toEqual([turned, 1])
      for (const [i, x] of [360, 440].entries()) finger(root, 'pointerup', i + 1, x, 270)
    }, 20_000)

    it('TS-54: moved however far, the view stays in the town; a small slip goes back by itself', async () => {
      const root = await open(make)
      const { V, G } = town.probe
      await run(4)
      await swipe(root, 22, 0)
      await run(2)
      expect(V.free).toBe(false)
      // also while AST-3R rolls, and what was to happen on the way still does
      const { me, town: t } = town.probe
      const goFar = () =>
        me.go(
          Object.values(t.stalls)
            .map((s) => s.stand)
            .sort((a, b) => apart(b, [me.x, me.z]) - apart(a, [me.x, me.z]))[0],
        )
      goFar()
      await run(1)
      await swipe(root, 22, 0)
      expect(V.free).toBe(false)
      expect(me.path.length).toBeGreaterThan(0)
      await swipe(root, -300, 0)
      goFar()
      V.meet = true
      await swipe(root, 22, 0)
      expect([V.free, V.meet]).toEqual([true, true])
      me.path = []
      await run(3)
      const free = [...G.w.keys()]
        .filter((k) => !G.w[k])
        .map((k) => [G.x0 + (k % G.nx) * G.s, G.z0 + ((k / G.nx) | 0) * G.s])
      const [xs, zs] = [0, 1].map((i) => free.map((p) => p[i]))
      for (const [dx, dy] of [
        [-900, 0],
        [900, 0],
        [0, -900],
        [0, 900],
      ]) {
        for (let i = 0; i < 5; i++) await swipe(root, dx, dy)
        expect(V.x).toBeGreaterThanOrEqual(Math.min(...xs) - 2.51)
        expect(V.x).toBeLessThanOrEqual(Math.max(...xs) + 2.51)
        expect(V.z).toBeGreaterThanOrEqual(Math.min(...zs) - 2.51)
        expect(V.z).toBeLessThanOrEqual(Math.max(...zs) + 2.51)
      }
    }, 20_000)

    it('TS-54: sent to where the view is, AST-3R is waited for there; walking by keyboard or going in, the view is with it', async () => {
      const [door, stall] = behindADoor
      const root = await open(make, { built: [stall] })
      const { V, me, town: t, tap, onScreen, cam } = town.probe
      const back = root.getElementById('center')
      await run(4)
      // look at that stall, from wherever AST-3R is
      const [x, z] = t.stalls[door].stand
      const look = async () => {
        for (let i = 0; i < 6 && Math.hypot(V.x - x, V.z - z) > 1; i++) {
          cam.updateMatrixWorld()
          const p = onScreen(x, t.height(x, z), z)
          await swipe(root, V.W / 2 - p.x, V.H / 2 - p.y)
        }
      }
      await look()
      const there = lies(town.probe)
      expect(apart(there, [x, z])).toBeLessThan(2)
      expect(back.hidden).toBe(false)
      const p = onScreen(x, t.height(x, z) + 0.1, z)
      expect(Math.hypot(me.x - x, me.z - z)).toBeGreaterThan(4)
      // someone who happens to stand there has the tap first (TS-47)
      for (let i = 0; i < 30 && !V.meet; i++) {
        await run(1)
        tap(p.x, p.y)
      }
      expect(V.meet).toBe(true)
      await run(0.4)
      expect(lies(town.probe)).toEqual(there) // it waits
      for (let i = 0; i < 25 && !town.where().stall && (me.path.length || i < 2); i++) await run(1)
      expect(Math.hypot(me.x - x, me.z - z)).toBeLessThan(2.5)
      expect(back.hidden).toBe(true)
      if (town.where().stall) void town.leaveStall()
      await run(5)
      expect(apart(lies(town.probe), [me.x, me.z])).toBeLessThan(2)
      // away again, then a key
      await swipe(root, 300, 0)
      expect(back.hidden).toBe(false)
      dispatchEvent(Object.assign(new Event('keydown', { cancelable: true }), { key: 'ArrowDown' }))
      await run(0.3)
      dispatchEvent(Object.assign(new Event('keyup'), { key: 'ArrowDown' }))
      await run(2)
      expect(back.hidden).toBe(true)
    }, 20_000)

    it('TS-54: with a mouse and Shift it moves too, and it runs on when let go; under reduce motion it doesn’t, and comes back at once', async () => {
      for (const calm of [false, true]) {
        const root = await open(make, { calm })
        const { me, V } = town.probe
        await run(4)
        finger(root, 'pointerdown', 1, 700, 300, { shiftKey: true })
        for (let x = 680; x >= 480; x -= 40) {
          await run(0.1)
          finger(root, 'pointermove', 1, x, 300)
        }
        const left = lies(town.probe)
        finger(root, 'pointerup', 1, 480, 300)
        await run(2)
        expect(V.free).toBe(true)
        expect(V.yaw).toBe(0)
        if (calm) expect(lies(town.probe)).toEqual(left)
        else expect(apart(lies(town.probe), left)).toBeGreaterThan(0.5)
        root.getElementById('center').click()
        const now = apart(lies(town.probe), [me.x, me.z])
        if (calm) expect(now).toBe(0)
        else expect(now).toBeGreaterThan(1)
        town.stop()
        document.body.innerHTML = '<div id="host"></div>'
      }
    }, 20_000)

    it('TS-54: moved again while AST-3R is on its way, or with someone greeted instead, the view stays with the player', async () => {
      const root = await open(make)
      const { me, V, visit, folk, tap, onScreen } = town.probe
      const [id] = inTheOpen ?? others[0]
      const { stand } = town.probe.town.stalls[id]
      await run(4)
      visit(id)
      // ahead of AST-3R, on its way
      const [x, z] = me.path[0]
      finger(root, 'pointerdown', 1, 400, 400, { shiftKey: true })
      finger(root, 'pointermove', 1, 420, 400)
      for (let i = 0; i < 20; i++) {
        const p = onScreen(x, town.probe.town.height(x, z), z)
        if (Math.hypot(p.x - V.W / 2, p.y - V.H / 2) < 4) break
        const at = [420 + V.W / 2 - p.x, 400 + V.H / 2 - p.y]
        finger(root, 'pointermove', 1, ...at)
        finger(root, 'pointerup', 1, ...at)
        finger(root, 'pointerdown', 1, 400, 400, { shiftKey: true })
        finger(root, 'pointermove', 1, 420, 400)
        await run(0.1)
      }
      finger(root, 'pointercancel', 1, 420, 400)
      expect(V.free).toBe(true)
      const there = lies(town.probe)
      for (let i = 0; i < 20 && !town.busy(); i++) {
        expect(lies(town.probe)).toEqual(there)
        await run(0.1)
      }
      await run(25)
      expect(town.where().stall).not.toBe(null) // it went in, and the view was there
      expect(apart([me.x, me.z], stand)).toBeLessThan(inTheOpen ? 1 : 3)
      expect(V.free).toBe(false)
      void town.leaveStall()
      await run(4)
      // sent somewhere, then someone is tapped: AST-3R stops, and the view doesn't leave them
      await swipe(root, 200, 60)
      expect(V.free).toBe(true)
      const [w] = folk
        .filter((f) => !town.probe.town.stalls[f.id])
        .sort((a, b) => apart([a.x, a.z], lies(town.probe)) - apart([b.x, b.z], lies(town.probe)))
      me.go(town.probe.town.start)
      V.meet = true
      const p = onScreen(w.x, w.y + 1, w.z)
      tap(p.x, p.y)
      expect(me.path).toEqual([])
      const here = lies(town.probe)
      await run(2)
      expect(lies(town.probe)).toEqual(here)
    }, 20_000)

    it('TS-54: a door that opens in the middle of a swipe has the view at it, there and on the way out', async () => {
      const [door, stall] = behindADoor
      const root = await open(make, { built: [stall] })
      const { me, visit } = town.probe
      await run(4)
      visit(door)
      for (let i = 0; i < 300 && !town.busy(); i++) {
        if (i % 20 === 0) {
          finger(root, 'pointerup', 1, 0, 0)
          finger(root, 'pointerdown', 1, 400, 400, { shiftKey: true })
        }
        finger(root, 'pointermove', 1, 400 + (i % 20) * 15, 400)
        await run(0.1)
      }
      expect(town.busy()).toBe(true)
      finger(root, 'pointerup', 1, 700, 400)
      await run(6)
      expect(town.where().stall).toBe(stall)
      expect(root.getElementById('center').hidden).toBe(true)
      void town.leaveStall()
      await run(3)
      expect(apart(lies(town.probe), [me.x, me.z])).toBeLessThan(1)
      expect(root.getElementById('center').hidden).toBe(true)
    }, 20_000)

    it('TS-54: Shift with up and down looks further, also when Shift is let go before the arrow', async () => {
      const root = await open(make)
      const { me, V } = town.probe
      const key = (type, more) =>
        dispatchEvent(
          Object.assign(new Event(type, { cancelable: true }), { key: 'ArrowUp', ...more }),
        )
      await run(4)
      const stood = [me.x, me.z]
      key('keydown', { shiftKey: true })
      for (let i = 0; i < 10; i++) {
        await run(0.1)
        key('keydown', { shiftKey: true, repeat: true })
      }
      key('keydown', { repeat: true })
      await run(2)
      key('keyup')
      expect([me.x, me.z]).toEqual(stood)
      expect(V.free).toBe(true)
      expect(root.getElementById('center').hidden).toBe(false)
      expect(apart(lies(town.probe), stood)).toBeGreaterThan(4)
    }, 20_000)

    it('TS-46, TS-54: however far the view is moved, and in every window, the land runs past every edge', async () => {
      const root = await open(make)
      const { scene, cam, V, step } = town.probe
      const land = []
      scene.updateMatrixWorld(true)
      scene.traverse((o) => {
        if (!o.isMesh || !o.geometry?.attributes?.position) return
        o.geometry.computeBoundingSphere()
        if (o.geometry.boundingSphere.radius > 20) land.push(o)
      })
      expect(land.length).toBeGreaterThan(0)
      const ray = new Raycaster()
      ray.far = 400
      const bare = []
      for (const [w, h] of [
        [412, 923],
        [923, 412],
        [860, 850],
        [1800, 900],
      ]) {
        vi.stubGlobal('innerWidth', w)
        vi.stubGlobal('innerHeight', h)
        dispatchEvent(new Event('resize'))
        for (let i = 0; i < 12; i++) {
          V.zoom = 0.5
          V.yaw = (i * Math.PI) / 6
          const way = (i * 5 * Math.PI) / 6
          finger(root, 'pointerdown', 1, 0, 0, { shiftKey: true })
          finger(root, 'pointermove', 1, 20, 0)
          finger(root, 'pointermove', 1, 9000 * Math.cos(way), 9000 * Math.sin(way))
          finger(root, 'pointercancel', 1, 0, 0)
          step(0.05)
          for (const [x, y] of [
            [-1, -1],
            [1, -1],
            [-1, 1],
            [1, 1],
          ]) {
            ray.setFromCamera(new Vector2(x, y), cam)
            if (!ray.intersectObjects(land, false).length)
              bare.push(
                `${w} by ${h}, turned ${i * 30}, ${x} ${y}, at ${V.x.toFixed(1)} ${V.z.toFixed(1)}`,
              )
          }
        }
      }
      expect(bare).toEqual([])
    }, 20_000)
  })
