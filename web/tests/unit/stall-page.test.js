// The page both of the port's stalls stand on (web/src/stalls/shared/page.js): its frames, and the focus through a lesson (TS-34,
// specs/game-flow.md GF-31).
import { afterEach, describe, expect, it, vi } from 'vitest'
import { open as dock } from '../../src/stalls/loading-dock/open.ts'
import { makePage } from '../../src/stalls/shared/page.js'
import { open as floor } from '../../src/stalls/warehouse-floor/open.ts'
import { middle, onStand, openOn } from '../canvas-stand.ts'

onStand()

describe('a stall’s page', () => {
  let page = null
  afterEach(() => page?.scope.over())

  it('goes on moving after a frame that went wrong', () => {
    let wrong = 0,
      steps = 0,
      paints = 0
    const env = { calm: true, play: () => undefined, topBar: () => undefined }
    page = makePage(document.body.appendChild(document.createElement('div')), env, {
      measure: (window) => ({ ...window, menuRight: 0, menuBottom: 0 }),
      paint: () => {
        paints++
        if (wrong === 1) throw new Error('paint')
      },
      step: () => {
        steps++
        if (wrong === 2) throw new Error('step')
        return false
      },
      keys: () => undefined,
      cancel: () => undefined,
      lesson: { pages: [], draw: () => ({}), plain: () => '', label: {} },
    })
    const frame = () => {
      const [s, p] = [steps, paints]
      page.again('live')
      try {
        vi.advanceTimersByTime(40)
      } catch {
        /* as a browser would only log it */
      }
      return [steps - s, paints - p]
    }
    page.relayout()
    vi.advanceTimersByTime(40)
    expect(frame()).toEqual([1, 1])
    for (const bad of [1, 2]) {
      wrong = bad
      frame()
      wrong = 0
      expect(frame()).toEqual([1, 1])
    }
  })

  it.each([
    ['Loading Dock', dock],
    ['Warehouse Floor', floor],
  ])(
    '%s: from the keyboard the focus goes into the lesson, through it, and back to Learn how',
    (_, open) => {
      const s = openOn({ open })
      s.key('Learn how').focus()
      s.click('Learn how')
      expect(s.focused()).toBe('Next')
      s.click('Next')
      expect(s.focused()).toBe('Next')
      // Back is gone on the first step.
      s.key('Back').focus()
      s.click('Back')
      expect(s.focused()).toBe('Next')
      s.game.back()
      expect(s.focused()).toBe('Learn how')
      // By a finger, it goes nowhere.
      s.key('Learn how').blur()
      s.tap(...middle(s.box('Learn how')))
      expect(s.names()).toContain('Close the lesson')
      expect(s.focused()).toBeUndefined()
      s.game.back()
      expect(s.focused()).toBeUndefined()
    },
  )
})
