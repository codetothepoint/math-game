// A stall opened from the harness and left again before its part of the app is there (specs/harness.md H-24; GF-26): nothing of it
// is touched once it is gone.
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { createSaveStore } from '../../src/game/save.ts'
import { mountStall } from '../../src/game/stall-frame.ts'
import type { Sound } from '../../src/sound/player.ts'
import type { StallModule } from '../../src/stalls/types.ts'

const failed: unknown[] = []
const note = (e: unknown): void => {
  failed.push(e)
}
beforeEach(() => {
  failed.length = 0
  process.on('unhandledRejection', note)
})
afterEach(() => {
  process.off('unhandledRejection', note)
  document.body.replaceChildren()
})
/** Plays nothing, and has nothing to stop. */
const sound = new Proxy({}, { get: () => () => () => undefined }) as Sound

for (const how of ['loads', 'fails to load'])
  it(`H-24, GF-26: a stall left before it ${how} is left in peace`, async () => {
    let [come, fail]: [(m: StallModule) => void, (e: Error) => void] = [
      () => undefined,
      () => undefined,
    ]
    const load = (): Promise<StallModule> =>
      new Promise((yes, no) => {
        ;[come, fail] = [yes, no]
      })
    const opened = vi.fn()
    const leave = mountStall(
      document.body,
      { world: 4, stall: 'bakery', load },
      { store: createSaveStore(null), sound, town: 'hearthbake', leave: vi.fn() },
    )
    await new Promise((ok) => setTimeout(ok, 20))
    leave()
    if (how === 'loads') come({ open: opened } as unknown as StallModule)
    else fail(new Error('offline'))
    await vi.dynamicImportSettled()
    await new Promise((ok) => setTimeout(ok, 20))
    expect(opened).not.toHaveBeenCalled()
    expect(failed).toEqual([])
  })
