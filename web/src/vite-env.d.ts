/// <reference types="vite/client" />

// Filled in by vite.config.ts `define` at build time (src/build-info.ts).
/** True in the developer build alone. Whatever stands behind it is left out of the players' build (ADR 0011). */
declare const __DEVELOPER__: boolean
declare const __BUILD_INFO__: {
  readonly version: string
  readonly commit: string
  readonly builtAt: string
}
