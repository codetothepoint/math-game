// Puts a Screen on the page: the Menu control and path (H-10, H-11), the heading, the body, and a
// stall's game when there is one. Keeps one game running at most.
import { APP } from './app.ts'
import { el, link } from './dom.ts'
import { format } from './router.ts'
import type { Screen } from './screens/types.ts'

export interface Shell {
  show(screen: Screen, isHome: boolean): void
}

export function createShell(root: HTMLElement): Shell {
  let stop: (() => void) | undefined

  return {
    show(screen, isHome) {
      stop?.()
      stop = undefined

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
      const stage = screen.mount ? el('div', { class: 'stage' }) : null
      if (stage) parts.push(stage)

      root.replaceChildren(...parts)
      document.title = isHome ? APP.name : `${screen.title} · ${APP.name}`
      window.scrollTo(0, 0)
      if (!isHome) heading.focus({ preventScroll: true })
      if (stage && screen.mount) stop = screen.mount(stage)
    },
  }
}
