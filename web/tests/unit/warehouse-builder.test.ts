// specs/harness.md H-25: the builder controls on Warehouse Floor's Stall screen.
import { describe, expect, it } from 'vitest'
import { warehouseBuilder } from '../../src/stalls/warehouse-floor/builder.ts'
import { readState } from '../../src/stalls/warehouse-floor/logic/index.ts'

describe("Warehouse Floor's builder controls", () => {
  it('start at any level, start over on a second tap, and keep a newer state aside', () => {
    const newer = '{"v":99}'
    const kept = { text: newer as string | null, aside: null as string | null }
    const node = warehouseBuilder({
      read: () => kept.text,
      write: (s) => {
        kept.text = s
      },
      setAside: (s) => {
        kept.aside = s
      },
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
    expect(kept.text).toBe(newer)
    press('builder-level-3')
    expect(kept.aside).toBe(newer)
    expect(readState(kept.text!)).toMatchObject({ level: 3, met: [1, 2] })
    press('builder-level-5')
    expect(readState(kept.text!)).toMatchObject({ level: 5, stars: 0, reachedLevel4: true })
    press('builder-start-over')
    expect(readState(kept.text!)?.level).toBe(5)
    press('builder-start-over')
    expect(readState(kept.text!)).toMatchObject({
      level: 1,
      reachedLevel4: false,
      met: [],
      lastVisitDay: null,
    })
  })
})
