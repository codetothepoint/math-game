// The screens of specs/harness.md §1. Each returns a Screen, or null when the address names
// nothing (H-14), which the caller shows as Not found.
import { APP } from '../app.ts'
import { BUILD_INFO } from '../build-info.ts'
import {
  allStalls,
  findStall,
  findTown,
  findWorld,
  type Road,
  type Town,
  type World,
} from '../data/worlds.ts'
import { builderFor } from '../developer/builders.ts'
import { el, link } from '../dom.ts'
import { format, type Route } from '../router.ts'
import { builtStall, isBuilt } from '../stalls/registry.ts'
import { builtGame } from '../town-games/registry.ts'
import type { Context, Crumb, Screen } from './types.ts'

const HOME: Crumb = { text: 'Home', href: format({ name: 'home' }) }
const WORLDS_CRUMB: Crumb = { text: 'Worlds', href: format({ name: 'worlds' }) }

const worldHref = (world: number): string => format({ name: 'world', world })
const townHref = (world: number, town: string): string => format({ name: 'town', world, town })
const stallHref = (world: number, town: string, stall: string): string =>
  format({ name: 'stall', world, town, stall })

function worldLabel(w: World): string {
  return `World ${String(w.world)}`
}

function plural(n: number, one: string, many = `${one}s`): string {
  return `${String(n)} ${n === 1 ? one : many}`
}

function stallLinks(world: World, ids: readonly string[]): Node {
  if (ids.length === 0) return el('span', {}, 'Nothing in this world')
  const list = el('ul', { class: 'inline' })
  for (const id of ids) {
    const found = findStall(world, id)
    if (!found) continue
    list.append(el('li', {}, link(stallHref(world.world, found.town.id, id), found.stall.name)))
  }
  return list
}

function cardList(items: readonly HTMLElement[]): HTMLElement {
  return el('ul', { class: 'cards' }, ...items)
}

function card(href: string, title: string, ...lines: (string | Node | false)[]): HTMLElement {
  return el(
    'li',
    {},
    el(
      'a',
      { class: 'card', href },
      el('span', { class: 'card-title' }, title),
      ...lines.map((l) => (l === false ? null : el('span', { class: 'card-line' }, l))),
    ),
  )
}

function home(): Screen {
  return {
    title: 'Build harness',
    crumbs: [],
    body: [
      el('p', { class: 'lede' }, APP.name),
      el(
        'ul',
        { class: 'menu-list' },
        el('li', {}, link(format({ name: 'worlds' }), 'Worlds', { class: 'big-button' })),
        el('li', {}, link(format({ name: 'built' }), 'Built stalls', { class: 'big-button' })),
        el('li', {}, link(format({ name: 'about' }), 'About this build', { class: 'big-button' })),
        el(
          'li',
          {},
          link(format({ name: 'game' }), 'Back to the game', {
            class: 'big-button',
            'data-game': '',
          }),
        ),
      ),
    ],
  }
}

function worlds(ctx: Context): Screen {
  return {
    title: 'Worlds',
    crumbs: [HOME],
    body: [
      cardList(
        ctx.data.worlds.map((w) =>
          card(
            worldHref(w.world),
            `${worldLabel(w)}: ${w.grade_name}`,
            `${w.name} · ${w.map ? plural(w.map.towns.length, 'town') : 'No map yet'}`,
            plural(w.skills.length, 'skill'),
          ),
        ),
      ),
    ],
  }
}

function world(ctx: Context, n: number): Screen | null {
  const w = findWorld(ctx.data, n)
  if (!w) return null
  const crumbs = [HOME, WORLDS_CRUMB]
  if (!w.map) {
    const byDomain = new Map<string, string[]>()
    for (const s of w.skills) byDomain.set(s.domain, [...(byDomain.get(s.domain) ?? []), s.title])
    return {
      title: `${worldLabel(w)}: ${w.name}`,
      crumbs,
      body: [
        el('p', { class: 'lede' }, `${w.grade_name}. No map drafted yet.`),
        el('h2', {}, plural(w.skills.length, 'skill')),
        ...[...byDomain].flatMap(([domain, titles]) => [
          el('h3', {}, domain),
          el('ul', { class: 'plain' }, ...titles.map((t) => el('li', {}, t))),
        ]),
      ],
    }
  }
  const map = w.map
  const stalls = allStalls(w)
  const named = (id: string): Node => link(townHref(w.world, id), findTown(w, id)?.name ?? id)
  const between = (r: Road): (Node | string)[] => [named(r.from_town), ' → ', named(r.to_town)]
  return {
    title: `${worldLabel(w)}: ${w.name}`,
    crumbs,
    body: [
      el(
        'p',
        { class: 'lede' },
        `${w.grade_name} · ${plural(map.towns.length, 'town')} · ${plural(stalls.length, 'stall')} · ${String(stalls.filter((s) => s.open_on_arrival).length)} open on arrival`,
      ),
      el('h2', {}, 'Towns'),
      cardList(
        map.towns.map((t) =>
          card(
            townHref(w.world, t.id),
            t.name,
            t.subject,
            `${plural(t.stalls.length, 'stall')} · ${String(t.stalls.filter((s) => s.open_on_arrival).length)} open on arrival`,
          ),
        ),
      ),
      el('h2', {}, 'Roads'),
      el('ul', { class: 'plain roads' }, ...map.roads.map((r) => el('li', {}, ...between(r)))),
      el('h2', {}, 'What builds on another town'),
      el(
        'ul',
        { class: 'plain links' },
        ...map.links.map((r) => {
          return el(
            'li',
            {},
            ...between(r),
            el(
              'span',
              { class: 'card-line' },
              r.via
                .map(
                  (v) =>
                    `${findStall(w, v.from_stall)?.stall.name ?? v.from_stall} helps with ${findStall(w, v.to_stall)?.stall.name ?? v.to_stall}`,
                )
                .join('; '),
            ),
          )
        }),
      ),
    ],
  }
}

function town(ctx: Context, n: number, townId: string): Screen | null {
  const w = findWorld(ctx.data, n)
  const t = w && findTown(w, townId)
  if (!w?.map || !t) return null
  const roadsIn = w.map.roads.filter((r) => r.to_town === t.id)
  const roadsOut = w.map.roads.filter((r) => r.from_town === t.id)
  const roadList = (roads: typeof roadsIn, other: 'from_town' | 'to_town'): Node =>
    roads.length === 0
      ? el('p', {}, 'None')
      : el(
          'ul',
          { class: 'plain' },
          ...roads.map((r) =>
            el(
              'li',
              {},
              link(townHref(w.world, r[other]), findTown(w, r[other])?.name ?? r[other]),
            ),
          ),
        )
  return {
    title: t.name,
    crumbs: [HOME, WORLDS_CRUMB, { text: worldLabel(w), href: worldHref(w.world) }],
    body: [
      el('p', { class: 'lede' }, t.subject),
      el('p', {}, t.blurb),
      el('h2', {}, 'Stalls'),
      cardList(
        t.stalls.map((s) =>
          card(
            stallHref(w.world, t.id, s.id),
            s.name,
            s.skill_title,
            [
              s.open_on_arrival ? 'Open on arrival' : '',
              isBuilt(ctx.registry, w.world, s.id) ? 'Built' : 'Not built yet',
            ]
              .filter(Boolean)
              .join(' · '),
          ),
        ),
      ),
      ...(t.games.length === 0
        ? []
        : [
            el('h2', {}, 'Town games'),
            el(
              'ul',
              { class: 'plain', 'data-testid': 'games' },
              ...t.games.map((g) =>
                el(
                  'li',
                  {},
                  [
                    g.name,
                    g.kind,
                    g.echoes === null
                      ? 'echoes no stall'
                      : `echoes ${findStall(w, g.echoes)?.stall.name ?? g.echoes}`,
                    builtGame(ctx.games, w.world, t.id, g.id) ? 'Built' : 'Not built yet',
                  ].join(' · '),
                ),
              ),
            ),
          ]),
      el('h2', {}, 'Roads in'),
      roadList(roadsIn, 'from_town'),
      el('h2', {}, 'Roads out'),
      roadList(roadsOut, 'to_town'),
    ],
  }
}

function stallCrumbs(w: World, t: Town): Crumb[] {
  return [
    HOME,
    WORLDS_CRUMB,
    { text: worldLabel(w), href: worldHref(w.world) },
    { text: t.name, href: townHref(w.world, t.id) },
  ]
}

function stall(ctx: Context, n: number, townId: string, stallId: string): Screen | null {
  const w = findWorld(ctx.data, n)
  const found = w && findStall(w, stallId)
  if (!w || !found || found.town.id !== townId) return null
  const { town: t, stall: s } = found
  const entry = builtStall(ctx.registry, w.world, s.id)
  const built = entry !== undefined
  const fact = (term: string, value: Node | string): Node[] => [
    el('dt', {}, term),
    el('dd', {}, value),
  ]
  return {
    title: s.name,
    crumbs: stallCrumbs(w, t),
    body: [
      el('p', { class: 'lede' }, `${s.skill_title} · ${t.name}`),
      built
        ? link(format({ name: 'play', world: w.world, town: t.id, stall: s.id }), 'Play', {
            class: 'big-button',
          })
        : el('p', { class: 'status' }, 'Not built yet'),
      ...(entry ? [builderFor(s.id)(ctx.stateOf(s.id, t.id))] : []),
      el(
        'dl',
        { class: 'facts' },
        ...fact('The job', s.job),
        ...fact('The decision', s.decision),
        ...fact('Skill', el('span', {}, s.skill_title, ' ', el('code', {}, s.skill))),
        ...fact('Needs', stallLinks(w, s.needs)),
        ...fact(
          'From earlier worlds',
          s.earlier_needs.length === 0 ? 'Nothing' : plural(s.earlier_needs.length, 'skill'),
        ),
        ...fact('Leads to', stallLinks(w, s.leads_to)),
        ...fact('Open on arrival', s.open_on_arrival ? 'Yes' : 'No'),
      ),
    ],
  }
}

function play(ctx: Context, n: number, townId: string, stallId: string): Screen | null {
  const w = findWorld(ctx.data, n)
  const found = w && findStall(w, stallId)
  const entry = builtStall(ctx.registry, n, stallId)
  if (!w || !found || found.town.id !== townId || !entry) return null
  return {
    title: found.stall.name,
    crumbs: [
      ...stallCrumbs(w, found.town),
      { text: found.stall.name, href: stallHref(w.world, townId, stallId) },
    ],
    body: [],
    play: entry,
    leaveTo: stallHref(w.world, townId, stallId),
  }
}

function built(ctx: Context): Screen {
  // H-06: grouped by world, then in map order (town by town, stall by stall).
  const body: Node[] = []
  for (const w of ctx.data.worlds) {
    const rows = w.map?.towns.flatMap((t) =>
      t.stalls
        .filter((s) => isBuilt(ctx.registry, w.world, s.id))
        .map((s) => card(stallHref(w.world, t.id, s.id), s.name, t.name)),
    )
    if (rows && rows.length > 0)
      body.push(el('h2', {}, `${worldLabel(w)}: ${w.name}`), cardList(rows))
  }
  return {
    title: 'Built stalls',
    crumbs: [HOME],
    body:
      body.length === 0
        ? [el('p', {}, 'No stalls built yet. Each one shows up here as it is built.')]
        : body,
  }
}

const OFFLINE_TEXT: Record<Context['runtime']['offline'], string> = {
  ready: 'Ready to work offline',
  'not-yet': 'Not yet. Open it once more while online.',
  'off-in-dev': 'Off in development builds',
  unsupported: 'This browser cannot work offline',
}

function about(ctx: Context): Screen {
  const fact = (term: string, value: string): Node[] => [el('dt', {}, term), el('dd', {}, value)]
  return {
    title: 'About this build',
    crumbs: [HOME],
    body: [
      el(
        'dl',
        { class: 'facts' },
        ...fact('Version', BUILD_INFO.version),
        ...fact('Commit', BUILD_INFO.commit),
        ...fact('Built', BUILD_INFO.builtAt),
        ...fact('Running', ctx.runtime.installed ? 'Installed app' : 'In a browser tab'),
        ...fact('Offline', OFFLINE_TEXT[ctx.runtime.offline]),
      ),
    ],
  }
}

export function notFound(): Screen {
  return { title: 'Not found', crumbs: [HOME], body: [el('p', {}, "That page isn't here.")] }
}

export function screenFor(route: Exclude<Route, { name: 'game' }>, ctx: Context): Screen {
  switch (route.name) {
    case 'home':
      return home()
    case 'worlds':
      return worlds(ctx)
    case 'world':
      return world(ctx, route.world) ?? notFound()
    case 'town':
      return town(ctx, route.world, route.town) ?? notFound()
    case 'stall':
      return stall(ctx, route.world, route.town, route.stall) ?? notFound()
    case 'play':
      return play(ctx, route.world, route.town, route.stall) ?? notFound()
    case 'built':
      return built(ctx)
    case 'about':
      return about(ctx)
    case 'notFound':
      return notFound()
  }
}
