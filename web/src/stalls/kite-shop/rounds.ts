// specs/stalls/w04-kite-shop.md §4: which kites hang on the wall, what can be asked about the lost one and how often, and what comes
// of what a player asked and turned over.
import type { Level } from '../shop/climb.ts'
import type { Rounds } from '../shop/state.ts'
import { ASKS, holds, shapeOf, type Ask, type Shape } from './shapes.ts'

export interface Hung {
  readonly shape: Shape
  /** How far it is turned on its card, in degrees, the way a clock goes. */
  readonly turn: number
}
export interface Job {
  readonly id: string
  readonly kites: readonly Hung[]
  /** What the board has, from its top. */
  readonly asks: readonly Ask[]
  /** How many of those can be asked. */
  readonly most: number
  /** KS-27. */
  readonly named: boolean
  /** Which one is the child's. */
  readonly lost: number
}
/**
 * A round as its id says it: `sq45.re.te:PSW:2n>1` has a square on its point, a rectangle and a triangle with their names, three
 * questions of which two can be asked, and the rectangle is the lost one.
 */
export function jobOf(id: string): Job {
  const [, kites = '', asks = '', most, n, lost] =
    /^([a-z\d.]+):([A-Z]+):(\d)(n?)>(\d)$/.exec(id) ?? []
  return Object.freeze<Job>({
    id,
    kites: kites.split('.').map((k) => {
      const [, shape = '', turn] = /^([a-z]+)(\d*)$/.exec(k) ?? []
      return { shape: shapeOf(shape), turn: Number(turn ?? 0) }
    }),
    asks: ASKS.filter((a) => asks.includes(a)).sort((a, b) => asks.indexOf(a) - asks.indexOf(b)),
    most: Number(most),
    named: n === 'n',
    lost: Number(lost),
  })
}

const POOLS: Readonly<Record<Level, readonly Job[]>> = {
  1: [
    'sq.te.pg.rt.ho:PSWET:3>4',
    'tz.sq.rk.rt.lo:PSWEM:3>3',
    'rh.te.fl.lo.re:PSWEM:3>4',
    'sq.rh.te.bu.re:PSWET:3>3',
    'tz.sq.fl.hx.bo:PSWET:3>4',
    'ct.bo.hx.rt.bu:PSWET:3>2',
    'rh.eq.bu.rt.rk:PSWET:3>3',
    'ct.fl.rk.bo.hx:PSWEM:3>0',
    'ho.rh.eq.ri.bu:PSWET:3>1',
    'hx.ct.rt.rh.eq:PSWEM:3>4',
    'rt.ct.bu.sq.rh:PSWET:3>2',
    'bu.bo.te.rt.rh:PSWET:3>4',
    'eq.bo.rh.sq.hx:PSWEM:3>1',
    'lo.re.hx.eq.fl:PSWET:3>3',
  ].map(jobOf),
  2: [
    'rk.re75.fl300.sq45.ho.te.pg330:PSWET:3>6',
    're75.hx30.rt.fl300.eq30.ct90.sl330:PSWTM:3>0',
    'wi60.lo75.bo.kq30.ho.sl330.eq30:PSWEM:3>2',
    'pg75.di30.wi60.kq330.hx30.ho.te:PSWEM:3>1',
    'pg330.rk345.sq45.bo.rt.rh30.ho:PSWET:3>6',
    'fl60.rh30.sq45.sl75.ct90.te.rt:PSWET:3>4',
    'fl300.eq330.lo75.ri15.bo.ct90.di30:PSWEM:3>6',
    're75.ct270.hx30.eq30.pg75.ob30.sq45:PSWEM:3>3',
    'bu75.iq60.di30.fl60.hx30.eq30.ct90:PSWEM:3>5',
    'rk345.ir285.di30.sq45.eq30.ob30.ho:PSWTM:3>0',
    'bo.ho.rk30.lo75.wi60.sq45.rt:PSWET:3>4',
    'ct270.rh30.sq45.bu75.iq60.bo.fl300:PSWET:3>0',
    're75.tz75.ir285.ho.rk30.rt.hx30:PSWEM:3>0',
    'ri.eq330.iq60.ho.pg330.rh30.re75:PSWET:3>4',
  ].map(jobOf),
  3: [
    'rt.te.fl330.ri180.eq15.ob300:SWNIE:3>3',
    'ob105.rt255.te225.fl30.eq60.ri105:SWIE:3>3',
    'te45.rt90.wi45.ob15.eq315.ri:SWNIE:3>4',
    'eq30.ob15.te315.rt.ri345.wi315:SNIE:3>5',
    'fl315.te105.eq120.rt255.ob105.ri:SWIE:3>0',
    'fl315.te.rt345.eq60.ob30.ri345:SWNIE:3>1',
    'rt165.ob300.ri.te45.eq345.wi45:SWIE:3>4',
    'eq60.ob195.ri105.te300.fl45.rt75:SNIE:3>2',
    'fl315.eq300.rt.ob105.ri75.te30:SWIE:3>5',
    'ri.fl315.eq225.ob300.te45.rt:WNIE:3>1',
    'ri345.ob30.rt165.wi135.eq345.te:WNIE:3>3',
    'eq195.fl300.te15.ri195.rt345.ob105:SNIE:3>4',
    'te300.ri270.eq15.fl45.rt90.ob15:SNIE:3>0',
    'fl30.te105.ri105.ob300.rt.eq165:WNIE:3>3',
  ].map(jobOf),
  4: [
    'rh90.sq.rt270.tz180.pg.te90.re.ct.fl:PDRWE:4n>4',
    'ri90.ct.di270.ob.te90.sq.pg180.eq180.re:PRWET:4n>5',
    'pg180.rh270.sq.ct.eq.bu.bo90.wi180.ri180:PDRWE:4n>0',
    'ct180.eq.te270.wi180.re180.bu.ri.di90.sq:PRWET:4n>4',
    'rh270.ct180.re.rt90.wi.eq180.te90.tz.sq:DRWET:4n>4',
    'rh90.rt90.ct.wi.bu180.eq180.sq.re180.pg:PDRWE:4n>5',
    'bo270.sq.te270.rh90.pg.tz180.eq.ri90.ct:PDRET:4n>5',
    'di270.eq180.pg.wi.sq.rt270.ct.bo270.te270:PRWET:4n>4',
    'sl.wi180.eq180.bo270.tz.ri.te270.di90.sq:PDRWE:4n>2',
    'sq.rt270.tz180.pg.di270.ct.bo90.ob180.te270:DRWET:4n>4',
    'pg.bu180.wi180.te270.sq.re180.ct180.rt270.di90:PDRWE:4n>2',
    'eq.rt270.rh270.bo90.te90.sl.wi.sq.ct:PRWET:4n>2',
    'tz.ct180.sl.re.te90.sq.wi180.rh90.ri:DRWET:4n>3',
    'ri90.wi180.sl.sq.re.eq180.ct180.di270.tz:DRWET:4n>7',
  ].map(jobOf),
  5: [
    'rh90.pg.rk270.fl180.ct180.pa90.rt90.ir.ge:PSETM:4>6',
    'lo.re.ge.ho270.di270.eq.pg.ob180.rt270.ir:PSETM:4>0',
    'rh90.ir.iq90.rt90.sq.tz180.lo180.eq.ob.ct180:PSETM:4>5',
    'ri.ob.ct180.iq.pg.rh90.lo.te90.bo90.ge90:PSWEM:4>2',
    're.ge90.kq270.bu.wi180.lo180.ir.hx.eq.ho270:PSETM:4>9',
    'pg.ct180.te90.lo.rk270.ri.ge.ir180.rh90.hx:PSETM:4>5',
    'pa.eq180.fl180.re.ho270.sl.rt90.sq.rh270.ir180:PSETM:4>1',
    'tz.iq.re.ho90.rt90.te90.lo.ge90.di270.ir180:PSETM:4>0',
    'di180.ge180.bu270.hx90.te.ri270.rk.re90.pa.ir90:PSETM:4>5',
    'rk90.rh270.ob180.lo180.ct.ir.bo90.ho90.ge90.eq180:PSWTM:4>0',
    'bu.ri270.ge.eq.ir180.fl180.rk270.bo90.ct180.ho90:PSWTM:4>7',
    'te90.ir180.rk90.pa270.rt270.eq.pg.rh270.re.sq:PSETM:4>6',
    'kq90.wi180.ir180.di90.tz.ho90.ge.re.eq.ri270:PSETM:4>1',
    'ct.rt270.lo180.rh90.fl.tz.kq90.eq.bo90.ho90:PSWEM:4>7',
    'ir.rt.rh180.sl270.ct90.pa.re270.kq.ho180.hx90:PSWEM:4>8',
    'te270.pg180.ge90.di270.ho90.kq270.ct.ob.eq.ri270:PSWEM:4>0',
  ].map(jobOf),
}
export const ROUNDS: Rounds<Job> = {
  fixed: {
    1: 'sq.te.pg.rt.ho:PSWET:3>4',
    2: 'rk.re75.fl300.sq45.ho.te.pg330:PSWET:3>6',
    3: 'rt.te.fl330.ri180.eq15.ob300:SWNIE:3>3',
    4: 'rh90.sq.rt270.tz180.pg.te90.re.ct.fl:PDRWE:4n>4',
    5: 'rh90.pg.rk270.fl180.ct180.pa90.rt90.ir.ge:PSETM:4>6',
  },
  pool: (level) => POOLS[level],
}

// ── what a player did ──
export interface Work {
  /** The questions, in the order they were asked. */
  readonly asked: readonly Ask[]
  /** The kites that are turned over. */
  readonly over: readonly number[]
}
export const NOTHING: Work = { asked: [], over: [] }
export const hung = (j: Job, i: number): Hung => {
  const found = j.kites[i]
  if (!found) throw new Error(`no kite ${String(i)}`)
  return found
}
/** What the child says to a question: whether it is so of the lost one. */
export const answer = (j: Job, a: Ask): boolean => holds(hung(j, j.lost).shape, a)
/** Those that still face the player. */
export const facing = (j: Job, w: Work): number[] =>
  j.kites.flatMap((_, i) => (w.over.includes(i) ? [] : [i]))
export const left = (j: Job, w: Work): number => j.most - w.asked.length
export const canAsk = (j: Job, w: Work, a: Ask): boolean => left(j, w) > 0 && !w.asked.includes(a)
export const ask = (w: Work, a: Ask): Work => ({ ...w, asked: [...w.asked, a] })
export const turn = (w: Work, i: number): Work => ({
  ...w,
  over: w.over.includes(i) ? w.over.filter((q) => q !== i) : [...w.over, i],
})
/** KS-05: the one that is handed over, once it is the only one. */
export function given(j: Job, w: Work): number | null {
  const all = facing(j, w)
  return all.length === 1 ? (all[0] ?? null) : null
}
/** KS-10: what tells a kite from the lost one: the first that was asked about it, or else the first on the board. */
export function differs(j: Job, w: Work, i: number): Ask | null {
  const shape = hung(j, i).shape
  return [...w.asked, ...j.asks].find((a) => holds(shape, a) !== answer(j, a)) ?? null
}

/** What was kept, or null where this build can't read it. */
export function read(was: unknown, j: Job): Work | null {
  if (typeof was !== 'object' || was === null) return null
  const { asked, over } = was as { asked?: unknown; over?: unknown }
  if (!Array.isArray(asked) || !Array.isArray(over)) return null
  const fits = (all: unknown[], ok: (x: unknown) => boolean): boolean =>
    all.every(ok) && new Set(all).size === all.length
  if (asked.length > j.most || !fits(asked, (a) => j.asks.includes(a as Ask))) return null
  if (
    !fits(over, (i) => Number.isInteger(i) && (i as number) >= 0 && (i as number) < j.kites.length)
  )
    return null
  return { asked: asked as Ask[], over: over as number[] }
}
