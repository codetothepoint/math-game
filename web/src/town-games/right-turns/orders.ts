// The ten orders of Right turns only (specs/games/w04-compass-point.md CO-901, CO-905): each a small town of crossings with lanes
// between them, where the cart stands and which way it looks, and where the child waits. The fewest steps to the child grow from one
// to the next; that there is a way, and how long it is, is tried in the tests.

/** Up, right, down and left on the map: each is a turn to the right of the one before. */
export const WAYS = [[0, -1], [1, 0], [0, 1], [-1, 0]] as const // prettier-ignore
export interface Order {
  /** How many crossings there are across and down. */
  readonly w: number
  readonly h: number
  /** Where the cart sets out, and which of the four ways it looks. */
  readonly from: readonly [x: number, y: number, way: number]
  readonly to: readonly [x: number, y: number]
  /** Where there is no lane between two crossings that are side by side: the left or the upper one first. */
  readonly shut: readonly string[]
  /** Who it is for. */
  readonly who: 'chandra' | 'inge'
}
// prettier-ignore
export const ORDERS: readonly Order[] = [
  { w: 3, h: 3, from: [1, 2, 0], to: [2, 1], shut: [], who: 'inge' },
  { w: 3, h: 3, from: [1, 1, 0], to: [0, 1], shut: [], who: 'chandra' },
  { w: 4, h: 3, from: [2, 2, 0], to: [1, 1], shut: ['1,0-2,0', '1,2-2,2'], who: 'inge' },
  { w: 4, h: 3, from: [3, 1, 3], to: [3, 2], shut: ['1,2-2,2', '2,0-2,1'], who: 'chandra' },
  { w: 4, h: 4, from: [2, 0, 2], to: [2, 2], shut: ['0,1-0,2', '2,1-2,2', '1,2-2,2', '1,2-1,3'], who: 'inge' },
  { w: 4, h: 4, from: [1, 2, 2], to: [2, 2], shut: ['1,1-2,1', '1,1-1,2', '2,1-2,2', '1,2-2,2'], who: 'chandra' },
  { w: 5, h: 4, from: [3, 0, 2], to: [3, 2], shut: ['1,3-2,3', '3,2-4,2', '3,1-3,2', '0,1-0,2'], who: 'inge' },
  { w: 5, h: 4, from: [1, 2, 3], to: [1, 3], shut: ['2,0-3,0', '0,1-0,2', '4,1-4,2', '1,3-2,3'], who: 'chandra' },
  { w: 5, h: 4, from: [4, 1, 3], to: [4, 3], shut: ['1,0-2,0', '4,1-4,2', '1,3-2,3'], who: 'inge' },
  { w: 5, h: 4, from: [1, 3, 0], to: [0, 3], shut: ['2,0-3,0', '2,1-2,2', '1,2-2,2', '2,3-3,3'], who: 'chandra' },
]
