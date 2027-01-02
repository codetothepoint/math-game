// Everything that the developer build writes on the screen. scripts/check-dist.mjs reads it too, and refuses a players' build
// with any of it inside (ADR 0011), so nothing here may touch the page.
export const WORDS = {
  tag: 'Developer build',
  about: 'Everything is open here, and your real game is left alone.',
  open: 'What is open',
  all: 'Every place',
  earned: 'What you earn',
  start: 'Starting towns',
  lanterns: 'Lit lanterns',
  beacons: 'Lit beacons',
  closedShop: 'A closed shop in every town',
  awake: 'Puzzles awake in Explore',
  harness: 'Build harness',
} as const
