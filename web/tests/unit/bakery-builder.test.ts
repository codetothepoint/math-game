// specs/stalls/w04-bakery.md BK-91, BK-92; specs/harness.md H-25: the builder controls on the Bakery's Stall screen.
import { describe, expect, it } from 'vitest'
import { bakeryBuilder } from '../../src/stalls/bakery/builder.ts'
import { readState } from '../../src/stalls/bakery/logic/index.ts'

function setup(text: string | null) {
  const kept = { text, aside: null as string | null }
  const node = bakeryBuilder({
    read: () => kept.text,
    write: (state) => {
      kept.text = state
    },
    setAside: (state) => {
      kept.aside = state
    },
  })
  const press = (id: string): void => {
    node.querySelector<HTMLElement>(`[data-testid="${id}"]`)!.click()
  }
  return { kept, press, node }
}

describe('the builder controls', () => {
  it('start at any level the build has, on the state there is', () => {
    const { kept, press, node } = setup(null)
    expect([...node.querySelectorAll('button')].map((b) => b.textContent)).toEqual([
      '1',
      '2',
      '4',
      '5',
      'Start over',
    ])
    press('builder-level-5')
    expect(readState(kept.text!)?.level).toBe(5)
    expect(kept.aside).toBeNull()
  })

  it('start over only on a second tap', () => {
    const { kept, press } = setup(null)
    press('builder-level-4')
    press('builder-start-over')
    expect(readState(kept.text!)?.level).toBe(4)
    press('builder-start-over')
    expect(readState(kept.text!)?.level).toBe(1)
  })

  it('BK-91: keep aside a state from a newer build before they replace it', () => {
    const newer = '{"v":99,"level":4,"stars":3}'
    const { kept, press } = setup(newer)
    expect([kept.text, kept.aside]).toEqual([newer, null])
    press('builder-level-2')
    expect(kept.aside).toBe(newer)
    expect(readState(kept.text!)?.level).toBe(2)
  })
})
