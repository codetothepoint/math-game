export interface Scope {
  readonly root: ShadowRoot
  readonly signal: AbortSignal
  addEventListener(
    type: string,
    f: (event: never) => void,
    options?: boolean | AddEventListenerOptions,
  ): void
  requestAnimationFrame(f: (t: number) => void): number
  setTimeout(f: () => void, ms: number): number
  setInterval(f: () => void, ms: number): number
  clearTimeout(id: number): void
  over(): void
}
/** A shadow root on `host` whose listeners, timers and frames all end with `over()`. */
export function makeScope(host: HTMLElement, css: string, html: string): Scope
export function watchContext(
  canvas: HTMLCanvasElement,
  signal: AbortSignal,
  onLost: () => void,
  onBack: () => void,
): void
