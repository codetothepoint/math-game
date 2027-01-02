// specs/game-flow.md GF-03, GF-04, GF-20 to GF-24, GF-26: what the game says, and what its menu holds.
import { beforeEach, describe, expect, it } from 'vitest'
import { makeScope, type Scope } from '../../src/drawing/scope.js'
import { BAR_HTML, createBar, type Bar } from '../../src/game/bar.ts'
import { GAME_HTML } from '../../src/game/game.ts'
import { TUNES } from '../../src/sound/clips.ts'
import type { Change, Sound } from '../../src/sound/player.ts'
import { DEFAULTS, type SoundSettings } from '../../src/sound/settings.ts'

const FORBIDDEN =
  /\b(wrong|incorrect|fail(ed|ure)?|score|points?|percent|timer?|test|quiz|level|round)\b|%/i
const textOf = (html: string): string => {
  const box = document.createElement('div')
  box.innerHTML = html
  return box.textContent
}

describe('the words round the places', () => {
  it('are the spec’s', () => {
    const text = textOf(GAME_HTML)
    for (const words of [
      'New',
      'Resume',
      'Explore',
      'Start a new game?',
      'Your saved game will be gone.',
      'Keep my game',
      'Start new',
      'Try again',
    ])
      expect(text).toContain(words)
    expect(text).not.toMatch(FORBIDDEN)
  })

  it('GF-04: Keep my game comes first', () => {
    const text = textOf(GAME_HTML)
    expect(text.indexOf('Keep my game')).toBeLessThan(text.indexOf('Start new'))
  })
})

describe('the top bar and the menu', () => {
  let scope: Scope
  let bar: Bar
  let settings: SoundSettings
  let changes: [string, Change][]
  let ups: number
  let through: number
  let passes: boolean
  const $ = (q: string): HTMLElement => scope.root.querySelector<HTMLElement>(q)!
  const touch = (q: string): void => {
    for (const type of ['pointerdown', 'pointerup', 'click'])
      $(q).dispatchEvent(new Event(type, { bubbles: true, composed: true }))
  }

  beforeEach(() => {
    document.body.innerHTML = '<div id="host"></div>'
    settings = DEFAULTS
    changes = []
    ups = through = 0
    passes = false
    scope = makeScope(
      document.getElementById('host')!,
      '',
      `<button id="under"></button>${BAR_HTML}`,
    )
    const sound: Sound = {
      play: () => undefined,
      get: () => settings,
      change: (group, to) => {
        changes.push([group, to])
      },
      music: () => 'playing',
      watch: () => () => undefined,
      begin: () => undefined,
      rest: () => undefined,
    }
    bar = createBar(scope, sound, {
      up: () => {
        ups++
        bar.close()
      },
      opened: () => undefined,
      passes: () => passes,
    })
    $('#under').addEventListener('click', () => through++)
    bar.show({ up: 'Back to town', menu: true })
  })

  it('GF-24: the button opens the panel and closes it again', () => {
    touch('#menu')
    expect([bar.open, $('#menu').getAttribute('aria-expanded')]).toEqual([true, 'true'])
    touch('#menu')
    expect(bar.open).toBe(false)
  })

  it('GF-24: a touch outside closes it, and in a stall also does what it would have done', () => {
    touch('#menu')
    touch('#under')
    expect([bar.open, through]).toEqual([false, 0])
    touch('#under')
    expect(through).toBe(1)
    passes = true
    touch('#menu')
    touch('#under')
    expect([bar.open, through]).toEqual([false, 2])
  })

  it('GF-22, GF-24: with the menu open the chevron is told once, and closes it', () => {
    touch('#menu')
    touch('#up')
    expect([bar.open, ups]).toEqual([false, 1])
  })

  it('GF-23, GF-24: Sound everywhere, About on the start menu only, and nothing of the play', () => {
    touch('#menu')
    const heads = (): string[] =>
      [...scope.root.querySelectorAll<HTMLElement>('#panel section')]
        .filter((s) => !s.hidden)
        .map((s) => s.querySelector('h2')!.textContent)
    expect(heads()).toEqual(['Sound'])
    bar.show({ up: null, menu: true, about: true })
    expect(heads()).toEqual(['Sound', 'About'])
    expect($('.about:not([hidden])').textContent).toMatch(
      /Version .*© 2026–2027 Scott Flesher\. All rights reserved\.$/,
    )
    expect(scope.root.querySelector('#panel a')).toBeNull() // nothing of it leads out of the game (ADR 0011)
    expect($('#panel').textContent).not.toMatch(/Learn|hint|Next|Submit|three/i)
  })

  it('TS-40: five tunes and Off, and picking a tune turns the music on', () => {
    touch('#menu')
    const tunes = [...scope.root.querySelectorAll<HTMLElement>('[role=radio]')]
    expect(tunes.map((t) => t.textContent)).toEqual([...TUNES.map((t) => t.name), 'Off'])
    tunes[5]!.click()
    tunes[2]!.click()
    expect(changes).toEqual([
      ['music', { on: false }],
      ['music', { tune: TUNES[2]!.id, on: true }],
    ])
  })
})
