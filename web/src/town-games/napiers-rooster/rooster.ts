// The rules of Napier's rooster (specs/games/w04-port-ledger.md PG-601 to PG-603).
/** How long the soot stays on whoever has petted it, in seconds. */
export const SOOTY = 24
/** Found is all there is to keep. */
export const read = (text: string): true | null => (text === '1' ? true : null)
