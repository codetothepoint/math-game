// specs/stalls/w04-bakery.md BK-63: every string the stall can show (Ada's lines, the interface
// words, the screen-reader names, the star words and the builder's lines), so a test can check
// that none has an exclamation mark, "wrong", "incorrect" or "try again".
import {
  BUILDER,
  builderLevelLine,
  cardLabel,
  cantBeDoneLine,
  cardTeachingLine,
  eggTeachingLine,
  HINT_OFFER,
  JUG_FULL_LINE,
  jobLine,
  LABELS,
  measureLabel,
  measureTeachingLine,
  oldCardTeachingLine,
  oldCardWhyLine,
  PROPER_CAKE_LINES,
  PROPER_LINES,
  readOnTap,
  readSlateLine,
  resultLine,
  slateTeachingLine,
  slotLabel,
  STAR_WORDS,
  TRAY_FULL_LINE,
} from './copy.ts'
import { frac } from './fraction.ts'
import {
  FLOUR_BATCHES,
  FLOUR_MEASURES,
  LEVELS,
  maxFill,
  MEASURES,
  POOL,
  type Round,
} from './pool.ts'
import { bake, type Band } from './result.ts'
import { chalkable, slateLine } from './slate.ts'

const BANDS: readonly Band[] = ['proper', 'flat', 'pancake', 'tight', 'brick']

export function allStrings(): string[] {
  const out = new Set<string>([
    HINT_OFFER,
    JUG_FULL_LINE,
    TRAY_FULL_LINE,
    ...PROPER_LINES,
    ...PROPER_CAKE_LINES,
  ])
  for (const label of Object.values(LABELS)) out.add(label)
  for (const unit of ['cup', 'dozen'] as const) out.add(unit) // the card's unit
  for (const w of STAR_WORDS) out.add(w)
  for (const w of Object.values(BUILDER)) out.add(w)
  for (const level of LEVELS) out.add(builderLevelLine(level))
  for (const m of Object.keys(MEASURES) as (keyof typeof MEASURES)[]) {
    out.add(measureLabel(m))
    out.add(slotLabel(m))
  }
  for (const m of FLOUR_MEASURES) {
    out.add(measureTeachingLine(m))
    out.add(readOnTap(MEASURES[m].size, 'cup'))
  }
  for (const b of BANDS) for (const u of ['cup', 'dozen'] as const) out.add(resultLine(b, u))
  for (const level of LEVELS) {
    for (const p of POOL[level]) {
      const batches = p.unit === 'dozen' ? (['cake'] as const) : FLOUR_BATCHES
      for (const batch of batches) {
        const round: Round = { ...p, batch }
        out.add(jobLine(round, true))
        out.add(jobLine(round, false))
      }
      const round: Round = { ...p, batch: batches[0] ?? 'cake' }
      out.add(readOnTap(p.amount, p.unit))
      out.add(cardLabel(p.amount, p.unit))
      out.add(cardTeachingLine(p.amount, p.unit))
      if (p.unit === 'dozen') out.add(eggTeachingLine(p.amount))
      if (level === 4) {
        out.add(oldCardTeachingLine(round))
        out.add(oldCardWhyLine(round))
      }
      for (const m of p.measures) {
        if (m !== 'egg' && level === 5) out.add(cantBeDoneLine(p.amount, m))
        for (let count = 1; count <= maxFill(level, m); count++) {
          const r = bake(p, m, count)
          out.add(r.line)
          const putIn = frac(count, MEASURES[m].size.d)
          out.add(readOnTap(putIn, p.unit))
          if (r.proper && chalkable(p.amount, putIn)) {
            const line = slateLine(p.amount, putIn, p.unit)
            out.add(slateTeachingLine(line))
            out.add(readSlateLine(line))
          }
        }
      }
    }
  }
  return [...out]
}
