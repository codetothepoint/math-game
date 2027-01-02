// Every check there is, on this computer (specs/platform/web/README.md "Checks"): the quick ones,
// every unit test, and the browser tests on a phone held upright and on one held sideways. Run it
// on the commit that is to be merged, with main merged in, and put the record it prints at the
// end on the pull request.
//
//   npm run full-check            everything
//   MG_CHROMIUM=/path/to/chromium  the browser to use where Playwright can't download its own
//   MG_E2E_PARTS=1                 into how many parts each phone's browser tests are cut, side by side:
//                                  each part keeps about two processors busy
import { execFileSync, spawn } from 'node:child_process'
import { createWriteStream, mkdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const web = fileURLToPath(new URL('..', import.meta.url))
const logs = join(web, 'test-results', 'full-check')
const git = (...args) => execFileSync('git', args, { cwd: web, encoding: 'utf8' }).trim()
const parts = Number(process.env['MG_E2E_PARTS'] ?? 1)

if (git('status', '--porcelain') !== '') {
  console.error('full-check: there are changes that are not committed; the record names a commit.')
  process.exit(1)
}
const commit = git('rev-parse', 'HEAD')
mkdirSync(logs, { recursive: true })

const minutes = (since) => `${((Date.now() - since) / 60_000).toFixed(1)} min`

function run(name, command, args, env = {}) {
  const started = Date.now()
  const log = join(logs, `${name.replaceAll(/[^\w]+/g, '-')}.txt`)
  return new Promise((done) => {
    const out = createWriteStream(log)
    const child = spawn(command, args, { cwd: web, env: { ...process.env, ...env } })
    child.stdout.pipe(out, { end: false })
    child.stderr.pipe(out, { end: false })
    child.on('error', (error) => out.write(String(error)))
    child.on('close', (code) => {
      out.end(() => {
        const text = readFileSync(log, 'utf8')
        const ok = code === 0
        // vitest: "Tests  1234 passed (1234)"; Playwright: "38 passed (12.3m)", "1 flaky"
        const count = /Tests\s+(.*)/.exec(text)?.[1] ?? /^\s+\d+ passed.*$/m.exec(text)?.[0].trim()
        const flaky = /^\s+\d+ flaky/m.exec(text)?.[0].trim()
        const said = [count, flaky].filter(Boolean).join(', ')
        console.log(`${ok ? 'passed' : 'FAILED'}  ${name}  ${said}  (${minutes(started)})  ${log}`)
        done({ name, ok, said })
      })
    })
  })
}

const began = Date.now()
const results = []
// The builds first: the browser tests are run against them.
results.push(await run('build', 'npm', ['run', 'build']))
results.push(await run('build for the update test', 'npm', ['run', 'build:next']))
const quick = () => [
  run('lint', 'npm', ['run', 'lint']),
  run('format', 'npm', ['run', 'format:check']),
  run('check-dist', 'npm', ['run', 'check-dist']),
  run('published', 'npm', ['run', 'published']),
]
// The browser tests come last and by themselves: they wait for a picture to be drawn, and on a
// computer that is busy with the unit tests too, some would wait in vain.
const browser = () =>
  ['phone-portrait', 'phone-landscape'].flatMap((phone, p) =>
    Array.from({ length: parts }, (_, i) => {
      const shard = `${String(i + 1)}/${String(parts)}`
      return run(
        `browser tests, ${phone}${parts > 1 ? `, part ${shard}` : ''}`,
        'npx',
        ['playwright', 'test', `--project=${phone}`, `--shard=${shard}`],
        { CI: '1', MG_E2E_PORT: String(4180 + p * parts + i) },
      )
    }),
  )
const units = () => [run('unit tests', 'npm', ['test'])]
for (const stage of [quick, units, browser])
  if (results.every((r) => r.ok)) results.push(...(await Promise.all(stage())))

const ok = results.every((r) => r.ok) && git('rev-parse', 'HEAD') === commit
console.log(`\nFull check: ${ok ? 'passed' : 'FAILED'} on ${commit} in ${minutes(began)}`)
for (const r of results)
  if (r.said || !r.ok) console.log(`- ${r.name}: ${r.ok ? '' : 'FAILED '}${r.said}`)
process.exit(ok ? 0 : 1)
