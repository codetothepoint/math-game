// The penny frog's rules (specs/games/w04-hearthbake.md HG-901 to HG-905), with no screen.

export const TEN = 10
export interface Coins {
  /** In the frog's belly. */
  readonly pennies: number
  /** In the dish. */
  readonly dimes: number
  /** Whether a dollar has come. */
  readonly dollar: boolean
}
export const NEW: Coins = { pennies: 0, dimes: 0, dollar: false }

/** One penny more, and what the frog coughs up for it: a dime for the tenth, and a dollar too for the tenth dime. */
export function toss(c: Coins): { readonly coins: Coins; readonly up: null | 'dime' | 'dollar' } {
  if (c.pennies + 1 < TEN) return { coins: { ...c, pennies: c.pennies + 1 }, up: null }
  if (c.dimes + 1 < TEN) return { coins: { ...c, pennies: 0, dimes: c.dimes + 1 }, up: 'dime' }
  return { coins: { pennies: 0, dimes: 0, dollar: true }, up: 'dollar' }
}

export const write = (c: Coins): string =>
  `${String(c.dimes)}${String(c.pennies)}${c.dollar ? '$' : ''}`
export function read(text: string): Coins | null {
  const m = /^(\d)(\d)(\$?)$/.exec(text)
  return m ? { dimes: Number(m[1]), pennies: Number(m[2]), dollar: m[3] === '$' } : null
}
