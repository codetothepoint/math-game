// The tally of Town Hall Errands (specs/stalls/w04-town-hall-errands.md TE-04 to TE-08, TE-11): which cards are in, what each
// does to the total, and what that comes to. It is plain data, worked out anew every time.
import { inOrder, OPS, sum, type Answer, type Errand, type Op } from './rounds.ts'

/** TE-08: which number of a sharing out goes on: only the full ones, one more, or what is left over. */
export type Keep = 'full' | 'more' | 'rest'
export const KEEPS: readonly Keep[] = ['full', 'more', 'rest']
/** A card that is in: the sign between its own two numbers, the sign that takes it into the total, and what was picked. */
export interface In {
  readonly card: number
  readonly own: Op | null
  readonly op: Op | null
  readonly keep: Keep | null
}
/** What the player has made: the cards that are in, in the order they came. */
export interface Work {
  readonly in: readonly In[]
}
export const NOTHING: Work = { in: [] }

/** A line of the tally. */
export interface Row {
  /** Which of the cards that are in wrote it, and what it is for: that card's own numbers, the total, or only the first card. */
  readonly k: number
  readonly part: 'only' | 'own' | 'op'
  readonly a: number
  readonly b: number
  readonly op: Op | null
  readonly out: Answer | null
  readonly keep: Keep | null
  /** The number that goes on, or null while the line is open. */
  readonly goes: number | null
}
export const picked = ({ n, rest }: Answer, keep: Keep): number =>
  keep === 'full' ? n : keep === 'more' ? n + 1 : rest

/** TE-06: every line as far as the first open one: what comes after that waits. */
export function rowsOf(e: Errand, w: Work): Row[] {
  const out: Row[] = []
  /** Writes a line, and gives the number that goes on. */
  const line = (
    k: number,
    part: 'own' | 'op',
    a: number,
    b: number,
    { own, op: into, keep }: In,
  ): number | null => {
    const op = part === 'own' ? own : into
    const to = op && sum(a, op, b)
    const how = part === 'op' && to?.rest ? keep : null
    const goes = !to ? null : to.rest ? how && picked(to, how) : to.n
    const [p, q] = inOrder(a, op, b)
    out.push({ k, part, a: p, b: q, op, out: to, keep: how, goes })
    return goes
  }
  let total: number | null = null
  for (const [k, it] of w.in.entries()) {
    const card = e.cards[it.card]
    if (!card) return out
    let mine: number | null = card.n
    if (card.each !== null) {
      mine = line(k, 'own', card.n, card.each, it)
      if (mine === null) return out
    } else if (k === 0)
      out.push({
        k,
        part: 'only',
        a: mine,
        b: 0,
        op: null,
        out: { n: mine, rest: 0 },
        keep: null,
        goes: mine,
      })
    total = total === null ? mine : line(k, 'op', total, mine, it)
    if (total === null) return out
  }
  return out
}
/** TE-07: the bottom number, as soon as no line is open. */
export const totalOf = (e: Errand, w: Work): number | null => rowsOf(e, w).at(-1)?.goes ?? null

/** TE-05: the signs that make a number of a line. */
export const signsOf = ({ part, a, b }: Row): Op[] =>
  part === 'only'
    ? []
    : OPS.filter((op) => {
        const to = sum(a, op, b)
        return to !== null && !(part === 'own' && to.rest)
      })

const change = (w: Work, k: number, to: Partial<In>): Work => ({
  in: w.in.map((it, i) => (i === k ? { ...it, ...to } : it)),
})
/** TE-06: a line that no longer works is open again, and nothing is picked where nothing is left over. */
export function tidy(e: Errand, w: Work): Work {
  let now = w
  for (const r of rowsOf(e, w)) {
    if (r.op && !signsOf(r).includes(r.op))
      now = change(now, r.k, r.part === 'own' ? { own: null } : { op: null, keep: null })
    else if (r.part === 'op' && r.keep !== w.in[r.k]?.keep) now = change(now, r.k, { keep: null })
  }
  // The first card goes into nothing.
  const first = now.in[0]
  return first && (first.op ?? first.keep) ? change(now, 0, { op: null, keep: null }) : now
}

// ── what the player does ──
export const isIn = (w: Work, card: number): boolean => w.in.some((it) => it.card === card)
export const bringIn = (w: Work, card: number): Work =>
  isIn(w, card) ? w : { in: [...w.in, { card, own: null, op: null, keep: null }] }
export const takeBack = (e: Errand, w: Work, card: number): Work =>
  tidy(e, { in: w.in.filter((it) => it.card !== card) })
export const choose = (e: Errand, w: Work, { k, part }: Row, op: Op): Work =>
  tidy(e, change(w, k, part === 'own' ? { own: op } : { op, keep: null }))
export const pickOne = (e: Errand, w: Work, { k }: Row, keep: Keep): Work =>
  tidy(e, change(w, k, { keep }))

/** Whatever was kept back to what a player can have made in this round, or null (BK-90, TE-11). */
export function read(x: unknown, e: Errand): Work | null {
  if (typeof x !== 'object' || x === null) return null
  const all = (x as { in?: unknown }).in
  if (!Array.isArray(all)) return null
  const sign = (op: unknown): op is Op | null => op === null || OPS.some((o) => o === op)
  const list: In[] = []
  for (const it of all as unknown[]) {
    if (typeof it !== 'object' || it === null) return null
    const { card, own, op, keep } = it as Record<string, unknown>
    if (typeof card !== 'number' || !e.cards[card] || list.some((z) => z.card === card)) return null
    if (!sign(own) || !sign(op) || (own && e.cards[card].each === null)) return null
    list.push({ card, own, op, keep: KEEPS.find((z) => z === keep) ?? null })
  }
  return tidy(e, { in: list })
}
