// The developer build's own part of the game's screen (specs/developer-build.md): its tag on the start menu, and its switches in
// the game's menu. Nothing but src/developer/main.ts asks for this.
import { APP } from '../app.ts'
import { el } from '../dom.ts'
import type { Developer } from '../game/game.ts'
import { format } from '../router.ts'
import css from './developer.css?inline'
import { MOST, readSwitches, switched, type Switches } from './switches.ts'
import { WORDS } from './words.ts'

export const SWITCHES_KEY = `${APP.storagePrefix}switches`

export function createDeveloper(storage: Storage | null): Developer {
  let now = readSwitches(storage?.getItem(SWITCHES_KEY) ?? null)
  const set = (change: Partial<Switches>): void => {
    now = { ...now, ...change }
    try {
      storage?.setItem(SWITCHES_KEY, JSON.stringify(now))
    } catch {
      // full or refused: they hold until the page is closed
    }
  }
  return {
    rules: (rules) => switched(rules, () => now),
    get awake() {
      return now.awake
    },
    attach({ root, changed }) {
      const sheet = new CSSStyleSheet()
      sheet.replaceSync(css)
      root.adoptedStyleSheets = [...root.adoptedStyleSheets, sheet]
      const change = (to: Partial<Switches>): void => {
        changed(() => {
          set(to)
          draw()
        })
      }
      const choices = (['all', 'earned', 'start'] as const).map((open) => {
        const b = el('button', { class: 'tune', type: 'button', role: 'radio' }, WORDS[open])
        b.addEventListener('click', () => {
          change({ open })
        })
        return { open, b }
      })
      const steps = (['lanterns', 'beacons'] as const).map((what) => {
        const by = (n: number, sign: string, name: string): HTMLButtonElement => {
          const b = el(
            'button',
            { type: 'button', 'aria-label': `${WORDS[what]}: ${name}` },
            sign,
          ) as HTMLButtonElement
          b.addEventListener('click', () => {
            change({ [what]: Math.min(MOST[what], Math.max(0, now[what] + n)) })
          })
          return b
        }
        const [less, more, count] = [by(-1, '−', 'one less'), by(1, '+', 'one more'), el('output')]
        return {
          ...{ what, less, more, count },
          row: el(
            'div',
            { class: 'row' },
            el('span', {}, WORDS[what]),
            el('div', { class: 'steps' }, less, count, more),
          ),
        }
      })
      const toggles = (['closedShop', 'awake'] as const).map((what) => {
        const b = el('button', {
          class: 'switch',
          type: 'button',
          role: 'switch',
          'aria-label': WORDS[what],
        })
        b.addEventListener('click', () => {
          change({ [what]: !now[what] })
        })
        return { what, b, row: el('div', { class: 'row' }, el('span', {}, WORDS[what]), b) }
      })
      const harness = el('a', { class: 'big small', href: format({ name: 'home' }) }, WORDS.harness)
      const what = el(
        'div',
        { class: 'tunes', role: 'radiogroup', 'aria-label': WORDS.open },
        ...choices.map((c) => c.b),
      )
      const section = el(
        'section',
        { class: 'dev', 'aria-label': WORDS.tag },
        el('h2', {}, WORDS.tag),
        el('p', {}, WORDS.about),
        what,
        ...steps.map((s) => s.row),
        ...toggles.map((t) => t.row),
        harness,
      )
      let exploring = false
      function draw(): void {
        what.hidden = exploring
        for (const { open, b } of choices) b.setAttribute('aria-checked', String(open === now.open))
        for (const { what, less, more, count, row } of steps) {
          row.hidden = exploring || now.open !== 'start'
          count.textContent = String(now[what])
          less.disabled = now[what] === 0
          more.disabled = now[what] === MOST[what]
        }
        for (const { what, b, row } of toggles) {
          row.hidden = exploring && what === 'closedShop'
          b.setAttribute('aria-checked', String(now[what]))
        }
      }
      draw()
      root.getElementById('panel')?.append(section)
      root.getElementById('title')?.append(el('p', { class: 'dev-tag' }, WORDS.tag))
      return {
        show(now) {
          section.hidden = !now.switches
          harness.hidden = !now.menu // it leaves the game, which asks for a place to come back to
          // everything is open in Explore whatever they say (DB-10)
          exploring = now.explore
          draw()
        },
      }
    },
  }
}
