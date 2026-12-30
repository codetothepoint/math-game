// Which tools a stall has (specs/towns-and-stalls.md TS-59, TS-60): the notepad always, and the calculator that fits its world's grade.
export type Tool = 'calc' | 'pad'
export type Calculator = 'basic' | 'scientific' | 'graphing'

/** TS-60's table. World 9's is the scientific one until there is a graphing one, and there is no basic one yet. */
export const calculatorOf = (world: number): Calculator | null =>
  world >= 9 ? 'graphing' : world >= 7 ? 'scientific' : world === 6 ? 'basic' : null

/** From left to right: the notepad is in the window's corner itself. */
export const toolsOf = (world: number): readonly Tool[] =>
  calculatorOf(world) ? ['calc', 'pad'] : ['pad']

/** The worlds whose stalls leave room for the tools' buttons. Once all of them do, this goes. */
export const READY: readonly number[] = [9]
