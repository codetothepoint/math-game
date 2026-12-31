// specs/harness.md H-13, H-14; specs/platform/web/README.md "Addresses".
import { describe, expect, it } from 'vitest'
import { format, parse, type Route } from '../../src/router.ts'

describe('parse', () => {
  it.each<[string, Route]>([
    ['', { name: 'game' }],
    ['#', { name: 'game' }],
    ['#/', { name: 'game' }],
    ['#/build', { name: 'home' }],
    ['#/worlds', { name: 'worlds' }],
    ['#/worlds/', { name: 'worlds' }],
    ['#/built', { name: 'built' }],
    ['#/about', { name: 'about' }],
    ['#/worlds/4', { name: 'world', world: 4 }],
    ['#/worlds/12', { name: 'world', world: 12 }],
    ['#/worlds/4/towns/hearthbake', { name: 'town', world: 4, town: 'hearthbake' }],
    [
      '#/worlds/4/towns/hearthbake/stalls/bakery',
      { name: 'stall', world: 4, town: 'hearthbake', stall: 'bakery' },
    ],
    [
      '#/worlds/4/towns/hearthbake/stalls/bakery/play',
      { name: 'play', world: 4, town: 'hearthbake', stall: 'bakery' },
    ],
  ])('%s', (hash, route) => {
    expect(parse(hash)).toEqual(route)
  })

  it.each([
    '#worlds',
    '#/build/more',
    '#/nope',
    '#/worlds/0',
    '#/worlds/13',
    '#/worlds/04',
    '#/worlds/4.0',
    '#/worlds/x',
    '#/worlds/4/towns',
    '#/worlds/4/stalls/bakery',
    '#/worlds/4/towns/Hearthbake',
    '#/worlds/4/towns/hearth bake',
    '#/worlds/4/towns/hearthbake/stalls',
    '#/worlds/4/towns/hearthbake/stalls/bakery/edit',
    '#/worlds/4/towns/hearthbake/stalls/bakery/play/more',
    '#/worlds/4/towns/../stalls/bakery',
  ])('%s is not found', (hash) => {
    expect(parse(hash)).toEqual({ name: 'notFound' })
  })
})

describe('format', () => {
  it.each<Route>([
    { name: 'game' },
    { name: 'home' },
    { name: 'worlds' },
    { name: 'built' },
    { name: 'about' },
    { name: 'world', world: 7 },
    { name: 'town', world: 4, town: 'compass-point' },
    { name: 'stall', world: 4, town: 'compass-point', stall: 'stained-glass' },
    { name: 'play', world: 4, town: 'compass-point', stall: 'stained-glass' },
  ])('round-trips %o', (route) => {
    expect(parse(format(route))).toEqual(route)
  })
})
