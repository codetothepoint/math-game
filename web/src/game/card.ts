// The card beside what the player picked: a town, a world, or the sign of something closed (specs/game-flow.md GF-07,
// specs/towns-and-stalls.md TS-48, TS-53, TS-63, TS-65). This is what it says and how it is laid out; the game decides the rest.
import { el } from '../dom.ts'
import { BEACON, HOUSE, LANTERN } from './icons.ts'

export interface Light {
  readonly lit: boolean
  /** What lit it, or what it stands for. */
  readonly name?: string
}
/** A row of lanterns or beacons, one for each thing to do well at. */
export interface Lights {
  readonly kind: 'lantern' | 'beacon'
  /** What they are, in words. */
  readonly title: string
  readonly each: readonly Light[]
}
export interface Spot {
  readonly name: string
  readonly note: string
  readonly open: boolean
}
export interface Card {
  /** A few small words over the name. */
  readonly over?: string
  readonly name: string
  readonly line?: string
  /** What is there. */
  readonly spots?: readonly Spot[]
  readonly lights?: readonly Lights[]
  /** How to light them. */
  readonly how?: string
  readonly note?: string
  /** What stands in place of the button. */
  readonly not?: string
  readonly action?: string
  readonly go?: () => void
  /** Another button, that only closes it. */
  readonly close?: string
}

const drawn = (picture: string): Node => {
  const box = document.createElement('template')
  box.innerHTML = picture
  return box.content
}

function row({ kind, title, each }: Lights): HTMLElement {
  const list = el('ul', { class: 'lights' })
  for (const { lit, name } of each) {
    const one = el(
      'li',
      { class: lit ? 'lit' : undefined },
      drawn((kind === 'lantern' ? LANTERN : BEACON)(lit)),
      name && el('span', {}, name),
      el('span', { class: 'said' }, lit ? ' lit' : ' not lit yet'),
    )
    list.append(one)
  }
  return el('div', { class: 'lit-of' }, el('h3', {}, title), list)
}

/** Writes the card's words. What is pressed on it is the game's. */
export function write(into: HTMLElement, card: Card, press: (what: 'go' | 'close') => void): void {
  const button = (words: string, what: 'go' | 'close', look: string): HTMLElement => {
    const b = el('button', { class: look, type: 'button' }, words)
    b.addEventListener('click', () => {
      press(what)
    })
    return b
  }
  const spots =
    card.spots &&
    el(
      'ul',
      { class: 'spots' },
      ...card.spots.map(({ name, note, open }) =>
        el('li', { class: open ? undefined : 'shut' }, drawn(HOUSE), name, el('i', {}, note)),
      ),
    )
  into.replaceChildren(
    ...[
      card.over && el('p', { class: 'over-it' }, card.over),
      el('h2', {}, card.name),
      card.line && el('p', {}, card.line),
      spots,
      card.lights && el('div', { class: 'rows' }, ...card.lights.map(row)),
      card.how && el('p', { class: 'how' }, card.how),
      card.note && el('small', {}, card.note),
      card.not && el('span', { class: 'not' }, card.not),
      card.go && card.action && button(card.action, 'go', 'big'),
      card.close && button(card.close, 'close', 'big keep'),
    ].filter((x): x is HTMLElement => x instanceof HTMLElement),
  )
}
