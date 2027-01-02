// Identity and fixed values of the app, in one place. vite.config.ts, the e2e tests and
// scripts/check-dist.mjs read this file too, so nothing here may touch the DOM.

export const APP = {
  // The working title (specs/game-flow.md GF-03).
  name: 'AST-3R',
  shortName: 'AST-3R',
  description: 'A math game: travel with a small robot and help the people you meet.',
  // ADR 0006, specs/platform/web/README.md "Hosting and origin": the Pages path of the public
  // repository that holds the published game (codetothepoint/math-game-app), not of this one.
  basePath: '/math-game-app/',
  // Every cache, storage key and database name starts with this; the Pages origin is shared.
  storagePrefix: 'mg-',
  // The night the intro opens in (GF-02), so the phone's opening picture runs into it.
  themeColor: '#0d1328',
  backgroundColor: '#0d1328',
} as const

// File types a build may contain. vite.config.ts precaches exactly these and
// scripts/check-dist.mjs refuses a build holding anything else.
export const SHIPPED_EXTENSIONS = [
  'html',
  'js',
  'css',
  'webmanifest',
  'png',
  'svg',
  'mp3',
  'woff2',
  'txt',
] as const
