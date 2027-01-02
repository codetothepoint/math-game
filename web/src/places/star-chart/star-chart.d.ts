// The star chart, with the start menu's picture and the intro's close-up in the same scene (specs/game-flow.md GF-02,
// GF-03; specs/towns-and-stalls.md TS-20 to TS-22, TS-48).
export interface ChartWorld {
  readonly n: number
  readonly name: string
  readonly line: string
  readonly built?: boolean
}
export const WORLDS: readonly ChartWorld[]

export interface StarChart {
  readonly hero: { setMood(mood: 'calm' | 'curious' | 'glad'): void }
  pause(on: boolean): void
  /** The camera right up against the tail light, and back out to the menu. */
  closeUp(): void
  pullOut(ms: number): Promise<void>
  toMenu(): Promise<void>
  /** Out to the chart, where the ship waits beside a world. */
  toStars(world: number): Promise<void>
  /** Draws the worlds again that have opened, or closed, since. show: one that opened comes out of the fog before the player's eyes. */
  refresh(show?: boolean): Promise<void>
  /** TS-66: the ship goes to another world along the route. Then that world is picked, as a tap on it would. */
  travel(world: number): Promise<void>
  /** Down to a world, until it fills the view. */
  land(world: number): Promise<void>
  /** Closes the picked world. True where one was open. */
  unpick(): boolean | undefined
  skip(): void
  dispose(): void
}
export function makeStarChart(
  host: HTMLElement,
  env: {
    readonly calm: boolean
    readonly start: 'menu' | 'stars'
    /** The world the ship stands at. */
    readonly at: number
    /** Whether whoever is playing can go to a built world. Asked as the chart is made, and when it is told to draw again. */
    isOpen?(world: number): boolean
    /** An open world was tapped that the ship isn't beside: nothing moves until `travel`. */
    onTrip?(world: ChartWorld): void
    /** A world was picked; null as its card closes. */
    onPick(world: ChartWorld | null, globe?: unknown): void
    onReady(): void
    onLost(): void
  },
): StarChart
