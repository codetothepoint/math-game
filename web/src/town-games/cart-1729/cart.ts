// Cart 1729's rules (specs/games/w04-hearthbake.md HG-601 to HG-603), with no screen: the two ways to pack the same blocks as two
// solid cubes, by how many blocks each has along an edge.

export const PACKED = [
  [12, 1],
  [10, 9],
] as const
export const blocks = (way: readonly number[]): number => way.reduce((sum, n) => sum + n ** 3, 0)
export const repack = (way: number): number => 1 - way

export const write = String
export const read = (text: string): number | null => (/^[01]$/.test(text) ? Number(text) : null)
