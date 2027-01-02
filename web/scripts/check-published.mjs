// Checks the folder that goes to the public repository (specs/platform/web/README.md "Deploy"):
// it holds the built game, its README and its license, and nothing of how the game is made: no
// source maps, no comments, no path of a source file, no section of a spec, no address of the
// private repository. Usage: node scripts/check-published.mjs <folder>   (exits 1 on any problem)
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { join, relative } from 'node:path'
import { pathToFileURL } from 'node:url'

/** What stands beside the build itself: nothing else may be there that isn't in the build. */
export const BESIDE = ['README.md', 'LICENSE.md']

const TEXT = /\.(html|js|css|webmanifest|svg|md|txt)$/
const SOURCE_FILE = /\.(ts|tsx|mts|mjs|cjs|py|ya?ml|kts?|sh|map|toml|lock)$/

/** What gives something away, each with a name for the report. */
const TELLING = [
  ['a source map', /sourceMappingURL/],
  ['a path of this repository', /\b(?:specs|tools|docs|scripts|tests|src|web)\/[\w./-]*\w/],
  ['a path on a computer', /(?:file:\/\/|\/home\/|\/Users\/|\/root\/|[A-Z]:\\\\|node_modules)/],
  // Like TS-56. One letter and a number, like H-43, can't be told from a shortened sum or a path.
  [
    'a section of a spec',
    /(?<![\w$.-])(?!UTF|ISO|SHA)[A-Z]{2,3}-\d{2,3}(?![\w*/+.-])|\bADR \d{4}\b|§/,
  ],
  ['a document', /\b[\w-]+\.md\b(?<!README\.md|LICENSE\.md|w\d\d\.md)/],
  ['the private repository', /codetothepoint\/math-game(?!-app)/],
  ['a sign-in key', /\b(?:gh[pousr]_|github_pat_)\w{10}|-----BEGIN [A-Z ]*PRIVATE KEY/],
]

// The minifier drops the comments of the code, but not those inside a shader, which is a string to
// it. So what is looked for is a sign that opens a comment: one with a slash and a star anywhere,
// one with two slashes at the start of a line, or after a space or the end of a statement.
// three.js's shaders keep theirs.
const COMMENT = /\/\*[\s\S]{0,80}|<!--[\s\S]{0,80}|(?:^|[\s;{})])\/\/[^\n]{0,80}/gm
const THREE = /(?:^|\/)three-[\w-]{8}\.js$/

export function problemsIn(name, text) {
  const problems = []
  if (!TEXT.test(name)) return problems
  for (const [what, pattern] of TELLING) {
    const m = pattern.exec(text)
    if (m) {
      const near = text.slice(Math.max(0, m.index - 30), m.index + m[0].length + 30)
      problems.push(`${name}: ${what}: ...${near.replace(/\s+/g, ' ')}...`)
    }
  }
  if (/\.(js|css)$/.test(name) && !THREE.test(name)) {
    for (const [c] of text.matchAll(COMMENT)) problems.push(`${name}: a comment: ${c.trim()}`)
  }
  if (/\.(html|svg)$/.test(name) && text.includes('<!--')) problems.push(`${name}: a comment`)
  return problems
}

export function check(folder) {
  const problems = []
  const files = []
  const walk = (dir) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const full = join(dir, entry.name)
      if (entry.isDirectory()) walk(full)
      else files.push(relative(folder, full).split('\\').join('/'))
    }
  }
  walk(folder)
  for (const file of files) {
    if (SOURCE_FILE.test(file)) problems.push(`${file}: a source file`)
    if (/(^|\/)\./.test(file)) problems.push(`${file}: a hidden file`)
    if (file.endsWith('.md') && !BESIDE.includes(file)) problems.push(`${file}: a document`)
    if (TEXT.test(file))
      problems.push(...problemsIn(file, readFileSync(join(folder, file), 'utf8')))
  }
  for (const file of BESIDE) if (!files.includes(file)) problems.push(`${file}: missing`)
  for (const of of ['Fredoka', 'Kalam', 'three', 'workbox'])
    if (!files.includes(`licences/LICENSE-${of}.txt`))
      problems.push(`licences/LICENSE-${of}.txt: missing`)
  return { files, problems }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const folder = process.argv[2]
  if (!folder || !existsSync(folder)) {
    console.error('usage: node scripts/check-published.mjs <folder>')
    process.exit(1)
  }
  const { files, problems } = check(folder)
  if (problems.length > 0) {
    console.error(problems.map((p) => `- ${p}`).join('\n'))
    process.exit(1)
  }
  console.log(`check-published: ${String(files.length)} files, nothing of the source in them`)
}
