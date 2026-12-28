// What the Savings Office's two test files share: playing a round by keys, right or in one of the ways it can be missed.
import { bestOf, notchOf, TIMES, type SavingsRound } from '../src/stalls/savings-office/rounds.ts'
import { isEven } from '../src/stalls/savings-office/compound.ts'
import { rateAt } from '../src/stalls/savings-office/rounds.ts'
import { run, type Stand } from './shop-stand.ts'

export const SLIDER = /each time$/
export const DIAL = /Times a year$/
export const RIBBON = /^Gold ribbon/
export const keyDown = (node: HTMLElement, key: string, times = 1): void => {
  for (let i = 0; i < times; i++)
    node.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }))
}
export function slideTo(g: Stand, notch: number): void {
  const { node } = g.key(SLIDER)
  keyDown(node, 'Home')
  keyDown(node, 'ArrowRight', notch)
  run(0.04)
}
export function setDial(g: Stand, card: number, times: number): void {
  const node = g.all(DIAL)[card]?.node
  if (!node) throw new Error('no dial')
  keyDown(node, 'Home')
  keyDown(
    node,
    'ArrowRight',
    TIMES.findIndex((t) => t === times),
  )
}
export function giveRibbon(g: Stand, card: number): void {
  const node = g.all(RIBBON)[card]?.node
  if (node?.getAttribute('aria-pressed') !== 'true') node?.click()
  run(0.04)
}
export function rightSavings(g: Stand, r: SavingsRound): void {
  if (r.kind === 'rate') {
    slideTo(g, notchOf(r))
    return
  }
  r.offers.forEach((o, i) => {
    setDial(g, i, o.times)
  })
  giveRibbon(g, bestOf(r.offers))
}
/** 0: the gain shared out evenly, or at level 4 a wrong dial. 1: as far off as it goes. 2: too low, or the wrong ribbon. */
export function missSavings(g: Stand, r: SavingsRound, which: number): void {
  if (r.kind === 'rate') {
    const all = Array.from({ length: r.slider.notches }, (_, i) => i)
    const even = all.find((i) => isEven(r, rateAt(r.slider, i))) ?? 0
    slideTo(g, which === 0 ? even : which === 1 ? r.slider.notches - 1 : 0)
    return
  }
  rightSavings(g, r)
  if (which === 0) setDial(g, 1, r.offers[1].times === 12 ? 6 : 12)
  else giveRibbon(g, (bestOf(r.offers) + 1) % 3)
}
