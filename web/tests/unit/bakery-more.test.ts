// BK-131, BK-60: what could come next stands faintly beside the first card, and the opening line stays.
import { afterEach, beforeEach, expect, it } from 'vitest'
import * as part from '../../src/stalls/bakery/open.ts'
import { open, run, setUp, tidy, WINDOWS, type Stand } from '../shop-stand.ts'

beforeEach(setUp)
afterEach(tidy)
const kept = (level: number): string =>
  JSON.stringify({
    ...{ v: 1, level, climb: 0, fall: 0, run: 0, stars: 0, reachedLevel4: false, hintMisses: 0 },
    ...{ visited: true, slate: [], plusUsed: false, lastRecipe: null, lastVisitDay: '2999-01-01' },
    ...{ dayCheck: null, met: [], unfinished: null },
  })
const html = (g: Stand): string =>
  [...g.root.querySelectorAll('svg')].map((s) => s.innerHTML).join('')
const faint = (g: Stand) => ({
  plus: html(g).includes('<g opacity=".42"'),
  blank: html(g).includes('opacity=".42" stroke-dasharray="6 7"'),
})
const card = (g: Stand, name: RegExp): void => {
  g.all(name)[0]?.node.click()
  run(0.8)
}

it('BK-131: a faint plus and blank stand beside the only card, and go once there are two', () => {
  for (const window of Object.values(WINDOWS)) {
    const g = open(part, { window, kept: kept(2) })
    run(1)
    const line = 'missing measuring cups'
    const said = (): string => g.root.textContent.replace(/\s+/g, ' ')
    expect(said()).toContain('missing')
    expect(faint(g), line).toEqual({ plus: false, blank: false })
    card(g, /^Card: (?!plus)/)
    card(g, /^Empty space/)
    expect(faint(g)).toEqual({ plus: true, blank: true })
    expect(g.key('Submit').node.getAttribute('aria-disabled')).not.toBe('true')
    // A measure in hand has nowhere to go before a plus is there.
    card(g, /^Card: (?!plus)/)
    expect(faint(g)).toEqual({ plus: true, blank: false })
    expect(g.all(/^Empty space/)).toHaveLength(0)
    card(g, /^Card: (?!plus)/)
    card(g, /^Card: plus/)
    card(g, /^Put the plus here/)
    expect(faint(g)).toEqual({ plus: false, blank: false })
    card(g, /^Card: (?!plus)/)
    expect(g.all(/^Empty space/)).toHaveLength(1)
    expect(faint(g)).toEqual({ plus: false, blank: false })
    expect(said()).toContain('missing')
  }
})
