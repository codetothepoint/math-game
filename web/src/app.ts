// Identity and fixed values of the app, in one place. vite.config.ts, the e2e tests and
// scripts/check-dist.mjs read this file too, so nothing here may touch the DOM.

export const APP = {
  name: 'Math Game',
  shortName: 'Math Game',
  // ADR 0006, specs/platform/web/README.md "Hosting and origin": this repository's Pages path.
  basePath: '/math-game/',
  // Every cache, storage key and database name starts with this; the Pages origin is shared.
  storagePrefix: 'mg-',
  themeColor: '#1f4e5f',
  backgroundColor: '#1f4e5f',
} as const

// File types a build may contain. vite.config.ts precaches exactly these and
// scripts/check-dist.mjs refuses a build holding anything else.
export const SHIPPED_EXTENSIONS = ['html', 'js', 'css', 'webmanifest', 'png', 'svg'] as const
