// Checks a built web/dist before it is published (specs/platform/web/README.md "Deploy"):
// an index page with the "did not start" message, a service worker, a manifest Chrome will
// install, the icons it names, no source maps, and only the file types in SHIPPED_EXTENSIONS.
// Usage: node scripts/check-dist.mjs <dist folder>   (exits 1 on any problem)
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { extname, join, relative } from 'node:path'
import { APP, SHIPPED_EXTENSIONS } from '../src/app.ts'

const dist = process.argv[2]
if (!dist || !existsSync(dist)) {
  console.error('usage: node scripts/check-dist.mjs <dist folder>')
  process.exit(1)
}

const allowed = new Set(SHIPPED_EXTENSIONS.map((ext) => `.${ext}`))
const problems = []
const files = []
const walk = (dir) => {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name)
    if (entry.isDirectory()) walk(full)
    else files.push(relative(dist, full).split('\\').join('/'))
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
    if (m[key] !== APP.basePath) problems.push(`manifest ${key} is ${m[key]}, not ${APP.basePath}`)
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
  if (
    !/self\.__WB_MANIFEST|"index\.html"|url:`index\.html`/.test(sw) &&
    !sw.includes('index.html')
  ) {
    problems.push('sw.js: index.html is not precached for offline starts')
  }
  if (/location\.reload|\.navigate\(/.test(sw)) problems.push('sw.js: reloads or navigates pages')
}

if (problems.length > 0) {
  console.error(problems.map((p) => `- ${p}`).join('\n'))
  process.exit(1)
}
console.log(`check-dist: ${String(files.length)} files, all good`)
