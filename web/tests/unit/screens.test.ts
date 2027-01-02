// specs/harness.md §1 (what each screen shows), H-10/H-11 (Menu and path), H-14 (not found),
// H-20 (a registry entry makes a stall Built with Play), H-22 (the Bakery is built), H-23 and H-24
// (a stall's game fills the window, and its chevron goes to its Stall screen), H-25 (builder controls).
import { beforeEach, describe, expect, it } from 'vitest'
import { WORLDS } from '../../src/data/worlds.ts'
import { parse, type Route } from '../../src/router.ts'
import { screenFor } from '../../src/screens/screens.ts'
import type { Context } from '../../src/screens/types.ts'
import { createShell, type Play } from '../../src/shell.ts'
import { BUILT_STALLS, type BuiltStall } from '../../src/stalls/registry.ts'
import { BUILT_GAMES } from '../../src/town-games/registry.ts'
import { town, world } from '../names.ts'

const runtime = { installed: false, offline: 'not-yet' } as const
// The shipped registry by default (H-22: the Bakery is built).
const ctx = (registry: readonly BuiltStall[] = BUILT_STALLS): Context => ({
  data: WORLDS,
  registry,
  games: BUILT_GAMES,
  runtime,
  stateOf: () => ({ read: () => null, write: () => undefined, setAside: () => undefined }),
})
const never: Play = () => () => undefined
const load = (): Promise<never> => Promise.reject(new Error('not opened here'))

let root: HTMLElement
beforeEach(() => {
  document.body.innerHTML = '<main id="app"></main>'
  root = document.getElementById('app') as HTMLElement
})

function harness(hash: string): Exclude<Route, { name: 'game' }> {
  const route = parse(hash)
  if (route.name === 'game') throw new Error('that is the game')
  return route
}

function show(hash: string, c: Context = ctx()): HTMLElement {
  const route = harness(hash)
  createShell(root, () => undefined, never).show(screenFor(route, c), route.name === 'home')
  return root
}

const text = (node: HTMLElement): string => node.textContent.replace(/\s+/g, ' ')
const links = (node: HTMLElement): string[] =>
  [...node.querySelectorAll('a')].map((a) => a.getAttribute('href') ?? '')

describe('screens', () => {
  it('H-01: Home has three entries, the way back to the game, and no Menu control', () => {
    const page = show('#/build')
    expect(page.querySelector('h1')?.textContent).toBe('Build harness')
    expect(text(page)).toContain('Countless Worlds')
    expect(links(page)).toEqual(['#/worlds', '#/built', '#/about', '#/'])
    expect(page.querySelector('a[data-game]')?.textContent).toBe('Back to the game')
    expect(page.querySelector('[data-testid="menu"]')).toBeNull()
  })

  it('H-10: every other screen has Menu first, pointing Home', () => {
    for (const hash of [
      '#/worlds',
      '#/worlds/3',
      '#/worlds/4',
      '#/worlds/4/towns/hearthbake',
      '#/worlds/4/towns/hearthbake/stalls/bakery',
      '#/built',
      '#/about',
      '#/nope',
    ]) {
      const menu = show(hash).querySelector('a')
      expect(menu?.dataset['testid'], hash).toBe('menu')
      expect(menu?.getAttribute('href'), hash).toBe('#/build')
    }
  })

  it('H-02: Worlds lists all twelve, with world 4 mapped', () => {
    const page = show('#/worlds')
    expect(page.querySelectorAll('.cards li')).toHaveLength(12)
    expect(text(page)).toContain(`World 4: Grade 4${world(4).name} · 5 towns28 skills`)
    expect(text(page)).toContain(`World 3: Grade 3${world(3).name} · No map yet28 skills`)
  })

  it('H-03: World 4 shows towns and roads; World 3 shows its skills', () => {
    const w4 = show('#/worlds/4')
    expect(text(w4)).toContain('5 towns · 29 stalls · 9 open on arrival')
    expect(w4.querySelectorAll('.cards li')).toHaveLength(5)
    expect(w4.querySelectorAll('.roads li')).toHaveLength(4)
    expect(w4.querySelectorAll('.links li')).toHaveLength(4)
    expect(text(w4)).toContain(
      'Juice Stand helps with Science Fair; Juice Stand helps with Festival Planner',
    )
    const w3 = show('#/worlds/3')
    expect(w3.querySelector('h1')?.textContent).toBe(`World 3: ${world(3).name}`)
    expect(text(w3)).toContain('Grade 3. No map drafted yet.')
    expect(text(w3)).toContain('28 skills')
  })

  it('H-04: a town lists its stalls with build state and its roads', () => {
    const page = show('#/worlds/4/towns/hearthbake')
    expect(page.querySelectorAll('.cards li')).toHaveLength(8)
    expect(text(page)).toContain('BakeryWhy equivalent fractions workOpen on arrival · Built')
    expect(text(show('#/worlds/9/towns/functions'))).toContain('Not built yet')
    expect(text(show('#/worlds/4/towns/hearthbake', ctx([])))).toContain(
      'BakeryWhy equivalent fractions workOpen on arrival · Not built yet',
    )
    expect(links(page)).toContain('#/worlds/4/towns/cogsworth')
  })

  it('H-04: a town lists its games, each with its kind, its stall and whether it is built', () => {
    const list = show('#/worlds/4/towns/hearthbake').querySelector('[data-testid="games"]')
    const items = [...(list?.children ?? [])].map((li) => li.textContent)
    expect(items).toHaveLength(20)
    expect(items).toContain('Pigeon pizza · toy · echoes Pizza Counter · Built')
    expect(items).toContain('Quilt animals · puzzle · echoes Fabric Shop · Built')
    const fair = show('#/worlds/4/towns/fairgrounds').querySelector('[data-testid="games"]')
    expect(fair?.children).toHaveLength(10)
    expect(show('#/worlds/9/towns/functions').querySelector('[data-testid="games"]')).toBeNull()
  })

  it('H-05, H-11: a stall shows job, decision, links and its path', () => {
    const page = show('#/worlds/9/towns/functions/stalls/drum-machine')
    expect(text(page)).toContain('Program a beat where each bar is built from the one before.')
    expect(text(page)).toContain('Not built yet')
    expect(text(page)).toContain('w09.f.sequences-as-functions')
    expect(links(page)).toContain('#/worlds/9/towns/functions/stalls/signal-box')
    expect([...page.querySelectorAll('.crumbs a')].map((a) => a.textContent)).toEqual([
      'Home',
      'Worlds',
      'World 9',
      town('functions', 9),
    ])
    expect(page.querySelector('a.big-button')).toBeNull()
  })

  it('H-14: an unknown world, town, stall, or a stall in the wrong town is not found', () => {
    for (const hash of [
      '#/worlds/13',
      '#/worlds/3/towns/hearthbake',
      '#/worlds/4/towns/atlantis',
      '#/worlds/4/towns/hearthbake/stalls/nope',
      '#/worlds/4/towns/cogsworth/stalls/bakery',
      '#/worlds/4/towns/hearthbake/stalls/stained-glass/play',
      '#/worlds/9/towns/functions/stalls/drum-machine/play',
    ]) {
      expect(show(hash).querySelector('h1')?.textContent, hash).toBe('Not found')
    }
    // Play for a stall that is not built is not found.
    expect(
      show('#/worlds/4/towns/hearthbake/stalls/bakery/play', ctx([])).querySelector('h1')
        ?.textContent,
    ).toBe('Not found')
  })

  it('H-06, H-22: Built stalls lists the Bakery under World 4, and the Culture Room under World 9', () => {
    const page = show('#/built')
    expect([...page.querySelectorAll('h2')].map((h) => h.textContent)).toEqual([
      `World 4: ${world(4).name}`,
      `World 9: ${world(9).name}`,
    ])
    expect(text(page)).toContain(`Bakery${town('hearthbake')}`)
    expect(text(page)).toContain('Culture Room')
  })

  it('H-06: Built stalls with an empty registry says none are built', () => {
    expect(text(show('#/built', ctx([])))).toContain('No stalls built yet.')
  })

  it("H-25, BK-92: the Bakery's Stall screen has Play and the Builder controls", () => {
    const page = show('#/worlds/4/towns/hearthbake/stalls/bakery')
    expect(page.querySelector('a.big-button')?.textContent).toBe('Play')
    const builder = page.querySelector('[data-testid="builder"]')
    expect(builder?.querySelector('h2')?.textContent).toBe('Builder')
    expect(builder?.querySelectorAll('button')).toHaveLength(5)
    expect(builder?.querySelector('[data-testid="builder-stars"]')?.textContent).toBe('☆☆☆')
    // Not on a stall that is not built.
    expect(
      show('#/worlds/4/towns/hearthbake/stalls/bakery', ctx([])).querySelector('.builder'),
    ).toBeNull()
  })

  it('H-06: Built stalls are grouped by world and listed in map order', () => {
    const reg: BuiltStall[] = [
      { world: 4, stall: 'stained-glass', load },
      { world: 4, stall: 'counting-house', load },
      { world: 4, stall: 'bakery', load },
    ]
    const page = show('#/built', ctx(reg))
    expect([...page.querySelectorAll('h2')].map((h) => h.textContent)).toEqual([
      `World 4: ${world(4).name}`,
    ])
    expect([...page.querySelectorAll('.card-title')].map((t) => t.textContent)).toEqual([
      'Counting House',
      'Bakery',
      'Stained Glass',
    ])
  })

  it('H-10, H-12: Menu and the Home crumb are marked to go back home, not add an entry', () => {
    const page = show('#/worlds/4/towns/hearthbake')
    const homeLinks = [...page.querySelectorAll('a[data-home]')].map((a) => a.textContent)
    expect(homeLinks).toEqual(['Menu', 'Home'])
  })

  it('H-07: About shows version, commit, build time and running state', () => {
    const page = show('#/about')
    for (const term of ['Version', 'Commit', 'Built', 'Running', 'Offline']) {
      expect(text(page)).toContain(term)
    }
    expect(text(page)).toContain('In a browser tab')
  })

  it('H-20, H-24: a registry entry adds Built, Play, and a game over the whole window', () => {
    const entry: BuiltStall = { world: 4, stall: 'bakery', load }
    const reg = [entry]
    expect(text(show('#/worlds/4/towns/hearthbake', ctx(reg)))).toContain('Bakery')
    expect(text(show('#/built', ctx(reg)))).toContain(
      `World 4: ${world(4).name}Bakery${town('hearthbake')}`,
    )
    const page = show('#/worlds/4/towns/hearthbake/stalls/bakery', ctx(reg))
    expect(page.querySelector('a.big-button')?.getAttribute('href')).toBe(
      '#/worlds/4/towns/hearthbake/stalls/bakery/play',
    )
    let stopped = 0
    const leftTo: string[] = []
    let out = (): void => undefined
    const shell = createShell(
      root,
      (target) => {
        leftTo.push(target)
      },
      (box, stall, leave) => {
        expect(stall).toBe(entry)
        box.append('oven')
        out = leave
        return () => {
          stopped += 1
        }
      },
    )
    const play = harness('#/worlds/4/towns/hearthbake/stalls/bakery/play')
    shell.show(screenFor(play, ctx(reg)), false)
    expect(text(root)).toBe('Bakeryoven')
    // H-24: no harness bar or path over the game; the heading is for screen readers only.
    expect(root.querySelector('.bar')).toBeNull()
    expect(root.querySelector('.crumbs')).toBeNull()
    expect(root.querySelector('h1')?.classList.contains('visually-hidden')).toBe(true)
    expect(document.body.classList.contains('mg-playing')).toBe(true)
    out()
    expect(leftTo).toEqual(['#/worlds/4/towns/hearthbake/stalls/bakery'])
    shell.show(screenFor(harness('#/build'), ctx(reg)), true)
    expect(stopped).toBe(1)
    expect(document.body.classList.contains('mg-playing')).toBe(false)
  })

  it('GF-01: the game gets the whole page, with nothing of the harness left on it', () => {
    const shell = createShell(root, () => undefined, never)
    shell.show(screenFor(harness('#/build'), ctx()), true)
    expect(shell.clear()).toBe(root)
    expect(root.childNodes).toHaveLength(0)
    expect(document.body.classList.contains('mg-playing')).toBe(true)
  })
})
