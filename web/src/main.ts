// Starts the app, and removes the "did not start" message once it has: the players' game, or the developer build with what is
// its alone (ADR 0011). __DEVELOPER__ is known while it is built, so the players' build has no trace of the other.
import './style.css'
import './fonts/fonts.css'
import { startPlayers } from './players.ts'

if (__DEVELOPER__)
  void import('./developer/main.ts').then(({ startDeveloper }) => {
    startDeveloper()
  })
else startPlayers()
