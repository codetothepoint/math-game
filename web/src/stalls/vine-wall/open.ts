// The Vine Wall as the game opens it (specs/game-flow.md GF-28).
import { openShop } from '../shop/shop.ts'
import type { StallGame, StallHost } from '../types.ts'
import { VINE_WALL } from './view.ts'

export const open = (box: HTMLElement, host: StallHost): StallGame => openShop(box, host, VINE_WALL)
