// The full check (specs/platform/web/README.md "Checks"): everything the quick checks on GitHub
// run, every unit test, and the browser tests on a phone held upright and on one held sideways.
// Run it on the commit that is to be merged, with main merged in, and put the record it prints at
// the end on the pull request.
//
//   npm run full-check
//   MG_CHROMIUM=/path/to/chromium  the browser to use where Playwright can't download its own
//   MG_E2E_PARTS=1                 into how many parts each phone's browser tests are cut, side by side:
//                                  each part keeps about two processors busy
import { execFileSync, spawn, spawnSync } from 'node:child_process'
import { createWriteStream, mkdirSync, readFileSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const web = fileURLToPath(new URL('..', import.meta.url))
const out = join(web, 'full-check') // not Playwright's own folder, which it empties when it starts
const git = (...args) => execFileSync('git', args, { cwd: web, encoding: 'utf8' }).trim()
const stop = (why) => {
  console.error(`full-check: ${why}`)
  process.exit(1)
}

const parts = Number(process.env['MG_E2E_PARTS'] ?? 1)
if (!Number.isInteger(parts) || parts < 1) stop('MG_E2E_PARTS has to be 1 or more.')
if (git('status', '--porcelain') !== '')
  stop('there are changes that are not committed; the record names a commit.')
const commit = git('rev-parse', 'HEAD')
git('fetch', '--quiet', 'origin', 'main')
const main = git('rev-parse', 'FETCH_HEAD')
if (spawnSync('git', ['merge-base', '--is-ancestor', main, commit], { cwd: web }).status !== 0)
  stop('main has moved: merge it in first.')

rmSync(out, { recursive: true, force: true })
mkdirSync(out, { recursive: true })
const minutes = (since) => `${((Date.now() - since) / 60_000).toFixed(1)} min`

/** What a test run says it did: [passed, and anything else worth a look]. */
function counts(text) {
  // vitest: "Tests  2 skipped | 1234 passed (1236)"; Playwright: "  38 passed (12.3m)", "  1 flaky"
  const line = /^\s*Tests\s+(.*)$/m.exec(text)?.[1]
  const found = line
    ? [...line.matchAll(/(\d+) (passed|skipped|todo|failed)/g)]
    : [...text.matchAll(/^\s+(\d+) (passed|skipped|flaky|failed|did not run)\b/gm)]
  return found.map(([, n, what]) => `${n} ${what}`).join(', ')
}

/** Runs one command, its output in a file of its own. `tests`: it has to say that some passed. */
function run(name, command, args, { env = {}, tests = false, cwd = web } = {}) {
  const started = Date.now()
  const log = join(out, `${name.replaceAll(/[^\w]+/g, '-')}.txt`)
  return new Promise((done) => {
    const file = createWriteStream(log)
    const child = spawn(command, args, { cwd, env: { ...process.env, NO_COLOR: '1', ...env } })
    child.stdout.pipe(file, { end: false })
    child.stderr.pipe(file, { end: false })
    child.on('error', (error) => file.write(String(error)))
    child.on('close', (code) => {
      file.end(() => {
        const said = tests ? counts(readFileSync(log, 'utf8')) : ''
        const ok = code === 0 && (!tests || /\b[1-9]\d* passed/.test(said))
        console.log(`${ok ? 'passed' : 'FAILED'}  ${name}  ${said}  (${minutes(started)})  ${log}`)
        done({ name, ok, said })
      })
    })
  })
}
const npm = (script) => run(script, 'npm', ['run', script])

const STAGES = [
  () => [
    run(
      'specs',
      'sh',
      [
        '-c',
        'python3 tools/curriculum.py --check && python3 tools/recipes.py && python3 tools/test_mastery.py && python3 tools/worlds.py --check && python3 tools/test_worlds.py',
      ],
      { cwd: join(web, '..') },
    ),
    npm('lint'),
    npm('format:check'),
  ],
  () => [npm('build')],
  () => [npm('build:next'), npm('check-dist'), npm('published')],
  () => [run('unit tests', 'npm', ['test'], { tests: true })],
  // The browser tests come last and by themselves: they wait for a picture to be drawn, and on a
  // computer that is busy with the unit tests too, some would wait in vain.
  () =>
    ['phone-portrait', 'phone-landscape'].flatMap((phone, p) =>
      Array.from({ length: parts }, (_, i) => {
        const part = parts > 1 ? ` part ${String(i + 1)}` : ''
        return run(
          `browser tests ${phone}${part}`,
          'npx',
          [
            'playwright',
            'test',
            `--project=${phone}`,
            `--shard=${String(i + 1)}/${String(parts)}`,
            `--output=${join(out, `${phone}-${String(i + 1)}`)}`,
          ],
          { env: { CI: '1', MG_E2E_PORT: String(4180 + p * parts + i) }, tests: true },
        )
      }),
    ),
]

const began = Date.now()
const results = []
let whole = true
for (const stage of STAGES) {
  results.push(...(await Promise.all(stage())))
  if (!results.every((r) => r.ok)) {
    whole = stage === STAGES.at(-1)
    break
  }
}

const same = git('rev-parse', 'HEAD') === commit && git('status', '--porcelain') === ''
const ok = same && results.every((r) => r.ok)
console.log(
  `\nFull check: ${ok ? 'passed' : 'FAILED'} on ${commit}, with main at ${main.slice(0, 7)}, in ${minutes(began)}`,
)
if (!same) console.log('- the files were changed while it ran')
for (const r of results)
  if (r.said || !r.ok) console.log(`- ${r.name}: ${r.ok ? '' : 'FAILED '}${r.said}`)
if (!whole) console.log('- the rest was not run')
process.exit(ok ? 0 : 1)
