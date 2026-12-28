// The Savings Office as the game opens it (specs/game-flow.md GF-28).
import { openShop } from '../shop/shop.ts'
import type { StallGame, StallHost } from '../types.ts'
import { SAVINGS } from './view.ts'

export const open = (box: HTMLElement, host: StallHost): StallGame => openShop(box, host, SAVINGS)
