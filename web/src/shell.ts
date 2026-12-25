// Puts a harness Screen on the page: the Menu control and path (H-10, H-11), the heading and the
// body; or a stall's game, full window (H-24). Keeps one game running at most.
import { APP } from './app.ts'
import { el, link } from './dom.ts'
import { format } from './router.ts'
import type { Screen } from './screens/types.ts'
import type { BuiltStall } from './stalls/registry.ts'

export interface Shell {
  show(screen: Screen, isHome: boolean): void
  /** Takes the harness off the page and gives the whole of it to the game. */
  clear(): HTMLElement
}

/** Starts a stall's game over the whole window (H-24). Returns how to stop it. */
export type Play = (root: HTMLElement, stall: BuiltStall, leave: () => void) => () => void

export function createShell(
  root: HTMLElement,
  /** How a stall game's chevron moves; main.ts passes the back stack's. */
  leave: (target: string) => void,
  play: Play,
): Shell {
  let stop: (() => void) | undefined
  const clear = (): HTMLElement => {
    stop?.()
    stop = undefined
    root.replaceChildren()
    return root
  }

  return {
    clear() {
      document.body.classList.add('mg-playing')
      return clear()
    },
    show(screen, isHome) {
      clear()
      // H-24: a stall's game fills the whole window, with no bar, path or heading over it. The
      // heading stays for screen readers and the document title.
      document.body.classList.toggle('mg-playing', !!screen.play)
      if (screen.play) {
        const heading = el('h1', { tabindex: '-1', class: 'visually-hidden' }, screen.title)
        root.append(heading)
        document.title = `${screen.title} · ${APP.name}`
        window.scrollTo(0, 0)
        heading.focus({ preventScroll: true })
        const target = screen.leaveTo ?? format({ name: 'home' })
        stop = play(root, screen.play, () => {
          leave(target)
        })
        return
      }

      const parts: Node[] = []
      if (!isHome) {
        const crumbs = el('ol', { class: 'crumbs' })
        for (const c of screen.crumbs) {
          const home = c.href === format({ name: 'home' })
          crumbs.append(el('li', {}, link(c.href, c.text, home ? { 'data-home': '' } : {})))
        }
        parts.push(
          el(
            'header',
            { class: 'bar' },
            link(format({ name: 'home' }), 'Menu', {
              class: 'menu-button',
              'data-testid': 'menu',
              'data-home': '',
            }),
            el('nav', { 'aria-label': 'Path' }, crumbs),
          ),
        )
      }
      const heading = el('h1', { tabindex: '-1' }, screen.title)
      parts.push(heading, ...screen.body)

      root.replaceChildren(...parts)
      document.title = `${screen.title} · ${APP.name}`
      window.scrollTo(0, 0)
      if (!isHome) heading.focus({ preventScroll: true })
    },
  }
}
