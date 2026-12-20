import { execSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { defineConfig } from 'vitest/config'
import { VitePWA } from 'vite-plugin-pwa'
import { APP, SHIPPED_EXTENSIONS } from './src/app.ts'

// specs/platform/web/README.md. The build is served from APP.basePath on GitHub Pages; every URL
// in the app is relative to it, and the e2e tests load the app under it.
const BASE_PATH = APP.basePath
const P = APP.storagePrefix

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

export default defineConfig({
  base: BASE_PATH,
  define: { __BUILD_INFO__: JSON.stringify(BUILD_INFO) },
  server: { fs: { allow: ['..'] } }, // reads ../specs/worlds/generated/worlds.json
  plugins: [
    {
      name: 'mg-index-html',
      transformIndexHtml: (html) =>
        html.replaceAll('%APP_NAME%', APP.name).replaceAll('%APP_THEME%', APP.themeColor),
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
    VitePWA({
      // src/platform/service-worker.ts registers the worker itself, so no plugin code can reload
      // an open page when an update takes over (H-43).
      injectRegister: false,
      strategies: 'generateSW',
      includeManifestIcons: false,
      workbox: {
        globPatterns: [`**/*.{${SHIPPED_EXTENSIONS.join(',')}}`],
        cacheId: `${P}harness`,
        // The page is network first (a cache-first page came up black in Jesse James Adventures).
        // directoryIndex null stops the precache answering /math-game/ with the precached
        // index.html before the network-first rule below is reached; navigateFallback null keeps
        // the precache out of navigations too. The precached index.html is the offline fallback.
        directoryIndex: null,
        navigateFallback: null,
        runtimeCaching: [
          {
            urlPattern: ({ request }) => request.mode === 'navigate',
            handler: 'NetworkFirst',
            options: {
              cacheName: `${P}pages`,
              networkTimeoutSeconds: 4,
              // GitHub Pages sends max-age=600; ask the server so a new version shows at once.
              fetchOptions: { cache: 'no-cache' },
              precacheFallback: { fallbackURL: 'index.html' },
            },
          },
        ],
        cleanupOutdatedCaches: true,
        skipWaiting: true,
        clientsClaim: true,
      },
      manifest: {
        id: BASE_PATH,
        name: APP.name,
        short_name: APP.shortName,
        description: `${APP.name}: build harness`,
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
    outDir: 'dist',
    emptyOutDir: true,
    sourcemap: false,
    assetsInlineLimit: 0,
  },
  test: {
    environment: 'happy-dom',
    include: ['tests/unit/**/*.test.ts'],
  },
})
