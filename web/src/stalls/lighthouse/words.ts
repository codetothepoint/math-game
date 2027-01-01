// specs/stalls/w04-lighthouse.md §3 to §6: every word Lighthouse shows or a screen reader reads.
import type { LessonPage } from '../bakery/logic/copy.ts'
import type { Bit } from '../shop/board.ts'
import { GIVEN } from '../shop/look.ts'
import { firstOf, FULL, type Call, type Job, type Kind, type Work } from './rounds.ts'

// ── the job (LH-26) ──
export const OPENING = 'A boat is lost in the fog. Turn the lamp to find it.'
export const OPENINGS = { 5: 'Start at the red buoy. Turn the lamp to find the boat.' } as const
export const openingOf = (job: Job): string => (job.from ? OPENINGS[5] : OPENING)
export const RESULT = { right: 'Yes. Everybody is home.' } as const

// ── on the screen (LH-27) ──
export const FLASH = 'Flash the lamp'
export const TURN = 'Turn'
/** LH-02: what is counted on the dial. */
export const marksOf = (job: Pick<Job, 'marks'>): string =>
  job.marks < 30 ? `Each small mark: ${deg(job.marks)}` : `Each mark: ${deg(job.marks)}`
/** What the signs say: the one at the place that turns start from says that too. */
export const PIER = { start: 'Start: pier', other: 'Pier' } as const
export const BUOY = ['Start:', 'red buoy'] as const
export const ROUND = 'All the way round is 360°'
export const WHY = 'How far each boat was'
export const FOUND = 'Boats found:'
export const foundOf = (n: number): string => `${FOUND} ${String(n)} of 3`
export const deg = (n: number): string => `${String(n)}°`
/** "1/4 turn", "whole turn" or "120°". */
export const saidOf = ({ part, turn }: Pick<Call, 'part' | 'turn'>): string =>
  part
    ? part[0] === part[1]
      ? 'whole turn'
      : `${String(part[0])}/${String(part[1])} turn`
    : deg(turn)
/** LH-05: the call in its three rows. */
export const callOf = (job: Job, call: Call): readonly [string, string, string] => [
  call.part ? 'I’m lost. Make a' : call.back ? 'I’m lost. Turn back' : 'I’m lost. Turn',
  saidOf(call),
  job.from ? 'from the red buoy' : 'from the pier',
]
/** LH-12. */
export const CALLED: Readonly<Record<Kind, string>> = {
  tug: 'a tugboat',
  duck: 'a duck boat',
  sail: 'a cat in a sailboat',
  canoe: 'a dog in a canoe',
  sub: 'a submarine',
  ferry: 'a ferry with a giraffe',
  raft: 'a bear on a raft',
  whale: 'a whale',
  paper: 'a mouse in a paper boat',
  bath: 'a hippo in a bathtub',
  teacup: 'a frog in a teacup',
  longship: 'sheep in a longship',
}
export const foundLine = (who: Kind): string => `You found ${CALLED[who]}.`
/** LH-07, LH-19, LH-21: what the player did, and which way to go. Once a boat waits on the sea it may be in the light, but it isn’t lost. */
export function missLine(job: Job, call: Call, turned: number): string {
  const none = job.calls.indexOf(call) > 0 ? 'No lost boat here.' : 'Nobody here.'
  const far = Math.abs(turned)
  const other = job.from > 0 && turned < 0 !== call.back
  if (other)
    return call.back
      ? `${none} You turned ${deg(far)} from the red buoy. This boat says turn back.`
      : `${none} You turned back ${deg(far)} from the red buoy. This boat doesn’t say back.`
  // The same words as the boat's, where its level has them for what the player did.
  const same = call.part
    ? [
        [1, 4],
        [1, 2],
        [3, 4],
        [1, 1],
      ]
        .concat(
          job.level === 2
            ? [
                [1, 12],
                [1, 8],
                [1, 6],
                [1, 3],
                [3, 8],
              ]
            : [],
        )
        .find(([n = 0, d = 1]) => (n * FULL) / d === far)
    : undefined
  const did = same
    ? `You made a ${saidOf({ part: [same[0] ?? 0, same[1] ?? 1], turn: far })}.`
    : `You turned ${call.back ? 'back ' : ''}${deg(far)}${job.from ? ' from the red buoy' : ''}.`
  const lot = Math.abs(call.turn - far) > 45
  return `${none} ${did} ${
    far < call.turn
      ? `Turn a ${lot ? 'lot' : 'little'} farther.`
      : `That’s ${lot ? 'much' : 'a little'} too far.`
  }`
}
/** Round past the pier: the sum of the two numbers isn’t where it is. */
const pastPier = (by: number): string => `goes ${deg(by)} past 0°`
/** LH-13: what a call comes to. */
export function comesTo(job: Job, call: Call): string {
  const { turn, part, back, at } = call
  if (part) {
    const [n, d] = part
    if (job.level === 1) return `= ${deg(turn)}`
    return n === 1
      ? `360° ÷ ${String(d)} = ${deg(turn)}`
      : `${String(n)} × ${deg(FULL / d)} = ${deg(turn)}`
  }
  if (job.level === 2)
    return `= ${{ 45: '1/8', 90: '1/4', 180: '1/2', 270: '3/4' }[turn] ?? ''} turn`
  if (job.level === 3) return `${String(turn / 30)} × 30° = ${deg(turn)}`
  if (job.from) {
    const end = back ? job.from - turn : job.from + turn
    if (end < 0) return pastPier(-end)
    if (end > FULL) return pastPier(end - FULL)
    return `${deg(job.from)} ${back ? '−' : '+'} ${deg(turn)} = ${deg(at)}`
  }
  const quarter = Math.floor(turn / 90) * 90
  return quarter
    ? `${deg(quarter)} + ${deg(turn - quarter)} = ${deg(turn)}`
    : `${String(turn / 10)} × 10° = ${deg(turn)}`
}

// ── for a screen reader, and on the keys (LH-25) ──
const say = (s: string): string => s.replaceAll('°', ' degrees')
export const NAME = {
  on: (by: number) => `Turn the lamp on ${String(by)} degrees`,
  back: (by: number) => `Turn the lamp back ${String(by)} degrees`,
  turned: (by: number) =>
    by === 0
      ? 'The lamp is where it starts.'
      : `The lamp is turned ${String(Math.abs(by))} degrees${by < 0 ? ' back' : ''}.`,
  call(job: Job, w: Work): string {
    const call = job.calls[w.found]
    if (!call) return ''
    const [a, b, c] = callOf(job, call)
    return say(`Boat ${String(w.found + 1)} of 3 calls: ${a} ${b} ${c}.`)
  },
  job: (job: Job) =>
    job.from ? `The red buoy is at ${String(job.from)} degrees. ` : 'The pier is at 0 degrees. ',
  line: say,
  end: (job: Job) =>
    say(job.calls.map((c) => `${callOf(job, c)[1]}: ${comesTo(job, c)}.`).join(' ')),
} as const

// ── the lessons (LH-28, LH-29) ──
export const LESSONS: readonly (readonly LessonPage[])[] = [
  [
    {
      head: 'All the way round',
      text: 'Turn until you are back where you began. That is 1 full turn.',
    },
    {
      head: 'Part of a turn',
      text: 'Cut the full turn into 5 equal parts. One of them is a 1/5 turn.',
    },
    {
      head: 'Count in degrees',
      text: 'A full turn is 360 small steps, called degrees. 360 ÷ 5 = 72, so a 1/5 turn is 72°.',
    },
  ],
  [
    {
      head: 'An angle is a turn',
      text: 'Two lines that meet make an *angle*. It says how far to turn from one to the other.',
    },
    {
      head: 'Longer lines, same angle',
      text: 'Long lines don’t make a bigger angle. Only more turning does.',
    },
    {
      head: 'One degree',
      text: 'A *degree* is 1/360 of a full turn. An angle of 72 of them is 72°.',
    },
  ],
]

/** LH-31, TS-57. A lookout never counts back, so at level 5 it is a boat that doesn't either. */
export function footOf(job: Job): Bit[] {
  const call = job.calls.find((c) => !c.back) ?? job.calls[0]
  const n: Bit = { chip: saidOf(call), fill: '#fff3d0', ink: GIVEN }
  if (call.part) return ['Your first boat says ', n, '. How many degrees would a lookout say?']
  const digits = [...String(call.turn).padStart(3, '0')].join('-')
  return job.from
    ? ['One boat says ', n, ` from the red buoy. A lookout says: ${digits}.`]
    : ['Your first boat says ', n, `. A lookout says: ${digits}.`]
}
export const REAL = {
  title: 'Do lighthouses really turn?',
  panels: [
    {
      head: 'The lens goes round',
      text: 'At Split Rock in Minnesota the lens weighed 1,500 pounds. It went round floating on liquid metal.',
    },
    {
      head: 'Flashes are names',
      text: 'Many lighthouses flash in a pattern of their own. Sailors time it to know which one they see.',
    },
    {
      head: 'Say it in degrees',
      text: 'A Navy lookout says where things are in degrees, always with three digits. 0-9-0 is straight off to the right.',
    },
  ],
  foot: footOf(firstOf(1)),
} as const
