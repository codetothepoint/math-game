// Checks a built web/dist before it is published (specs/platform/web/README.md "Deploy"), the players' build and the developer
// build in its dev folder, each for itself:
// an index page with the "did not start" message, a service worker, a manifest Chrome will
// install, the icons it names, no source maps, and only the file types in SHIPPED_EXTENSIONS.
// And that the players' build has nothing of the developer build in it (ADR 0011).
// Usage: node scripts/check-dist.mjs <dist folder>   (exits 1 on any problem)
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { extname, join, relative } from 'node:path'
import { APPS, SHIPPED_EXTENSIONS } from '../src/app.ts'
import { WORDS } from '../src/developer/words.ts'

const folder = process.argv[2]
if (!folder || !existsSync(folder)) {
  console.error('usage: node scripts/check-dist.mjs <dist folder>')
  process.exit(1)
}
/** The developer build's folder inside the players'. */
const DEV = APPS.developer.basePath.slice(APPS.players.basePath.length)

const problems = []
let count = 0
function check(dist, APP) {
  const allowed = new Set(SHIPPED_EXTENSIONS.map((ext) => `.${ext}`))
  const files = []
  const walk = (dir) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const full = join(dir, entry.name)
      if (entry.isDirectory()) {
        if (APP === APPS.developer || `${entry.name}/` !== DEV) walk(full)
      } else files.push(relative(dist, full).split('\\').join('/'))
    }
  }
  walk(dist)

  for (const file of files) {
    if (file.endsWith('.map')) problems.push(`${file}: source map`)
    else if (!allowed.has(extname(file))) problems.push(`${file}: file type not shipped`)
  }
  for (const required of ['index.html', 'sw.js', 'manifest.webmanifest']) {
    if (!files.includes(required)) problems.push(`${required}: missing`)
  }

  if (files.includes('manifest.webmanifest')) {
    const m = JSON.parse(readFileSync(join(dist, 'manifest.webmanifest'), 'utf8'))
    for (const key of ['id', 'start_url', 'scope']) {
      if (m[key] !== APP.basePath)
        problems.push(`manifest ${key} is ${m[key]}, not ${APP.basePath}`)
    }
    if (m.display !== 'standalone') problems.push(`manifest display is ${m.display}`)
    if (!m.name || !m.short_name) problems.push('manifest needs name and short_name')
    const sizes = new Set((m.icons ?? []).map((i) => i.sizes))
    for (const size of ['192x192', '512x512']) {
      if (!sizes.has(size)) problems.push(`manifest has no ${size} icon`)
    }
    if (!(m.icons ?? []).some((i) => i.purpose === 'maskable')) {
      problems.push('manifest has no maskable icon')
    }
    for (const icon of m.icons ?? []) {
      if (!files.includes(icon.src)) problems.push(`manifest icon ${icon.src} is not in the build`)
    }
  }

  if (files.includes('index.html')) {
    const html = readFileSync(join(dist, 'index.html'), 'utf8')
    if (!html.includes('id="boot"'))
      problems.push('index.html: the "did not start" message is missing')
    if (!html.includes('rel="manifest"')) problems.push('index.html: no manifest link')
    if (!html.includes('Content-Security-Policy'))
      problems.push('index.html: no content security policy')
    for (const [, url] of html.matchAll(/(?:src|href)="(\/[^"]*)"/g)) {
      if (!url.startsWith(APP.basePath))
        problems.push(`index.html: ${url} is outside ${APP.basePath}`)
    }
  }

  if (files.includes('sw.js')) {
    // sw/sw.ts, minified. The page must be network first and bypass the HTTP cache, and the
    // precache's directory index must be off (specs/platform/web/README.md "Offline and updates").
    const sw = readFileSync(join(dist, 'sw.js'), 'utf8')
    if (!sw.includes('no-cache')) problems.push('sw.js: the page is not fetched with no-cache')
    if (!/directoryIndex:(``|""|'')/.test(sw))
      problems.push('sw.js: precache directoryIndex is not off')
    if (!sw.includes('skipWaiting')) problems.push('sw.js: no skipWaiting')
    // The injected precache list must hold index.html (the offline page) and the page's scripts.
    const entries = [...sw.matchAll(/\{"revision":(?:"[0-9a-f]+"|null),"url":"([^"]+)"\}/g)].map(
      (m) => m[1],
    )
    for (const f of files.filter((f) =>
      /assets\/(effects|town-[\w-]+\.mp3|[\w-]+\.woff2)/.test(f),
    )) {
      if (!entries.includes(f)) problems.push(`sw.js: ${f} is not precached`)
    }
    // The tunes are fetched and kept by the page itself, so that an update never downloads them again.
    for (const f of entries.filter((f) => f.endsWith('.mp3') && f.includes('tune-'))) {
      problems.push(`sw.js: ${f} is precached`)
    }
    if (!entries.includes('index.html')) problems.push('sw.js: index.html is not precached')
    for (const f of files.filter((f) => f.startsWith('assets/') && f.endsWith('.js'))) {
      if (!entries.includes(f)) problems.push(`sw.js: ${f} is not precached`)
    }
    // The page's route must be registered before the precache route, so the precache never answers a page (not even its
    // index.html), and it must know this build's page alone.
    const navAt = sw.search(/\.mode===[`"']navigate[`"']/)
    const precacheAt = sw.search(/\[\{"revision"/)
    if (navAt < 0 || precacheAt < 0 || navAt > precacheAt) {
      problems.push('sw.js: the page is not routed before the precache')
    }
    for (const f of entries.filter((f) => f.startsWith(DEV)))
      problems.push(`sw.js: ${f} of the developer build is precached`)
    if (/location\.reload|\.navigate\(/.test(sw)) problems.push('sw.js: reloads or navigates pages')
  }

  count += files.length
  return files
}
const text = (root, files) =>
  files
    .filter((f) => /\.(?:js|css|html|webmanifest|txt|svg)$/.test(f))
    .map((f) => ({ f, says: readFileSync(join(root, f), 'utf8') }))

const players = text(folder, check(folder, APPS.players))
const developers = text(join(folder, DEV), check(join(folder, DEV), APPS.developer))
// What tells the developer build from the players': all that it writes on the screen, and its name, storage and address.
const marks = [
  ...Object.values(WORDS),
  'About this build', // of the harness's screens
  APPS.developer.name,
  APPS.developer.storagePrefix,
  APPS.developer.basePath,
  'noindex',
  'developer',
]
for (const mark of marks) {
  for (const { f, says } of players)
    if (says.includes(mark))
      problems.push(`${f}: has "${mark}", which is the developer build's alone`)
  // and the check itself is known to find them
  if (!developers.some(({ says }) => says.includes(mark)))
    problems.push(`${DEV}: nothing there says "${mark}", so the check for it finds nothing`)
}
const page = developers.find(({ f }) => f === 'index.html')?.says ?? ''
if (!/<meta name="robots" content="noindex/.test(page))
  problems.push(`${DEV}index.html: may be listed`)

if (problems.length > 0) {
  console.error(problems.map((p) => `- ${p}`).join('\n'))
  process.exit(1)
}
console.log(`check-dist: ${String(count)} files, all good`)
