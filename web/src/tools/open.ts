// How a stall is opened, from its town and from the harness alike: with its world's tools over it (specs/towns-and-stalls.md TS-59).
import type { BuiltStall } from '../stalls/registry.ts'
import type { StallGame, StallHost, StallModule } from '../stalls/types.ts'
import { READY, toolsOf } from './set.ts'
import type { makeTools, ToolsEnv } from './tools.ts'

export interface Around extends Pick<ToolsEnv, 'read' | 'write'> {
  /** A tool was opened or put away, which is a step back more or less (GF-22). */
  changed(): void
}
export type OpenStall = (box: HTMLElement, host: StallHost, around: Around) => StallGame

/** The stall's part, and the tools' where its world has them (GF-26). */
export async function loadStall({ load, world }: BuiltStall): Promise<OpenStall> {
  const [part, tools] = await Promise.all([
    load(),
    READY.includes(world) ? import('./tools.ts') : null,
  ])
  return tools ? withTools(part, tools.makeTools, world) : (box, host) => part.open(box, host)
}
export const withTools =
  (part: StallModule, make: typeof makeTools, world: number): OpenStall =>
  (box, host, around) => {
    const layer = make(box, {
      ...around,
      tools: toolsOf(world),
      play: (effect) => {
        host.play(effect)
      },
    })
    let covered = false
    let game: StallGame
    try {
      game = part.open(box, {
        ...host,
        tools: layer.stall,
        topBar(bar) {
          covered = bar.hidden
          layer.cover(covered)
          host.topBar(bar)
        },
      })
    } catch (error) {
      // It is tried again with tools of its own.
      layer.stop()
      throw error
    }
    return {
      ...game,
      // A lesson lies over an open tool, and goes first.
      back: () => (!covered && layer.back()) || game.back(),
      covered: () => (layer.stall.open === null ? game.covered() : 1 + Number(game.covered())),
      rest() {
        layer.rest()
        game.rest()
      },
      stop() {
        game.stop()
        layer.stop()
      },
    }
  }
