// How long each part of a result takes, and what is heard of it (specs/stalls/w04-town-hall-errands.md §3).
import type { Step } from '../../town-games/stage.ts'
import type { Shop } from '../shop/kind.ts'
import { restOf, unitOf, type Errand, type Verdict } from './rounds.ts'

type Sound = Parameters<Shop['play']>[0]
/** What a result shows, each from 0 to 1. */
export const still = () => ({
  clear: 0,
  come: 0,
  then: 0,
  set: 0,
  fill: 0,
  gag: 0,
  cheer: 0,
  why: 0,
})

export type Part = keyof ReturnType<typeof still>

export function timing(
  errand: Errand,
  verdict: Verdict,
  shop: Shop,
  set: (what: Part, k: number) => void,
): Step[] {
  const steps: Step[] = []
  const step = (at: number, lasts: number, what: Part, ...sounds: readonly Sound[]): void => {
    steps.push({
      at,
      for: lasts,
      show: (k) => {
        set(what, k)
      },
      sound: () => {
        for (const name of sounds) shop.play(name)
      },
    })
  }
  const people = unitOf(errand.kind) === 'people'
  step(0.02, 0.3, 'clear', 'cloth')
  step(0.2, 1.2, 'come', people ? 'patter' : 'tumble')
  let t = 1.65
  if (errand.then) {
    step(
      t,
      0.95,
      'then',
      errand.then.op === '+' ? (people ? 'patter' : 'tumble') : people ? 'patter' : 'bleat',
    )
    t += 1.1
  }
  step(t, 0.7, 'set', people ? 'blocks' : 'thump')
  t += 0.5
  step(t, 1.5, 'fill', 'hop')
  steps.push(
    {
      at: t + 0.6,
      sound: () => {
        shop.play('hop')
      },
    },
    {
      at: t + 1.1,
      sound: () => {
        shop.play('hop')
      },
    },
  )
  t += 1.65
  const part = restOf(errand) > 0
  if (verdict === 'right') {
    step(t, 2, 'cheer', 'bell', 'dance')
    step(t + 0.35, 1.7, 'gag', errand.kind === 'wagons' ? 'windup' : people ? 'gulp' : 'star')
    t += 2.2
  } else if (verdict === 'few') {
    step(t, 1.7, 'gag', errand.kind === 'wagons' ? 'windup' : 'wobble')
    steps.push({
      at: t + 0.6,
      sound: () => {
        shop.play('tumble')
      },
    })
    t += 1.9
  } else {
    step(
      t,
      1.9,
      'gag',
      people
        ? errand.kind === 'wagons'
          ? 'bleat'
          : 'quack'
        : part && errand.ask === 'full'
          ? 'creak'
          : 'gulp',
    )
    steps.push({
      at: t + 0.75,
      sound: () => {
        shop.play(people ? 'flap' : errand.ask === 'full' ? 'tumble' : 'hiccup')
      },
    })
    t += 2.1
  }
  step(t, 0.5, 'why', 'write')
  return steps
}
