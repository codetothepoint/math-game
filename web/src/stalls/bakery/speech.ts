// specs/stalls/w04-bakery.md BK-63, BK-101, BK-102: every line Ada says is shown as a caption and
// spoken with the platform's text-to-speech where there is one. Speech starts only after the
// first tap, is skipped silently where missing, and never blocks a tap. Lines queue. BK-64: a
// read-aloud tap or a refusal is said at once, and the opening (lines marked `resume`) then
// carries on from the line it cut short, said again from its start; a line's `onSaid` runs only
// once it has been said in full.
import type { Clock } from './motion.ts'

/** How long a caption stays before the next queued line when nothing is spoken (ms). */
export function readingMs(line: string): number {
  const words = line.trim().split(/\s+/).filter(Boolean).length
  return Math.min(9000, Math.max(1600, 700 + words * 340))
}

export interface Speaker {
  /** Speaks `line`; calls `done` once when it ends, fails or is cancelled. */
  speak(line: string, done: () => void): void
  cancel(): void
}

/** The browser's speechSynthesis, or null where it is missing. */
export function browserSpeaker(win: Window = window): Speaker | null {
  const synth = (win as { speechSynthesis?: SpeechSynthesis }).speechSynthesis
  const Utterance = (win as { SpeechSynthesisUtterance?: typeof SpeechSynthesisUtterance })
    .SpeechSynthesisUtterance
  if (!synth || !Utterance) return null
  return {
    speak(line, done) {
      let finished = false
      const end = (): void => {
        if (finished) return
        finished = true
        done()
      }
      try {
        const u = new Utterance(line)
        u.lang = 'en-US'
        u.rate = 0.95
        u.onend = end
        u.onerror = end
        synth.speak(u)
      } catch {
        end()
      }
    },
    cancel() {
      try {
        synth.cancel()
      } catch {
        // nothing to cancel
      }
    },
  }
}

export interface Line {
  readonly text: string
  /** BK-64: part of a round's opening, which carries on after an interjection. */
  readonly resume?: boolean
  /** Called once the line has been said in full (never when it is cut short or dropped). */
  readonly onSaid?: () => void
}

export interface Ada {
  /** Queue lines after what is being said. */
  say(lines: readonly (string | Line)[]): void
  /** Say lines at once, dropping everything queued (the opening too). */
  sayNow(lines: string | readonly (string | Line)[]): void
  /**
   * BK-64: say lines at once, then carry on with the opening: a cut-short opening line is said
   * again from its start, the rest of the opening follows; anything else queued is dropped.
   */
  interject(lines: string | readonly (string | Line)[]): void
  /** The line on the caption. */
  readonly caption: string
  /** After the first tap: speak from now on, starting with the line on the caption. */
  unlock(): void
  setOn(on: boolean): void
  stop(): void
}

export function createAda(opts: {
  readonly clock: Clock
  readonly speaker: Speaker | null
  readonly show: (line: string) => void
}): Ada {
  const { clock, speaker, show } = opts
  let queue: Line[] = []
  let current: Line | null = null
  let caption = ''
  let token = 0
  let timer: number | null = null
  let unlocked = false
  let on = true
  let stopped = false

  const clearTimer = (): void => {
    if (timer !== null) clock.cancelTimer(timer)
    timer = null
  }

  const finish = (t: number): void => {
    if (t !== token || stopped) return
    clearTimer()
    const done = current
    current = null
    done?.onSaid?.()
    next()
  }

  const start = (line: Line): void => {
    current = line
    caption = line.text
    show(line.text)
    const t = ++token
    const ms = readingMs(line.text)
    if (speaker && unlocked && on) {
      // The caption's time is a floor; the end of speech moves on, with a fallback in case a
      // browser never reports it.
      let spoken = false
      let shown = false
      speaker.speak(line.text, () => {
        spoken = true
        if (shown) finish(t)
      })
      timer = clock.timer(
        () => {
          shown = true
          if (spoken) finish(t)
          else
            timer = clock.timer(() => {
              finish(t)
            }, 6000)
        },
        Math.min(ms, 1200),
      )
    } else {
      timer = clock.timer(() => {
        finish(t)
      }, ms)
    }
  }

  function next(): void {
    if (stopped || current) return
    const line = queue.shift()
    if (line) start(line)
  }

  const toLines = (lines: readonly (string | Line)[]): Line[] =>
    lines.map((l) => (typeof l === 'string' ? { text: l } : l))

  /** Stop the line being said; returns it (it has not been said in full). */
  const cut = (): Line | null => {
    token++
    clearTimer()
    speaker?.cancel()
    const was = current
    current = null
    return was
  }

  return {
    get caption() {
      return caption
    },
    say(lines) {
      if (stopped) return
      queue.push(...toLines(lines))
      next()
    },
    sayNow(lines) {
      if (stopped) return
      cut()
      queue = toLines(typeof lines === 'string' ? [lines] : lines)
      next()
    },
    interject(lines) {
      if (stopped) return
      const was = cut()
      const rest = [...(was?.resume ? [was] : []), ...queue].filter((l) => l.resume === true)
      queue = [...toLines(typeof lines === 'string' ? [lines] : lines), ...rest]
      next()
    },
    unlock() {
      if (unlocked || stopped) return
      unlocked = true
      // Say the line on the caption again, now that it can be heard.
      if (current && speaker && on) {
        const line = current
        const rest = queue
        token++
        clearTimer()
        current = null
        queue = [line, ...rest]
        next()
      }
    },
    setOn(value) {
      on = value
      if (!on) speaker?.cancel()
    },
    stop() {
      stopped = true
      token++
      clearTimer()
      speaker?.cancel()
      queue = []
      current = null
    },
  }
}
