// The rules of the busy bee (specs/games/w04-cogsworth.md CG-201 to CG-205). Corner 0 of a garden is the hive, the others are flowers.
export interface Garden {
  /** How many corners it has, the hive among them. */
  readonly n: number
  readonly lanes: readonly (readonly [a: number, b: number])[]
  /** Where each corner is from the middle of the bed, in a wide window and in a tall one: as far from each other as they go. */
  readonly wide: readonly (readonly [x: number, y: number])[]
  readonly tall: readonly (readonly [x: number, y: number])[]
}
const pairs = (list: string, by: string): [number, number][] =>
  list.split(' ').map((p) => {
    const [a = 0, b = 0] = p.split(by).map(Number)
    return [a, b]
  })
const garden = (lanes: string, wide: string, tall: string): Garden => ({
  n: pairs(wide, ',').length,
  lanes: pairs(lanes, '-'),
  wide: pairs(wide, ','),
  tall: pairs(tall, ','),
})
export const GARDENS: readonly Garden[] = [
  // A prism.
  garden(
    '0-1 0-3 1-2 1-5 2-3 2-4 3-4 4-5 0-5',
    '-269,150 -269,-150 273,-149 271,149 105,0 -103,0',
    '-241,-153 115,-352 243,146 -113,354 -12,112 13,-114',
  ),
  // A cube.
  garden(
    '0-1 0-3 1-2 1-6 2-3 2-5 3-4 4-5 4-7 5-6 6-7 0-7',
    '-321,132 -179,-171 324,-131 189,169 40,67 160,-41 -35,-68 -155,41',
    '-239,160 -136,-335 241,-153 128,342 42,160 94,-31 -46,-155 -95,34',
  ),
  // A pyramid with its corners cut off.
  garden(
    '0-1 0-2 1-2 1-7 2-3 3-4 3-5 4-5 4-10 5-6 6-7 6-8 7-8 8-9 9-10 9-11 10-11 0-11',
    '-280,147 -388,-97 -240,-25 -121,67 40,64 -61,-63 127,-71 21,-186 296,-141 410,81 245,34 153,175',
    '-185,278 -262,-21 -114,109 -79,-61 79,57 102,-102 -9,-225 -76,-375 190,-270 241,152 36,218 58,382',
  ),
  // Frucht’s: no two of its flowers are placed alike.
  garden(
    '0-1 0-7 1-2 1-11 2-3 2-10 3-4 3-5 4-5 4-9 5-6 6-7 6-8 7-8 8-9 9-10 10-11 0-11',
    '-411,80 -310,-136 -4,-186 312,-135 247,19 410,81 142,177 -143,177 3,76 101,-52 -102,-56 -246,19',
    '-126,344 -255,92 -225,-200 -20,-391 7,-213 203,-247 259,55 147,324 94,140 89,-50 -102,-41 -84,156',
  ),
  // Two rings of five.
  garden(
    '0-1 1-2 2-3 3-4 0-4 5-6 6-7 7-8 8-9 5-9 0-5 1-6 2-7 3-8 4-9',
    '-333,127 -223,-162 230,-160 418,73 120,179 -182,42 -75,-69 94,-64 230,29 1,70',
    '-258,64 -124,-345 208,-238 221,210 -82,372 -93,-1 -51,-182 98,-92 95,85 -49,188',
  ),
  // Hamilton’s own: the corners of a dodecahedron.
  garden(
    '0-1 0-5 5-10 10-6 10-15 15-16 1-2 1-6 6-11 11-7 11-16 16-17 2-3 2-7 7-12 12-8 12-17 17-18 3-4 3-8 8-13 13-9 13-18 18-19 4-0 4-9 9-14 14-5 14-19 19-15',
    '-279,147 -340,-124 89,-182 439,-48 197,168 -176,94 -235,-75 10,-117 304,-29 104,108 -244,21 -126,-95 182,-84 237,52 -62,100 -131,9 -41,-37 73,-42 148,15 21,43',
    '-142,329 -261,-30 -50,-385 233,-180 190,270 -111,199 -157,-71 -17,-264 150,-84 122,185 -163,57 -92,-172 92,-197 145,55 4,230 -61,88 -56,-30 16,-120 55,-8 39,112',
  ),
]

/** How it was left: which garden, and the corners the bee has called at, in order. Home again, the hive is the last of them too. */
export interface Round {
  readonly garden: number
  readonly way: readonly number[]
}
export const fresh = (garden: number): Round => ({ garden: garden % GARDENS.length, way: [0] })
export const NEW = fresh(0)
export const gardenOf = (r: Round): Garden => GARDENS[r.garden] ?? (GARDENS[0] as Garden)
export const bee = (r: Round): number => r.way.at(-1) ?? 0
export const isHome = (r: Round): boolean => r.way.length > gardenOf(r).n
export const joined = (g: Garden, a: number, b: number): boolean =>
  g.lanes.some(([p, q]) => (p === a && q === b) || (p === b && q === a))
/** Whether the bee can fly on to there from where it is: a flower it has not been to, or home when it has been to all (CG-201). */
export const canGo = (r: Round, to: number): boolean => {
  const g = gardenOf(r)
  if (isHome(r) || !joined(g, bee(r), to)) return false
  return to === 0 ? r.way.length === g.n : !r.way.includes(to)
}
export const onward = (r: Round): number[] =>
  Array.from({ length: gardenOf(r).n }, (_, i) => i).filter((i) => canGo(r, i))
/** What comes of a tap on a corner: on along a lane, back to one on the way (from where the bee is, one back), or nothing (CG-202). */
export function tap(r: Round, to: number): Round {
  if (isHome(r)) return r
  if (canGo(r, to)) return { ...r, way: [...r.way, to] }
  const i = r.way.indexOf(to)
  if (i < 0 || r.way.length < 2) return r
  return { ...r, way: r.way.slice(0, to === bee(r) ? -1 : i + 1) }
}

export const write = (r: Round): string => `${String(r.garden)}:${r.way.join(',')}`
export function read(text: string): Round | null {
  const [, garden = '', way = ''] = /^(\d):(0(?:,\d{1,2})*)$/.exec(text) ?? []
  if (!way || !GARDENS[Number(garden)]) return null
  let r = fresh(Number(garden))
  for (const to of way.split(',').slice(1).map(Number)) {
    if (!canGo(r, to)) return null
    r = tap(r, to)
  }
  return r
}
