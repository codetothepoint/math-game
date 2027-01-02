// specs/harness.md H-25: the builder controls on Loading Dock's Stall screen.
import { describe, expect, it } from 'vitest'
import { dockBuilder } from '../../src/stalls/loading-dock/builder.ts'
import { readState } from '../../src/stalls/loading-dock/logic/index.ts'

describe("Loading Dock's builder controls", () => {
  it('start at levels 1 to 5, and start over on a second tap', () => {
    const kept = { text: null as string | null }
    const node = dockBuilder({
      read: () => kept.text,
      write: (s) => {
        kept.text = s
      },
      setAside: () => undefined,
    })
    const press = (id: string): void => {
      node.querySelector<HTMLElement>(`[data-testid="${id}"]`)!.click()
    }
    expect([...node.querySelectorAll('button')].map((b) => b.textContent)).toEqual([
      '1',
      '2',
      '3',
      '4',
      '5',
      'Start over',
    ])
    press('builder-level-3')
    expect(readState(kept.text!)).toMatchObject({ level: 3, met: [1, 2] })
    press('builder-level-5')
    expect(readState(kept.text!)).toMatchObject({ level: 5, stars: 0, reachedLevel4: true })
    press('builder-start-over')
    press('builder-start-over')
    expect(readState(kept.text!)).toMatchObject({
      level: 1,
      reachedLevel4: false,
      met: [],
      lastVisitDay: null,
    })
  })
})
