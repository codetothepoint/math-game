// Puts together what goes to the public repository: the checked build, and beside it the files in
// published/ (its README and license). Usage: node scripts/published.mjs   (dist -> dist-published)
import { cpSync, rmSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const at = (path) => fileURLToPath(new URL(`../${path}`, import.meta.url))
rmSync(at('dist-published'), { recursive: true, force: true })
cpSync(at('dist'), at('dist-published'), { recursive: true })
cpSync(at('published'), at('dist-published'), { recursive: true })
