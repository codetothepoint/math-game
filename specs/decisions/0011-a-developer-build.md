# ADR 0011: What only its makers need is a build of its own

Status: **accepted** — 2027-01-01. Amends ADR 0009 (the build harness is no longer behind a button in the players' game).

## Context
Places are earned (ADR 0010), so whoever makes the game needs a way to everything at once. The owner asked for a developer mode, and then for it to be "a separate build. If I ever want to distribute this game widely, I'll want to make it impossible for players to enter Developer mode." A hidden gesture or a password in the players' build would still put the door in every copy, and the game is files on the player's own device: whatever is in there can be found. The build harness was such a door already. It opened any stall from the start menu, and would have been the way round everything that is earned.

## Decision
- There are two builds of one source: the players' and the developer build (`specs/developer-build.md`). Which one it is is known while it is being built, and everything that is the developer build's alone, the harness included, is left out of the players' build, not switched off in it.
- A check that gates publishing looks for the developer build's words, name and address in the players' files, and fails if one is there. It also fails if they can't be found in the developer build, so that it can't pass by looking for the wrong thing.
- The developer build is published beside the players', at an address that isn't linked or listed. That keeps it out of the way; it doesn't keep it secret. Before the game is given to many people it can go behind a sign-in, or not be published at all, without touching the players' build.
- No key or password opens anything in the players' build: with nothing in there to unlock, there is nothing for a key to do.

## Consequences
- Each build has its own name, icon, storage and caches, though they share a web origin.
- Every change is built twice. The browser tests run on both: the players' build as players get it, and the harness and the switches on the developer build.
