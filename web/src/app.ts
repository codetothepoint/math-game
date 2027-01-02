// Identity and fixed values of the app, in one place, for the players' build and the developer build (ADR 0011). vite.config.ts, the e2e tests and
// scripts/check-dist.mjs read this file too, so nothing here may touch the DOM.

const PLAYERS_APP = {
  // The game's name (specs/game-flow.md GF-03). AST-3R is the robot's, never the game's.
  name: 'Countless Worlds',
  // What stands under the icon on a home screen. Both words are cut off there, so it is the first one, whole (GF-01).
  shortName: 'Countless',
  description: 'A math game: travel with a small robot and help the people you meet.',
  // ADR 0006, specs/platform/web/README.md "Hosting and origin": the Pages path of the public
  // repository that holds the published game (codetothepoint/countless-worlds), not of this one.
  basePath: '/countless-worlds/',
  // Every cache, storage key and database name starts with this; the Pages origin is shared.
  storagePrefix: 'mg-',
  // The night the intro opens in (GF-02), so the phone's opening picture runs into it.
  themeColor: '#0d1328',
  backgroundColor: '#0d1328',
} as const

/**
 * The developer build: a copy of the game with everything open, for trying things out. It lives in a folder of the players'
 * site, and shares nothing with it but the origin: its name, its icon, its storage and its caches are its own.
 */
const DEVELOPER_APP = {
  ...PLAYERS_APP,
  name: 'Countless Worlds Dev',
  // not the players' word: what tells the two apart comes before a home screen could cut it off
  shortName: 'Worlds Dev',
  description: 'The developer build of Countless Worlds, with everything open.',
  basePath: `${PLAYERS_APP.basePath}dev/`,
  // not the start of the other's, nor the other of it
  storagePrefix: 'mgdev-',
} as const

/** Both, for what builds, serves and checks them. The app itself asks for APP. */
export const APPS = { players: PLAYERS_APP, developer: DEVELOPER_APP } as const

// The bundler puts true or false in its place. Where nothing was bundled (the tests, the scripts) there is no such thing.
declare const __DEVELOPER__: boolean | undefined

/** The one that this build is. Outside a build it is the players'. */
export const APP =
  typeof __DEVELOPER__ !== 'undefined' && __DEVELOPER__ ? DEVELOPER_APP : PLAYERS_APP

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
