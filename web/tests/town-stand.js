// specs/towns-and-stalls.md TS-25, TS-43 to TS-47, and specs/game-flow.md GF-07: every town at play, with no picture drawn and a
// clock the test turns. The same must hold in each of them.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
/** For vi.mock('three'): everything but the graphics chip. */
export const noGraphics = async (real) => ({
  ...(await real()),
  WebGLRenderer: class {
    shadowMap = {}
    capabilities = { maxTextureSize: 1024 }
    info = {}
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
const run = async (seconds, f) => {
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
const open = async (make, { built = [], at = null, ...env } = {}) => {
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
    isBusy: () => false,
    ...env,
  })
  await run(0.2)
  return host.shadowRoot
}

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
afterEach(() => {
  town?.stop()
  town = null
  vi.useRealTimers()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

/** What holds in every town. behindADoor, inTheOpen: one stall of each sort, by its door and by its id. */
export const atPlay = (name, { make, behindADoor, inTheOpen }) =>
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

    it('TS-25, GF-07: AST-3R goes to every stall there is, in at a door that is built, and out again', async () => {
      const [door, stall] = behindADoor
      const root = await open(make, { built: [stall] })
      const { me, visit } = town.probe
      const before = [me.x, me.z]
      visit(door)
      await run(25)
      expect(said).toContain(`open ${stall}`)
      expect(town.where().stall).toBe(stall)
      expect(root.getElementById('card').hidden).toBe(true)
      void town.leaveStall()
      await run(8)
      expect(said).toContain(`stop ${stall}`)
      expect(town.where().stall).toBe(null)
      expect(town.busy()).toBe(false)
      expect(Math.hypot(me.x - before[0], me.z - before[1])).toBeGreaterThan(3)
    }, 20_000)

    it('GF-07: the keeper of a stall that isn’t built yet greets AST-3R and says so', async () => {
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
    }, 20_000)

    it('GF-28: a stall out in the open opens once it is built, and gives the town back', async () => {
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
    }, 20_000)

    it('TS-25: a stall asked for while AST-3R is still coming out of another is where it goes next', async () => {
      const [door, first] = behindADoor
      const [, second] = inTheOpen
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

    it('TS-54: moved however far, the view stays in the town; a small slip goes back by itself', async () => {
      const root = await open(make)
      const { V, G } = town.probe
      await run(4)
      await swipe(root, 22, 0)
      await run(2)
      expect(V.free).toBe(false)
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
        expect(V.x).toBeGreaterThanOrEqual(Math.min(...xs))
        expect(V.x).toBeLessThanOrEqual(Math.max(...xs))
        expect(V.z).toBeGreaterThanOrEqual(Math.min(...zs))
        expect(V.z).toBeLessThanOrEqual(Math.max(...zs))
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
          const p = onScreen(x, 1, z)
          await swipe(root, V.W / 2 - p.x, V.H / 2 - p.y)
        }
      }
      await look()
      const there = lies(town.probe)
      expect(apart(there, [x, z])).toBeLessThan(2)
      expect(back.hidden).toBe(false)
      const p = onScreen(x, 0.1, z)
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
  })
