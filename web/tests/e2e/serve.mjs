// A static server for the browser tests that behaves like GitHub Pages where it matters
// (the base path, max-age=600 on everything) and can switch between two builds, so the update
// test can publish a "new version" mid-test (specs/harness.md acceptance 7).
//   dist       the build under test (npm run build)
//   dist-next  the same app built with MG_BUILD_COMMIT=e2e-next (npm run build:next)
// POST /__e2e/serve?build=first|next switches which one is served.
import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { extname, join, normalize, resolve, sep } from 'node:path'
import { APP } from '../../src/app.ts'

const PORT = 4174
const ROOTS = { first: resolve('dist'), next: resolve('dist-next') }
const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.webmanifest': 'application/manifest+json',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
}
let current = 'first'

createServer(async (req, res) => {
  const url = new URL(req.url ?? '/', `http://localhost:${String(PORT)}`)
  if (url.pathname === '/__e2e/serve' && req.method === 'POST') {
    const build = url.searchParams.get('build')
    if (build !== 'first' && build !== 'next') {
      res.writeHead(400).end('build must be first or next')
      return
    }
    current = build
    res.writeHead(204).end()
    return
  }
  if (!url.pathname.startsWith(APP.basePath)) {
    res.writeHead(404).end('not found')
    return
  }
  let rel
  try {
    rel = decodeURIComponent(url.pathname.slice(APP.basePath.length))
  } catch {
    res.writeHead(400).end('bad address')
    return
  }
  if (rel === '' || rel.endsWith('/')) rel += 'index.html'
  const root = ROOTS[current]
  const file = normalize(join(root, rel))
  if (!file.startsWith(root + sep)) {
    res.writeHead(404).end('not found')
    return
  }
  try {
    const body = await readFile(file)
    res.writeHead(200, {
      'content-type': TYPES[extname(file)] ?? 'application/octet-stream',
      'cache-control': 'max-age=600', // what GitHub Pages sends
    })
    res.end(body)
  } catch {
    res.writeHead(404).end('not found')
  }
}).listen(PORT, () => console.log(`e2e server on http://localhost:${String(PORT)}${APP.basePath}`))
