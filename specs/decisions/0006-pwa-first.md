# ADR 0006: A web PWA is the first build target

Status: **accepted** — 2026-12-19. Supersedes the "native Android is the build target for now" line of ADR 0001; everything else in ADR 0001 stands. Since ADR 0009 (2026-12-25) the page opens the game, and since ADR 0011 the harness is in the developer build alone.

## Context
The owner asked (Dec 19, 2026) for "a harness similar to the Jesse James game ... a simple menu we can use to navigate as we build ... a simple PWA that can be installed from Chrome. Let's capture specs along the way so we can easily convert to Android or iOS later."

He tests on an Android phone (a Pixel 10 Pro Fold) and has no home computer, so an Android build that needs Android Studio on a workstation cannot be tried between sessions. The sibling project Jesse James Adventures already ships as an installable PWA from GitHub Pages and showed the pattern works on his phone, including the one trap to avoid (a cached page that came up black after an update).

## Decision
- The first implementation is a **web app installable as a PWA**: TypeScript, built with Vite, in `web/`, published to GitHub Pages at `https://codetothepoint.github.io/countless-worlds/` from a public repository that holds only the built game, `codetothepoint/countless-worlds`. (Until January 2027: from this repository, at `/math-game/`.)
- **This repository is private** (the owner, Jan 1, 2027: "Let's make the repo private and add a publish step in the build pipeline that deploys to a public repo with the publically visible GitHub Page URL"). GitHub's free plan serves Pages only from a public repository, and a page's code can always be read by whoever plays it; what stays private is everything it is made from. The pattern is the owner's own, from Nutri-Lab.
- Native Android and iOS come **later**, each as a second implementation of the same specs (ADR 0001's test still applies: a team holding only `specs/` could build either).
- Platform detail lives in `specs/platform/web/` (this target) and `specs/platform/android/` (later). Game, map and stall specs stay platform-neutral.
- The Kotlin `core` (M0–M2) and the Android modules stay in the repo, untouched and still tested in CI. The web app does not run Kotlin. When a stall needs a rule that `core` already implements, the web app implements it from the spec and is checked against the same reference numbers (`tools/*.py`), as ADR 0005 already asks of any second implementation.

## Consequences
- Every green push to `main` publishes the tested build (`specs/platform/web/README.md` §Deploy). The owner tries each change on his phone from the home-screen icon.
- ADR 0004 (local-first) still holds for player data: nothing about a player leaves the device. The only network use is the browser fetching the app itself from GitHub Pages; once loaded, it runs offline.
- The Pages origin `codetothepoint.github.io` is shared with the owner's other projects, so every name the app stores in the browser starts with `mg-`.
- `specs/build-plan.md` gets a web track (W0 onward); its Android milestones M3–M7 are on hold.
