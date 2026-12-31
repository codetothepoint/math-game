// The three mirrors' rules (specs/games/w04-fairgrounds.md FF-501 to FF-503).
export interface Mirror {
  /** How tall whatever stands before it is in it, beside how tall it is. */
  readonly tall: number
  /** Head over heels, as the inside of a spoon shows a face: and what is left is right as well. */
  readonly over: boolean
  readonly said: string
}
export const MIRRORS: readonly Mirror[] = [
  { tall: 2, over: false, said: 'In this mirror AST-3R is twice as tall.' },
  { tall: 0.5, over: false, said: 'In this mirror AST-3R is half as tall.' },
  {
    tall: 1,
    over: true,
    said: 'In this mirror AST-3R is upside down, as in the inside of a spoon.',
  },
]
export const next = (n: number): number => (n + 1) % MIRRORS.length
/** Kept: that it has been found. */
export const isRead = (text: string): boolean => text === '1'
