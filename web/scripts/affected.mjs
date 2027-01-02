// Which tests a change can affect (specs/platform/web/README.md "Checks"). Plain reading of the files: who imports whom, and which
// files outside the code a test names. Where that can't tell, the answer is every test.
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { basename, dirname, join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'

export const WEB = join(dirname(fileURLToPath(import.meta.url)), '..')
const ROOT = join(WEB, '..')
const UNIT = 'web/tests/unit/'

/** The tests of what every part of the game stands on: they run for every change to it. */
export const CORE = [
  'address', 'art', 'calculator', 'check-published', 'checks', 'closed', 'developer', 'equation', 'galaxy', 'game', 'game-towns',
  'nav', 'notepad', 'offer', 'open', 'people', 'registry', 'router', 'save', 'screens', 'shader-notes', 'sound',
  'stall-frame', 'stall-signals', 'town-store', 'trail', 'worlds',
] // prettier-ignore
/** A file that this many test files or fewer depend on is a part of its own, and they are run whole. */
export const FEW = 24

/** An `import type` brings nothing in: the type check is what looks at those. */
const TYPES = /^(?:import|export) type\b[^'"]*from\s*['"][^'"]+['"]/gm
const IMPORTED = /(?:\bfrom|\bimport|\bnew URL\()\s*['"](\.{1,2}\/[^'"]+)['"]/g
const LAZY = /\bimport\(\s*['"](\.{1,2}\/[^'"]+)['"]\s*\)/g
/** As a test that reads a file names it: from `web/`, where the tests run. */
const READ = /['"`]((?:\.\.\/)?[\w.-]+(?:\/[\w.-]+)+\.\w+)['"`]/g
const NAMED = /(?:\.\.\/)+((?:specs|web)\/[\w./-]+\.\w+)/g
/** They bring in every stall, game or town there is, each when it is asked for: that says nothing of who asks for which. */
const LOADERS = /^web\/src\/(stalls\/registry|town-games\/registry|game\/worlds)\.ts$/

/** What a file brings in, by paths from the top of the repository. */
function brings(path) {
  const text = readFileSync(join(ROOT, path), 'utf8').replace(TYPES, '')
  const near = (how) =>
    [...text.matchAll(how)].map((m) => join(dirname(path), m[1].replace(/\?.*$/, '')))
  const there = (p) => existsSync(join(ROOT, p)) && statSync(join(ROOT, p)).isFile()
  const lazy = near(LAZY).filter(there)
  const read = path.startsWith('web/tests/')
    ? [...text.matchAll(READ)].map((m) => join('web', m[1]))
    : []
  const at = [...near(IMPORTED), ...[...text.matchAll(NAMED)].map((m) => m[1]), ...read].filter(
    there,
  )
  return LOADERS.test(path) ? { at, later: lazy } : { at: [...at, ...lazy], later: [] }
}

/** For each file, the test files that bring it in, and those that only could, through one of the lists of all there is. */
export function readTests() {
  const known = new Map()
  const of = (path) => {
    if (!known.has(path))
      known.set(path, /\.(ts|js|mjs)$/.test(path) ? brings(path) : { at: [], later: [] })
    return known.get(path)
  }
  const users = new Map()
  const mayUse = new Map()
  const files = readdirSync(join(ROOT, UNIT)).filter((f) => /\.test\.(ts|js)$/.test(f))
  const add = (map, path, file) => map.set(path, [...(map.get(path) ?? []), file])
  for (const file of files) {
    const sure = new Set([UNIT + file])
    for (const path of sure) for (const next of of(path).at) sure.add(next)
    const all = new Set(sure)
    for (const path of all) for (const next of [...of(path).at, ...of(path).later]) all.add(next)
    for (const path of all) add(sure.has(path) ? users : mayUse, path, file)
  }
  return { files, users, mayUse }
}

/** Nothing of the game is made from these. What a test reads of them still brings that test. */
const APART = [
  /^(core|engines|identity|ui|app|gradle|docs|\.claude|\.github|tools)\//,
  /^[^/]+$/, // at the top: the license, the README, CLAUDE.md, the Android build
  /^web\/(published|moved)\//,
  /^web\/(\.prettier\w*|eslint\.config\.js|\.gitignore)$/,
]
/** What only a browser can run: the files that start the app, and what talks to the phone. And types, which the type check is for. */
const NO_UNIT = [
  /^web\/src\/((developer\/)?main|players|vite-env\.d)\.ts$/,
  /^web\/src\/platform\//,
  /\.d\.ts$/,
]
const EVERYTHING = [
  /^web\/(package(-lock)?\.json|vite\.config\.ts|tsconfig[\w.]*\.json|scripts\/shader-notes\.ts)$/,
  /^web\/tests\/(lazy-html\.ts|light-runner\.ts|names-of-tests\.ts|unit\/slow\.json)$/,
]
/** What every browser test stands on. */
const EVERY_BROWSER = /^web\/(playwright\.config\.ts|tests\/e2e\/(phone\.ts|serve\.mjs))$/

const idOf = (path) => basename(path).replace(/^w\d\d-/, '').replace(/\.\w+$/, '') // prettier-ignore

/**
 * @param changed paths from the top of the repository
 * @returns whole: test files to run with every case. light: test files to run without the long ones. browser: the tags of the
 *   browser tests to run, `every` for all of them, or null for none. specs: the files of browser tests that changed themselves.
 */
export function affected(changed, { files, users, mayUse } = readTests(), worlds = readWorlds()) {
  const whole = new Set()
  const light = new Set()
  const tags = new Set()
  const specs = new Set()
  let plays = false
  let every = false
  for (const path of changed) {
    if (EVERYTHING.some((r) => r.test(path))) {
      for (const f of files) light.add(f)
      plays = true
      tags.add('harness').add('developer')
      continue
    }
    const mine = [...(users.get(path) ?? [])]
    if (APART.some((r) => r.test(path))) {
      for (const f of mine) whole.add(f)
      continue
    }
    if (path.startsWith('specs/')) {
      const id = idOf(path)
      if (path.endsWith('.md')) mine.push(...files.filter((f) => f.startsWith(id)))
      for (const f of mine) light.add(f)
      if (path === 'specs/worlds/generated/worlds.json') plays = true
      continue
    }
    if (path.startsWith('web/scripts/')) {
      for (const f of mine) whole.add(f)
      continue
    }
    if (EVERY_BROWSER.test(path)) {
      plays = true
      every = true
      continue
    }
    if (path.startsWith('web/tests/')) {
      if (!path.startsWith('web/tests/e2e/'))
        for (const f of mine) (mine.length > FEW ? light : whole).add(f)
      if (/^web\/tests\/e2e\/[\w.-]+\.spec\.ts$/.test(path)) specs.add(path)
      if (path.startsWith('web/tests/e2e/') || path === 'web/tests/names.ts') plays = true
      continue
    }
    plays = true
    for (const tag of tagsOf(path, worlds)) tags.add(tag)
    const maybe = mayUse.get(path) ?? []
    for (const f of maybe) light.add(f)
    if (mine.length > 0) for (const f of mine) (mine.length > FEW ? light : whole).add(f)
    // Code that no test seems to bring in: more likely this file can't follow how.
    else if (
      maybe.length === 0 &&
      /^web\/src\/.*\.(ts|js)$/.test(path) &&
      !NO_UNIT.some((r) => r.test(path))
    )
      for (const f of files) light.add(f)
  }
  if (plays)
    for (const name of CORE) for (const f of files) if (f.startsWith(`${name}.test.`)) light.add(f)
  for (const f of whole) light.delete(f)
  return {
    whole: [...whole].sort(),
    light: [...light].sort(),
    browser: !plays ? null : every ? ['every'] : ['light', ...[...tags].sort()],
    specs: [...specs].sort(),
  }
}

export function readWorlds() {
  return JSON.parse(readFileSync(join(ROOT, 'specs/worlds/generated/worlds.json'), 'utf8')).worlds
}
/** The browser tests of a part of the game, beside the light ones, by the tags in their names. */
function tagsOf(path, worlds) {
  const [, , part = '', id = ''] = path.split('/')
  const towns = worlds.flatMap((w) => w.map?.towns ?? [])
  if (part === 'stalls' && towns.some((t) => t.stalls.some((s) => s.id === id))) return [id]
  const everyTown = towns.filter((t) => t.games.length > 0).map((t) => t.id)
  // What is in no town's folder is what every town is made of, and the maps.
  if (part === 'places')
    return towns.some((t) => t.id === id)
      ? [id]
      : id === 'town'
        ? ['travel', ...everyTown]
        : ['travel']
  if (part === 'town-games') {
    const its = towns.filter((t) => t.games.some((g) => g.id === id)).map((t) => t.id)
    return its.length > 0 ? its : everyTown
  }
  if (part === 'game') return ['travel', 'developer']
  if (part === 'tools') return ['tools']
  if (path.startsWith('web/sw/') || part === 'platform') return ['harness', 'developer']
  if (
    /^web\/(src\/[\w.-]+$|index\.html$|public\/|developer\/)/.test(path) ||
    ['screens', 'data', 'developer', 'sound'].includes(part)
  )
    return ['harness', 'developer']
  return []
}

/**
 * Which browser tests of a file changed, as a pattern for each one's name; null where something that they share did, so that it can
 * be any of them.
 * @param text the file as it is now, formatted as all of them are
 * @param lines the numbers of the lines that are new, from 1
 * @param gone the numbers of the lines after which others went
 */
export function changedTests(text, lines, gone = []) {
  const all = text.split('\n')
  const blank = (line) => /^\s*(\/\/.*)?$/.test(all[line - 1] ?? '')
  /** The test that a line stands in: its name, its first line and its last. */
  const around = (line) => {
    let from = line
    while (from > 0 && !/^ *(test|eachFold)\((['`]|$)/.test(all[from - 1])) from--
    if (from === 0) return null
    const edge = /^ */.exec(all[from - 1])[0]
    let to = from + 1
    while (to < all.length && !all[to - 1].startsWith(`${edge})`) && !all[to - 1].startsWith(`${edge}})`)) to++ // prettier-ignore
    const name = /^\s*(?:test|eachFold)\(\s*(['`])(.*?)\1,/.exec(
      all.slice(from - 1, from + 2).join('\n'),
    )?.[2]
    return name && line <= to ? { name, from, to } : null
  }
  const found = new Set()
  for (const line of lines)
    if (!blank(line)) {
      const test = around(line)
      if (!test) return null
      found.add(test.name)
    }
  for (const line of gone) {
    const test = around(line)
    if (!test || line >= test.to) return null // what went stood between the tests
    found.add(test.name)
  }
  const exactly = (part) => part.replace(/[\\^$.*+?()[\]{}|]/g, '\\$&')
  return [...found].map((name) => name.split(/\$\{[^}]*\}/).map(exactly).join('.*')) // prettier-ignore
}

// node scripts/affected.mjs path...: says what those would run. --core: the tests that run for every change.
const told = process.argv[1] === fileURLToPath(import.meta.url) ? process.argv.slice(2) : []
if (told[0] === '--core') console.log(CORE.map((name) => `tests/unit/${name}.test`).join(' '))
else if (told.length > 0)
  console.log(
    JSON.stringify(affected(told.map((p) => relative(ROOT, join(process.cwd(), p)))), null, 1),
  )
