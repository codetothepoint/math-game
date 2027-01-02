// The light set of the unit tests (specs/platform/web/README.md "Checks"): vitest uses this in place of its own runner where
// MG_LIGHT is set. It leaves out what costs most and says least about a change made elsewhere:
// - Of a test that is the same but for a number or a window, two stay: the smallest window each way, or the first and the last.
// - A test that `slow.json` lists, but for those that say most: see KEPT. `npm run time-tests` writes that list.
// The full set runs them all, and so does the light one for the test files of the very thing that was changed.
import { readFileSync } from 'node:fs'
import { basename, dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { TestRunner, type RunnerTask, type RunnerTestFile } from 'vitest'
import { plain, two } from './names-of-tests.ts'

const HERE = dirname(fileURLToPath(import.meta.url))
const SLOW = JSON.parse(readFileSync(join(HERE, 'unit/slow.json'), 'utf8')) as Record<
  string,
  string[]
>

/** Each shop, played from its first level to its last (./shop-rules.ts), and each prank, to its end (./prank-stand.js). */
const KEPT =
  /, as every shop > plays every level through in a @ window|> TG-#, TG-#: plays to its end, and is found then/

const pathOf = (task: RunnerTask): string =>
  task.suite && task.suite !== task.file ? `${pathOf(task.suite)} > ${task.name}` : task.name
/** Every test of a file, by what it is called with what it is in, without the numbers. */
export function groups(file: RunnerTestFile): Map<string, RunnerTask[]> {
  const all = new Map<string, RunnerTask[]>()
  const walk = (task: RunnerTask): void => {
    if (task.type === 'suite') task.tasks.forEach(walk)
    else all.set(plain(pathOf(task)), [...(all.get(plain(pathOf(task))) ?? []), task])
  }
  file.tasks.forEach(walk)
  return all
}

export default class LightRunner extends TestRunner {
  onCollected(files: RunnerTestFile[]): void {
    for (const file of files) {
      const slow = new Set(SLOW[basename(file.filepath)])
      const all = [...groups(file)]
      const long = ([name]: (typeof all)[number]): boolean => slow.has(name) && !KEPT.test(name)
      // Where a file has nothing but long ones, its first stays: no test file is left out as a whole.
      const first = all.every(long) ? all[0]?.[0] : undefined
      for (const group of all) {
        const [name, tasks] = group
        const stay = name === first ? [0] : long(group) ? [] : two(tasks.map(pathOf))
        tasks.forEach((task, i) => {
          if (!stay.includes(i)) task.mode = 'skip'
        })
      }
    }
  }
}
