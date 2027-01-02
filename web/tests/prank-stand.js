// specs/town-games.md TG-32 to TG-39: what holds for every prank, whichever town it is in, tried in the town itself with no picture
// drawn (./town-stand.js). Each test file that uses this says vi.mock('three', noGraphics) itself.
import { describe, expect, it as always } from 'vitest'
import { WORLDS } from '../src/data/worlds.ts'
import { BUILT_GAMES, gamesOf } from '../src/town-games/registry.ts'
import { open, probe, run } from './town-stand.js'

/** The long ones: the light set leaves them out (specs/platform/web/README.md "Checks"). Every change that can reach a prank has it played to its end, once. */
export const inFull = always.runIf(!process.env.MG_LIGHT)

/**
 * make: the town. world, town: where it is. prank: its id. at: where AST-3R starts. wait: seconds to let the town run first.
 * steps: what a player does, from the first to the last: each an async function of { touch, tap, beep, run, probe, crew, me },
 *   touch(id) taps one of the town's games (this one if none is named), as the town does, tap(id) a person by their short name.
 *   After the last step and `ends` seconds the prank has come to its end.
 * says: what somebody must have said by then, in order, each whole or as a pattern.
 * quiet: seconds after which it gives up when left alone. stall: one to go into in the middle of it.
 */
export function prankStands(
  name,
  { make, world, town, prank, at, steps, ends = 30, says = [], quiet = 90, stall, wait = 0 },
  more,
) {
  const list = gamesOf(BUILT_GAMES, WORLDS, world, town)
  const begin = async (env = {}) => {
    const kept = {},
      heard = []
    await open(make, {
      at,
      built: [stall],
      games: {
        list,
        state: () => null,
        keep: (id, text) => (kept[id] = text),
        setAside() {},
        play: (sound) => heard.push(`(${sound})`),
      },
      ...env,
    })
    const { crew, folk, me, games } = probe(),
      days = new Map(folk.map((w) => [w, { plan: w.plan, v: w.v, x: w.x, z: w.z, face: w.face }])),
      words = []
    // everything that is said, in order, once
    let last = []
    const listen = () => {
      const now = crew.said()
      for (const w of now) if (!last.includes(w)) words.push(w)
      last = now
      // TG-35
      for (const w of now) expect(w.split(' ').length, w).toBeLessThanOrEqual(12)
    }
    const g = {
      ...{ crew, folk, me, kept, heard, words },
      probe: probe(),
      run: (secs, f) =>
        run(secs, () => {
          listen()
          f?.()
        }),
      touch(id = prank) {
        if (games.claims(id)) return
        games.get(id).live.touch(me)
      },
      tap: (id) => crew.tapped(folk.find((w) => w.id === id)),
      beep: () => crew.beep(),
      /** Everybody is going about their own day, and nothing is being said. */
      over() {
        for (const [w, was] of days) {
          expect(w.lent ?? null, `${w.id} is given back`).toBeNull()
          expect(w.plan, w.id).toBe(was.plan)
          expect(w.v, w.id).toBe(was.v)
        }
        expect(crew.busy(), 'pranks under way').toEqual([])
      },
    }
    /** And every keeper stands just where they stood, looking the way they did. */
    g.home = () => {
      for (const [w, was] of days) {
        if (was.plan || w.busy) continue
        expect(Math.hypot(w.x - was.x, w.z - was.z), `${w.id} is where they stood`).toBeLessThan(
          0.1,
        )
        expect(w.face, w.id).toBe(was.face)
      }
    }
    if (wait) await g.run(wait)
    return g
  }
  describe(name, () => {
    always(
      'TG-38, TG-39: plays to its end, and is found then and not before',
      async () => {
        const g = await begin()
        for (const step of steps) {
          expect(g.kept[prank]).toBeUndefined()
          await step(g)
        }
        for (let i = 0; i < ends && !g.kept[prank]; i++) await g.run(1)
        expect(g.kept[prank]).toBe('1')
        await g.run(2)
        // somebody may still be saying the last of it
        for (let i = 0; i < 4 && g.crew.busy().length; i++) await g.run(1)
        g.over()
        await g.run(20)
        g.home()
        let from = 0
        for (const s of says) {
          const i = g.words.findIndex((w, n) => n >= from && (s instanceof RegExp ? s.test(w) : w === s)) // prettier-ignore
          expect(i, `${s} after ${g.words.slice(0, from).join(' | ')}`).toBeGreaterThanOrEqual(0)
          from = i + 1
        }
        // and it can be played again
        await steps[0](g)
      },
      60_000,
    )

    inFull(
      'TG-36, TG-37: left alone after any step it ends by itself, AST-3R can go anywhere meanwhile, and everybody is given back',
      async () => {
        const g = await begin()
        for (let n = 1; n <= steps.length; n++) {
          for (const step of steps.slice(0, n)) await step(g)
          const { stand } = g.probe.town.stalls[stall]
          g.me.go([...stand])
          await g.run(quiet + 25)
          expect(Math.hypot(g.me.x - stand[0], g.me.z - stand[1]), `after step ${n}`).toBeLessThan(
            1.6,
          )
          g.over()
          g.home()
          g.me.x = at[0]
          g.me.z = at[1]
          g.me.path = []
        }
      },
      120_000,
    )

    inFull(
      'TG-36: going into a stall ends it at once, whatever it has come to',
      async () => {
        const g = await begin()
        for (let n = 1; n <= steps.length; n++) {
          for (const step of steps.slice(0, n)) await step(g)
          g.crew.close()
          g.over()
          expect(g.crew.said()).toEqual([])
          await g.run(3)
        }
      },
      120_000,
    )

    inFull(
      'TS-25: with less movement asked for, it plays to its end all the same',
      async () => {
        const g = await begin({ calm: true })
        for (const step of steps) await step(g)
        for (let i = 0; i < ends && !g.kept[prank]; i++) await g.run(1)
        expect(g.kept[prank]).toBe('1')
      },
      60_000,
    )
    more?.(begin)
  })
}
