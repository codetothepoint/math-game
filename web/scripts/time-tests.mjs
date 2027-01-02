// npm run time-tests: runs every unit test and writes down which are long, in tests/unit/slow.json, for the light set to leave
// out (specs/platform/web/README.md "Checks"). Nothing but that list comes of it. Run it on a computer that does nothing else.
import { spawnSync } from 'node:child_process'
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { basename, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { plain } from '../tests/names-of-tests.ts'

/** From this many thousandths of a second on a test is long. */
const LONG = 250

const web = fileURLToPath(new URL('..', import.meta.url))
const given = process.argv[2] // a report of vitest's that is there already
const report = given ?? join(mkdtempSync(join(tmpdir(), 'mg-')), 'report.json')
if (!given)
  spawnSync('npx', ['vitest', 'run', '--reporter=json', `--outputFile=${report}`], { cwd: web, stdio: 'inherit' }) // prettier-ignore
const slow = {}
for (const { name, assertionResults } of JSON.parse(readFileSync(report, 'utf8')).testResults) {
  const all = new Map()
  for (const { ancestorTitles, title, duration } of assertionResults) {
    const key = plain([...ancestorTitles, title].join(' > '))
    all.set(key, Math.max(all.get(key) ?? 0, duration ?? 0))
  }
  const long = [...all].filter(([, ms]) => ms >= LONG).map(([key]) => key)
  if (long.length > 0) slow[basename(name)] = long.sort()
}
const sorted = Object.fromEntries(Object.entries(slow).sort(([a], [b]) => (a < b ? -1 : 1)))
writeFileSync(join(web, 'tests/unit/slow.json'), `${JSON.stringify(sorted, null, 2)}\n`)
