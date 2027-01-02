// The checks of a change (specs/platform/web/README.md "Checks").
//
//   npm run check        the light set: what every change passes before it is merged, and what every release has passed. The
//                        static checks, the build, the unit tests that the change can affect, and a short browser run.
//   npm run full-check   every test there is. Only when the owner asks for it.
//
//   --since=REF          what the change is measured from (the light set): where this branch left origin/main, if not given
//   MG_CHROMIUM=PATH     the browser to use where Playwright can't download its own
//   MG_E2E_WORKERS=N     how many browser tests go side by side
//
// At the end comes a record for the pull request.
import { execFileSync, spawn } from 'node:child_process'
import {
  createWriteStream,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { basename, dirname, join } from 'node:path'
import { affected, changedTests, WEB } from './affected.mjs'

const FULL = process.argv.includes('--full')
const ROOT = join(WEB, '..')
const OUT = join(WEB, 'node_modules/.cache/mg-check') // each part's own words, for when one fails
const git = (...args) => execFileSync('git', args, { cwd: ROOT, encoding: 'utf8' }).trim()
const lines = (text) => text.split('\n').filter(Boolean)
const given = process.argv.find((a) => a.startsWith('--since='))?.slice('--since='.length)

/** What the change is: since it left main, with what isn't committed yet. */
function changes() {
  if (!given) git('fetch', '--quiet', 'origin', 'main')
  const from = git('merge-base', given ?? 'FETCH_HEAD', 'HEAD')
  const main = git('rev-parse', given ?? 'FETCH_HEAD')
  return {
    from,
    behind: main !== from,
    files: [
      // a file that went, or that has another name now, can be missed by what it was to
      ...lines(git('diff', '--name-only', '--no-renames', from)),
      ...lines(git('ls-files', '--others', '--exclude-standard')),
    ],
  }
}

/** What a test run says it did. */
function counts(text) {
  const line = /^\s*Tests\s+(.*)$/m.exec(text)?.[1] // vitest: "Tests  2 skipped | 1234 passed (1236)"
  const found = line
    ? [...line.matchAll(/(\d+) (passed|failed)/g)]
    : [...text.matchAll(/^\s+(\d+) (passed|flaky|failed|did not run)\b/gm)] // Playwright
  return found.map(([, n, what]) => `${n} ${what}`).join(', ')
}
const spent = (since) => {
  const s = Math.round((Date.now() - since) / 1000)
  return s < 60 ? `${s} s` : `${Math.floor(s / 60)} min ${s % 60} s`
}

/** Runs one command, its words in a file of their own. `tests`: it has to say that some passed. */
function run(name, command, args, { env = {}, tests = false, cwd = WEB } = {}) {
  const started = Date.now()
  const log = join(OUT, `${name.replaceAll(/[^\w]+/g, '-')}.txt`)
  return new Promise((done) => {
    const file = createWriteStream(log)
    const child = spawn(command, args, { cwd, env: { ...process.env, NO_COLOR: '1', ...env } })
    child.stdout.pipe(file, { end: false })
    child.stderr.pipe(file, { end: false })
    child.on('error', (error) => file.write(String(error)))
    child.on('close', (code) => {
      file.end(() => {
        const text = readFileSync(log, 'utf8')
        const said = tests ? counts(text) : ''
        const ok = code === 0 && (!tests || /\b[1-9]\d* passed/.test(said))
        console.log(
          `${ok ? 'passed' : 'FAILED'}  ${name}${said && `: ${said}`}  (${spent(started)})`,
        )
        if (!ok) console.log(`${text.split('\n').slice(-40).join('\n')}\n(all of it: ${log})`)
        done({ name, ok, said })
      })
    })
  })
}
const npm = (script) => run(script, 'npm', ['run', script])
/** GitHub looks over every file again (.github/workflows/web.yml), so here it is those of the change, unless a rule changed. */
function tidy() {
  const mine = FULL
    ? []
    : change.files.filter((f) => f.startsWith('web/') && existsSync(join(ROOT, f))).map((f) => f.slice(4)) // prettier-ignore
  if (FULL || mine.some((f) => /^(eslint|\.prettier|package|tsconfig)/.test(f)))
    return [npm('lint'), npm('format:check')]
  const code = mine.filter((f) => /\.(ts|js|mjs)$/.test(f))
  return [
    ...(has(code) ? [run('lint', 'npx', ['eslint', '--no-warn-ignored', ...code])] : []),
    ...(has(mine) ? [run('format:check', 'npx', ['prettier', '--check', '--ignore-unknown', ...mine])] : []), // prettier-ignore
  ]
}
const has = (list) => list.length > 0
const units = (name, files, light) =>
  run(name, 'npx', ['vitest', 'run', ...files.map((f) => `tests/unit/${f}`)], {
    tests: true,
    env: light ? { MG_LIGHT: '1' } : {},
  })
const browser = (name, args) => run(name, 'npx', ['playwright', 'test', ...args], { tests: true, env: { CI: '1' } }) // prettier-ignore
/** The curriculum that the game is built from is made from the specs: that it was made again after they changed. */
const MADE = 'specs/curriculum/generated/curriculum.json'
const SPECS = ['recipes.py', 'test_mastery.py', 'worlds.py --check', 'test_worlds.py'].map((t) => `python3 tools/${t}`) // prettier-ignore
async function specs() {
  const all = readdirSync(join(ROOT, dirname(MADE))).map((f) => join(ROOT, dirname(MADE), f))
  const before = new Map(all.map((f) => [f, readFileSync(f)]))
  const undated = () => readFileSync(join(ROOT, MADE), 'utf8').replace(/^.*"generated":.*$/m, '')
  const was = undated()
  const result = await run('specs', 'sh', ['-c', ['python3 tools/curriculum.py', ...SPECS].join(' && ')], { cwd: ROOT }) // prettier-ignore
  const current = undated() === was
  for (const [f, held] of before) writeFileSync(f, held)
  if (!current) console.log(`FAILED  ${MADE} is out of date: run python3 tools/curriculum.py`)
  return { ...result, ok: result.ok && current }
}

/** The browser tests that this change asks for, as one pattern: by their marks, and those that changed themselves. */
function which() {
  if (todo.browser.includes('every')) return '.'
  const own = todo.specs.flatMap((path) => {
    if (!existsSync(join(ROOT, path))) return []
    const text = readFileSync(join(ROOT, path), 'utf8')
    const file = [basename(path).replaceAll('.', '\\.')] // its name is a part of each test's
    if (git('ls-files', path) === '' || git('diff', '--name-only', '--diff-filter=A', change.from, '--', path) !== '') return file // prettier-ignore
    const diff = git('diff', '-U0', change.from, '--', path)
    const hunks = [...diff.matchAll(/^@@ \S+ \+(\d+)(?:,(\d+))? @@/gm)].map(([, at, n = '1']) => [Number(at), Number(n)]) // prettier-ignore
    const lines = hunks.flatMap(([at, n]) => Array.from({ length: n }, (_, i) => at + i))
    const gone = hunks.filter(([, n]) => n === 0).map(([at]) => at)
    return changedTests(text, lines, gone) ?? file
  })
  return [`@(${todo.browser.join('|')})\\b`, ...own].join('|')
}

const began = Date.now()
const now = git('rev-parse', 'HEAD')
const state = git('status', '--porcelain')
const held = git('diff', 'HEAD') // what those changes are
const change = FULL ? null : changes()
const todo = change && affected(change.files)
rmSync(OUT, { recursive: true, force: true })
mkdirSync(OUT, { recursive: true })

const plays = FULL || todo.browser !== null
const inWeb = FULL || change.files.some((f) => f.startsWith('web/'))
const STAGES = [
  () => [
    ...(FULL || change.files.some((f) => /^(specs|tools)\//.test(f)) ? [specs()] : []),
    ...(inWeb ? tidy() : []),
    ...(inWeb || plays ? [npm('build')] : []),
  ],
  () => (inWeb || plays ? [npm('build:next'), npm('check-dist'), npm('published')] : []),
  () => (FULL ? [units('unit tests', [], false)] : []),
  () =>
    has(todo?.whole ?? []) ? [units('unit tests of what was changed', todo.whole, false)] : [],
  () =>
    has(todo?.light ?? []) ? [units('unit tests of what that can reach', todo.light, true)] : [],
  // The browser tests come last and by themselves: they wait for a place to open, and on a busy computer some would wait in vain.
  () => (FULL ? [browser('browser tests', [])] : []),
  () =>
    !FULL && plays ? [browser('browser tests', ['--grep-invert', '@full', '--grep', which()])] : [],
]

if (change && !has(change.files)) {
  console.log('nothing has changed since main: there is nothing to check')
  process.exit(0)
}
if (change) console.log(`${change.files.length} files changed since ${change.from.slice(0, 7)}`)
const results = []
let whole = true
for (const stage of STAGES) {
  results.push(...(await Promise.all(stage())))
  if (!results.every((r) => r.ok)) {
    whole = false
    break
  }
}
const same =
  git('rev-parse', 'HEAD') === now &&
  git('status', '--porcelain') === state &&
  git('diff', 'HEAD') === held
const ok = same && results.every((r) => r.ok)
console.log(`
${FULL ? 'Full check' : 'Light check'}: ${ok ? 'passed' : 'FAILED'} on ${now.slice(0, 10)}${state ? ' and what is not committed yet' : ''}, in ${spent(began)}`)
const quiet = results.filter((r) => r.ok && !r.said).map((r) => r.name)
if (has(quiet)) console.log(`- ${quiet.join(', ')}: passed`)
for (const r of results)
  if (r.said || !r.ok) console.log(`- ${r.name}: ${r.ok ? '' : 'FAILED '}${r.said}`)
if (!whole) console.log('- what comes after that was not run')
else if (!FULL && !plays)
  console.log('- browser tests: not needed, nothing of the game is made from what changed')
if (!same) console.log('- the files were changed while it ran: run it again')
if (change?.behind)
  console.log(
    '- main has moved on since this branch left it: merge it in and run this again before merging',
  )
process.exit(ok ? 0 : 1)
