/** What a prank keeps: that it has been played to its end once (specs/town-games.md TG-39). */
export const FOUND = '1'
export const read = (text: string): true | null => (text === FOUND ? true : null)
