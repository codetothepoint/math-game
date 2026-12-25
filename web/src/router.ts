// Addresses <-> screens (specs/harness.md H-13, H-14; specs/platform/web/README.md "Addresses").
// parse() reads the shape of an address; resolve() checks it against the world data.

export type Route =
  /** The game itself (GF-01). */
  | { readonly name: 'game' }
  /** The build harness's Home (H-01). */
  | { readonly name: 'home' }
  | { readonly name: 'worlds' }
  | { readonly name: 'world'; readonly world: number }
  | { readonly name: 'town'; readonly world: number; readonly town: string }
  | {
      readonly name: 'stall'
      readonly world: number
      readonly town: string
      readonly stall: string
    }
  | { readonly name: 'play'; readonly world: number; readonly town: string; readonly stall: string }
  | { readonly name: 'built' }
  | { readonly name: 'about' }
  | { readonly name: 'notFound' }

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/
const WORLD = /^(?:[1-9]|1[0-2])$/

export function parse(hash: string): Route {
  const path = hash.replace(/^#/, '')
  if (path === '' || path === '/') return { name: 'game' }
  if (!path.startsWith('/')) return { name: 'notFound' }
  const parts = path.slice(1).replace(/\/$/, '').split('/')
  const [a, w, b, town, c, stall, d, ...rest] = parts
  if (rest.length > 0) return { name: 'notFound' }
  if (parts.length === 1) {
    if (a === 'build') return { name: 'home' }
    if (a === 'worlds') return { name: 'worlds' }
    if (a === 'built') return { name: 'built' }
    if (a === 'about') return { name: 'about' }
    return { name: 'notFound' }
  }
  if (a !== 'worlds' || w === undefined || !WORLD.test(w)) return { name: 'notFound' }
  const world = Number(w)
  if (parts.length === 2) return { name: 'world', world }
  if (b !== 'towns' || town === undefined || !SLUG.test(town)) return { name: 'notFound' }
  if (parts.length === 3) return { name: 'notFound' }
  if (parts.length === 4) return { name: 'town', world, town }
  if (c !== 'stalls' || stall === undefined || !SLUG.test(stall) || parts.length === 5) {
    return { name: 'notFound' }
  }
  if (parts.length === 6) return { name: 'stall', world, town, stall }
  if (d === 'play') return { name: 'play', world, town, stall }
  return { name: 'notFound' }
}

export function format(route: Route): string {
  switch (route.name) {
    case 'game':
      return '#/'
    case 'home':
      return '#/build'
    case 'worlds':
      return '#/worlds'
    case 'world':
      return `#/worlds/${String(route.world)}`
    case 'town':
      return `#/worlds/${String(route.world)}/towns/${route.town}`
    case 'stall':
      return `#/worlds/${String(route.world)}/towns/${route.town}/stalls/${route.stall}`
    case 'play':
      return `#/worlds/${String(route.world)}/towns/${route.town}/stalls/${route.stall}/play`
    case 'built':
      return '#/built'
    case 'about':
      return '#/about'
    case 'notFound':
      return '#/not-found'
  }
}
