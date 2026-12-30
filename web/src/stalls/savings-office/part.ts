// What the Savings Office's two ways to play have in common (specs/stalls/w09-savings-office.md): one rate on a slider, or three
// offers with a dial each.
import type { ShopGame } from '../shop/kind.ts'
import type { Finger, Key, Point, Stage, Step } from '../../town-games/stage.ts'

export interface Part<R, W> {
  begin(round: R, work: W): void
  /** The next round is the other kind: nothing of this one stays. */
  end(): void
  layout(): void
  frame(dt: number): boolean
  /** Settles the round and says how it plays out. */
  steps(): Step[]
  readonly finger: Finger
  hint(): readonly [Point, Point] | null
  /** What only the scene says (../shop/kind.ts `ShopGame`). */
  facts?(): ReturnType<NonNullable<ShopGame<never>['facts']>>
}

/** A group for each layer, which is only drawn again when what is on it is another. */
export function layers<K extends string>(
  stage: Stage,
  names: readonly K[],
): Readonly<Record<K, (html: string) => void>> & { readonly clear: () => void } {
  const all = names.map((name) => {
    const g = stage.group()
    let was = ''
    const paint = (html: string): void => {
      if (html === was) return
      was = html
      g.innerHTML = html
    }
    return [name, paint] as const
  })
  const clear = (): void => {
    for (const [, paint] of all) paint('')
  }
  return { ...(Object.fromEntries(all) as Record<K, (html: string) => void>), clear }
}

/** So many notches on, or all the way; or a press, for a screen reader that can only press. */
export type Way = number | 'first' | 'last' | 'press'
const WAYS: Readonly<Record<string, Way>> = {
  ArrowLeft: -1,
  ArrowDown: -1,
  ArrowRight: 1,
  ArrowUp: 1,
  PageDown: -3,
  PageUp: 3,
  Home: 'first',
  End: 'last',
}
/** A key that is a slider (SO-41). */
export function slides(stage: Stage, name: string, go: (way: Way) => void): Key {
  const key = stage.key(name, () => {
    go('press')
  })
  key.node.setAttribute('role', 'slider')
  key.node.addEventListener('keydown', (e) => {
    const way = WAYS[e.key]
    if (way === undefined || e.ctrlKey || e.metaKey || e.altKey) return
    e.preventDefault()
    go(way)
    stage.wake()
  })
  return key
}

/** The steps of a result: when each begins, how long it lasts, what it moves and what it sounds like. */
export function timeline(touch: () => void): {
  readonly steps: Step[]
  readonly add: (at: number, lasts: number, move: (k: number) => void, sound?: () => void) => void
} {
  const steps: Step[] = []
  return {
    steps,
    add(at, lasts, move, sound) {
      steps.push({
        at,
        for: lasts,
        show(k) {
          move(k)
          touch()
        },
        ...(sound ? { sound } : {}),
      })
    },
  }
}
