// specs/stalls/w04-bakery.md BK-63, BK-101, BK-102: every line Ada says is shown as a caption and
// spoken with the platform's text-to-speech where there is one. Speech starts only after the
// first tap, is skipped silently where missing, and never blocks a tap. Lines queue. A caption
// stays up until its line has actually finished being spoken (or, with no speech, for its reading
// time), so captions never run ahead of speech. BK-64: a read-aloud tap or a refusal is said at
// once, and the lines it cut short (the opening, a result, marked `resume`) then carry on from
// the line cut, said again from its start; a line's `onSaid` runs only once it has been said in
// full.
import type { Clock } from './motion.ts'

/** How long a caption stays before the next queued line when nothing is spoken (ms). */
export function readingMs(line: string): number {
  const words = line.trim().split(/\s+/).filter(Boolean).length
  return Math.min(9000, Math.max(1600, 700 + words * 340))
}

/** The least a spoken line's caption stays up, however fast the speech (ms). */
export const CAPTION_FLOOR_MS = 1200

/**
 * BK-101: when a browser never reports the end of a spoken line, the line ends after this long
 * (ms). It scales with the line, so a slow voice on a long line is never cut off by it.
 */
export function fallbackMs(line: string): number {
  return Math.max(6000, 2 * readingMs(line))
}

export interface Speaker {
  /**
   * Speaks `line`; calls `done` once when it ends (`said` true), or fails or is cancelled
   * (`said` false).
   */
  speak(line: string, done: (said?: boolean) => void): void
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
      const end = (said: boolean): void => {
        if (finished) return
        finished = true
        done(said)
      }
      try {
        const u = new Utterance(line)
        u.lang = 'en-US'
        u.rate = 0.95
        u.onend = () => {
          end(true)
        }
        u.onerror = () => {
          end(false)
        }
        synth.speak(u)
      } catch {
        end(false)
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
  /** BK-64, BK-101: part of a round's opening or its result, which carries on after an interjection. */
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
  let timers: number[] = []
  /** When the line on the caption started (clock ms). */
  let began = 0
  let unlocked = false
  let on = true
  let stopped = false

  const clearTimers = (): void => {
    for (const id of timers) clock.cancelTimer(id)
    timers = []
  }
  const after = (ms: number, fn: () => void): void => {
    timers.push(clock.timer(fn, Math.max(0, ms)))
  }

  const finish = (t: number): void => {
    if (t !== token || stopped) return
    clearTimers()
    const done = current
    current = null
    done?.onSaid?.()
    next()
  }

  /** The line on the caption ends when its reading time (from its start) is up. */
  const captionOnly = (t: number, text: string): void => {
    clearTimers()
    after(readingMs(text) - (clock.now() - began), () => {
      finish(t)
    })
  }

  const start = (line: Line): void => {
    current = line
    caption = line.text
    show(line.text)
    const t = ++token
    began = clock.now()
    if (speaker && unlocked && on) {
      // BK-101: the caption stays until the speech has really ended (with a short floor); a line
      // whose end is never reported ends after `fallbackMs`, counted as said, since the caption
      // has been up far longer than its reading time.
      let spoken = false
      let floor = false
      after(Math.min(readingMs(line.text), CAPTION_FLOOR_MS), () => {
        floor = true
        if (spoken) finish(t)
      })
      after(fallbackMs(line.text), () => {
        speaker.cancel()
        finish(t)
      })
      speaker.speak(line.text, (said = true) => {
        if (t !== token || stopped) return
        if (!said) {
          // Speech failed: the caption keeps its reading time.
          captionOnly(t, line.text)
          return
        }
        spoken = true
        if (floor) finish(t)
      })
    } else {
      captionOnly(t, line.text)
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
    clearTimers()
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
        clearTimers()
        current = null
        queue = [line, ...rest]
        next()
      }
    },
    setOn(value) {
      const was = on
      on = value
      if (was && !on) {
        // The line being spoken stays up for the rest of its reading time.
        const t = ++token
        speaker?.cancel()
        if (current) captionOnly(t, current.text)
      }
    },
    stop() {
      stopped = true
      token++
      clearTimers()
      speaker?.cancel()
      queue = []
      current = null
    },
  }
}
