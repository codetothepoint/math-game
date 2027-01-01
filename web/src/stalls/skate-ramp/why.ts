// Why a jump went as it did (specs/stalls/w04-skate-ramp.md SK-15): a line up the face of the player's ramp, and one in dashes where its
// top had to be. Where their tags go is worked out once for each result.
import type { Rect } from '../shop/kind.ts'
import type { Scene } from './hands.ts'
import { boardHigh, sitsAt, type Plan } from './plan.ts'
import { offBy, steepOf, type Job, type Work } from './rounds.ts'
import { apart, boxOf, marks, markSize, tagSize, type Mark } from './tags.ts'
import { deg, LABELS, yoursOf } from './words.ts'

const all = new WeakMap<Plan, Map<string, Why>>()
export interface Why {
  /** The player's own line first. */
  readonly lines: readonly Mark[]
  /** SK-04: whether the tags of the wedges have room there as well. */
  readonly tags: boolean
}
/** What the tags keep clear of: what has to be seen, and whoever came down there. */
function around(
  q: Plan,
  job: Job,
  work: Work,
  k: number,
): { must: Rect[]; may: Rect[]; who: Rect | null } {
  const ramp = q.ramps[k]
  const off = offBy(job, work)[k] ?? 0
  const must = [...q.goals, ...(q.clue ? [q.clue] : [])]
  if (!ramp) return { must, may: [], who: null }
  const { roof, hay, rider: high, ground } = q
  // Who sits on the ground after going straight up: back where they set off, or in front of the hay.
  const half = high * (q.ramps.length > 1 ? 0.25 : 0.3)
  const who: Rect | null =
    off <= 0 ? null : { x: sitsAt(q, k) - half, y: ground - high, w: 2 * half, h: high }
  if (q.ramps.length > 1)
    return {
      must: [...must, { ...roof, h: 16 + boardHigh(roof) }],
      may: [
        // Who is in the hay, and it. A post may be behind a tag.
        { ...hay, y: hay.y - high * 0.5, h: hay.h + high * 0.5 },
        ...(who ? [who] : []),
        // Those who are on the deck.
        ...(off ? [] : [{ ...roof, y: roof.y - high, h: high }]),
      ],
      who,
    }
  const on = off === 0 ? high : high * 0.3
  const may: Rect[] = [
    { ...roof, x: roof.x - 9, y: roof.y - on, w: roof.w + 9, h: roof.h + on },
    hay,
  ]
  // In front of the hay, or in it from above.
  if (who) may.push(who)
  if (off < 0) may.push({ ...hay, y: hay.y - high * 0.5, h: high * 0.5 })
  return { must, may, who }
}
export function whyOf(scene: Scene, k: number): Why {
  const { plan: q, job, work, seen } = scene
  let kept = all.get(q)
  if (!kept) all.set(q, (kept = new Map()))
  const key = `${String(k)} ${JSON.stringify(work.piles)}`
  const was = kept.get(key)
  if (was) return was
  const ramp = q.ramps[k]
  if (!ramp) return { lines: [], tags: true }
  const [steep, need] = [steepOf(job, work)[k] ?? 0, job.needs[k] ?? 0]
  const size = tagSize(q, true)
  const yours = yoursOf(job, work, k)
  const rest = steep === need ? [] : [[need, `${LABELS.need} ${deg(need)}`] as const]
  const { must, may, who } = around(q, job, work, k)
  // The other ramp, and the half that its own tags go in.
  const other = q.ramps[1 - k]
  if (other) {
    const a = ((steepOf(job, work)[1 - k] ?? 0) * Math.PI) / 180
    const [w, h] = [other.R * 0.94, other.R * 0.9 * Math.sin(a)]
    may.push({ x: other.way > 0 ? other.x : other.x - w, y: other.y - h, w, h })
    const c = (ramp.x + other.x) / 2
    must.push({ x: ramp.way > 0 ? c : 0, y: 0, w: ramp.way > 0 ? 2 * c : c, h: q.ground })
  }
  const [w, h] = boxOf(['45°'], size)
  const theirs: Rect[] = (work.piles[k] ?? []).flatMap((i) => {
    const t = seen[i]
    return t ? [{ x: t.tx - w / 2, y: t.ty - h / 2, w, h }] : []
  })
  const stone: Rect | null = q.rock && {
    ...{ x: ramp.x + q.rock.x - q.rock.w / 2, y: ramp.y - q.rock.y - q.rock.h / 2 },
    ...{ w: q.rock.w, h: q.rock.h },
  }
  // None is on who came down there, and no line's tag on the rock's.
  const clear = (r: Rect): boolean => !who || apart(r, who, 1)
  if (stone) may.push(stone)
  const room = theirs.every(clear)
  // On the smallest phones something has to go: the tags of the wedges, the number on the player's own line, which is on the
  // card as well, or both.
  const tries: readonly (readonly [walls: readonly Rect[], tags: boolean, words: string])[] = [
    [[...must, ...may], true, yours],
    [[...must, ...may], false, yours],
    [[...must, ...may], true, LABELS.made],
    [[...must, ...may], false, LABELS.made],
    [[...must, ...may], false, ''],
    [must, false, ''],
  ]
  // At the very least there are the two lines, and the card says what each is.
  const bare = [steep, ...rest.map(([a]) => a)].map((a) => [a, ''] as const)
  const lines0 = marks(ramp, bare, 1, q.sky, []) ?? []
  let made: Why = { lines: lines0, tags: false }
  for (const [walls, tags, words] of tries) {
    if (tags && !room) continue
    const lines = marks(
      ramp,
      [[steep, words], ...rest],
      markSize(q),
      q.sky,
      walls,
      tags ? theirs : [],
    )
    if (!lines) continue
    made = { lines, tags }
    break
  }
  kept.set(key, made)
  return made
}
