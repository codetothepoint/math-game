// What is read in Road Crew at the opening of a round, when it is done, and in its result.
import { expect } from 'vitest'
import { LEVELS } from '../src/stalls/shop/climb.ts'
import { ROUNDS } from '../src/stalls/road-crew/rounds.ts'
import { answer, jobOf, stand, type Size } from './road-crew-hands.ts'
import { run, type Stand } from './shop-stand.ts'

/** The bridge's two points are letters in a picture, on the card smaller than words. */
const point = (words: string): boolean => /^[AB]$/.test(words)
export const may = (a: string, b: string | null): boolean => point(a) || (b !== null && point(b))

/** What is read at the opening, when it is done, and in the result. */
export function looked(window: Size, look: (g: Stand, where: string) => void, nth: number): void {
  for (const level of LEVELS) {
    const pool = ROUNDS.pool(level)
    // The first, and another in every window.
    const other = nth % 2 ? pool.at(-1 - nth) : pool[nth + 1]
    for (const j of [jobOf(level), ...(other ? [other] : [])]) {
      const g = stand(level, window, null, j.id, true)
      look(g, `${j.id} at first`)
      g.game.stop()
      const h = stand(level, window, answer(j), j.id, true)
      look(h, `${j.id} done`)
      h.press('Open the roads')
      run(1)
      h.tap([window[0] / 2, window[1] / 2])
      run(0.3)
      expect(h.line()).toMatch(/^Yes\. /)
      look(h, `${j.id} opened`)
      h.game.stop()
    }
  }
}
