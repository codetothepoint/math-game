import { execSync } from 'node:child_process'
import { readdirSync, readFileSync } from 'node:fs'
import { defineConfig } from 'vitest/config'
import { VitePWA } from 'vite-plugin-pwa'
import { withoutShaderNotes } from './scripts/shader-notes.ts'
import { APPS, SHIPPED_EXTENSIONS } from './src/app.ts'

// GitHub Pages cannot send headers, so the content security policy is a meta tag, on production
// builds only (the dev server injects inline scripts this policy would block).
const CONTENT_SECURITY_POLICY =
  "default-src 'self'; img-src 'self' data:; connect-src 'self'; object-src 'none'; base-uri 'self'; form-action 'none'"

function commit(): string {
  // MG_BUILD_COMMIT lets the update test build a second, distinguishable version.
  const forced = process.env['MG_BUILD_COMMIT']
  if (forced) return forced
  const fromCi = process.env['GITHUB_SHA']
  if (fromCi) return fromCi.slice(0, 7)
  try {
    return execSync('git rev-parse --short HEAD', { stdio: ['ignore', 'pipe', 'ignore'] })
      .toString()
      .trim()
  } catch {
    return 'unknown'
  }
}

const pkg = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8')) as {
  version: string
}

const BUILD_INFO = {
  version: pkg.version,
  commit: commit(),
  builtAt: new Date().toISOString().replace(/\.\d+Z$/, 'Z'),
}

/** The developer build's own icon, which lies over the players' in its folder (ADR 0011). */
function developerIcons(): { fileName: string; source: Uint8Array }[] {
  const from = new URL('./developer/icons/', import.meta.url)
  return readdirSync(from).map((name) => ({
    fileName: `icons/${name}`,
    source: readFileSync(new URL(name, from)),
  }))
}

// Two builds of one app (specs/developer-build.md, ADR 0011): `vite build` is the players', and `vite build --mode developer`
// the developer build, which goes in a folder inside it. Each is served from its own basePath on GitHub Pages; every URL in
// the app is relative to it, and the e2e tests load both there.
export default defineConfig(({ mode }) => {
  const developer = mode === 'developer'
  const APP = developer ? APPS.developer : APPS.players
  const BASE_PATH = APP.basePath
  return {
    base: BASE_PATH,
    define: {
      __BUILD_INFO__: JSON.stringify(BUILD_INFO),
      __DEVELOPER__: JSON.stringify(developer),
    },
    server: { fs: { allow: ['..'] } }, // reads ../specs/worlds/generated/worlds.json
    plugins: [
      {
        name: 'mg-index-html',
        transformIndexHtml: (html) =>
          html
            .replaceAll('%APP_NAME%', APP.name)
            .replaceAll('%APP_SHORT_NAME%', APP.shortName)
            .replaceAll('%APP_THEME%', APP.themeColor)
            .replaceAll('%APP_DESCRIPTION%', APP.description),
      },
      {
        // A shader's notes stay here (specs/platform/web/README.md "Deploy").
        name: 'mg-shader-notes',
        apply: 'build',
        enforce: 'post',
        transform(code, id) {
          if (!/\/web\/src\/.*\.[jt]s$/.test(id.split('\\').join('/'))) return undefined
          const text = withoutShaderNotes(code, (c) => this.parse(c))
          return text === undefined ? undefined : { code: text, map: null }
        },
      },
      {
        name: 'mg-content-security-policy',
        apply: 'build',
        transformIndexHtml: {
          order: 'pre',
          handler: (html) =>
            html.replace(
              '<meta charset="UTF-8" />',
              `<meta charset="UTF-8" />\n    <meta http-equiv="Content-Security-Policy" content="${CONTENT_SECURITY_POLICY}" />`,
            ),
        },
      },
      developer && {
        name: 'mg-developer-page',
        apply: 'build',
        transformIndexHtml: {
          order: 'pre',
          // no search engine lists it, and nothing of ours links to it
          handler: (html) =>
            html.replace(
              '<meta charset="UTF-8" />',
              '<meta charset="UTF-8" />\n    <meta name="robots" content="noindex, nofollow" />',
            ),
        },
        generateBundle() {
          for (const icon of developerIcons()) this.emitFile({ type: 'asset', ...icon })
        },
      },
      VitePWA({
        // sw/sw.ts is the service worker, written by hand (specs/platform/web/README.md "Offline and
        // updates"); src/platform/service-worker.ts registers it, so no plugin code can reload an
        // open page when an update takes over (H-43).
        strategies: 'injectManifest',
        srcDir: 'sw',
        filename: 'sw.ts',
        injectRegister: false,
        includeManifestIcons: false,
        injectManifest: {
          globPatterns: [`**/*.{${SHIPPED_EXTENSIONS.join(',')}}`],
          // The tunes are large: the player keeps them in a cache of their own (src/sound/player.ts).
          globIgnores: ['**/tune-*.mp3'],
          // The town games' sounds are one file of a little over 2 MB, and a town has to have them offline.
          maximumFileSizeToCacheInBytes: 3 * 1024 * 1024,
        },
        manifest: {
          id: BASE_PATH,
          name: APP.name,
          short_name: APP.shortName,
          description: APP.description,
          start_url: BASE_PATH,
          scope: BASE_PATH,
          display: 'standalone',
          theme_color: APP.themeColor,
          background_color: APP.backgroundColor,
          icons: [
            { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
            { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
            {
              src: 'icons/icon-maskable-512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'maskable',
            },
          ],
        },
        devOptions: { enabled: false },
      }),
    ],
    build: {
      outDir: developer ? 'dist/dev' : 'dist',
      emptyOutDir: true,
      sourcemap: false,
      assetsInlineLimit: 0,
      chunkSizeWarningLimit: 700, // three.js, in a file of its own that only the 3D places ask for
      rolldownOptions: {
        output: { codeSplitting: { groups: [{ name: 'three', test: /node_modules.three/ }] } },
      },
    },
    test: {
      environment: 'happy-dom',
      include: ['tests/unit/**/*.test.{ts,js}'],
      setupFiles: ['tests/lazy-html.ts'],
      // Most of what a test makes is gone a moment later: with more room for that the computer clears up less often.
      execArgv: ['--max-semi-space-size=96'],
      // specs/platform/web/README.md "Checks": the light set leaves the long ones out.
      ...(process.env['MG_LIGHT'] ? { runner: './tests/light-runner.ts' } : {}),
      maxWorkers: '100%',
      // A whole result played in five windows takes a while on a busy computer.
      testTimeout: 20_000,
    },
  }
})
